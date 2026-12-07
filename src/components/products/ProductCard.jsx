import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { toggleFavorite } from '../../features/favorites/favoritesSlice';
import { showToast } from '../../features/ui/uiSlice';
import { formatPKR, hasProductPrice } from '../../utils/currency';
import { getProductMediaList } from '../../utils/productMedia';
import Scene3DLoader from '../common/Scene3DLoader';
import ShimmerImage from '../common/ShimmerImage';

const CeramicScene3D = lazy(() => import('../common/CeramicScene3D'));

export default function ProductCard({ product }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const favoriteIds = useSelector((state) => state.favorites.ids);
  const isFavorite = favoriteIds.includes(product.id);

  const mediaList = getProductMediaList(product);
  const first3dIdx = mediaList.findIndex((m) => m.type === 'glb' || m.type === 'image3d');
  const has3d = first3dIdx !== -1;
  const imageIndicesKey = mediaList
    .map((m, idx) => (m.type === 'image' ? idx : -1))
    .filter((i) => i !== -1)
    .join(',');

  const [activeIdx, setActiveIdx] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const pointerStartRef = useRef(null);

  const safeIdx = mediaList.length > 0 ? activeIdx % mediaList.length : 0;
  const activeMedia = mediaList[safeIdx] || null;
  const isViewing3d = activeMedia?.type === 'glb' || activeMedia?.type === 'image3d';

  // Auto-rotate photo slides independently per card with random delays & random next slide so cards never switch in sync
  useEffect(() => {
    const imageIndices = imageIndicesKey ? imageIndicesKey.split(',').map(Number) : [];
    if (imageIndices.length <= 1 || isViewing3d || isHovered) return undefined;

    let timerId;
    const scheduleNext = (isFirstTick) => {
      const delay = isFirstTick
        ? 2200 + Math.floor(Math.random() * 5200)
        : 4500 + Math.floor(Math.random() * 4800);

      timerId = window.setTimeout(() => {
        if (!document.hidden) {
          setActiveIdx((prev) => {
            const current = mediaList.length > 0 ? prev % mediaList.length : 0;
            const candidates = imageIndices.filter((idx) => idx !== current);
            if (candidates.length === 0) return current;
            return candidates[Math.floor(Math.random() * candidates.length)];
          });
        }
        scheduleNext(false);
      }, delay);
    };

    scheduleNext(true);
    return () => window.clearTimeout(timerId);
  }, [imageIndicesKey, mediaList.length, isViewing3d, isHovered]);

  const handleFavorite = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dispatch(toggleFavorite(product.id));
    dispatch(
      showToast({
        message: isFavorite
          ? `Removed ${product.name} from favorites`
          : `Added ${product.name} to favorites`,
      })
    );
  };

  const handleJumpTo3d = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!has3d) return;
    if (isViewing3d) {
      const firstImg = mediaList.findIndex((m) => m.type === 'image');
      if (firstImg !== -1) {
        setActiveIdx(firstImg);
      } else {
        navigate(`/products/${product.id}`);
      }
    } else {
      setActiveIdx(first3dIdx);
    }
  };

  const handleStagePointerDown = (e) => {
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePrevMedia = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (mediaList.length <= 1) return;
    setActiveIdx((prev) => (prev - 1 + mediaList.length) % mediaList.length);
  };

  const handleNextMedia = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (mediaList.length <= 1) return;
    setActiveIdx((prev) => (prev + 1) % mediaList.length);
  };

  const handleStageClick = (e) => {
    if (e.target.closest('button')) return;
    const start = pointerStartRef.current;
    if (start) {
      const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y);
      if (moved > 6) return;
    }
    navigate(`/products/${product.id}`);
  };

  return (
    <article
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-rim bg-porcelain transition duration-300 hover:-translate-y-1 hover:border-azure-glaze hover:shadow-warm"
    >
      {/* Visual Preview Stage: Smooth Auto-Crossfade Photos or Live 3D View */}
      <div
        onPointerDown={handleStagePointerDown}
        onClick={handleStageClick}
        className="relative flex aspect-[4/3] cursor-pointer items-center justify-center overflow-hidden bg-porcelain-light"
      >
        {activeMedia?.type === 'glb' ? (
          <Suspense fallback={<Scene3DLoader compact className="h-full w-full rounded-none" />}>
            <CeramicScene3D
              mode="single"
              model3dType="glb"
              model3dUrl={activeMedia.url}
              productName={product.name}
              compact
              className="h-full w-full rounded-none"
            />
          </Suspense>
        ) : activeMedia?.type === 'image3d' ? (
          <Suspense fallback={<Scene3DLoader compact className="h-full w-full rounded-none" />}>
            <CeramicScene3D
              mode="single"
              model3dType="image3d"
              image3dUrl={activeMedia.url}
              productName={product.name}
              compact
              className="h-full w-full rounded-none"
            />
          </Suspense>
        ) : mediaList.length > 0 ? (
          <div className="relative h-full w-full overflow-hidden">
            {mediaList.map((item, idx) =>
              item.type === 'image' ? (
                <div
                  key={item.id || `${item.url}-${idx}`}
                  className={`ceramic-slide-fade absolute inset-0 flex items-center justify-center ${
                    idx === safeIdx ? 'scale-100 opacity-100' : 'pointer-events-none scale-[1.03] opacity-0'
                  }`}
                >
                  <ShimmerImage
                    src={item.url}
                    alt={`${product.name} view ${idx + 1}`}
                    loading="lazy"
                    decoding="async"
                    wrapperClassName="relative h-full w-full overflow-hidden"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                </div>
              ) : null
            )}
          </div>
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-porcelain px-3 text-center text-xs text-cobalt-ink-muted">
            No media uploaded
          </div>
        )}

        {/* Top-left 3D badge / switcher */}
        {has3d && (
          <button
            type="button"
            onClick={handleJumpTo3d}
            title={isViewing3d ? 'Viewing 3D' : 'Switch to 3D view'}
            className={`absolute left-2 top-2 z-10 rounded-full border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider shadow-sm transition sm:left-3 sm:top-3 sm:px-2.5 sm:text-[10px] ${
              isViewing3d
                ? 'border-azure-glaze bg-azure-glaze text-white'
                : 'border-slate-rim bg-porcelain-light/95 text-azure-glaze hover:border-azure-glaze hover:bg-azure-glaze hover:text-white'
            }`}
          >
            3D
          </button>
        )}

        {/* Top-right Favorite button */}
        <button
          type="button"
          onClick={handleFavorite}
          aria-label={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
          className={`absolute right-2 top-2 z-10 flex h-7 w-7 items-center justify-center rounded-full border border-slate-rim text-xs shadow-sm backdrop-blur-sm transition-all duration-200 hover:scale-110 sm:right-3 sm:top-3 sm:h-8 sm:w-8 sm:text-sm ${
            isFavorite
              ? 'animate-heart-pop bg-azure-glaze text-white shadow-[0_4px_12px_-2px_rgba(28,153,237,0.5)]'
              : 'bg-porcelain-light/95 text-cobalt-ink hover:bg-porcelain-light hover:text-azure-glaze'
          }`}
        >
          {isFavorite ? '♥' : '♡'}
        </button>

        {/* Previous & Next navigation buttons when multiple views exist */}
        {mediaList.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrevMedia}
              aria-label="Previous photo"
              className="absolute left-1.5 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border-0 bg-transparent text-lg font-bold text-white opacity-90 drop-shadow-[0_1px_2px_rgba(19,38,56,0.85)] transition-all duration-200 hover:scale-110 hover:bg-transparent hover:text-white focus-visible:opacity-100 sm:left-2.5 sm:h-8 sm:w-8 md:opacity-0 md:group-hover:opacity-100"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={handleNextMedia}
              aria-label="Next photo"
              className="absolute right-1.5 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border-0 bg-transparent text-lg font-bold text-white opacity-90 drop-shadow-[0_1px_2px_rgba(19,38,56,0.85)] transition-all duration-200 hover:scale-110 hover:bg-transparent hover:text-white focus-visible:opacity-100 sm:right-2.5 sm:h-8 sm:w-8 md:opacity-0 md:group-hover:opacity-100"
            >
              ›
            </button>
          </>
        )}

      </div>

      {/* Product Metadata & Link */}
      <Link to={`/products/${product.id}`} className="flex flex-1 flex-col p-3 sm:p-4 lg:p-5">
        <div className="flex items-center justify-between gap-1 text-[10px] font-semibold uppercase tracking-wider text-azure-glaze sm:text-[11px]">
          <span className="truncate">{product.category}</span>
          {isViewing3d && mediaList.length === 1 ? (
            <span className="hidden shrink-0 font-medium normal-case tracking-normal text-cobalt-ink-muted sm:inline">
              {activeMedia.type === 'glb' ? 'Interactive 3D' : '3D Tilt View'}
            </span>
          ) : null}
        </div>

        <div className="mt-1 flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-2">
          <h3 className="line-clamp-2 font-serif text-sm font-semibold leading-snug text-cobalt-ink sm:text-lg lg:text-xl">
            {product.name}
          </h3>
          {hasProductPrice(product.price) && (
            <span className="shrink-0 self-start rounded-full border border-slate-rim bg-porcelain-light px-2 py-0.5 text-[11px] font-bold text-cobalt-ink sm:px-2.5 sm:text-sm">
              {formatPKR(product.price)}
            </span>
          )}
        </div>

        <div className="hidden sm:mt-2 sm:block sm:flex-1">
          <p className="line-clamp-2 text-xs leading-relaxed text-cobalt-ink-muted sm:text-sm">
            {product.description}
          </p>
        </div>

        <div className="hidden items-center justify-between border-t border-slate-rim/70 text-[11px] text-cobalt-ink-muted sm:mt-4 sm:flex sm:pt-3 sm:text-xs">
          <span className="truncate pr-2">{product.glaze}</span>
          <span className="shrink-0 font-semibold text-azure-glaze group-hover:underline">
            Explore →
          </span>
        </div>
      </Link>
    </article>
  );
}
