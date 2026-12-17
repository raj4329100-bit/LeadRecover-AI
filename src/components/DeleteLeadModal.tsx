import React, { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import type { LeadRecord } from '../types/crm';

interface DeleteLeadModalProps {
  lead: LeadRecord | null;
  onCancel: () => void;
  onConfirm: (leadId: string) => Promise<void>;
}

export const DeleteLeadModal: React.FC<DeleteLeadModalProps> = ({
  lead,
  onCancel,
  onConfirm,
}) => {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  if (!lead) return null;

  const handleDelete = async () => {
    setError('');
    setDeleting(true);
    try {
      await onConfirm(lead.id);
      onCancel();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete lead.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="w-10 h-10 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0">
            <Trash2 className="w-5 h-5" />
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
            aria-label="Close confirmation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <h2 id="delete-modal-title" className="text-lg font-bold text-slate-900 mb-1">
          Delete lead for {lead.customerName}?
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed mb-5">
          This permanently removes the enquiry record and scheduled follow-up reminder from your
          workspace. This action cannot be undone.
        </p>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={handleDelete}
            className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-60 rounded-lg cursor-pointer"
          >
            {deleting ? 'Deleting...' : 'Delete Lead'}
          </button>
        </div>
      </div>
    </div>
  );
};
