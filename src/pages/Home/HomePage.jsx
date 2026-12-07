import { lazy, Suspense, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import Scene3DLoader from '../../components/common/Scene3DLoader';
import ShimmerImage from '../../components/common/ShimmerImage';
import ProductCard from '../../components/products/ProductCard';
import ProductCardSkeleton from '../../components/products/ProductCardSkeleton';

const CeramicScene3D = lazy(() => import('../../components/common/CeramicScene3D'));

export default function HomePage() {
  const products = useSelector((state) => state.products.items);
  const isHydratingProducts = useSelector((state) => state.products.isHydrating);
  const settings = useSelector((state) => state.ui.siteSettings);

  const displayProducts = products.slice(0, 4);
  const slides = Array.isArray(settings.heroSlides) ? settings.heroSlides.slice(0, 10) : [];
  const intervalMs = Math.max(1500, (Number(settings.heroSlideIntervalSec) || 4) * 1000);

  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || slides.length <= 1) return undefined;
    const timer = window.setInterval(() => {
      if (!document.hidden) {
        setActiveSlide((prev) => (prev + 1) % slides.length);
      }
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [paused, slides.length, intervalMs]);

  const safeSlideIdx = slides.length > 0 ? activeSlide % slides.length : 0;
  const currentSlide = slides[safeSlideIdx];
  const currentSlideGlbSrc =
    currentSlide?.model3dUrl ||
    (/\.(glb|gltf)(\?.*)?$/i.test(currentSlide?.image || '') ||
    (currentSlide?.image || '').startsWith('data:model/gltf')
      ? currentSlide.image
      : '');
  const isCurrentSlideGlb = currentSlide?.type === 'glb' || Boolean(currentSlideGlbSrc);

  return (
    <div className="overflow-x-hidden bg-porcelain-light text-cobalt-ink">
      {/* Hero Section with Left Description & Right 3D Images */}
      <section
        className="border-b border-slate-rim bg-mist-wall bg-cover bg-center"
        style={{
          backgroundImage:
            "linear-gradient(90deg, rgba(247,250,252,0.82), rgba(247,250,252,0.68) 52%, rgba(211,225,236,0.48)), url('/images/hero-blue-ceramic.png')",
        }}
      >
        <div className="mx-auto grid max-w-7xl items-center gap-7 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-10">
          <div className="min-w-0 lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-azure-glaze-hover">
              {settings.tagline}
            </p>
            <h1 className="mt-4 break-words font-serif text-4xl font-bold leading-[1.08] text-cobalt-ink sm:text-5xl lg:text-[3.5rem]">
              {settings.heroHeadline}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-cobalt-ink-soft sm:text-lg">
              {settings.heroSubheadline}
            </p>
            <div className="mt-8 flex flex-wrap gap-3.5">
              <Link
                to="/products"
                className="btn-primary px-7 py-3.5"
              >
                Explore Products
              </Link>
              <Link
                to="/book-meeting"
                className="btn-secondary px-7 py-3.5"
              >
                Book a Studio Meeting
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-4 border-t border-slate-rim pt-6 sm:gap-6">
              <div className="min-w-0">
                <p className="font-serif text-xl font-bold text-cobalt-ink sm:text-3xl">1220°C</p>
                <p className="text-xs text-cobalt-ink-soft">Reduction Kiln Fired</p>
              </div>
              <div className="min-w-0">
                <p className="font-serif text-xl font-bold text-cobalt-ink sm:text-3xl">12+ Yrs</p>
                <p className="text-xs text-cobalt-ink-soft">Lahore Ceramic Craft</p>
              </div>
              <div className="min-w-0">
                <p className="font-serif text-xl font-bold text-cobalt-ink sm:text-3xl">Lead-Free</p>
                <p className="text-xs text-cobalt-ink-soft">In-House Mineral Glazes</p>
              </div>
            </div>
          </div>

          <div
            className="min-w-0 lg:col-span-6"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            <div className="rounded-3xl border border-slate-rim bg-porcelain/90 p-2.5 shadow-warm backdrop-blur-sm sm:p-3">
              {slides.length > 0 && (currentSlide?.image || currentSlide?.model3dUrl) ? (
                <div className="space-y-2.5">
                  <Suspense
                    fallback={
                      <Scene3DLoader
                        className="h-[260px] w-full sm:h-[340px]"
                        label="Loading 3D ceramic..."
                      />
                    }
                  >
                    <CeramicScene3D
                      key={currentSlide.id || safeSlideIdx}
                      mode="single"
                      model3dType={isCurrentSlideGlb ? 'glb' : 'image3d'}
                      model3dUrl={isCurrentSlideGlb ? currentSlideGlbSrc : ''}
                      image3dUrl={isCurrentSlideGlb ? '' : currentSlide.image}
                      productName={currentSlide.title || settings.companyName}
                      showInteractionHint={false}
                      modelScale={isCurrentSlideGlb ? 0.7 : 1}
                      className="h-[260px] w-full sm:h-[340px]"
                    />
                  </Suspense>

                  <div className="flex w-full flex-nowrap items-center gap-2 px-2 pb-1">
                    <p className="w-[152px] max-w-full flex-none truncate whitespace-nowrap rounded-full border border-slate-rim bg-porcelain-light/95 px-2 py-1 text-[10px] font-medium text-cobalt-ink-soft shadow-sm sm:w-auto sm:px-3 sm:text-[11px]">
                      {isCurrentSlideGlb
                        ? 'Drag to rotate · Scroll to zoom 3D model'
                        : 'Move cursor or tap to tilt 3D view'}
                    </p>

                    {slides.length > 1 && (
                      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setActiveSlide((prev) => (prev - 1 + slides.length) % slides.length)
                          }
                          aria-label="Previous 3D image"
                          className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-rim bg-porcelain-light text-sm font-semibold text-cobalt-ink transition hover:border-azure-glaze sm:h-8 sm:w-8 sm:text-xs"
                        >
                          ‹
                        </button>

                        <div className="flex items-center gap-1 sm:gap-1.5">
                          {slides.map((slide, idx) => (
                            <button
                              key={slide.id || idx}
                              type="button"
                              aria-label={`Go to 3D image ${idx + 1}`}
                              onClick={() => setActiveSlide(idx)}
                              className={`h-1.5 rounded-full transition-all ${
                                idx === safeSlideIdx
                                  ? 'w-4 bg-azure-glaze sm:w-5'
                                  : 'w-1.5 bg-slate-rim hover:bg-cobalt-ink-muted'
                              }`}
                            />
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => setActiveSlide((prev) => (prev + 1) % slides.length)}
                          aria-label="Next 3D image"
                          className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-rim bg-porcelain-light text-sm font-semibold text-cobalt-ink transition hover:border-azure-glaze sm:h-8 sm:w-8 sm:text-xs"
                        >
                          ›
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <Suspense
                  fallback={
                    <Scene3DLoader
                      className="h-[260px] w-full sm:h-[340px]"
                      label="Loading 3D studio..."
                    />
                  }
                >
                  <CeramicScene3D mode="trio" className="h-[260px] w-full sm:h-[340px]" />
                </Suspense>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Ceramic Collection */}
      <section className="border-b border-slate-rim bg-porcelain-light py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-azure-glaze">
                Signature Pieces
              </p>
              <h2 className="mt-1 font-serif text-3xl font-semibold text-cobalt-ink sm:text-4xl">
                Our Ceramics
              </h2>
            </div>
            {products.length > 0 && (
              <Link
                to="/products"
                className="text-sm font-semibold text-azure-glaze underline decoration-slate-rim underline-offset-4 hover:text-azure-glaze-hover"
              >
                View All {products.length} Pieces →
              </Link>
            )}
          </div>

          {isHydratingProducts ? (
            <div className="mt-8 grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
              {Array.from({ length: 4 }).map((_, idx) => (
                <ProductCardSkeleton key={idx} />
              ))}
            </div>
          ) : displayProducts.length === 0 ? (
            <div className="mt-8 rounded-3xl border border-dashed border-slate-rim bg-porcelain p-10 text-center">
              <p className="font-serif text-2xl font-semibold text-cobalt-ink">
                No Products Uploaded Yet
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm text-cobalt-ink-muted">
                Products added by the Admin via <strong>/admin</strong> will appear in this
                gallery automatically.
              </p>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
              {displayProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Company Introduction */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid items-center gap-8 rounded-3xl border border-slate-rim bg-porcelain p-6 shadow-warm sm:p-10 lg:grid-cols-12 lg:gap-10">
          {settings.ceoPosterUrl && (
            <div className="flex aspect-[4/3] min-w-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-rim bg-porcelain-light p-2.5 lg:col-span-6">
              <ShimmerImage
                src={settings.ceoPosterUrl}
                alt={`${settings.ceoName} in the ${settings.companyName} studio`}
                loading="lazy"
                decoding="async"
                wrapperClassName="relative h-full w-full overflow-hidden rounded-xl"
                className="h-full w-full rounded-xl object-contain"
              />
            </div>
          )}
          <div className={`min-w-0 ${settings.ceoPosterUrl ? 'lg:col-span-6' : 'lg:col-span-12'}`}>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-azure-glaze">
              Our Heritage
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-cobalt-ink sm:text-4xl">
              Crafted with Patience, Fired for Generations
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-cobalt-ink-soft sm:text-base">
              {settings.storyIntro}
            </p>
            <blockquote className="mt-5 border-l-2 border-azure-glaze pl-4 font-serif text-lg italic text-cobalt-ink">
              {settings.ceoQuote}
            </blockquote>
            <p className="mt-2 text-xs font-medium text-cobalt-ink-muted">
              — {settings.ceoName}, {settings.ceoTitle}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/about"
                className="rounded-full bg-azure-glaze px-6 py-3 text-xs font-semibold text-white transition hover:bg-azure-glaze-hover"
              >
                Read Story &amp; Watch Film
              </Link>
              <Link
                to="/book-meeting"
                className="rounded-full border border-slate-rim bg-porcelain-light px-6 py-3 text-xs font-semibold text-cobalt-ink transition hover:border-azure-glaze"
              >
                Book Studio Visit
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Call to Action Section */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-slate-rim bg-cobalt-ink px-6 py-10 text-porcelain-light shadow-warm sm:px-10 sm:py-12 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-rim">
              Trade, Hospitality &amp; Collectors
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-porcelain-light sm:text-4xl">
              Commission Custom Stoneware for Your Space
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-porcelain/90">
              Reserve a private walkthrough of our glaze library or discuss bespoke tableware runs
              directly with our studio team.
            </p>
          </div>
          <Link
            to="/book-meeting"
            className="shrink-0 rounded-full bg-azure-glaze px-7 py-3.5 text-sm font-semibold text-white shadow transition hover:bg-azure-glaze-hover"
          >
            Book a Meeting →
          </Link>
        </div>
      </section>
    </div>
  );
}
