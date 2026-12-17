import React, { useEffect, useState } from 'react';
import { Calendar, X } from 'lucide-react';
import { FIELD_LIMITS, type LeadRecord } from '../types/crm';
import { addDaysISO, getLocalTodayISO } from '../utils/format';

interface FollowUpQuickModalProps {
  lead: LeadRecord | null;
  onClose: () => void;
  onSave: (leadId: string, followUpDate: string, reminderNote: string) => Promise<void>;
}

export const FollowUpQuickModal: React.FC<FollowUpQuickModalProps> = ({
  lead,
  onClose,
  onSave,
}) => {
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!lead) return;
    setError('');
    setDate(lead.followUpDate || getLocalTodayISO());
    setNote(lead.reminderNote || '');
  }, [lead]);

  if (!lead) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSave(lead.id, date, note);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save follow-up reminder.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="followup-modal-title"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h2 id="followup-modal-title" className="text-base font-bold text-slate-900">
                Schedule Follow-Up
              </h2>
              <p className="text-xs text-slate-500">{lead.customerName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
              {error}
            </div>
          )}
          <div>
            <div className="flex flex-wrap gap-1.5 mb-2">
              <button
                type="button"
                onClick={() => setDate(getLocalTodayISO())}
                className="px-2.5 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setDate(addDaysISO(1))}
                className="px-2.5 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
              >
                Tomorrow
              </button>
              <button
                type="button"
                onClick={() => setDate(addDaysISO(3))}
                className="px-2.5 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
              >
                +3 Days
              </button>
              <button
                type="button"
                onClick={() => setDate(addDaysISO(7))}
                className="px-2.5 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
              >
                Next Week
              </button>
              <button
                type="button"
                onClick={() => setDate('')}
                className="px-2.5 py-1 text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Clear Date
              </button>
            </div>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label
              htmlFor="quick-reminder-note"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Reminder Note
            </label>
            <textarea
              id="quick-reminder-note"
              rows={2}
              maxLength={FIELD_LIMITS.reminderNoteMax}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="What should you check or send next?"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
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
              className="px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Reminder'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
