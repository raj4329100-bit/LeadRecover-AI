import React, { useEffect, useMemo, useState } from 'react';
import { signOut, type User } from 'firebase/auth';
import {
  AlertCircle,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Download,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  Search,
  Settings,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import {
  createLead,
  deleteLead,
  seedSampleLeads,
  subscribeToBusinessLeads,
  updateBusinessProfile,
  updateLeadDetails,
  updateLeadFollowUp,
  updateLeadStatus,
} from '../services/crmService';
import {
  BUSINESS_CATEGORIES,
  FIELD_LIMITS,
  LEAD_STATUSES,
  type BusinessCategory,
  type BusinessProfile,
  type DashboardTab,
  type LeadInput,
  type LeadRecord,
  type LeadStatus,
} from '../types/crm';
import {
  buildTelUrl,
  buildWhatsAppUrl,
  exportLeadsToCSV,
  formatINR,
  getFollowUpUrgency,
  getLocalTodayISO,
} from '../utils/format';
import { BrandMark } from './BrandMark';
import { DeleteLeadModal } from './DeleteLeadModal';
import { FollowUpQuickModal } from './FollowUpQuickModal';
import { LeadFormModal } from './LeadFormModal';
import { StatusBadge } from './StatusBadge';

interface DashboardWorkspaceProps {
  user: User;
  business: BusinessProfile;
  onBusinessUpdated: (updated: BusinessProfile) => void;
  onViewLanding: () => void;
}

type FollowUpFilter = 'all' | 'overdue' | 'today' | 'upcoming' | 'unscheduled';
type SortOption = 'newest' | 'followup' | 'value';

export const DashboardWorkspace: React.FC<DashboardWorkspaceProps> = ({
  user,
  business,
  onBusinessUpdated,
  onViewLanding,
}) => {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [loadingLeads, setLoadingLeads] = useState(true);
  const [leadsError, setLeadsError] = useState('');

  // Filters & search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | LeadStatus>('All');
  const [followUpFilter, setFollowUpFilter] = useState<FollowUpFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  // Modals
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<LeadRecord | null>(null);
  const [deletingLead, setDeletingLead] = useState<LeadRecord | null>(null);
  const [schedulingLead, setSchedulingLead] = useState<LeadRecord | null>(null);

  // Settings form
  const [bizName, setBizName] = useState(business.businessName);
  const [ownerName, setOwnerName] = useState(business.ownerName);
  const [category, setCategory] = useState<BusinessCategory>(business.category);
  const [city, setCity] = useState(business.city);
  const [phone, setPhone] = useState(business.phone);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsError, setSettingsError] = useState('');
  const [seedingSamples, setSeedingSamples] = useState(false);
  const [retrySeq, setRetrySeq] = useState(0);

  // Toast message
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    setBizName(business.businessName);
    setOwnerName(business.ownerName);
    setCategory(business.category);
    setCity(business.city);
    setPhone(business.phone);
  }, [business]);

  useEffect(() => {
    setLoadingLeads(true);
    setLeadsError('');
    const unsubscribe = subscribeToBusinessLeads(
      user.uid,
      (records) => {
        setLeads(records);
        setLoadingLeads(false);
      },
      (err) => {
        setLeadsError(err.message);
        setLoadingLeads(false);
      }
    );
    return unsubscribe;
  }, [user.uid, retrySeq]);

  const todayISO = getLocalTodayISO();

  const stats = useMemo(() => {
    const counts: Record<LeadStatus, number> = {
      New: 0,
      Contacted: 0,
      Interested: 0,
      Converted: 0,
      Lost: 0,
    };

    let convertedRevenue = 0;
    let openPipelineValue = 0;
    let overdueCount = 0;
    let dueTodayCount = 0;

    for (const lead of leads) {
      counts[lead.status] += 1;
      const isActive = lead.status !== 'Converted' && lead.status !== 'Lost';
      if (lead.status === 'Converted') {
        convertedRevenue += lead.estimatedValue || 0;
      } else if (isActive) {
        openPipelineValue += lead.estimatedValue || 0;
        if (lead.followUpDate) {
          if (lead.followUpDate < todayISO) overdueCount += 1;
          else if (lead.followUpDate === todayISO) dueTodayCount += 1;
        }
      }
    }

    const total = leads.length;
    const activeCount = counts.New + counts.Contacted + counts.Interested;
    const conversionRate = total > 0 ? Math.round((counts.Converted / total) * 100) : 0;

    return {
      total,
      activeCount,
      counts,
      convertedRevenue,
      openPipelineValue,
      overdueCount,
      dueTodayCount,
      attentionCount: overdueCount + dueTodayCount,
      conversionRate,
    };
  }, [leads, todayISO]);

  const followUpBuckets = useMemo(() => {
    const overdue: LeadRecord[] = [];
    const today: LeadRecord[] = [];
    const upcoming: LeadRecord[] = [];
    const unscheduled: LeadRecord[] = [];

    for (const lead of leads) {
      if (lead.status === 'Converted' || lead.status === 'Lost') continue;
      if (!lead.followUpDate) {
        unscheduled.push(lead);
      } else if (lead.followUpDate < todayISO) {
        overdue.push(lead);
      } else if (lead.followUpDate === todayISO) {
        today.push(lead);
      } else {
        upcoming.push(lead);
      }
    }

    overdue.sort((a, b) => a.followUpDate.localeCompare(b.followUpDate));
    upcoming.sort((a, b) => a.followUpDate.localeCompare(b.followUpDate));

    return { overdue, today, upcoming, unscheduled };
  }, [leads, todayISO]);

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matched = leads.filter((lead) => {
      if (statusFilter !== 'All' && lead.status !== statusFilter) return false;

      if (followUpFilter !== 'all') {
        const isClosed = lead.status === 'Converted' || lead.status === 'Lost';
        if (followUpFilter === 'overdue') {
          if (isClosed || !lead.followUpDate || lead.followUpDate >= todayISO) return false;
        } else if (followUpFilter === 'today') {
          if (isClosed || lead.followUpDate !== todayISO) return false;
        } else if (followUpFilter === 'upcoming') {
          if (isClosed || !lead.followUpDate || lead.followUpDate <= todayISO) return false;
        } else if (followUpFilter === 'unscheduled') {
          if (isClosed || lead.followUpDate !== '') return false;
        }
      }

      if (!q) return true;
      return (
        lead.customerName.toLowerCase().includes(q) ||
        lead.phone.toLowerCase().includes(q) ||
        lead.email.toLowerCase().includes(q) ||
        lead.enquiryDetails.toLowerCase().includes(q) ||
        lead.reminderNote.toLowerCase().includes(q) ||
        lead.source.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'followup') {
      return [...matched].sort((a, b) => {
        if (!a.followUpDate && !b.followUpDate) return 0;
        if (!a.followUpDate) return 1;
        if (!b.followUpDate) return -1;
        return a.followUpDate.localeCompare(b.followUpDate);
      });
    }
    if (sortBy === 'value') {
      return [...matched].sort((a, b) => (b.estimatedValue || 0) - (a.estimatedValue || 0));
    }
    return matched;
  }, [leads, searchQuery, statusFilter, followUpFilter, sortBy, todayISO]);

  // Handlers
  const handleSaveLead = async (input: LeadInput, leadId?: string) => {
    if (leadId) {
      await updateLeadDetails(user.uid, leadId, input);
      showToast(`Updated lead for ${input.customerName}.`);
    } else {
      await createLead(user.uid, input);
      showToast(`Added ${input.customerName} to your pipeline.`);
    }
  };

  const handleStatusChange = async (lead: LeadRecord, newStatus: LeadStatus) => {
    if (lead.status === newStatus) return;
    try {
      await updateLeadStatus(user.uid, lead.id, newStatus);
      showToast(`${lead.customerName} moved to ${newStatus}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update status.', 'error');
    }
  };

  const handleSaveFollowUp = async (
    leadId: string,
    followUpDate: string,
    reminderNote: string
  ) => {
    await updateLeadFollowUp(user.uid, leadId, followUpDate, reminderNote);
    showToast('Follow-up schedule saved.');
  };

  const handleConfirmDelete = async (leadId: string) => {
    await deleteLead(user.uid, leadId);
    showToast('Lead deleted.');
  };

  const handleSeedSamples = async () => {
    setSeedingSamples(true);
    try {
      await seedSampleLeads(user.uid);
      showToast('Loaded 6 sample Indian business leads.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load sample leads.', 'error');
    } finally {
      setSeedingSamples(false);
    }
  };

  const handleSaveBusinessSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsError('');
    setSavingSettings(true);
    try {
      const payload = {
        businessName: bizName,
        ownerName,
        category,
        city,
        phone,
      };
      await updateBusinessProfile(user.uid, payload);
      onBusinessUpdated({
        ...business,
        businessName: bizName.trim(),
        ownerName: ownerName.trim(),
        category,
        city: city.trim(),
        phone: phone.trim(),
      });
      showToast('Business profile updated.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update business profile.';
      setSettingsError(msg);
      showToast(msg, 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const openAddLeadModal = () => {
    setEditingLead(null);
    setLeadModalOpen(true);
  };

  const openEditLeadModal = (lead: LeadRecord) => {
    setEditingLead(lead);
    setLeadModalOpen(true);
  };

  const navItems: {
    id: DashboardTab;
    label: string;
    Icon: React.FC<{ className?: string }>;
    count?: number;
  }[] = [
    { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
    { id: 'leads', label: 'All Leads', Icon: Users, count: stats.total },
    { id: 'followups', label: 'Follow-Ups', Icon: CalendarClock, count: stats.attentionCount },
    { id: 'settings', label: 'Business Profile', Icon: Settings },
  ];

  const tabTitles: Record<DashboardTab, string> = {
    overview: 'Overview',
    leads: 'Customer Leads',
    followups: 'Follow-Up Queue',
    settings: 'Business Profile',
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#0B192C] text-slate-200">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800 shrink-0">
        <BrandMark variant="dark" />
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-md"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-5 py-4 border-b border-slate-800/80">
        <p className="text-xs text-slate-400">Active Business</p>
        <p className="text-sm font-semibold text-white truncate mt-0.5">{business.businessName}</p>
        <p className="text-xs text-slate-400 truncate mt-0.5">
          {business.category} · {business.city}
        </p>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Workspace Navigation">
        {navItems.map(({ id, label, Icon, count }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveTab(id);
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
              }`}
            >
              <span className="inline-flex items-center gap-3 whitespace-nowrap">
                <Icon className={`w-4 h-4 ${active ? 'text-emerald-400' : 'text-slate-400'}`} />
                <span>{label}</span>
              </span>
              {typeof count === 'number' && count > 0 && (
                <span
                  className={`font-mono text-xs tabular-nums ${
                    id === 'followups' && count > 0 ? 'text-amber-300 font-semibold' : 'text-slate-400'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800 space-y-2">
        <button
          type="button"
          onClick={onViewLanding}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/70 rounded-lg transition-colors cursor-pointer"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>Public Home Page</span>
        </button>
        <button
          type="button"
          onClick={() => void signOut(auth)}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-red-300 hover:bg-slate-800/70 rounded-lg transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out ({user.email})</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-700 hover:bg-slate-100 rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="truncate max-w-[140px] sm:max-w-xs">{business.businessName}</span>
                <span aria-hidden="true">/</span>
                <span className="text-slate-900 font-medium">{tabTitles[activeTab]}</span>
              </div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                {tabTitles[activeTab]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={openAddLeadModal}
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Lead</span>
            </button>
          </div>
        </header>

        {/* Feedback Toast */}
        {toast && (
          <div className="px-4 sm:px-6 lg:px-8 pt-4">
            <div
              role="status"
              className={`p-3 rounded-lg border text-xs sm:text-sm flex items-center justify-between gap-3 ${
                toast.type === 'error'
                  ? 'bg-red-50 border-red-200 text-red-800'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                {toast.type === 'error' ? (
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                )}
                <span>{toast.text}</span>
              </span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="text-slate-500 hover:text-slate-800 cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Firestore Listener Error */}
        {leadsError && (
          <div className="px-4 sm:px-6 lg:px-8 pt-4">
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Unable to load leads</p>
                  <p className="text-xs mt-1 text-red-700">
                    {leadsError.includes('Quota exceeded')
                      ? 'Daily Firestore free-tier quota reached. Quota resets tomorrow at midnight Pacific.'
                      : 'Please check your internet connection or verify your email permissions and retry.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRetrySeq((s) => s + 1)}
                className="px-3.5 py-2 text-xs font-semibold bg-white border border-red-300 text-red-800 rounded-lg hover:bg-red-100 shrink-0 cursor-pointer"
              >
                Retry Sync
              </button>
            </div>
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* Mobile Quick Tab Switcher (Non-sticky to preserve mobile viewport) */}
          <div
            className="lg:hidden flex items-center gap-1.5 overflow-x-auto pb-1"
            role="tablist"
            aria-label="Workspace sections"
          >
            {navItems.map(({ id, label, count }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(id)}
                  className={`px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0B192C] text-white'
                      : 'bg-white border border-slate-200 text-slate-700'
                  }`}
                >
                  {label}
                  {typeof count === 'number' && count > 0 ? ` (${count})` : ''}
                </button>
              );
            })}
          </div>
          {/* Loading Skeleton */}
          {loadingLeads && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-28 bg-white border border-slate-200 rounded-xl p-5 animate-pulse">
                    <div className="h-3 w-24 bg-slate-200 rounded mb-3" />
                    <div className="h-7 w-20 bg-slate-200 rounded" />
                  </div>
                ))}
              </div>
              <div className="h-64 bg-white border border-slate-200 rounded-xl p-5 animate-pulse" />
            </div>
          )}

          {/* Empty State for brand new workspace */}
          {!loadingLeads && leads.length === 0 && activeTab !== 'settings' && (
            <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-12 text-center max-w-2xl mx-auto my-6">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-4">
                <Users className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-slate-900 mb-2">
                Your lead pipeline is ready
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed mb-6">
                Add your first customer enquiry to start tracking statuses and follow-up dates, or
                load 6 realistic Indian SMB sample leads to explore the dashboard immediately.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={openAddLeadModal}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Add First Lead
                </button>
                <button
                  type="button"
                  disabled={seedingSamples}
                  onClick={handleSeedSamples}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-sm font-medium rounded-lg cursor-pointer disabled:opacity-60"
                >
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  {seedingSamples ? 'Loading Samples...' : 'Load 6 Sample Leads'}
                </button>
              </div>
            </div>
          )}

          {/* OVERVIEW TAB */}
          {!loadingLeads && leads.length > 0 && activeTab === 'overview' && (
            <>
              {/* 4 KPI Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500">Total Leads</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                    {stats.total}
                  </p>
                  <p className="text-xs text-slate-600 mt-1 tabular-nums">
                    {stats.activeCount} active in pipeline
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500">Follow-Ups Requiring Action</p>
                  <p
                    className={`text-2xl font-bold mt-1 tabular-nums ${
                      stats.overdueCount > 0 ? 'text-red-700' : 'text-slate-900'
                    }`}
                  >
                    {stats.attentionCount}
                  </p>
                  <p className="text-xs text-slate-600 mt-1 tabular-nums">
                    {stats.overdueCount} overdue · {stats.dueTodayCount} due today
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-500">Conversion Rate</p>
                  <p className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
                    {stats.conversionRate}%
                  </p>
                  <p className="text-xs text-slate-600 mt-1 tabular-nums">
                    {stats.counts.Converted} converted · {stats.counts.Lost} lost
                  </p>
                </div>

                <div className="bg-[#0B192C] text-white border border-[#0B192C] rounded-xl p-5">
                  <p className="text-xs font-medium text-slate-300">Converted Revenue</p>
                  <p className="text-2xl font-bold text-emerald-400 mt-1 tabular-nums">
                    {formatINR(stats.convertedRevenue)}
                  </p>
                  <p className="text-xs text-slate-300 mt-1 tabular-nums">
                    {formatINR(stats.openPipelineValue)} open pipeline
                  </p>
                </div>
              </div>

              {/* Pipeline Stage Breakdown */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h2 className="text-sm font-bold text-slate-900">Lead Pipeline Breakdown</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('All');
                      setActiveTab('leads');
                    }}
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                  >
                    View all leads →
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {LEAD_STATUSES.map((st) => {
                    const count = stats.counts[st];
                    const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          setStatusFilter(st);
                          setFollowUpFilter('all');
                          setActiveTab('leads');
                        }}
                        className="text-left p-3.5 rounded-lg border border-slate-200 hover:border-emerald-400 hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-700">{st}</span>
                          <span className="font-mono text-xs text-slate-500 tabular-nums">
                            {pct}%
                          </span>
                        </div>
                        <p className="text-xl font-bold text-slate-900 mt-1.5 tabular-nums">
                          {count}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Priority Follow-Up Queue + Recent Enquiries */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-bold text-slate-900">
                        Priority Follow-Ups (Overdue &amp; Today)
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Call or message prospects scheduled for follow-up
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('followups')}
                      className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                    >
                      Open full queue
                    </button>
                  </div>

                  {followUpBuckets.overdue.length + followUpBuckets.today.length === 0 ? (
                    <div className="p-8 text-center">
                      <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                      <p className="text-sm font-medium text-slate-900">All caught up for today</p>
                      <p className="text-xs text-slate-500 mt-1">
                        No overdue or due-today follow-ups pending right now.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-200">
                      {[...followUpBuckets.overdue, ...followUpBuckets.today]
                        .slice(0, 6)
                        .map((lead) => {
                          const urgency = getFollowUpUrgency(lead.followUpDate, lead.status);
                          return (
                            <div
                              key={lead.id}
                              className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                            >
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-semibold text-slate-900">
                                    {lead.customerName}
                                  </span>
                                  <span className="text-xs text-slate-400">·</span>
                                  <span
                                    className={`text-xs font-semibold ${
                                      urgency.tone === 'overdue'
                                        ? 'text-red-700'
                                        : 'text-amber-700'
                                    }`}
                                  >
                                    {urgency.label}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-600 mt-1 line-clamp-1">
                                  {lead.reminderNote || lead.enquiryDetails}
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <a
                                  href={buildTelUrl(lead.phone)}
                                  className="p-2 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-100"
                                  title={`Call ${lead.customerName}`}
                                  aria-label={`Call ${lead.customerName}`}
                                >
                                  <Phone className="w-4 h-4" />
                                </a>
                                <a
                                  href={buildWhatsAppUrl(
                                    lead.phone,
                                    lead.customerName,
                                    business.businessName
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-2 border border-emerald-200 bg-emerald-50 text-emerald-800 rounded-lg hover:bg-emerald-100"
                                  title={`WhatsApp ${lead.customerName}`}
                                  aria-label={`WhatsApp ${lead.customerName}`}
                                >
                                  <MessageSquare className="w-4 h-4" />
                                </a>
                                <select
                                  value={lead.status}
                                  onChange={(e) =>
                                    void handleStatusChange(lead, e.target.value as LeadStatus)
                                  }
                                  aria-label={`Update status for ${lead.customerName}`}
                                  className="text-xs font-semibold px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 cursor-pointer"
                                >
                                  {LEAD_STATUSES.map((st) => (
                                    <option key={st} value={st}>
                                      {st}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  onClick={() => setSchedulingLead(lead)}
                                  className="px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
                                >
                                  Reschedule
                                </button>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-bold text-slate-900">Recent Enquiries</h2>
                      <p className="text-xs text-slate-500 mt-0.5">Latest leads added</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('leads')}
                      className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                    >
                      Manage all
                    </button>
                  </div>

                  <div className="divide-y divide-slate-200">
                    {leads.slice(0, 5).map((lead) => (
                      <div
                        key={lead.id}
                        className="p-4 sm:px-5 flex items-center justify-between gap-3 hover:bg-slate-50/70"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {lead.customerName}
                          </p>
                          <p className="text-xs text-slate-500 truncate mt-0.5">
                            {lead.source} ·{' '}
                            <span className="font-mono tabular-nums">
                              {lead.estimatedValue > 0 ? formatINR(lead.estimatedValue) : 'No quote'}
                            </span>
                          </p>
                        </div>
                        <StatusBadge status={lead.status} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ALL LEADS TAB */}
          {!loadingLeads && leads.length > 0 && activeTab === 'leads' && (
            <div className="space-y-4">
              {/* Filter & Search Toolbar */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
                <div className="flex flex-col md:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by customer name, phone, email, enquiry, or note..."
                      aria-label="Search leads"
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={followUpFilter}
                      onChange={(e) => setFollowUpFilter(e.target.value as FollowUpFilter)}
                      aria-label="Filter by follow-up date"
                      className="px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg bg-white text-slate-700"
                    >
                      <option value="all">All Follow-Up Dates</option>
                      <option value="overdue">Overdue Only</option>
                      <option value="today">Due Today</option>
                      <option value="upcoming">Upcoming</option>
                      <option value="unscheduled">No Follow-Up Set</option>
                    </select>

                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      aria-label="Sort leads"
                      className="px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg bg-white text-slate-700"
                    >
                      <option value="newest">Sort: Newest First</option>
                      <option value="followup">Sort: Follow-Up Date</option>
                      <option value="value">Sort: Deal Value (High–Low)</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => exportLeadsToCSV(filteredLeads, business.businessName)}
                      disabled={filteredLeads.length === 0}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 rounded-lg disabled:opacity-50 cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-4 h-4" />
                      Export CSV
                    </button>
                  </div>
                </div>

                {/* Status Filter Segmented Bar */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {(['All', ...LEAD_STATUSES] as const).map((st) => {
                    const count = st === 'All' ? stats.total : stats.counts[st];
                    const active = statusFilter === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#0B192C] text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {st}{' '}
                        <span className={`font-mono ml-1 ${active ? 'text-emerald-300' : 'text-slate-500'}`}>
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Filtered Empty State */}
              {filteredLeads.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
                  <p className="text-sm font-semibold text-slate-900">
                    No leads match your current search or filters
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setStatusFilter('All');
                      setFollowUpFilter('all');
                    }}
                    className="mt-3 text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                  >
                    Clear all filters
                  </button>
                </div>
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="hidden md:block bg-white border border-slate-200 rounded-xl overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                          <th className="py-3 px-4">Customer</th>
                          <th className="py-3 px-4">Enquiry</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4">Follow-Up</th>
                          <th className="py-3 px-4 text-right">Est. Value</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 text-sm">
                        {filteredLeads.map((lead) => {
                          const urgency = getFollowUpUrgency(lead.followUpDate, lead.status);
                          return (
                            <tr key={lead.id} className="hover:bg-slate-50/80 align-top">
                              <td className="py-3.5 px-4">
                                <p className="font-semibold text-slate-900">{lead.customerName}</p>
                                <p className="font-mono text-xs text-slate-600 mt-0.5 tabular-nums">
                                  {lead.phone}
                                </p>
                                {lead.email && (
                                  <p className="text-xs text-slate-500 mt-0.5 truncate max-w-[190px]">
                                    {lead.email}
                                  </p>
                                )}
                                <p className="text-[11px] text-slate-500 mt-1">{lead.source}</p>
                              </td>

                              <td className="py-3.5 px-4 max-w-xs">
                                <p className="text-xs sm:text-sm text-slate-800 line-clamp-2">
                                  {lead.enquiryDetails}
                                </p>
                                {lead.reminderNote && (
                                  <p className="text-xs text-emerald-700 mt-1 line-clamp-1">
                                    Note: {lead.reminderNote}
                                  </p>
                                )}
                              </td>

                              <td className="py-3.5 px-4">
                                <select
                                  value={lead.status}
                                  onChange={(e) =>
                                    void handleStatusChange(lead, e.target.value as LeadStatus)
                                  }
                                  aria-label={`Change status for ${lead.customerName}`}
                                  className="text-xs font-semibold px-2.5 py-1.5 rounded-md border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                                >
                                  {LEAD_STATUSES.map((st) => (
                                    <option key={st} value={st}>
                                      {st}
                                    </option>
                                  ))}
                                </select>
                              </td>

                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => setSchedulingLead(lead)}
                                  className={`text-xs font-medium hover:underline cursor-pointer tabular-nums ${
                                    urgency.tone === 'overdue'
                                      ? 'text-red-700 font-semibold'
                                      : urgency.tone === 'today'
                                        ? 'text-amber-700 font-semibold'
                                        : 'text-slate-700'
                                  }`}
                                >
                                  {urgency.label}
                                </button>
                              </td>

                              <td className="py-3.5 px-4 text-right font-mono text-xs sm:text-sm font-medium text-slate-900 tabular-nums whitespace-nowrap">
                                {lead.estimatedValue > 0 ? formatINR(lead.estimatedValue) : '—'}
                              </td>

                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  <a
                                    href={buildTelUrl(lead.phone)}
                                    className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md"
                                    title="Call"
                                    aria-label={`Call ${lead.customerName}`}
                                  >
                                    <Phone className="w-4 h-4" />
                                  </a>
                                  <a
                                    href={buildWhatsAppUrl(
                                      lead.phone,
                                      lead.customerName,
                                      business.businessName
                                    )}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded-md"
                                    title="WhatsApp"
                                    aria-label={`WhatsApp ${lead.customerName}`}
                                  >
                                    <MessageSquare className="w-4 h-4" />
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() => openEditLeadModal(lead)}
                                    className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
                                    title="Edit lead"
                                    aria-label={`Edit ${lead.customerName}`}
                                  >
                                    <Pencil className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeletingLead(lead)}
                                    className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
                                    title="Delete lead"
                                    aria-label={`Delete ${lead.customerName}`}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Card List */}
                  <div className="md:hidden space-y-3">
                    {filteredLeads.map((lead) => {
                      const urgency = getFollowUpUrgency(lead.followUpDate, lead.status);
                      return (
                        <div
                          key={lead.id}
                          className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-base font-semibold text-slate-900">
                                {lead.customerName}
                              </p>
                              <p className="font-mono text-xs text-slate-600 mt-0.5 tabular-nums">
                                {lead.phone} · {lead.source}
                              </p>
                            </div>
                            <StatusBadge status={lead.status} />
                          </div>

                          <p className="text-sm text-slate-700 leading-relaxed">
                            {lead.enquiryDetails}
                          </p>

                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-2 border-t border-slate-100">
                            <button
                              type="button"
                              onClick={() => setSchedulingLead(lead)}
                              className={`font-medium tabular-nums ${
                                urgency.tone === 'overdue'
                                  ? 'text-red-700 font-semibold'
                                  : urgency.tone === 'today'
                                    ? 'text-amber-700 font-semibold'
                                    : 'text-slate-600'
                              }`}
                            >
                              Follow-up: {urgency.label}
                            </button>
                            <span className="font-mono font-semibold text-slate-900 tabular-nums">
                              {lead.estimatedValue > 0 ? formatINR(lead.estimatedValue) : '—'}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                            <select
                              value={lead.status}
                              onChange={(e) =>
                                void handleStatusChange(lead, e.target.value as LeadStatus)
                              }
                              aria-label={`Change status for ${lead.customerName}`}
                              className="text-xs font-semibold px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
                            >
                              {LEAD_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>

                            <div className="flex items-center gap-1.5">
                              <a
                                href={buildTelUrl(lead.phone)}
                                className="p-2 border border-slate-200 rounded-lg text-slate-700"
                                aria-label={`Call ${lead.customerName}`}
                              >
                                <Phone className="w-4 h-4" />
                              </a>
                              <a
                                href={buildWhatsAppUrl(
                                  lead.phone,
                                  lead.customerName,
                                  business.businessName
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-2 border border-emerald-200 bg-emerald-50 text-emerald-800 rounded-lg"
                                aria-label={`WhatsApp ${lead.customerName}`}
                              >
                                <MessageSquare className="w-4 h-4" />
                              </a>
                              <button
                                type="button"
                                onClick={() => openEditLeadModal(lead)}
                                className="p-2 border border-slate-200 rounded-lg text-slate-700"
                                aria-label={`Edit ${lead.customerName}`}
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingLead(lead)}
                                className="p-2 border border-slate-200 rounded-lg text-red-600"
                                aria-label={`Delete ${lead.customerName}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {/* FOLLOW-UPS QUEUE TAB */}
          {!loadingLeads && leads.length > 0 && activeTab === 'followups' && (
            <div className="space-y-6">
              {[
                {
                  key: 'overdue',
                  title: 'Overdue Follow-Ups',
                  subtitle: 'Scheduled before today and still open',
                  items: followUpBuckets.overdue,
                  accent: 'text-red-700',
                },
                {
                  key: 'today',
                  title: 'Due Today',
                  subtitle: `Scheduled for ${todayISO}`,
                  items: followUpBuckets.today,
                  accent: 'text-amber-700',
                },
                {
                  key: 'upcoming',
                  title: 'Upcoming Scheduled',
                  subtitle: 'Future callback reminders',
                  items: followUpBuckets.upcoming,
                  accent: 'text-emerald-700',
                },
                {
                  key: 'unscheduled',
                  title: 'Active Leads Without Follow-Up Date',
                  subtitle: 'Set a reminder date so these enquiries are not forgotten',
                  items: followUpBuckets.unscheduled,
                  accent: 'text-slate-700',
                },
              ].map((section) => (
                <section
                  key={section.key}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden"
                >
                  <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
                    <div>
                      <h2 className={`text-sm font-bold ${section.accent}`}>
                        {section.title}{' '}
                        <span className="font-mono tabular-nums ml-1 text-slate-500">
                          ({section.items.length})
                        </span>
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">{section.subtitle}</p>
                    </div>
                  </div>

                  {section.items.length === 0 ? (
                    <div className="p-6 text-xs text-slate-500">No leads in this section.</div>
                  ) : (
                    <div className="divide-y divide-slate-200">
                      {section.items.map((lead) => {
                        const urgency = getFollowUpUrgency(lead.followUpDate, lead.status);
                        return (
                          <div
                            key={lead.id}
                            className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70"
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2.5">
                                <span className="text-sm font-semibold text-slate-900">
                                  {lead.customerName}
                                </span>
                                <StatusBadge status={lead.status} />
                                <span className="font-mono text-xs text-slate-500 tabular-nums">
                                  {lead.phone}
                                </span>
                                {lead.estimatedValue > 0 && (
                                  <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                                    {formatINR(lead.estimatedValue)}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs sm:text-sm text-slate-700">
                                {lead.enquiryDetails}
                              </p>
                              <p className="text-xs text-slate-500">
                                <span className="font-medium text-slate-700">{urgency.label}</span>
                                {lead.reminderNote ? ` · Reminder: ${lead.reminderNote}` : ''}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <a
                                href={buildTelUrl(lead.phone)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-100"
                              >
                                <Phone className="w-3.5 h-3.5" />
                                Call
                              </a>
                              <a
                                href={buildWhatsAppUrl(
                                  lead.phone,
                                  lead.customerName,
                                  business.businessName
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-emerald-200 bg-emerald-50 text-emerald-800 rounded-lg hover:bg-emerald-100"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                WhatsApp
                              </a>
                              <button
                                type="button"
                                onClick={() => setSchedulingLead(lead)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
                              >
                                <Calendar className="w-3.5 h-3.5" />
                                Reschedule
                              </button>
                              <select
                                value={lead.status}
                                onChange={(e) =>
                                  void handleStatusChange(lead, e.target.value as LeadStatus)
                                }
                                aria-label={`Update status for ${lead.customerName}`}
                                className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 cursor-pointer"
                              >
                                {LEAD_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              ))}
            </div>
          )}

          {/* BUSINESS SETTINGS TAB */}
          {activeTab === 'settings' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
                <h2 className="text-base font-bold text-slate-900 mb-1">Business Details</h2>
                <p className="text-xs text-slate-500 mb-6">
                  Used on your workspace header and WhatsApp follow-up templates.
                </p>

                <form onSubmit={handleSaveBusinessSettings} className="space-y-4">
                  {settingsError && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
                      {settingsError}
                    </div>
                  )}
                  <div>
                    <label
                      htmlFor="set-biz-name"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Business Name *
                    </label>
                    <input
                      id="set-biz-name"
                      type="text"
                      required
                      minLength={FIELD_LIMITS.businessNameMin}
                      maxLength={FIELD_LIMITS.businessNameMax}
                      value={bizName}
                      onChange={(e) => setBizName(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="set-owner-name"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Owner Name *
                      </label>
                      <input
                        id="set-owner-name"
                        type="text"
                        required
                        minLength={FIELD_LIMITS.ownerNameMin}
                        maxLength={FIELD_LIMITS.ownerNameMax}
                        value={ownerName}
                        onChange={(e) => setOwnerName(e.target.value)}
                        className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="set-category"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Category *
                      </label>
                      <select
                        id="set-category"
                        value={category}
                        onChange={(e) => setCategory(e.target.value as BusinessCategory)}
                        className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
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
                        htmlFor="set-city"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        City *
                      </label>
                      <input
                        id="set-city"
                        type="text"
                        required
                        minLength={FIELD_LIMITS.cityMin}
                        maxLength={FIELD_LIMITS.cityMax}
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="set-phone"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Business Phone *
                      </label>
                      <input
                        id="set-phone"
                        type="tel"
                        required
                        minLength={FIELD_LIMITS.phoneMin}
                        maxLength={FIELD_LIMITS.phoneMax}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={savingSettings}
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg cursor-pointer"
                    >
                      {savingSettings ? 'Saving...' : 'Save Business Profile'}
                    </button>
                  </div>
                </form>
              </div>

              <div className="lg:col-span-5 space-y-6">
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                  <h2 className="text-base font-bold text-slate-900">Account &amp; Security</h2>
                  <div className="text-xs space-y-2 text-slate-600">
                    <p>
                      <span className="font-semibold text-slate-800">Verified Email:</span>{' '}
                      {business.email}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-800">Workspace ID:</span>{' '}
                      <span className="font-mono text-[11px]">{user.uid}</span>
                    </p>
                    <p className="pt-1 leading-relaxed">
                      Your leads are stored under your private business document in Cloud Firestore
                      and cannot be accessed by any other account.
                    </p>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                  <h2 className="text-base font-bold text-slate-900">Demo &amp; Data Tools</h2>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Populate 6 realistic Indian SMB sample leads to test filtering, follow-up queues,
                    and CSV export. You can delete them individually anytime.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      disabled={seedingSamples}
                      onClick={handleSeedSamples}
                      className="px-4 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-lg cursor-pointer disabled:opacity-60"
                    >
                      {seedingSamples ? 'Adding Samples...' : 'Add 6 Sample Leads'}
                    </button>
                    <button
                      type="button"
                      onClick={() => exportLeadsToCSV(leads, business.businessName)}
                      disabled={leads.length === 0}
                      className="px-4 py-2 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 rounded-lg cursor-pointer disabled:opacity-50"
                    >
                      Download Full Backup CSV
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Modals */}
      <LeadFormModal
        isOpen={leadModalOpen}
        editingLead={editingLead}
        onClose={() => {
          setLeadModalOpen(false);
          setEditingLead(null);
        }}
        onSave={handleSaveLead}
      />

      <DeleteLeadModal
        lead={deletingLead}
        onCancel={() => setDeletingLead(null)}
        onConfirm={handleConfirmDelete}
      />

      <FollowUpQuickModal
        lead={schedulingLead}
        onClose={() => setSchedulingLead(null)}
        onSave={handleSaveFollowUp}
      />
    </div>
  );
};
