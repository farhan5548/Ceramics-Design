import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { clearToast } from '../../features/ui/uiSlice';

export default function ToastBanner() {
  const dispatch = useDispatch();
  const toast = useSelector((state) => state.ui.toast);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => dispatch(clearToast()), 3800);
    return () => window.clearTimeout(timer);
  }, [toast, dispatch]);

  if (!toast) return null;

  const isError = toast.type === 'error';

  return (
    <div className="fixed left-1/2 top-20 z-50 -translate-x-1/2 px-4">
      <div
        className={`animate-toast-pop flex items-center gap-3 rounded-full px-5 py-2.5 text-sm font-medium shadow-xl ${
          isError ? 'bg-red-700 text-porcelain-light' : 'bg-cobalt-ink text-porcelain-light'
        }`}
      >
        <span>{toast.message}</span>
        <button
          type="button"
          onClick={() => dispatch(clearToast())}
          className="text-xs opacity-75 hover:opacity-100"
          aria-label="Dismiss notification"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
