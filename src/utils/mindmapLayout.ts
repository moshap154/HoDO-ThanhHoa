import type { ClanUnit, TreeNode } from '../types/genealogy';

export type LineagePaletteId = 'amber-teal' | 'crimson-blue' | 'plum-forest';

export interface LineagePaletteConfig {
  id: LineagePaletteId;
  label: string;
  ancestorLabel: string;
  descendantLabel: string;
  ancestorSwatch: string;
  descendantSwatch: string;
  ancestorStroke: string;
  descendantStroke: string;
  ancestorNodeClass: string;
  descendantNodeClass: string;
  selectedNodeClass: string;
  ancestorBadgeClass: string;
  descendantBadgeClass: string;
}

export const LINEAGE_PALETTES: Record<LineagePaletteId, LineagePaletteConfig> = {
  'amber-teal': {
    id: 'amber-teal',
    label: 'Vàng đồng & Xanh ngọc',
    ancestorLabel: 'Tổ tiên',
    descendantLabel: 'Hậu duệ',
    ancestorSwatch: '#B45309',
    descendantSwatch: '#0F766E',
    ancestorStroke: '#D97706',
    descendantStroke: '#0D9488',
    ancestorNodeClass:
      'border-2 border-amber-600 dark:border-amber-400 bg-amber-50/90 dark:bg-amber-950/50',
    descendantNodeClass:
      'border-2 border-teal-600 dark:border-teal-400 bg-teal-50/90 dark:bg-teal-950/50',
    selectedNodeClass:
      'border-2 border-stone-950 dark:border-stone-50 ring-2 ring-amber-500/40 bg-white dark:bg-stone-900',
    ancestorBadgeClass: 'text-amber-800 dark:text-amber-300',
    descendantBadgeClass: 'text-teal-800 dark:text-teal-300',
  },
  'crimson-blue': {
    id: 'crimson-blue',
    label: 'Đỏ son & Xanh dương lam',
    ancestorLabel: 'Tổ tiên',
    descendantLabel: 'Hậu duệ',
    ancestorSwatch: '#991B1B',
    descendantSwatch: '#1D4ED8',
    ancestorStroke: '#DC2626',
    descendantStroke: '#2563EB',
    ancestorNodeClass:
      'border-2 border-red-700 dark:border-red-400 bg-red-50/90 dark:bg-red-950/50',
    descendantNodeClass:
      'border-2 border-blue-700 dark:border-blue-400 bg-blue-50/90 dark:bg-blue-950/50',
    selectedNodeClass:
      'border-2 border-stone-950 dark:border-stone-50 ring-2 ring-red-500/40 bg-white dark:bg-stone-900',
    ancestorBadgeClass: 'text-red-800 dark:text-red-300',
    descendantBadgeClass: 'text-blue-800 dark:text-blue-300',
  },
  'plum-forest': {
    id: 'plum-forest',
    label: 'Tím trầm & Xanh lá rừng',
    ancestorLabel: 'Tổ tiên',
    descendantLabel: 'Hậu duệ',
    ancestorSwatch: '#6D28D9',
    descendantSwatch: '#15803D',
    ancestorStroke: '#7C3AED',
    descendantStroke: '#16A34A',
    ancestorNodeClass:
      'border-2 border-violet-700 dark:border-violet-400 bg-violet-50/90 dark:bg-violet-950/50',
    descendantNodeClass:
      'border-2 border-green-700 dark:border-green-400 bg-green-50/90 dark:bg-green-950/50',
    selectedNodeClass:
      'border-2 border-stone-950 dark:border-stone-50 ring-2 ring-violet-500/40 bg-white dark:bg-stone-900',
    ancestorBadgeClass: 'text-violet-800 dark:text-violet-300',
    descendantBadgeClass: 'text-green-800 dark:text-green-300',
  },
};

export interface LineageHighlightSets {
  selectedUid: string | null;
  ancestorUids: Set<string>;
  descendantUids: Set<string>;
  ancestorEdgeKeys: Set<string>;
  descendantEdgeKeys: Set<string>;
}

export function makeEdgeKey(parentUid: string, childUid: string): string {
  return `${parentUid}->${childUid}`;
}

export function computeLineageSets(
  units: ClanUnit[],
  targetUid: string | null
): LineageHighlightSets {
  const ancestorUids = new Set<string>();
  const descendantUids = new Set<string>();
  const ancestorEdgeKeys = new Set<string>();
  const descendantEdgeKeys = new Set<string>();

  if (!targetUid) {
    return {
      selectedUid: null,
      ancestorUids,
      descendantUids,
      ancestorEdgeKeys,
      descendantEdgeKeys,
    };
  }

  const unitMap = new Map<string, ClanUnit>(units.map((u) => [u.uid, u]));
  const target = unitMap.get(targetUid);
  if (!target) {
    return {
      selectedUid: null,
      ancestorUids,
      descendantUids,
      ancestorEdgeKeys,
      descendantEdgeKeys,
    };
  }

  // Walk upward to Khởi Tổ
  let current: ClanUnit | undefined = target;
  const visitedUp = new Set<string>([target.uid]);
  while (current && current.parentUid) {
    const parent = unitMap.get(current.parentUid);
    if (!parent || visitedUp.has(parent.uid)) break;
    visitedUp.add(parent.uid);
    ancestorUids.add(parent.uid);
    ancestorEdgeKeys.add(makeEdgeKey(parent.uid, current.uid));
    current = parent;
  }

  // Walk downward through all descendants
  const childrenMap = new Map<string, ClanUnit[]>();
  for (const u of units) {
    if (u.parentUid) {
      const arr = childrenMap.get(u.parentUid) || [];
      arr.push(u);
      childrenMap.set(u.parentUid, arr);
    }
  }

  const queue: string[] = [target.uid];
  const visitedDown = new Set<string>([target.uid]);
  while (queue.length > 0) {
    const uid = queue.shift()!;
    const children = childrenMap.get(uid) || [];
    for (const child of children) {
      descendantEdgeKeys.add(makeEdgeKey(uid, child.uid));
      if (!visitedDown.has(child.uid)) {
        visitedDown.add(child.uid);
        descendantUids.add(child.uid);
        queue.push(child.uid);
      }
    }
  }

  return {
    selectedUid: target.uid,
    ancestorUids,
    descendantUids,
    ancestorEdgeKeys,
    descendantEdgeKeys,
  };
}

export type LineageRole = 'selected' | 'ancestor' | 'descendant' | 'none';

export function getUnitLineageRole(
  uid: string,
  sets: LineageHighlightSets
): LineageRole {
  if (sets.selectedUid === uid) return 'selected';
  if (sets.ancestorUids.has(uid)) return 'ancestor';
  if (sets.descendantUids.has(uid)) return 'descendant';
  return 'none';
}

export type RadialNodeKind = 'center_top' | 'center_main' | 'branch_circle' | 'outer_label';

export interface RadialBranchTheme {
  index: number; // 1..8
  hex: string;
}

export const RADIAL_BRANCH_COLORS: string[] = [
  '#991B1B', // Nhánh 1: Đỏ son
  '#B45309', // Nhánh 2: Vàng đồng nghệ
  '#BE185D', // Nhánh 3: Hồng trầm
  '#1D4ED8', // Nhánh 4: Xanh dương lam
  '#0F766E', // Nhánh 5: Xanh ngọc lục
  '#15803D', // Nhánh 6: Xanh lá rừng
  '#4338CA', // Nhánh 7: Chàm tím
  '#7C2D12', // Nhánh 8: Nâu đồng trầm
];

export interface MindmapNodePos {
  unit: ClanUnit;
  x: number;
  y: number;
  width: number;
  height: number;
  depth: number;
  hasChildren: boolean;
  isCollapsed: boolean;
  subtreeUnitCount: number;
  angleDeg?: number;
  nodeKind?: RadialNodeKind;
  branchIndex?: number;
  branchColor?: string;
}

export interface MindmapEdgePos {
  key: string;
  parentUid: string;
  childUid: string;
  pathD: string;
  branchColor?: string;
  isInternalCenterEdge?: boolean;
  isBranchArrow?: boolean;
  anchorX?: number;
  anchorY?: number;
  anchorNumber?: number;
}

export interface RadialCenterHubMeta {
  cx: number;
  cy: number;
  radius: number;
  outerRingRadius: number;
}

export interface MindmapLayoutResult {
  nodes: MindmapNodePos[];
  edges: MindmapEdgePos[];
  width: number;
  height: number;
  centerHub?: RadialCenterHubMeta;
}

export function computeHorizontalMindmap(
  roots: TreeNode[],
  collapsedUids: Set<string>,
  autoExpandedUids: Set<string>
): MindmapLayoutResult {
  const nodeWidth = 212;
  const nodeHeight = 68;
  const levelGapX = 264;
  const siblingGapY = 16;
  const padX = 36;
  const padY = 36;

  const nodes: MindmapNodePos[] = [];
  const edges: MindmapEdgePos[] = [];
  let cursorY = padY;
  let maxDepth = 0;

  const placeNode = (treeNode: TreeNode, depth: number): { centerX: number; centerY: number } => {
    if (depth > maxDepth) maxDepth = depth;
    const { unit, children, subtreeUnitCount } = treeNode;
    const hasChildren = children.length > 0;
    const isCollapsed = collapsedUids.has(unit.uid) && !autoExpandedUids.has(unit.uid);
    const visibleChildren = isCollapsed ? [] : children;

    const x = padX + depth * levelGapX;
    let centerY: number;

    if (visibleChildren.length === 0) {
      const y = cursorY;
      cursorY += nodeHeight + siblingGapY;
      centerY = y + nodeHeight / 2;
      nodes.push({
        unit,
        x,
        y,
        width: nodeWidth,
        height: nodeHeight,
        depth,
        hasChildren,
        isCollapsed,
        subtreeUnitCount,
      });
    } else {
      const childCenters = visibleChildren.map((c) => placeNode(c, depth + 1));
      centerY = (childCenters[0].centerY + childCenters[childCenters.length - 1].centerY) / 2;
      const y = centerY - nodeHeight / 2;

      nodes.push({
        unit,
        x,
        y,
        width: nodeWidth,
        height: nodeHeight,
        depth,
        hasChildren,
        isCollapsed,
        subtreeUnitCount,
      });

      const parentRightX = x + nodeWidth;
      visibleChildren.forEach((child, idx) => {
        const childLeftX = padX + (depth + 1) * levelGapX;
        const childCenterY = childCenters[idx].centerY;
        const midX = (parentRightX + childLeftX) / 2;
        edges.push({
          key: makeEdgeKey(unit.uid, child.unit.uid),
          parentUid: unit.uid,
          childUid: child.unit.uid,
          pathD: `M ${parentRightX} ${centerY} C ${midX} ${centerY}, ${midX} ${childCenterY}, ${childLeftX} ${childCenterY}`,
        });
      });
    }

    return { centerX: x + nodeWidth / 2, centerY };
  };

  for (const root of roots) {
    placeNode(root, 0);
  }

  return {
    nodes,
    edges,
    width: Math.max(900, padX * 2 + (maxDepth + 1) * levelGapX),
    height: Math.max(480, cursorY + padY),
  };
}

function getBoxEdgePoint(
  cx: number,
  cy: number,
  w: number,
  h: number,
  toX: number,
  toY: number,
  margin = 4
): { x: number; y: number } {
  const dx = toX - cx;
  const dy = toY - cy;
  if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) {
    return { x: cx, y: cy };
  }
  const halfW = w / 2 + margin;
  const halfH = h / 2 + margin;
  const scaleX = Math.abs(dx) > 0.001 ? halfW / Math.abs(dx) : Infinity;
  const scaleY = Math.abs(dy) > 0.001 ? halfH / Math.abs(dy) : Infinity;
  const t = Math.min(scaleX, scaleY);
  return { x: cx + dx * t, y: cy + dy * t };
}

export function computeRadialMindmap(
  units: ClanUnit[],
  collapsedUids: Set<string>,
  autoExpandedUids: Set<string>,
  preferredCenterUid = 'n_clan_root'
): MindmapLayoutResult {
  const unitMap = new Map(units.map((u) => [u.uid, u]));
  const childrenMap = new Map<string, ClanUnit[]>();

  for (const u of units) {
    if (u.parentUid && unitMap.has(u.parentUid)) {
      const list = childrenMap.get(u.parentUid) || [];
      list.push(u);
      childrenMap.set(u.parentUid, list);
    }
  }

  const centerUnit =
    unitMap.get(preferredCenterUid) ||
    units.find((u) => !u.parentUid || !unitMap.has(u.parentUid)) ||
    units[0];

  if (!centerUnit) {
    return {
      nodes: [],
      edges: [],
      width: 1000,
      height: 1000,
      centerHub: { cx: 500, cy: 500, radius: 140, outerRingRadius: 156 },
    };
  }

  // Ancestor chain inside unified center circle (e.g. Khởi Tổ Tự Huy Uyển Đời -2 -> Cao Cao Tổ Đời -1)
  const aboveCenter: ClanUnit[] = [];
  let curAnc = centerUnit.parentUid ? unitMap.get(centerUnit.parentUid) : undefined;
  const seenAnc = new Set<string>([centerUnit.uid]);
  while (curAnc && !seenAnc.has(curAnc.uid)) {
    seenAnc.add(curAnc.uid);
    aboveCenter.push(curAnc);
    curAnc = curAnc.parentUid ? unitMap.get(curAnc.parentUid) : undefined;
  }

  const getVisibleChildren = (uid: string): ClanUnit[] => {
    const raw = childrenMap.get(uid) || [];
    const isCollapsed = collapsedUids.has(uid) && !autoExpandedUids.has(uid);
    return isCollapsed ? [] : raw;
  };

  const countSubtreeAll = (uid: string, visited: Set<string>): number => {
    const all = childrenMap.get(uid) || [];
    let count = 1;
    for (const c of all) {
      if (!visited.has(c.uid)) {
        visited.add(c.uid);
        count += countSubtreeAll(c.uid, visited);
      }
    }
    return count;
  };

  const countVisibleLeaves = (uid: string, visited: Set<string>): number => {
    const vis = getVisibleChildren(uid);
    if (vis.length === 0) return 1;
    let sum = 0;
    for (const c of vis) {
      if (!visited.has(c.uid)) {
        visited.add(c.uid);
        sum += countVisibleLeaves(c.uid, visited);
      }
    }
    return Math.max(1, sum);
  };

  const getMaxDepth = (uid: string, depth: number, visited: Set<string>): number => {
    const vis = getVisibleChildren(uid);
    if (vis.length === 0) return depth;
    let maxD = depth;
    for (const c of vis) {
      if (!visited.has(c.uid)) {
        visited.add(c.uid);
        maxD = Math.max(maxD, getMaxDepth(c.uid, depth + 1, visited));
      }
    }
    return maxD;
  };

  const centerHubRadius = 140;
  const outerRingRadius = 156;
  const branchCircleSize = 136; // circular diameter for Đời 1 nodes
  const branchCircleRadius = branchCircleSize / 2;
  const ring1Radius = 310;
  const outerLabelWidth = 156;
  const outerLabelHeight = 46;

  const maxDepth = getMaxDepth(centerUnit.uid, 0, new Set([centerUnit.uid]));
  const baseHalfExtent =
    maxDepth <= 1 ? ring1Radius + 160 : ring1Radius + 240 + (maxDepth - 2) * 195;
  const initialSize = Math.max(960, baseHalfExtent * 2);
  const cx = initialSize / 2;
  const cy = initialSize / 2;

  const nodes: MindmapNodePos[] = [];
  const edges: MindmapEdgePos[] = [];

  const centerAllChildren = childrenMap.get(centerUnit.uid) || [];
  const centerCollapsed =
    collapsedUids.has(centerUnit.uid) && !autoExpandedUids.has(centerUnit.uid);

  // Place Đời -1 (Cao Cao Tổ) & Đời -2 (Khởi Tổ) inside the unified center circle
  const centerMainW = 224;
  const centerMainH = aboveCenter.length > 0 ? 84 : 112;
  const centerMainY = aboveCenter.length > 0 ? cy + 40 - centerMainH / 2 : cy - centerMainH / 2;

  nodes.push({
    unit: centerUnit,
    x: cx - centerMainW / 2,
    y: centerMainY,
    width: centerMainW,
    height: centerMainH,
    depth: 0,
    hasChildren: centerAllChildren.length > 0,
    isCollapsed: centerCollapsed,
    subtreeUnitCount: countSubtreeAll(centerUnit.uid, new Set([centerUnit.uid])),
    nodeKind: 'center_main',
  });

  aboveCenter.forEach((anc, idx) => {
    const ancW = 200;
    const ancH = 74;
    const ancY = cy - 56 - idx * 82 - ancH / 2;
    nodes.push({
      unit: anc,
      x: cx - ancW / 2,
      y: ancY,
      width: ancW,
      height: ancH,
      depth: -(idx + 1),
      hasChildren: true,
      isCollapsed: false,
      subtreeUnitCount: 1,
      nodeKind: 'center_top',
    });

    const childTopY = idx === 0 ? centerMainY : cy - 56 - (idx - 1) * 82 - ancH / 2;
    edges.push({
      key: makeEdgeKey(anc.uid, idx === 0 ? centerUnit.uid : aboveCenter[idx - 1].uid),
      parentUid: anc.uid,
      childUid: idx === 0 ? centerUnit.uid : aboveCenter[idx - 1].uid,
      pathD: `M ${cx} ${ancY + ancH + 2} L ${cx} ${childTopY - 4}`,
      isInternalCenterEdge: true,
    });
  });

  // Distribute branch hubs around 360° symmetrically so 0-child branches (4, 5) and heavy branches (7, 8) balance opposite sides
  const branchRoots = getVisibleChildren(centerUnit.uid);
  if (branchRoots.length > 0) {
    const stepDeg = 360 / branchRoots.length;
    const startDeg = -112.5;
    const visited = new Set<string>([centerUnit.uid]);

    // Build original 1-based branch index & color map before visual ring reordering
    const branchMetaMap = new Map<string, { branchIndex: number; branchColor: string }>();
    branchRoots.forEach((b, idx) => {
      branchMetaMap.set(b.uid, {
        branchIndex: idx + 1,
        branchColor: RADIAL_BRANCH_COLORS[idx % RADIAL_BRANCH_COLORS.length],
      });
    });

    // Balanced visual ring order: places Nhánh 4 & Nhánh 5 opposite each other, and Nhánh 7 & Nhánh 8 opposite each other
    const PREFERRED_RING_ORDER = ['n_1', 'n_2', 'n_4', 'n_7', 'n_3', 'n_6', 'n_5', 'n_8'];
    const orderedBranches = [...branchRoots].sort((a, b) => {
      const ia = PREFERRED_RING_ORDER.indexOf(a.uid);
      const ib = PREFERRED_RING_ORDER.indexOf(b.uid);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return (branchMetaMap.get(a.uid)?.branchIndex ?? 0) - (branchMetaMap.get(b.uid)?.branchIndex ?? 0);
    });

    const placeOuterDescendants = (
      unit: ClanUnit,
      parentUid: string,
      parentCx: number,
      parentCy: number,
      parentIsCircle: boolean,
      depth: number,
      rayDeg: number,
      sectorSpanDeg: number,
      branchIndex: number,
      branchColor: string
    ) => {
      const distFromParent =
        depth === 2
          ? Math.max(198, Math.min(240, 178 + (sectorSpanDeg > 75 ? 24 : 0)))
          : 175;
      const rayRad = (rayDeg * Math.PI) / 180;
      const nx = parentCx + distFromParent * Math.cos(rayRad);
      const ny = parentCy + distFromParent * Math.sin(rayRad);

      const allChildren = childrenMap.get(unit.uid) || [];
      const isCollapsed = collapsedUids.has(unit.uid) && !autoExpandedUids.has(unit.uid);

      nodes.push({
        unit,
        x: nx - outerLabelWidth / 2,
        y: ny - outerLabelHeight / 2,
        width: outerLabelWidth,
        height: outerLabelHeight,
        depth,
        hasChildren: allChildren.length > 0,
        isCollapsed,
        subtreeUnitCount: countSubtreeAll(unit.uid, new Set([unit.uid])),
        angleDeg: rayDeg,
        nodeKind: 'outer_label',
        branchIndex,
        branchColor,
      });

      const startPt = parentIsCircle
        ? {
            x: parentCx + (branchCircleRadius + 3) * Math.cos(rayRad),
            y: parentCy + (branchCircleRadius + 3) * Math.sin(rayRad),
          }
        : getBoxEdgePoint(parentCx, parentCy, outerLabelWidth, outerLabelHeight, nx, ny, 4);

      const endPt = getBoxEdgePoint(
        nx,
        ny,
        outerLabelWidth,
        outerLabelHeight,
        parentCx,
        parentCy,
        6
      );

      edges.push({
        key: makeEdgeKey(parentUid, unit.uid),
        parentUid,
        childUid: unit.uid,
        pathD: `M ${startPt.x} ${startPt.y} L ${endPt.x} ${endPt.y}`,
        branchColor,
      });

      const visChildren = getVisibleChildren(unit.uid);
      if (visChildren.length > 0) {
        const fanTotal = Math.min(82, Math.max(28, (visChildren.length - 1) * 24));
        const childStart = rayDeg - fanTotal / 2;
        const childWeights = visChildren.map((c) => countVisibleLeaves(c.uid, new Set([c.uid])));
        const totalW = childWeights.reduce((a, b) => a + b, 0);
        let cur = childStart;
        visChildren.forEach((child, ci) => {
          const span =
            visChildren.length === 1 ? 0 : (fanTotal * childWeights[ci]) / Math.max(1, totalW);
          const childAngle = visChildren.length === 1 ? rayDeg : cur + span / 2;
          if (!visited.has(child.uid)) {
            visited.add(child.uid);
            placeOuterDescendants(
              child,
              unit.uid,
              nx,
              ny,
              false,
              depth + 1,
              childAngle,
              Math.max(24, span),
              branchIndex,
              branchColor
            );
          }
          cur += span;
        });
      }
    };

    orderedBranches.forEach((branch, slotIdx) => {
      visited.add(branch.uid);
      const branchDeg = startDeg + slotIdx * stepDeg;
      const branchRad = (branchDeg * Math.PI) / 180;
      const bx = cx + ring1Radius * Math.cos(branchRad);
      const by = cy + ring1Radius * Math.sin(branchRad);
      const meta = branchMetaMap.get(branch.uid) || {
        branchIndex: slotIdx + 1,
        branchColor: RADIAL_BRANCH_COLORS[slotIdx % RADIAL_BRANCH_COLORS.length],
      };
      const { branchIndex, branchColor } = meta;

      const allChildren = childrenMap.get(branch.uid) || [];
      const isCollapsed = collapsedUids.has(branch.uid) && !autoExpandedUids.has(branch.uid);

      nodes.push({
        unit: branch,
        x: bx - branchCircleRadius,
        y: by - branchCircleRadius,
        width: branchCircleSize,
        height: branchCircleSize,
        depth: 1,
        hasChildren: allChildren.length > 0,
        isCollapsed,
        subtreeUnitCount: countSubtreeAll(branch.uid, new Set([branch.uid])),
        angleDeg: branchDeg,
        nodeKind: 'branch_circle',
        branchIndex,
        branchColor,
      });

      const anchorX = cx + outerRingRadius * Math.cos(branchRad);
      const anchorY = cy + outerRingRadius * Math.sin(branchRad);
      const arrowStartR = outerRingRadius + 16;
      const arrowEndR = ring1Radius - branchCircleRadius - 8;

      edges.push({
        key: makeEdgeKey(centerUnit.uid, branch.uid),
        parentUid: centerUnit.uid,
        childUid: branch.uid,
        pathD: `M ${cx + arrowStartR * Math.cos(branchRad)} ${
          cy + arrowStartR * Math.sin(branchRad)
        } L ${cx + arrowEndR * Math.cos(branchRad)} ${cy + arrowEndR * Math.sin(branchRad)}`,
        branchColor,
        isBranchArrow: true,
        anchorX,
        anchorY,
        anchorNumber: branchIndex,
      });

      const visChildren = getVisibleChildren(branch.uid);
      if (visChildren.length > 0) {
        const prevBranch =
          orderedBranches[(slotIdx - 1 + orderedBranches.length) % orderedBranches.length];
        const nextBranch = orderedBranches[(slotIdx + 1) % orderedBranches.length];
        const prevEmpty = getVisibleChildren(prevBranch.uid).length === 0;
        const nextEmpty = getVisibleChildren(nextBranch.uid).length === 0;
        const emptyBiasDeg = prevEmpty && !nextEmpty ? -15 : nextEmpty && !prevEmpty ? 15 : 0;

        // Fan Đời 2 children outward, leaning gracefully toward any adjacent empty branch slot
        const maxFan = Math.min(108, Math.max(34, (visChildren.length - 1) * 21));
        const fanCenter = branchDeg + emptyBiasDeg;
        const childStart = fanCenter - maxFan / 2;
        const childStep = visChildren.length === 1 ? 0 : maxFan / (visChildren.length - 1);

        visChildren.forEach((child, ci) => {
          const childDeg = visChildren.length === 1 ? branchDeg : childStart + ci * childStep;
          if (!visited.has(child.uid)) {
            visited.add(child.uid);
            placeOuterDescendants(
              child,
              branch.uid,
              bx,
              by,
              true,
              2,
              childDeg,
              Math.max(24, maxFan / visChildren.length),
              branchIndex,
              branchColor
            );
          }
        });
      }
    });
  }

  // Collision relaxation pass for outer_label nodes (depth >= 2) pushing outward from center
  const padGap = 10;
  const nodeByUid = new Map(nodes.map((n) => [n.unit.uid, n]));
  for (let pass = 0; pass < 48; pass++) {
    let moved = false;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      if (a.nodeKind !== 'outer_label') continue;
      for (let j = 0; j < nodes.length; j++) {
        if (i === j) continue;
        const b = nodes[j];
        if (b.nodeKind === 'center_top' || b.nodeKind === 'center_main') continue;

        const overlapX = a.x - padGap < b.x + b.width && a.x + a.width + padGap > b.x;
        const overlapY = a.y - padGap < b.y + b.height && a.y + a.height + padGap > b.y;
        if (overlapX && overlapY) {
          const aDist = Math.hypot(a.x + a.width / 2 - cx, a.y + a.height / 2 - cy);
          const bDist = Math.hypot(b.x + b.width / 2 - cx, b.y + b.height / 2 - cy);
          const target =
            b.nodeKind !== 'outer_label' || a.depth > b.depth || (a.depth === b.depth && aDist >= bDist)
              ? a
              : b;
          if (target.nodeKind !== 'outer_label') continue;
          const tCx = target.x + target.width / 2;
          const tCy = target.y + target.height / 2;
          const outwardRad = Math.atan2(tCy - cy, tCx - cx);
          target.x += 20 * Math.cos(outwardRad);
          target.y += 20 * Math.sin(outwardRad);
          moved = true;
        }
      }
    }
    if (!moved) break;
  }

  // Normalize bounding box symmetrically around center hub so center stays cleanly centered
  let maxHalfSpan = initialSize / 2;
  for (const n of nodes) {
    maxHalfSpan = Math.max(
      maxHalfSpan,
      Math.abs(n.x - cx) + 44,
      Math.abs(n.x + n.width - cx) + 44,
      Math.abs(n.y - cy) + 44,
      Math.abs(n.y + n.height - cy) + 44
    );
  }
  const finalSize = Math.ceil(maxHalfSpan * 2);
  const finalCx = finalSize / 2;
  const finalCy = finalSize / 2;
  const deltaX = finalCx - cx;
  const deltaY = finalCy - cy;

  if (deltaX !== 0 || deltaY !== 0) {
    for (const n of nodes) {
      n.x += deltaX;
      n.y += deltaY;
    }
  }

  // Recompute all edge endpoints cleanly after collision relaxation and symmetric recentering
  for (const edge of edges) {
    const pNode = nodeByUid.get(edge.parentUid);
    const cNode = nodeByUid.get(edge.childUid);
    if (!pNode || !cNode) continue;

    if (edge.isInternalCenterEdge) {
      edge.pathD = `M ${finalCx} ${pNode.y + pNode.height + 2} L ${finalCx} ${cNode.y - 5}`;
    } else if (edge.isBranchArrow) {
      const branchDeg = cNode.angleDeg ?? 0;
      const branchRad = (branchDeg * Math.PI) / 180;
      edge.anchorX = finalCx + outerRingRadius * Math.cos(branchRad);
      edge.anchorY = finalCy + outerRingRadius * Math.sin(branchRad);
      const startR = outerRingRadius + 16;
      const endR = ring1Radius - branchCircleRadius - 8;
      edge.pathD = `M ${finalCx + startR * Math.cos(branchRad)} ${
        finalCy + startR * Math.sin(branchRad)
      } L ${finalCx + endR * Math.cos(branchRad)} ${finalCy + endR * Math.sin(branchRad)}`;
    } else {
      const pCx = pNode.x + pNode.width / 2;
      const pCy = pNode.y + pNode.height / 2;
      const cCx = cNode.x + cNode.width / 2;
      const cCy = cNode.y + cNode.height / 2;
      const rayRad = Math.atan2(cCy - pCy, cCx - pCx);
      const startPt =
        pNode.nodeKind === 'branch_circle'
          ? {
              x: pCx + (branchCircleRadius + 3) * Math.cos(rayRad),
              y: pCy + (branchCircleRadius + 3) * Math.sin(rayRad),
            }
          : getBoxEdgePoint(pCx, pCy, pNode.width, pNode.height, cCx, cCy, 4);
      const endPt = getBoxEdgePoint(cCx, cCy, cNode.width, cNode.height, pCx, pCy, 6);
      edge.pathD = `M ${startPt.x} ${startPt.y} L ${endPt.x} ${endPt.y}`;
    }
  }

  return {
    nodes,
    edges,
    width: finalSize,
    height: finalSize,
    centerHub: {
      cx: finalCx,
      cy: finalCy,
      radius: centerHubRadius,
      outerRingRadius,
    },
  };
}
