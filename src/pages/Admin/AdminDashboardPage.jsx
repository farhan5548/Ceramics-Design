import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { formatPKR, hasProductPrice } from '../../utils/currency';
import { getProductMediaList } from '../../utils/productMedia';
import { formatTime12h } from '../../utils/time';

export default function AdminDashboardPage() {
  const products = useSelector((state) => state.products.items);
  const meetings = useSelector((state) => state.meetings.items);
  const favoritesCount = useSelector((state) => state.favorites.ids.length);

  const pendingMeetings = meetings.filter((m) => m.status === 'Pending').length;

  const stats = [
    {
      label: 'Total Products',
      value: products.length,
      to: '/admin/products',
      hint: 'View all products →',
      accent: 'text-cobalt-ink',
    },
    {
      label: 'Meeting Requests',
      value: meetings.length,
      to: '/admin/meetings',
      hint: 'View all meetings →',
      accent: 'text-cobalt-ink',
    },
    {
      label: 'Pending Meetings',
      value: pendingMeetings,
      to: '/admin/meetings?status=Pending',
      hint: 'Review pending →',
      accent: 'text-azure-glaze',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-rim bg-porcelain p-4 sm:flex-row sm:items-center sm:p-6">
        <div className="min-w-0">
          <h1 className="font-serif text-2xl font-bold text-cobalt-ink sm:text-3xl">
            Dashboard Overview
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-cobalt-ink-muted sm:text-sm">
            Manage catalog inventory, client consultations ({pendingMeetings} pending), and website
            settings. Favorites on this browser: {favoritesCount}.
          </p>
        </div>
        <Link
          to="/admin/products/add"
          className="w-full shrink-0 rounded-full bg-azure-glaze px-5 py-2.5 text-center text-xs font-semibold text-white hover:bg-azure-glaze-hover sm:w-auto"
        >
          + Add New Product
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            to={stat.to}
            className="group flex flex-col justify-between rounded-2xl border border-slate-rim bg-porcelain p-4 transition duration-200 hover:-translate-y-0.5 hover:border-azure-glaze hover:shadow-warm sm:p-5"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-cobalt-ink-muted sm:text-xs">
                {stat.label}
              </p>
              <p className={`mt-2 font-serif text-3xl font-bold sm:text-4xl ${stat.accent}`}>
                {stat.value}
              </p>
            </div>
            <p className="mt-3 text-[11px] font-semibold text-azure-glaze group-hover:underline sm:text-xs">
              {stat.hint}
            </p>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="min-w-0 rounded-2xl border border-slate-rim bg-porcelain p-4 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-xl font-semibold text-cobalt-ink sm:text-2xl">
              Recent Meeting Requests
            </h2>
            <Link
              to="/admin/meetings"
              className="shrink-0 text-xs font-semibold text-azure-glaze hover:underline"
            >
              View All →
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {meetings.slice(0, 4).map((mtg) => (
              <Link
                key={mtg.id}
                to="/admin/meetings"
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-rim/70 bg-porcelain-light px-3.5 py-3 text-sm transition hover:border-azure-glaze sm:px-4"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-cobalt-ink">{mtg.customerName}</p>
                  <p className="truncate text-xs text-cobalt-ink-muted">
                    {mtg.preferredDate}
                    {mtg.preferredTime ? ` (${formatTime12h(mtg.preferredTime)})` : ''} · {mtg.productInterest}
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-slate-rim bg-porcelain px-2.5 py-1 text-[11px] font-semibold text-cobalt-ink sm:px-3 sm:text-xs">
                  {mtg.status}
                </span>
              </Link>
            ))}
            {meetings.length === 0 && (
              <p className="text-sm text-cobalt-ink-muted">No meeting requests recorded yet.</p>
            )}
          </div>
        </div>

        <div className="min-w-0 rounded-2xl border border-slate-rim bg-porcelain p-4 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-xl font-semibold text-cobalt-ink sm:text-2xl">
              Latest Products
            </h2>
            <Link
              to="/admin/products"
              className="shrink-0 text-xs font-semibold text-azure-glaze hover:underline"
            >
              Manage Catalog →
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {products.slice(0, 4).map((product) => {
              const mediaList = getProductMediaList(product);
              const firstImg = mediaList.find((m) => m.type === 'image' || m.type === 'image3d');
              const hasGlb = mediaList.some((m) => m.type === 'glb');
              return (
                <div
                  key={product.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-rim/70 bg-porcelain-light p-2.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {firstImg ? (
                      <img
                        src={firstImg.url}
                        alt={product.name}
                        className="h-12 w-16 shrink-0 rounded-lg border border-slate-rim bg-porcelain p-0.5 object-contain"
                      />
                    ) : hasGlb ? (
                      <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg border border-slate-rim bg-porcelain text-[10px] font-bold text-azure-glaze">
                        3D GLB
                      </div>
                    ) : (
                      <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg border border-slate-rim bg-porcelain text-[10px] text-cobalt-ink-muted">
                        No media
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-cobalt-ink">{product.name}</p>
                      <p className="truncate text-xs text-cobalt-ink-muted">
                        {product.category}
                        {hasProductPrice(product.price) ? ` · ${formatPKR(product.price)}` : ''}
                      </p>
                    </div>
                  </div>
                  <Link
                    to={`/admin/products/edit/${product.id}`}
                    className="shrink-0 rounded-full border border-slate-rim bg-porcelain px-3 py-1 text-xs font-medium text-cobalt-ink hover:border-azure-glaze"
                  >
                    Edit
                  </Link>
                </div>
              );
            })}
            {products.length === 0 && (
              <p className="text-sm text-cobalt-ink-muted">No products uploaded yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
