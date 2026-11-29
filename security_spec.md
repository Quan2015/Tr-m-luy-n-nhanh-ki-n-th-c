# Security Specification — Trạm Luyện Nhanh Kiến Thức (Firestore)

## 1. Data Invariants

1. **Strict Ownership & PII Isolation**: Every user document (`/users/{userId}`) and all subcollections (`subjects`, `topics`, `questions`, `sessions`) are strictly private to the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`). No user can read, list, write, or delete another user's data.
2. **Master Gate**: No subcollection document (`subjects`, `topics`, `questions`, `sessions`) may be accessed or written unless the parent `/users/{userId}` document exists.
3. **Relational Integrity**:
   - A `TopicDoc` cannot be created unless its referenced `subjectId` exists under `/users/{userId}/subjects/{subjectId}`.
   - A `QuestionDoc` cannot be created unless its referenced `topicId` exists under `/users/{userId}/topics/{topicId}`.
4. **Immutability**: `ownerId` and `createdAt` can never be modified after creation. `SessionDoc` records are strictly append-only (updates are forbidden).
5. **Temporal Integrity**: `createdAt` on create and `updatedAt` on create/update must strictly equal `request.time`.
6. **Bounded Payloads**: Every string, array, and map field enforces explicit `.size()` boundaries and regex ID validation (`^[a-zA-Z0-9_\-]+$`, max 128 chars).

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)

1. **Cross-User PII Read**: Authenticated User B performs `get` on `/users/userA`.
2. **User Collection Enumeration**: Authenticated User A performs `list` on `/users`.
3. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create `/users/{uid}`.
4. **Identity Spoofing on Create**: User A creates `/users/userA/subjects/sub1` with `ownerId: "userB"`.
5. **Shadow Field Injection**: User A creates `/users/userA` with an extra unauthorized field `{ "isAdmin": true }`.
6. **ID Poisoning**: User A attempts to create `/users/userA/subjects/` with a 500-character or special-character document ID (`"../../admin"`).
7. **Orphan Topic Creation**: User A creates `/users/userA/topics/top1` referencing a non-existent `subjectId: "sub_does_not_exist"`.
8. **Orphan Question Creation**: User A creates `/users/userA/questions/q1` referencing a non-existent `topicId: "top_does_not_exist"`.
9. **Client Timestamp Forgery**: User A creates `/users/userA/subjects/sub1` with a forged past timestamp instead of `serverTimestamp()` (`request.time`).
10. **Immutable Field Mutation**: User A updates `/users/userA/subjects/sub1` attempting to modify `createdAt` or `ownerId`.
11. **Session Tampering (Terminal State Lock)**: User A attempts to `update` an already-completed `/users/userA/sessions/ses1` to raise `accuracy` from 50 to 100.
12. **Value & Size Poisoning**: User A updates `/users/userA` with `displayName` exceeding 40 chars or `xp: -999` or `conqueredTopicIds` array exceeding 200 elements.
