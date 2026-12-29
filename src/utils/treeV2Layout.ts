import type { ClanProfileSettings, ClanUnit } from '../types/genealogy';
import { formatPersonDisplayName, getAncestors } from './genealogyParser';

export interface RectBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type TreeV2PersonKind = 'husband' | 'wife' | 'daughter_group';

export interface TreeV2PersonCard {
  id: string;
  unitUid: string;
  kind: TreeV2PersonKind;
  spouseUid?: string;
  spouseOrder?: number;
  isPrimarySpouse?: boolean;
  title: string;
  name: string;
  displayName: string;
  subtitle: string;
  deceased: boolean;
  isUnknown: boolean;
  isMartyr: boolean;
  isWoundedSoldier: boolean;
  generation: number;
  generationLabel: string;
  paperId: string;
  branchId: string;
  lunarDeathDate?: string;
  statusLabel: string;
  portraitUrl?: string;
  relationshipType?: 'biological' | 'adopted' | 'step';
  marriageStatus?: 'married' | 'divorced' | 'widowed';
  marriageDate?: string;
  motherSpouseUid?: string;
  motherLabel?: string;
  rect: RectBox;
}

export interface TreeV2Cluster {
  unitUid: string;
  unit: ClanUnit;
  parentUid: string | null;
  husbandCard: TreeV2PersonCard;
  wifeCards: TreeV2PersonCard[];
  allCards: TreeV2PersonCard[];
  /** Horizontal marriage bar between husband right-edge and wife-1 left-edge */
  marriageBar?: {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    cx: number;
    cy: number;
    dashed: boolean;
  };
  /** Vertical trunk dropping down from primary marriage junction to connect secondary wives & children */
  marriageTrunk?: {
    x: number;
    yStart: number;
    yEnd: number;
  };
  /** Horizontal spur from vertical trunk to each secondary wife (order >= 2) */
  secondaryWifeSpurs: Array<{
    spouseUid: string;
    x1: number;
    y: number;
    x2: number;
    dashed: boolean;
  }>;
  /** Toggle button anchor for collapsing/expanding children */
  toggleAnchor?: {
    x: number;
    y: number;
    childCount: number;
    isCollapsed: boolean;
  };
  /** Overall bounding box enclosing this cluster's own cards (NOT children) */
  clusterRect: RectBox;
  /** Overall subtree bounding box including visible descendants */
  subtreeRect: RectBox;
  hasChildren: boolean;
  isCollapsed: boolean;
  totalDescendantCount: number;
}

export interface TreeV2Edge {
  id: string;
  fromUid: string;
  toUid: string;
  /** Orthogonal SVG path `d` attribute */
  d: string;
  kind: 'parent_child' | 'marriage_primary' | 'marriage_secondary';
  dashed?: boolean;
  relationTag?: 'adopted' | 'step' | 'divorced';
}

export interface TreeV2LayoutResult {
  clusters: TreeV2Cluster[];
  clusterMap: Map<string, TreeV2Cluster>;
  cards: TreeV2PersonCard[];
  edges: TreeV2Edge[];
  width: number;
  height: number;
  rootUnitUids: string[];
  config: TreeV2LayoutConfig;
}

export interface TreeV2LayoutConfig {
  cardWidth: number;
  cardHeight: number;
  compactCardWidth: number;
  compactCardHeight: number;
  coupleGap: number;
  spouseRowGap: number;
  siblingGap: number;
  levelGap: number;
  paddingX: number;
  paddingY: number;
  compactMode: boolean;
}

export const DEFAULT_TREE_V2_CONFIG: TreeV2LayoutConfig = {
  cardWidth: 168,
  cardHeight: 84,
  compactCardWidth: 144,
  compactCardHeight: 56,
  coupleGap: 54,
  spouseRowGap: 14,
  siblingGap: 28,
  levelGap: 68,
  paddingX: 40,
  paddingY: 36,
  compactMode: false,
};

function getCardStatusLabel(opts: {
  isMartyr: boolean;
  isUnknown: boolean;
  deceased: boolean;
}): string {
  if (opts.isMartyr) return 'Liệt sĩ';
  if (opts.isUnknown) return 'Chưa rõ';
  return opts.deceased ? 'Đã mất' : 'Còn sống';
}

function getCardDimensions(config: TreeV2LayoutConfig): { w: number; h: number } {
  return config.compactMode
    ? { w: config.compactCardWidth, h: config.compactCardHeight }
    : { w: config.cardWidth, h: config.cardHeight };
}

function buildClusterCards(
  unit: ClanUnit,
  x: number,
  y: number,
  config: TreeV2LayoutConfig,
  parentUnit?: ClanUnit
): {
  husbandCard: TreeV2PersonCard;
  wifeCards: TreeV2PersonCard[];
  allCards: TreeV2PersonCard[];
  clusterWidth: number;
  clusterHeight: number;
  marriageBar?: TreeV2Cluster['marriageBar'];
  marriageTrunk?: TreeV2Cluster['marriageTrunk'];
  secondaryWifeSpurs: TreeV2Cluster['secondaryWifeSpurs'];
} {
  const { w, h } = getCardDimensions(config);
  const motherEntry =
    unit.motherSpouseUid && parentUnit
      ? parentUnit.wives.find((wf) => wf.uid === unit.motherSpouseUid)
      : undefined;
  const motherLabel = motherEntry
    ? `Con bà ${motherEntry.name.replace(/^Bà\s+/i, '').trim()}`
    : undefined;

  if (unit.isDaughterGroup) {
    const daughterNames = unit.daughters.map((d) => d.name).filter(Boolean).join(', ');
    const displayName = `${unit.daughters.length} Con gái`;
    const groupCard: TreeV2PersonCard = {
      id: `${unit.uid}:dg`,
      unitUid: unit.uid,
      kind: 'daughter_group',
      title: 'Nhóm con gái',
      name: daughterNames || displayName,
      displayName,
      subtitle: daughterNames || `${unit.generationLabel}`,
      deceased: unit.daughters.length > 0 && unit.daughters.every((d) => d.deceased),
      isUnknown: false,
      isMartyr: false,
      isWoundedSoldier: false,
      generation: unit.generation,
      generationLabel: unit.generationLabel,
      paperId: unit.paperId,
      branchId: unit.branchId,
      statusLabel: `${unit.daughters.length} con gái`,
      relationshipType: unit.relationshipType,
      motherSpouseUid: unit.motherSpouseUid,
      motherLabel,
      rect: { x, y, width: w, height: h },
    };
    return {
      husbandCard: groupCard,
      wifeCards: [],
      allCards: [groupCard],
      clusterWidth: w,
      clusterHeight: h,
      secondaryWifeSpurs: [],
    };
  }

  const husbandDisplay = formatPersonDisplayName(unit.husband.title, unit.husband.name);
  const statusBase = getCardStatusLabel({
    isMartyr: unit.isMartyr,
    isUnknown: unit.husband.isUnknown,
    deceased: unit.husband.deceased,
  });
  const relSuffix =
    unit.relationshipType === 'adopted'
      ? ' · Con nuôi'
      : unit.relationshipType === 'step'
      ? ' · Con riêng'
      : '';
  const husbandCard: TreeV2PersonCard = {
    id: `${unit.uid}:h`,
    unitUid: unit.uid,
    kind: 'husband',
    title: unit.husband.title,
    name: unit.husband.name,
    displayName: husbandDisplay,
    subtitle: [unit.generationLabel, unit.paperId ? `Mã ${unit.paperId}` : '']
      .filter(Boolean)
      .join(' · '),
    deceased: unit.husband.deceased,
    isUnknown: unit.husband.isUnknown,
    isMartyr: unit.isMartyr,
    isWoundedSoldier: unit.isWoundedSoldier,
    generation: unit.generation,
    generationLabel: unit.generationLabel,
    paperId: unit.paperId,
    branchId: unit.branchId,
    lunarDeathDate: unit.lunarDeathDate,
    statusLabel: `${statusBase}${relSuffix}`,
    portraitUrl: unit.portraitUrl,
    relationshipType: unit.relationshipType,
    marriageStatus: unit.marriageStatus,
    marriageDate: unit.marriageDate,
    motherSpouseUid: unit.motherSpouseUid,
    motherLabel,
    rect: { x, y, width: w, height: h },
  };

  // Sort wives by order so Vợ cả is ALWAYS adjacent to husband, Vợ 2/3 stacked underneath Vợ cả.
  const sortedWives = [...unit.wives].sort((a, b) => a.order - b.order);

  if (sortedWives.length === 0) {
    return {
      husbandCard,
      wifeCards: [],
      allCards: [husbandCard],
      clusterWidth: w,
      clusterHeight: h,
      secondaryWifeSpurs: [],
    };
  }

  const wifeX = x + w + config.coupleGap;
  const wifeCards: TreeV2PersonCard[] = sortedWives.map((wife, idx) => {
    const wifeY = y + idx * (h + config.spouseRowGap);
    const isPrimary = idx === 0;
    const roleLabel =
      sortedWives.length > 1
        ? isPrimary
          ? 'Vợ cả'
          : `Vợ thứ ${idx + 1}`
        : 'Vợ';
    return {
      id: `${unit.uid}:w:${wife.uid || idx}`,
      unitUid: unit.uid,
      kind: 'wife',
      spouseUid: wife.uid,
      spouseOrder: wife.order,
      isPrimarySpouse: isPrimary,
      title: wife.title,
      name: wife.name,
      displayName: wife.isUnknown
        ? 'Chưa rõ tên'
        : formatPersonDisplayName(wife.title, wife.name),
      subtitle: `${roleLabel} · ${unit.generationLabel}`,
      deceased: wife.deceased,
      isUnknown: wife.isUnknown,
      isMartyr: false,
      isWoundedSoldier: false,
      generation: unit.generation,
      generationLabel: unit.generationLabel,
      paperId: unit.paperId,
      branchId: unit.branchId,
      lunarDeathDate: wife.lunarDeathDate,
      statusLabel: getCardStatusLabel({
        isMartyr: false,
        isUnknown: wife.isUnknown,
        deceased: wife.deceased,
      }),
      rect: { x: wifeX, y: wifeY, width: w, height: h },
    };
  });

  const barY = Math.round(y + h / 2);
  const barX1 = Math.round(x + w);
  const barX2 = Math.round(wifeX);
  const junctionX = Math.round(barX1 + config.coupleGap / 2);

  const marriageBar: TreeV2Cluster['marriageBar'] = {
    x1: barX1,
    y1: barY,
    x2: barX2,
    y2: barY,
    cx: junctionX,
    cy: barY,
    dashed: Boolean(unit.marriageStatus === 'divorced' || wifeCards[0].isUnknown),
  };

  const secondaryWifeSpurs: TreeV2Cluster['secondaryWifeSpurs'] = wifeCards
    .slice(1)
    .map((wc, sIdx) => ({
      spouseUid: wc.spouseUid || `sec-${sIdx + 2}`,
      x1: junctionX,
      y: wc.rect.y + h / 2,
      x2: wc.rect.x,
      dashed: Boolean(unit.marriageStatus === 'divorced' || wc.isUnknown),
    }));

  const clusterWidth = w * 2 + config.coupleGap;
  const clusterHeight = sortedWives.length * h + (sortedWives.length - 1) * config.spouseRowGap;

  const lastSpurY =
    secondaryWifeSpurs.length > 0
      ? secondaryWifeSpurs[secondaryWifeSpurs.length - 1].y
      : barY;

  const marriageTrunk: TreeV2Cluster['marriageTrunk'] = {
    x: junctionX,
    yStart: barY,
    yEnd: lastSpurY,
  };

  return {
    husbandCard,
    wifeCards,
    allCards: [husbandCard, ...wifeCards],
    clusterWidth,
    clusterHeight,
    marriageBar,
    marriageTrunk,
    secondaryWifeSpurs,
  };
}

function measureClusterSize(unit: ClanUnit, config: TreeV2LayoutConfig): { width: number; height: number } {
  const { w, h } = getCardDimensions(config);
  if (unit.isDaughterGroup || unit.wives.length === 0) {
    return { width: w, height: h };
  }
  const wifeCount = unit.wives.length;
  return {
    width: w * 2 + config.coupleGap,
    height: wifeCount * h + (wifeCount - 1) * config.spouseRowGap,
  };
}

/**
 * Computes deterministic non-overlapping coordinates for Couple Tree V2.
 * Invariants:
 *  - Wife 1 sits horizontally beside Husband with marriage connector bar.
 *  - Wives 2, 3, ... stack vertically directly below Wife 1.
 *  - Children drop orthogonally from the marriage junction (or husband bottom center if single).
 *  - Sibling subtree bounding boxes never overlap horizontally.
 */
export function computeTreeV2Layout(
  units: ClanUnit[],
  options?: {
    collapsedUids?: Set<string>;
    autoExpandedUids?: Set<string>;
    rootUnitUid?: string | null;
    config?: Partial<TreeV2LayoutConfig>;
  }
): TreeV2LayoutResult {
  const config: TreeV2LayoutConfig = {
    ...DEFAULT_TREE_V2_CONFIG,
    ...(options?.config || {}),
  };
  const collapsedUids = options?.collapsedUids || new Set<string>();
  const autoExpandedUids = options?.autoExpandedUids || new Set<string>();

  if (units.length === 0) {
    return {
      clusters: [],
      clusterMap: new Map(),
      cards: [],
      edges: [],
      width: 0,
      height: 0,
      rootUnitUids: [],
      config,
    };
  }

  const unitMap = new Map<string, ClanUnit>();
  for (const u of units) {
    unitMap.set(u.uid, u);
  }

  const childrenMap = new Map<string, ClanUnit[]>();
  const rootUnits: ClanUnit[] = [];

  for (const u of units) {
    if (options?.rootUnitUid) {
      if (u.uid === options.rootUnitUid) {
        rootUnits.push(u);
      }
    } else if (!u.parentUid || !unitMap.has(u.parentUid)) {
      rootUnits.push(u);
    }

    if (u.parentUid && unitMap.has(u.parentUid)) {
      const list = childrenMap.get(u.parentUid) || [];
      list.push(u);
      childrenMap.set(u.parentUid, list);
    }
  }

  // Fallback if specified root was not found
  if (rootUnits.length === 0) {
    for (const u of units) {
      if (!u.parentUid || !unitMap.has(u.parentUid)) {
        rootUnits.push(u);
      }
    }
  }

  // Sort siblings deterministically by paperId segments then name
  const compareUnits = (a: ClanUnit, b: ClanUnit) => {
    const segA = (a.paperId || '').split('.').map((p) => Number.parseInt(p, 10));
    const segB = (b.paperId || '').split('.').map((p) => Number.parseInt(p, 10));
    const len = Math.max(segA.length, segB.length);
    for (let i = 0; i < len; i++) {
      const va = Number.isFinite(segA[i]) ? segA[i] : 9999;
      const vb = Number.isFinite(segB[i]) ? segB[i] : 9999;
      if (va !== vb) return va - vb;
    }
    return a.husband.name.localeCompare(b.husband.name, 'vi');
  };

  rootUnits.sort(compareUnits);
  for (const [, list] of childrenMap) {
    list.sort(compareUnits);
  }

  // Guard against cycles
  const descendantCountCache = new Map<string, number>();
  const countDescendants = (uid: string, visiting: Set<string>): number => {
    if (descendantCountCache.has(uid)) return descendantCountCache.get(uid)!;
    if (visiting.has(uid)) return 0;
    visiting.add(uid);
    const children = childrenMap.get(uid) || [];
    let total = children.length;
    for (const child of children) {
      total += countDescendants(child.uid, visiting);
    }
    visiting.delete(uid);
    descendantCountCache.set(uid, total);
    return total;
  };

  // Pre-measure subtree widths bottom-up
  const subtreeWidthCache = new Map<string, number>();
  const measureSubtreeWidth = (uid: string, visiting: Set<string>): number => {
    if (subtreeWidthCache.has(uid)) return subtreeWidthCache.get(uid)!;
    if (visiting.has(uid)) return 0;
    const unit = unitMap.get(uid);
    if (!unit) return 0;
    visiting.add(uid);
    const selfSize = measureClusterSize(unit, config);
    const children = childrenMap.get(uid) || [];
    const isCollapsed = collapsedUids.has(uid) && !autoExpandedUids.has(uid);

    if (children.length === 0 || isCollapsed) {
      visiting.delete(uid);
      subtreeWidthCache.set(uid, selfSize.width);
      return selfSize.width;
    }

    let childrenRowWidth = 0;
    children.forEach((child, idx) => {
      if (idx > 0) childrenRowWidth += config.siblingGap;
      childrenRowWidth += measureSubtreeWidth(child.uid, visiting);
    });

    const totalWidth = Math.max(selfSize.width, childrenRowWidth);
    visiting.delete(uid);
    subtreeWidthCache.set(uid, totalWidth);
    return totalWidth;
  };

  const clusters: TreeV2Cluster[] = [];
  const clusterMap = new Map<string, TreeV2Cluster>();
  const cards: TreeV2PersonCard[] = [];
  const edges: TreeV2Edge[] = [];
  const placedUids = new Set<string>();

  const placeSubtree = (uid: string, leftX: number, topY: number): TreeV2Cluster | null => {
    if (placedUids.has(uid)) return null;
    const unit = unitMap.get(uid);
    if (!unit) return null;
    placedUids.add(uid);

    const selfSize = measureClusterSize(unit, config);
    const subtreeWidth = measureSubtreeWidth(uid, new Set());
    const clusterX = Math.round(leftX + (subtreeWidth - selfSize.width) / 2);

    const parentUnit = unit.parentUid ? unitMap.get(unit.parentUid) : undefined;
    const built = buildClusterCards(unit, clusterX, topY, config, parentUnit);
    const children = childrenMap.get(uid) || [];
    const hasChildren = children.length > 0;
    const isCollapsed = hasChildren && collapsedUids.has(uid) && !autoExpandedUids.has(uid);
    const totalDescendantCount = countDescendants(uid, new Set());

    // Add primary & secondary marriage edges
    if (built.marriageBar) {
      edges.push({
        id: `mar:${uid}:primary`,
        fromUid: uid,
        toUid: uid,
        kind: 'marriage_primary',
        dashed: built.marriageBar.dashed,
        d: `M ${built.marriageBar.x1} ${built.marriageBar.y1} L ${built.marriageBar.x2} ${built.marriageBar.y2}`,
      });
    }
    if (built.marriageTrunk && built.secondaryWifeSpurs.length > 0) {
      edges.push({
        id: `mar:${uid}:trunk`,
        fromUid: uid,
        toUid: uid,
        kind: 'marriage_secondary',
        d: `M ${built.marriageTrunk.x} ${built.marriageTrunk.yStart} L ${built.marriageTrunk.x} ${built.marriageTrunk.yEnd}`,
      });
      for (const spur of built.secondaryWifeSpurs) {
        edges.push({
          id: `mar:${uid}:sec:${spur.spouseUid}`,
          fromUid: uid,
          toUid: uid,
          kind: 'marriage_secondary',
          dashed: spur.dashed,
          d: `M ${spur.x1} ${spur.y} L ${spur.x2} ${spur.y}`,
        });
      }
    }

    const stemX = built.marriageBar
      ? Math.round(built.marriageBar.cx)
      : Math.round(built.husbandCard.rect.x + built.husbandCard.rect.width / 2);
    const stemStartY = built.marriageBar
      ? Math.round(built.marriageBar.cy)
      : Math.round(topY + built.clusterHeight);

    let maxBottomY = topY + built.clusterHeight;
    const placedChildren: TreeV2Cluster[] = [];

    if (hasChildren && !isCollapsed) {
      const childTopY = topY + built.clusterHeight + config.levelGap;
      let childrenRowWidth = 0;
      children.forEach((child, idx) => {
        if (idx > 0) childrenRowWidth += config.siblingGap;
        childrenRowWidth += measureSubtreeWidth(child.uid, new Set());
      });

      let cursorX = leftX + (subtreeWidth - childrenRowWidth) / 2;
      for (const child of children) {
        const cw = measureSubtreeWidth(child.uid, new Set());
        const childCluster = placeSubtree(child.uid, cursorX, childTopY);
        if (childCluster) {
          placedChildren.push(childCluster);
          maxBottomY = Math.max(
            maxBottomY,
            childCluster.subtreeRect.y + childCluster.subtreeRect.height
          );
        }
        cursorX += cw + config.siblingGap;
      }

      // Draw orthogonal parent-child bus from marriage junction down to each child's husband card top center
      const busY = topY + built.clusterHeight + config.levelGap * 0.52;
      for (const childCluster of placedChildren) {
        const targetX =
          childCluster.husbandCard.rect.x + childCluster.husbandCard.rect.width / 2;
        const targetY = childCluster.husbandCard.rect.y;
        const d =
          `M ${stemX} ${stemStartY} ` +
          `L ${stemX} ${busY} ` +
          `L ${targetX} ${busY} ` +
          `L ${targetX} ${targetY}`;
        const rel = childCluster.unit.relationshipType;
        edges.push({
          id: `pc:${uid}->${childCluster.unitUid}`,
          fromUid: uid,
          toUid: childCluster.unitUid,
          kind: 'parent_child',
          dashed: rel === 'adopted' || rel === 'step',
          relationTag: rel === 'adopted' ? 'adopted' : rel === 'step' ? 'step' : undefined,
          d,
        });
      }
    }

    const cluster: TreeV2Cluster = {
      unitUid: uid,
      unit,
      parentUid: unit.parentUid,
      husbandCard: built.husbandCard,
      wifeCards: built.wifeCards,
      allCards: built.allCards,
      marriageBar: built.marriageBar,
      marriageTrunk: built.marriageTrunk,
      secondaryWifeSpurs: built.secondaryWifeSpurs,
      toggleAnchor: hasChildren
        ? {
            x: stemX,
            y: topY + built.clusterHeight + 12,
            childCount: totalDescendantCount,
            isCollapsed,
          }
        : undefined,
      clusterRect: {
        x: clusterX,
        y: topY,
        width: built.clusterWidth,
        height: built.clusterHeight,
      },
      subtreeRect: {
        x: leftX,
        y: topY,
        width: subtreeWidth,
        height: maxBottomY - topY,
      },
      hasChildren,
      isCollapsed,
      totalDescendantCount,
    };

    clusters.push(cluster);
    clusterMap.set(uid, cluster);
    cards.push(...built.allCards);
    return cluster;
  };

  let cursorRootX = config.paddingX;
  let maxX = config.paddingX;
  let maxY = config.paddingY;

  for (const root of rootUnits) {
    const rw = measureSubtreeWidth(root.uid, new Set());
    const rootCluster = placeSubtree(root.uid, cursorRootX, config.paddingY);
    if (rootCluster) {
      maxX = Math.max(maxX, rootCluster.subtreeRect.x + rootCluster.subtreeRect.width);
      maxY = Math.max(maxY, rootCluster.subtreeRect.y + rootCluster.subtreeRect.height);
    }
    cursorRootX += rw + config.siblingGap * 1.5;
  }

  return {
    clusters,
    clusterMap,
    cards,
    edges,
    width: Math.ceil(maxX + config.paddingX),
    height: Math.ceil(maxY + config.paddingY + 24),
    rootUnitUids: rootUnits.map((r) => r.uid),
    config,
  };
}

export function getRootBreadcrumb(units: ClanUnit[], rootUnitUid: string | null): ClanUnit[] {
  if (!rootUnitUid) return [];
  return getAncestors(units, rootUnitUid);
}

export function rectsIntersect(a: RectBox, b: RectBox, pad = 0): boolean {
  return !(
    a.x + a.width < b.x - pad ||
    a.x > b.x + b.width + pad ||
    a.y + a.height < b.y - pad ||
    a.y > b.y + b.height + pad
  );
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export interface TreeV2SvgExportOptions {
  clanProfile?: ClanProfileSettings;
  redactLivingPii?: boolean;
  posterGridCols?: number;
  posterGridRows?: number;
  showHeader?: boolean;
  dateLabel?: string;
}

/**
 * Generates a true vector SVG of the Couple Tree V2 layout (including side-by-side couples,
 * stacked secondary wives, orthogonal parent-child connectors, optional poster crop grid,
 * and living-person privacy redaction).
 */
export function buildTreeV2SvgString(
  layout: TreeV2LayoutResult,
  options?: TreeV2SvgExportOptions
): { width: number; height: number; svg: string } {
  const headerHeight = options?.showHeader === false ? 0 : 72;
  const width = Math.max(820, layout.width);
  const height = Math.max(420, layout.height + headerHeight);
  const displayName = options?.clanProfile?.displayName || 'Dòng Họ Đỗ Tự Huy';
  const originText = options?.clanProfile?.originRegion
    ? ` · ${options.clanProfile.originRegion}`
    : '';
  const dateText =
    options?.dateLabel || new Date().toLocaleDateString('vi-VN');

  const lines: string[] = [];
  lines.push(`<?xml version="1.0" encoding="UTF-8"?>`);
  lines.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`
  );
  lines.push(`<rect width="100%" height="100%" fill="#FBF9F5"/>`);

  if (headerHeight > 0) {
    lines.push(
      `<rect x="16" y="14" width="${width - 32}" height="52" rx="6" fill="#F3EFE6" stroke="#D6D3D1" stroke-width="1"/>`
    );
    lines.push(
      `<text x="32" y="38" font-family="serif" font-size="20" font-weight="700" fill="#991B1B">GIA PHẢ ${escapeXml(displayName.toUpperCase())}</text>`
    );
    lines.push(
      `<text x="32" y="56" font-family="sans-serif" font-size="11.5" fill="#57534E">Sơ đồ cây V2 (${layout.clusters.length} cụm · ${layout.cards.length} thẻ)${escapeXml(originText)} · Xuất ngày ${escapeXml(dateText)}${options?.redactLivingPii ? ' · Đã ẩn thông tin riêng người còn sống' : ''}</text>`
    );
  }

  lines.push(`<g transform="translate(0, ${headerHeight})">`);

  // Edges
  for (const edge of layout.edges) {
    const stroke = edge.kind === 'parent_child' ? '#A8A29E' : '#991B1B';
    const strokeWidth = edge.kind === 'marriage_primary' ? 2.4 : edge.kind === 'marriage_secondary' ? 1.6 : 1.5;
    const dash = edge.dashed ? ' stroke-dasharray="5 4"' : '';
    lines.push(
      `<path d="${edge.d}" fill="none" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"${dash}/>`
    );
  }

  // Primary marriage link nodes (merged heart + descendant count when collapsed)
  for (const cluster of layout.clusters) {
    if (!cluster.marriageBar) continue;
    const { cx, cy } = cluster.marriageBar;
    const showCount = Boolean(cluster.toggleAnchor?.isCollapsed && cluster.toggleAnchor.childCount > 0);
    if (showCount && cluster.toggleAnchor) {
      lines.push(
        `<circle cx="${cx}" cy="${cy}" r="19" fill="#FBF9F5" stroke="#991B1B" stroke-width="1.6"/>`
      );
      lines.push(
        `<text x="${cx}" y="${cy - 3}" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#991B1B">♥</text>`
      );
      lines.push(
        `<text x="${cx}" y="${cy + 11}" text-anchor="middle" font-family="monospace" font-size="9.5" font-weight="700" fill="#991B1B">+${cluster.toggleAnchor.childCount}</text>`
      );
    } else {
      lines.push(
        `<circle cx="${cx}" cy="${cy}" r="10" fill="#FBF9F5" stroke="#991B1B" stroke-width="1.6"/>`
      );
      lines.push(
        `<text x="${cx}" y="${cy + 3.5}" text-anchor="middle" font-family="sans-serif" font-size="10" fill="#991B1B">♥</text>`
      );
    }
  }

  // Cards
  for (const card of layout.cards) {
    const { x, y, width: cw, height: ch } = card.rect;
    const fill = card.isMartyr
      ? '#FEF2F2'
      : card.kind === 'wife'
      ? '#FAF7F2'
      : card.kind === 'daughter_group'
      ? '#F5F3FF'
      : '#FFFFFF';
    const stroke = card.isMartyr
      ? '#991B1B'
      : card.kind === 'wife'
      ? '#D6CFC4'
      : card.kind === 'daughter_group'
      ? '#C4B5FD'
      : '#C8C0B4';

    const shouldRedactDate = Boolean(options?.redactLivingPii && !card.deceased && !card.isUnknown);
    const metaLine = shouldRedactDate
      ? card.subtitle
      : card.lunarDeathDate
      ? `${card.subtitle} · Giỗ ${card.lunarDeathDate}`
      : card.subtitle;

    lines.push(
      `<rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="${card.isMartyr ? 1.8 : 1.1}"/>`
    );
    const truncatedName =
      card.displayName.length > 22 ? `${card.displayName.slice(0, 21)}…` : card.displayName;
    const truncatedMeta =
      metaLine.length > 28 ? `${metaLine.slice(0, 27)}…` : metaLine;

    lines.push(
      `<text x="${x + 10}" y="${y + 22}" font-family="sans-serif" font-size="11.5" font-weight="600" fill="${card.isMartyr ? '#991B1B' : '#1C1917'}">${escapeXml(truncatedName)}</text>`
    );
    lines.push(
      `<text x="${x + 10}" y="${y + 39}" font-family="sans-serif" font-size="9.5" fill="#57534E">${escapeXml(truncatedMeta)}</text>`
    );
    if (ch >= 70) {
      lines.push(
        `<text x="${x + 10}" y="${y + ch - 12}" font-family="sans-serif" font-size="9" font-weight="600" fill="${card.isMartyr ? '#991B1B' : card.deceased ? '#78716C' : '#047857'}">${escapeXml(card.statusLabel)}</text>`
      );
    }
  }

  lines.push(`</g>`);

  // Optional tiled poster cut grid overlay for A4/A3 wall printing
  const cols = options?.posterGridCols || 0;
  const rows = options?.posterGridRows || 0;
  if (cols > 1 || rows > 1) {
    const cCount = Math.max(1, cols);
    const rCount = Math.max(1, rows);
    const cellW = width / cCount;
    const cellH = height / rCount;
    for (let c = 1; c < cCount; c++) {
      lines.push(
        `<line x1="${c * cellW}" y1="0" x2="${c * cellW}" y2="${height}" stroke="#B91C1C" stroke-width="3" stroke-dasharray="14 10" opacity="0.75"/>`
      );
    }
    for (let r = 1; r < rCount; r++) {
      lines.push(
        `<line x1="0" y1="${r * cellH}" x2="${width}" y2="${r * cellH}" stroke="#B91C1C" stroke-width="3" stroke-dasharray="14 10" opacity="0.75"/>`
      );
    }
    for (let r = 0; r < rCount; r++) {
      for (let c = 0; c < cCount; c++) {
        lines.push(
          `<text x="${c * cellW + 18}" y="${r * cellH + 34}" font-family="monospace" font-size="22" font-weight="700" fill="#991B1B" opacity="0.8">Trang R${r + 1}-C${c + 1}</text>`
        );
      }
    }
  }

  lines.push(`</svg>`);
  return { width, height, svg: lines.join('\n') };
}
