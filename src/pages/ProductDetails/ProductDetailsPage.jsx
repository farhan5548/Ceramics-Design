import { lazy, Suspense, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Scene3DLoader from '../../components/common/Scene3DLoader';
import ShimmerImage from '../../components/common/ShimmerImage';
import ProductCard from '../../components/products/ProductCard';
import { toggleFavorite } from '../../features/favorites/favoritesSlice';
import { showToast } from '../../features/ui/uiSlice';
import { formatPKR, hasProductPrice } from '../../utils/currency';
import { getProductMediaList } from '../../utils/productMedia';

const CeramicScene3D = lazy(() => import('../../components/common/CeramicScene3D'));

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

function ProductDetailsContent({ id }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const products = useSelector((state) => state.products.items);
  const isHydratingProducts = useSelector((state) => state.products.isHydrating);
  const favoriteIds = useSelector((state) => state.favorites.ids);
  const siteSettings = useSelector((state) => state.ui.siteSettings);
  const product = products.find((item) => item.id === id);

  const mediaList = getProductMediaList(product);
  const [selectedIdx, setSelectedIdx] = useState(0);

  if (isHydratingProducts && !product) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Scene3DLoader className="aspect-[4/3] w-full rounded-3xl" label="Loading ceramic piece..." />
          </div>
          <div className="space-y-4 lg:col-span-5">
            <div className="shimmer-porcelain h-6 w-28 rounded-full" />
            <div className="shimmer-porcelain h-10 w-3/4 rounded-xl" />
            <div className="shimmer-porcelain h-6 w-1/3 rounded-lg" />
            <div className="space-y-2 pt-4">
              <div className="shimmer-porcelain h-4 w-full rounded" />
              <div className="shimmer-porcelain h-4 w-5/6 rounded" />
              <div className="shimmer-porcelain h-4 w-2/3 rounded" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-serif text-4xl font-semibold text-cobalt-ink">Piece Not Found</h1>
        <p className="mt-3 text-sm text-cobalt-ink-muted">
          This ceramic piece may have been retired from the current kiln catalog.
        </p>
        <Link
          to="/products"
          className="mt-6 inline-flex rounded-full bg-azure-glaze px-6 py-3 text-xs font-semibold text-white hover:bg-azure-glaze-hover"
        >
          Back to Products
        </Link>
      </div>
    );
  }

  const safeIdx = mediaList.length > 0 ? selectedIdx % mediaList.length : 0;
  const activeMedia = mediaList[safeIdx] || null;
  const first3dIdx = mediaList.findIndex((m) => m.type === 'glb' || m.type === 'image3d');
  const has3dAsset = first3dIdx !== -1;
  const isViewing3d = activeMedia?.type === 'glb' || activeMedia?.type === 'image3d';
  const isFavorite = favoriteIds.includes(product.id);
  const relatedProducts = products.filter((p) => p.id !== product.id).slice(0, 3);
  const whatsappInquiryUrl = buildProductWhatsAppUrl(product, siteSettings);

  return (
    <div className="mx-auto max-w-7xl overflow-x-hidden px-4 py-10 sm:px-6 lg:px-8">
      <nav className="mb-6 flex flex-wrap items-center gap-2 text-xs text-cobalt-ink-muted">
        <Link to="/" className="hover:text-azure-glaze">
          Home
        </Link>
        <span>/</span>
        <Link to="/products" className="hover:text-azure-glaze">
          Products
        </Link>
        <span>/</span>
        <span className="font-medium text-cobalt-ink">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Left: Unified Multi-Media Gallery (Images + .GLB/.GLTF + 3D Viewer) */}
        <div className="min-w-0 lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-slate-rim bg-porcelain px-3.5 py-1.5 text-xs font-semibold text-cobalt-ink">
                Studio Gallery ({mediaList.length})
              </span>

              {has3dAsset && (
                <button
                  type="button"
                  onClick={() => {
                    if (isViewing3d) {
                      const firstImgIdx = mediaList.findIndex((m) => m.type === 'image');
                      if (firstImgIdx !== -1) setSelectedIdx(firstImgIdx);
                    } else {
                      setSelectedIdx(first3dIdx);
                    }
                  }}
                  className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                    isViewing3d
                      ? 'border-azure-glaze bg-azure-glaze text-white shadow-sm'
                      : 'border-slate-rim bg-porcelain text-cobalt-ink hover:border-azure-glaze'
                  }`}
                >
                  {isViewing3d ? 'Viewing 3D' : 'View 3D'}
                </button>
              )}
            </div>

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
                  ? 'border-azure-glaze bg-azure-glaze text-white'
                  : 'border-slate-rim bg-porcelain text-cobalt-ink hover:border-azure-glaze'
              }`}
            >
              {isFavorite ? '♥ Favorited' : '♡ Favorite'}
            </button>
          </div>

          <div className="space-y-4">
            {isViewing3d && activeMedia ? (
              <div className="rounded-3xl border border-slate-rim bg-porcelain p-2.5 sm:p-3">
                <Suspense
                  fallback={
                    <Scene3DLoader
                      className="h-[320px] w-full sm:h-[440px]"
                      label={`Loading ${product.name} in 3D...`}
                    />
                  }
                >
                  <CeramicScene3D
                    key={activeMedia.url}
                    mode="single"
                    model3dType={activeMedia.type === 'glb' ? 'glb' : 'image3d'}
                    model3dUrl={activeMedia.type === 'glb' ? activeMedia.url : ''}
                    image3dUrl={activeMedia.type === 'image3d' ? activeMedia.url : ''}
                    productName={product.name}
                    className="h-[320px] w-full sm:h-[440px]"
                  />
                </Suspense>
              </div>
            ) : (
              <div className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-3xl border border-slate-rim bg-porcelain p-3 shadow-warm">
                {activeMedia?.url ? (
                  <ShimmerImage
                    src={activeMedia.url}
                    alt={`${product.name} view ${safeIdx + 1}`}
                    loading="eager"
                    decoding="async"
                    wrapperClassName="relative h-full w-full overflow-hidden rounded-2xl"
                    shimmerClassName="rounded-2xl"
                    className="h-full w-full rounded-2xl object-contain"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center rounded-2xl bg-porcelain-light text-sm text-cobalt-ink-muted">
                    No product media uploaded yet
                  </div>
                )}
              </div>
            )}

            {mediaList.length > 1 && (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                {mediaList.map((item, idx) => (
                  <button
                    key={item.id || `${item.url}-${idx}`}
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    className={`relative aspect-[4/3] overflow-hidden rounded-2xl border-2 bg-porcelain p-1 transition ${
                      idx === safeIdx
                        ? 'border-azure-glaze shadow'
                        : 'border-slate-rim/60 opacity-80 hover:opacity-100'
                    }`}
                  >
                    {item.type === 'glb' ? (
                      <div className="flex h-full w-full flex-col items-center justify-center rounded-xl bg-porcelain-light px-1 text-center">
                        <span className="rounded-full bg-azure-glaze px-2 py-0.5 text-[10px] font-bold text-white">
                          3D GLB
                        </span>
                        <span className="mt-1 text-[10px] font-medium text-cobalt-ink-muted">
                          Model #{idx + 1}
                        </span>
                      </div>
                    ) : (
                      <>
                        <ShimmerImage
                          src={item.url}
                          alt={`${product.name} thumbnail ${idx + 1}`}
                          loading="lazy"
                          decoding="async"
                          wrapperClassName="relative h-full w-full overflow-hidden rounded-xl"
                          className="h-full w-full rounded-xl object-contain"
                        />
                        {item.type === 'image3d' && (
                          <span className="absolute left-1.5 top-1.5 rounded-full bg-azure-glaze px-1.5 py-0.5 text-[9px] font-bold text-white">
                            3D
                          </span>
                        )}
                      </>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Product Info & Actions */}
        <div className="min-w-0 lg:col-span-5">
          <span className="inline-block rounded-full border border-slate-rim bg-porcelain px-3.5 py-1 text-xs font-semibold text-azure-glaze">
            {product.category}
          </span>
          <h1 className="mt-3 break-words font-serif text-3xl font-bold text-cobalt-ink sm:text-4xl">
            {product.name}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            {hasProductPrice(product.price) && (
              <span className="text-2xl font-bold text-cobalt-ink">{formatPKR(product.price)}</span>
            )}
            <span className="text-xs text-cobalt-ink-muted">
              SKU: {product.sku || 'SC-STUDIO'} · {product.inStock !== false ? 'Available in Studio' : 'Made to Order'}
            </span>
          </div>

          <p className="mt-5 break-words text-sm leading-relaxed text-cobalt-ink-soft sm:text-base">
            {product.description}
          </p>

          {product.details && (
            <div className="mt-5 rounded-2xl border border-slate-rim bg-porcelain p-4 text-sm leading-relaxed text-cobalt-ink-soft">
              <p className="text-xs font-semibold uppercase tracking-wider text-cobalt-ink">
                Kiln &amp; Care Notes
              </p>
              <p className="mt-1.5">{product.details}</p>
            </div>
          )}

          <dl className="mt-6 divide-y divide-slate-rim border-y border-slate-rim text-sm">
            <div className="flex justify-between gap-4 py-3">
              <dt className="shrink-0 text-cobalt-ink-muted">Dimensions</dt>
              <dd className="text-right font-medium text-cobalt-ink">
                {product.dimensions || 'Handcrafted Studio Size'}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="shrink-0 text-cobalt-ink-muted">Clay Body</dt>
              <dd className="text-right font-medium text-cobalt-ink">
                {product.material || 'High-Fire Stoneware'}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="shrink-0 text-cobalt-ink-muted">Glaze Finish</dt>
              <dd className="text-right font-medium text-cobalt-ink">
                {product.glaze || 'Mineral Satin'}
              </dd>
            </div>
          </dl>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => navigate(`/book-meeting?product=${encodeURIComponent(product.name)}`)}
              className="btn-primary flex-1 py-3.5 text-center"
            >
              Book a Meeting
            </button>
            <a
              href={whatsappInquiryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#15803D] px-6 py-3.5 text-center text-sm font-semibold text-porcelain-light shadow transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#166534] hover:shadow-md active:translate-y-0 active:scale-[0.97]"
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
        <section className="mt-16 border-t border-slate-rim pt-12">
          <h2 className="font-serif text-3xl font-semibold text-cobalt-ink">Complementary Pieces</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-3">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function ProductDetailsPage() {
  const { id } = useParams();
  return <ProductDetailsContent key={id} id={id} />;
}
