import React, { useState } from 'react';
import { sendEmailVerification, signOut, type User } from 'firebase/auth';
import { CheckCircle2, LogOut, MailCheck, RefreshCw } from 'lucide-react';
import { auth } from '../lib/firebase';
import { BrandMark } from './BrandMark';

interface VerifyEmailGateProps {
  user: User;
  onVerified: () => void;
}

export const VerifyEmailGate: React.FC<VerifyEmailGateProps> = ({ user, onVerified }) => {
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const handleResend = async () => {
    setError('');
    setNotice('');
    setSending(true);
    try {
      await sendEmailVerification(user);
      setNotice('Verification link sent. Please check your inbox and spam folder.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send verification email.');
    } finally {
      setSending(false);
    }
  };

  const handleRefresh = async () => {
    setError('');
    setNotice('');
    setChecking(true);
    try {
      await user.reload();
      if (auth.currentUser?.emailVerified) {
        await auth.currentUser.getIdToken(true);
        onVerified();
      } else {
        setNotice('Email is not verified yet. Open the link in your email, then click Check Again.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to refresh status.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-4 sm:px-8 h-16 flex items-center justify-between">
        <BrandMark />
        <button
          type="button"
          onClick={() => void signOut(auth)}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-7">
          <div className="w-11 h-11 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4">
            <MailCheck className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 mb-2">Verify your business email</h1>
          <p className="text-sm text-slate-600 leading-relaxed mb-5">
            To protect your customer data, LeadRecover AI requires a verified email before opening
            your Firestore workspace. We sent a verification link to{' '}
            <span className="font-semibold text-slate-900">{user.email}</span>.
          </p>

          {notice && (
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              disabled={checking}
              onClick={handleRefresh}
              className="w-full py-2.5 px-4 bg-[#0B192C] hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
              {checking ? 'Checking...' : "I've Verified — Continue"}
            </button>

            <button
              type="button"
              disabled={sending}
              onClick={handleResend}
              className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-sm font-medium rounded-lg cursor-pointer"
            >
              {sending ? 'Sending...' : 'Resend Verification Email'}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
