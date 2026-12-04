import { lazy, Suspense, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { toggleFavorite } from '../../features/favorites/favoritesSlice';
import { showToast } from '../../features/ui/uiSlice';
import { formatPKR, hasProductPrice } from '../../utils/currency';
import { getProductMediaList } from '../../utils/productMedia';

const CeramicScene3D = lazy(() => import('../common/CeramicScene3D'));

export default function ProductCard({ product }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const favoriteIds = useSelector((state) => state.favorites.ids);
  const isFavorite = favoriteIds.includes(product.id);

  const mediaList = getProductMediaList(product);
  const first3dIdx = mediaList.findIndex((m) => m.type === 'glb' || m.type === 'image3d');
  const has3d = first3dIdx !== -1;

  const [hovered, setHovered] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const pointerStartRef = useRef(null);

  const safeIdx = mediaList.length > 0 ? activeIdx % mediaList.length : 0;
  const activeMedia =
    hovered && mediaList.length > 1 && safeIdx === 0 && mediaList[1]?.type === 'image'
      ? mediaList[1]
      : mediaList[safeIdx] || null;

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
    if (activeMedia && (activeMedia.type === 'glb' || activeMedia.type === 'image3d')) {
      const nextNon3d = mediaList.findIndex((m) => m.type === 'image');
      if (nextNon3d !== -1) {
        setActiveIdx(nextNon3d);
      } else {
        navigate(`/products/${product.id}`);
      }
    } else {
      setActiveIdx(first3dIdx);
    }
  };

  const handleStepMedia = (delta) => (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (mediaList.length <= 1) return;
    setActiveIdx((prev) => (prev + delta + mediaList.length) % mediaList.length);
  };

  const handleStagePointerDown = (e) => {
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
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

  const isViewing3d = activeMedia?.type === 'glb' || activeMedia?.type === 'image3d';

  return (
    <article
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-rim bg-porcelain transition duration-300 hover:-translate-y-1 hover:border-azure-glaze hover:shadow-warm"
    >
      {/* Visual Preview Stage: Renders Photos, .GLB/.GLTF Models, and 3D Images Live */}
      <div
        onPointerDown={handleStagePointerDown}
        onClick={handleStageClick}
        className="relative flex aspect-[4/3] cursor-pointer items-center justify-center overflow-hidden bg-porcelain-light"
      >
        {activeMedia?.type === 'glb' ? (
          <Suspense
            fallback={
              <div className="flex h-full w-full items-center justify-center bg-porcelain-light text-xs text-cobalt-ink-muted">
                Loading 3D...
              </div>
            }
          >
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
          <Suspense
            fallback={
              <div className="flex h-full w-full items-center justify-center bg-porcelain-light text-xs text-cobalt-ink-muted">
                Loading 3D...
              </div>
            }
          >
            <CeramicScene3D
              mode="single"
              model3dType="image3d"
              image3dUrl={activeMedia.url}
              productName={product.name}
              compact
              className="h-full w-full rounded-none"
            />
          </Suspense>
        ) : activeMedia?.url ? (
          <div className="flex h-full w-full items-center justify-center p-3">
            <img
              src={activeMedia.url}
              alt={`${product.name} view ${safeIdx + 1}`}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-contain transition duration-500 group-hover:scale-105"
            />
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
            className={`absolute left-3 top-3 z-10 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider shadow-sm transition ${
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
          className={`absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-slate-rim shadow-sm backdrop-blur-sm transition ${
            isFavorite
              ? 'bg-azure-glaze text-white'
              : 'bg-porcelain-light/95 text-cobalt-ink hover:bg-azure-glaze hover:text-white'
          }`}
        >
          ♥
        </button>

        {/* Media angle / model carousel controls when multiple items exist */}
        {mediaList.length > 1 && (
          <>
            <button
              type="button"
              onClick={handleStepMedia(-1)}
              aria-label="Previous media"
              className="absolute left-2.5 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-slate-rim bg-porcelain-light/90 text-xs font-bold text-cobalt-ink opacity-0 shadow-sm transition group-hover:opacity-100 hover:border-azure-glaze hover:bg-azure-glaze hover:text-white"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={handleStepMedia(1)}
              aria-label="Next media"
              className="absolute right-2.5 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-slate-rim bg-porcelain-light/90 text-xs font-bold text-cobalt-ink opacity-0 shadow-sm transition group-hover:opacity-100 hover:border-azure-glaze hover:bg-azure-glaze hover:text-white"
            >
              ›
            </button>
            <div className="absolute bottom-2.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full border border-slate-rim/70 bg-porcelain-light/90 px-2 py-1 shadow-sm">
              {mediaList.map((m, idx) => (
                <button
                  key={m.id || idx}
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setActiveIdx(idx);
                  }}
                  aria-label={`View media ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === safeIdx ? 'w-3.5 bg-azure-glaze' : 'w-1.5 bg-slate-rim hover:bg-cobalt-ink-muted'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Product Metadata & Link */}
      <Link to={`/products/${product.id}`} className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-azure-glaze">
          <span>{product.category}</span>
          {mediaList.length > 1 ? (
            <span className="font-medium normal-case tracking-normal text-cobalt-ink-muted">
              {mediaList.length} views
            </span>
          ) : isViewing3d ? (
            <span className="font-medium normal-case tracking-normal text-cobalt-ink-muted">
              {activeMedia.type === 'glb' ? 'Interactive 3D' : '3D Tilt View'}
            </span>
          ) : null}
        </div>

        <div className="mt-1 flex items-start justify-between gap-3">
          <h3 className="line-clamp-2 font-serif text-xl font-semibold leading-snug text-cobalt-ink">
            {product.name}
          </h3>
          {hasProductPrice(product.price) && (
            <span className="shrink-0 rounded-full border border-slate-rim bg-porcelain-light px-2.5 py-0.5 text-sm font-bold text-cobalt-ink">
              {formatPKR(product.price)}
            </span>
          )}
        </div>

        <div className="mt-2 flex-1">
          <p className="line-clamp-2 text-sm leading-relaxed text-cobalt-ink-muted">
            {product.description}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-rim/70 pt-3 text-xs text-cobalt-ink-muted">
          <span className="truncate pr-2">{product.glaze}</span>
          <span className="shrink-0 font-semibold text-azure-glaze group-hover:underline">
            Explore →
          </span>
        </div>
      </Link>
    </article>
  );
}
