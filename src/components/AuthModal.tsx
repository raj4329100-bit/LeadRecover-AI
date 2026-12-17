import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import { AlertCircle, ArrowLeft, CheckCircle2, Mail, Shield } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { BrandMark } from './BrandMark';

interface AuthModalProps {
  initialMode: 'login' | 'register';
  onBackToLanding: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ initialMode, onBackToLanding }) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [providerHelp, setProviderHelp] = useState(false);

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setProviderHelp(false);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user') {
        setErrorMsg('Sign-in window was closed before completing.');
      } else if (code === 'auth/popup-blocked') {
        setErrorMsg('Your browser blocked the sign-in popup. Please allow popups and try again.');
      } else {
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to sign in with Google right now.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setProviderHelp(false);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }
    if (mode === 'register' && password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'register') {
        const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        await sendEmailVerification(cred.user);
      } else {
        await signInWithEmailAndPassword(auth, trimmedEmail, password);
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/operation-not-allowed') {
        setProviderHelp(true);
        setErrorMsg(
          'Email/Password sign-in is not yet enabled in your Firebase Console. Use Google Sign-In below for immediate access, or enable Email/Password in Firebase Console.'
        );
      } else if (code === 'auth/email-already-in-use') {
        setErrorMsg('This email is already registered. Switch to Sign In to access your account.');
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
        setErrorMsg('Incorrect email or password.');
      } else if (code === 'auth/user-not-found') {
        setErrorMsg('No account found for this email. Register a new business account first.');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Authentication failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      <header className="bg-white border-b border-slate-200 px-4 sm:px-8 h-16 flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToLanding}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </button>
        <BrandMark />
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {mode === 'register' ? 'Create Business Account' : 'Sign In to Workspace'}
            </h1>
            <p className="text-sm text-slate-600 mt-1.5">
              Each account opens an isolated CRM workspace for your business leads.
            </p>
          </div>

          {/* Primary Instant Sign-In: Google */}
          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleSignIn}
            className="w-full py-3 px-4 bg-[#0B192C] hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg flex items-center justify-center gap-3 transition-colors cursor-pointer"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#FFFFFF"
                d="M21.35 11.1h-9.17v2.98h5.27c-.23 1.22-.92 2.25-1.97 2.94v2.45h3.19c1.86-1.72 2.93-4.25 2.93-7.24 0-.38-.03-.75-.08-1.13z"
              />
              <path
                fill="#34D399"
                d="M12.18 21.5c2.65 0 4.88-.88 6.5-2.38l-3.19-2.45c-.88.59-2 .94-3.31.94-2.55 0-4.71-1.72-5.48-4.04H3.41v2.52c1.61 3.2 4.92 5.41 8.77 5.41z"
              />
              <path
                fill="#94A3B8"
                d="M6.7 13.57a5.9 5.9 0 0 1 0-3.74V7.31H3.41a9.82 9.82 0 0 0 0 8.78l3.29-2.52z"
              />
              <path
                fill="#E2E8F0"
                d="M12.18 5.89c1.44 0 2.74.5 3.76 1.47l2.82-2.82C17.05 2.95 14.83 2 12.18 2 8.33 2 5.02 4.21 3.41 7.31l3.29 2.52c.77-2.32 2.93-3.94 5.48-3.94z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-xs font-medium text-slate-500">or use business email</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          {/* Mode Toggle */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg('');
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Register Business
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg('');
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 space-y-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
              {providerHelp && (
                <p className="text-[11px] text-red-700 pl-6">
                  Firebase Console → Authentication → Sign-in method → Enable Email/Password.
                </p>
              )}
            </div>
          )}

          <form onSubmit={handleEmailAuth} className="space-y-4">
            <div>
              <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Business Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="founder@yourbusiness.in"
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              {loading
                ? 'Please wait...'
                : mode === 'register'
                  ? 'Register with Email'
                  : 'Sign In with Email'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
            <Shield className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Protected by Firebase Authentication &amp; user-specific Firestore rules.</span>
          </div>
        </div>
      </main>

      <footer className="py-4 text-center text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          Separate workspace isolation per business account
        </span>
      </footer>
    </div>
  );
};
