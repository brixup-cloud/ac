import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Phone, ShieldCheck } from 'lucide-react';
import logoImg from '../assets/logo.svg';
import { useAdminAuth } from '../admin/adminAuthStore';
import { getApiErrorMessage } from '../admin/api';
import { SITE_CONFIG } from '../config';

function resolveLoginError(err) {
  if (err?.isStaffOnly) {
    return 'This login is for staff only';
  }
  const status = err?.response?.status;
  if (status === 429) {
    return 'Too many attempts, try again after 15 minutes';
  }
  if (!err?.response) {
    return 'Server not reachable. Please check your connection or try again later.';
  }
  if (status === 400 || status === 401 || status === 403) {
    return err.response?.data?.message || 'Wrong phone number or password.';
  }
  return getApiErrorMessage(err, 'Unable to sign in. Please try again.');
}

export function LoginPage() {
  const { isAuthenticated, login } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const targetAfterLogin =
    typeof location.state?.from === 'string' && location.state.from.startsWith('/admin')
      ? location.state.from
      : '/admin';

  if (isAuthenticated) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedPhone = phone.trim();
    if (!trimmedPhone) {
      setError('Please enter your phone number.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    try {
      const user = await login({ phone: trimmedPhone, password });
      if (user?.role === 'admin') {
        navigate(targetAfterLogin, { replace: true });
      } else {
        setError('This login is for staff only');
      }
    } catch (err) {
      setError(resolveLoginError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-3 py-8 sm:px-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-5 shadow-xl sm:p-8">
        <div className="flex flex-col items-center text-center">
          <img
            src={logoImg}
            alt={SITE_CONFIG.fullBrandName}
            className="h-14 w-14 rounded-full object-cover shadow-sm ring-2 ring-sky-100"
          />
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Staff Login
          </div>
          <h1 className="mt-3 text-xl font-extrabold tracking-tight text-slate-900">
            {SITE_CONFIG.fullBrandName}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Sign in with your phone number and password
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800 break-words"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="login-phone" className="mb-1.5 block text-sm font-bold text-slate-800">
              Phone Number
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="login-phone"
                type="tel"
                inputMode="tel"
                autoComplete="username"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter your phone number"
                className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white pr-3.5 pl-10 text-base text-slate-900 focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-sm font-bold text-slate-800"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white pr-12 pl-10 text-base text-slate-900 focus:border-sky-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="absolute top-1/2 right-1.5 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="min-h-[48px] w-full rounded-xl bg-sky-600 px-5 text-base font-bold text-white shadow-sm shadow-sky-600/20 transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
