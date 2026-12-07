import { useState } from 'react';
import { useSelector } from 'react-redux';
import { useLoginAdminMutation } from '../../services/api';

/**
 * Prompts for the signed-in Admin password before destructive admin actions.
 */
export default function AdminPasswordModal({
  isOpen,
  onClose,
  onVerified,
  title = 'Verify Admin Password',
  description = 'Enter your admin password to confirm this action.',
  confirmLabel = 'Confirm',
}) {
  const adminEmail = useSelector((state) => state.auth.user?.email) || 'admin@nexora.pk';
  const [loginAdmin, { isLoading: verifying }] = useLoginAdminMutation();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!password) {
      setError('Please enter your admin password.');
      return;
    }

    try {
      await loginAdmin({ email: adminEmail, password }).unwrap();
    } catch (err) {
      if (err?.status === 401) {
        setError(err?.data?.error || 'Incorrect admin password.');
        return;
      }

      // Offline / LocalStorage fallback verification matching AdminLoginPage
      const matchesOffline =
        adminEmail.trim().toLowerCase() === 'admin@nexora.pk' && password === 'Nexora123';
      if (!matchesOffline) {
        setError('Incorrect admin password.');
        return;
      }
    }

    setPassword('');
    setError('');
    await onVerified();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-password-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-cobalt-ink/40 p-4 backdrop-blur-sm"
    >
      <div className="animate-tab-enter w-full max-w-md rounded-3xl border border-slate-rim bg-porcelain p-6 shadow-warm sm:p-7">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-azure-glaze">
          Admin Security Check
        </p>
        <h2
          id="admin-password-modal-title"
          className="mt-1 font-serif text-2xl font-bold text-cobalt-ink"
        >
          {title}
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-cobalt-ink-muted sm:text-sm">
          {description} Account: <strong>{adminEmail}</strong>.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="admin-security-password"
              className="mb-1.5 block text-xs font-semibold text-cobalt-ink"
            >
              Admin Password *
            </label>
            <input
              id="admin-security-password"
              type="password"
              autoFocus
              required
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError('');
              }}
              placeholder="Enter admin password"
              className="input-box"
            />
            {error && <p className="mt-1.5 text-xs font-medium text-red-600">{error}</p>}
          </div>

          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => {
                setPassword('');
                setError('');
                onClose();
              }}
              className="btn-secondary w-full py-2.5 sm:w-auto sm:px-6"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={verifying}
              className="btn-primary w-full py-2.5 sm:w-auto sm:px-6"
            >
              {verifying ? 'Verifying...' : confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
