import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../utils/authCrypto';

export default function Login() {
  const {
    loading,
    hasProfiles,
    currentProfile,
    isAuthenticated,
    isLocked,
    login,
    unlockSession,
    logout,
    storageError,
  } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-dg-bg text-sm text-dg-muted">
        Loading DayGrid...
      </div>
    );
  }

  if (!hasProfiles) {
    return <Navigate to="/register" replace />;
  }

  if (isAuthenticated && !isLocked) {
    return <Navigate to="/" replace />;
  }

  const isLockScreen = isAuthenticated && isLocked && Boolean(currentProfile);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (isLockScreen) {
        await unlockSession(password);
      } else {
        await login({ email, password });
      }
      navigate('/', { replace: true });
    } catch (err) {
      setError(err?.message || 'Invalid credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-dg-bg px-4 py-10 text-dg-text">
      <div className="w-full max-w-md space-y-6 rounded-2xl border border-dg-border bg-dg-card p-6 sm:p-8 shadow-2xl">
        {/* Branding */}
        <div className="flex items-center gap-3">
          <div
            className="grid h-10 w-10 shrink-0 grid-cols-2 gap-1 rounded-lg border border-dg-border bg-dg-elevated p-1.5"
            aria-hidden="true"
          >
            <span className="rounded-[2px] bg-dg-emerald" />
            <span className="rounded-[2px] bg-dg-emerald-soft" />
            <span className="rounded-[2px] bg-[#147A3B]" />
            <span className="rounded-[2px] bg-dg-emerald" />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-dg-text">
              {isLockScreen ? 'Session Locked' : 'Sign in to DayGrid'}
            </h1>
            <p className="text-xs text-dg-muted">
              {isLockScreen
                ? 'Locked after 30 minutes of inactivity'
                : 'Access your local productivity workspace'}
            </p>
          </div>
        </div>

        {isLockScreen && (
          <div className="flex items-center gap-3 rounded-xl border border-dg-border bg-dg-elevated p-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-dg-border bg-dg-card text-xs font-semibold text-dg-text">
              {currentProfile.avatarDataUrl ? (
                <img
                  src={currentProfile.avatarDataUrl}
                  alt={currentProfile.fullName}
                  className="h-full w-full object-cover"
                />
              ) : (
                getInitials(currentProfile.fullName)
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-dg-text">
                {currentProfile.fullName}
              </p>
              <p className="truncate text-xs text-dg-muted">
                {currentProfile.email}
              </p>
            </div>
            <Lock className="h-4 w-4 text-dg-emerald" />
          </div>
        )}

        {(storageError || error) && (
          <div
            role="alert"
            className="rounded-lg border border-dg-text/40 bg-dg-elevated px-3.5 py-2.5 text-xs text-dg-text"
          >
            {storageError || error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLockScreen && (
            <div>
              <label htmlFor="login-email" className="block text-xs font-medium text-dg-text">
                Gmail / Email Address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                placeholder="name@gmail.com"
                className="mt-1.5 h-10 w-full rounded-lg border border-dg-border bg-dg-elevated px-3 text-sm text-dg-text placeholder-dg-muted outline-none focus:border-dg-emerald"
              />
            </div>
          )}

          <div>
            <label htmlFor="login-password" className="block text-xs font-medium text-dg-text">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                autoFocus={isLockScreen}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Enter your password"
                className="h-10 w-full rounded-lg border border-dg-border bg-dg-elevated pl-3 pr-10 text-sm text-dg-text placeholder-dg-muted outline-none focus:border-dg-emerald"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-dg-muted hover:text-dg-text cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-dg-emerald py-2.5 text-sm font-semibold text-dg-bg transition-colors hover:bg-dg-emerald-soft disabled:opacity-50 cursor-pointer"
          >
            {submitting
              ? 'Verifying...'
              : isLockScreen
                ? 'Unlock Session'
                : 'Login'}
          </button>
        </form>

        {isLockScreen ? (
          <button
            type="button"
            onClick={() => {
              logout();
              setPassword('');
              setError('');
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dg-border bg-dg-elevated py-2 text-xs font-medium text-dg-muted hover:text-dg-text cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Log out &amp; switch account
          </button>
        ) : (
          <p className="text-center text-xs text-dg-muted">
            New to DayGrid on this device?{' '}
            <Link to="/register" className="font-medium text-dg-emerald hover:underline">
              Create local account
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
