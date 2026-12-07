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
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <Scene3DLoader
              className="h-[320px] w-full rounded-3xl sm:h-[400px] lg:h-[calc(100vh-150px)]"
              label="Loading ceramic piece..."
            />
          </div>
          <div className="space-y-4 rounded-3xl border border-slate-rim bg-porcelain p-5 lg:col-span-6">
            <div className="shimmer-porcelain h-6 w-28 rounded-full" />
            <div className="shimmer-porcelain h-9 w-3/4 rounded-xl" />
            <div className="shimmer-porcelain h-6 w-1/3 rounded-lg" />
            <div className="space-y-2 pt-3">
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
        <div className="rounded-3xl border border-slate-rim bg-porcelain p-10 shadow-warm">
          <h1 className="font-serif text-4xl font-semibold text-cobalt-ink">Piece Not Found</h1>
          <p className="mt-3 text-sm text-cobalt-ink-muted">
            This ceramic piece may have been retired from the current kiln catalog.
          </p>
          <Link to="/products" className="btn-primary mt-6 inline-flex px-6 py-3 text-xs">
            Back to Products
          </Link>
        </div>
      </div>
    );
  }

  const safeIdx = mediaList.length > 0 ? selectedIdx % mediaList.length : 0;
  const activeMedia = mediaList[safeIdx] || null;
  const first3dIdx = mediaList.findIndex((m) => m.type === 'glb' || m.type === 'image3d');
  const firstImgIdx = mediaList.findIndex((m) => m.type === 'image');
  const has3dAsset = first3dIdx !== -1;
  const isViewing3d = activeMedia?.type === 'glb' || activeMedia?.type === 'image3d';
  const isFavorite = favoriteIds.includes(product.id);
  const relatedProducts = products.filter((p) => p.id !== product.id).slice(0, 4);
  const whatsappInquiryUrl = buildProductWhatsAppUrl(product, siteSettings);

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      dispatch(showToast({ message: 'Product link copied to clipboard' }));
    } catch {
      dispatch(showToast({ message: `Viewing ${product.name}` }));
    }
  };

  const handleToggleFavorite = () => {
    dispatch(toggleFavorite(product.id));
    dispatch(
      showToast({
        message: isFavorite ? 'Removed from favorites' : 'Added to favorites',
      })
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-3.5 py-3 sm:px-6 sm:py-4 lg:px-8">
      {/* Compact Top Breadcrumb & Quick Actions */}
      <div className="mb-3 hidden flex-wrap items-center justify-between gap-2 sm:flex">
        <nav className="flex flex-wrap items-center gap-1.5 text-xs text-cobalt-ink-muted">
          <Link to="/" className="transition hover:text-azure-glaze">
            Home
          </Link>
          <span>/</span>
          <Link to="/products" className="transition hover:text-azure-glaze">
            Products
          </Link>
          <span>/</span>
          <span className="max-w-[190px] truncate font-semibold text-cobalt-ink sm:max-w-md">
            {product.name}
          </span>
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="rounded-full border border-slate-rim bg-porcelain px-3 py-1 text-xs font-semibold text-cobalt-ink transition hover:border-azure-glaze hover:text-azure-glaze"
          >
            Share Piece
          </button>
          <button
            type="button"
            onClick={handleToggleFavorite}
            className={`rounded-full border px-3.5 py-1 text-xs font-semibold transition ${
              isFavorite
                ? 'animate-heart-pop border-azure-glaze bg-azure-glaze text-white shadow-sm'
                : 'border-slate-rim bg-porcelain text-cobalt-ink hover:border-azure-glaze hover:text-azure-glaze'
            }`}
          >
            {isFavorite ? '♥ Favorited' : '♡ Favorite'}
          </button>
        </div>
      </div>

      {/* Single-Screen Showcase Grid */}
      <div className="grid items-stretch gap-4 sm:gap-5 lg:grid-cols-12 lg:gap-6">
        {/* Left: Full-Frame Edge-to-Edge Viewer Matched to Right Card Height */}
        <div className="order-1 relative h-[320px] min-w-0 overflow-hidden rounded-3xl border border-slate-rim bg-porcelain-light shadow-warm sm:h-[380px] lg:col-span-6 lg:h-full">
          {/* Top-Left View Mode Pills (3D optional) & Top-Right Counter */}
          <div className="pointer-events-none absolute inset-x-3.5 top-3.5 z-20 flex items-center justify-between gap-2">
            <div className="pointer-events-auto flex items-center gap-1.5">
              {has3dAsset && (
                <>
                  {firstImgIdx !== -1 && (
                    <button
                      type="button"
                      onClick={() => setSelectedIdx(firstImgIdx)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold backdrop-blur-md transition ${
                        !isViewing3d
                          ? 'bg-azure-glaze/90 text-white shadow-sm'
                          : 'border border-white/50 bg-transparent text-white drop-shadow-[0_1px_2px_rgba(19,38,56,0.75)] hover:bg-porcelain-light/25'
                      }`}
                    >
                      Photos
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedIdx(first3dIdx)}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold backdrop-blur-md transition ${
                      isViewing3d
                        ? 'bg-azure-glaze/90 text-white shadow-sm'
                        : 'border border-white/50 bg-transparent text-white drop-shadow-[0_1px_2px_rgba(19,38,56,0.75)] hover:bg-porcelain-light/25'
                    }`}
                  >
                    3D View
                  </button>
                </>
              )}
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleFavorite}
                aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                aria-pressed={isFavorite}
                className={`flex h-9 w-9 items-center justify-center rounded-full border border-slate-rim text-lg shadow-sm backdrop-blur-sm transition sm:hidden ${
                  isFavorite
                    ? 'animate-heart-pop bg-azure-glaze text-white'
                    : 'bg-porcelain-light/95 text-cobalt-ink hover:text-azure-glaze'
                }`}
              >
                {isFavorite ? '♥' : '♡'}
              </button>
            </div>
          </div>

          {isViewing3d && activeMedia ? (
            <Suspense
              fallback={
                <Scene3DLoader
                  className="h-full w-full rounded-none"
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
                className="h-full w-full rounded-none"
              />
            </Suspense>
          ) : activeMedia?.url ? (
            <div className="relative h-full w-full overflow-hidden">
              {mediaList.map((media, idx) =>
                media.type === 'image' ? (
                  <div
                    key={media.id || `${media.url}-${idx}`}
                    aria-hidden={idx !== safeIdx}
                    className={`ceramic-slide-fade absolute inset-0 ${
                      idx === safeIdx
                        ? 'scale-100 opacity-100'
                        : 'pointer-events-none scale-[1.03] opacity-0'
                    }`}
                  >
                    <ShimmerImage
                      src={media.url}
                      alt={`${product.name} studio angle ${idx + 1}`}
                      loading={idx === safeIdx ? 'eager' : 'lazy'}
                      decoding="async"
                      wrapperClassName="relative h-full w-full overflow-hidden"
                      shimmerClassName="rounded-none"
                      className="h-full w-full object-cover object-center"
                    />
                  </div>
                ) : null
              )}
            </div>
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm text-cobalt-ink-muted">
              No product media uploaded yet
            </div>
          )}

          {/* Transparent Navigation Arrows & Bottom Indicator Dots */}
          {mediaList.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setSelectedIdx((prev) => (prev - 1 + mediaList.length) % mediaList.length)
                }
                aria-label="Previous product view"
                className="absolute left-2.5 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border-0 bg-transparent text-2xl font-bold text-white drop-shadow-[0_1px_4px_rgba(19,38,56,0.85)] transition hover:scale-125 hover:bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azure-glaze"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => setSelectedIdx((prev) => (prev + 1) % mediaList.length)}
                aria-label="Next product view"
                className="absolute right-2.5 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border-0 bg-transparent text-2xl font-bold text-white drop-shadow-[0_1px_4px_rgba(19,38,56,0.85)] transition hover:scale-125 hover:bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azure-glaze"
              >
                ›
              </button>

              <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-cobalt-ink/30 px-2.5 py-1 backdrop-blur-md">
                {mediaList.map((m, idx) => (
                  <button
                    key={m.id || idx}
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    aria-label={`Select view ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      idx === safeIdx ? 'w-5 bg-white' : 'w-1.5 bg-white/55 hover:bg-white/85'
                    }`}
                  />
                ))}
              </div>
              <span
                aria-label={`View ${safeIdx + 1} of ${mediaList.length}`}
                className="absolute bottom-3 right-3 z-20 rounded-full bg-cobalt-ink/35 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md"
              >
                {safeIdx + 1} / {mediaList.length}
              </span>
            </>
          )}
        </div>

        {/* Right: Single-Viewport Studio Dossier Card */}
        <aside className="order-2 flex min-w-0 flex-col justify-between sm:rounded-3xl sm:border sm:border-slate-rim sm:bg-porcelain sm:p-5 sm:shadow-warm lg:col-span-6">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full border border-slate-rim bg-porcelain-light px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-azure-glaze">
                {product.category}
              </span>
              <span className="hidden items-center gap-1.5 rounded-full border border-slate-rim bg-porcelain-light px-3 py-0.5 text-[11px] font-semibold text-cobalt-ink-soft sm:inline-flex">
                <span
                  className={`h-2 w-2 rounded-full ${
                    product.inStock !== false ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
                {product.inStock !== false ? 'Available in Studio' : 'Made to Order'}
              </span>
            </div>

            <h1 className="mt-2 break-words font-serif text-2xl font-bold leading-snug text-cobalt-ink sm:text-2xl">
              {product.name}
            </h1>

            <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-rim/70 pb-2">
              {hasProductPrice(product.price) ? (
                <span className="font-serif text-xl font-bold text-cobalt-ink sm:text-2xl">
                  {formatPKR(product.price)}
                </span>
              ) : (
                <span className="hidden text-xs font-semibold text-azure-glaze sm:inline sm:text-sm">
                  Custom Studio Quote Available
                </span>
              )}
              <span className="font-mono text-[11px] font-medium text-cobalt-ink-muted">
                SKU: {product.sku || 'SC-STUDIO'}
                <span className="sm:hidden">
                  {' '}
                  · {product.inStock !== false ? 'Available in Studio' : 'Made to Order'}
                </span>
              </span>
            </div>

            <p className="mt-3 break-words text-xs leading-relaxed text-cobalt-ink-soft sm:mt-2 sm:line-clamp-3 sm:text-[13px]">
              {product.description}
            </p>

            {product.details && (
              <div className="mt-4 rounded-2xl border border-slate-rim bg-porcelain-light px-3.5 py-3 text-xs leading-relaxed text-cobalt-ink-soft sm:mt-2.5 sm:rounded-xl sm:px-3 sm:py-2 sm:text-[11px]">
                <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-cobalt-ink sm:mb-0 sm:inline sm:text-azure-glaze">
                  Kiln &amp; Care Notes:{' '}
                </span>
                <span>{product.details}</span>
              </div>
            )}

            {/* 3-Tile Craft Specification Grid */}
            <div className="mt-3 grid grid-cols-1 gap-0 sm:grid-cols-3 sm:gap-2">
              <div className="flex items-center justify-between gap-3 border-b border-slate-rim/70 py-2 sm:block sm:rounded-xl sm:border sm:border-slate-rim/70 sm:bg-porcelain-light sm:p-2">
                <p className="text-xs text-cobalt-ink-muted sm:text-[9px] sm:font-semibold sm:uppercase sm:tracking-wider">
                  Dimensions
                </p>
                <p className="text-right text-xs font-medium leading-snug text-cobalt-ink sm:mt-0.5 sm:text-[11px] sm:font-semibold">
                  {product.dimensions || 'Studio Standard'}
                </p>
              </div>
              <div className="flex items-center justify-between gap-3 border-b border-slate-rim/70 py-2 sm:block sm:rounded-xl sm:border sm:border-slate-rim/70 sm:bg-porcelain-light sm:p-2">
                <p className="text-xs text-cobalt-ink-muted sm:text-[9px] sm:font-semibold sm:uppercase sm:tracking-wider">
                  Clay Body
                </p>
                <p className="text-right text-xs font-medium leading-snug text-cobalt-ink sm:mt-0.5 sm:text-[11px] sm:font-semibold">
                  {product.material || 'High-Fire Stoneware'}
                </p>
              </div>
              <div className="flex items-center justify-between gap-3 border-b border-slate-rim/70 py-2 sm:block sm:rounded-xl sm:border sm:border-slate-rim/70 sm:bg-porcelain-light sm:p-2">
                <p className="text-xs text-cobalt-ink-muted sm:text-[9px] sm:font-semibold sm:uppercase sm:tracking-wider">
                  Glaze Finish
                </p>
                <p className="text-right text-xs font-medium leading-snug text-cobalt-ink sm:mt-0.5 sm:text-[11px] sm:font-semibold">
                  {product.glaze || 'Mineral Satin'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 pb-3 pt-1 sm:mt-3 sm:pb-0">
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => navigate(`/book-meeting?product=${encodeURIComponent(product.name)}`)}
                className="btn-primary flex-1 py-2.5 text-center text-xs sm:text-sm"
              >
                <span className="sm:hidden">Book a Meeting</span>
                <span className="hidden sm:inline">Book Consultation</span>
              </button>
              <a
                href={whatsappInquiryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#15803D] px-5 py-2.5 text-center text-xs font-semibold text-porcelain-light shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#166534] hover:shadow-md active:translate-y-0 active:scale-[0.97] sm:text-sm"
              >
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.531.078-1.203.109-1.938-.125-.453-.141-1.031-.344-1.766-.656-3.094-1.328-5.109-4.453-5.266-4.656-.156-.203-1.266-1.688-1.266-3.219 0-1.531.797-2.281 1.078-2.594.281-.313.609-.391.813-.391.203 0 .406 0 .594.016.188.016.438-.078.688.531.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.094.203-.141.328-.297.5-.156.172-.313.391-.453.516-.156.141-.313.297-.141.594.172.297.766 1.266 1.641 2.047 1.125 1 2.078 1.313 2.375 1.469.297.156.469.125.641-.078.172-.203.75-.875.953-1.172.203-.297.406-.25.672-.156.266.094 1.719.813 2.016.953.297.141.484.219.563.344.078.125.078.734-.172 1.438z" />
                </svg>
                <span className="sm:hidden">Send Product Inquiry</span>
                <span className="hidden sm:inline">WhatsApp Inquiry</span>
              </a>
            </div>
          </div>
        </aside>
      </div>

      {/* Complementary Pieces: 2 Mobile / 3 Tablet / 4 Laptop & PC */}
      {relatedProducts.length > 0 && (
        <section className="mt-12 border-t border-slate-rim pt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-azure-glaze">
                Studio Pairing
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-cobalt-ink sm:text-3xl">
                Complementary Pieces
              </h2>
            </div>
            <Link
              to="/products"
              className="text-sm font-semibold text-azure-glaze underline decoration-slate-rim underline-offset-4 hover:text-azure-glaze-hover"
            >
              View Full Catalog →
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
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
