/**
 * Registers the Sunrise Ceramics PWA service worker.
 */
export function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Service worker registration is optional in restricted environments
    });
  });
}
