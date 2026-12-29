import * as XLSX from 'xlsx';
import type {
  BranchSummary,
  ClanUnit,
  ContactChannels,
  DataVerificationStatus,
  DaughterEntry,
  ParsedClanDataset,
  PersonRecord,
  RawClanExport,
  RawClanNode,
  SpouseEntry,
  StagedImportCandidate,
  TreeNode,
} from '../types/genealogy';

function extractLunarFields(rawText?: string): {
  lunarDeathDay?: number;
  lunarDeathMonth?: number;
  isLunarLeapMonth?: boolean;
} {
  if (!rawText) return {};
  const cleaned = rawText.trim().toLowerCase();
  if (!cleaned) return {};
  const isLunarLeapMonth = cleaned.includes('nhuận') || cleaned.includes('nhuan');
  const slashMatch = cleaned.match(/(\d{1,2})\s*[/\-.]\s*(\d{1,2})/);
  if (slashMatch) {
    const day = Number(slashMatch[1]);
    const month = Number(slashMatch[2]);
    if (day >= 1 && day <= 30 && month >= 1 && month <= 12) {
      return { lunarDeathDay: day, lunarDeathMonth: month, isLunarLeapMonth };
    }
  }
  const normalized = cleaned
    .replace(/tháng\s+giêng|thang\s+gieng/g, 'tháng 1')
    .replace(/tháng\s+chạp|thang\s+chap/g, 'tháng 12')
    .replace(/tháng\s+một|thang\s+mot/g, 'tháng 1');
  const textMatch = normalized.match(
    /(?:ngày|mùng|mồng)?\s*(\d{1,2})\s*(?:tháng|thg)\s*(\d{1,2})/
  );
  if (textMatch) {
    const day = Number(textMatch[1]);
    const month = Number(textMatch[2]);
    if (day >= 1 && day <= 30 && month >= 1 && month <= 12) {
      return { lunarDeathDay: day, lunarDeathMonth: month, isLunarLeapMonth };
    }
  }
  return {};
}

function normalizeNodeContact(
  partial: Partial<ContactChannels> | undefined,
  deceased: boolean
): ContactChannels {
  const phone = (partial?.phone || '').trim();
  const zaloId = (partial?.zaloId || '').trim();
  const socialHandle = (partial?.socialHandle || '').trim();
  const email = (partial?.email || '').trim();
  const hasAny = Boolean(phone || zaloId || socialHandle || email);
  return {
    phone: phone || undefined,
    zaloId: zaloId || undefined,
    zaloOaFollowed: Boolean(partial?.zaloOaFollowed),
    socialPlatform: partial?.socialPlatform || 'facebook_messenger',
    socialHandle: socialHandle || undefined,
    email: email || undefined,
    preferredChannel: partial?.preferredChannel,
    notificationOptIn: deceased ? false : Boolean(partial?.notificationOptIn),
    contactPrivacy: partial?.contactPrivacy || 'private',
    dataStatus: partial?.dataStatus || (hasAny ? 'verified' : 'uncollected'),
  };
}

export function removeVietnameseTones(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function getGenerationLabel(generation: number): string {
  if (generation === -2) return 'Đời -2 (Thượng Khởi Tổ)';
  if (generation === -1) return 'Đời -1 (Cao Cao Tổ)';
  if (generation >= 1) return `Đời thứ ${generation}`;
  return `Đời ${generation}`;
}

export function isUnknownName(name: string): boolean {
  const trimmed = name.trim();
  if (!trimmed) return true;
  return (
    trimmed.includes('[?]') ||
    trimmed.includes('[B1]') ||
    trimmed.includes('[B2]') ||
    trimmed === '?'
  );
}

function isDaughterGroupNode(node: RawClanNode): boolean {
  const hName = (node.husband?.name || '').toUpperCase();
  return hName.includes('CON GÁI') || hName.includes('CON GAI');
}

function resolveBranchInfo(
  node: RawClanNode,
  nodeByUid: Map<string, RawClanNode>
): { branchId: string; branchName: string } {
  if (node.generation === -2) {
    return { branchId: 'root_thuong_to', branchName: 'Thượng Tổ' };
  }
  if (node.generation === -1) {
    return { branchId: 'root_cao_cao_to', branchName: 'Cao Cao Tổ (Toàn Tộc)' };
  }

  let current: RawClanNode | undefined = node;
  const visited = new Set<string>();
  while (current && current.generation > 1 && current.parentUid) {
    if (visited.has(current.uid)) break;
    visited.add(current.uid);
    current = nodeByUid.get(current.parentUid);
  }

  if (current && current.generation === 1) {
    const num = current.id || current.uid.replace('n_', '');
    const cleanName = current.husband?.name || `Nhánh ${num}`;
    return {
      branchId: `branch_${num}`,
      branchName: `Nhánh ${num} — ${cleanName}`,
    };
  }

  if (node.id && /^\d+/.test(node.id)) {
    const topBranch = node.id.split('.')[0];
    return {
      branchId: `branch_${topBranch}`,
      branchName: `Nhánh ${topBranch}`,
    };
  }

  return { branchId: 'branch_other', branchName: 'Chưa phân chi' };
}

export function formatPersonDisplayName(title: string, name: string): string {
  const cleanTitle = (title || '').trim();
  const cleanName = (name || '').trim();
  if (!cleanTitle) return cleanName;
  if (!cleanName) return cleanTitle;
  return `${cleanTitle} ${cleanName}`.replace(/\s+/g, ' ');
}

export function parseRawClanJson(raw: RawClanExport): ParsedClanDataset {
  const warnings: string[] = [];
  const nodeByUid = new Map<string, RawClanNode>();
  for (const node of raw.nodes) {
    nodeByUid.set(node.uid, node);
  }

  if (raw.total_nodes !== raw.nodes.length) {
    warnings.push(
      `Số lượng bản ghi khai báo (${raw.total_nodes}) khác với số node thực tế (${raw.nodes.length}).`
    );
  }

  const units: ClanUnit[] = [];
  const persons: PersonRecord[] = [];
  const generationSet = new Set<number>();
  const sheetSet = new Set<string>();

  for (const rawNode of raw.nodes) {
    generationSet.add(rawNode.generation);
    if (rawNode.sheet) sheetSet.add(rawNode.sheet);

    const { branchId, branchName } = resolveBranchInfo(rawNode, nodeByUid);
    const daughterGroup = isDaughterGroupNode(rawNode);
    const notes = Array.isArray(rawNode.notes) ? rawNode.notes : [];
    const notesJoined = removeVietnameseTones(notes.join(' '));
    const isMartyr = notesJoined.includes('liet si');
    const isWoundedSoldier = notesJoined.includes('thuong binh');

    if (rawNode.parentUid && !nodeByUid.has(rawNode.parentUid)) {
      warnings.push(`Node ${rawNode.uid} tham chiếu parentUid không tồn tại: ${rawNode.parentUid}`);
    }

    const generationLabel = getGenerationLabel(rawNode.generation);

    let wives: SpouseEntry[] = [];
    let daughters: DaughterEntry[] = [];

    if (daughterGroup) {
      daughters = (rawNode.wives || []).map((w, idx) => {
        const unknown = isUnknownName(w.name);
        const deceased = Boolean(w.deceased);
        return {
          order: w.order ?? idx + 1,
          title: w.title || 'Bà Hiệu Từ',
          name: w.name,
          deceased,
          isUnknown: unknown,
          lunarDeathDate: w.lunarDeathDate,
          contactChannels: !deceased && !unknown
            ? normalizeNodeContact(w.contactChannels, deceased)
            : undefined,
        };
      });
    } else {
      wives = (rawNode.wives || []).map((w, idx) => {
        const unknown = isUnknownName(w.name);
        const deceased = Boolean(w.deceased);
        return {
          uid: `wife-${idx + 1}`,
          order: w.order ?? idx + 1,
          title: w.title || '',
          name: w.name,
          deceased,
          isUnknown: unknown,
          dataStatus: unknown ? 'uncollected' : 'verified',
          lunarDeathDate: w.lunarDeathDate,
          contactChannels: !deceased && !unknown
            ? normalizeNodeContact(w.contactChannels, deceased)
            : undefined,
        };
      });
    }

    const husbandUnknown = !daughterGroup && isUnknownName(rawNode.husband?.name || '');
    const husbandDeceased = Boolean(rawNode.husband?.deceased);
    const hasAnyUnknown =
      husbandUnknown ||
      wives.some((w) => w.isUnknown) ||
      daughters.some((d) => d.isUnknown);

    const unitStatus: DataVerificationStatus = hasAnyUnknown ? 'uncollected' : 'verified';
    const rawLunarDeath = (rawNode.lunarDeathDate || '').trim() || undefined;
    const lunarParsed = extractLunarFields(rawLunarDeath);
    const husbandContact = !daughterGroup && !husbandDeceased && !husbandUnknown
      ? normalizeNodeContact(rawNode.contactChannels, husbandDeceased)
      : undefined;

    const unit: ClanUnit = {
      uid: rawNode.uid,
      paperId: rawNode.id || '',
      parentUid: rawNode.parentUid,
      sheet: rawNode.sheet || 'Chưa phân tờ',
      generation: rawNode.generation,
      generationLabel,
      branchId,
      branchName,
      isDaughterGroup: daughterGroup,
      husband: {
        title: rawNode.husband?.title || '',
        name: rawNode.husband?.name || '',
        deceased: husbandDeceased,
        isUnknown: husbandUnknown,
        dataStatus: husbandUnknown ? 'uncollected' : 'verified',
      },
      wives,
      daughters,
      notes,
      isMartyr,
      isWoundedSoldier,
      gender: rawNode.gender || (daughterGroup ? 'female' : 'male'),
      courtesyName: rawNode.courtesyName,
      biography: rawNode.biography,
      solarBirthDate: rawNode.solarBirthDate,
      lunarBirthDate: rawNode.lunarBirthDate,
      solarDeathDate: rawNode.solarDeathDate,
      lunarDeathDate: rawLunarDeath,
      ...lunarParsed,
      birthPlace: rawNode.birthPlace,
      hometown: rawNode.hometown,
      occupation: rawNode.occupation,
      portraitUrl: rawNode.portraitUrl,
      motherName: rawNode.motherName,
      residenceArea: rawNode.residenceArea,
      residencePrivacy:
        rawNode.residencePrivacy || (husbandDeceased ? 'clan_members' : 'private'),
      residenceHistory: rawNode.residenceHistory || [],
      achievements: rawNode.achievements || [],
      clanContributions: rawNode.clanContributions || [],
      careerTimeline: rawNode.careerTimeline || [],
      gravesiteNote: rawNode.gravesiteNote,
      gravesiteStatus:
        rawNode.gravesiteStatus || (husbandDeceased ? 'unknown' : undefined),
      residenceCoords: rawNode.residenceCoords,
      graveCoords: rawNode.graveCoords,
      sourceName:
        rawNode.sourceName ||
        `Phả đồ gốc V1.1 (${rawNode.sheet || 'Chưa phân tờ'})`,
      sourceProvider: rawNode.sourceProvider,
      verifiedBy: rawNode.verifiedBy,
      verifiedAt: rawNode.verifiedAt,
      fieldPrivacy: {
        birthDate: rawNode.fieldPrivacy?.birthDate || (husbandDeceased ? 'clan_members' : 'private'),
        contact: rawNode.fieldPrivacy?.contact || husbandContact?.contactPrivacy || 'private',
        residence: rawNode.fieldPrivacy?.residence || rawNode.residencePrivacy || (husbandDeceased ? 'clan_members' : 'private'),
        career: rawNode.fieldPrivacy?.career || 'clan_members',
        media: rawNode.fieldPrivacy?.media || 'clan_members',
      },
      contactChannels: husbandContact,
      dataStatus: unitStatus,
    };

    units.push(unit);

    if (daughterGroup) {
      for (const d of daughters) {
        persons.push({
          personId: `${rawNode.uid}__d${d.order}`,
          unitUid: rawNode.uid,
          paperId: rawNode.id || '',
          roleInUnit: 'daughter',
          orderInUnit: d.order,
          title: d.title,
          name: d.name,
          displayName: formatPersonDisplayName(d.title, d.name),
          generation: rawNode.generation,
          generationLabel,
          branchId,
          branchName,
          sheet: unit.sheet,
          deceased: d.deceased,
          isUnknown: d.isUnknown,
          isMartyr: false,
          notes,
          dataStatus: d.isUnknown ? 'uncollected' : 'verified',
          lunarDeathDate: d.lunarDeathDate,
          contactChannels: d.contactChannels,
        });
      }
    } else {
      persons.push({
        personId: `${rawNode.uid}__h`,
        unitUid: rawNode.uid,
        paperId: rawNode.id || '',
        roleInUnit: 'patriarch',
        title: unit.husband.title,
        name: unit.husband.name,
        displayName: formatPersonDisplayName(unit.husband.title, unit.husband.name),
        generation: rawNode.generation,
        generationLabel,
        branchId,
        branchName,
        sheet: unit.sheet,
        deceased: unit.husband.deceased,
        isUnknown: unit.husband.isUnknown,
        isMartyr,
        notes,
        dataStatus: unit.husband.dataStatus,
        lunarDeathDate: unit.lunarDeathDate,
        contactChannels: unit.contactChannels,
      });

      for (const w of wives) {
        persons.push({
          personId: `${rawNode.uid}__w${w.order}`,
          unitUid: rawNode.uid,
          paperId: rawNode.id || '',
          roleInUnit: 'spouse',
          orderInUnit: w.order,
          title: w.title,
          name: w.name,
          displayName: formatPersonDisplayName(w.title, w.name),
          generation: rawNode.generation,
          generationLabel,
          branchId,
          branchName,
          sheet: unit.sheet,
          deceased: w.deceased,
          isUnknown: w.isUnknown,
          isMartyr: false,
          notes: [],
          dataStatus: w.dataStatus,
          lunarDeathDate: w.lunarDeathDate,
          contactChannels: w.contactChannels,
        });
      }
    }
  }

  const branchUnits = units.filter((u) => u.generation === 1);
  const branches: BranchSummary[] = branchUnits.map((root) => {
    const bUnits = units.filter((u) => u.branchId === root.branchId);
    const bPersons = persons.filter((p) => p.branchId === root.branchId);
    return {
      branchId: root.branchId,
      branchName: root.branchName,
      rootUid: root.uid,
      sheet: root.sheet,
      patriarchName: formatPersonDisplayName(root.husband.title, root.husband.name),
      unitCount: bUnits.length,
      personCount: bPersons.length,
      livingCount: bPersons.filter((p) => !p.deceased).length,
      deceasedCount: bPersons.filter((p) => p.deceased).length,
      martyrCount: bUnits.filter((u) => u.isMartyr).length,
    };
  });

  const generations = [...generationSet].sort((a, b) => a - b);
  const sheets = [...sheetSet];

  return {
    version: raw.version,
    familyName: raw.family_name,
    exportedAt: raw.exported_at,
    declaredTotalNodes: raw.total_nodes,
    units,
    persons,
    branches,
    warnings,
    stats: {
      totalUnits: units.length,
      totalPersons: persons.length,
      livingPersons: persons.filter((p) => !p.deceased).length,
      deceasedPersons: persons.filter((p) => p.deceased).length,
      martyrsCount: units.filter((u) => u.isMartyr).length,
      unknownEntriesCount: persons.filter((p) => p.isUnknown).length,
      generations,
      sheets,
    },
  };
}

export function rebuildDatasetFromUnits(
  base: ParsedClanDataset,
  nextUnits: ClanUnit[]
): ParsedClanDataset {
  const persons: PersonRecord[] = [];
  const generationSet = new Set<number>();
  const sheetSet = new Set<string>();

  for (const unit of nextUnits) {
    generationSet.add(unit.generation);
    if (unit.sheet) sheetSet.add(unit.sheet);

    if (unit.isDaughterGroup) {
      for (const d of unit.daughters) {
        persons.push({
          personId: `${unit.uid}__d${d.order}`,
          unitUid: unit.uid,
          paperId: unit.paperId,
          roleInUnit: 'daughter',
          orderInUnit: d.order,
          title: d.title,
          name: d.name,
          displayName: formatPersonDisplayName(d.title, d.name),
          generation: unit.generation,
          generationLabel: unit.generationLabel,
          branchId: unit.branchId,
          branchName: unit.branchName,
          sheet: unit.sheet,
          deceased: d.deceased,
          isUnknown: d.isUnknown,
          isMartyr: false,
          notes: unit.notes,
          dataStatus: d.isUnknown ? 'uncollected' : 'verified',
          lunarDeathDate: d.lunarDeathDate,
          contactChannels: d.contactChannels,
        });
      }
    } else {
      persons.push({
        personId: `${unit.uid}__h`,
        unitUid: unit.uid,
        paperId: unit.paperId,
        roleInUnit: 'patriarch',
        title: unit.husband.title,
        name: unit.husband.name,
        displayName: formatPersonDisplayName(unit.husband.title, unit.husband.name),
        generation: unit.generation,
        generationLabel: unit.generationLabel,
        branchId: unit.branchId,
        branchName: unit.branchName,
        sheet: unit.sheet,
        deceased: unit.husband.deceased,
        isUnknown: unit.husband.isUnknown,
        isMartyr: unit.isMartyr,
        notes: unit.notes,
        dataStatus: unit.husband.dataStatus,
        lunarDeathDate: unit.lunarDeathDate,
        contactChannels: unit.contactChannels,
      });

      for (const w of unit.wives) {
        persons.push({
          personId: `${unit.uid}__w${w.order}`,
          unitUid: unit.uid,
          paperId: unit.paperId,
          roleInUnit: 'spouse',
          orderInUnit: w.order,
          title: w.title,
          name: w.name,
          displayName: formatPersonDisplayName(w.title, w.name),
          generation: unit.generation,
          generationLabel: unit.generationLabel,
          branchId: unit.branchId,
          branchName: unit.branchName,
          sheet: unit.sheet,
          deceased: w.deceased,
          isUnknown: w.isUnknown,
          isMartyr: false,
          notes: [],
          dataStatus: w.dataStatus,
          lunarDeathDate: w.lunarDeathDate,
          contactChannels: w.contactChannels,
        });
      }
    }
  }

  const branchUnits = nextUnits.filter((u) => u.generation === 1);
  const branches: BranchSummary[] = branchUnits.map((root) => {
    const bUnits = nextUnits.filter((u) => u.branchId === root.branchId);
    const bPersons = persons.filter((p) => p.branchId === root.branchId);
    return {
      branchId: root.branchId,
      branchName: root.branchName,
      rootUid: root.uid,
      sheet: root.sheet,
      patriarchName: formatPersonDisplayName(root.husband.title, root.husband.name),
      unitCount: bUnits.length,
      personCount: bPersons.length,
      livingCount: bPersons.filter((p) => !p.deceased).length,
      deceasedCount: bPersons.filter((p) => p.deceased).length,
      martyrCount: bUnits.filter((u) => u.isMartyr).length,
    };
  });

  return {
    ...base,
    units: nextUnits,
    persons,
    branches,
    stats: {
      totalUnits: nextUnits.length,
      totalPersons: persons.length,
      livingPersons: persons.filter((p) => !p.deceased).length,
      deceasedPersons: persons.filter((p) => p.deceased).length,
      martyrsCount: nextUnits.filter((u) => u.isMartyr).length,
      unknownEntriesCount: persons.filter((p) => p.isUnknown).length,
      generations: [...generationSet].sort((a, b) => a - b),
      sheets: [...sheetSet],
    },
  };
}

export function buildTreeHierarchy(
  units: ClanUnit[],
  rootUid?: string
): TreeNode[] {
  const unitMap = new Map<string, ClanUnit>();
  const childrenMap = new Map<string, ClanUnit[]>();

  for (const unit of units) {
    unitMap.set(unit.uid, unit);
    if (unit.parentUid) {
      const list = childrenMap.get(unit.parentUid) || [];
      list.push(unit);
      childrenMap.set(unit.parentUid, list);
    }
  }

  const buildNode = (unit: ClanUnit, visited: Set<string>): TreeNode => {
    visited.add(unit.uid);
    const rawChildren = childrenMap.get(unit.uid) || [];
    const childNodes: TreeNode[] = [];
    let subtreeCount = 1;

    for (const child of rawChildren) {
      if (!visited.has(child.uid)) {
        const built = buildNode(child, new Set(visited));
        childNodes.push(built);
        subtreeCount += built.subtreeUnitCount;
      }
    }

    return {
      unit,
      children: childNodes,
      subtreeUnitCount: subtreeCount,
    };
  };

  if (rootUid) {
    const root = unitMap.get(rootUid);
    return root ? [buildNode(root, new Set())] : [];
  }

  const roots = units.filter((u) => !u.parentUid || !unitMap.has(u.parentUid));
  return roots.map((r) => buildNode(r, new Set()));
}

export function getAncestors(units: ClanUnit[], targetUid: string): ClanUnit[] {
  const map = new Map(units.map((u) => [u.uid, u]));
  const chain: ClanUnit[] = [];
  const visited = new Set<string>();
  let current = map.get(targetUid);
  while (current && !visited.has(current.uid)) {
    visited.add(current.uid);
    chain.unshift(current);
    current = current.parentUid ? map.get(current.parentUid) : undefined;
  }
  return chain;
}

export function getDescendants(units: ClanUnit[], rootUid: string): ClanUnit[] {
  const childrenMap = new Map<string, ClanUnit[]>();
  for (const u of units) {
    if (u.parentUid) {
      const arr = childrenMap.get(u.parentUid) || [];
      arr.push(u);
      childrenMap.set(u.parentUid, arr);
    }
  }
  const result: ClanUnit[] = [];
  const queue: string[] = [rootUid];
  const visited = new Set<string>([rootUid]);
  while (queue.length > 0) {
    const uid = queue.shift()!;
    const children = childrenMap.get(uid) || [];
    for (const c of children) {
      if (!visited.has(c.uid)) {
        visited.add(c.uid);
        result.push(c);
        queue.push(c.uid);
      }
    }
  }
  return result;
}

export interface SearchFilters {
  query?: string;
  branchId?: string;
  generation?: number | 'all';
  sheet?: string;
  vitalStatus?: 'all' | 'living' | 'deceased' | 'martyr' | 'unknown';
}

export function filterUnits(units: ClanUnit[], filters: SearchFilters): ClanUnit[] {
  const q = removeVietnameseTones(filters.query || '');
  return units.filter((u) => {
    if (filters.branchId && filters.branchId !== 'all' && u.branchId !== filters.branchId) {
      return false;
    }
    if (
      filters.generation !== undefined &&
      filters.generation !== 'all' &&
      u.generation !== filters.generation
    ) {
      return false;
    }
    if (filters.sheet && filters.sheet !== 'all' && u.sheet !== filters.sheet) {
      return false;
    }
    if (filters.vitalStatus === 'living') {
      const anyLiving =
        (!u.isDaughterGroup && !u.husband.deceased) ||
        u.wives.some((w) => !w.deceased) ||
        u.daughters.some((d) => !d.deceased);
      if (!anyLiving) return false;
    } else if (filters.vitalStatus === 'deceased') {
      const anyDeceased =
        (!u.isDaughterGroup && u.husband.deceased) ||
        u.wives.some((w) => w.deceased) ||
        u.daughters.some((d) => d.deceased);
      if (!anyDeceased) return false;
    } else if (filters.vitalStatus === 'martyr') {
      if (!u.isMartyr && !u.isWoundedSoldier) return false;
    } else if (filters.vitalStatus === 'unknown') {
      if (u.dataStatus !== 'uncollected') return false;
    }

    if (!q) return true;

    const haystack = removeVietnameseTones(
      [
        u.paperId,
        u.uid,
        u.sheet,
        u.husband.title,
        u.husband.name,
        ...u.wives.map((w) => `${w.title} ${w.name}`),
        ...u.daughters.map((d) => `${d.title} ${d.name}`),
        ...u.notes,
        u.biography || '',
      ].join(' ')
    );

    return haystack.includes(q);
  });
}

export function exportToEnhancedClanJson(dataset: ParsedClanDataset): RawClanExport {
  return {
    version: 'V1.3',
    family_name: dataset.familyName,
    exported_at: new Date().toISOString(),
    total_nodes: dataset.units.length,
    nodes: dataset.units.map((u) => ({
      uid: u.uid,
      id: u.paperId,
      parentUid: u.parentUid,
      sheet: u.sheet,
      generation: u.generation,
      husband: {
        title: u.husband.title,
        name: u.husband.name,
        deceased: u.husband.deceased,
      },
      wives: u.isDaughterGroup
        ? u.daughters.map((d) => ({
            order: d.order,
            title: d.title,
            name: d.name,
            deceased: d.deceased,
            ...(d.lunarDeathDate ? { lunarDeathDate: d.lunarDeathDate } : {}),
            ...(d.contactChannels ? { contactChannels: d.contactChannels } : {}),
          }))
        : u.wives.map((w) => ({
            order: w.order,
            title: w.title,
            name: w.name,
            deceased: w.deceased,
            ...(w.lunarDeathDate ? { lunarDeathDate: w.lunarDeathDate } : {}),
            ...(w.contactChannels ? { contactChannels: w.contactChannels } : {}),
          })),
      notes: u.notes,
      ...(u.gender ? { gender: u.gender } : {}),
      ...(u.courtesyName ? { courtesyName: u.courtesyName } : {}),
      ...(u.solarBirthDate ? { solarBirthDate: u.solarBirthDate } : {}),
      ...(u.lunarBirthDate ? { lunarBirthDate: u.lunarBirthDate } : {}),
      ...(u.solarDeathDate ? { solarDeathDate: u.solarDeathDate } : {}),
      ...(u.lunarDeathDate ? { lunarDeathDate: u.lunarDeathDate } : {}),
      ...(u.birthPlace ? { birthPlace: u.birthPlace } : {}),
      ...(u.hometown ? { hometown: u.hometown } : {}),
      ...(u.occupation ? { occupation: u.occupation } : {}),
      ...(u.portraitUrl ? { portraitUrl: u.portraitUrl } : {}),
      ...(u.motherName ? { motherName: u.motherName } : {}),
      ...(u.biography ? { biography: u.biography } : {}),
      ...(u.residenceArea ? { residenceArea: u.residenceArea } : {}),
      residencePrivacy: u.residencePrivacy,
      ...(u.residenceHistory && u.residenceHistory.length > 0 ? { residenceHistory: u.residenceHistory } : {}),
      ...(u.achievements && u.achievements.length > 0 ? { achievements: u.achievements } : {}),
      ...(u.clanContributions && u.clanContributions.length > 0 ? { clanContributions: u.clanContributions } : {}),
      ...(u.careerTimeline && u.careerTimeline.length > 0 ? { careerTimeline: u.careerTimeline } : {}),
      ...(u.gravesiteNote ? { gravesiteNote: u.gravesiteNote } : {}),
      ...(u.gravesiteStatus ? { gravesiteStatus: u.gravesiteStatus } : {}),
      ...(u.residenceCoords ? { residenceCoords: u.residenceCoords } : {}),
      ...(u.graveCoords ? { graveCoords: u.graveCoords } : {}),
      ...(u.sourceName ? { sourceName: u.sourceName } : {}),
      ...(u.sourceProvider ? { sourceProvider: u.sourceProvider } : {}),
      ...(u.verifiedBy ? { verifiedBy: u.verifiedBy } : {}),
      ...(u.verifiedAt ? { verifiedAt: u.verifiedAt } : {}),
      ...(u.fieldPrivacy ? { fieldPrivacy: u.fieldPrivacy } : {}),
      ...(u.contactChannels ? { contactChannels: u.contactChannels } : {}),
    })),
  };
}

export function exportToGedcom(units: ClanUnit[], familyName = 'Đỗ'): string {
  const lines: string[] = [
    '0 HEAD',
    '1 SOUR GiaPhaDoTuHuy',
    '2 NAME Nen tang Gia Pha Dong Ho Do Tu Huy',
    '1 GEDC',
    '2 VERS 5.5.1',
    '2 FORM LINEAGE-LINKED',
    '1 CHAR UTF-8',
  ];

  const unitMap = new Map(units.map((u) => [u.uid, u]));
  const childrenByParent = new Map<string, ClanUnit[]>();
  for (const u of units) {
    if (u.parentUid) {
      const list = childrenByParent.get(u.parentUid) || [];
      list.push(u);
      childrenByParent.set(u.parentUid, list);
    }
  }

  for (const u of units) {
    if (u.isDaughterGroup) {
      for (const d of u.daughters) {
        const indiId = `@I_${u.uid}_D${d.order}@`;
        lines.push(`0 ${indiId} INDI`);
        lines.push(`1 NAME ${d.name} /${familyName}/`);
        lines.push('1 SEX F');
        if (d.deceased) lines.push('1 DEAT Y');
        if (u.parentUid && unitMap.has(u.parentUid)) {
          lines.push(`1 FAMC @F_${u.parentUid}@`);
        }
      }
      continue;
    }

    const husbId = `@I_${u.uid}_H@`;
    lines.push(`0 ${husbId} INDI`);
    lines.push(`1 NAME ${u.husband.name} /${familyName}/`);
    if (u.husband.title) lines.push(`1 TITL ${u.husband.title}`);
    lines.push('1 SEX M');
    if (u.husband.deceased) lines.push('1 DEAT Y');
    lines.push(`1 NOTE Doi ${u.generation} | ${u.sheet}${u.notes.length ? ' | ' + u.notes.join('; ') : ''}`);
    if (u.parentUid && unitMap.has(u.parentUid)) {
      lines.push(`1 FAMC @F_${u.parentUid}@`);
    }
    lines.push(`1 FAMS @F_${u.uid}@`);

    for (const w of u.wives) {
      const wifeId = `@I_${u.uid}_W${w.order}@`;
      lines.push(`0 ${wifeId} INDI`);
      lines.push(`1 NAME ${w.name}`);
      if (w.title) lines.push(`1 TITL ${w.title}`);
      lines.push('1 SEX F');
      if (w.deceased) lines.push('1 DEAT Y');
      lines.push(`1 FAMS @F_${u.uid}@`);
    }

    lines.push(`0 @F_${u.uid}@ FAM`);
    lines.push(`1 HUSB ${husbId}`);
    for (const w of [...u.wives].sort((a, b) => a.order - b.order)) {
      lines.push(`1 WIFE @I_${u.uid}_W${w.order}@`);
      if (w.order > 1) {
        lines.push(`2 NOTE Vo thu ${w.order}`);
      }
    }
    if (u.marriageDate) {
      lines.push('1 MARR');
      lines.push(`2 DATE ${u.marriageDate}`);
    }
    const children = childrenByParent.get(u.uid) || [];
    for (const c of children) {
      if (c.isDaughterGroup) {
        for (const d of c.daughters) {
          lines.push(`1 CHIL @I_${c.uid}_D${d.order}@`);
        }
      } else {
        lines.push(`1 CHIL @I_${c.uid}_H@`);
      }
    }
  }

  lines.push('0 TRLR');
  return lines.join('\n');
}

export function parseStagedImportContent(
  content: string,
  fileName: string,
  existingUnits: ClanUnit[]
): StagedImportCandidate[] {
  const lower = fileName.toLowerCase();
  const existingNameMap = new Map<string, ClanUnit>();
  for (const u of existingUnits) {
    const key = removeVietnameseTones(u.husband.name);
    if (key) existingNameMap.set(key, u);
  }

  if (lower.endsWith('.json') || content.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(content) as Partial<RawClanExport>;
      if (Array.isArray(parsed.nodes)) {
        return parsed.nodes.slice(0, 100).map((n, idx) => {
          const name = n.husband?.name || `Hồ sơ #${idx + 1}`;
          const dup = existingNameMap.get(removeVietnameseTones(name));
          return {
            tempId: `stg_json_${idx}_${n.uid || idx}`,
            sourceFormat: 'json',
            extractionMode: 'verbatim',
            confidence: 0.98,
            name,
            title: n.husband?.title || 'Ông',
            generation: typeof n.generation === 'number' ? n.generation : 5,
            parentHint: n.parentUid || 'Chưa rõ nhánh cha',
            deceased: Boolean(n.husband?.deceased),
            duplicateMatchUid: dup?.uid,
            duplicateMatchName: dup ? formatPersonDisplayName(dup.husband.title, dup.husband.name) : undefined,
            selectedAction: dup ? 'skip' : 'import_as_draft',
          };
        });
      }
    } catch {
      return [];
    }
  }

  if (lower.endsWith('.ged') || content.includes('0 HEAD')) {
    const lines = content.split(/\r?\n/);
    const candidates: StagedImportCandidate[] = [];
    let currentName = '';
    let currentTitle = '';
    let isDeceased = false;
    let inIndi = false;

    const flush = (idx: number) => {
      if (!inIndi || !currentName) return;
      const cleanName = currentName.replace(/\//g, '').trim();
      const dup = existingNameMap.get(removeVietnameseTones(cleanName));
      candidates.push({
        tempId: `stg_ged_${idx}`,
        sourceFormat: 'gedcom',
        extractionMode: 'verbatim',
        confidence: 0.94,
        name: cleanName,
        title: currentTitle || 'Ông/Bà',
        generation: 5,
        parentHint: 'Trích từ thẻ FAMC GEDCOM',
        deceased: isDeceased,
        duplicateMatchUid: dup?.uid,
        duplicateMatchName: dup ? formatPersonDisplayName(dup.husband.title, dup.husband.name) : undefined,
        selectedAction: dup ? 'skip' : 'import_as_draft',
      });
    };

    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('0 ') && trimmed.endsWith(' INDI')) {
        flush(idx);
        inIndi = true;
        currentName = '';
        currentTitle = '';
        isDeceased = false;
      } else if (trimmed.startsWith('0 ') && !trimmed.endsWith(' INDI')) {
        flush(idx);
        inIndi = false;
      } else if (inIndi) {
        if (trimmed.startsWith('1 NAME ')) currentName = trimmed.slice(7).trim();
        if (trimmed.startsWith('1 TITL ')) currentTitle = trimmed.slice(7).trim();
        if (trimmed.startsWith('1 DEAT')) isDeceased = true;
      }
    });
    flush(lines.length);
    return candidates.slice(0, 100);
  }

  // Fallback CSV parser: name,title,generation,parentHint,deceased
  const rows = content
    .split(/\r?\n/)
    .map((r) => r.trim())
    .filter(Boolean);
  if (rows.length === 0) return [];
  const startIdx = removeVietnameseTones(rows[0]).includes('name') || removeVietnameseTones(rows[0]).includes('ten') ? 1 : 0;

  return rows.slice(startIdx, startIdx + 100).map((row, idx) => {
    const cols = row.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    const name = cols[0] || `Thành viên mới ${idx + 1}`;
    const title = cols[1] || 'Ông/Bà';
    const generation = Number(cols[2]) || 5;
    const parentHint = cols[3] || 'Chưa rõ nhánh cha';
    const deceased = cols[4] ? ['true', '1', 'co', 'da mat'].includes(removeVietnameseTones(cols[4])) : false;
    const dup = existingNameMap.get(removeVietnameseTones(name));
    return {
      tempId: `stg_csv_${idx}`,
      sourceFormat: 'csv',
      extractionMode: cols.length >= 2 ? 'verbatim' : 'inferred',
      confidence: cols.length >= 3 ? 0.92 : 0.72,
      name,
      title,
      generation,
      parentHint,
      deceased,
      duplicateMatchUid: dup?.uid,
      duplicateMatchName: dup ? formatPersonDisplayName(dup.husband.title, dup.husband.name) : undefined,
      selectedAction: dup ? 'skip' : 'import_as_draft',
    };
  });
}

export function parseWorkbookBufferToCandidates(
  buffer: ArrayBuffer,
  fileName: string,
  existingUnits: ClanUnit[]
): StagedImportCandidate[] {
  try {
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) return [];
    const sheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
    const existingNameMap = new Map<string, ClanUnit>();
    for (const u of existingUnits) {
      const key = removeVietnameseTones(u.husband.name);
      if (key) existingNameMap.set(key, u);
    }
    return rows.slice(0, 100).map((row, idx) => {
      const name = String(
        row.name || row['Họ tên'] || row['ho_ten'] || row['Ten'] || `Hồ sơ Excel #${idx + 1}`
      ).trim();
      const title = String(row.title || row['Danh xưng'] || 'Ông/Bà').trim();
      const generation = Number(row.generation || row['Đời'] || row['doi']) || 5;
      const parentHint = String(
        row.parentHint || row['Cha'] || row['Nhánh'] || 'Trích từ bảng tính Excel'
      ).trim();
      const decRaw = removeVietnameseTones(
        String(row.deceased || row['Đã mất'] || row['da_mat'] || '')
      );
      const deceased = ['true', '1', 'co', 'da mat', 'yes'].includes(decRaw);
      const dup = existingNameMap.get(removeVietnameseTones(name));
      return {
        tempId: `stg_xlsx_${idx}`,
        sourceFormat: 'xlsx',
        extractionMode: 'verbatim',
        confidence: 0.93,
        name,
        title,
        generation,
        parentHint,
        deceased,
        sourceLocationHint: `${fileName} · Sheet "${firstSheetName}" · Dòng ${idx + 2}`,
        duplicateMatchUid: dup?.uid,
        duplicateMatchName: dup
          ? formatPersonDisplayName(dup.husband.title, dup.husband.name)
          : undefined,
        selectedAction: dup ? 'skip' : 'import_as_draft',
      };
    });
  } catch {
    return [];
  }
}

