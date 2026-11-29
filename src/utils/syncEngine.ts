import type {
  AuditLogEntry,
  ClanMyMapConfig,
  ClanUnit,
  MapLocationItem,
  OfflineQueueItem,
  RevisionEntry,
  RoleId,
} from '../types/genealogy';

const IDB_NAME = 'gia_pha_do_tu_huy_sync_v2';
const IDB_VERSION = 1;
const STORE_SNAPSHOTS = 'snapshots';
const STORE_OUTBOX = 'outbox';
const STORE_REVISIONS = 'revisions';

/**
 * Critical field groups that MUST NEVER be silently auto-overwritten on conflict
 * ("last-write-wins" is forbidden for bloodline, gravesite, sensitive GPS, and financial fields).
 */
export const CRITICAL_CONFLICT_FIELDS = [
  'parentUid',
  'generation',
  'branchId',
  'husband',
  'wives',
  'daughters',
  'lunarDeathDate',
  'gravesiteNote',
  'graveCoords',
  'birthCoords',
  'hometownCoords',
  'workplaceCoords',
  'migrationHistory',
  'lat',
  'lng',
  'verificationStatus',
  'privacy',
  'amountVnd',
  'status',
  'reconciledByUid',
] as const;

export interface LocalSyncSnapshot {
  uid: string;
  updatedAt: string;
  units: ClanUnit[];
  mapLocations?: MapLocationItem[];
  myMapConfigs?: ClanMyMapConfig[];
  offlineQueue: OfflineQueueItem[];
  revisions: RevisionEntry[];
}

const memoryFallback = new Map<string, unknown>();

function openSyncDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_SNAPSHOTS)) {
          db.createObjectStore(STORE_SNAPSHOTS, { keyPath: 'uid' });
        }
        if (!db.objectStoreNames.contains(STORE_OUTBOX)) {
          db.createObjectStore(STORE_OUTBOX, { keyPath: 'uid' });
        }
        if (!db.objectStoreNames.contains(STORE_REVISIONS)) {
          db.createObjectStore(STORE_REVISIONS, { keyPath: 'uid' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveLocalSyncSnapshot(snapshot: LocalSyncSnapshot): Promise<void> {
  const key = `snapshot:${snapshot.uid}`;
  memoryFallback.set(key, snapshot);
  const db = await openSyncDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction([STORE_SNAPSHOTS], 'readwrite');
    tx.objectStore(STORE_SNAPSHOTS).put(snapshot);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function loadLocalSyncSnapshot(uid: string): Promise<LocalSyncSnapshot | null> {
  const key = `snapshot:${uid}`;
  const db = await openSyncDb();
  if (!db) {
    return (memoryFallback.get(key) as LocalSyncSnapshot) || null;
  }
  return new Promise((resolve) => {
    const tx = db.transaction([STORE_SNAPSHOTS], 'readonly');
    const req = tx.objectStore(STORE_SNAPSHOTS).get(uid);
    req.onsuccess = () => resolve((req.result as LocalSyncSnapshot) || null);
    req.onerror = () => resolve((memoryFallback.get(key) as LocalSyncSnapshot) || null);
  });
}

/**
 * Purges cached PII / user-scoped data from IndexedDB & memory fallback when signing out
 * or when account permissions are revoked.
 */
export async function purgeSensitiveLocalCache(uid?: string | null): Promise<void> {
  if (uid) {
    memoryFallback.delete(`snapshot:${uid}`);
  } else {
    memoryFallback.clear();
  }
  const db = await openSyncDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction([STORE_SNAPSHOTS, STORE_OUTBOX, STORE_REVISIONS], 'readwrite');
    if (uid) {
      tx.objectStore(STORE_SNAPSHOTS).delete(uid);
      tx.objectStore(STORE_OUTBOX).delete(uid);
      tx.objectStore(STORE_REVISIONS).delete(uid);
    } else {
      tx.objectStore(STORE_SNAPSHOTS).clear();
      tx.objectStore(STORE_OUTBOX).clear();
      tx.objectStore(STORE_REVISIONS).clear();
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export function detectFieldConflicts(
  localPatch: Record<string, unknown>,
  serverSnapshot: Record<string, unknown>,
  baseVersion: number,
  serverVersion: number
): {
  hasConflict: boolean;
  conflictingFields: string[];
  criticalFieldsHit: string[];
  reason?: string;
} {
  if (serverVersion <= baseVersion) {
    return { hasConflict: false, conflictingFields: [], criticalFieldsHit: [] };
  }

  const conflictingFields: string[] = [];
  const criticalFieldsHit: string[] = [];

  for (const key of Object.keys(localPatch)) {
    const localVal = JSON.stringify(localPatch[key]);
    const serverVal = JSON.stringify(serverSnapshot[key]);
    if (localVal !== serverVal) {
      conflictingFields.push(key);
      if ((CRITICAL_CONFLICT_FIELDS as readonly string[]).includes(key)) {
        criticalFieldsHit.push(key);
      }
    }
  }

  if (conflictingFields.length === 0) {
    return { hasConflict: false, conflictingFields: [], criticalFieldsHit: [] };
  }

  const reason =
    criticalFieldsHit.length > 0
      ? `Phát hiện xung đột ở dữ liệu trọng yếu (${criticalFieldsHit.join(', ')}) giữa phiên bản máy (${baseVersion}) và máy chủ (${serverVersion}). Hệ thống tạm dừng ghi đè tự động để bạn đối chiếu.`
      : `Dữ liệu trên máy chủ đã cập nhật lên phiên bản ${serverVersion} trong lúc thiết bị ngoại tuyến (bản gốc ${baseVersion}). Vui lòng chọn giá trị giữ lại.`;

  return {
    hasConflict: true,
    conflictingFields,
    criticalFieldsHit,
    reason,
  };
}

export interface OutboxSyncEvaluation {
  syncedIds: string[];
  conflictItems: OfflineQueueItem[];
  remainingQueue: OfflineQueueItem[];
}

export function evaluateOutboxAgainstServer(
  queue: OfflineQueueItem[],
  units: ClanUnit[],
  mapLocations: MapLocationItem[] = []
): OutboxSyncEvaluation {
  const syncedIds: string[] = [];
  const conflictItems: OfflineQueueItem[] = [];
  const remainingQueue: OfflineQueueItem[] = [];

  for (const item of queue) {
    if (item.status !== 'pending') {
      remainingQueue.push(item);
      continue;
    }

    if (
      (item.targetEntityType === 'map_location' || item.actionType === 'map_location') &&
      item.targetEntityId &&
      typeof item.baseVersion === 'number'
    ) {
      const serverLoc = mapLocations.find((m) => m.id === item.targetEntityId);
      const serverVersion = serverLoc?.version ?? 1;
      const payloadRecord = (item.payload && typeof item.payload === 'object'
        ? (item.payload as Record<string, unknown>)
        : {}) as Record<string, unknown>;
      const localPatch =
        item.conflictLocalSnapshot ||
        (payloadRecord.afterSnapshot as Record<string, unknown>) ||
        payloadRecord;

      if (serverLoc && serverVersion > item.baseVersion) {
        const serverSnapshot: Record<string, unknown> = {
          title: serverLoc.title,
          layer: serverLoc.layer,
          areaLabel: serverLoc.areaLabel,
          lat: serverLoc.lat,
          lng: serverLoc.lng,
          privacy: serverLoc.privacy,
          precision: serverLoc.precision,
          verificationStatus: serverLoc.verificationStatus,
          lastMileDirection: serverLoc.lastMileDirection,
        };
        const check = detectFieldConflicts(
          localPatch,
          serverSnapshot,
          item.baseVersion,
          serverVersion
        );
        if (check.hasConflict) {
          const flagged: OfflineQueueItem = {
            ...item,
            status: 'conflict',
            conflictLocalSnapshot: localPatch,
            conflictServerSnapshot: serverSnapshot,
            conflictFields: check.conflictingFields,
            conflictReason: check.reason,
          };
          conflictItems.push(flagged);
          remainingQueue.push(flagged);
          continue;
        }
      }
    }

    if (
      (item.targetEntityType === 'member_unit' || item.actionType === 'profile_edit' || item.actionType === 'proposal') &&
      item.targetEntityId &&
      typeof item.baseVersion === 'number'
    ) {
      const serverUnit = units.find((u) => u.uid === item.targetEntityId);
      const serverVersion = serverUnit?.version ?? 1;
      const localPatch =
        item.conflictLocalSnapshot ||
        ((item.payload as { afterSnapshot?: Record<string, unknown> })?.afterSnapshot ?? {});

      if (serverUnit && serverVersion > item.baseVersion) {
        const serverSnapshot: Record<string, unknown> = {
          parentUid: serverUnit.parentUid,
          generation: serverUnit.generation,
          branchId: serverUnit.branchId,
          hometown: serverUnit.hometown,
          hometownCoords: serverUnit.hometownCoords,
          birthPlace: serverUnit.birthPlace,
          birthCoords: serverUnit.birthCoords,
          lunarDeathDate: serverUnit.lunarDeathDate,
          gravesiteNote: serverUnit.gravesiteNote,
          graveCoords: serverUnit.graveCoords,
          residenceArea: serverUnit.residenceArea,
          workplaceArea: serverUnit.workplaceArea,
          migrationHistory: serverUnit.migrationHistory,
          occupation: serverUnit.occupation,
          biography: serverUnit.biography,
          husband: serverUnit.husband,
        };
        const check = detectFieldConflicts(
          localPatch,
          serverSnapshot,
          item.baseVersion,
          serverVersion
        );
        if (check.hasConflict) {
          const flagged: OfflineQueueItem = {
            ...item,
            status: 'conflict',
            conflictLocalSnapshot: localPatch,
            conflictServerSnapshot: serverSnapshot,
            conflictFields: check.conflictingFields,
            conflictReason: check.reason,
          };
          conflictItems.push(flagged);
          remainingQueue.push(flagged);
          continue;
        }
      }
    }

    syncedIds.push(item.id);
    remainingQueue.push({
      ...item,
      status: 'synced',
    });
  }

  return { syncedIds, conflictItems, remainingQueue };
}

export function createRevisionRecord(params: {
  entityType: RevisionEntry['entityType'];
  entityId: string;
  branchId: string;
  nextVersion: number;
  beforeSnapshot: Record<string, unknown>;
  afterSnapshot: Record<string, unknown>;
  changedBy: string;
  changedUid: string;
  reason?: string;
  restoredFromVersion?: number;
}): RevisionEntry {
  return {
    id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    entityType: params.entityType,
    entityId: params.entityId,
    branchId: params.branchId,
    version: params.nextVersion,
    beforeSnapshot: params.beforeSnapshot,
    afterSnapshot: params.afterSnapshot,
    changedBy: params.changedBy,
    changedUid: params.changedUid,
    changedAt: new Date().toISOString(),
    reason: params.reason,
    restoredFromVersion: params.restoredFromVersion,
  };
}

export function restoreUnitFromRevision(params: {
  units: ClanUnit[];
  revision: RevisionEntry;
  actorName: string;
  actorUid: string;
  actorRole: RoleId;
}): {
  updatedUnits: ClanUnit[];
  newRevision: RevisionEntry;
  auditEntry: AuditLogEntry;
} | null {
  if (params.revision.entityType !== 'member_unit') return null;
  const target = params.units.find((u) => u.uid === params.revision.entityId);
  if (!target) return null;

  const currentVersion = target.version ?? 1;
  const nextVersion = currentVersion + 1;
  const restoreSnap = params.revision.afterSnapshot;

  const beforeSnapshot: Record<string, unknown> = {
    hometown: target.hometown,
    lunarDeathDate: target.lunarDeathDate,
    solarBirthDate: target.solarBirthDate,
    lunarBirthDate: target.lunarBirthDate,
    residenceArea: target.residenceArea,
    occupation: target.occupation,
    biography: target.biography,
    gravesiteNote: target.gravesiteNote,
    verifiedBy: target.verifiedBy,
    sourceName: target.sourceName,
  };

  const updatedUnit: ClanUnit = {
    ...target,
    version: nextVersion,
    updatedAt: new Date().toISOString(),
    updatedBy: params.actorName,
    hometown:
      typeof restoreSnap.hometown === 'string' ? restoreSnap.hometown : target.hometown,
    lunarDeathDate:
      typeof restoreSnap.lunarDeathDate === 'string'
        ? restoreSnap.lunarDeathDate
        : target.lunarDeathDate,
    solarBirthDate:
      typeof restoreSnap.solarBirthDate === 'string'
        ? restoreSnap.solarBirthDate
        : target.solarBirthDate,
    lunarBirthDate:
      typeof restoreSnap.lunarBirthDate === 'string'
        ? restoreSnap.lunarBirthDate
        : target.lunarBirthDate,
    residenceArea:
      typeof restoreSnap.residenceArea === 'string'
        ? restoreSnap.residenceArea
        : target.residenceArea,
    occupation:
      typeof restoreSnap.occupation === 'string' ? restoreSnap.occupation : target.occupation,
    biography:
      typeof restoreSnap.biography === 'string' ? restoreSnap.biography : target.biography,
    gravesiteNote:
      typeof restoreSnap.gravesiteNote === 'string'
        ? restoreSnap.gravesiteNote
        : target.gravesiteNote,
    verifiedBy:
      typeof restoreSnap.verifiedBy === 'string' ? restoreSnap.verifiedBy : target.verifiedBy,
    sourceName:
      typeof restoreSnap.sourceName === 'string' ? restoreSnap.sourceName : target.sourceName,
  };

  const updatedUnits = params.units.map((u) => (u.uid === target.uid ? updatedUnit : u));

  const newRevision = createRevisionRecord({
    entityType: 'member_unit',
    entityId: target.uid,
    branchId: target.branchId,
    nextVersion,
    beforeSnapshot,
    afterSnapshot: restoreSnap,
    changedBy: params.actorName,
    changedUid: params.actorUid,
    reason: `Khôi phục về phiên bản v${params.revision.version}`,
    restoredFromVersion: params.revision.version,
  });

  const auditEntry: AuditLogEntry = {
    id: `aud_restore_${Date.now()}`,
    timestamp: new Date().toISOString(),
    actor: params.actorName,
    actorRole: params.actorRole,
    action: 'RESTORE_REVISION',
    targetUid: target.uid,
    summary: `Khôi phục hồ sơ ${target.husband.title} ${target.husband.name} về phiên bản v${params.revision.version}`,
    beforeValue: JSON.stringify(beforeSnapshot),
    afterValue: JSON.stringify(restoreSnap),
  };

  return { updatedUnits, newRevision, auditEntry };
}
