export default function ProductCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col overflow-hidden rounded-2xl border border-slate-rim bg-porcelain"
    >
      {/* Image / 3D Preview Placeholder */}
      <div className="relative aspect-[4/3] w-full bg-porcelain-light p-3">
        <div className="shimmer-porcelain h-full w-full rounded-xl" />
        <div className="shimmer-porcelain absolute left-3 top-3 h-5 w-10 rounded-full border border-slate-rim/60" />
        <div className="shimmer-porcelain absolute right-3 top-3 h-8 w-8 rounded-full border border-slate-rim/60" />
        <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-slate-rim/50 bg-porcelain-light/90 px-2.5 py-1">
          <span className="shimmer-porcelain h-1.5 w-4 rounded-full" />
          <span className="shimmer-porcelain h-1.5 w-1.5 rounded-full" />
          <span className="shimmer-porcelain h-1.5 w-1.5 rounded-full" />
        </div>
      </div>

      {/* Metadata Placeholder */}
      <div className="flex flex-1 flex-col p-3 sm:p-4 lg:p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="shimmer-porcelain h-2.5 w-16 rounded-full sm:h-3 sm:w-24" />
          <div className="shimmer-porcelain hidden h-3 w-14 rounded-full sm:block" />
        </div>

        <div className="mt-2 flex flex-col gap-1.5 sm:mt-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
          <div className="shimmer-porcelain h-4 w-4/5 rounded-lg sm:h-6 sm:w-3/4" />
          <div className="shimmer-porcelain h-4 w-14 shrink-0 rounded-full sm:h-6 sm:w-16" />
        </div>

        <div className="mt-2.5 flex-1 space-y-1.5 sm:mt-3 sm:space-y-2">
          <div className="shimmer-porcelain h-3 w-full rounded sm:h-3.5" />
          <div className="shimmer-porcelain h-3 w-4/5 rounded sm:h-3.5" />
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-slate-rim/70 pt-2.5 sm:mt-4 sm:pt-3">
          <div className="shimmer-porcelain h-2.5 w-20 rounded-full sm:h-3 sm:w-28" />
          <div className="shimmer-porcelain h-2.5 w-12 rounded-full sm:h-3 sm:w-14" />
        </div>
      </div>
    </div>
  );
}
