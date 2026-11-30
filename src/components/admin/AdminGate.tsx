import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';
import { adminFetch } from '../../lib/adminApi.ts';
import { AdminDashboard } from './AdminDashboard.tsx';

interface AuthStatusResponse {
  authenticated: boolean;
  email?: string;
  displayName?: string;
  hasOwner: boolean;
  isOwner: boolean;
  needsSetup: boolean;
  envEmailLocked: boolean;
}

export function AdminGate() {
  const { lang, navigate } = useStore();
  const isAr = lang === 'ar';

  // Optional Bearer token in React memory alongside HttpOnly session cookie
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [status, setStatus] = useState<AuthStatusResponse | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const getToken = useCallback(async () => sessionToken, [sessionToken]);

  const checkStatus = useCallback(
    async (tokenOverride?: string | null) => {
      setLoadingStatus(true);
      setAuthError(null);
      try {
        const tokenToUse =
          tokenOverride !== undefined ? tokenOverride : sessionToken;
        const res = await adminFetch('/api/admin/auth-status', {}, tokenToUse);
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(data?.error || 'Unable to verify access status.');
        }
        setStatus(data as AuthStatusResponse);
      } catch (err) {
        setAuthError(
          err instanceof Error ? err.message : 'Authentication check failed.'
        );
      } finally {
        setLoadingStatus(false);
      }
    },
    [sessionToken]
  );

  useEffect(() => {
    checkStatus();
  }, [checkStatus]);

  useEffect(() => {
    let meta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const created = !meta;
    const prevContent = meta?.getAttribute('content') ?? null;
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'robots';
      document.head.appendChild(meta);
    }
    meta.content = 'noindex, nofollow';
    return () => {
      if (!meta) return;
      if (created) {
        meta.remove();
      } else if (prevContent !== null) {
        meta.content = prevContent;
      } else {
        meta.removeAttribute('content');
      }
    };
  }, []);

  const handleClaimOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (password.length < 8) {
      setAuthError(
        isAr
          ? 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.'
          : 'Le mot de passe doit contenir au moins 8 caractères.'
      );
      return;
    }
    if (password !== confirmPassword) {
      setAuthError(
        isAr
          ? 'كلمتا المرور غير متطابقتين.'
          : 'Les mots de passe ne correspondent pas.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminFetch('/api/admin/claim-owner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not initialize owner account.');
      }
      setSessionToken(data.token ?? null);
      setPassword('');
      setConfirmPassword('');
      await checkStatus(data.token ?? null);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Setup failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    try {
      const res = await adminFetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Invalid credentials.');
      }
      setSessionToken(data.token ?? null);
      setPassword('');
      await checkStatus(data.token ?? null);
    } catch (err) {
      setPassword('');
      setAuthError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await adminFetch('/api/admin/logout', { method: 'POST' }, sessionToken);
    } catch {
      // Ignore network errors on sign out
    }
    setSessionToken(null);
    setPassword('');
    await checkStatus(null);
  };

  if (loadingStatus) {
    return (
      <div className="min-h-screen bg-[#F5F5F3] flex items-center justify-center p-6">
        <div className="bg-white border border-[#EAEAEA] p-8 w-full max-w-md text-center space-y-3">
          <div className="font-display text-2xl font-extrabold tracking-[0.16em]">
            DOUBLE ONE
          </div>
          <p className="text-xs text-neutral-500">
            {isAr ? 'جاري التحقق من الجلسة...' : 'Vérification de session...'}
          </p>
        </div>
      </div>
    );
  }

  if (status?.isOwner && status?.authenticated) {
    return (
      <AdminDashboard
        getToken={getToken}
        ownerEmail={status.email || email}
        onSignOut={handleSignOut}
      />
    );
  }

  const isSetupMode = Boolean(status?.needsSetup);

  return (
    <div className="min-h-screen bg-[#F5F5F3] flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md bg-white border border-[#EAEAEA] p-8 space-y-6">
        <div className="flex items-center justify-between border-b border-[#EAEAEA] pb-5">
          <div>
            <div className="font-display text-2xl font-extrabold tracking-[0.14em] text-[#111111]">
              DOUBLE ONE
            </div>
            <p className="text-xs text-neutral-500 mt-1">
              {isAr
                ? 'لوحة الإدارة الخاصة بالمالك الوحيد'
                : 'Console Privée Propriétaire Unique'}
            </p>
          </div>
          <Lock className="w-5 h-5 text-[#111111]" />
        </div>

        {authError && (
          <div className="p-3.5 bg-red-50 border border-red-200 text-xs text-red-800">
            {authError}
          </div>
        )}

        {isSetupMode ? (
          <form onSubmit={handleClaimOwner} className="space-y-4">
            <div className="p-4 bg-[#F5F5F3] border border-[#EAEAEA] space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#111111]">
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {isAr
                    ? 'إعداد حساب المالك الوحيد (مرة واحدة)'
                    : 'Configuration Initiale du Propriétaire Unique'}
                </span>
              </div>
              <p className="text-xs text-neutral-600 leading-relaxed">
                {isAr
                  ? 'أدخل البريد الإلكتروني للمالك وكلمة المرور. بعد الحفظ، يُسمح لهذا البريد الإلكتروني فقط بالدخول ويُغلق التسجيل نهائياً.'
                  : 'Saisissez l’e-mail du propriétaire et votre mot de passe. Une fois enregistré, seul cet e-mail unique pourra accéder à l’administration.'}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111111] mb-1.5">
                {isAr ? 'البريد الإلكتروني للمالك' : 'E-mail du Propriétaire'} *
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@doubleone.dz"
                className="w-full border border-[#EAEAEA] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111111] mb-1.5">
                {isAr ? 'كلمة المرور (8 أحرف على الأقل)' : 'Mot de passe (8 caractères min.)'} *
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full border border-[#EAEAEA] px-3.5 py-2.5 pe-10 text-sm focus:outline-none focus:border-[#111111]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-[#111111]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111111] mb-1.5">
                {isAr ? 'تأكيد كلمة المرور' : 'Confirmer le mot de passe'} *
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                dir="ltr"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full border border-[#EAEAEA] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-5 bg-[#111111] text-white text-sm font-semibold hover:bg-[#242424] disabled:opacity-50 transition-colors"
            >
              {submitting
                ? '...'
                : isAr
                  ? 'حفظ وتفعيل حساب المالك'
                  : 'Créer l’Accès Propriétaire Unique'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <p className="text-xs text-neutral-600 leading-relaxed">
              {isAr
                ? 'الوصول مقتصر على البريد الإلكتروني الوحيد المعتمد للمالك. التسجيل العام معطّل.'
                : 'Accès strictement limité à l’adresse e-mail unique du propriétaire. L’inscription publique est désactivée.'}
            </p>

            <div>
              <label className="block text-xs font-semibold text-[#111111] mb-1.5">
                {isAr ? 'البريد الإلكتروني للمالك' : 'E-mail du Propriétaire'} *
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@doubleone.dz"
                className="w-full border border-[#EAEAEA] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111111] mb-1.5">
                {isAr ? 'كلمة المرور' : 'Mot de passe'} *
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full border border-[#EAEAEA] px-3.5 py-2.5 pe-10 text-sm focus:outline-none focus:border-[#111111]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-[#111111]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-5 bg-[#111111] text-white text-sm font-semibold hover:bg-[#242424] disabled:opacity-50 transition-colors"
            >
              {submitting
                ? '...'
                : isAr
                  ? 'تسجيل الدخول للإدارة'
                  : 'Connexion Propriétaire'}
            </button>
          </form>
        )}

        <div className="pt-4 border-t border-[#EAEAEA]">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-[#111111]"
          >
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
            <span>
              {isAr ? 'العودة إلى المتجر' : 'Retour à la boutique'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
