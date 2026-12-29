import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type {
  AuditLogEntry,
  AuthSessionState,
  ClanEvent,
  ClanMyMapConfig,
  ClanProfileSettings,
  ClanUnit,
  DashboardRoleConfig,
  EventComment,
  MapLocationItem,
  Proposal,
  RevisionEntry,
  RoleId,
  UserRoleDirectoryEntry,
} from '../types/genealogy';
import { buildClanProfileFirestorePayload } from './clanProfile';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  CLAN_FIRESTORE_ID,
  getFirebaseServices,
  handleFirestoreError,
  OperationType,
} from './firebaseClient';

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128) || 'item_id';
}

export async function loadOrBootstrapUserRole(
  user: User
): Promise<AuthSessionState> {
  const { db } = getFirebaseServices();
  const roleRef = doc(db, 'userRoles', user.uid);
  const path = `userRoles/${user.uid}`;

  try {
    const snap = await getDoc(roleRef);
    const isBootstrap =
      Boolean(user.emailVerified) && user.email === BOOTSTRAP_ADMIN_EMAIL;

    if (!snap.exists()) {
      const initialRole: RoleId = isBootstrap ? 'super_admin' : 'member';
      await setDoc(roleRef, {
        uid: user.uid,
        email: (user.email || '').slice(0, 200),
        displayName: (user.displayName || user.email || 'Thành viên').slice(0, 160),
        role: initialRole,
        branchScope: '',
        linkedUnitUid: '',
        revoked: false,
        sessionNonce: 1,
        assignedByUid: isBootstrap ? user.uid : 'self_registration',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return {
        status: 'authenticated',
        uid: user.uid,
        email: user.email,
        displayName: user.displayName || user.email || 'Thành viên',
        emailVerified: user.emailVerified,
        role: initialRole,
        branchScope: '',
        linkedUnitUid: '',
        revoked: false,
        sessionNonce: 1,
      };
    }

    const data = snap.data() as Partial<UserRoleDirectoryEntry>;
    const revoked = Boolean(data.revoked);
    if (revoked) {
      return {
        status: 'revoked',
        uid: user.uid,
        email: user.email,
        displayName: data.displayName || user.displayName || 'Tài khoản bị thu hồi',
        emailVerified: user.emailVerified,
        role: 'guest',
        branchScope: '',
        revoked: true,
        sessionNonce: data.sessionNonce || 1,
      };
    }

    const effectiveRole: RoleId = isBootstrap
      ? (data.role as RoleId) || 'super_admin'
      : (data.role as RoleId) || 'member';

    return {
      status: 'authenticated',
      uid: user.uid,
      email: user.email,
      displayName: data.displayName || user.displayName || user.email || 'Thành viên',
      emailVerified: user.emailVerified,
      role: effectiveRole,
      branchScope: data.branchScope || '',
      linkedUnitUid: data.linkedUnitUid || '',
      revoked: false,
      sessionNonce: data.sessionNonce || 1,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeToDashboardConfig(
  onConfig: (config: DashboardRoleConfig | null) => void
): Unsubscribe {
  const { db } = getFirebaseServices();
  const path = `clans/${CLAN_FIRESTORE_ID}/dashboardConfig/global`;
  const configRef = doc(db, 'clans', CLAN_FIRESTORE_ID, 'dashboardConfig', 'global');
  return onSnapshot(
    configRef,
    (snap) => {
      if (snap.exists()) {
        onConfig(snap.data() as DashboardRoleConfig);
      } else {
        onConfig(null);
      }
    },
    (error) => {
      // Public fallback silently keeps default layout if offline/unseeded
      if (error.message.includes('offline')) {
        onConfig(null);
        return;
      }
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function saveDashboardConfigToFirestore(
  config: DashboardRoleConfig,
  adminUid: string
): Promise<void> {
  const { db } = getFirebaseServices();
  const path = `clans/${CLAN_FIRESTORE_ID}/dashboardConfig/global`;
  try {
    const configRef = doc(db, 'clans', CLAN_FIRESTORE_ID, 'dashboardConfig', 'global');
    await setDoc(configRef, {
      configId: 'global',
      defaultMode: config.defaultMode,
      widgets: config.widgets.slice(0, 20),
      p0Roles: config.accessMatrix.p0Roles.slice(0, 10),
      p1Roles: config.accessMatrix.p1Roles.slice(0, 10),
      p2Roles: config.accessMatrix.p2Roles.slice(0, 10),
      updatedAt: new Date().toISOString(),
      updatedByUid: adminUid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToClanProfile(
  onProfile: (profile: ClanProfileSettings | null) => void
): Unsubscribe {
  const { db } = getFirebaseServices();
  const path = `clans/${CLAN_FIRESTORE_ID}/clanSettings/global`;
  const ref = doc(db, 'clans', CLAN_FIRESTORE_ID, 'clanSettings', 'global');
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        onProfile(snap.data() as ClanProfileSettings);
      } else {
        onProfile(null);
      }
    },
    (error) => {
      // Public fallback silently keeps local/default clan profile if offline or rules not yet deployed
      if (
        error.message.includes('offline') ||
        error.message.toLowerCase().includes('permission')
      ) {
        onProfile(null);
        return;
      }
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function saveClanProfileToFirestore(
  profile: ClanProfileSettings,
  adminUid: string
): Promise<void> {
  const { db } = getFirebaseServices();
  const path = `clans/${CLAN_FIRESTORE_ID}/clanSettings/global`;
  try {
    const ref = doc(db, 'clans', CLAN_FIRESTORE_ID, 'clanSettings', 'global');
    await setDoc(ref, buildClanProfileFirestorePayload(profile, adminUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listUserRolesForAdmin(): Promise<UserRoleDirectoryEntry[]> {
  const { db } = getFirebaseServices();
  const path = 'userRoles';
  try {
    const snap = await getDocs(collection(db, 'userRoles'));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid || d.id),
        email: String(data.email || ''),
        displayName: String(data.displayName || ''),
        role: (data.role as RoleId) || 'member',
        branchScope: String(data.branchScope || ''),
        linkedUnitUid: data.linkedUnitUid ? String(data.linkedUnitUid) : '',
        revoked: Boolean(data.revoked),
        sessionNonce: Number(data.sessionNonce || 1),
        assignedByUid: data.assignedByUid ? String(data.assignedByUid) : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateUserRoleByAdmin(params: {
  targetUid: string;
  role: Exclude<RoleId, 'guest'>;
  branchScope: string;
  linkedUnitUid?: string;
  revoked: boolean;
  currentSessionNonce: number;
  adminUid: string;
  adminName: string;
  adminRole: RoleId;
}): Promise<void> {
  const { db } = getFirebaseServices();
  const path = `userRoles/${params.targetUid}`;
  try {
    const batch = writeBatch(db);
    const roleRef = doc(db, 'userRoles', params.targetUid);
    batch.update(roleRef, {
      role: params.role,
      branchScope: params.branchScope.slice(0, 64),
      linkedUnitUid: (params.linkedUnitUid || '').slice(0, 128),
      revoked: params.revoked,
      sessionNonce: params.revoked
        ? params.currentSessionNonce + 1
        : params.currentSessionNonce,
      assignedByUid: params.adminUid,
      updatedAt: serverTimestamp(),
    });

    const logId = sanitizeId(`aud_role_${Date.now()}`);
    const logRef = doc(db, 'clans', CLAN_FIRESTORE_ID, 'auditLogs', logId);
    batch.set(logRef, {
      id: logId,
      timestamp: new Date().toISOString(),
      actor: params.adminName.slice(0, 160),
      actorUid: params.adminUid,
      actorRole: params.adminRole,
      action: params.revoked ? 'REVOKE_USER_ACCESS' : 'ASSIGN_USER_ROLE',
      targetUid: params.targetUid,
      summary: params.revoked
        ? `Thu hồi quyền truy cập & tăng sessionNonce cho tài khoản ${params.targetUid}`
        : `Phân quyền ${params.role} (phạm vi: ${params.branchScope || 'toàn họ'}) cho ${params.targetUid}`,
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function migrateClanSeedToFirestore(params: {
  units: ClanUnit[];
  events: ClanEvent[];
  mapLocations: MapLocationItem[];
  adminUid: string;
  adminName: string;
  adminRole: RoleId;
  familyName: string;
}): Promise<{ migratedUnits: number }> {
  const { db } = getFirebaseServices();
  const clanPath = `clans/${CLAN_FIRESTORE_ID}`;
  try {
    const now = new Date().toISOString();
    const totalPersons = params.units.reduce(
      (sum, u) => sum + 1 + u.wives.length + u.daughters.length,
      0
    );
    const branchCount = new Set(params.units.map((u) => u.branchId)).size;
    const maxGen = params.units.reduce((m, u) => Math.max(m, u.generation), 0);

    await setDoc(doc(db, 'clans', CLAN_FIRESTORE_ID), {
      clanId: CLAN_FIRESTORE_ID,
      familyName: params.familyName.slice(0, 160),
      originNote: 'Dữ liệu khởi tạo từ tệp gia phả gốc 152 cụm Đỗ Tự Huy.',
      totalUnits: params.units.length,
      totalPersons,
      totalBranches: branchCount,
      maxGeneration: maxGen,
      seededFromFile: true,
      updatedAt: now,
      updatedByUid: params.adminUid,
    });

    // Batch write in chunks of 180 units (360 docs: public + private) <= 500 Firestore limit
    const CHUNK_SIZE = 180;
    for (let i = 0; i < params.units.length; i += CHUNK_SIZE) {
      const chunk = params.units.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const u of chunk) {
        const uid = sanitizeId(u.uid);
        const pubRef = doc(db, 'clans', CLAN_FIRESTORE_ID, 'membersPublic', uid);
        batch.set(pubRef, {
          uid,
          paperId: (u.paperId || '').slice(0, 64),
          parentUid: u.parentUid ? sanitizeId(u.parentUid) : null,
          generation: u.generation,
          generationLabel: (u.generationLabel || '').slice(0, 64),
          branchId: (u.branchId || 'chi_goc').slice(0, 64),
          branchName: (u.branchName || '').slice(0, 120),
          displayName: `${u.husband.title} ${u.husband.name}`.trim().slice(0, 160),
          deceased: Boolean(u.husband.deceased),
          hometown: (u.hometown || '').slice(0, 200),
          lunarDeathDate: (u.lunarDeathDate || '').slice(0, 64),
          sourceName: (u.sourceName || '').slice(0, 200),
          verifiedBy: (u.verifiedBy || '').slice(0, 160),
          publicVisible: true,
          version: u.version || 1,
          updatedAt: now,
          updatedByUid: params.adminUid,
        });

        const privRef = doc(db, 'clans', CLAN_FIRESTORE_ID, 'membersPrivate', uid);
        batch.set(privRef, {
          unitUid: uid,
          branchId: (u.branchId || 'chi_goc').slice(0, 64),
          ownerUid: params.adminUid,
          solarBirthDate: (u.solarBirthDate || '').slice(0, 64),
          lunarBirthDate: (u.lunarBirthDate || '').slice(0, 64),
          residenceArea: (u.residenceArea || '').slice(0, 240),
          occupation: (u.occupation || '').slice(0, 160),
          biography: (u.biography || '').slice(0, 4000),
          phone: (u.contactChannels?.phone || '').slice(0, 32),
          email: (u.contactChannels?.email || '').slice(0, 160),
          gravesiteNote: (u.gravesiteNote || '').slice(0, 400),
          version: u.version || 1,
          updatedAt: now,
          updatedByUid: params.adminUid,
        });
      }
      await batch.commit();
    }

    const logId = sanitizeId(`aud_seed_${Date.now()}`);
    await setDoc(doc(db, 'clans', CLAN_FIRESTORE_ID, 'auditLogs', logId), {
      id: logId,
      timestamp: now,
      actor: params.adminName.slice(0, 160),
      actorUid: params.adminUid,
      actorRole: params.adminRole,
      action: 'MIGRATE_SEED_FIRESTORE',
      targetUid: CLAN_FIRESTORE_ID,
      summary: `Di trú an toàn ${params.units.length} cụm hồ sơ (tách P0/P1 công khai và P2 PII riêng tư) lên Cloud Firestore.`,
    });

    return { migratedUnits: params.units.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, clanPath);
  }
}

export async function submitProposalToFirestore(
  proposal: Proposal,
  uid: string
): Promise<void> {
  const { db } = getFirebaseServices();
  const proposalId = sanitizeId(proposal.id);
  const path = `clans/${CLAN_FIRESTORE_ID}/proposals/${proposalId}`;
  try {
    await setDoc(doc(db, 'clans', CLAN_FIRESTORE_ID, 'proposals', proposalId), {
      id: proposalId,
      type: proposal.type,
      targetUnitUid: sanitizeId(proposal.targetUnitUid),
      targetDisplayName: proposal.targetDisplayName.slice(0, 160),
      branchId: (proposal.branchId || 'chi_goc').slice(0, 64),
      isUrgent: Boolean(proposal.isUrgent),
      submittedBy: proposal.submittedBy.slice(0, 160),
      submittedUid: uid,
      submittedRole: proposal.submittedRole,
      submittedAt: proposal.submittedAt,
      reason: proposal.reason.slice(0, 1000),
      sourceEvidence: (proposal.sourceEvidence || '').slice(0, 500),
      baseVersion: 1,
      beforeSnapshot: proposal.beforeSnapshot || {},
      afterSnapshot: proposal.afterSnapshot || {},
      status: 'pending',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function reviewProposalWithBatch(params: {
  proposal: Proposal;
  decision: 'approved' | 'rejected' | 'needs_info';
  reviewNote: string;
  reviewerUid: string;
  reviewerName: string;
  reviewerRole: RoleId;
  revisionEntry?: RevisionEntry;
  auditEntry: AuditLogEntry;
  updatedUnit?: ClanUnit;
}): Promise<void> {
  const { db } = getFirebaseServices();
  const propId = sanitizeId(params.proposal.id);
  const path = `clans/${CLAN_FIRESTORE_ID}/proposals/${propId}`;

  try {
    const batch = writeBatch(db);
    const now = new Date().toISOString();

    const propRef = doc(db, 'clans', CLAN_FIRESTORE_ID, 'proposals', propId);
    batch.update(propRef, {
      status: params.decision,
      reviewedBy: params.reviewerName.slice(0, 160),
      reviewedUid: params.reviewerUid,
      reviewedAt: now,
      reviewNote: params.reviewNote.slice(0, 1000),
    });

    if (params.decision === 'approved' && params.updatedUnit) {
      const uid = sanitizeId(params.updatedUnit.uid);
      const nextVer = params.updatedUnit.version || 2;
      batch.set(
        doc(db, 'clans', CLAN_FIRESTORE_ID, 'membersPublic', uid),
        {
          uid,
          paperId: (params.updatedUnit.paperId || '').slice(0, 64),
          parentUid: params.updatedUnit.parentUid
            ? sanitizeId(params.updatedUnit.parentUid)
            : null,
          generation: params.updatedUnit.generation,
          generationLabel: (params.updatedUnit.generationLabel || '').slice(0, 64),
          branchId: (params.updatedUnit.branchId || 'chi_goc').slice(0, 64),
          branchName: (params.updatedUnit.branchName || '').slice(0, 120),
          displayName: `${params.updatedUnit.husband.title} ${params.updatedUnit.husband.name}`
            .trim()
            .slice(0, 160),
          deceased: Boolean(params.updatedUnit.husband.deceased),
          hometown: (params.updatedUnit.hometown || '').slice(0, 200),
          lunarDeathDate: (params.updatedUnit.lunarDeathDate || '').slice(0, 64),
          sourceName: (params.updatedUnit.sourceName || '').slice(0, 200),
          verifiedBy: params.reviewerName.slice(0, 160),
          publicVisible: true,
          version: nextVer,
          updatedAt: now,
          updatedByUid: params.reviewerUid,
        },
        { merge: true }
      );
    }

    if (params.revisionEntry) {
      const revId = sanitizeId(params.revisionEntry.id);
      batch.set(doc(db, 'clans', CLAN_FIRESTORE_ID, 'revisions', revId), {
        id: revId,
        entityType: params.revisionEntry.entityType,
        entityId: sanitizeId(params.revisionEntry.entityId),
        branchId: params.revisionEntry.branchId.slice(0, 64),
        version: params.revisionEntry.version,
        beforeSnapshot: params.revisionEntry.beforeSnapshot,
        afterSnapshot: params.revisionEntry.afterSnapshot,
        changedBy: params.reviewerName.slice(0, 160),
        changedUid: params.reviewerUid,
        changedAt: now,
        reason: (params.revisionEntry.reason || '').slice(0, 500),
      });
    }

    const audId = sanitizeId(params.auditEntry.id);
    batch.set(doc(db, 'clans', CLAN_FIRESTORE_ID, 'auditLogs', audId), {
      id: audId,
      timestamp: now,
      actor: params.reviewerName.slice(0, 160),
      actorUid: params.reviewerUid,
      actorRole: params.reviewerRole,
      action: params.auditEntry.action.slice(0, 64),
      targetUid: sanitizeId(params.auditEntry.targetUid),
      summary: params.auditEntry.summary.slice(0, 600),
      beforeValue: (params.auditEntry.beforeValue || '').slice(0, 4000),
      afterValue: (params.auditEntry.afterValue || '').slice(0, 4000),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function recordBankTopupToFirestore(params: {
  txId: string;
  ownerUid: string;
  contributorName: string;
  kind: 'topup_bank' | 'fund_pledge';
  amountVnd: number;
  referenceCode: string;
}): Promise<void> {
  const { db } = getFirebaseServices();
  const id = sanitizeId(params.txId);
  const path = `clans/${CLAN_FIRESTORE_ID}/fundTransactions/${id}`;
  try {
    await setDoc(doc(db, 'clans', CLAN_FIRESTORE_ID, 'fundTransactions', id), {
      id,
      ownerUid: params.ownerUid,
      contributorName: params.contributorName.slice(0, 160),
      kind: params.kind,
      amountVnd: params.amountVnd,
      virtualPoints: 0,
      referenceCode: params.referenceCode.slice(0, 64),
      status: 'awaiting_reconciliation',
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function reconcileFundTxInFirestore(params: {
  txId: string;
  status: 'confirmed' | 'rejected';
  adminUid: string;
  adminName: string;
  adminRole: RoleId;
  summary: string;
}): Promise<void> {
  const { db } = getFirebaseServices();
  const id = sanitizeId(params.txId);
  const path = `clans/${CLAN_FIRESTORE_ID}/fundTransactions/${id}`;
  try {
    const batch = writeBatch(db);
    const now = new Date().toISOString();
    batch.update(doc(db, 'clans', CLAN_FIRESTORE_ID, 'fundTransactions', id), {
      status: params.status,
      reconciledByUid: params.adminUid,
      reconciledAt: now,
    });
    const logId = sanitizeId(`aud_fund_${Date.now()}`);
    batch.set(doc(db, 'clans', CLAN_FIRESTORE_ID, 'auditLogs', logId), {
      id: logId,
      timestamp: now,
      actor: params.adminName.slice(0, 160),
      actorUid: params.adminUid,
      actorRole: params.adminRole,
      action: params.status === 'confirmed' ? 'RECONCILE_FUND_CONFIRMED' : 'RECONCILE_FUND_REJECTED',
      targetUid: id,
      summary: params.summary.slice(0, 600),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchPublicEventsFromFirestore(): Promise<ClanEvent[]> {
  const { db } = getFirebaseServices();
  const path = `clans/${CLAN_FIRESTORE_ID}/events`;
  try {
    const q = query(
      collection(db, 'clans', CLAN_FIRESTORE_ID, 'events'),
      where('visibility', '==', 'public')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ClanEvent);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createEventCommentInFirestore(
  comment: EventComment
): Promise<void> {
  const { db } = getFirebaseServices();
  const eventId = sanitizeId(comment.eventId);
  const commentId = sanitizeId(comment.id);
  const path = `clans/${CLAN_FIRESTORE_ID}/events/${eventId}/comments/${commentId}`;
  try {
    await setDoc(
      doc(db, 'clans', CLAN_FIRESTORE_ID, 'events', eventId, 'comments', commentId),
      {
        id: commentId,
        eventId,
        authorUid: comment.authorUid,
        authorName: comment.authorName.slice(0, 160),
        content: comment.content.slice(0, 600),
        moderationStatus: 'pending',
        createdAt: comment.createdAt,
      }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTributeModerationInFirestore(
  tributeId: string,
  status: 'approved' | 'hidden'
): Promise<void> {
  const { db } = getFirebaseServices();
  const id = sanitizeId(tributeId);
  const path = `clans/${CLAN_FIRESTORE_ID}/tributes/${id}`;
  try {
    await updateDoc(doc(db, 'clans', CLAN_FIRESTORE_ID, 'tributes', id), {
      moderationStatus: status,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveMapLocationToFirestore(params: {
  location: MapLocationItem;
  actorUid: string;
  actorRole: RoleId;
}): Promise<void> {
  const { db } = getFirebaseServices();
  const id = sanitizeId(params.location.id);
  const path = `clans/${CLAN_FIRESTORE_ID}/mapLocations/${id}`;
  const isPrivileged =
    params.actorRole === 'super_admin' ||
    params.actorRole === 'clan_admin' ||
    params.actorRole === 'branch_admin';

  const safeStatus = isPrivileged
    ? params.location.verificationStatus
    : params.location.verificationStatus === 'draft'
    ? 'draft'
    : 'pending_review';

  try {
    await setDoc(doc(db, 'clans', CLAN_FIRESTORE_ID, 'mapLocations', id), {
      id,
      layer: params.location.layer,
      kind: params.location.locationType || 'residence',
      title: params.location.title.slice(0, 160),
      branchId: (params.location.branchId || 'all').slice(0, 64),
      branchScope: (params.location.branchScope || 'Toàn dòng họ').slice(0, 120),
      ...(typeof params.location.generation === 'number'
        ? { generation: params.location.generation }
        : {}),
      ...(params.location.provinceName
        ? { provinceName: params.location.provinceName.slice(0, 120) }
        : {}),
      ...(params.location.districtName
        ? { districtName: params.location.districtName.slice(0, 120) }
        : {}),
      ...(params.location.wardName
        ? { wardName: params.location.wardName.slice(0, 120) }
        : {}),
      areaLabel: (params.location.areaLabel || '').slice(0, 240),
      ...(params.location.address ? { address: params.location.address.slice(0, 240) } : {}),
      ...(params.location.historicalPlaceName
        ? { historicalPlaceName: params.location.historicalPlaceName.slice(0, 200) }
        : {}),
      ...(params.location.currentPlaceName
        ? { currentPlaceName: params.location.currentPlaceName.slice(0, 200) }
        : {}),
      ...(params.location.validFrom ? { validFrom: params.location.validFrom.slice(0, 64) } : {}),
      ...(params.location.validTo ? { validTo: params.location.validTo.slice(0, 64) } : {}),
      geometryType: params.location.geometryType || 'Point',
      ...(typeof params.location.lat === 'number' ? { lat: params.location.lat } : {}),
      ...(typeof params.location.lng === 'number' ? { lng: params.location.lng } : {}),
      ...(params.location.fromArea ? { fromArea: params.location.fromArea.slice(0, 200) } : {}),
      ...(typeof params.location.fromLat === 'number' ? { fromLat: params.location.fromLat } : {}),
      ...(typeof params.location.fromLng === 'number' ? { fromLng: params.location.fromLng } : {}),
      ...(params.location.migrationPeriod
        ? { migrationPeriod: params.location.migrationPeriod.slice(0, 120) }
        : {}),
      ...(params.location.migrationReason
        ? { migrationReason: params.location.migrationReason.slice(0, 400) }
        : {}),
      ...(params.location.cemeteryName
        ? { cemeteryName: params.location.cemeteryName.slice(0, 160) }
        : {}),
      ...(params.location.localPlot?.plotCode
        ? { plotCode: params.location.localPlot.plotCode.slice(0, 64) }
        : {}),
      ...(params.location.burialDate ? { burialDate: params.location.burialDate.slice(0, 64) } : {}),
      ...(params.location.caretakerName
        ? { caretakerName: params.location.caretakerName.slice(0, 160) }
        : {}),
      lastMileDirection: (params.location.lastMileDirection || '').slice(0, 500),
      ...(params.location.sourceEvidence
        ? { sourceEvidence: params.location.sourceEvidence.slice(0, 400) }
        : {}),
      ...(params.location.linkedUnitUid
        ? { linkedUnitUid: sanitizeId(params.location.linkedUnitUid) }
        : {}),
      privacy: params.location.privacy,
      precision: params.location.precision || 'province_approx',
      submittedUid: params.location.submittedUid || params.actorUid,
      ...(isPrivileged ? { reviewedUid: params.actorUid } : {}),
      verificationStatus: safeStatus,
      version: params.location.version || 1,
      updatedAt: params.location.updatedAt || new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveMyMapConfigToFirestore(
  config: ClanMyMapConfig,
  adminUid: string
): Promise<void> {
  const { db } = getFirebaseServices();
  const id = sanitizeId(config.id);
  const path = `clans/${CLAN_FIRESTORE_ID}/myMapConfigs/${id}`;
  try {
    await setDoc(doc(db, 'clans', CLAN_FIRESTORE_ID, 'myMapConfigs', id), {
      id,
      label: config.label.slice(0, 160),
      branchId: config.branchId.slice(0, 64),
      branchName: config.branchName.slice(0, 120),
      mapId: config.mapId.slice(0, 80),
      visibility: config.visibility,
      layersIncluded: config.layersIncluded.slice(0, 10),
      description: (config.description || '').slice(0, 500),
      updatedAt: new Date().toISOString(),
      updatedByUid: adminUid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listMyMapConfigsFromFirestore(): Promise<ClanMyMapConfig[]> {
  const { db } = getFirebaseServices();
  const path = `clans/${CLAN_FIRESTORE_ID}/myMapConfigs`;
  try {
    const snap = await getDocs(collection(db, 'clans', CLAN_FIRESTORE_ID, 'myMapConfigs'));
    return snap.docs.map((d) => d.data() as ClanMyMapConfig);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
