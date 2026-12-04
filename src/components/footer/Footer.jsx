import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import logoImg from '../../assets/kiln-clay-logo.png';

export default function Footer() {
  const settings = useSelector((state) => state.ui.siteSettings);

  return (
    <footer className="border-t border-oak bg-sage-wall text-espresso">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="md:col-span-2">
          <div className="flex items-center gap-3.5">
            <img
              src={logoImg}
              alt={`${settings.companyName} logo`}
              className="h-14 w-14 shrink-0 rounded-full border border-oak bg-oatmeal-light object-cover shadow-sm"
            />
            <div>
              <h3 className="font-serif text-3xl font-semibold text-espresso">
                {settings.companyName}
              </h3>
              <p className="mt-1 text-xs font-semibold uppercase tracking-[0.2em] text-terracotta-hover">
                {settings.tagline}
              </p>
            </div>
          </div>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-espresso-soft">
            {settings.storyIntro}
          </p>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-espresso-muted">
            Explore
          </h4>
          <ul className="mt-4 space-y-2.5 text-sm text-espresso">
            <li>
              <Link to="/products" className="hover:text-terracotta-hover">
                All Ceramics
              </Link>
            </li>
            <li>
              <Link to="/about" className="hover:text-terracotta-hover">
                Company Story &amp; CEO Film
              </Link>
            </li>
            <li>
              <Link to="/book-meeting" className="hover:text-terracotta-hover">
                Book a Studio Meeting
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-espresso-muted">
            Showroom
          </h4>
          <ul className="mt-4 space-y-2.5 text-sm text-espresso">
            <li>{settings.address}</li>
            <li>{settings.phone}</li>
            <li>
              <a
                href={`mailto:${settings.email}`}
                className="underline decoration-terracotta/60 underline-offset-4 hover:text-terracotta-hover"
              >
                {settings.email}
              </a>
            </li>
            <li className="text-xs text-espresso-soft">{settings.hours}</li>
          </ul>
        </div>
      </div>

      {/* Extra bottom padding ensures floating WhatsApp button never obscures footer text */}
      <div className="border-t border-oak bg-oatmeal">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 pb-20 pt-5 text-xs text-espresso-muted sm:flex-row sm:px-6 sm:pb-6 sm:pr-56 lg:px-8 lg:pr-64">
          <span>
            © {new Date().getFullYear()} {settings.companyName}, Pakistan.
          </span>
        </div>
      </div>
    </footer>
  );
}
