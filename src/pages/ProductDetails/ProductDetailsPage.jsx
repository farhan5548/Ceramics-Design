import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import CeramicScene3D from '../../components/common/CeramicScene3D';
import { toggleFavorite } from '../../features/favorites/favoritesSlice';
import { showToast } from '../../features/ui/uiSlice';
import { formatPKR, hasProductPrice } from '../../utils/currency';

function buildProductWhatsAppUrl(product, settings) {
  const cleanNumber = (settings?.whatsapp || '923005550194').replace(/[^\d]/g, '');
  const lines = [
    `Hello ${settings?.companyName || 'Sunrise Ceramics'}! I would like to inquire about this product:`,
    '',
    `*Product:* ${product.name}`,
    product.category ? `*Category:* ${product.category}` : '',
    product.sku ? `*SKU:* ${product.sku}` : '',
    hasProductPrice(product.price) ? `*Price:* ${formatPKR(product.price)}` : '',
    product.dimensions ? `*Dimensions:* ${product.dimensions}` : '',
    product.material ? `*Clay Body:* ${product.material}` : '',
    product.glaze ? `*Glaze Finish:* ${product.glaze}` : '',
    product.description ? `*Description:* ${product.description}` : '',
    product.details ? `*Details & Care:* ${product.details}` : '',
  ].filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''));

  return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export default function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const products = useSelector((state) => state.products.items);
  const favoriteIds = useSelector((state) => state.favorites.ids);
  const siteSettings = useSelector((state) => state.ui.siteSettings);
  const product = products.find((item) => item.id === id);

  const images = Array.isArray(product?.images) ? product.images : [];
  const hasGlbModel = Boolean(product?.model3dUrl && product.model3dUrl.trim());
  const has3dImage = Boolean(product?.image3dUrl && product.image3dUrl.trim());
  const has3dAsset = hasGlbModel || has3dImage;

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [viewMode, setViewMode] = useState(() =>
    images.length === 0 && has3dAsset ? '3d' : 'gallery'
  ); // 'gallery' | '3d'

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-serif text-4xl font-semibold text-espresso">Piece Not Found</h1>
        <p className="mt-3 text-sm text-espresso-muted">
          This ceramic piece may have been retired from the current kiln catalog.
        </p>
        <Link
          to="/products"
          className="mt-6 inline-flex rounded-full bg-terracotta px-6 py-3 text-xs font-semibold text-oatmeal-light hover:bg-terracotta-hover"
        >
          Back to Products
        </Link>
      </div>
    );
  }

  const activeImage = images[selectedImageIdx] || images[0] || '';
  const isFavorite = favoriteIds.includes(product.id);
  const relatedProducts = products.filter((p) => p.id !== product.id).slice(0, 3);
  const whatsappInquiryUrl = buildProductWhatsAppUrl(product, siteSettings);

  return (
    <div className="mx-auto max-w-7xl overflow-x-hidden px-4 py-10 sm:px-6 lg:px-8">
      <nav className="mb-6 flex flex-wrap items-center gap-2 text-xs text-espresso-muted">
        <Link to="/" className="hover:text-terracotta">
          Home
        </Link>
        <span>/</span>
        <Link to="/products" className="hover:text-terracotta">
          Products
        </Link>
        <span>/</span>
        <span className="text-espresso font-medium">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Left: Multi-Image Gallery & 3D Viewer */}
        <div className="min-w-0 lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setViewMode('gallery')}
              className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                viewMode === 'gallery'
                  ? 'border-terracotta bg-terracotta text-oatmeal-light shadow-sm'
                  : 'border-oak bg-oatmeal text-espresso-soft hover:border-terracotta'
              }`}
            >
              Studio Photos ({images.length})
            </button>

            <div className="flex flex-wrap items-center gap-2">
              {has3dAsset && (
                <button
                  type="button"
                  onClick={() => setViewMode((prev) => (prev === '3d' ? 'gallery' : '3d'))}
                  className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                    viewMode === '3d'
                      ? 'border-terracotta bg-terracotta text-oatmeal-light shadow-sm'
                      : 'border-oak bg-oatmeal text-espresso hover:border-terracotta'
                  }`}
                >
                  {viewMode === '3d' ? 'Viewing 3D Image' : 'View 3D Image'}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  dispatch(toggleFavorite(product.id));
                  dispatch(
                    showToast({
                      message: isFavorite ? 'Removed from favorites' : 'Added to favorites',
                    })
                  );
                }}
                className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                  isFavorite
                    ? 'border-terracotta bg-terracotta text-oatmeal-light'
                    : 'border-oak bg-oatmeal text-espresso hover:border-terracotta'
                }`}
              >
                {isFavorite ? '♥ Favorited' : '♡ Favorite'}
              </button>
            </div>
          </div>

          {viewMode === '3d' && has3dAsset ? (
            <div className="rounded-3xl border border-oak bg-oatmeal p-2.5 sm:p-3">
              <CeramicScene3D
                mode="single"
                model3dType={hasGlbModel ? 'glb' : 'image3d'}
                model3dUrl={hasGlbModel ? product.model3dUrl : ''}
                image3dUrl={hasGlbModel ? '' : product.image3dUrl}
                productName={product.name}
                className="h-[320px] w-full sm:h-[440px]"
              />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-3xl border border-oak bg-oatmeal p-3 shadow-warm">
                {activeImage ? (
                  <img
                    src={activeImage}
                    alt={`${product.name} view ${selectedImageIdx + 1}`}
                    className="h-full w-full rounded-2xl object-contain"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center rounded-2xl bg-oatmeal-light text-sm text-espresso-muted">
                    No product photos uploaded yet
                  </div>
                )}
              </div>

              {images.length > 1 && (
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {images.map((imgUrl, idx) => (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setSelectedImageIdx(idx)}
                      className={`aspect-[4/3] overflow-hidden rounded-2xl border-2 bg-oatmeal p-1 transition ${
                        idx === selectedImageIdx
                          ? 'border-terracotta shadow'
                          : 'border-oak/60 opacity-80 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={imgUrl}
                        alt={`${product.name} thumbnail ${idx + 1}`}
                        className="h-full w-full rounded-xl object-contain"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Product Info & Actions */}
        <div className="min-w-0 lg:col-span-5">
          <span className="inline-block rounded-full border border-oak bg-oatmeal px-3.5 py-1 text-xs font-semibold text-terracotta">
            {product.category}
          </span>
          <h1 className="mt-3 break-words font-serif text-3xl font-bold text-espresso sm:text-4xl">
            {product.name}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            {hasProductPrice(product.price) && (
              <span className="text-2xl font-bold text-espresso">{formatPKR(product.price)}</span>
            )}
            <span className="text-xs text-espresso-muted">
              SKU: {product.sku || 'SC-STUDIO'} · {product.inStock !== false ? 'Available in Studio' : 'Made to Order'}
            </span>
          </div>

          <p className="mt-5 break-words text-sm leading-relaxed text-espresso-soft sm:text-base">
            {product.description}
          </p>

          {product.details && (
            <div className="mt-5 rounded-2xl border border-oak bg-oatmeal p-4 text-sm leading-relaxed text-espresso-soft">
              <p className="text-xs font-semibold uppercase tracking-wider text-espresso">
                Kiln &amp; Care Notes
              </p>
              <p className="mt-1.5">{product.details}</p>
            </div>
          )}

          <dl className="mt-6 divide-y divide-oak border-y border-oak text-sm">
            <div className="flex justify-between gap-4 py-3">
              <dt className="shrink-0 text-espresso-muted">Dimensions</dt>
              <dd className="text-right font-medium text-espresso">
                {product.dimensions || 'Handcrafted Studio Size'}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="shrink-0 text-espresso-muted">Clay Body</dt>
              <dd className="text-right font-medium text-espresso">
                {product.material || 'High-Fire Stoneware'}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="shrink-0 text-espresso-muted">Glaze Finish</dt>
              <dd className="text-right font-medium text-espresso">
                {product.glaze || 'Mineral Satin'}
              </dd>
            </div>
          </dl>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => navigate(`/book-meeting?product=${encodeURIComponent(product.name)}`)}
              className="flex-1 rounded-full bg-terracotta px-6 py-3.5 text-center text-sm font-semibold text-oatmeal-light shadow transition hover:bg-terracotta-hover"
            >
              Book a Meeting
            </button>
            <a
              href={whatsappInquiryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#15803D] px-6 py-3.5 text-center text-sm font-semibold text-oatmeal-light shadow transition hover:bg-[#166534]"
            >
              <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.531.078-1.203.109-1.938-.125-.453-.141-1.031-.344-1.766-.656-3.094-1.328-5.109-4.453-5.266-4.656-.156-.203-1.266-1.688-1.266-3.219 0-1.531.797-2.281 1.078-2.594.281-.313.609-.391.813-.391.203 0 .406 0 .594.016.188.016.438-.078.688.531.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.094.203-.141.328-.297.5-.156.172-.313.391-.453.516-.156.141-.313.297-.141.594.172.297.766 1.266 1.641 2.047 1.125 1 2.078 1.313 2.375 1.469.297.156.469.125.641-.078.172-.203.75-.875.953-1.172.203-.297.406-.25.672-.156.266.094 1.719.813 2.016.953.297.141.484.219.563.344.078.125.078.734-.172 1.438z" />
              </svg>
              <span>Send Product Inquiry</span>
            </a>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-16 border-t border-oak pt-12">
          <h2 className="font-serif text-3xl font-semibold text-espresso">Complementary Pieces</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-3">
            {relatedProducts.map((item) => (
              <Link
                key={item.id}
                to={`/products/${item.id}`}
                onClick={() => {
                  setSelectedImageIdx(0);
                  const nextImgs = Array.isArray(item.images) ? item.images : [];
                  const nextHas3d = Boolean(item.model3dUrl?.trim() || item.image3dUrl?.trim());
                  setViewMode(nextImgs.length === 0 && nextHas3d ? '3d' : 'gallery');
                }}
                className="group overflow-hidden rounded-2xl border border-oak bg-oatmeal transition hover:-translate-y-1 hover:border-terracotta hover:shadow-warm"
              >
                {item.images?.[0] ? (
                  <div className="aspect-[4/3] w-full overflow-hidden bg-oatmeal-light p-2">
                    <img
                      src={item.images[0]}
                      alt={item.name}
                      className="h-full w-full object-contain transition duration-300 group-hover:scale-105"
                    />
                  </div>
                ) : (
                  <div className="flex aspect-[4/3] w-full items-center justify-center bg-oatmeal-light text-xs text-espresso-muted">
                    No photo
                  </div>
                )}
                <div className="p-4">
                  <h3 className="font-serif text-lg font-semibold text-espresso group-hover:text-terracotta">
                    {item.name}
                  </h3>
                  {hasProductPrice(item.price) && (
                    <p className="mt-1 text-sm font-semibold text-espresso">{formatPKR(item.price)}</p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
