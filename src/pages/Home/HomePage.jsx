import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import CeramicScene3D from '../../components/common/CeramicScene3D';
import ProductCard from '../../components/products/ProductCard';

export default function HomePage() {
  const products = useSelector((state) => state.products.items);
  const settings = useSelector((state) => state.ui.siteSettings);

  const featuredProducts = products.filter((p) => p.featured).slice(0, 4);
  const displayProducts = featuredProducts.length > 0 ? featuredProducts : products.slice(0, 4);
  const slides = Array.isArray(settings.heroSlides) ? settings.heroSlides.slice(0, 10) : [];
  const intervalMs = Math.max(1500, (Number(settings.heroSlideIntervalSec) || 4) * 1000);

  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || slides.length <= 1) return undefined;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [paused, slides.length, intervalMs]);

  const safeSlideIdx = slides.length > 0 ? activeSlide % slides.length : 0;
  const currentSlide = slides[safeSlideIdx];

  return (
    <div className="overflow-x-hidden bg-oatmeal-light text-espresso">
      {/* Hero Section with Left Description & Right 3D Images */}
      <section className="border-b border-oak bg-sage-wall">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-20">
          <div className="min-w-0 lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-terracotta-hover">
              {settings.tagline}
            </p>
            <h1 className="mt-4 break-words font-serif text-4xl font-bold leading-[1.08] text-espresso sm:text-5xl lg:text-[3.5rem]">
              {settings.heroHeadline}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-espresso-soft sm:text-lg">
              {settings.heroSubheadline}
            </p>
            <div className="mt-8 flex flex-wrap gap-3.5">
              <Link
                to="/products"
                className="rounded-full bg-terracotta px-7 py-3.5 text-sm font-semibold text-oatmeal-light shadow-sm transition hover:bg-terracotta-hover"
              >
                Explore Products
              </Link>
              <Link
                to="/book-meeting"
                className="rounded-full border border-oak bg-oatmeal px-7 py-3.5 text-sm font-semibold text-espresso transition hover:border-terracotta hover:bg-oatmeal-light"
              >
                Book a Studio Meeting
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-4 border-t border-oak pt-6 sm:gap-6">
              <div className="min-w-0">
                <p className="font-serif text-xl font-bold text-espresso sm:text-3xl">1220°C</p>
                <p className="text-xs text-espresso-soft">Reduction Kiln Fired</p>
              </div>
              <div className="min-w-0">
                <p className="font-serif text-xl font-bold text-espresso sm:text-3xl">12+ Yrs</p>
                <p className="text-xs text-espresso-soft">Lahore Ceramic Craft</p>
              </div>
              <div className="min-w-0">
                <p className="font-serif text-xl font-bold text-espresso sm:text-3xl">Lead-Free</p>
                <p className="text-xs text-espresso-soft">In-House Mineral Glazes</p>
              </div>
            </div>
          </div>

          <div
            className="min-w-0 lg:col-span-6"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            <div className="rounded-3xl border border-oak bg-oatmeal p-2.5 shadow-warm sm:p-3">
              {slides.length > 0 && (currentSlide?.image || currentSlide?.model3dUrl) ? (
                <div className="space-y-2.5">
                  {(() => {
                    const glbSrc =
                      currentSlide.model3dUrl ||
                      (/\.(glb|gltf)(\?.*)?$/i.test(currentSlide.image || '') ||
                      (currentSlide.image || '').startsWith('data:model/gltf')
                        ? currentSlide.image
                        : '');
                    const isGlbSlide = currentSlide.type === 'glb' || Boolean(glbSrc);
                    return (
                      <CeramicScene3D
                        key={currentSlide.id || safeSlideIdx}
                        mode="single"
                        model3dType={isGlbSlide ? 'glb' : 'image3d'}
                        model3dUrl={isGlbSlide ? glbSrc : ''}
                        image3dUrl={isGlbSlide ? '' : currentSlide.image}
                        productName={currentSlide.title || settings.companyName}
                        className="h-[300px] w-full sm:h-[400px]"
                      />
                    );
                  })()}

                  {(slides.length > 1 || currentSlide.title) && (
                    <div className="flex items-center justify-between gap-3 px-2 pb-1">
                      <p className="truncate text-xs font-medium text-espresso-soft">
                        {currentSlide.title || `${settings.companyName} Showcase`}
                      </p>

                      {slides.length > 1 && (
                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setActiveSlide((prev) => (prev - 1 + slides.length) % slides.length)
                            }
                            aria-label="Previous 3D image"
                            className="flex h-7 w-7 items-center justify-center rounded-full border border-oak bg-oatmeal-light text-xs font-semibold text-espresso transition hover:border-terracotta hover:bg-terracotta hover:text-oatmeal-light"
                          >
                            ‹
                          </button>

                          <div className="flex items-center gap-1.5">
                            {slides.map((slide, idx) => (
                              <button
                                key={slide.id || idx}
                                type="button"
                                aria-label={`Go to 3D image ${idx + 1}`}
                                onClick={() => setActiveSlide(idx)}
                                className={`h-1.5 rounded-full transition-all ${
                                  idx === safeSlideIdx
                                    ? 'w-5 bg-terracotta'
                                    : 'w-1.5 bg-oak hover:bg-espresso-muted'
                                }`}
                              />
                            ))}
                          </div>

                          <button
                            type="button"
                            onClick={() => setActiveSlide((prev) => (prev + 1) % slides.length)}
                            aria-label="Next 3D image"
                            className="flex h-7 w-7 items-center justify-center rounded-full border border-oak bg-oatmeal-light text-xs font-semibold text-espresso transition hover:border-terracotta hover:bg-terracotta hover:text-oatmeal-light"
                          >
                            ›
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <CeramicScene3D mode="trio" className="h-[300px] w-full sm:h-[400px]" />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="border-b border-oak bg-oatmeal-light py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-terracotta">
                Signature Pieces
              </p>
              <h2 className="mt-1 font-serif text-3xl font-semibold text-espresso sm:text-4xl">
                Featured Ceramics
              </h2>
            </div>
            {products.length > 0 && (
              <Link
                to="/products"
                className="text-sm font-semibold text-terracotta underline decoration-oak underline-offset-4 hover:text-terracotta-hover"
              >
                View All {products.length} Pieces →
              </Link>
            )}
          </div>

          {displayProducts.length === 0 ? (
            <div className="mt-8 rounded-3xl border border-dashed border-oak bg-oatmeal p-10 text-center">
              <p className="font-serif text-2xl font-semibold text-espresso">
                No Products Uploaded Yet
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm text-espresso-muted">
                Products added by the Admin via <strong>/admin</strong> will appear in this
                gallery automatically.
              </p>
            </div>
          ) : (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {displayProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Company Introduction */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid items-center gap-8 rounded-3xl border border-oak bg-oatmeal p-6 shadow-warm sm:p-10 lg:grid-cols-12 lg:gap-10">
          {settings.ceoPosterUrl && (
            <div className="flex aspect-[4/3] min-w-0 items-center justify-center overflow-hidden rounded-2xl border border-oak bg-oatmeal-light p-2.5 lg:col-span-6">
              <img
                src={settings.ceoPosterUrl}
                alt={`${settings.ceoName} in the ${settings.companyName} studio`}
                className="h-full w-full rounded-xl object-contain"
              />
            </div>
          )}
          <div className={`min-w-0 ${settings.ceoPosterUrl ? 'lg:col-span-6' : 'lg:col-span-12'}`}>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-terracotta">
              Our Heritage
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-espresso sm:text-4xl">
              Crafted with Patience, Fired for Generations
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-espresso-soft sm:text-base">
              {settings.storyIntro}
            </p>
            <blockquote className="mt-5 border-l-2 border-terracotta pl-4 font-serif text-lg italic text-espresso">
              {settings.ceoQuote}
            </blockquote>
            <p className="mt-2 text-xs font-medium text-espresso-muted">
              — {settings.ceoName}, {settings.ceoTitle}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/about"
                className="rounded-full bg-terracotta px-6 py-3 text-xs font-semibold text-oatmeal-light transition hover:bg-terracotta-hover"
              >
                Read Story &amp; Watch Film
              </Link>
              <Link
                to="/book-meeting"
                className="rounded-full border border-oak bg-oatmeal-light px-6 py-3 text-xs font-semibold text-espresso transition hover:border-terracotta"
              >
                Book Studio Visit
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Call to Action Section */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-oak bg-espresso px-6 py-10 text-oatmeal-light shadow-warm sm:px-10 sm:py-12 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-oak">
              Trade, Hospitality &amp; Collectors
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-oatmeal-light sm:text-4xl">
              Commission Custom Stoneware for Your Space
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-oatmeal/90">
              Reserve a private walkthrough of our glaze library or discuss bespoke tableware runs
              directly with our studio team.
            </p>
          </div>
          <Link
            to="/book-meeting"
            className="shrink-0 rounded-full bg-terracotta px-7 py-3.5 text-sm font-semibold text-oatmeal-light shadow transition hover:bg-terracotta-hover"
          >
            Book a Meeting →
          </Link>
        </div>
      </section>
    </div>
  );
}
