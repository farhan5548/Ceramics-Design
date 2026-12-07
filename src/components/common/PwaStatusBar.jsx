import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

/**
 * Displays an offline status notice when disconnected and an optional
 * "Install App" prompt when the browser supports PWA installation.
 */
export default function PwaStatusBar() {
  const companyName = useSelector((state) => state.ui.siteSettings.companyName);
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [installPrompt, setInstallPrompt] = useState(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    const handleInstallPrompt = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };

    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    window.addEventListener('beforeinstallprompt', handleInstallPrompt);

    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  return (
    <>
      {isOffline && (
        <div className="bg-azure-glaze-hover px-4 py-2 text-center text-xs font-medium text-white">
          Offline Mode — Browsing cached {companyName} catalog &amp; LocalStorage data.
        </div>
      )}

      {installPrompt && !dismissed && (
        <div className="fixed bottom-16 left-4 z-40 flex max-w-xs items-center gap-3 rounded-2xl border border-slate-rim bg-porcelain-light px-4 py-3 text-xs text-cobalt-ink shadow-warm sm:bottom-5">
          <img
            src="/icons/icon-192.png"
            alt={`${companyName} App`}
            className="h-9 w-9 shrink-0 rounded-xl"
          />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-cobalt-ink">Install {companyName}</p>
            <p className="text-[11px] text-cobalt-ink-muted">Quick access &amp; offline catalog</p>
          </div>
          <button
            type="button"
            onClick={handleInstall}
            className="shrink-0 rounded-full bg-azure-glaze px-3 py-1.5 font-semibold text-white hover:bg-azure-glaze-hover"
          >
            Install
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss install prompt"
            className="text-cobalt-ink-muted hover:text-cobalt-ink"
          >
            ✕
          </button>
        </div>
      )}
    </>
  );
}
