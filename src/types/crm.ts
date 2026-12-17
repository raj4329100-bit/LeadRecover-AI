import type { Timestamp } from 'firebase/firestore';

export const BUSINESS_CATEGORIES = [
  'Clinic & Healthcare',
  'Real Estate',
  'Coaching & EdTech',
  'Home Services',
  'Retail & D2C',
  'B2B Agency',
  'Automotive',
  'Other',
] as const;

export type BusinessCategory = (typeof BUSINESS_CATEGORIES)[number];

export const LEAD_STATUSES = [
  'New',
  'Contacted',
  'Interested',
  'Converted',
  'Lost',
] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_SOURCES = [
  'WhatsApp',
  'Phone Call',
  'Walk-in',
  'Website',
  'Referral',
  'Instagram',
  'Marketplace',
  'Other',
] as const;

export type LeadSource = (typeof LEAD_SOURCES)[number];

export const VALIDATION_PATTERNS = {
  id: /^[a-zA-Z0-9_-]+$/,
  phone: /^[0-9+\-() ]{7,20}$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  date: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
} as const;

export const FIELD_LIMITS = {
  businessNameMin: 2,
  businessNameMax: 100,
  ownerNameMin: 2,
  ownerNameMax: 80,
  cityMin: 2,
  cityMax: 60,
  phoneMin: 7,
  phoneMax: 20,
  emailMax: 120,
  customerNameMin: 1,
  customerNameMax: 100,
  enquiryMin: 2,
  enquiryMax: 1000,
  reminderNoteMax: 300,
  maxEstimatedValue: 1000000000,
} as const;

export interface BusinessProfile {
  ownerId: string;
  businessName: string;
  ownerName: string;
  category: BusinessCategory;
  city: string;
  phone: string;
  email: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface BusinessInput {
  businessName: string;
  ownerName: string;
  category: BusinessCategory;
  city: string;
  phone: string;
}

export interface LeadRecord {
  id: string;
  ownerId: string;
  customerName: string;
  phone: string;
  email: string;
  enquiryDetails: string;
  status: LeadStatus;
  source: LeadSource;
  estimatedValue: number;
  followUpDate: string;
  reminderNote: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface LeadInput {
  customerName: string;
  phone: string;
  email: string;
  enquiryDetails: string;
  status: LeadStatus;
  source: LeadSource;
  estimatedValue: number;
  followUpDate: string;
  reminderNote: string;
}

export type DashboardTab = 'overview' | 'leads' | 'followups' | 'settings';
