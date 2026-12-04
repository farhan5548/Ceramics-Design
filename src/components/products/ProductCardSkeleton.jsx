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
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="shimmer-porcelain h-3 w-24 rounded-full" />
          <div className="shimmer-porcelain h-3 w-14 rounded-full" />
        </div>

        <div className="mt-2.5 flex items-start justify-between gap-3">
          <div className="shimmer-porcelain h-6 w-3/4 rounded-lg" />
          <div className="shimmer-porcelain h-6 w-16 shrink-0 rounded-full" />
        </div>

        <div className="mt-3 flex-1 space-y-2">
          <div className="shimmer-porcelain h-3.5 w-full rounded" />
          <div className="shimmer-porcelain h-3.5 w-4/5 rounded" />
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-rim/70 pt-3">
          <div className="shimmer-porcelain h-3 w-28 rounded-full" />
          <div className="shimmer-porcelain h-3 w-14 rounded-full" />
        </div>
      </div>
    </div>
  );
}
