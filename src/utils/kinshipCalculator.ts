import type { ClanUnit } from '../types/genealogy';
import { formatPersonDisplayName } from './genealogyParser';

export interface KinshipPersonRef {
  unitUid: string;
  role: 'husband' | 'wife';
  spouseUid?: string;
}

export interface KinshipResult {
  valid: boolean;
  labelA: string;
  labelB: string;
  aCallsB: string;
  bCallsA: string;
  relationshipSummary: string;
  generationDiff: number; // B.gen - A.gen
  lcaUid: string | null;
  lcaName: string | null;
  pathUids: string[];
  steps: string[];
}

function getUnitLabel(unit: ClanUnit, role: 'husband' | 'wife' = 'husband', spouseUid?: string): string {
  if (unit.isDaughterGroup) {
    return `${unit.daughters.length} Con gái (${unit.daughters.map((d) => d.name).join(', ')})`;
  }
  if (role === 'wife') {
    const wife = unit.wives.find((w) => w.uid === spouseUid) || unit.wives[0];
    if (wife) {
      return wife.isUnknown ? 'Vợ chưa rõ tên' : formatPersonDisplayName(wife.title, wife.name);
    }
  }
  return formatPersonDisplayName(unit.husband.title, unit.husband.name);
}

function getAncestorChain(unitMap: Map<string, ClanUnit>, uid: string): ClanUnit[] {
  const chain: ClanUnit[] = [];
  const seen = new Set<string>();
  let cur = unitMap.get(uid);
  while (cur && !seen.has(cur.uid)) {
    seen.add(cur.uid);
    chain.push(cur);
    cur = cur.parentUid ? unitMap.get(cur.parentUid) : undefined;
  }
  return chain;
}

function comparePaperIdOrder(a: ClanUnit, b: ClanUnit): number {
  const segA = (a.paperId || '').split('.').map((p) => Number.parseInt(p, 10));
  const segB = (b.paperId || '').split('.').map((p) => Number.parseInt(p, 10));
  const len = Math.max(segA.length, segB.length);
  for (let i = 0; i < len; i++) {
    const va = Number.isFinite(segA[i]) ? segA[i] : 9999;
    const vb = Number.isFinite(segB[i]) ? segB[i] : 9999;
    if (va !== vb) return va - vb;
  }
  return a.husband.name.localeCompare(b.husband.name, 'vi');
}

function getDirectAncestorTerm(distance: number, isFemale: boolean): string {
  if (distance === 1) return isFemale ? 'Mẹ' : 'Cha (Bố)';
  if (distance === 2) return isFemale ? 'Bà nội' : 'Ông nội';
  if (distance === 3) return isFemale ? 'Cụ bà' : 'Cụ ông';
  if (distance === 4) return isFemale ? 'Kỵ bà' : 'Kỵ ông';
  if (distance === 5) return isFemale ? 'Tổ mẫu đời trước' : 'Tổ tiên (đời +5)';
  return isFemale ? `Tổ bà (+${distance} đời)` : `Tổ ông (+${distance} đời)`;
}

function getDirectDescendantTerm(distance: number): string {
  if (distance === 1) return 'Con';
  if (distance === 2) return 'Cháu nội';
  if (distance === 3) return 'Chắt';
  if (distance === 4) return 'Chút';
  if (distance === 5) return 'Chít';
  return `Hậu duệ (-${distance} đời)`;
}

function applySpouseWrapper(baseTerm: string, targetIsWife: boolean, selfIsWife: boolean, isOlderSide: boolean): string {
  if (!targetIsWife) return baseTerm;
  if (baseTerm === 'Bác') return 'Bác gái';
  if (baseTerm === 'Chú') return 'Thím';
  if (baseTerm === 'Anh') return 'Chị dâu';
  if (baseTerm === 'Em') return 'Em dâu';
  if (baseTerm === 'Ông bác') return 'Bà bác';
  if (baseTerm === 'Ông chú') return 'Bà chú';
  if (baseTerm === 'Con') return 'Con dâu';
  if (baseTerm === 'Cháu') return 'Cháu dâu';
  if (baseTerm.startsWith('Cụ ông')) return 'Cụ bà';
  if (baseTerm.startsWith('Kỵ ông')) return 'Kỵ bà';
  if (selfIsWife && isOlderSide) return baseTerm;
  return `${baseTerm} (dâu)`;
}

/**
 * Calculates traditional Vietnamese 2-way kinship terminology between any two individuals
 * in the genealogy dataset, respecting lineage depth, branch seniority (order), and marriage.
 */
export function calculateVietnameseKinship(
  units: ClanUnit[],
  personA: KinshipPersonRef,
  personB: KinshipPersonRef
): KinshipResult {
  const unitMap = new Map<string, ClanUnit>();
  for (const u of units) unitMap.set(u.uid, u);

  const unitA = unitMap.get(personA.unitUid);
  const unitB = unitMap.get(personB.unitUid);

  if (!unitA || !unitB) {
    return {
      valid: false,
      labelA: '',
      labelB: '',
      aCallsB: '—',
      bCallsA: '—',
      relationshipSummary: 'Chưa chọn đủ hai thành viên hợp lệ.',
      generationDiff: 0,
      lcaUid: null,
      lcaName: null,
      pathUids: [],
      steps: [],
    };
  }

  const labelA = getUnitLabel(unitA, personA.role, personA.spouseUid);
  const labelB = getUnitLabel(unitB, personB.role, personB.spouseUid);

  // Same unit cases
  if (unitA.uid === unitB.uid) {
    if (personA.role !== personB.role) {
      const aIsWife = personA.role === 'wife';
      return {
        valid: true,
        labelA,
        labelB,
        aCallsB: aIsWife ? 'Chồng' : 'Vợ',
        bCallsA: aIsWife ? 'Vợ' : 'Chồng',
        relationshipSummary: `${labelA} và ${labelB} là vợ chồng trong cùng một cụm gia đình.`,
        generationDiff: 0,
        lcaUid: unitA.uid,
        lcaName: getUnitLabel(unitA, 'husband'),
        pathUids: [unitA.uid],
        steps: [`Cùng cụm gia đình ${unitA.paperId || unitA.uid} (${unitA.generationLabel}).`],
      };
    }

    if (personA.role === 'wife' && personA.spouseUid && personB.spouseUid && personA.spouseUid !== personB.spouseUid) {
      const wA = unitA.wives.find((w) => w.uid === personA.spouseUid);
      const wB = unitA.wives.find((w) => w.uid === personB.spouseUid);
      const aOlder = (wA?.order ?? 1) < (wB?.order ?? 1);
      return {
        valid: true,
        labelA,
        labelB,
        aCallsB: aOlder ? 'Em (vợ thứ)' : 'Chị cả',
        bCallsA: aOlder ? 'Chị cả' : 'Em (vợ thứ)',
        relationshipSummary: `${labelA} và ${labelB} cùng là phối ngẫu của ${getUnitLabel(unitA, 'husband')}.`,
        generationDiff: 0,
        lcaUid: unitA.uid,
        lcaName: getUnitLabel(unitA, 'husband'),
        pathUids: [unitA.uid],
        steps: [`Cùng kết hôn với ${getUnitLabel(unitA, 'husband')}.`],
      };
    }

    return {
      valid: true,
      labelA,
      labelB,
      aCallsB: 'Cùng một người',
      bCallsA: 'Cùng một người',
      relationshipSummary: 'Bạn đang chọn trùng một thành viên.',
      generationDiff: 0,
      lcaUid: unitA.uid,
      lcaName: labelA,
      pathUids: [unitA.uid],
      steps: ['Vui lòng chọn hai thành viên khác nhau để tra cứu cách xưng hô.'],
    };
  }

  const chainA = getAncestorChain(unitMap, unitA.uid); // [A, parentA, ..., root]
  const chainB = getAncestorChain(unitMap, unitB.uid); // [B, parentB, ..., root]
  const indexInB = new Map<string, number>();
  chainB.forEach((u, idx) => indexInB.set(u.uid, idx));

  let lcaUnit: ClanUnit | null = null;
  let distA = -1;
  let distB = -1;

  for (let i = 0; i < chainA.length; i++) {
    const matchIdx = indexInB.get(chainA[i].uid);
    if (matchIdx !== undefined) {
      lcaUnit = chainA[i];
      distA = i;
      distB = matchIdx;
      break;
    }
  }

  if (!lcaUnit) {
    return {
      valid: false,
      labelA,
      labelB,
      aCallsB: 'Chưa xác định',
      bCallsA: 'Chưa xác định',
      relationshipSummary: 'Hai thành viên chưa tìm thấy tổ tiên chung trong dữ liệu hiện tại.',
      generationDiff: unitB.generation - unitA.generation,
      lcaUid: null,
      lcaName: null,
      pathUids: [unitA.uid, unitB.uid],
      steps: ['Kiểm tra lại liên kết cha mẹ (parentUid) của hai cụm hồ sơ.'],
    };
  }

  const pathUpA = chainA.slice(0, distA + 1).map((u) => u.uid);
  const pathDownB = chainB.slice(0, distB).reverse().map((u) => u.uid);
  const pathUids = [...pathUpA, ...pathDownB];
  const lcaName = getUnitLabel(lcaUnit, 'husband');
  const genDiff = unitB.generation - unitA.generation; // negative => B is older gen (higher ancestor)
  const aIsWife = personA.role === 'wife';
  const bIsWife = personB.role === 'wife';

  const steps: string[] = [
    `Tổ tiên chung gần nhất: ${lcaName} (${lcaUnit.generationLabel}).`,
    `${labelA} cách tổ tiên chung ${distA} đời · ${labelB} cách tổ tiên chung ${distB} đời.`,
  ];

  // Direct lineage: B is ancestor of A (distB === 0, distA > 0)
  if (distB === 0 && distA > 0) {
    const aCallsB = applySpouseWrapper(
      getDirectAncestorTerm(distA, bIsWife),
      bIsWife,
      aIsWife,
      false
    );
    const bCallsA = applySpouseWrapper(
      getDirectDescendantTerm(distA),
      aIsWife,
      bIsWife,
      true
    );
    return {
      valid: true,
      labelA,
      labelB,
      aCallsB,
      bCallsA,
      relationshipSummary: `${labelB} là bậc trực hệ trên ${distA} đời của ${labelA}.`,
      generationDiff: genDiff,
      lcaUid: lcaUnit.uid,
      lcaName,
      pathUids,
      steps: [
        ...steps,
        `Quan hệ trực hệ: ${labelB} → ${labelA} (${distA} đời).`,
      ],
    };
  }

  // Direct lineage: A is ancestor of B (distA === 0, distB > 0)
  if (distA === 0 && distB > 0) {
    const aCallsB = applySpouseWrapper(
      getDirectDescendantTerm(distB),
      bIsWife,
      aIsWife,
      true
    );
    const bCallsA = applySpouseWrapper(
      getDirectAncestorTerm(distB, aIsWife),
      aIsWife,
      bIsWife,
      false
    );
    return {
      valid: true,
      labelA,
      labelB,
      aCallsB,
      bCallsA,
      relationshipSummary: `${labelA} là bậc trực hệ trên ${distB} đời của ${labelB}.`,
      generationDiff: genDiff,
      lcaUid: lcaUnit.uid,
      lcaName,
      pathUids,
      steps: [
        ...steps,
        `Quan hệ trực hệ: ${labelA} → ${labelB} (${distB} đời).`,
      ],
    };
  }

  // Collateral (bàng hệ): determine which branch is senior via the children directly below LCA
  const branchRootA = chainA[distA - 1];
  const branchRootB = chainB[distB - 1];
  const branchOrder = comparePaperIdOrder(branchRootA, branchRootB);
  const bBranchOlder = branchOrder > 0; // A > B => B is smaller paperId => B is older branch (cành trên / anh)
  const bBranchText = bBranchOlder ? 'nhánh trên (trưởng hơn)' : 'nhánh dưới (thứ hơn)';
  steps.push(
    `Phân nhánh tại ${lcaName}: ${getUnitLabel(branchRootB)} thuộc ${bBranchText} so với ${getUnitLabel(branchRootA)}.`
  );

  // Same generation (Anh / Chị / Em)
  if (distA === distB) {
    const isSibling = distA === 1;
    const isBTargetDaughter = unitB.isDaughterGroup;
    const isATargetDaughter = unitA.isDaughterGroup;
    const suffix = isSibling ? ' ruột' : ` họ (${distA === 2 ? 'con chú bác' : `đời thứ ${distA} từ tổ chung`})`;

    const rawACallsB = bBranchOlder
      ? isBTargetDaughter
        ? 'Chị'
        : 'Anh'
      : 'Em';
    const rawBCallsA = bBranchOlder
      ? 'Em'
      : isATargetDaughter
      ? 'Chị'
      : 'Anh';

    const aCallsB = applySpouseWrapper(rawACallsB, bIsWife, aIsWife, bBranchOlder);
    const bCallsA = applySpouseWrapper(rawBCallsA, aIsWife, bIsWife, !bBranchOlder);

    return {
      valid: true,
      labelA,
      labelB,
      aCallsB,
      bCallsA,
      relationshipSummary: `${labelA} và ${labelB} cùng thế hệ, là anh/chị/em${suffix}.`,
      generationDiff: 0,
      lcaUid: lcaUnit.uid,
      lcaName,
      pathUids,
      steps,
    };
  }

  // Different generation collateral: diff = |distA - distB|
  const diff = Math.abs(distA - distB);
  const bIsHigher = distB < distA; // B is closer to LCA => B is older generation

  let baseOlderCall = 'Bác';
  let baseYoungerCall = 'Cháu';

  if (diff === 1) {
    if (bIsHigher) {
      baseOlderCall = unitB.isDaughterGroup ? 'Cô' : bBranchOlder ? 'Bác' : 'Chú';
    } else {
      baseOlderCall = unitA.isDaughterGroup ? 'Cô' : !bBranchOlder ? 'Bác' : 'Chú';
    }
    baseYoungerCall = 'Cháu';
  } else if (diff === 2) {
    baseOlderCall = bIsHigher
      ? unitB.isDaughterGroup
        ? 'Bà cô'
        : bBranchOlder
        ? 'Ông bác'
        : 'Ông chú'
      : unitA.isDaughterGroup
      ? 'Bà cô'
      : !bBranchOlder
      ? 'Ông bác'
      : 'Ông chú';
    baseYoungerCall = 'Cháu';
  } else if (diff === 3) {
    baseOlderCall = 'Cụ';
    baseYoungerCall = 'Chắt';
  } else {
    baseOlderCall = `Kỵ / Bậc trên (+${diff} đời)`;
    baseYoungerCall = `Hậu duệ (-${diff} đời)`;
  }

  const aCallsB = bIsHigher
    ? applySpouseWrapper(baseOlderCall, bIsWife, aIsWife, bBranchOlder)
    : applySpouseWrapper(baseYoungerCall, bIsWife, aIsWife, !bBranchOlder);

  const bCallsA = bIsHigher
    ? applySpouseWrapper(baseYoungerCall, aIsWife, bIsWife, bBranchOlder)
    : applySpouseWrapper(baseOlderCall, aIsWife, bIsWife, !bBranchOlder);

  return {
    valid: true,
    labelA,
    labelB,
    aCallsB,
    bCallsA,
    relationshipSummary: bIsHigher
      ? `${labelB} vai vế trên ${labelA} ${diff} đời theo nhánh ${bBranchOlder ? 'trưởng' : 'thứ'}.`
      : `${labelA} vai vế trên ${labelB} ${diff} đời theo nhánh ${!bBranchOlder ? 'trưởng' : 'thứ'}.`,
    generationDiff: genDiff,
    lcaUid: lcaUnit.uid,
    lcaName,
    pathUids,
    steps,
  };
}
