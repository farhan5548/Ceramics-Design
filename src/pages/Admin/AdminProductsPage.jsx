import { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useSearchParams } from 'react-router-dom';
import { clearAllProducts, deleteProduct } from '../../features/products/productsSlice';
import { showToast } from '../../features/ui/uiSlice';
import {
  useClearRemoteProductsMutation,
  useDeleteProductMutation,
} from '../../services/api';
import { formatPKR, hasProductPrice } from '../../utils/currency';

export default function AdminProductsPage() {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const featuredOnly = searchParams.get('featured') === '1';

  const products = useSelector((state) => state.products.items);
  const storageError = useSelector((state) => state.products.storageError);
  const compact = useSelector((state) => state.auth.preferences?.compactTables);
  const [deleteRemoteProduct] = useDeleteProductMutation();
  const [clearRemoteProducts] = useClearRemoteProductsMutation();
  const [filter, setFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [confirmClear, setConfirmClear] = useState(false);

  const categories = useMemo(() => {
    const unique = new Set(products.map((p) => p.category).filter(Boolean));
    return ['All', ...Array.from(unique)];
  }, [products]);

  const filtered = useMemo(() => {
    const query = filter.trim().toLowerCase();
    return products.filter((p) => {
      if (featuredOnly && !p.featured) return false;
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (!query) return true;
      return (
        (p.name || '').toLowerCase().includes(query) ||
        (p.category || '').toLowerCase().includes(query) ||
        (p.sku || '').toLowerCase().includes(query)
      );
    });
  }, [products, featuredOnly, categoryFilter, filter]);

  const setFeaturedMode = (onlyFeatured) => {
    const next = new URLSearchParams(searchParams);
    if (onlyFeatured) {
      next.set('featured', '1');
    } else {
      next.delete('featured');
    }
    setSearchParams(next);
  };

  const handleDelete = async (product) => {
    try {
      await deleteRemoteProduct(product.id).unwrap();
    } catch {
      // LocalStorage state still updates cleanly
    }
    dispatch(deleteProduct(product.id));
    dispatch(showToast({ message: `Deleted "${product.name}"` }));
  };

  return (
    <div className="space-y-5">
      {storageError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700">
          {storageError}
        </div>
      )}

      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-rim bg-porcelain p-4 sm:flex-row sm:items-center sm:p-6">
        <div className="min-w-0">
          <h1 className="font-serif text-2xl font-bold text-cobalt-ink sm:text-3xl">
            {featuredOnly ? 'Featured Ceramic Products' : 'Product Management'}
          </h1>
          <p className="mt-1 text-xs text-cobalt-ink-muted sm:text-sm">
            Upload, edit, or delete your ceramic products and 3D assets.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {products.length > 0 && !confirmClear && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="rounded-full border border-slate-rim bg-porcelain-light px-4 py-2 text-xs font-semibold text-cobalt-ink hover:border-red-400 hover:text-red-700"
            >
              Clear All
            </button>
          )}
          {products.length > 0 && confirmClear && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await clearRemoteProducts().unwrap();
                  } catch {
                    // Offline fallback still clears local store
                  }
                  dispatch(clearAllProducts());
                  setConfirmClear(false);
                  dispatch(showToast({ message: 'All products cleared' }));
                }}
                className="rounded-full bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                Confirm Clear All
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded-full border border-slate-rim bg-porcelain-light px-3 py-2 text-xs font-semibold text-cobalt-ink"
              >
                Cancel
              </button>
            </div>
          )}
          <Link
            to="/admin/products/add"
            className="rounded-full bg-azure-glaze px-5 py-2 text-xs font-semibold text-white hover:bg-azure-glaze-hover"
          >
            + Add Product
          </Link>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-rim bg-porcelain p-4 sm:p-5">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFeaturedMode(false)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                !featuredOnly
                  ? 'bg-azure-glaze text-white'
                  : 'border border-slate-rim bg-porcelain-light text-cobalt-ink hover:border-azure-glaze'
              }`}
            >
              All ({products.length})
            </button>
            <button
              type="button"
              onClick={() => setFeaturedMode(true)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                featuredOnly
                  ? 'bg-azure-glaze text-white'
                  : 'border border-slate-rim bg-porcelain-light text-cobalt-ink hover:border-azure-glaze'
              }`}
            >
              Featured ({products.filter((p) => p.featured).length})
            </button>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="rounded-full border border-slate-rim bg-porcelain-light px-3.5 py-1.5 text-xs font-semibold text-cobalt-ink outline-none focus:border-azure-glaze"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="search"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Search name, category, or SKU..."
              className="w-full rounded-full border border-slate-rim bg-porcelain-light px-4 py-2 text-sm text-cobalt-ink outline-none focus:border-azure-glaze sm:w-64"
            />
            <span className="shrink-0 text-xs text-cobalt-ink-muted">{filtered.length} shown</span>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-rim bg-porcelain-light p-8 text-center sm:p-10">
            <p className="font-serif text-xl font-semibold text-cobalt-ink">No Products Found</p>
            <p className="mt-1 text-xs text-cobalt-ink-muted">
              {products.length === 0
                ? 'Click + Add Product to upload your first ceramic product and photos.'
                : 'Try clearing your search or category filter.'}
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Card View (< md) */}
            <div className="space-y-3 md:hidden">
              {filtered.map((product) => (
                <div
                  key={product.id}
                  className="rounded-xl border border-slate-rim bg-porcelain-light p-3.5 space-y-3"
                >
                  <div className="flex items-start gap-3">
                    {product.images?.[0] ? (
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        className="h-16 w-20 shrink-0 rounded-lg border border-slate-rim bg-porcelain p-0.5 object-contain"
                      />
                    ) : (
                      <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-lg border border-slate-rim bg-porcelain text-[10px] text-cobalt-ink-muted">
                        No img
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-cobalt-ink">{product.name}</p>
                        {product.featured && (
                          <span className="shrink-0 rounded-full border border-slate-rim bg-porcelain px-2 py-0.5 text-[10px] font-semibold text-azure-glaze">
                            Featured
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-cobalt-ink-muted">
                        {product.category} · {product.sku}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                        {hasProductPrice(product.price) && (
                          <span className="font-semibold text-cobalt-ink">
                            {formatPKR(product.price)}
                          </span>
                        )}
                        <span className="text-cobalt-ink-muted">
                          {product.images?.length || 0} photos
                        </span>
                        {(product.model3dUrl?.trim() || product.image3dUrl?.trim()) && (
                          <span className="font-medium text-azure-glaze">
                            · {product.model3dUrl?.trim() ? '3D Model' : '3D Image'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2 border-t border-slate-rim/60 pt-2.5">
                    <Link
                      to={`/admin/products/edit/${product.id}`}
                      className="flex-1 rounded-full border border-slate-rim bg-porcelain py-1.5 text-center text-xs font-semibold text-cobalt-ink hover:border-azure-glaze"
                    >
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDelete(product)}
                      className="flex-1 rounded-full border border-red-200 bg-porcelain py-1.5 text-center text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View (md+) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-rim text-xs uppercase tracking-wider text-cobalt-ink-muted">
                    <th className="py-3 pr-4">Product</th>
                    <th className="py-3 pr-4">Category</th>
                    <th className="py-3 pr-4">Price</th>
                    <th className="py-3 pr-4">Media &amp; 3D</th>
                    <th className="py-3 pr-4">Featured</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-rim/60">
                  {filtered.map((product) => (
                    <tr key={product.id} className={compact ? 'text-xs' : 'text-sm'}>
                      <td className={compact ? 'py-2 pr-4' : 'py-3.5 pr-4'}>
                        <div className="flex items-center gap-3">
                          {product.images?.[0] ? (
                            <img
                              src={product.images[0]}
                              alt={product.name}
                              className="h-12 w-16 shrink-0 rounded-lg border border-slate-rim bg-porcelain-light p-0.5 object-contain"
                            />
                          ) : (
                            <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg border border-slate-rim bg-porcelain-light text-[10px] text-cobalt-ink-muted">
                              No img
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold text-cobalt-ink">{product.name}</p>
                            <p className="text-xs text-cobalt-ink-muted">{product.sku}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-cobalt-ink-soft">{product.category}</td>
                      <td className="py-3 pr-4 font-semibold text-cobalt-ink">
                        {hasProductPrice(product.price) ? (
                          formatPKR(product.price)
                        ) : (
                          <span className="text-xs font-normal text-cobalt-ink-muted">—</span>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-cobalt-ink-muted">
                        <div>{product.images?.length || 0} photos</div>
                        <div className="text-[11px] font-medium text-azure-glaze">
                          {product.model3dUrl?.trim()
                            ? '3D Model (.glb/.gltf)'
                            : product.image3dUrl?.trim()
                              ? '3D Image'
                              : 'Photos only'}
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        {product.featured ? (
                          <span className="rounded-full border border-slate-rim bg-porcelain-light px-2.5 py-0.5 text-xs font-semibold text-azure-glaze">
                            Featured
                          </span>
                        ) : (
                          <span className="text-xs text-cobalt-ink-muted">Standard</span>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex gap-2">
                          <Link
                            to={`/admin/products/edit/${product.id}`}
                            className="rounded-full border border-slate-rim bg-porcelain-light px-3 py-1 text-xs font-semibold text-cobalt-ink hover:border-azure-glaze hover:text-azure-glaze"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDelete(product)}
                            className="rounded-full border border-red-200 bg-porcelain-light px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
