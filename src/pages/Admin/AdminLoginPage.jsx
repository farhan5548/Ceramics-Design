import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import logoImg from '../../assets/kiln-clay-logo.png';
import { loginSuccess } from '../../features/auth/authSlice';
import { showToast } from '../../features/ui/uiSlice';
import { useLoginAdminMutation } from '../../services/api';

export default function AdminLoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  const companyName = useSelector((state) => state.ui.siteSettings.companyName);
  const [loginAdmin, { isLoading }] = useLoginAdminMutation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const res = await loginAdmin({ email, password }).unwrap();
      dispatch(loginSuccess({ user: res.user, token: res.token }));
      dispatch(showToast({ message: `Welcome back to ${companyName} Admin` }));
      navigate('/admin/dashboard');
    } catch (err) {
      if (err?.status === 401) {
        setError(err?.data?.error || 'Invalid admin email or password.');
        return;
      }

      // Offline / LocalStorage fallback when backend is not running
      if (email.trim().toLowerCase() === 'admin@nexora.pk' && password === 'Nexora123') {
        dispatch(
          loginSuccess({
            user: { email, name: 'Admin', role: 'Administrator' },
            token: `local-admin-${Date.now()}`,
          })
        );
        dispatch(showToast({ message: 'Signed in (LocalStorage Admin Mode)' }));
        navigate('/admin/dashboard');
      } else {
        setError('Invalid admin email or password.');
      }
    }
  };

  return (
    <div className="flex min-h-[82vh] items-center justify-center px-4 py-12">
      <div className="panel-card w-full max-w-md p-8">
        <div className="flex items-center gap-3">
          <img
            src={logoImg}
            alt={`${companyName} logo`}
            className="h-12 w-12 shrink-0 rounded-full border border-slate-rim bg-porcelain-light object-cover"
          />
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-azure-glaze">
              Studio Management
            </p>
            <h1 className="font-serif text-3xl font-bold text-cobalt-ink">Admin Login</h1>
          </div>
        </div>
        <p className="mt-3 text-sm text-cobalt-ink-muted">
          Sign in to manage ceramic products, images, company details, and meeting requests.
        </p>

        {error && (
          <div className="mt-4 rounded-xl bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-cobalt-ink">Email</label>
            <input
              type="email"
              required
              autoComplete="username"
              placeholder="Enter admin email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-box"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-cobalt-ink">Password</label>
            <input
              type="password"
              required
              autoComplete="current-password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-box"
            />
          </div>

          <button type="submit" disabled={isLoading} className="btn-primary w-full">
            {isLoading ? 'Authenticating...' : 'Sign In to Dashboard'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link to="/" className="text-xs font-medium text-cobalt-ink-muted hover:text-azure-glaze">
            ← Back to {companyName} Website
          </Link>
        </div>
      </div>
    </div>
  );
}
