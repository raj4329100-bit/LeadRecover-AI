import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  Lock,
  Menu,
  PhoneCall,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { BrandMark } from './BrandMark';

interface LandingPageProps {
  isAuthenticated: boolean;
  onOpenAuth: (initialMode?: 'login' | 'register') => void;
  onOpenWorkspace: () => void;
}

const IMAGE_HERO = '/src/assets/images/hero_indian_smb_owner_1797488416385.jpg';
const IMAGE_CLINIC = '/src/assets/images/workflow_clinic_desk_1797488416391.jpg';
const IMAGE_CONSULT = '/src/assets/images/workflow_showroom_consult_1797488417686.jpg';

const INDUSTRIES = [
  {
    name: 'Clinics & Diagnostic Centres',
    detail:
      'Log consultation enquiries from phone and WhatsApp, schedule reminder callbacks, and reduce missed patient bookings.',
  },
  {
    name: 'Real Estate & Property Advisors',
    detail:
      'Track site-visit requests, property budget estimates in INR, and follow-up timelines across weeks of buyer evaluation.',
  },
  {
    name: 'Coaching & Training Institutes',
    detail:
      'Manage student batch enquiries, demo class reminders, and admission fee conversions from Interested to Enrolled.',
  },
  {
    name: 'Interior Designers & Home Services',
    detail:
      'Keep measurement visit dates, quotation values, and client callback notes organized in one central register.',
  },
  {
    name: 'Boutiques & D2C Showrooms',
    detail:
      'Capture custom order enquiries, bridal or festive bookings, and payment follow-ups without losing chat threads.',
  },
  {
    name: 'B2B Distributors & Agencies',
    detail:
      'Standardize proposal follow-ups across IndiaMART, referral, and website enquiries with instant CSV exports.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  isAuthenticated,
  onOpenAuth,
  onOpenWorkspace,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  const markImgError = (key: string) => {
    setImgErrors((prev) => ({ ...prev, [key]: true }));
  };

  const handlePrimaryCta = () => {
    if (isAuthenticated) {
      onOpenWorkspace();
    } else {
      onOpenAuth('register');
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand mark */}
          <a href="#top" className="focus-visible:outline-2 focus-visible:outline-emerald-600 rounded-md">
            <BrandMark />
          </a>

          {/* Zone 2: 4 clean single-line navigation links */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#features"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#workflow"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Workflow
            </a>
            <a
              href="#industries"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Industries
            </a>
            <a
              href="#security"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Security
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="hidden md:flex items-center shrink-0">
            <button
              type="button"
              onClick={handlePrimaryCta}
              className="px-4 py-2 bg-[#0B192C] hover:bg-slate-800 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAuthenticated ? 'Open Workspace' : 'Launch Workspace'}
            </button>
          </div>

          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
            <nav className="flex flex-col space-y-2 text-sm font-medium text-slate-700">
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 hover:text-slate-900"
              >
                Features
              </a>
              <a
                href="#workflow"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 hover:text-slate-900"
              >
                Workflow
              </a>
              <a
                href="#industries"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 hover:text-slate-900"
              >
                Industries
              </a>
              <a
                href="#security"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 hover:text-slate-900"
              >
                Security
              </a>
            </nav>
            <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handlePrimaryCta();
                }}
                className="w-full py-3 px-4 bg-[#0B192C] text-white text-sm font-medium rounded-lg"
              >
                {isAuthenticated ? 'Open Workspace' : 'Launch Workspace'}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <main id="top">
        <section className="bg-slate-50 border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              {/* Left Copy Column */}
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-xs sm:text-sm font-medium text-emerald-700 mb-4">
                  Lead Management CRM · Built for Small Indian Businesses
                </p>
                <h1
                  className="text-slate-900 font-bold tracking-tight leading-[1.12] mb-5 max-w-xl"
                  style={{
                    fontSize: 'clamp(2.25rem, 4vw, 3.35rem)',
                    textWrap: 'balance',
                  }}
                >
                  Never lose a paying enquiry to a missed follow-up.
                </h1>
                <p className="text-base sm:text-lg text-slate-600 leading-relaxed mb-8 max-w-xl">
                  LeadRecover AI replaces scattered notebooks and forgotten WhatsApp chats with a
                  clean sales pipeline. Track every customer enquiry, schedule callback dates, and
                  convert warm prospects on time.
                </p>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={handlePrimaryCta}
                    className="inline-flex items-center gap-2 px-6 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>
                      {isAuthenticated ? 'Go to CRM Dashboard' : 'Register Your Business'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  {!isAuthenticated && (
                    <button
                      type="button"
                      onClick={() => onOpenAuth('login')}
                      className="inline-flex items-center px-5 py-3.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Sign In
                    </button>
                  )}
                </div>

                <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-slate-600">
                  <span>Isolated business accounts</span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span>INR deal tracking</span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span>Zero paid APIs required</span>
                </div>
              </div>

              {/* Right Image Column */}
              <div className="lg:col-span-6 flex">
                <div className="w-full rounded-xl overflow-hidden border border-slate-200 bg-[#0B192C] relative min-h-[280px] sm:min-h-[360px]">
                  {!imgErrors.hero ? (
                    <img
                      src={IMAGE_HERO}
                      alt="Indian small business founder managing customer enquiries and follow-ups on a laptop"
                      referrerPolicy="no-referrer"
                      onError={() => markImgError('hero')}
                      className="w-full h-full lg:h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full p-8 flex flex-col justify-between bg-gradient-to-br from-[#0B192C] to-slate-800 text-white">
                      <Building2 className="w-10 h-10 text-emerald-400" />
                      <div>
                        <p className="text-lg font-semibold">LeadRecover AI Workspace</p>
                        <p className="text-sm text-slate-300 mt-1">
                          Structured follow-up tracking for growing Indian teams.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Full-width 4-column summary strip below hero split */}
            <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <p className="text-xs font-medium text-slate-500">Pipeline Visibility</p>
                <p className="text-lg font-bold text-slate-900 mt-1 tabular-nums">
                  5 Lead Stages
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  New, Contacted, Interested, Converted, and Lost
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <p className="text-xs font-medium text-slate-500">Follow-Up Discipline</p>
                <p className="text-lg font-bold text-slate-900 mt-1 tabular-nums">
                  Daily Queue
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  Separate overdue, due today, and upcoming calls
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <p className="text-xs font-medium text-slate-500">Regional Formatting</p>
                <p className="text-lg font-bold text-slate-900 mt-1 tabular-nums">
                  ₹ INR Native
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  Lakh/crore friendly Indian currency &amp; WhatsApp links
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <p className="text-xs font-medium text-slate-500">Tenant Isolation</p>
                <p className="text-lg font-bold text-slate-900 mt-1 tabular-nums">
                  Per-Business Auth
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  Verified Firebase accounts with owner-only data rules
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities Bento Grid (#features) */}
        <section id="features" className="py-16 lg:py-24 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-sm font-semibold text-emerald-700 mb-2">Core Platform</p>
              <h2
                className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                Everything required to capture, follow up, and close enquiries.
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Wide Card 1 */}
              <div className="lg:col-span-2 bg-slate-50 border border-slate-200 rounded-xl p-7 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-lg bg-[#0B192C] text-emerald-400 flex items-center justify-center mb-5">
                    <CalendarClock className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-semibold text-slate-900 mb-2">
                    01. Prioritized Follow-Up &amp; Reminder Queue
                  </h3>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                    Every morning, see exactly which enquiries are overdue, due today, or scheduled
                    later this week. Launch a WhatsApp message with a pre-filled greeting or place a
                    phone call in one tap, then log the next follow-up date right away.
                  </p>
                </div>
                <div className="mt-6 pt-5 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="font-semibold text-red-700">Overdue Alerts</p>
                    <p className="text-xs text-slate-600 mt-0.5">Surfaced at the top of your day</p>
                  </div>
                  <div>
                    <p className="font-semibold text-amber-700">Due Today</p>
                    <p className="text-xs text-slate-600 mt-0.5">1-click reschedule or mark done</p>
                  </div>
                  <div>
                    <p className="font-semibold text-emerald-700">WhatsApp &amp; Call Ready</p>
                    <p className="text-xs text-slate-600 mt-0.5">Direct wa.me and tel links</p>
                  </div>
                </div>
              </div>

              {/* Card 2 (Dark Navy Contrast) */}
              <div className="bg-[#0B192C] text-white rounded-xl p-7 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-lg bg-slate-800 text-emerald-400 flex items-center justify-center mb-5">
                    <Search className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">
                    02. Instant Search &amp; Stage Filters
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Find any customer by name, phone number, email, or enquiry requirement in
                    milliseconds. Filter by stage, follow-up window, or export your filtered list to
                    CSV for accounting and team handoffs.
                  </p>
                </div>
                <div className="mt-6 pt-5 border-t border-slate-800 text-xs text-emerald-300">
                  Supports New · Contacted · Interested · Converted · Lost
                </div>
              </div>

              {/* Card 3 */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-7">
                <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center mb-5">
                  <PhoneCall className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">
                  03. Full Enquiry Context
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Record customer contact details, enquiry source (WhatsApp, Walk-in, Phone,
                  Instagram, Referral), estimated ₹ value, and detailed requirement notes so every
                  conversation starts with full context.
                </p>
              </div>

              {/* Card 4 (Wide) */}
              <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-2">
                <div className="p-7 flex flex-col justify-center">
                  <div className="w-10 h-10 rounded-lg bg-[#0B192C] text-emerald-400 flex items-center justify-center mb-5">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900 mb-2">
                    04. Live Sales &amp; Conversion Metrics
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Monitor active leads, converted ₹ revenue, open pipeline value, and conversion
                    percentage automatically as you update lead statuses—no manual spreadsheets
                    required.
                  </p>
                </div>
                <div className="min-h-[220px] bg-slate-100">
                  {!imgErrors.clinic ? (
                    <img
                      src={IMAGE_CLINIC}
                      alt="Modern Indian clinic reception managing scheduled appointments"
                      referrerPolicy="no-referrer"
                      onError={() => markImgError('clinic')}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full p-6 flex items-center justify-center bg-slate-100 text-slate-500 text-sm">
                      Front-desk enquiry tracking
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works (#workflow) */}
        <section id="workflow" className="py-16 lg:py-24 bg-slate-50 border-y border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
              <div className="lg:col-span-5 rounded-xl overflow-hidden border border-slate-200 bg-white min-h-[280px]">
                {!imgErrors.consult ? (
                  <img
                    src={IMAGE_CONSULT}
                    alt="Indian business consultation reviewing client requirements"
                    referrerPolicy="no-referrer"
                    onError={() => markImgError('consult')}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full p-8 flex items-center justify-center bg-slate-900 text-white">
                    Structured client follow-up workflow
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 flex flex-col justify-center">
                <p className="text-sm font-semibold text-emerald-700 mb-2">Daily Workflow</p>
                <h2
                  className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-8"
                  style={{ textWrap: 'balance' }}
                >
                  From first enquiry to closed sale in three consistent steps.
                </h2>

                <div className="space-y-6">
                  <div className="flex gap-4 items-start">
                    <span className="font-mono text-sm font-semibold text-emerald-700 pt-0.5 shrink-0">
                      01
                    </span>
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">
                        Register your business workspace
                      </h3>
                      <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                        Sign in securely and add your business name, industry category, and city.
                        Each registered account gets a completely isolated Cloud Firestore space.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-4 items-start pt-5 border-t border-slate-200">
                    <span className="font-mono text-sm font-semibold text-emerald-700 pt-0.5 shrink-0">
                      02
                    </span>
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">
                        Log incoming leads with a follow-up date
                      </h3>
                      <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                        Capture the customer&apos;s phone number, enquiry details, expected deal
                        value, and a specific callback reminder note in under 20 seconds.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-4 items-start pt-5 border-t border-slate-200">
                    <span className="font-mono text-sm font-semibold text-emerald-700 pt-0.5 shrink-0">
                      03
                    </span>
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">
                        Work your daily queue and close more orders
                      </h3>
                      <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                        Review Overdue and Due Today leads each morning, connect via WhatsApp or
                        phone, and move deals forward until Converted.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Industries (#industries) */}
        <section id="industries" className="py-16 lg:py-24 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-sm font-semibold text-emerald-700 mb-2">Designed for Local SMBs</p>
              <h2
                className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                Tailored to how Indian service and retail teams sell.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {INDUSTRIES.map((item) => (
                <div
                  key={item.name}
                  className="border border-slate-200 rounded-xl p-6 bg-white hover:border-emerald-400 transition-colors"
                >
                  <h3 className="text-base font-semibold text-slate-900 mb-2">{item.name}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Security & Architecture (#security) */}
        <section id="security" className="py-16 lg:py-20 bg-[#0B192C] text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-7">
                <p className="text-sm font-semibold text-emerald-400 mb-2">
                  Privacy &amp; Data Security
                </p>
                <h2
                  className="text-2xl sm:text-3xl font-bold tracking-tight mb-4"
                  style={{ textWrap: 'balance' }}
                >
                  Strict per-business isolation backed by Firebase Security Rules.
                </h2>
                <p className="text-slate-300 text-sm sm:text-base leading-relaxed mb-6 max-w-2xl">
                  Your customer phone numbers, emails, and deal values are never shared across
                  accounts. Every read, query, and write is verified at the database layer so only
                  your authenticated business account can access your leads.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-slate-200">
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>Verified Firebase Authentication per business owner</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Lock className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>Owner-bound Cloud Firestore security rules</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>Full CSV data portability whenever you need it</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>Free-tier friendly MVP with zero external paid APIs</span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 bg-slate-900/90 border border-slate-700 rounded-xl p-7">
                <h3 className="text-lg font-semibold mb-2">
                  Ready to organize your customer enquiries?
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed mb-6">
                  Create your separate business workspace in under a minute and start tracking
                  every follow-up today.
                </p>
                <button
                  type="button"
                  onClick={handlePrimaryCta}
                  className="w-full py-3.5 px-5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer"
                >
                  {isAuthenticated ? 'Open CRM Dashboard' : 'Create Free Business Account'}
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <BrandMark />
            <p className="text-xs text-slate-500 mt-2">
              CRM and lead follow-up workspace for small Indian businesses.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-600">
            <a href="#features" className="hover:text-slate-900">
              Features
            </a>
            <a href="#workflow" className="hover:text-slate-900">
              Workflow
            </a>
            <a href="#industries" className="hover:text-slate-900">
              Industries
            </a>
            <a href="#security" className="hover:text-slate-900">
              Security
            </a>
            <span className="text-slate-400">© {new Date().getFullYear()} LeadRecover AI</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
