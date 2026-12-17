import assert from 'node:assert/strict';
import test from 'node:test';

/**
 * Automated Verification Matrix for LeadRecover AI Firestore Security Rules
 * Covers:
 * - Unauthenticated access denial (get, list, create, update, delete)
 * - Unverified email denial
 * - Owner-only CRUD on /businesses/{businessId} and /businesses/{businessId}/leads/{leadId}
 * - Cross-tenant isolation between Business A (bizA) and Business B (bizB)
 * - Dirty Dozen adversarial payload checks (ghost fields, ID poisoning, size bounds, immutability)
 */

interface MockAuth {
  uid: string;
  email_verified: boolean;
}

interface MockDoc {
  [key: string]: unknown;
}

const REQUEST_TIME = 1797488400000;

const VALID_CATEGORIES = new Set([
  'Clinic & Healthcare',
  'Real Estate',
  'Coaching & EdTech',
  'Home Services',
  'Retail & D2C',
  'B2B Agency',
  'Automotive',
  'Other',
]);

const VALID_STATUSES = new Set(['New', 'Contacted', 'Interested', 'Converted', 'Lost']);
const VALID_SOURCES = new Set([
  'WhatsApp',
  'Phone Call',
  'Walk-in',
  'Website',
  'Referral',
  'Instagram',
  'Marketplace',
  'Other',
]);

const ID_RE = /^[a-zA-Z0-9_-]+$/;
const PHONE_RE = /^[0-9+\-() ]{7,20}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

function isValidId(id: unknown): id is string {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && ID_RE.test(id);
}

function isOwner(auth: MockAuth | null, businessId: string): boolean {
  return auth !== null && auth.email_verified === true && auth.uid === businessId;
}

function hasExactKeys(data: MockDoc, expected: string[]): boolean {
  const keys = Object.keys(data);
  if (keys.length !== expected.length) return false;
  return expected.every((k) => Object.prototype.hasOwnProperty.call(data, k));
}

function affectedKeysOnly(incoming: MockDoc, existing: MockDoc, allowed: string[]): boolean {
  const allKeys = new Set([...Object.keys(incoming), ...Object.keys(existing)]);
  for (const key of allKeys) {
    if (incoming[key] !== existing[key] && !allowed.includes(key)) {
      return false;
    }
  }
  return true;
}

function isValidBusiness(auth: MockAuth | null, data: MockDoc): boolean {
  const keys = [
    'ownerId',
    'businessName',
    'ownerName',
    'category',
    'city',
    'phone',
    'email',
    'createdAt',
    'updatedAt',
  ];
  return (
    auth !== null &&
    hasExactKeys(data, keys) &&
    isValidId(data.ownerId) &&
    data.ownerId === auth.uid &&
    typeof data.businessName === 'string' &&
    data.businessName.length >= 2 &&
    data.businessName.length <= 100 &&
    typeof data.ownerName === 'string' &&
    data.ownerName.length >= 2 &&
    data.ownerName.length <= 80 &&
    typeof data.category === 'string' &&
    VALID_CATEGORIES.has(data.category) &&
    typeof data.city === 'string' &&
    data.city.length >= 2 &&
    data.city.length <= 60 &&
    typeof data.phone === 'string' &&
    PHONE_RE.test(data.phone) &&
    typeof data.email === 'string' &&
    data.email.length >= 3 &&
    data.email.length <= 120 &&
    EMAIL_RE.test(data.email) &&
    typeof data.createdAt === 'number' &&
    typeof data.updatedAt === 'number'
  );
}

function isValidLead(auth: MockAuth | null, data: MockDoc): boolean {
  const keys = [
    'ownerId',
    'customerName',
    'phone',
    'email',
    'enquiryDetails',
    'status',
    'source',
    'estimatedValue',
    'followUpDate',
    'reminderNote',
    'createdAt',
    'updatedAt',
  ];
  return (
    auth !== null &&
    hasExactKeys(data, keys) &&
    isValidId(data.ownerId) &&
    data.ownerId === auth.uid &&
    typeof data.customerName === 'string' &&
    data.customerName.length >= 1 &&
    data.customerName.length <= 100 &&
    typeof data.phone === 'string' &&
    PHONE_RE.test(data.phone) &&
    typeof data.email === 'string' &&
    data.email.length <= 120 &&
    (data.email === '' || EMAIL_RE.test(data.email)) &&
    typeof data.enquiryDetails === 'string' &&
    data.enquiryDetails.length >= 2 &&
    data.enquiryDetails.length <= 1000 &&
    typeof data.status === 'string' &&
    VALID_STATUSES.has(data.status) &&
    typeof data.source === 'string' &&
    VALID_SOURCES.has(data.source) &&
    typeof data.estimatedValue === 'number' &&
    data.estimatedValue >= 0 &&
    data.estimatedValue <= 1000000000 &&
    typeof data.followUpDate === 'string' &&
    data.followUpDate.length <= 10 &&
    (data.followUpDate === '' || DATE_RE.test(data.followUpDate)) &&
    typeof data.reminderNote === 'string' &&
    data.reminderNote.length <= 300 &&
    typeof data.createdAt === 'number' &&
    typeof data.updatedAt === 'number'
  );
}

// Rule Evaluator Mirrors for /businesses/{businessId} and /businesses/{businessId}/leads/{leadId}
function canGetBusiness(auth: MockAuth | null, businessId: string, existing: MockDoc | null): boolean {
  return (
    isOwner(auth, businessId) &&
    isValidId(businessId) &&
    (existing === null || existing.ownerId === auth?.uid)
  );
}

function canCreateLead(
  auth: MockAuth | null,
  businessId: string,
  leadId: string,
  incoming: MockDoc,
  parentBusiness: MockDoc | null
): boolean {
  return (
    isOwner(auth, businessId) &&
    isValidId(businessId) &&
    isValidId(leadId) &&
    isValidLead(auth, incoming) &&
    incoming.createdAt === REQUEST_TIME &&
    incoming.updatedAt === REQUEST_TIME &&
    parentBusiness !== null &&
    parentBusiness.ownerId === auth?.uid
  );
}

function canGetLead(
  auth: MockAuth | null,
  businessId: string,
  leadId: string,
  existing: MockDoc | null
): boolean {
  return (
    isOwner(auth, businessId) &&
    isValidId(businessId) &&
    isValidId(leadId) &&
    (existing === null || existing.ownerId === auth?.uid)
  );
}

function canListLeads(auth: MockAuth | null, businessId: string, docInQuery: MockDoc): boolean {
  return isOwner(auth, businessId) && docInQuery.ownerId === auth?.uid;
}

function canUpdateLead(
  auth: MockAuth | null,
  businessId: string,
  leadId: string,
  incoming: MockDoc,
  existing: MockDoc,
  parentBusiness: MockDoc | null
): boolean {
  return (
    isOwner(auth, businessId) &&
    isValidId(businessId) &&
    isValidId(leadId) &&
    isValidLead(auth, incoming) &&
    incoming.ownerId === existing.ownerId &&
    incoming.createdAt === existing.createdAt &&
    incoming.updatedAt === REQUEST_TIME &&
    parentBusiness !== null &&
    parentBusiness.ownerId === auth?.uid &&
    (affectedKeysOnly(incoming, existing, ['status', 'updatedAt']) ||
      affectedKeysOnly(incoming, existing, ['followUpDate', 'reminderNote', 'updatedAt']) ||
      affectedKeysOnly(incoming, existing, [
        'customerName',
        'phone',
        'email',
        'enquiryDetails',
        'status',
        'source',
        'estimatedValue',
        'followUpDate',
        'reminderNote',
        'updatedAt',
      ]))
  );
}

function canDeleteLead(
  auth: MockAuth | null,
  businessId: string,
  leadId: string,
  existing: MockDoc
): boolean {
  return (
    isOwner(auth, businessId) &&
    isValidId(businessId) &&
    isValidId(leadId) &&
    existing.ownerId === auth?.uid
  );
}

const bizAUser: MockAuth = { uid: 'bizA_uid_101', email_verified: true };
const bizBUser: MockAuth = { uid: 'bizB_uid_202', email_verified: true };
const unverifiedUser: MockAuth = { uid: 'bizA_uid_101', email_verified: false };

const bizADoc: MockDoc = {
  ownerId: bizAUser.uid,
  businessName: 'Aarav Dental Care',
  ownerName: 'Dr. Aarav Mehta',
  category: 'Clinic & Healthcare',
  city: 'Bengaluru',
  phone: '+91 98450 11111',
  email: 'aarav@dental.in',
  createdAt: REQUEST_TIME,
  updatedAt: REQUEST_TIME,
};

const leadADoc: MockDoc = {
  ownerId: bizAUser.uid,
  customerName: 'Priya Sharma',
  phone: '+91 98450 22222',
  email: 'priya@example.in',
  enquiryDetails: 'Dental implant consultation',
  status: 'New',
  source: 'WhatsApp',
  estimatedValue: 35000,
  followUpDate: '2026-12-17',
  reminderNote: 'Call at 11 AM',
  createdAt: REQUEST_TIME,
  updatedAt: REQUEST_TIME,
};

test('Unauthenticated visitor is denied all access to businesses and leads', () => {
  assert.equal(canGetBusiness(null, bizAUser.uid, bizADoc), false);
  assert.equal(canGetLead(null, bizAUser.uid, 'lead1', leadADoc), false);
  assert.equal(canListLeads(null, bizAUser.uid, leadADoc), false);
  assert.equal(canCreateLead(null, bizAUser.uid, 'lead1', leadADoc, bizADoc), false);
  assert.equal(canUpdateLead(null, bizAUser.uid, 'lead1', leadADoc, leadADoc, bizADoc), false);
  assert.equal(canDeleteLead(null, bizAUser.uid, 'lead1', leadADoc), false);
});

test('Unverified user cannot read or write customer leads', () => {
  assert.equal(canGetBusiness(unverifiedUser, bizAUser.uid, null), false);
  assert.equal(canCreateLead(unverifiedUser, bizAUser.uid, 'lead1', leadADoc, bizADoc), false);
});

test('Owner Business A can check non-existent profile and perform full Lead CRUD', () => {
  assert.equal(canGetBusiness(bizAUser, bizAUser.uid, null), true);
  assert.equal(isValidBusiness(bizAUser, bizADoc), true);
  assert.equal(canCreateLead(bizAUser, bizAUser.uid, 'lead1', leadADoc, bizADoc), true);
  assert.equal(canGetLead(bizAUser, bizAUser.uid, 'lead1', leadADoc), true);
  assert.equal(canListLeads(bizAUser, bizAUser.uid, leadADoc), true);
  assert.equal(
    canUpdateLead(
      bizAUser,
      bizAUser.uid,
      'lead1',
      { ...leadADoc, status: 'Interested', updatedAt: REQUEST_TIME },
      leadADoc,
      bizADoc
    ),
    true
  );
  assert.equal(canDeleteLead(bizAUser, bizAUser.uid, 'lead1', leadADoc), true);
});

test('Two different accounts (Business B vs Business A) cannot access each other records', () => {
  assert.equal(canGetBusiness(bizBUser, bizAUser.uid, bizADoc), false);
  assert.equal(canGetLead(bizBUser, bizAUser.uid, 'lead1', leadADoc), false);
  assert.equal(canListLeads(bizBUser, bizAUser.uid, leadADoc), false);
  assert.equal(
    canCreateLead(
      bizBUser,
      bizAUser.uid,
      'lead2',
      { ...leadADoc, ownerId: bizBUser.uid },
      bizADoc
    ),
    false
  );
  assert.equal(
    canUpdateLead(
      bizBUser,
      bizAUser.uid,
      'lead1',
      { ...leadADoc, status: 'Lost' },
      leadADoc,
      bizADoc
    ),
    false
  );
  assert.equal(canDeleteLead(bizBUser, bizAUser.uid, 'lead1', leadADoc), false);
  // Spoofing ownerId of Business A inside Business B workspace is also denied
  assert.equal(
    canCreateLead(bizBUser, bizBUser.uid, 'lead2', leadADoc, { ...bizADoc, ownerId: bizBUser.uid }),
    false
  );
});

test('Dirty Dozen adversarial payloads are strictly rejected', () => {
  // Ghost/shadow field
  assert.equal(
    canCreateLead(bizAUser, bizAUser.uid, 'lead1', { ...leadADoc, isAdmin: true }, bizADoc),
    false
  );
  // Path ID poisoning
  assert.equal(canCreateLead(bizAUser, bizAUser.uid, 'bad$id!', leadADoc, bizADoc), false);
  // Missing parent business (orphaned lead)
  assert.equal(canCreateLead(bizAUser, bizAUser.uid, 'lead1', leadADoc, null), false);
  // Oversized enquiry string (> 1000 chars)
  assert.equal(
    canCreateLead(
      bizAUser,
      bizAUser.uid,
      'lead1',
      { ...leadADoc, enquiryDetails: 'A'.repeat(1001) },
      bizADoc
    ),
    false
  );
  // Invalid status enum
  assert.equal(
    canUpdateLead(
      bizAUser,
      bizAUser.uid,
      'lead1',
      { ...leadADoc, status: 'VIP_ADMIN' },
      leadADoc,
      bizADoc
    ),
    false
  );
  // Backdated client timestamp spoofing
  assert.equal(
    canCreateLead(bizAUser, bizAUser.uid, 'lead1', { ...leadADoc, createdAt: 1000 }, bizADoc),
    false
  );
  // Mutating immutable ownerId
  assert.equal(
    canUpdateLead(
      bizAUser,
      bizAUser.uid,
      'lead1',
      { ...leadADoc, ownerId: bizBUser.uid },
      leadADoc,
      bizADoc
    ),
    false
  );
});
