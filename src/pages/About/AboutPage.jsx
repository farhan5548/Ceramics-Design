import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import CeoVideoPlayer from '../../components/common/CeoVideoPlayer';

export default function AboutPage() {
  const settings = useSelector((state) => state.ui.siteSettings);
  const products = useSelector((state) => state.products.items);

  const uploadedGallery = products
    .flatMap((p) => (Array.isArray(p.images) ? p.images : []))
    .slice(0, 3);

  const milestones = [
    {
      year: '2014',
      title: 'First Kick Wheel & Gas Kiln',
      text: `${settings.ceoName} opens ${settings.companyName} in a converted Lahore studio with two potters and local Salt Range stoneware.`,
    },
    {
      year: '2018',
      title: 'Hospitality & Architectural Studio',
      text: 'Launched custom dinnerware and sculptural planter programs for boutique cafes, hotels, and architects across Pakistan.',
    },
    {
      year: '2023',
      title: 'Zero-Waste Mineral Glaze Lab',
      text: 'Introduced closed-loop clay recycling and lead-free mineral glaze formulations fired at 1220°C.',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-terracotta">
          Company Story
        </p>
        <h1 className="mt-2 font-serif text-4xl font-bold text-espresso sm:text-5xl">
          Born from Earth, Shaped by Light
        </h1>
        <p className="mt-5 text-base leading-relaxed text-espresso-soft sm:text-lg">
          {settings.storyIntro}
        </p>
        <p className="mt-4 text-sm leading-relaxed text-espresso-muted sm:text-base">
          {settings.storyExtended}
        </p>
      </div>

      {/* CEO Introduction Video */}
      <section className="mt-12 grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="min-w-0 lg:col-span-7">
          <CeoVideoPlayer
            videoUrl={settings.ceoVideoUrl}
            posterUrl={settings.ceoPosterUrl}
            ceoName={settings.ceoName}
            ceoTitle={settings.ceoTitle}
          />
        </div>
        <div className="min-w-0 rounded-3xl border border-oak bg-oatmeal p-6 shadow-warm sm:p-7 lg:col-span-5">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-terracotta">
            Message From Our Founder
          </span>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-espresso">
            {settings.ceoName}
          </h2>
          <p className="text-xs font-medium text-espresso-muted">{settings.ceoTitle}</p>
          <blockquote className="mt-5 border-l-2 border-terracotta pl-4 font-serif text-xl italic leading-relaxed text-espresso">
            {settings.ceoQuote}
          </blockquote>
          <p className="mt-5 text-sm leading-relaxed text-espresso-soft">
            Watch the studio introduction to learn how each batch of clay is thrown, glazed, and
            kiln-fired in our workshop.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/book-meeting"
              className="rounded-full bg-terracotta px-5 py-2.5 text-xs font-semibold text-oatmeal-light hover:bg-terracotta-hover"
            >
              Meet Our Studio Team
            </Link>
            <Link
              to="/products"
              className="rounded-full border border-oak bg-oatmeal-light px-5 py-2.5 text-xs font-semibold text-espresso hover:border-terracotta"
            >
              Browse Collections
            </Link>
          </div>
        </div>
      </section>

      {/* Heritage Timeline */}
      <section className="mt-16">
        <h2 className="font-serif text-3xl font-semibold text-espresso">Our Studio Timeline</h2>
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {milestones.map((item) => (
            <div key={item.year} className="rounded-2xl border border-oak bg-oatmeal p-6">
              <span className="font-serif text-3xl font-bold text-terracotta">{item.year}</span>
              <h3 className="mt-2 font-serif text-xl font-semibold text-espresso">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-espresso-muted">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Dynamic Gallery from Admin Uploads */}
      {uploadedGallery.length > 0 && (
        <section className="mt-16">
          <h2 className="font-serif text-3xl font-semibold text-espresso">
            Inside {settings.companyName}
          </h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-3">
            {uploadedGallery.map((imgUrl, idx) => (
              <div
                key={`${imgUrl.slice(0, 40)}-${idx}`}
                className="aspect-[4/3] overflow-hidden rounded-2xl border border-oak bg-oatmeal p-2"
              >
                <img
                  src={imgUrl}
                  alt={`${settings.companyName} upload ${idx + 1}`}
                  className="h-full w-full rounded-xl object-contain"
                />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
