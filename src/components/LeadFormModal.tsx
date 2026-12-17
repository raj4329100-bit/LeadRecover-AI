import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  FIELD_LIMITS,
  LEAD_SOURCES,
  LEAD_STATUSES,
  type LeadInput,
  type LeadRecord,
  type LeadSource,
  type LeadStatus,
} from '../types/crm';
import { addDaysISO, getLocalTodayISO } from '../utils/format';

interface LeadFormModalProps {
  isOpen: boolean;
  editingLead: LeadRecord | null;
  onClose: () => void;
  onSave: (input: LeadInput, leadId?: string) => Promise<void>;
}

export const LeadFormModal: React.FC<LeadFormModalProps> = ({
  isOpen,
  editingLead,
  onClose,
  onSave,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [enquiryDetails, setEnquiryDetails] = useState('');
  const [status, setStatus] = useState<LeadStatus>('New');
  const [source, setSource] = useState<LeadSource>('WhatsApp');
  const [estimatedValue, setEstimatedValue] = useState<string>('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [reminderNote, setReminderNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingLead) {
      setCustomerName(editingLead.customerName);
      setPhone(editingLead.phone);
      setEmail(editingLead.email);
      setEnquiryDetails(editingLead.enquiryDetails);
      setStatus(editingLead.status);
      setSource(editingLead.source);
      setEstimatedValue(editingLead.estimatedValue > 0 ? String(editingLead.estimatedValue) : '');
      setFollowUpDate(editingLead.followUpDate);
      setReminderNote(editingLead.reminderNote);
    } else {
      setCustomerName('');
      setPhone('');
      setEmail('');
      setEnquiryDetails('');
      setStatus('New');
      setSource('WhatsApp');
      setEstimatedValue('');
      setFollowUpDate(getLocalTodayISO());
      setReminderNote('');
    }
  }, [isOpen, editingLead]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      const numericValue = estimatedValue.trim() === '' ? 0 : Number(estimatedValue);
      if (Number.isNaN(numericValue) || numericValue < 0) {
        setError('Estimated value must be a positive number.');
        setSaving(false);
        return;
      }

      await onSave(
        {
          customerName,
          phone,
          email,
          enquiryDetails,
          status,
          source,
          estimatedValue: numericValue,
          followUpDate,
          reminderNote,
        },
        editingLead?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save lead.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lead-modal-title"
    >
      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-xl shadow-xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="lead-modal-title" className="text-lg font-bold text-slate-900">
            {editingLead ? 'Edit Customer Lead' : 'Add New Customer Lead'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="lead-name"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Customer Name *
              </label>
              <input
                id="lead-name"
                type="text"
                required
                maxLength={FIELD_LIMITS.customerNameMax}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g., Rohan Verma"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label
                htmlFor="lead-phone"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Phone / WhatsApp *
              </label>
              <input
                id="lead-phone"
                type="tel"
                required
                minLength={FIELD_LIMITS.phoneMin}
                maxLength={FIELD_LIMITS.phoneMax}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98450 12345"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="lead-email"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Email Address (Optional)
              </label>
              <input
                id="lead-email"
                type="email"
                maxLength={FIELD_LIMITS.emailMax}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="customer@example.in"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label
                htmlFor="lead-value"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Estimated Deal Value (₹ INR)
              </label>
              <input
                id="lead-value"
                type="number"
                min={0}
                max={FIELD_LIMITS.maxEstimatedValue}
                step={100}
                value={estimatedValue}
                onChange={(e) => setEstimatedValue(e.target.value)}
                placeholder="e.g., 25000"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="lead-status"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Lead Status
              </label>
              <select
                id="lead-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as LeadStatus)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {LEAD_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="lead-source"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Enquiry Source
              </label>
              <select
                id="lead-source"
                value={source}
                onChange={(e) => setSource(e.target.value as LeadSource)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {LEAD_SOURCES.map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="lead-enquiry"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Enquiry Details *
            </label>
            <textarea
              id="lead-enquiry"
              required
              rows={3}
              minLength={FIELD_LIMITS.enquiryMin}
              maxLength={FIELD_LIMITS.enquiryMax}
              value={enquiryDetails}
              onChange={(e) => setEnquiryDetails(e.target.value)}
              placeholder="What product or service did the customer ask about? Budget, timeline, preferences..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="pt-2 border-t border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="lead-followup-date"
                className="text-xs font-semibold text-slate-700"
              >
                Next Follow-Up Date
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setFollowUpDate(getLocalTodayISO())}
                  className="px-2 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => setFollowUpDate(addDaysISO(1))}
                  className="px-2 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
                >
                  Tomorrow
                </button>
                <button
                  type="button"
                  onClick={() => setFollowUpDate(addDaysISO(3))}
                  className="px-2 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
                >
                  +3 Days
                </button>
                {followUpDate && (
                  <button
                    type="button"
                    onClick={() => setFollowUpDate('')}
                    className="px-2 py-1 text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <input
              id="lead-followup-date"
              type="date"
              value={followUpDate}
              onChange={(e) => setFollowUpDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />

            <div>
              <label
                htmlFor="lead-reminder"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Follow-Up Reminder Note
              </label>
              <input
                id="lead-reminder"
                type="text"
                maxLength={FIELD_LIMITS.reminderNoteMax}
                value={reminderNote}
                onChange={(e) => setReminderNote(e.target.value)}
                placeholder="e.g., Send revised quotation on WhatsApp before 4 PM"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {saving ? 'Saving...' : editingLead ? 'Save Changes' : 'Add Lead'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
