# Security Specification — ONG Projeto Amor no Coração (Firestore)

## Phase 0: Data Invariants & Isolation Strategy

1. **PII Isolation (Split Collection)**:
   - `aid_requests/{requestId}` stores sensitive PII (`address`, `phone`, `weightKg`, `amputationTime`, `diaperSize`, `orthopedicSize`). Public `get` and `list` are strictly **DENIED**; only verified admins (`isAdmin()`) can read, update, or delete.
   - `aid_request_documents/{requestId}` stores RG (frente) and medical prescription images (`imageDataUrl <= 650000`). Public `get`, `list`, `update`, and `delete` are strictly **DENIED**; `create` requires `existsAfter(/databases/$(database)/documents/aid_requests/$(requestId))` atomically.
   - `aid_tracking/{protocolId}` stores **zero PII** (`requestId`, `protocol`, `categoryId`, `categoryLabel`, `fullName`, `fullNameNormalized`, `status`, `triageNotes`, `hasDocumentPhoto`, `createdAt`, `updatedAt`) so citizens can submit and track by protocol or full name without Google login.
2. **Creation Invariants**:
   - Every new `aid_requests` and `aid_tracking` document MUST start with `status == 'recebido'`.
   - `createdAt` and `updatedAt` MUST equal `request.time`.
   - Creating `/aid_requests/{requestId}` MUST atomically create `/aid_tracking/{protocol}` in the same batch (`existsAfter`).
3. **Update & Terminal State Invariants**:
   - Only `isAdmin()` may update `status` and `triageNotes` (plus `updatedAt == request.time`).
   - Immutable fields (`id`, `protocol`, `requestId`, `createdAt`) cannot change after creation.
4. **Path Hardening & Bounded Strings**:
   - Every document ID path param (`requestId`, `protocolId`, `uid`) is validated with `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
   - Every string field has explicit `.size()` bounds.

## The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. Public `get` or `list` on `/aid_requests` without admin credentials.
2. Public `get` or `list` on `/aid_request_documents` without admin credentials.
3. Creating `/aid_requests/{id}` with `status: 'aprovado'` or `'entregue'` instead of `'recebido'`.
4. Creating `/aid_requests/{id}` with a ghost/shadow field (`isAdmin: true` or `verified: true`).
5. Creating `/aid_requests/{id}` with forged client timestamp (`createdAt != request.time`).
6. Creating `/aid_requests/{id}` without the matching atomic `/aid_tracking/{protocol}` document (`existsAfter` check fails).
7. Creating `/aid_request_documents/{id}` as an orphaned file without a parent `/aid_requests/{id}` document.
8. Creating `/aid_requests/{id}` with an invalid categoryId (`"helicoptero"`).
9. Creating `/aid_requests/{id}` with oversized `fullName` (> 120 chars) or `imageDataUrl` (> 650,000 chars).
10. Updating `/aid_tracking/{protocol}` as an unauthenticated user or attempting to alter `protocol` or `createdAt`.
11. Injecting malformed document ID with path traversal or > 128 chars (`"../../admins/x"`).
12. Spoofing admin role by writing to `/admins/{uid}` from the client SDK.
