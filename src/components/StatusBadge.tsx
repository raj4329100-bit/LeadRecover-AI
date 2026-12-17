import React from 'react';
import { CheckCircle2, CircleDot, PhoneForwarded, Star, XCircle } from 'lucide-react';
import type { LeadStatus } from '../types/crm';

interface StatusBadgeProps {
  status: LeadStatus;
}

const STATUS_CONFIG: Record<
  LeadStatus,
  { classes: string; Icon: React.FC<{ className?: string }> }
> = {
  New: {
    classes: 'bg-sky-50 text-sky-800 border-sky-200',
    Icon: CircleDot,
  },
  Contacted: {
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    Icon: PhoneForwarded,
  },
  Interested: {
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Icon: Star,
  },
  Converted: {
    classes: 'bg-[#0B192C] text-emerald-300 border-[#0B192C]',
    Icon: CheckCircle2,
  },
  Lost: {
    classes: 'bg-slate-100 text-slate-600 border-slate-200',
    Icon: XCircle,
  },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const { classes, Icon } = STATUS_CONFIG[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md border whitespace-nowrap ${classes}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{status}</span>
    </span>
  );
};
