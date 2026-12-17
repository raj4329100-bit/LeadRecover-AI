import type { LeadRecord } from '../types/crm';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatINR(amount: number): string {
  if (!Number.isFinite(amount)) return '₹0';
  return inrFormatter.format(amount);
}

export function getLocalTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatReadableDate(dateStr: string): string {
  if (!dateStr) return 'Not scheduled';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getFollowUpUrgency(
  dateStr: string,
  status: LeadRecord['status']
): { label: string; tone: 'overdue' | 'today' | 'upcoming' | 'none' | 'closed' } {
  if (status === 'Converted' || status === 'Lost') {
    return {
      label: dateStr ? formatReadableDate(dateStr) : 'Closed',
      tone: 'closed',
    };
  }
  if (!dateStr) {
    return { label: 'No date set', tone: 'none' };
  }
  const today = getLocalTodayISO();
  if (dateStr < today) {
    return { label: `Overdue · ${formatReadableDate(dateStr)}`, tone: 'overdue' };
  }
  if (dateStr === today) {
    return { label: 'Due Today', tone: 'today' };
  }
  return { label: formatReadableDate(dateStr), tone: 'upcoming' };
}

export function normalizePhoneForWhatsApp(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `91${digits}`;
  }
  return digits;
}

export function buildWhatsAppUrl(
  phone: string,
  customerName: string,
  businessName: string
): string {
  const normalized = normalizePhoneForWhatsApp(phone);
  const text = `Namaste ${customerName}, following up from ${businessName} regarding your recent enquiry. Let us know a good time to connect.`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

export function buildTelUrl(phone: string): string {
  return `tel:${phone.replace(/[^0-9+]/g, '')}`;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportLeadsToCSV(leads: LeadRecord[], businessName: string): void {
  const headers = [
    'Customer Name',
    'Phone',
    'Email',
    'Status',
    'Source',
    'Estimated Value (INR)',
    'Follow-up Date',
    'Reminder Note',
    'Enquiry Details',
  ];

  const rows = leads.map((lead) => [
    lead.customerName,
    lead.phone,
    lead.email,
    lead.status,
    lead.source,
    lead.estimatedValue,
    lead.followUpDate,
    lead.reminderNote,
    lead.enquiryDetails,
  ]);

  const csvContent = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = businessName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'leads';
  link.setAttribute('href', url);
  link.setAttribute('download', `${safeName}-leads-${getLocalTodayISO()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
