import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Scene3DLoader from '../../components/common/Scene3DLoader';
import {
  addProduct,
  clearProductStorageError,
  updateProduct,
} from '../../features/products/productsSlice';
import { showToast } from '../../features/ui/uiSlice';
import { useCreateProductMutation, useUpdateProductMutation } from '../../services/api';
import { loadFromStorage, saveToStorage, STORAGE_KEYS } from '../../utils/localStorage';
import { compressImageToDataUrl, read3dModelToDataUrl } from '../../utils/mediaUpload';
import {
  buildProductMediaPayload,
  getProductMediaList,
  isGlbModelUrl,
  MAX_PRODUCT_MEDIA,
} from '../../utils/productMedia';

const CeramicScene3D = lazy(() => import('../../components/common/CeramicScene3D'));

const DEFAULT_CATEGORIES = ['Vases & Vessels', 'Tableware', 'Tea & Coffee', 'Planters'];

const INITIAL_FORM = {
  name: '',
  category: 'Vases & Vessels',
  price: '',
  sku: 'SC-NEW-100',
  dimensions: '22 cm H × 14 cm Ø',
  material: 'High-Fire Stoneware',
  glaze: 'Warm Satin Clay',
  inStock: true,
  description: '',
  details: '',
  media: [],
};

function makeMediaId(prefix = 'm') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function ProductFormContent({ id, existing }) {
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const storageError = useSelector((state) => state.products.storageError);
  const products = useSelector((state) => state.products.items);

  const [savedCategories, setSavedCategories] = useState(() => {
    const stored = loadFromStorage(STORAGE_KEYS.CUSTOM_CATEGORIES, []);
    return Array.isArray(stored) ? stored : [];
  });
  const [hiddenCategories, setHiddenCategories] = useState(() => {
    const stored = loadFromStorage(STORAGE_KEYS.HIDDEN_CATEGORIES, []);
    return Array.isArray(stored) ? stored : [];
  });

  const categoryOptions = useMemo(() => {
    const hiddenSet = new Set(hiddenCategories.map((c) => String(c || '').trim().toLowerCase()));
    const map = new Map();
    [...DEFAULT_CATEGORIES, ...savedCategories, ...products.map((p) => p.category)].forEach(
      (raw) => {
        const clean = String(raw || '').trim();
        if (!clean) return;
        const key = clean.toLowerCase();
        if (hiddenSet.has(key)) return;
        if (!map.has(key)) map.set(key, clean);
      }
    );
    return Array.from(map.values());
  }, [savedCategories, hiddenCategories, products]);

  const [createRemoteProduct] = useCreateProductMutation();
  const [updateRemoteProduct] = useUpdateProductMutation();

  const [form, setForm] = useState(() =>
    isEditing && existing
      ? {
          ...INITIAL_FORM,
          ...existing,
          price: existing.price && Number(existing.price) > 0 ? existing.price : '',
          media: getProductMediaList(existing),
        }
      : INITIAL_FORM
  );
  const [mediaUrlInput, setMediaUrlInput] = useState('');
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [isDraggingMedia, setIsDraggingMedia] = useState(false);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [isFilteringCategory, setIsFilteringCategory] = useState(false);
  const categoryBoxRef = useRef(null);

  const visibleCategories = useMemo(() => {
    const query = (form.category || '').trim().toLowerCase();
    if (!isFilteringCategory || !query) return categoryOptions;
    return categoryOptions.filter((cat) => cat.toLowerCase().startsWith(query));
  }, [categoryOptions, form.category, isFilteringCategory]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (categoryBoxRef.current && !categoryBoxRef.current.contains(event.target)) {
        setCategoryMenuOpen(false);
        setIsFilteringCategory(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  if (isEditing && !existing) {
    return (
      <div className="rounded-2xl border border-slate-rim bg-porcelain p-8 text-center">
        <h1 className="font-serif text-2xl font-bold text-cobalt-ink">Product Not Found</h1>
        <Link to="/admin/products" className="btn-primary mt-4 inline-flex px-5 py-2 text-xs">
          Back to Products
        </Link>
      </div>
    );
  }

  const handleField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const processMediaFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    const remainingSlots = Math.max(0, MAX_PRODUCT_MEDIA - form.media.length);
    if (remainingSlots === 0) {
      dispatch(
        showToast({
          type: 'error',
          message: `Maximum ${MAX_PRODUCT_MEDIA} media items (images & 3D models combined) reached.`,
        })
      );
      return;
    }

    const acceptedFiles = files.slice(0, remainingSlots);
    const skippedCount = files.length - acceptedFiles.length;

    setUploadingMedia(true);
    try {
      const addedItems = [];
      let failedCount = 0;

      for (const file of acceptedFiles) {
        const lower = (file.name || '').toLowerCase();
        const isGlb = lower.endsWith('.glb') || lower.endsWith('.gltf');
        try {
          if (isGlb) {
            const url = await read3dModelToDataUrl(file);
            if (url) addedItems.push({ id: makeMediaId('glb'), type: 'glb', url });
          } else {
            const url = await compressImageToDataUrl(file);
            if (url) addedItems.push({ id: makeMediaId('img'), type: 'image', url });
          }
        } catch (err) {
          failedCount += 1;
          if (isGlb && err?.message) {
            dispatch(showToast({ type: 'error', message: err.message }));
          }
        }
      }

      if (addedItems.length > 0) {
        setForm((prev) => ({
          ...prev,
          media: [...prev.media, ...addedItems].slice(0, MAX_PRODUCT_MEDIA),
        }));
        const skippedNote =
          skippedCount > 0 ? ` (${skippedCount} skipped — max ${MAX_PRODUCT_MEDIA} total)` : '';
        dispatch(showToast({ message: `Added ${addedItems.length} media item(s)${skippedNote}` }));
      } else if (failedCount > 0) {
        dispatch(showToast({ type: 'error', message: 'Selected file(s) could not be processed.' }));
      }
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleUnifiedMediaUpload = async (e) => {
    await processMediaFiles(e.target.files);
    e.target.value = '';
  };

  const handleMediaDrop = async (e) => {
    e.preventDefault();
    setIsDraggingMedia(false);
    await processMediaFiles(e.dataTransfer?.files);
  };

  const handleAddMediaUrl = () => {
    const clean = mediaUrlInput.trim();
    if (!clean) return;
    if (form.media.length >= MAX_PRODUCT_MEDIA) {
      dispatch(
        showToast({
          type: 'error',
          message: `Maximum ${MAX_PRODUCT_MEDIA} media items (images & 3D models combined) allowed.`,
        })
      );
      return;
    }
    const isGlb = isGlbModelUrl(clean);
    setForm((prev) => ({
      ...prev,
      media: [
        ...prev.media,
        { id: makeMediaId(isGlb ? 'glb' : 'img'), type: isGlb ? 'glb' : 'image', url: clean },
      ],
    }));
    dispatch(showToast({ message: isGlb ? 'Added 3D model URL' : 'Added image URL' }));
    setMediaUrlInput('');
  };

  const handleRemoveMedia = (index) => {
    setForm((prev) => ({
      ...prev,
      media: prev.media.filter((_, idx) => idx !== index),
    }));
  };

  const handleSetCoverMedia = (index) => {
    if (index === 0) return;
    setForm((prev) => {
      const next = [...prev.media];
      const [picked] = next.splice(index, 1);
      return { ...prev, media: [picked, ...next] };
    });
  };

  const handleToggleImage3d = (index) => {
    setForm((prev) => ({
      ...prev,
      media: prev.media.map((item, idx) => {
        if (idx !== index || item.type === 'glb') return item;
        return { ...item, type: item.type === 'image3d' ? 'image' : 'image3d' };
      }),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    dispatch(clearProductStorageError());

    if (form.media.length === 0) {
      dispatch(
        showToast({
          type: 'error',
          message: 'Please add at least 1 product image or .glb/.gltf 3D model.',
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

    const cleanCategory = (form.category || '').trim() || 'Vases & Vessels';
    const cleanCategoryKey = cleanCategory.toLowerCase();
    if (hiddenCategories.includes(cleanCategoryKey)) {
      const nextHidden = hiddenCategories.filter((c) => c !== cleanCategoryKey);
      setHiddenCategories(nextHidden);
      saveToStorage(STORAGE_KEYS.HIDDEN_CATEGORIES, nextHidden);
    }
    const existsInBar = categoryOptions.some((c) => c.toLowerCase() === cleanCategoryKey);
    if (!existsInBar) {
      const nextSaved = [...savedCategories, cleanCategory];
      setSavedCategories(nextSaved);
      saveToStorage(STORAGE_KEYS.CUSTOM_CATEGORIES, nextSaved);
    }

    const mediaPayload = buildProductMediaPayload(form.media);
    const restForm = { ...form };
    delete restForm.featured;

    const payload = {
      ...restForm,
      ...mediaPayload,
      name: (form.name || '').trim(),
      category: cleanCategory,
      price: normalizedPrice,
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

  const handleRemoveCategory = (cat, e) => {
    e.preventDefault();
    e.stopPropagation();
    const targetKey = String(cat || '').trim().toLowerCase();
    if (!targetKey) return;

    const nextSaved = savedCategories.filter(
      (item) => String(item || '').trim().toLowerCase() !== targetKey
    );
    setSavedCategories(nextSaved);
    saveToStorage(STORAGE_KEYS.CUSTOM_CATEGORIES, nextSaved);

    if (!hiddenCategories.includes(targetKey)) {
      const nextHidden = [...hiddenCategories, targetKey];
      setHiddenCategories(nextHidden);
      saveToStorage(STORAGE_KEYS.HIDDEN_CATEGORIES, nextHidden);
    }

    if ((form.category || '').trim().toLowerCase() === targetKey) {
      setForm((prev) => ({ ...prev, category: '' }));
    }

    dispatch(showToast({ message: `Removed "${cat}" from category list` }));
  };

  const first3dItem = form.media.find((m) => m.type === 'glb' || m.type === 'image3d');
  const remainingSlots = Math.max(0, MAX_PRODUCT_MEDIA - form.media.length);

  return (
    <div className="space-y-5">
      {storageError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700">
          {storageError}
        </div>
      )}

      <div className="rounded-2xl border border-slate-rim bg-porcelain p-4 sm:p-8">
        <div className="border-b border-slate-rim pb-4">
          <h1 className="font-serif text-2xl font-bold text-cobalt-ink sm:text-3xl">
            {isEditing ? `Edit ${existing.name}` : 'Add New Ceramic Product'}
          </h1>
          <p className="mt-1 text-xs text-cobalt-ink-muted sm:text-sm">
            Add product details and up to {MAX_PRODUCT_MEDIA} media items (images and .glb / .gltf models combined).
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* Basic Details */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-cobalt-ink">
                Product Name *
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={form.name}
                onChange={handleField('name')}
                placeholder="Solstice Azure Pitcher"
                className="input-box"
              />
            </div>

            <div ref={categoryBoxRef} className="relative">
              <label className="mb-1.5 block text-xs font-semibold text-cobalt-ink">
                Category *
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={form.category}
                  onFocus={() => setCategoryMenuOpen(true)}
                  onChange={(e) => {
                    handleField('category')(e);
                    setIsFilteringCategory(true);
                    setCategoryMenuOpen(true);
                  }}
                  placeholder="Select or type category..."
                  className="input-box pr-10"
                  role="combobox"
                  aria-expanded={categoryMenuOpen}
                  aria-autocomplete="list"
                />
                <button
                  type="button"
                  onClick={() => {
                    setIsFilteringCategory(false);
                    setCategoryMenuOpen((prev) => !prev);
                  }}
                  aria-label="Toggle category dropdown"
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-cobalt-ink-muted transition hover:text-azure-glaze"
                >
                  <svg
                    className={`h-4 w-4 transition-transform duration-200 ${
                      categoryMenuOpen ? 'rotate-180' : ''
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
              </div>

              {categoryMenuOpen && (
                <div className="absolute left-0 right-0 top-full z-20 mt-1.5 max-h-56 overflow-y-auto rounded-xl border border-slate-rim bg-porcelain-light py-1 shadow-warm">
                  {visibleCategories.length === 0 ? (
                    <p className="px-4 py-2.5 text-xs text-cobalt-ink-muted">
                      {categoryOptions.length === 0
                        ? 'No saved categories. Type a new category above.'
                        : `No category starting with "${form.category.trim()}" — publish to add it.`}
                    </p>
                  ) : (
                    visibleCategories.map((cat) => {
                      const isSelected =
                        (form.category || '').trim().toLowerCase() === cat.toLowerCase();
                      return (
                        <div
                          key={cat}
                          className={`flex items-center justify-between transition ${
                            isSelected ? 'bg-azure-glaze text-white' : 'text-cobalt-ink hover:bg-mist-wall'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setForm((prev) => ({ ...prev, category: cat }));
                              setIsFilteringCategory(false);
                              setCategoryMenuOpen(false);
                            }}
                            className={`flex flex-1 items-center justify-between px-4 py-2 text-left text-sm ${
                              isSelected ? 'font-semibold text-white' : 'text-cobalt-ink'
                            }`}
                          >
                            <span>{cat}</span>
                            {isSelected && <span className="text-xs">✓</span>}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleRemoveCategory(cat, e)}
                            title={`Remove ${cat}`}
                            aria-label={`Remove ${cat} category`}
                            className={`mr-2 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs transition ${
                              isSelected
                                ? 'text-white/85 hover:bg-white/20 hover:text-white'
                                : 'text-cobalt-ink-muted hover:bg-red-100 hover:text-red-600'
                            }`}
                          >
                            ✕
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-cobalt-ink">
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
              <label className="mb-1.5 block text-xs font-semibold text-cobalt-ink">SKU</label>
              <input
                type="text"
                value={form.sku}
                onChange={handleField('sku')}
                className="input-box"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-cobalt-ink">Dimensions</label>
              <input
                type="text"
                value={form.dimensions}
                onChange={handleField('dimensions')}
                className="input-box"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-cobalt-ink">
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
              <label className="mb-1.5 block text-xs font-semibold text-cobalt-ink">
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
              <label className="mb-1.5 block text-xs font-semibold text-cobalt-ink">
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

          {/* Unified Product Media Section: Images + .GLB / .GLTF combined max 10 */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingMedia(true);
            }}
            onDragLeave={() => setIsDraggingMedia(false)}
            onDrop={handleMediaDrop}
            className={`space-y-4 rounded-2xl border p-4 transition sm:p-5 ${
              isDraggingMedia
                ? 'border-azure-glaze bg-porcelain ring-2 ring-azure-glaze/30'
                : 'border-slate-rim bg-porcelain-light'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-cobalt-ink">
                  Product Media ({form.media.length} / {MAX_PRODUCT_MEDIA})
                </p>
                <p className="text-[11px] text-cobalt-ink-muted">
                  Add up to {MAX_PRODUCT_MEDIA} items total (any combination of images and .glb / .gltf 3D models). Slot #1 appears as the main product cover.
                </p>
              </div>
              <label
                className={`rounded-full px-4 py-2 text-xs font-semibold text-white transition ${
                  remainingSlots === 0
                    ? 'cursor-not-allowed bg-slate-rim opacity-70'
                    : 'cursor-pointer bg-azure-glaze hover:bg-azure-glaze-hover'
                }`}
              >
                {uploadingMedia
                  ? 'Uploading...'
                  : `+ Add Images / .GLB / .GLTF (${form.media.length}/${MAX_PRODUCT_MEDIA})`}
                <input
                  type="file"
                  accept="image/*,.glb,.gltf,model/gltf-binary,model/gltf+json"
                  multiple
                  disabled={remainingSlots === 0}
                  onChange={handleUnifiedMediaUpload}
                  className="hidden"
                />
              </label>
            </div>

            {form.media.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {form.media.map((item, idx) => (
                  <div
                    key={item.id || `${item.url.slice(0, 24)}-${idx}`}
                    className={`group relative overflow-hidden rounded-xl border bg-porcelain p-1.5 ${
                      item.type === 'glb' || item.type === 'image3d'
                        ? 'border-azure-glaze'
                        : 'border-slate-rim'
                    }`}
                  >
                    {item.type === 'glb' ? (
                      <div className="flex aspect-[4/3] w-full flex-col items-center justify-center rounded-lg bg-porcelain-light px-2 text-center">
                        <span className="rounded-full bg-azure-glaze px-2.5 py-1 text-xs font-bold text-white">
                          3D GLB / GLTF
                        </span>
                        <span className="mt-1.5 line-clamp-1 text-[10px] text-cobalt-ink-muted">
                          {item.url.startsWith('/uploads/')
                            ? item.url.split('/').pop()
                            : '3D model attached'}
                        </span>
                      </div>
                    ) : (
                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-porcelain-light">
                        <img
                          src={item.url}
                          alt={`Product media ${idx + 1}`}
                          className="h-full w-full object-contain"
                        />
                        {item.type === 'image3d' && (
                          <span className="absolute left-1.5 top-1.5 rounded-full bg-azure-glaze px-2 py-0.5 text-[10px] font-semibold text-white">
                            3D Tilt
                          </span>
                        )}
                      </div>
                    )}

                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 px-0.5">
                      {idx === 0 ? (
                        <span className="rounded-full border border-slate-rim bg-porcelain-light px-2 py-0.5 text-[10px] font-semibold text-cobalt-ink">
                          Cover
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSetCoverMedia(idx)}
                          className="text-[10px] font-semibold text-azure-glaze hover:underline"
                        >
                          Set Cover
                        </button>
                      )}

                      {item.type !== 'glb' && (
                        <button
                          type="button"
                          onClick={() => handleToggleImage3d(idx)}
                          className="text-[10px] font-semibold text-cobalt-ink-soft hover:text-azure-glaze hover:underline"
                          title="Toggle 3D perspective tilt on this image"
                        >
                          {item.type === 'image3d' ? 'Make Photo' : 'Set 3D'}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleRemoveMedia(idx)}
                        className="rounded-full border border-red-200 bg-porcelain-light px-2 py-0.5 text-[10px] font-semibold text-red-700 hover:bg-red-50"
                        aria-label="Remove media item"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}

                {remainingSlots > 0 && (
                  <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-rim bg-porcelain/70 p-3 text-center transition hover:border-azure-glaze hover:bg-porcelain">
                    <span className="text-lg font-bold text-azure-glaze">+</span>
                    <span className="mt-1 text-[11px] font-semibold text-cobalt-ink">
                      Add Media
                    </span>
                    <span className="mt-0.5 text-[10px] text-cobalt-ink-muted">
                      {remainingSlots} slot(s) left
                    </span>
                    <input
                      type="file"
                      accept="image/*,.glb,.gltf,model/gltf-binary,model/gltf+json"
                      multiple
                      onChange={handleUnifiedMediaUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-rim bg-porcelain/60 p-6 text-center">
                <p className="text-xs font-medium text-cobalt-ink">
                  No media added yet (0 / {MAX_PRODUCT_MEDIA}).
                </p>
                <p className="mt-1 text-[11px] text-cobalt-ink-muted">
                  Select or drag &amp; drop up to {MAX_PRODUCT_MEDIA} files (images and .glb / .gltf 3D models combined).
                </p>
              </div>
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
                className="rounded-xl border border-slate-rim bg-porcelain px-4 py-2 text-xs font-semibold text-cobalt-ink hover:border-azure-glaze"
              >
                Add URL
              </button>
            </div>

            {first3dItem && (
              <div className="pt-2">
                <p className="mb-1.5 text-xs font-semibold text-cobalt-ink">Live 3D Preview</p>
                <div className="rounded-2xl border border-slate-rim bg-porcelain p-2">
                  <Suspense
                    fallback={
                      <Scene3DLoader
                        className="h-[220px] w-full"
                        label="Loading 3D preview..."
                      />
                    }
                  >
                    <CeramicScene3D
                      key={first3dItem.url}
                      mode="single"
                      model3dType={first3dItem.type === 'glb' ? 'glb' : 'image3d'}
                      model3dUrl={first3dItem.type === 'glb' ? first3dItem.url : ''}
                      image3dUrl={first3dItem.type === 'image3d' ? first3dItem.url : ''}
                      productName={form.name || 'Ceramic'}
                      className="h-[220px] w-full"
                    />
                  </Suspense>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm text-cobalt-ink">
              <input
                type="checkbox"
                checked={form.inStock !== false}
                onChange={(e) => setForm((p) => ({ ...p, inStock: e.target.checked }))}
                className="accent-azure-glaze"
              />
              In Stock &amp; Ready to Ship
            </label>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-rim/60 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <Link to="/admin/products" className="btn-secondary w-full text-center sm:w-auto">
              Cancel
            </Link>

            <button type="submit" className="btn-primary w-full px-8 sm:w-auto">
              {isEditing ? 'Save Changes' : 'Publish Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminProductFormPage() {
  const { id } = useParams();
  const products = useSelector((state) => state.products.items);
  const existing = products.find((p) => p.id === id);

  return (
    <ProductFormContent
      key={`${id || 'new'}-${existing ? 'ready' : 'missing'}`}
      id={id}
      existing={existing}
    />
  );
}
