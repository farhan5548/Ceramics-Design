import { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../../components/products/ProductCard';
import ProductCardSkeleton from '../../components/products/ProductCardSkeleton';
import { setSearchQuery, setSelectedCategory } from '../../features/products/productsSlice';

export default function ProductsPage() {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const favoritesOnly =
    searchParams.get('favorites') === '1' || searchParams.get('saved') === '1';

  const products = useSelector((state) => state.products.items);
  const isHydratingProducts = useSelector((state) => state.products.isHydrating);
  const favoriteIds = useSelector((state) => state.favorites.ids);
  const selectedCategory = useSelector((state) => state.products.selectedCategory);
  const searchQuery = useSelector((state) => state.products.searchQuery);
  const [sortBy, setSortBy] = useState('featured');

  const categoryCounts = useMemo(() => {
    const counts = new Map();
    products.forEach((p) => {
      if (!p.category) return;
      counts.set(p.category, (counts.get(p.category) || 0) + 1);
    });
    return counts;
  }, [products]);

  const categories = useMemo(
    () => ['All', ...Array.from(categoryCounts.keys())],
    [categoryCounts]
  );

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = products.filter((product) => {
      if (favoritesOnly && !favoriteIds.includes(product.id)) return false;
      if (selectedCategory !== 'All' && product.category !== selectedCategory) return false;
      if (!query) return true;
      return (
        (product.name || '').toLowerCase().includes(query) ||
        (product.category || '').toLowerCase().includes(query) ||
        (product.description || '').toLowerCase().includes(query) ||
        (product.glaze || '').toLowerCase().includes(query)
      );
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => (Number(a.price) || Infinity) - (Number(b.price) || Infinity));
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
    }
    if (sortBy === 'name-asc') {
      return [...list].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    }
    return list;
  }, [products, favoriteIds, favoritesOnly, selectedCategory, searchQuery, sortBy]);

  const hasActiveFilters =
    selectedCategory !== 'All' || searchQuery.trim() !== '' || favoritesOnly || sortBy !== 'featured';

  const clearFilters = () => {
    dispatch(setSelectedCategory('All'));
    dispatch(setSearchQuery(''));
    setSortBy('featured');
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-azure-glaze">
            Small-Batch Studio Catalog
          </p>
          <h1 className="mt-2 font-serif text-4xl font-bold text-cobalt-ink sm:text-5xl">
            {favoritesOnly ? 'Favorite Ceramics' : 'Handcrafted Ceramic Collections'}
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-cobalt-ink-muted sm:text-base">
            Explore wheel-thrown stoneware, sculptural vessels, and architectural planters—each
            piece photographed from multiple studio angles.
          </p>
        </div>

        <div className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-slate-rim bg-porcelain px-4 py-2 text-xs font-semibold text-cobalt-ink shadow-sm sm:self-end">
          <span className="h-2 w-2 rounded-full bg-azure-glaze" />
          <span>
            {filteredProducts.length} {filteredProducts.length === 1 ? 'Piece' : 'Pieces'} Shown
          </span>
        </div>
      </div>

      {/* Studio Filter & Search Toolbar */}
      <section
        aria-label="Filter ceramic catalog"
        className="mt-8 flex flex-col gap-3 rounded-2xl border border-slate-rim bg-porcelain p-3 shadow-warm sm:gap-0 sm:rounded-3xl sm:p-4 lg:p-5"
      >
        {/* Category Filter Pills with Live Counts */}
        <div className="order-1 -mx-1 flex min-w-0 flex-col gap-2 sm:order-2 sm:mx-0 sm:mt-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2 sm:border-t sm:border-slate-rim/60 sm:pt-3.5">
          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cobalt-ink-muted sm:mr-1 sm:text-[11px]">
            <span className="sm:hidden">Filter by category</span>
            <span className="hidden sm:inline">Collections:</span>
          </span>
          <div className="mobile-filter-scroll flex min-w-0 flex-nowrap gap-2 overflow-x-auto pb-1 sm:contents sm:flex-wrap">
            {categories.map((category) => {
              const count =
                category === 'All' ? products.length : categoryCounts.get(category) || 0;
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => dispatch(setSelectedCategory(category))}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition sm:px-3.5 sm:text-xs ${
                    active
                      ? 'border-azure-glaze bg-azure-glaze text-white shadow-sm'
                      : 'border-slate-rim bg-porcelain-light text-cobalt-ink-soft hover:border-azure-glaze hover:text-cobalt-ink'
                  }`}
                >
                  <span>{category}</span>
                  <span
                    className={`hidden text-[10px] font-medium sm:inline ${
                      active ? 'text-white/85' : 'text-cobalt-ink-muted'
                    }`}
                  >
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="order-2 flex flex-col gap-3 sm:order-1 lg:flex-row lg:items-center lg:justify-between">
          {/* Search Input */}
          <div className="relative flex-1">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-cobalt-ink-muted"
            >
              <circle cx="10.8" cy="10.8" r="6.3" />
              <path d="m15.4 15.4 4.1 4.1" />
            </svg>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => dispatch(setSearchQuery(e.target.value))}
              placeholder="Search products..."
              aria-label="Search products"
              className="catalog-search-input w-full rounded-full border border-slate-rim bg-porcelain-light py-2.5 pl-9 pr-10 text-sm text-cobalt-ink outline-none transition focus:border-azure-glaze focus:ring-2 focus:ring-azure-glaze/15 sm:pl-11"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => dispatch(setSearchQuery(''))}
                aria-label="Clear search query"
                className="absolute right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-xs text-cobalt-ink-muted transition hover:bg-mist-wall hover:text-cobalt-ink"
              >
                ✕
              </button>
            )}
          </div>

          {/* Sort, Favorites & Reset Controls */}
          <div className="hidden flex-wrap items-center gap-2.5 sm:flex">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort products"
              className="rounded-full border border-slate-rim bg-porcelain-light px-4 py-2.5 text-xs font-semibold text-cobalt-ink outline-none transition focus:border-azure-glaze"
            >
              <option value="featured">Sort: Studio Default</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name-asc">Name: A to Z</option>
            </select>

            <button
              type="button"
              onClick={() => {
                if (favoritesOnly) {
                  searchParams.delete('favorites');
                  searchParams.delete('saved');
                  setSearchParams(searchParams);
                } else {
                  setSearchParams({ favorites: '1' });
                }
              }}
              className={`flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-semibold transition ${
                favoritesOnly
                  ? 'border-azure-glaze bg-azure-glaze text-white shadow-sm'
                  : 'border-slate-rim bg-porcelain-light text-cobalt-ink hover:border-azure-glaze hover:text-azure-glaze'
              }`}
            >
              <span aria-hidden="true">{favoritesOnly ? '♥' : '♡'}</span>
              <span>Favorites</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  favoritesOnly
                    ? 'bg-white/20 text-white'
                    : 'bg-mist-wall text-cobalt-ink-soft'
                }`}
              >
                {favoriteIds.length}
              </span>
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-full border border-slate-rim bg-porcelain-light px-4 py-2.5 text-xs font-semibold text-azure-glaze transition hover:border-azure-glaze hover:bg-mist-wall"
              >
                Reset All
              </button>
            )}
          </div>
        </div>
      </section>

      {isHydratingProducts ? (
        <div className="mt-9 grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <ProductCardSkeleton key={idx} />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="my-14 rounded-3xl border border-dashed border-slate-rim bg-porcelain p-10 text-center">
          <p className="font-serif text-2xl text-cobalt-ink">
            {products.length === 0 ? 'No products uploaded yet' : 'No matching ceramic pieces found'}
          </p>
          <p className="mt-2 text-sm text-cobalt-ink-muted">
            {products.length === 0
              ? 'Products added by the Admin at /admin will appear here.'
              : 'Try clearing your search filter or viewing the full studio collection.'}
          </p>
          {products.length > 0 && (
            <button
              type="button"
              onClick={clearFilters}
              className="btn-primary mt-5 px-6 py-2.5 text-xs"
            >
              Show All Products
            </button>
          )}
        </div>
      ) : (
        <div className="mt-9 grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
