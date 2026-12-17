# LeadRecover AI — Security Specification (Phase 0)

## 1. Data Invariants
1. **Multi-Tenant Isolation**: Every business workspace `/businesses/{businessId}` is strictly bound to `request.auth.uid == businessId` and `email_verified == true`. No user can read, list, create, update, or delete another business's profile or leads.
2. **Master Gate Parent Binding**: A Lead document `/businesses/{businessId}/leads/{leadId}` can only be created or accessed if `/businesses/{businessId}` exists, belongs to `request.auth.uid`, and `lead.ownerId == request.auth.uid`.
3. **Immutable Identity & Creation Metadata**: `ownerId` and `createdAt` are immutable after creation on both `Business` and `Lead` documents. `Business.email` is immutable after creation.
4. **Server-Enforced Temporal Integrity**: `createdAt` must equal `request.time` on creation, and `updatedAt` must equal `request.time` on both creation and updates.
5. **Strict Schema & Bounds**: Every string field enforces `.size()` limits, phone numbers match `^[0-9+\-() ]{7,20}$`, enums are strictly checked (`New`, `Contacted`, `Interested`, `Converted`, `Lost`), and `hasOnly` prevents shadow fields.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Lead Read**: `getDoc(/businesses/bizA/leads/lead1)` with `auth == null`.
2. **Unverified Email Write**: `setDoc(/businesses/userB, ...)` with `auth.uid == 'userB'` and `auth.token.email_verified == false`.
3. **Cross-Tenant Business Read**: `getDoc(/businesses/bizA)` signed in as `userB`.
4. **Cross-Tenant Lead List**: `getDocs(collection(db, 'businesses/bizA/leads'))` signed in as `userB`.
5. **Identity Spoofing on Create**: `setDoc(/businesses/userB, { ownerId: 'userA', ... })` signed in as `userB`.
6. **Orphaned Lead Creation**: `setDoc(/businesses/userB/leads/lead1, ...)` when `/businesses/userB` does not exist.
7. **Shadow / Ghost Field Injection**: `setDoc(/businesses/userB/leads/lead1, { ..., isAdmin: true })` signed in as `userB`.
8. **Path ID Poisoning**: `setDoc(/businesses/userB/leads/lead$invalid!id, ...)` containing illegal characters or >128 chars.
9. **Resource Exhaustion (1MB String)**: `setDoc(/businesses/userB/leads/lead1, { ..., enquiryDetails: 'A'.repeat(20000) })`.
10. **Invalid Enum / Value Poisoning**: `updateDoc(/businesses/userB/leads/lead1, { status: 'VIP_ADMIN', updatedAt: serverTimestamp() })`.
11. **Backdated Timestamp Spoofing**: `setDoc(/businesses/userB/leads/lead1, { ..., createdAt: new Date('2020-01-01') })`.
12. **Immortal Field Mutation**: `updateDoc(/businesses/userB/leads/lead1, { ownerId: 'userA', updatedAt: serverTimestamp() })`.
