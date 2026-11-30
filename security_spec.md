# Security Specification — SiPanitia Ujian Firestore

## 1. Data Invariants
1. Every workspace document at `/workspaces/{workspaceId}` MUST have `ownerId == request.auth.uid` on creation and preserve `ownerId` immutably on update.
2. Every subcollection document (`committee`, `supervisors`, `rooms`, `students`, `schedules`, `certificates`) under `/workspaces/{workspaceId}` MUST reference an existing parent workspace whose `ownerId == request.auth.uid` (Master Gate) AND store `ownerId == request.auth.uid` matching the parent.
3. All document IDs (`workspaceId`, `memberId`, `supervisorId`, `roomId`, `studentId`, `scheduleId`, `certificateId`, `userId`) MUST match `^[a-zA-Z0-9_\-]+$` and stay `<= 128` characters.
4. All writes require a verified Firebase Auth user (`request.auth != null && request.auth.token.email_verified == true`), and `createdAt` / `updatedAt` MUST match `request.time`.
5. No client may read or list another user's workspace or subcollection documents unless authenticated as the bootstrapped verified admin (`imamarifin55@admin.smp.belajar.id`).
6. Clients CANNOT write to `/admins/{userId}` (prevents self-assigned admin escalation).

## 2. Adversarial "Dirty Dozen" Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated Write**: Create `/workspaces/uid123` with `request.auth == null`.
2. **Unverified Email Spoof**: Write as `imamarifin55@admin.smp.belajar.id` with `email_verified: false`.
3. **Owner Spoofing**: Authenticated user `uidA` creates `/workspaces/uidA` with `ownerId: "uidB"`.
4. **Shadow Field Injection**: Update `/workspaces/uidA` adding extra field `isAdmin: true` or `ghostField: 1`.
5. **Immutable Field Tampering**: Update `/workspaces/uidA` changing `ownerId` or `createdAt`.
6. **Fake Client Timestamp**: Create `/workspaces/uidA/students/stu_1` with client-forged `createdAt` instead of `request.time`.
7. **ID Poisoning**: Create `/workspaces/uidA/rooms/room$invalid..id` or a 300-char ID.
8. **Orphaned Subcollection Write**: Create `/workspaces/nonexistent/committee/com_1` without a parent `/workspaces/nonexistent` document.
9. **Cross-Tenant Subcollection Hijack**: User `uidB` attempts `get` or `create` on `/workspaces/uidA/students/stu_1`.
10. **Blanket List Scraping**: User `uidB` runs `collection(db, 'workspaces')` or `collection(db, 'workspaces/uidA/students')` without matching `ownerId == uidB`.
11. **Value/Size Poisoning**: Create student with 50KB `name` string or `gender: "INVALID"`, or `rombels` list exceeding 50 entries.
12. **Admin Privilege Escalation**: Authenticated user `uidA` tries `setDoc(doc(db, 'admins', 'uidA'), ...)`.
