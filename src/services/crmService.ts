import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  BUSINESS_CATEGORIES,
  FIELD_LIMITS,
  LEAD_SOURCES,
  LEAD_STATUSES,
  VALIDATION_PATTERNS,
  type BusinessInput,
  type BusinessProfile,
  type LeadInput,
  type LeadRecord,
  type LeadStatus,
} from '../types/crm';
import { addDaysISO, getLocalTodayISO } from '../utils/format';

export function validateBusinessInput(input: BusinessInput): {
  valid: boolean;
  error?: string;
  sanitized?: BusinessInput;
} {
  const businessName = input.businessName.trim().slice(0, FIELD_LIMITS.businessNameMax);
  const ownerName = input.ownerName.trim().slice(0, FIELD_LIMITS.ownerNameMax);
  const city = input.city.trim().slice(0, FIELD_LIMITS.cityMax);
  const phone = input.phone.replace(/\s+/g, ' ').trim().slice(0, FIELD_LIMITS.phoneMax);

  if (businessName.length < FIELD_LIMITS.businessNameMin) {
    return { valid: false, error: 'Business name must be at least 2 characters.' };
  }
  if (ownerName.length < FIELD_LIMITS.ownerNameMin) {
    return { valid: false, error: 'Owner name must be at least 2 characters.' };
  }
  if (!BUSINESS_CATEGORIES.includes(input.category)) {
    return { valid: false, error: 'Please select a valid business category.' };
  }
  if (city.length < FIELD_LIMITS.cityMin) {
    return { valid: false, error: 'City must be at least 2 characters.' };
  }
  if (!VALIDATION_PATTERNS.phone.test(phone)) {
    return { valid: false, error: 'Enter a valid 7 to 20 digit phone number.' };
  }

  return {
    valid: true,
    sanitized: {
      businessName,
      ownerName,
      category: input.category,
      city,
      phone,
    },
  };
}

export function validateLeadInput(input: LeadInput): {
  valid: boolean;
  error?: string;
  sanitized?: LeadInput;
} {
  const customerName = input.customerName.trim().slice(0, FIELD_LIMITS.customerNameMax);
  const phone = input.phone.replace(/\s+/g, ' ').trim().slice(0, FIELD_LIMITS.phoneMax);
  const email = input.email.trim().slice(0, FIELD_LIMITS.emailMax);
  const enquiryDetails = input.enquiryDetails.trim().slice(0, FIELD_LIMITS.enquiryMax);
  const followUpDate = input.followUpDate.trim().slice(0, 10);
  const reminderNote = input.reminderNote.trim().slice(0, FIELD_LIMITS.reminderNoteMax);
  const estimatedValue = Number.isFinite(input.estimatedValue)
    ? Math.max(0, Math.min(FIELD_LIMITS.maxEstimatedValue, Math.round(input.estimatedValue)))
    : 0;

  if (customerName.length < FIELD_LIMITS.customerNameMin) {
    return { valid: false, error: 'Customer name is required.' };
  }
  if (!VALIDATION_PATTERNS.phone.test(phone)) {
    return { valid: false, error: 'Enter a valid customer phone number (7-20 digits).' };
  }
  if (email !== '' && !VALIDATION_PATTERNS.email.test(email)) {
    return { valid: false, error: 'Enter a valid email address or leave email blank.' };
  }
  if (enquiryDetails.length < FIELD_LIMITS.enquiryMin) {
    return { valid: false, error: 'Please enter at least 2 characters of enquiry details.' };
  }
  if (!LEAD_STATUSES.includes(input.status)) {
    return { valid: false, error: 'Invalid lead status selected.' };
  }
  if (!LEAD_SOURCES.includes(input.source)) {
    return { valid: false, error: 'Invalid lead source selected.' };
  }
  if (followUpDate !== '' && !VALIDATION_PATTERNS.date.test(followUpDate)) {
    return { valid: false, error: 'Follow-up date must be in YYYY-MM-DD format.' };
  }

  return {
    valid: true,
    sanitized: {
      customerName,
      phone,
      email,
      enquiryDetails,
      status: input.status,
      source: input.source,
      estimatedValue,
      followUpDate,
      reminderNote,
    },
  };
}

export async function getBusinessProfile(uid: string): Promise<BusinessProfile | null> {
  const path = `businesses/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'businesses', uid));
    if (!snap.exists()) return null;
    return snap.data() as BusinessProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function registerBusinessProfile(
  uid: string,
  email: string,
  input: BusinessInput
): Promise<void> {
  const validation = validateBusinessInput(input);
  if (!validation.valid || !validation.sanitized) {
    throw new Error(validation.error ?? 'Invalid business details.');
  }
  const cleanEmail = email.trim().slice(0, FIELD_LIMITS.emailMax);
  if (!VALIDATION_PATTERNS.email.test(cleanEmail)) {
    throw new Error('A valid verified email address is required.');
  }

  const path = `businesses/${uid}`;
  try {
    await setDoc(doc(db, 'businesses', uid), {
      ownerId: uid,
      ...validation.sanitized,
      email: cleanEmail,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBusinessProfile(
  uid: string,
  input: BusinessInput
): Promise<void> {
  const validation = validateBusinessInput(input);
  if (!validation.valid || !validation.sanitized) {
    throw new Error(validation.error ?? 'Invalid business details.');
  }

  const path = `businesses/${uid}`;
  try {
    await updateDoc(doc(db, 'businesses', uid), {
      ...validation.sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeToBusinessLeads(
  uid: string,
  onData: (leads: LeadRecord[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = `businesses/${uid}/leads`;
  const leadsQuery = query(
    collection(db, 'businesses', uid, 'leads'),
    where('ownerId', '==', uid),
    limit(200)
  );

  return onSnapshot(
    leadsQuery,
    (snapshot) => {
      const items: LeadRecord[] = snapshot.docs
        .map((docSnap) => ({
          id: docSnap.id,
          ...(docSnap.data() as Omit<LeadRecord, 'id'>),
        }))
        .sort((a, b) => {
          const aMs = a.createdAt ? a.createdAt.toMillis() : Date.now();
          const bMs = b.createdAt ? b.createdAt.toMillis() : Date.now();
          return bMs - aMs;
        });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error('Failed to load leads'));
      }
    }
  );
}

export async function createLead(uid: string, input: LeadInput): Promise<string> {
  const validation = validateLeadInput(input);
  if (!validation.valid || !validation.sanitized) {
    throw new Error(validation.error ?? 'Invalid lead details.');
  }

  const leadRef = doc(collection(db, 'businesses', uid, 'leads'));
  const path = `businesses/${uid}/leads/${leadRef.id}`;

  try {
    await setDoc(leadRef, {
      ownerId: uid,
      ...validation.sanitized,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return leadRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateLeadStatus(
  uid: string,
  leadId: string,
  status: LeadStatus
): Promise<void> {
  if (!LEAD_STATUSES.includes(status)) {
    throw new Error('Invalid status.');
  }
  const path = `businesses/${uid}/leads/${leadId}`;
  try {
    await updateDoc(doc(db, 'businesses', uid, 'leads', leadId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateLeadFollowUp(
  uid: string,
  leadId: string,
  followUpDate: string,
  reminderNote: string
): Promise<void> {
  const cleanDate = followUpDate.trim().slice(0, 10);
  const cleanNote = reminderNote.trim().slice(0, FIELD_LIMITS.reminderNoteMax);

  if (cleanDate !== '' && !VALIDATION_PATTERNS.date.test(cleanDate)) {
    throw new Error('Follow-up date must be in YYYY-MM-DD format.');
  }

  const path = `businesses/${uid}/leads/${leadId}`;
  try {
    await updateDoc(doc(db, 'businesses', uid, 'leads', leadId), {
      followUpDate: cleanDate,
      reminderNote: cleanNote,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateLeadDetails(
  uid: string,
  leadId: string,
  input: LeadInput
): Promise<void> {
  const validation = validateLeadInput(input);
  if (!validation.valid || !validation.sanitized) {
    throw new Error(validation.error ?? 'Invalid lead details.');
  }

  const path = `businesses/${uid}/leads/${leadId}`;
  try {
    await updateDoc(doc(db, 'businesses', uid, 'leads', leadId), {
      ...validation.sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteLead(uid: string, leadId: string): Promise<void> {
  const path = `businesses/${uid}/leads/${leadId}`;
  try {
    await deleteDoc(doc(db, 'businesses', uid, 'leads', leadId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedSampleLeads(uid: string): Promise<void> {
  const today = getLocalTodayISO();
  const yesterday = addDaysISO(-1);
  const tomorrow = addDaysISO(1);
  const nextWeek = addDaysISO(4);

  const samples: LeadInput[] = [
    {
      customerName: 'Priya Sharma',
      phone: '+91 98450 11234',
      email: 'priya.sharma@example.in',
      enquiryDetails: 'Enquired about annual family wellness & dental package for 4 members in Indiranagar.',
      status: 'Interested',
      source: 'WhatsApp',
      estimatedValue: 32000,
      followUpDate: today,
      reminderNote: 'Share revised family plan PDF and confirm Saturday slot.',
    },
    {
      customerName: 'Vikram Nair',
      phone: '+91 98201 44589',
      email: 'vikram.nair@example.in',
      enquiryDetails: 'Looking for custom modular kitchen & wardrobe quote for 3BHK flat.',
      status: 'Contacted',
      source: 'Phone Call',
      estimatedValue: 245000,
      followUpDate: yesterday,
      reminderNote: 'Follow up on site measurement visit schedule.',
    },
    {
      customerName: 'Ananya Deshmukh',
      phone: '+91 97654 77890',
      email: '',
      enquiryDetails: 'Requested batch timings and fee structure for weekend coaching batch.',
      status: 'New',
      source: 'Instagram',
      estimatedValue: 18500,
      followUpDate: today,
      reminderNote: 'Call before 5 PM to book demo session.',
    },
    {
      customerName: 'Rajesh Patel',
      phone: '+91 98980 22311',
      email: 'rajesh.patel@example.in',
      enquiryDetails: 'Bulk corporate gift hamper order (120 units) for Diwali client gifting.',
      status: 'Converted',
      source: 'Referral',
      estimatedValue: 144000,
      followUpDate: '',
      reminderNote: 'Advance invoice settled; dispatch scheduled.',
    },
    {
      customerName: 'Meera Krishnan',
      phone: '+91 99401 66712',
      email: 'meera.k@example.in',
      enquiryDetails: 'Asked for rooftop 5kW solar installation subsidy eligibility and EMI options.',
      status: 'Interested',
      source: 'Website',
      estimatedValue: 185000,
      followUpDate: tomorrow,
      reminderNote: 'Send rooftop shading assessment checklist.',
    },
    {
      customerName: 'Arjun Malhotra',
      phone: '+91 98112 90876',
      email: '',
      enquiryDetails: 'Compared AMC service plans for two commercial AC units; went with local vendor.',
      status: 'Lost',
      source: 'Marketplace',
      estimatedValue: 15000,
      followUpDate: nextWeek,
      reminderNote: 'Check back next quarter for renewal.',
    },
  ];

  const batch = writeBatch(db);
  for (const sample of samples) {
    const ref = doc(collection(db, 'businesses', uid, 'leads'));
    batch.set(ref, {
      ownerId: uid,
      ...sample,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const path = `businesses/${uid}/leads`;
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
