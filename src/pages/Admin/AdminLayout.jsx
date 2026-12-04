import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import logoImg from '../../assets/kiln-clay-logo.png';
import { logout } from '../../features/auth/authSlice';
import { useGetHealthQuery } from '../../services/api';

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Overview' },
  { to: '/admin/products', label: 'Products' },
  { to: '/admin/products/add', label: 'Add Product' },
  { to: '/admin/meetings', label: 'Meetings' },
  { to: '/admin/settings', label: 'Site Settings' },
];

export default function AdminLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const user = useSelector((state) => state.auth.user);
  const companyName = useSelector((state) => state.ui.siteSettings.companyName);
  const showBackendBadge = useSelector((state) => state.auth.preferences?.showBackendBadge ?? true);
  const { isSuccess: apiOnline } = useGetHealthQuery();

  const handleLogout = () => {
    dispatch(logout());
    navigate('/admin/login');
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-porcelain-light text-cobalt-ink">
      <header className="fixed inset-x-0 top-0 z-40 border-b border-slate-rim bg-mist-wall/95 text-cobalt-ink shadow-sm backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              className="shrink-0 rounded-lg border border-slate-rim bg-porcelain-light p-2 text-cobalt-ink lg:hidden"
              aria-label="Toggle admin navigation"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                {mobileNavOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>

            <Link to="/admin/dashboard" className="flex min-w-0 items-center gap-2.5">
              <img
                src={logoImg}
                alt={`${companyName} logo`}
                className="h-9 w-9 shrink-0 rounded-full border border-slate-rim bg-porcelain-light object-cover"
              />
              <span className="truncate font-serif text-lg font-bold text-cobalt-ink sm:text-2xl">
                {companyName} Admin
              </span>
            </Link>

            {showBackendBadge && (
              <span
                className={`hidden rounded-full border px-2.5 py-0.5 text-[11px] font-semibold md:inline-block ${
                  apiOnline
                    ? 'border-slate-rim bg-porcelain-light text-azure-glaze'
                    : 'border-slate-rim bg-porcelain text-cobalt-ink-soft'
                }`}
              >
                {apiOnline ? 'Node API Connected' : 'Browser Storage Mode'}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2 text-xs sm:gap-3">
            <span className="hidden text-cobalt-ink-soft lg:inline">
              Signed in as <strong className="text-cobalt-ink">{user?.email || 'Admin'}</strong>
            </span>
            <Link
              to="/"
              className="whitespace-nowrap rounded-full border border-slate-rim bg-porcelain-light px-3 py-1.5 font-medium text-cobalt-ink hover:border-azure-glaze sm:px-3.5"
            >
              <span className="sm:hidden">Site ↗</span>
              <span className="hidden sm:inline">View Website ↗</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="whitespace-nowrap rounded-full bg-azure-glaze px-3 py-1.5 font-semibold text-white hover:bg-azure-glaze-hover sm:px-3.5"
            >
              Log Out
            </button>
          </div>
        </div>

        {/* Mobile Admin Drawer */}
        {mobileNavOpen && (
          <nav className="border-t border-slate-rim bg-porcelain-light px-4 py-3 lg:hidden">
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              {ADMIN_NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/admin/products'}
                  onClick={() => setMobileNavOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-3.5 py-2 text-center text-xs font-semibold transition sm:text-sm ${
                      isActive
                        ? 'bg-azure-glaze text-white'
                        : 'border border-slate-rim bg-porcelain text-cobalt-ink-soft hover:border-azure-glaze'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          </nav>
        )}
      </header>

      <div className="pt-[65px]">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:grid-cols-12 lg:px-8">
          <aside className="hidden min-w-0 lg:sticky lg:top-[92px] lg:col-span-3 lg:block lg:self-start">
            <nav className="flex max-h-[calc(100vh-112px)] flex-col gap-2 overflow-y-auto rounded-2xl border border-slate-rim bg-porcelain p-3 shadow-sm">
              {ADMIN_NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/admin/products'}
                  className={({ isActive }) =>
                    `rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? 'bg-azure-glaze text-white shadow-sm'
                        : 'text-cobalt-ink-soft hover:bg-porcelain-light hover:text-azure-glaze'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </aside>

          <main className="min-w-0 lg:col-span-9">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
