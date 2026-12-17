import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import { signOut } from 'firebase/auth';
import { Building2, LogOut } from 'lucide-react';
import { auth } from '../lib/firebase';
import { registerBusinessProfile } from '../services/crmService';
import {
  BUSINESS_CATEGORIES,
  FIELD_LIMITS,
  type BusinessCategory,
  type BusinessProfile,
} from '../types/crm';
import { BrandMark } from './BrandMark';

interface BusinessOnboardingProps {
  user: User;
  onRegistered: (profile: BusinessProfile) => void;
}

export const BusinessOnboarding: React.FC<BusinessOnboardingProps> = ({
  user,
  onRegistered,
}) => {
  const [businessName, setBusinessName] = useState('');
  const [ownerName, setOwnerName] = useState(user.displayName ?? '');
  const [category, setCategory] = useState<BusinessCategory>('Clinic & Healthcare');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!user.email) {
      setError('A verified email address is required to register a business.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        businessName,
        ownerName,
        category,
        city,
        phone,
      };
      await registerBusinessProfile(user.uid, user.email, payload);
      onRegistered({
        ownerId: user.uid,
        businessName: businessName.trim(),
        ownerName: ownerName.trim(),
        category,
        city: city.trim(),
        phone: phone.trim(),
        email: user.email,
        createdAt: null,
        updatedAt: null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save business profile.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-4 sm:px-8 h-16 flex items-center justify-between">
        <BrandMark />
        <button
          type="button"
          onClick={() => void signOut(auth)}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-lg bg-[#0B192C] text-emerald-400 flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Register Your Business Workspace</h1>
              <p className="text-xs text-slate-500 mt-0.5">Signed in as {user.email}</p>
            </div>
          </div>

          <p className="text-sm text-slate-600 mb-6">
            Complete your business profile to create your private CRM database and lead follow-up
            dashboard.
          </p>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="biz-name"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Business / Trade Name *
              </label>
              <input
                id="biz-name"
                type="text"
                required
                minLength={FIELD_LIMITS.businessNameMin}
                maxLength={FIELD_LIMITS.businessNameMax}
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g., Aarav Dental Care or Kiran Interiors"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="owner-name"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Owner / Manager Name *
                </label>
                <input
                  id="owner-name"
                  type="text"
                  required
                  minLength={FIELD_LIMITS.ownerNameMin}
                  maxLength={FIELD_LIMITS.ownerNameMax}
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label
                  htmlFor="biz-category"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Business Category *
                </label>
                <select
                  id="biz-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as BusinessCategory)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {BUSINESS_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="biz-city"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  City / Location *
                </label>
                <input
                  id="biz-city"
                  type="text"
                  required
                  minLength={FIELD_LIMITS.cityMin}
                  maxLength={FIELD_LIMITS.cityMax}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g., Bengaluru, Pune, Surat"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label
                  htmlFor="biz-phone"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Business Phone *
                </label>
                <input
                  id="biz-phone"
                  type="tel"
                  required
                  minLength={FIELD_LIMITS.phoneMin}
                  maxLength={FIELD_LIMITS.phoneMax}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98450 00000"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              {submitting ? 'Creating Workspace...' : 'Create Business Workspace'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
};
