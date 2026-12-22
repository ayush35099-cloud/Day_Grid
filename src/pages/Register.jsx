import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Camera, Eye, EyeOff, ShieldCheck, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  getInitials,
  readFileAsDataUrl,
  validateAvatarFile,
  validateEmail,
  validatePasswordPolicy,
} from '../utils/authCrypto';

export default function Register() {
  const { hasProfiles, isAuthenticated, isLocked, registerAccount, storageError } =
    useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [profession, setProfession] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [avatarDataUrl, setAvatarDataUrl] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated && !isLocked) {
    return <Navigate to="/" replace />;
  }

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fileError = validateAvatarFile(file);
    if (fileError) {
      setErrors((prev) => ({ ...prev, avatar: fileError }));
      e.target.value = '';
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      setAvatarDataUrl(dataUrl);
      setErrors((prev) => ({ ...prev, avatar: undefined }));
    } catch {
      setErrors((prev) => ({
        ...prev,
        avatar: 'Could not read the selected image.',
      }));
    } finally {
      e.target.value = '';
    }
  };

  const validateForm = () => {
    const nextErrors = {};
    if (!fullName.trim() || fullName.trim().length < 2) {
      nextErrors.fullName = 'Full name is required (at least 2 characters).';
    }
    if (!profession.trim()) {
      nextErrors.profession = 'Profession is required.';
    }
    const emailErr = validateEmail(email);
    if (emailErr) nextErrors.email = emailErr;

    const passErr = validatePasswordPolicy(password);
    if (passErr) nextErrors.password = passErr;

    if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    setErrors((prev) => ({ ...prev, form: undefined }));

    try {
      await registerAccount({
        fullName,
        profession,
        email,
        password,
        avatarDataUrl,
      });
      navigate('/', { replace: true });
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        form: err?.message || 'Failed to create local account.',
      }));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-dg-bg px-4 py-10 text-dg-text">
      <div className="w-full max-w-md space-y-6 rounded-2xl border border-dg-border bg-dg-card p-6 sm:p-8 shadow-2xl">
        {/* Branding */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className="grid h-9 w-9 shrink-0 grid-cols-2 gap-1 rounded-lg border border-dg-border bg-dg-elevated p-1.5"
              aria-hidden="true"
            >
              <span className="rounded-[2px] bg-dg-emerald" />
              <span className="rounded-[2px] bg-dg-emerald-soft" />
              <span className="rounded-[2px] bg-[#147A3B]" />
              <span className="rounded-[2px] bg-dg-emerald" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-dg-text">
                Create DayGrid Profile
              </h1>
              <p className="text-xs text-dg-muted">
                Stored locally on this device via IndexedDB
              </p>
            </div>
          </div>
        </div>

        {(storageError || errors.form) && (
          <div
            role="alert"
            className="rounded-lg border border-dg-text/40 bg-dg-elevated px-3.5 py-2.5 text-xs text-dg-text"
          >
            {storageError || errors.form}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {/* Avatar Upload & Preview */}
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-dg-border bg-dg-elevated text-sm font-semibold text-dg-text">
              {avatarDataUrl ? (
                <img
                  src={avatarDataUrl}
                  alt="Profile preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                getInitials(fullName)
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-dg-border bg-dg-elevated px-3 py-1.5 text-xs font-medium text-dg-text hover:bg-dg-hover cursor-pointer">
                  <Camera className="h-3.5 w-3.5 text-dg-emerald" />
                  <span>{avatarDataUrl ? 'Change Photo' : 'Upload Photo'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                </label>

                {avatarDataUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarDataUrl('')}
                    aria-label="Remove profile photo"
                    className="inline-flex items-center gap-1 rounded-lg border border-dg-border bg-dg-elevated px-2.5 py-1.5 text-xs text-dg-muted hover:text-dg-text cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                )}
              </div>
              <p className="text-[11px] text-dg-muted">
                PNG, JPEG, WebP, or GIF up to 2 MB (optional)
              </p>
              {errors.avatar && (
                <p className="text-xs text-dg-text" role="alert">
                  {errors.avatar}
                </p>
              )}
            </div>
          </div>

          {/* Full Name & Profession */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-name" className="block text-xs font-medium text-dg-text">
                Full Name <span className="text-dg-emerald">*</span>
              </label>
              <input
                id="reg-name"
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (errors.fullName) setErrors((p) => ({ ...p, fullName: undefined }));
                }}
                placeholder="Alex Rivera"
                className="mt-1.5 h-10 w-full rounded-lg border border-dg-border bg-dg-elevated px-3 text-sm text-dg-text placeholder-dg-muted outline-none focus:border-dg-emerald"
              />
              {errors.fullName && (
                <p className="mt-1 text-xs text-dg-text" role="alert">
                  {errors.fullName}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="reg-profession" className="block text-xs font-medium text-dg-text">
                Profession <span className="text-dg-emerald">*</span>
              </label>
              <input
                id="reg-profession"
                type="text"
                value={profession}
                onChange={(e) => {
                  setProfession(e.target.value);
                  if (errors.profession) setErrors((p) => ({ ...p, profession: undefined }));
                }}
                placeholder="Software Engineer"
                className="mt-1.5 h-10 w-full rounded-lg border border-dg-border bg-dg-elevated px-3 text-sm text-dg-text placeholder-dg-muted outline-none focus:border-dg-emerald"
              />
              {errors.profession && (
                <p className="mt-1 text-xs text-dg-text" role="alert">
                  {errors.profession}
                </p>
              )}
            </div>
          </div>

          {/* Gmail / Email */}
          <div>
            <label htmlFor="reg-email" className="block text-xs font-medium text-dg-text">
              Gmail Address <span className="text-dg-emerald">*</span>
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
              }}
              placeholder="name@gmail.com"
              className="mt-1.5 h-10 w-full rounded-lg border border-dg-border bg-dg-elevated px-3 text-sm text-dg-text placeholder-dg-muted outline-none focus:border-dg-emerald"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-dg-text" role="alert">
                {errors.email}
              </p>
            )}
          </div>

          {/* Password */}
          <div>
            <label htmlFor="reg-password" className="block text-xs font-medium text-dg-text">
              Password <span className="text-dg-emerald">*</span>
            </label>
            <div className="relative mt-1.5">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors((p) => ({ ...p, password: undefined }));
                }}
                placeholder="Min 8 chars, upper, lower & number"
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
            {errors.password && (
              <p className="mt-1 text-xs text-dg-text" role="alert">
                {errors.password}
              </p>
            )}
          </div>

          {/* Confirm Password */}
          <div>
            <label htmlFor="reg-confirm" className="block text-xs font-medium text-dg-text">
              Confirm Password <span className="text-dg-emerald">*</span>
            </label>
            <input
              id="reg-confirm"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (errors.confirmPassword)
                  setErrors((p) => ({ ...p, confirmPassword: undefined }));
              }}
              placeholder="Re-enter your password"
              className="mt-1.5 h-10 w-full rounded-lg border border-dg-border bg-dg-elevated px-3 text-sm text-dg-text placeholder-dg-muted outline-none focus:border-dg-emerald"
            />
            {errors.confirmPassword && (
              <p className="mt-1 text-xs text-dg-text" role="alert">
                {errors.confirmPassword}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full rounded-lg bg-dg-emerald py-2.5 text-sm font-semibold text-dg-bg transition-colors hover:bg-dg-emerald-soft disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        {/* Local security note */}
        <div className="flex items-start gap-2 rounded-lg border border-dg-border bg-dg-elevated/60 p-3 text-[11px] text-dg-muted">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-dg-emerald" />
          <p>
            Local device account only: your password is derived with PBKDF2 + random salt in IndexedDB. Email ownership is not verified, and passwords cannot be recovered via email.
          </p>
        </div>

        {hasProfiles && (
          <p className="text-center text-xs text-dg-muted">
            Already have a profile on this device?{' '}
            <Link to="/login" className="font-medium text-dg-emerald hover:underline">
              Sign in
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
