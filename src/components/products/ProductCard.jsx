import { useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { toggleFavorite } from '../../features/favorites/favoritesSlice';
import { showToast } from '../../features/ui/uiSlice';
import { formatPKR, hasProductPrice } from '../../utils/currency';
import CeramicScene3D from '../common/CeramicScene3D';

export default function ProductCard({ product }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const favoriteIds = useSelector((state) => state.favorites.ids);
  const isFavorite = favoriteIds.includes(product.id);

  const images = Array.isArray(product.images) ? product.images.filter(Boolean) : [];
  const hasGlbModel = Boolean(product.model3dUrl && product.model3dUrl.trim());
  const has3dImage = Boolean(product.image3dUrl && product.image3dUrl.trim());
  const hasCustom3d = hasGlbModel || has3dImage;

  const [hovered, setHovered] = useState(false);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [show3dOnCard, setShow3dOnCard] = useState(() => images.length === 0 && hasCustom3d);
  const pointerStartRef = useRef(null);

  const safeIdx = images.length > 0 ? activePhotoIdx % images.length : 0;
  const displayedImage =
    hovered && images.length > 1 && safeIdx === 0 ? images[1] : images[safeIdx] || '';
  const shouldRender3d = hasCustom3d && (images.length === 0 || show3dOnCard);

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

  const handleToggle3d = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (images.length > 0 && hasCustom3d) {
      setShow3dOnCard((prev) => !prev);
    } else {
      navigate(`/products/${product.id}`);
    }
  };

  const handleStepPhoto = (delta) => (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (images.length <= 1) return;
    setShow3dOnCard(false);
    setActivePhotoIdx((prev) => (prev + delta + images.length) % images.length);
  };

  const handleStagePointerDown = (e) => {
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleStageClick = (e) => {
    if (e.target.closest('button')) return;
    const start = pointerStartRef.current;
    if (start) {
      const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y);
      if (moved > 6) return; // User dragged to rotate 3D view; do not navigate
    }
    navigate(`/products/${product.id}`);
  };

  return (
    <article
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-rim bg-porcelain transition duration-300 hover:-translate-y-1 hover:border-azure-glaze hover:shadow-warm"
    >
      {/* Visual Preview Stage: Live 3D Model / 3D Image / Multi-Angle Studio Photo */}
      <div
        onPointerDown={handleStagePointerDown}
        onClick={handleStageClick}
        className="relative flex aspect-[4/3] cursor-pointer items-center justify-center overflow-hidden bg-porcelain-light"
      >
        {shouldRender3d ? (
          <CeramicScene3D
            mode="single"
            model3dType={hasGlbModel ? 'glb' : 'image3d'}
            model3dUrl={hasGlbModel ? product.model3dUrl : ''}
            image3dUrl={hasGlbModel ? '' : product.image3dUrl}
            productName={product.name}
            compact
            className="h-full w-full rounded-none"
          />
        ) : displayedImage ? (
          <div className="flex h-full w-full items-center justify-center p-3">
            <img
              src={displayedImage}
              alt={`${product.name} view ${safeIdx + 1}`}
              className="h-full w-full object-contain transition duration-500 group-hover:scale-105"
            />
          </div>
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-porcelain px-3 text-center text-xs text-cobalt-ink-muted">
            No photo uploaded
          </div>
        )}

        {/* Top-left 3D badge / switcher */}
        {hasCustom3d && (
          <button
            type="button"
            onClick={handleToggle3d}
            title={
              images.length > 0
                ? shouldRender3d
                  ? 'Switch to studio photos'
                  : 'Preview in interactive 3D'
                : 'Inspect full 3D view'
            }
            className={`absolute left-3 top-3 z-10 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider shadow-sm transition ${
              shouldRender3d
                ? 'border-azure-glaze bg-azure-glaze text-white'
                : 'border-slate-rim bg-porcelain-light/95 text-azure-glaze hover:border-azure-glaze hover:bg-azure-glaze hover:text-white'
            }`}
          >
            {images.length > 0 ? (shouldRender3d ? '3D Live · Photo' : '3D View') : '3D'}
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

        {/* Bottom photo angle controls when product has multiple photos */}
        {!shouldRender3d && images.length > 1 && (
          <>
            <button
              type="button"
              onClick={handleStepPhoto(-1)}
              aria-label="Previous product photo"
              className="absolute left-2.5 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-slate-rim bg-porcelain-light/90 text-xs font-bold text-cobalt-ink opacity-0 shadow-sm transition group-hover:opacity-100 hover:border-azure-glaze hover:bg-azure-glaze hover:text-white"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={handleStepPhoto(1)}
              aria-label="Next product photo"
              className="absolute right-2.5 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-slate-rim bg-porcelain-light/90 text-xs font-bold text-cobalt-ink opacity-0 shadow-sm transition group-hover:opacity-100 hover:border-azure-glaze hover:bg-azure-glaze hover:text-white"
            >
              ›
            </button>
            <div className="absolute bottom-2.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full border border-slate-rim/70 bg-porcelain-light/90 px-2 py-1 shadow-sm">
              {images.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl.slice(0, 24)}-${idx}`}
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setActivePhotoIdx(idx);
                  }}
                  aria-label={`View photo ${idx + 1}`}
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
          {images.length > 1 ? (
            <span className="font-medium normal-case tracking-normal text-cobalt-ink-muted">
              {images.length} photos
            </span>
          ) : hasCustom3d ? (
            <span className="font-medium normal-case tracking-normal text-cobalt-ink-muted">
              {hasGlbModel ? 'Interactive 3D' : '3D Tilt View'}
            </span>
          ) : null}
        </div>

        <div className="mt-1.5 flex items-start justify-between gap-3">
          <h3 className="line-clamp-2 min-h-[3rem] font-serif text-xl font-semibold leading-snug text-cobalt-ink transition group-hover:text-azure-glaze">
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
