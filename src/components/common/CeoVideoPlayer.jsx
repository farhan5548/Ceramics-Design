/**
 * CEO Introduction Video Player.
 * Renders the Admin-uploaded video (stored in LocalStorage), falls back to the uploaded
 * CEO / studio photo if no video is present yet, or renders a studio placeholder.
 */
export default function CeoVideoPlayer({ videoUrl, posterUrl, ceoName, ceoTitle }) {
  const hasVideo = Boolean(videoUrl && videoUrl.trim());
  const hasPoster = Boolean(posterUrl && posterUrl.trim());

  if (!hasVideo && hasPoster) {
    return (
      <div className="overflow-hidden rounded-2xl border border-slate-rim bg-porcelain-light text-cobalt-ink shadow-warm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-rim bg-porcelain px-4 py-2.5 text-xs">
          <span className="font-semibold text-cobalt-ink">{ceoName}</span>
          <span className="text-cobalt-ink-muted">{ceoTitle}</span>
        </div>
        <div className="flex aspect-[4/3] w-full items-center justify-center bg-porcelain-light p-3 sm:aspect-video">
          <img
            src={posterUrl}
            alt={`${ceoName} — ${ceoTitle}`}
            className="h-full w-full rounded-xl object-contain"
          />
        </div>
      </div>
    );
  }

  if (!hasVideo) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center rounded-2xl border border-dashed border-slate-rim bg-porcelain p-6 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-porcelain-light text-azure-glaze shadow-sm ring-1 ring-slate-rim">
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
            />
          </svg>
        </div>
        <p className="mt-3 font-serif text-xl font-semibold text-cobalt-ink">
          No Studio Video Uploaded Yet
        </p>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-cobalt-ink-muted">
          The Admin can upload a CEO introduction video in <strong>/admin/settings</strong>.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-rim bg-porcelain-light text-cobalt-ink shadow-warm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-rim bg-porcelain px-4 py-2.5 text-xs">
        <span className="font-semibold text-cobalt-ink">{ceoName}</span>
        <span className="text-cobalt-ink-muted">{ceoTitle}</span>
      </div>
      <video
        src={videoUrl}
        poster={posterUrl || undefined}
        controls
        playsInline
        className="aspect-video w-full bg-cobalt-ink object-contain"
      />
    </div>
  );
}
