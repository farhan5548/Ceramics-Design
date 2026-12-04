import { useMemo } from 'react';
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

  const categories = useMemo(() => {
    const unique = new Set(products.map((p) => p.category).filter(Boolean));
    return ['All', ...Array.from(unique)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      if (favoritesOnly && !favoriteIds.includes(product.id)) return false;
      if (selectedCategory !== 'All' && product.category !== selectedCategory) return false;
      if (!query) return true;
      return (
        (product.name || '').toLowerCase().includes(query) ||
        (product.description || '').toLowerCase().includes(query) ||
        (product.glaze || '').toLowerCase().includes(query)
      );
    });
  }, [products, favoriteIds, favoritesOnly, selectedCategory, searchQuery]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-slate-rim pb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-azure-glaze">
          Small-Batch Studio Catalog
        </p>
        <h1 className="mt-2 font-serif text-4xl font-bold text-cobalt-ink sm:text-5xl">
          {favoritesOnly ? 'Favorite Ceramics' : 'Handcrafted Ceramic Collections'}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-cobalt-ink-muted sm:text-base">
          Explore wheel-thrown stoneware, sculptural vessels, and architectural planters—each
          piece photographed from multiple studio angles.
        </p>

        <div className="mt-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => dispatch(setSelectedCategory(category))}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  selectedCategory === category
                    ? 'bg-azure-glaze text-white shadow-sm'
                    : 'border border-slate-rim bg-porcelain text-cobalt-ink-soft hover:border-azure-glaze'
                }`}
              >
                {category}
              </button>
            ))}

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
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                favoritesOnly
                  ? 'bg-azure-glaze text-white'
                  : 'border border-slate-rim bg-porcelain text-cobalt-ink-soft hover:border-azure-glaze'
              }`}
            >
              ♥ Favorites ({favoriteIds.length})
            </button>
          </div>

          <div className="relative w-full md:w-72">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => dispatch(setSearchQuery(e.target.value))}
              placeholder="Search vases, glazes, tableware..."
              className="w-full rounded-full border border-slate-rim bg-porcelain px-4 py-2.5 text-sm text-cobalt-ink outline-none focus:border-azure-glaze"
            />
          </div>
        </div>
      </div>

      {isHydratingProducts ? (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
              onClick={() => {
                dispatch(setSelectedCategory('All'));
                dispatch(setSearchQuery(''));
                setSearchParams({});
              }}
              className="mt-5 rounded-full bg-azure-glaze px-6 py-2.5 text-xs font-semibold text-white hover:bg-azure-glaze-hover"
            >
              Show All Products
            </button>
          )}
        </div>
      ) : (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
