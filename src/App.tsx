import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AuthModal } from './components/AuthModal';
import { BusinessOnboarding } from './components/BusinessOnboarding';
import { DashboardWorkspace } from './components/DashboardWorkspace';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';
import { VerifyEmailGate } from './components/VerifyEmailGate';
import { auth } from './lib/firebase';
import { getBusinessProfile } from './services/crmService';
import type { BusinessProfile } from './types/crm';

type ViewMode = 'landing' | 'auth' | 'workspace';

function AppContent() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [emailVerifiedTick, setEmailVerifiedTick] = useState(0);

  const [business, setBusiness] = useState<BusinessProfile | null>(null);
  const [loadingBusiness, setLoadingBusiness] = useState(false);
  const [businessError, setBusinessError] = useState('');

  const [viewMode, setViewMode] = useState<ViewMode>('landing');
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>('register');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setBusiness(null);
        setBusinessError('');
        setViewMode((prev) => (prev === 'workspace' ? 'landing' : prev));
      } else {
        setViewMode((prev) => (prev === 'auth' ? 'workspace' : prev));
      }
    });
    return unsubscribe;
  }, []);

  const loadBusiness = useCallback(async (currentUser: User) => {
    if (!currentUser.emailVerified) {
      setBusiness(null);
      return;
    }
    setLoadingBusiness(true);
    setBusinessError('');
    try {
      const profile = await getBusinessProfile(currentUser.uid);
      setBusiness(profile);
    } catch (err) {
      setBusinessError(
        err instanceof Error ? err.message : 'Unable to load your business workspace.'
      );
    } finally {
      setLoadingBusiness(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    void loadBusiness(user);
  }, [authReady, user, emailVerifiedTick, loadBusiness]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-600">Loading LeadRecover AI...</p>
        </div>
      </div>
    );
  }

  if (viewMode === 'auth' && !user) {
    return (
      <AuthModal
        initialMode={authInitialMode}
        onBackToLanding={() => setViewMode('landing')}
      />
    );
  }

  if (viewMode === 'workspace' && user) {
    if (!user.emailVerified) {
      return (
        <VerifyEmailGate
          user={user}
          onVerified={() => setEmailVerifiedTick((t) => t + 1)}
        />
      );
    }

    if (loadingBusiness) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="text-center space-y-3">
            <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm font-medium text-slate-600">Opening your business workspace...</p>
          </div>
        </div>
      );
    }

    if (businessError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 text-center space-y-4">
            <p className="text-base font-bold text-slate-900">Unable to load workspace</p>
            <p className="text-xs text-slate-600">
              There was a problem connecting to Cloud Firestore. Please retry.
            </p>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => void loadBusiness(user)}
                className="px-4 py-2 bg-emerald-600 text-white text-sm font-semibold rounded-lg cursor-pointer"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={() => setViewMode('landing')}
                className="px-4 py-2 border border-slate-300 text-slate-700 text-sm font-medium rounded-lg cursor-pointer"
              >
                Back Home
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (!business) {
      return (
        <BusinessOnboarding
          user={user}
          onRegistered={(created) => setBusiness(created)}
        />
      );
    }

    return (
      <DashboardWorkspace
        user={user}
        business={business}
        onBusinessUpdated={setBusiness}
        onViewLanding={() => setViewMode('landing')}
      />
    );
  }

  return (
    <LandingPage
      isAuthenticated={Boolean(user)}
      onOpenAuth={(mode = 'register') => {
        setAuthInitialMode(mode);
        setViewMode('auth');
      }}
      onOpenWorkspace={() => setViewMode('workspace')}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
