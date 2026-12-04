import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, NavLink } from 'react-router-dom';
import logoImg from '../../assets/kiln-clay-logo.png';
import { toggleChat } from '../../features/ui/uiSlice';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/products', label: 'Products' },
  { to: '/about', label: 'Our Story' },
  { to: '/book-meeting', label: 'Book a Meeting' },
];

export default function Navbar() {
  const dispatch = useDispatch();
  const [mobileOpen, setMobileOpen] = useState(false);
  const favoritesCount = useSelector((state) => state.favorites.ids.length);
  const isChatOpen = useSelector((state) => state.ui.isChatOpen);
  const companyName = useSelector((state) => state.ui.siteSettings.companyName);

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-slate-rim bg-mist-wall/95 shadow-sm backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6 lg:px-8">
        {/* Left: Mobile Menu Button + Brand Logo */}
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="shrink-0 rounded-lg border border-slate-rim bg-porcelain-light p-2 text-cobalt-ink md:hidden"
            aria-label="Toggle menu"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              {mobileOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>

          <Link to="/" className="flex min-w-0 items-center gap-2 sm:gap-3">
            <img
              src={logoImg}
              alt={`${companyName} logo`}
              className="h-9 w-9 shrink-0 rounded-full border border-slate-rim bg-porcelain-light object-cover shadow-sm sm:h-11 sm:w-11"
            />
            <div className="min-w-0">
              <span className="block truncate font-serif text-base font-bold tracking-tight text-cobalt-ink sm:text-2xl">
                {companyName}
              </span>
              <span className="block text-[9px] font-semibold uppercase tracking-[0.18em] text-azure-glaze-hover sm:text-[10px] sm:tracking-[0.2em]">
                Kiln &amp; Clay
              </span>
            </div>
          </Link>
        </div>

        {/* Desktop Links */}
        <nav className="hidden items-center md:flex md:gap-5 lg:gap-7">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `relative whitespace-nowrap py-1 text-sm font-medium transition ${
                  isActive
                    ? 'font-semibold text-azure-glaze after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-azure-glaze'
                    : 'text-cobalt-ink hover:text-azure-glaze-hover'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right: Favorites Icon & AI Chatbot Button (shown on Mobile & Desktop) */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <Link
            to="/products?favorites=1"
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-slate-rim bg-porcelain-light text-azure-glaze transition hover:border-azure-glaze hover:bg-porcelain"
            title={`Favorites (${favoritesCount})`}
            aria-label={`Favorites (${favoritesCount})`}
          >
            <svg
              className="h-[18px] w-[18px]"
              viewBox="0 0 24 24"
              fill={favoritesCount > 0 ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth={1.9}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
              />
            </svg>
            {favoritesCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-azure-glaze px-1 text-[10px] font-bold text-white">
                {favoritesCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => {
              dispatch(toggleChat());
              setMobileOpen(false);
            }}
            aria-expanded={isChatOpen}
            aria-label="Toggle Ai Chat"
            title="Ai Chat"
            className={`group flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-semibold text-white shadow-sm transition sm:px-3.5 lg:px-4 ${
              isChatOpen
                ? 'bg-azure-glaze-hover ring-2 ring-slate-rim'
                : 'bg-azure-glaze hover:bg-azure-glaze-hover'
            }`}
          >
            <svg
              className="h-[18px] w-[18px] shrink-0 transition-transform duration-200 group-hover:scale-110"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.85}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 2.5v3" />
              <circle cx="12" cy="2" r="1" fill="currentColor" stroke="none" />
              <rect x="4.5" y="6.5" width="15" height="12" rx="4" />
              <path d="M2.5 11.5v2M21.5 11.5v2" />
              <circle cx="9.25" cy="11.75" r="1.25" fill="currentColor" stroke="none" />
              <circle cx="14.75" cy="11.75" r="1.25" fill="currentColor" stroke="none" />
              <path d="M9.25 15.25c.75.7 1.7.95 2.75.95s2-.25 2.75-.95" />
            </svg>
            <span className="hidden sm:inline">Ai Chat</span>
          </button>

          <Link
            to="/book-meeting"
            onClick={() => setMobileOpen(false)}
            aria-label="Lets Meet"
            title="Lets Meet"
            className="flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-slate-rim bg-porcelain-light px-2.5 text-xs font-semibold text-cobalt-ink transition hover:border-azure-glaze hover:bg-porcelain hover:text-azure-glaze sm:px-3.5 lg:px-4"
          >
            <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            <span className="hidden sm:inline">Lets Meet</span>
          </Link>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-rim bg-porcelain-light px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                    isActive ? 'bg-porcelain font-semibold text-azure-glaze' : 'text-cobalt-ink-soft'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
