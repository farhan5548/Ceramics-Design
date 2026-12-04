import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { toggleFavorite } from '../../features/favorites/favoritesSlice';
import { showToast } from '../../features/ui/uiSlice';
import { formatPKR, hasProductPrice } from '../../utils/currency';

export default function ProductCard({ product }) {
  const dispatch = useDispatch();
  const favoriteIds = useSelector((state) => state.favorites.ids);
  const isFavorite = favoriteIds.includes(product.id);
  const [hovered, setHovered] = useState(false);

  const images = Array.isArray(product.images) ? product.images : [];
  const primaryImage = images[0] || '';
  const secondaryImage = images[1] || primaryImage;
  const hasCustom3d =
    Boolean(product.model3dUrl && product.model3dUrl.trim()) ||
    Boolean(product.image3dUrl && product.image3dUrl.trim());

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

  return (
    <Link
      to={`/products/${product.id}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group flex flex-col overflow-hidden rounded-2xl border border-oak bg-oatmeal transition duration-300 hover:-translate-y-1 hover:border-terracotta hover:shadow-warm"
    >
      <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-oatmeal-light p-2.5">
        {primaryImage ? (
          <img
            src={hovered ? secondaryImage : primaryImage}
            alt={product.name}
            className="h-full w-full object-contain transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center rounded-xl bg-oatmeal px-3 text-center text-xs text-espresso-muted">
            {hasCustom3d ? (
              <>
                <span className="font-serif text-base font-semibold text-espresso">3D Ceramic Model</span>
                <span className="mt-0.5 text-[11px] text-terracotta">Click to inspect in 3D</span>
              </>
            ) : (
              'No photo uploaded'
            )}
          </div>
        )}

        {hasCustom3d && (
          <span className="absolute left-3 top-3 rounded-full border border-oak bg-terracotta/95 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-oatmeal-light shadow-sm">
            3D
          </span>
        )}

        <button
          type="button"
          onClick={handleFavorite}
          aria-label={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
          className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-oak shadow-sm backdrop-blur-sm transition ${
            isFavorite
              ? 'bg-terracotta text-oatmeal-light'
              : 'bg-oatmeal-light/95 text-espresso hover:bg-terracotta hover:text-oatmeal-light'
          }`}
        >
          ♥
        </button>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-terracotta">
          <span>{product.category}</span>
          {images.length > 1 && (
            <span className="font-medium normal-case tracking-normal text-espresso-muted">
              {images.length} views
            </span>
          )}
        </div>

        <div className="mt-1.5 flex items-start justify-between gap-3">
          <h3 className="line-clamp-2 min-h-[3rem] font-serif text-xl font-semibold leading-snug text-espresso transition group-hover:text-terracotta">
            {product.name}
          </h3>
          {hasProductPrice(product.price) && (
            <span className="shrink-0 rounded-full border border-oak bg-oatmeal-light px-2.5 py-0.5 text-sm font-bold text-espresso">
              {formatPKR(product.price)}
            </span>
          )}
        </div>

        <div className="mt-2 flex-1">
          <p className="line-clamp-2 text-sm leading-relaxed text-espresso-muted">
            {product.description}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-oak/70 pt-3 text-xs text-espresso-muted">
          <span className="truncate pr-2">{product.glaze}</span>
          <span className="shrink-0 font-semibold text-terracotta group-hover:underline">
            Explore →
          </span>
        </div>
      </div>
    </Link>
  );
}
