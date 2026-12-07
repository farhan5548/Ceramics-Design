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
      {/* YouTube-style mist-wall (#D3E1EC) to porcelain-light (#F7FAFC) skeleton shimmer */}
      <div className="shimmer-porcelain pointer-events-none absolute inset-0 opacity-90" />

      <div className="relative z-10 flex flex-col items-center justify-center px-4 text-center">
        {/* Subtle azure-glaze indicator ring */}
        <div className="relative flex h-12 w-12 items-center justify-center rounded-full border border-slate-rim bg-porcelain-light/95 shadow-sm">
          <span className="absolute inset-0 rounded-full border-2 border-mist-wall border-t-azure-glaze animate-spin [animation-duration:1.8s]" />
          <span className="h-2.5 w-2.5 rounded-full bg-azure-glaze/85" />
        </div>

        {!compact && (
          <p className="mt-3 rounded-full border border-slate-rim/80 bg-porcelain-light/95 px-4 py-1 text-xs font-medium text-cobalt-ink-soft shadow-sm">
            {label}
          </p>
        )}
      </div>
    </div>
  );
}
