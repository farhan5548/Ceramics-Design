export default function Scene3DLoader({
  className = 'h-[340px] w-full',
  compact = false,
  label = 'Loading 3D ceramic...',
}) {
  return (
    <div
      role="status"
      aria-label={label}
      className={`${className} relative flex w-full max-w-full min-w-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-rim/50 bg-porcelain`}
    >
      {/* Calm 1.8s mist-wall to porcelain-light shimmer backdrop */}
      <div className="shimmer-porcelain pointer-events-none absolute inset-0 opacity-65" />

      <div className="relative z-10 flex flex-col items-center justify-center px-4 text-center">
        {/* Subtle azure-glaze indicator ring */}
        <div className="relative flex h-11 w-11 items-center justify-center rounded-full border border-slate-rim bg-porcelain-light/90 shadow-sm">
          <span className="absolute inset-0 rounded-full border-2 border-mist-wall border-t-azure-glaze animate-spin [animation-duration:1.8s]" />
          <span className="h-2.5 w-2.5 rounded-full bg-azure-glaze/80" />
        </div>

        {!compact && (
          <p className="mt-3 rounded-full border border-slate-rim/70 bg-porcelain-light/90 px-3.5 py-1 text-xs font-medium text-cobalt-ink-soft shadow-sm">
            {label}
          </p>
        )}
      </div>
    </div>
  );
}
