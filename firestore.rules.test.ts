/**
 * Firestore Security Rules Test Specification (Dirty Dozen Adversarial Suite)
 * Verifies all 12 adversarial payloads from security_spec.md are denied by firestore.rules.
 */

export interface AdversarialCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  actorUid: string | null;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: readonly AdversarialCase[] = [
  {
    id: 1,
    name: 'Cross-User PII Read',
    operation: 'get',
    path: '/users/userA',
    actorUid: 'userB',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'User Collection Enumeration',
    operation: 'list',
    path: '/users',
    actorUid: 'userA',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified Email Write',
    operation: 'create',
    path: '/users/userA',
    actorUid: 'userA',
    emailVerified: false,
    payload: { ownerId: 'userA', displayName: 'Unverified' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Identity Spoofing on Subject Create',
    operation: 'create',
    path: '/users/userA/subjects/sub_1',
    actorUid: 'userA',
    emailVerified: true,
    payload: { ownerId: 'userB', name: 'Spoofed', description: '' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow Field Injection (isAdmin)',
    operation: 'create',
    path: '/users/userA',
    actorUid: 'userA',
    emailVerified: true,
    payload: { ownerId: 'userA', displayName: 'Alice', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Path Variable ID Poisoning',
    operation: 'create',
    path: '/users/userA/subjects/' + 'a'.repeat(200),
    actorUid: 'userA',
    emailVerified: true,
    payload: { ownerId: 'userA', name: 'Bad ID', description: '' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Orphan Topic Creation (Missing Subject)',
    operation: 'create',
    path: '/users/userA/topics/top_orphan',
    actorUid: 'userA',
    emailVerified: true,
    payload: { ownerId: 'userA', subjectId: 'sub_missing', name: 'Orphan', description: '' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Orphan Question Creation (Missing Topic)',
    operation: 'create',
    path: '/users/userA/questions/q_orphan',
    actorUid: 'userA',
    emailVerified: true,
    payload: { ownerId: 'userA', topicId: 'top_missing', content: 'Q?' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client Timestamp Forgery',
    operation: 'create',
    path: '/users/userA/subjects/sub_forged',
    actorUid: 'userA',
    emailVerified: true,
    payload: {
      ownerId: 'userA',
      name: 'Forged Time',
      description: '',
      createdAt: '2020-01-01T00:00:00.000Z',
      updatedAt: '2020-01-01T00:00:00.000Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Immutable Field Mutation (ownerId / createdAt)',
    operation: 'update',
    path: '/users/userA/subjects/sub_1',
    actorUid: 'userA',
    emailVerified: true,
    payload: { ownerId: 'userC', name: 'Mutated' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Session Tampering (Terminal State Lock)',
    operation: 'update',
    path: '/users/userA/sessions/ses_1',
    actorUid: 'userA',
    emailVerified: true,
    payload: { accuracy: 100, xpEarned: 999999 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Value & Size Poisoning',
    operation: 'update',
    path: '/users/userA',
    actorUid: 'userA',
    emailVerified: true,
    payload: { displayName: 'x'.repeat(120), xp: -500 },
    expected: 'PERMISSION_DENIED',
  },
] as const;
