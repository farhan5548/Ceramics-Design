import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import CeramicScene3D from '../../components/common/CeramicScene3D';
import {
  addProduct,
  clearProductStorageError,
  updateProduct,
} from '../../features/products/productsSlice';
import { showToast } from '../../features/ui/uiSlice';
import { useCreateProductMutation, useUpdateProductMutation } from '../../services/api';
import { compressImageToDataUrl, read3dModelToDataUrl } from '../../utils/mediaUpload';

const INITIAL_FORM = {
  name: '',
  category: 'Vases & Vessels',
  price: '',
  sku: 'SC-NEW-100',
  dimensions: '22 cm H × 14 cm Ø',
  material: 'High-Fire Stoneware',
  glaze: 'Warm Satin Clay',
  model3dUrl: '',
  image3dUrl: '',
  featured: true,
  inStock: true,
  description: '',
  details: '',
  images: [],
};

function isModelUrl(url) {
  const clean = (url || '').trim();
  return /\.(glb|gltf)(\?.*)?$/i.test(clean) || clean.startsWith('data:model/gltf');
}

function ProductFormContent({ id, existing }) {
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const storageError = useSelector((state) => state.products.storageError);

  const [createRemoteProduct] = useCreateProductMutation();
  const [updateRemoteProduct] = useUpdateProductMutation();

  const [form, setForm] = useState(() =>
    isEditing && existing
      ? {
          ...INITIAL_FORM,
          ...existing,
          price: existing.price && Number(existing.price) > 0 ? existing.price : '',
          images: Array.isArray(existing.images) ? existing.images : [],
          model3dUrl: existing.model3dUrl || '',
          image3dUrl: existing.image3dUrl || '',
        }
      : INITIAL_FORM
  );
  const [mediaUrlInput, setMediaUrlInput] = useState('');
  const [uploadingMedia, setUploadingMedia] = useState(false);

  if (isEditing && !existing) {
    return (
      <div className="rounded-2xl border border-oak bg-oatmeal p-8 text-center">
        <h1 className="font-serif text-2xl font-bold text-espresso">Product Not Found</h1>
        <Link to="/admin/products" className="btn-primary mt-4 inline-flex px-5 py-2 text-xs">
          Back to Products
        </Link>
      </div>
    );
  }

  const handleField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleUnifiedMediaUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploadingMedia(true);
    try {
      const uploadedImages = [];
      let uploadedModelUrl = '';

      for (const file of files) {
        const lower = (file.name || '').toLowerCase();
        if (lower.endsWith('.glb') || lower.endsWith('.gltf')) {
          uploadedModelUrl = await read3dModelToDataUrl(file);
        } else {
          const url = await compressImageToDataUrl(file);
          uploadedImages.push(url);
        }
      }

      setForm((prev) => ({
        ...prev,
        images: uploadedImages.length > 0 ? [...prev.images, ...uploadedImages] : prev.images,
        model3dUrl: uploadedModelUrl || prev.model3dUrl,
        image3dUrl: uploadedModelUrl ? '' : prev.image3dUrl,
      }));

      const parts = [];
      if (uploadedImages.length > 0) parts.push(`${uploadedImages.length} image(s)`);
      if (uploadedModelUrl) parts.push('1 3D model (.glb/.gltf)');
      dispatch(showToast({ message: `Added ${parts.join(' & ')} ready to save` }));
    } catch (err) {
      dispatch(showToast({ type: 'error', message: err.message || 'Media upload failed' }));
    } finally {
      setUploadingMedia(false);
      e.target.value = '';
    }
  };

  const handleAddMediaUrl = () => {
    const clean = mediaUrlInput.trim();
    if (!clean) return;
    if (isModelUrl(clean)) {
      setForm((prev) => ({ ...prev, model3dUrl: clean, image3dUrl: '' }));
      dispatch(showToast({ message: 'Added 3D model URL' }));
    } else {
      setForm((prev) => ({ ...prev, images: [...prev.images, clean] }));
    }
    setMediaUrlInput('');
  };

  const handleRemoveImage = (index) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, idx) => idx !== index),
    }));
  };

  const handleSetCoverImage = (index) => {
    if (index === 0) return;
    setForm((prev) => {
      const next = [...prev.images];
      const [picked] = next.splice(index, 1);
      return { ...prev, images: [picked, ...next] };
    });
  };

  const handleUseAs3dImage = (index) => {
    setForm((prev) => {
      const targetUrl = prev.images[index];
      if (!targetUrl) return prev;
      const remaining = prev.images.filter((_, idx) => idx !== index);
      // If a previous 3D image existed, return it to regular photos so nothing is lost
      if (prev.image3dUrl) {
        remaining.push(prev.image3dUrl);
      }
      return {
        ...prev,
        images: remaining,
        image3dUrl: targetUrl,
        model3dUrl: '',
      };
    });
    dispatch(showToast({ message: 'Set as 3D Image for "View 3D Image"' }));
  };

  const handleMove3dImageToPhotos = () => {
    setForm((prev) => ({
      ...prev,
      images: prev.image3dUrl ? [...prev.images, prev.image3dUrl] : prev.images,
      image3dUrl: '',
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    dispatch(clearProductStorageError());

    const cleanModelUrl = (form.model3dUrl || '').trim();
    const cleanImage3dUrl = (form.image3dUrl || '').trim();
    if (form.images.length === 0 && !cleanModelUrl && !cleanImage3dUrl) {
      dispatch(
        showToast({
          type: 'error',
          message: 'Please upload at least 1 product image or .glb/.gltf 3D model.',
        })
      );
      return;
    }

    const rawPrice =
      form.price === '' || form.price === null || form.price === undefined
        ? null
        : Number(form.price);
    const normalizedPrice =
      rawPrice !== null && !Number.isNaN(rawPrice) && rawPrice > 0 ? rawPrice : null;

    const payload = {
      ...form,
      name: (form.name || '').trim(),
      price: normalizedPrice,
      model3dType: cleanModelUrl ? 'glb' : cleanImage3dUrl ? 'image3d' : 'none',
      model3dUrl: cleanModelUrl,
      image3dUrl: cleanImage3dUrl,
    };

    if (isEditing) {
      let updatedFromApi = null;
      try {
        const res = await updateRemoteProduct({ id, ...payload }).unwrap();
        updatedFromApi = res?.data;
      } catch {
        // Offline persistence applies regardless
      }
      dispatch(updateProduct(updatedFromApi || { ...payload, id }));
      dispatch(showToast({ message: `Updated "${payload.name}"` }));
    } else {
      let createdFromApi = null;
      try {
        const res = await createRemoteProduct(payload).unwrap();
        createdFromApi = res?.data;
      } catch {
        // Offline persistence applies regardless
      }
      dispatch(addProduct(createdFromApi || payload));
      dispatch(showToast({ message: `Added "${payload.name}" to catalog` }));
    }

    navigate('/admin/products');
  };

  const totalMediaCount =
    form.images.length + (form.image3dUrl ? 1 : 0) + (form.model3dUrl ? 1 : 0);

  return (
    <div className="space-y-5">
      {storageError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700">
          {storageError}
        </div>
      )}

      <div className="rounded-2xl border border-oak bg-oatmeal p-4 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-oak pb-4">
          <div>
            <h1 className="font-serif text-2xl font-bold text-espresso sm:text-3xl">
              {isEditing ? `Edit ${existing.name}` : 'Add New Ceramic Product'}
            </h1>
            <p className="mt-1 text-xs text-espresso-muted sm:text-sm">
              Add product details, photos, 3D images, or .glb/.gltf models (saved in backend/uploads/ &amp; backend/data/store.json).
            </p>
          </div>
          <Link
            to="/admin/products"
            className="rounded-full border border-oak bg-oatmeal-light px-4 py-2 text-xs font-semibold text-espresso hover:border-terracotta"
          >
            Cancel
          </Link>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* Basic Details */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-espresso">
                Product Name *
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={form.name}
                onChange={handleField('name')}
                placeholder="Solstice Terracotta Pitcher"
                className="input-box"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-espresso">Category</label>
              <select value={form.category} onChange={handleField('category')} className="input-box">
                <option value="Vases & Vessels">Vases &amp; Vessels</option>
                <option value="Tableware">Tableware</option>
                <option value="Tea & Coffee">Tea &amp; Coffee</option>
                <option value="Planters">Planters</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-espresso">
                Price (PKR / Rs.) — Optional
              </label>
              <input
                type="number"
                min={0}
                value={form.price}
                onChange={handleField('price')}
                placeholder="Leave blank to add without price"
                className="input-box"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-espresso">SKU</label>
              <input
                type="text"
                value={form.sku}
                onChange={handleField('sku')}
                className="input-box"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-espresso">Dimensions</label>
              <input
                type="text"
                value={form.dimensions}
                onChange={handleField('dimensions')}
                className="input-box"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-espresso">
                Clay &amp; Glaze
              </label>
              <input
                type="text"
                value={form.glaze}
                onChange={handleField('glaze')}
                className="input-box"
              />
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-espresso">
                Product Description *
              </label>
              <textarea
                rows={3}
                required
                minLength={10}
                value={form.description}
                onChange={handleField('description')}
                placeholder="Describe craftsmanship, glaze texture, and ideal interior styling..."
                className="input-box"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-espresso">
                Kiln &amp; Care Details
              </label>
              <textarea
                rows={3}
                value={form.details}
                onChange={handleField('details')}
                placeholder="Firing temperature, dishwasher safety, watertight seal..."
                className="input-box"
              />
            </div>
          </div>

          {/* Single Unified Product Media Section (Photos + 3D Images + .GLB / .GLTF) */}
          <div className="space-y-4 rounded-2xl border border-oak bg-oatmeal-light p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-espresso">
                  Product Media ({totalMediaCount})
                </p>
                <p className="text-[11px] text-espresso-muted">
                  Upload studio photos, 3D images (PNG/WebP/JPG), or .glb / .gltf 3D models together. Mark any photo as 3D Image or upload a .glb to show &ldquo;View 3D Image&rdquo; on the product page.
                </p>
              </div>
              <label className="cursor-pointer rounded-full bg-terracotta px-4 py-2 text-xs font-semibold text-oatmeal-light transition hover:bg-terracotta-hover">
                {uploadingMedia ? 'Uploading...' : '+ Upload Photos / 3D / .GLB / .GLTF'}
                <input
                  type="file"
                  accept="image/*,.glb,.gltf,model/gltf-binary,model/gltf+json"
                  multiple
                  onChange={handleUnifiedMediaUpload}
                  className="hidden"
                />
              </label>
            </div>

            {totalMediaCount > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {form.images.map((imgUrl, idx) => (
                  <div
                    key={`${imgUrl.slice(0, 32)}-${idx}`}
                    className="group relative overflow-hidden rounded-xl border border-oak bg-oatmeal p-1.5"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-oatmeal-light">
                      <img
                        src={imgUrl}
                        alt={`Product ${idx + 1}`}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 px-0.5">
                      {idx === 0 ? (
                        <span className="rounded-full border border-oak bg-oatmeal-light px-2 py-0.5 text-[10px] font-semibold text-espresso">
                          Cover
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSetCoverImage(idx)}
                          className="text-[10px] font-semibold text-terracotta hover:underline"
                        >
                          Set Cover
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleUseAs3dImage(idx)}
                        className="text-[10px] font-semibold text-espresso-soft hover:text-terracotta hover:underline"
                        title="Use this image for the View 3D Image button"
                      >
                        Set 3D
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        className="rounded-full border border-red-200 bg-oatmeal-light px-2 py-0.5 text-[10px] font-semibold text-red-700 hover:bg-red-50"
                        aria-label="Remove image"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}

                {form.image3dUrl && (
                  <div className="relative overflow-hidden rounded-xl border-2 border-terracotta bg-oatmeal p-1.5">
                    <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-oatmeal-light">
                      <img
                        src={form.image3dUrl}
                        alt="Product 3D"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 px-0.5">
                      <span className="rounded-full bg-terracotta px-2 py-0.5 text-[10px] font-semibold text-oatmeal-light">
                        3D Image
                      </span>
                      <button
                        type="button"
                        onClick={handleMove3dImageToPhotos}
                        className="text-[10px] font-semibold text-terracotta hover:underline"
                      >
                        Make Photo
                      </button>
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, image3dUrl: '' }))}
                        className="rounded-full border border-red-200 bg-oatmeal-light px-2 py-0.5 text-[10px] font-semibold text-red-700 hover:bg-red-50"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                )}

                {form.model3dUrl && (
                  <div className="relative flex flex-col justify-between overflow-hidden rounded-xl border-2 border-terracotta bg-oatmeal p-1.5">
                    <div className="flex aspect-[4/3] w-full flex-col items-center justify-center rounded-lg bg-oatmeal-light px-2 text-center">
                      <span className="rounded-full bg-terracotta px-2.5 py-1 text-xs font-bold text-oatmeal-light">
                        3D GLB / GLTF
                      </span>
                      <span className="mt-1.5 line-clamp-1 text-[10px] text-espresso-muted">
                        {form.model3dUrl.startsWith('/uploads/')
                          ? form.model3dUrl.split('/').pop()
                          : '3D model attached'}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between gap-1 px-0.5">
                      <span className="text-[10px] font-semibold text-terracotta">3D Model</span>
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, model3dUrl: '' }))}
                        className="rounded-full border border-red-200 bg-oatmeal-light px-2 py-0.5 text-[10px] font-semibold text-red-700 hover:bg-red-50"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-espresso-muted">
                No media added yet. Click <strong>+ Upload Photos / 3D / .GLB / .GLTF</strong> above or paste any image / 3D model URL below.
              </p>
            )}

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={mediaUrlInput}
                onChange={(e) => setMediaUrlInput(e.target.value)}
                placeholder="Or paste any image URL or .glb / .gltf URL (https://...)"
                className="input-box flex-1 py-2 text-xs"
              />
              <button
                type="button"
                onClick={handleAddMediaUrl}
                className="rounded-xl border border-oak bg-oatmeal px-4 py-2 text-xs font-semibold text-espresso hover:border-terracotta"
              >
                Add URL
              </button>
            </div>

            {(form.model3dUrl?.trim() || form.image3dUrl?.trim()) && (
              <div className="pt-2">
                <p className="mb-1.5 text-xs font-semibold text-espresso">Live 3D Preview</p>
                <div className="rounded-2xl border border-oak bg-oatmeal p-2">
                  <CeramicScene3D
                    mode="single"
                    model3dType={form.model3dUrl?.trim() ? 'glb' : 'image3d'}
                    model3dUrl={form.model3dUrl || ''}
                    image3dUrl={form.model3dUrl?.trim() ? '' : form.image3dUrl || ''}
                    productName={form.name || 'Ceramic'}
                    className="h-[220px] w-full"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm text-espresso">
              <input
                type="checkbox"
                checked={Boolean(form.featured)}
                onChange={(e) => setForm((p) => ({ ...p, featured: e.target.checked }))}
                className="accent-terracotta"
              />
              Show on Homepage Featured Products
            </label>
            <label className="flex items-center gap-2 text-sm text-espresso">
              <input
                type="checkbox"
                checked={form.inStock !== false}
                onChange={(e) => setForm((p) => ({ ...p, inStock: e.target.checked }))}
                className="accent-terracotta"
              />
              In Stock &amp; Ready to Ship
            </label>
          </div>

          <button type="submit" className="btn-primary w-full px-8 sm:w-auto">
            {isEditing ? 'Save Changes' : 'Publish Product'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function AdminProductFormPage() {
  const { id } = useParams();
  const products = useSelector((state) => state.products.items);
  const existing = products.find((p) => p.id === id);

  return <ProductFormContent key={id || 'new'} id={id} existing={existing} />;
}
