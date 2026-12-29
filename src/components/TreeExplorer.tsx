import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Crosshair,
  FoldVertical,
  Maximize2,
  Minimize2,
  RotateCcw,
  Search,
  UserCheck,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  BranchSummary,
  ClanProfileSettings,
  ClanUnit,
  ParsedClanDataset,
  TreeNode,
} from '../types/genealogy';
import {
  buildTreeHierarchy,
  filterUnits,
  formatPersonDisplayName,
  getAncestors,
} from '../utils/genealogyParser';
import {
  computeLineageSets,
  getUnitLineageRole,
  LINEAGE_PALETTES,
  makeEdgeKey,
  type LineageHighlightSets,
  type LineagePaletteConfig,
  type LineagePaletteId,
} from '../utils/mindmapLayout';
import {
  clampCameraPan,
  clampZoom,
  computeCenteredCamera,
  computeFocusCameraOnTarget,
  computeNextZoomFromWheel,
  zoomCameraAtPoint,
  type CameraState,
} from '../utils/zoomHelpers';
import {
  downloadClanExportPng,
  downloadClanExportSvg,
  downloadPngFromSvgString,
  downloadSvgString,
  type ClanExportActions,
} from '../utils/clanExport';
import {
  buildTreeV2SvgString,
  computeTreeV2Layout,
  type TreeV2LayoutResult,
} from '../utils/treeV2Layout';
import { MindmapCanvas } from './MindmapCanvas';
import { TreeV2Canvas } from './TreeV2Canvas';

const MIN_TREE_ZOOM = 0.35;
const MAX_TREE_ZOOM = 1.8;

export type TreeViewMode = 'diagram' | 'list' | 'mindmap' | 'timeline';

interface TreeExplorerProps {
  dataset: ParsedClanDataset;
  clanProfile?: ClanProfileSettings;
  elderMode: boolean;
  reducedMotion?: boolean;
  focusMode: 'all' | 'ancestors' | 'descendants';
  focusUnitUid: string | null;
  highlightedUnitUid: string | null;
  flyToRequest?: { uid: string; seq: number } | null;
  lineagePalette: LineagePaletteId;
  onChangeFocus: (mode: 'all' | 'ancestors' | 'descendants', uid: string | null) => void;
  onHighlightUnit: (uid: string | null) => void;
  onRequestFlyTo?: (uid: string) => void;
  onOpenProfile: (uid: string) => void;
  onChangeLineagePalette: (paletteId: LineagePaletteId) => void;
  onRegisterExportHandlers?: (actions: ClanExportActions | null) => void;
  onOpenQuickSearch?: () => void;
  onOpenKinship?: (initialUnitUid?: string | null) => void;
  onOpenPrintPoster?: () => void;
  dynamicRootUid?: string | null;
  onChangeDynamicRoot?: (uid: string | null) => void;
  kinshipPathUids?: Set<string>;
  onClearKinshipPath?: () => void;
  onQuickAddChild?: (unit: ClanUnit) => void;
}

const PALETTE_ORDER: LineagePaletteId[] = ['amber-teal', 'crimson-blue', 'plum-forest'];

export const TreeExplorer: React.FC<TreeExplorerProps> = ({
  dataset,
  clanProfile,
  elderMode,
  reducedMotion = false,
  focusMode,
  focusUnitUid,
  highlightedUnitUid,
  flyToRequest,
  lineagePalette,
  onChangeFocus,
  onHighlightUnit,
  onRequestFlyTo,
  onOpenProfile,
  onChangeLineagePalette,
  onRegisterExportHandlers,
  onOpenQuickSearch,
  onOpenKinship,
  onOpenPrintPoster,
  dynamicRootUid = null,
  onChangeDynamicRoot,
  kinshipPathUids,
  onClearKinshipPath,
  onQuickAddChild,
}) => {
  const [viewMode, setViewMode] = useState<TreeViewMode>(elderMode ? 'list' : 'diagram');
  const [treeVersion, setTreeVersion] = useState<'v2' | 'v1'>('v2');
  const [selectedBranchId, setSelectedBranchId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [compactMode, setCompactMode] = useState<boolean>(false);
  const [camera, setCamera] = useState<CameraState>({ x: 0, y: 24, zoom: 0.85 });
  const [v2ResetSignal, setV2ResetSignal] = useState(0);
  const [v2CenterSignal, setV2CenterSignal] = useState(0);
  const latestV2LayoutRef = useRef<TreeV2LayoutResult | null>(null);
  const [isFlying, setIsFlying] = useState(false);
  const [pulsingUid, setPulsingUid] = useState<string | null>(null);
  const [collapsedUids, setCollapsedUids] = useState<Set<string>>(() => {
    // Collapse generation >= 1 initially so Khởi Tổ, Cao Cao Tổ, and all 8 branch roots fit cleanly in viewport.
    const initial = new Set<string>();
    for (const u of dataset.units) {
      if (u.generation >= 1) {
        initial.add(u.uid);
      }
    }
    return initial;
  });

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<CameraState>(camera);
  cameraRef.current = camera;
  const contentSizeRef = useRef<{ width: number; height: number }>({ width: 1200, height: 480 });
  const handledFlySeqRef = useRef<number>(0);
  const flyTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; camX: number; camY: number }>({
    x: 0,
    y: 0,
    camX: 0,
    camY: 0,
  });

  const palette = LINEAGE_PALETTES[lineagePalette];

  const lineageSets = useMemo(
    () => computeLineageSets(dataset.units, highlightedUnitUid),
    [dataset.units, highlightedUnitUid]
  );

  // Ensure ancestor chain of the highlighted / fly-to unit is expanded & visible across filters
  useEffect(() => {
    const targetUid = flyToRequest?.uid || highlightedUnitUid;
    if (!targetUid) return;
    const ancestors = getAncestors(dataset.units, targetUid);
    setCollapsedUids((prev) => {
      let changed = false;
      const next = new Set(prev);
      for (const anc of ancestors) {
        if (anc.uid !== targetUid && next.has(anc.uid)) {
          next.delete(anc.uid);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [highlightedUnitUid, flyToRequest, viewMode, dataset.units]);

  const matchedUids = useMemo(() => {
    if (!searchQuery.trim()) return new Set<string>();
    const results = filterUnits(dataset.units, {
      query: searchQuery,
      branchId: selectedBranchId,
    });
    return new Set(results.map((u) => u.uid));
  }, [dataset.units, searchQuery, selectedBranchId]);

  const effectiveUnits = useMemo(() => {
    if (focusMode === 'ancestors' && focusUnitUid) {
      return getAncestors(dataset.units, focusUnitUid);
    }
    if (focusMode === 'descendants' && focusUnitUid) {
      const target = dataset.units.find((u) => u.uid === focusUnitUid);
      if (!target) return dataset.units;
      const childrenMap = new Map<string, ClanUnit[]>();
      for (const u of dataset.units) {
        if (u.parentUid) {
          const list = childrenMap.get(u.parentUid) || [];
          list.push(u);
          childrenMap.set(u.parentUid, list);
        }
      }
      const sub: ClanUnit[] = [target];
      const queue = [target.uid];
      const seen = new Set([target.uid]);
      while (queue.length > 0) {
        const cur = queue.shift()!;
        for (const c of childrenMap.get(cur) || []) {
          if (!seen.has(c.uid)) {
            seen.add(c.uid);
            sub.push(c);
            queue.push(c.uid);
          }
        }
      }
      return sub;
    }
    if (selectedBranchId !== 'all') {
      const branchRoot = dataset.branches.find((b) => b.branchId === selectedBranchId);
      if (branchRoot) {
        const ancestors = getAncestors(dataset.units, branchRoot.rootUid);
        const branchUnits = dataset.units.filter((u) => u.branchId === selectedBranchId);
        const map = new Map<string, ClanUnit>();
        for (const u of [...ancestors, ...branchUnits]) {
          map.set(u.uid, u);
        }
        return Array.from(map.values());
      }
    }
    return dataset.units;
  }, [dataset.units, dataset.branches, focusMode, focusUnitUid, selectedBranchId]);

  const treeRoots = useMemo(() => {
    if (focusMode === 'descendants' && focusUnitUid) {
      return buildTreeHierarchy(effectiveUnits, focusUnitUid);
    }
    return buildTreeHierarchy(effectiveUnits);
  }, [effectiveUnits, focusMode, focusUnitUid]);

  // Auto-expand ancestors of search matches so matches are always visible
  const autoExpandedForSearch = useMemo(() => {
    if (matchedUids.size === 0) return new Set<string>();
    const expand = new Set<string>();
    for (const uid of matchedUids) {
      for (const anc of getAncestors(dataset.units, uid)) {
        expand.add(anc.uid);
      }
    }
    return expand;
  }, [matchedUids, dataset.units]);

  const toggleCollapse = (uid: string) => {
    setCollapsedUids((prev) => {
      const next = new Set(prev);
      if (next.has(uid)) next.delete(uid);
      else next.add(uid);
      return next;
    });
  };

  const expandAll = () => setCollapsedUids(new Set());
  const collapseToBranches = () => {
    const next = new Set<string>();
    for (const u of dataset.units) {
      if (u.generation >= 1) next.add(u.uid);
    }
    setCollapsedUids(next);
  };
  const expandToGeneration2 = () => {
    const next = new Set<string>();
    for (const u of dataset.units) {
      if (u.generation >= 2) next.add(u.uid);
    }
    setCollapsedUids(next);
  };

  const isLevel2Expanded = useMemo(() => {
    const branchRoots = dataset.units.filter(
      (u) =>
        u.generation === 1 &&
        dataset.units.some((c) => c.parentUid === u.uid)
    );
    return branchRoots.length > 0 && branchRoots.every((b) => !collapsedUids.has(b.uid));
  }, [dataset.units, collapsedUids]);

  const centerTreeViewport = useCallback(
    (overrideZoom?: number) => {
      const vp = viewportRef.current;
      const content = contentRef.current;
      if (!vp) return;
      if (content && content.offsetWidth > 0 && content.offsetHeight > 0) {
        contentSizeRef.current = { width: content.offsetWidth, height: content.offsetHeight };
      }
      if (elderMode) {
        const targetLeft = Math.max(0, (vp.scrollWidth - vp.clientWidth) / 2);
        vp.scrollTo({ left: targetLeft, top: 0 });
        return;
      }
      const next = computeCenteredCamera(
        overrideZoom ?? cameraRef.current.zoom,
        vp.clientWidth,
        vp.clientHeight,
        contentSizeRef.current.width,
        contentSizeRef.current.height,
        'top-center'
      );
      cameraRef.current = next;
      setCamera(next);
    },
    [elderMode]
  );

  // Track unscaled tree dimensions cleanly via ResizeObserver
  useLayoutEffect(() => {
    if (viewMode !== 'diagram') return;
    const el = contentRef.current;
    if (!el) return;
    const updateSize = () => {
      if (el.offsetWidth > 0 && el.offsetHeight > 0) {
        contentSizeRef.current = { width: el.offsetWidth, height: el.offsetHeight };
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [viewMode, treeRoots, collapsedUids, autoExpandedForSearch, compactMode]);

  useLayoutEffect(() => {
    if (viewMode !== 'diagram') return;
    if (flyToRequest && flyToRequest.seq !== handledFlySeqRef.current) {
      return;
    }
    centerTreeViewport();
  }, [viewMode, selectedBranchId, focusMode, focusUnitUid, elderMode, centerTreeViewport, flyToRequest]);

  // If branch filter hides the fly-to target, clear branch filter so target renders
  useEffect(() => {
    if (!flyToRequest || flyToRequest.seq === handledFlySeqRef.current) return;
    if (selectedBranchId !== 'all' && !effectiveUnits.some((u) => u.uid === flyToRequest.uid)) {
      setSelectedBranchId('all');
    }
  }, [flyToRequest, selectedBranchId, effectiveUnits]);

  // Fly smoothly straight to the highlighted node when "Tô sáng trên phả đồ" is triggered
  useEffect(() => {
    if (!flyToRequest || flyToRequest.seq === handledFlySeqRef.current) return;
    if (viewMode === 'mindmap') return; // Handled directly inside MindmapCanvas

    const targetUid = flyToRequest.uid;
    const ancestors = getAncestors(dataset.units, targetUid);
    const hasCollapsedAncestor = ancestors.some(
      (anc) => anc.uid !== targetUid && collapsedUids.has(anc.uid)
    );
    if (hasCollapsedAncestor) return;

    const triggerPulse = () => {
      if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
      setPulsingUid(targetUid);
      pulseTimerRef.current = window.setTimeout(() => {
        setPulsingUid((curr) => (curr === targetUid ? null : curr));
      }, 2000);
    };

    if (viewMode === 'list' || viewMode === 'timeline') {
      const nodeEl = document.querySelector<HTMLElement>(
        `[data-unit-uid="${CSS.escape(targetUid)}"]`
      );
      if (!nodeEl) return;
      handledFlySeqRef.current = flyToRequest.seq;
      nodeEl.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'center',
      });
      triggerPulse();
      return;
    }

    // Diagram view
    const vp = viewportRef.current;
    const contentEl = contentRef.current;
    if (!vp || !contentEl) return;
    const targetEl = contentEl.querySelector<HTMLElement>(
      `[data-unit-uid="${CSS.escape(targetUid)}"]`
    );
    if (!targetEl) return;

    handledFlySeqRef.current = flyToRequest.seq;

    if (elderMode) {
      targetEl.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'center',
        inline: 'center',
      });
      triggerPulse();
      return;
    }

    const rafId = window.requestAnimationFrame(() => {
      const vpNow = viewportRef.current;
      const contentNow = contentRef.current;
      if (!vpNow || !contentNow) return;
      const nodeNow = contentNow.querySelector<HTMLElement>(
        `[data-unit-uid="${CSS.escape(targetUid)}"]`
      );
      if (!nodeNow) return;

      const cWidth = contentNow.offsetWidth || contentSizeRef.current.width;
      const cHeight = contentNow.offsetHeight || contentSizeRef.current.height;
      contentSizeRef.current = { width: cWidth, height: cHeight };

      const contentRect = contentNow.getBoundingClientRect();
      const targetRect = nodeNow.getBoundingClientRect();
      const scaleX = cWidth > 0 && contentRect.width > 0 ? contentRect.width / cWidth : cameraRef.current.zoom;
      const scaleY = cHeight > 0 && contentRect.height > 0 ? contentRect.height / cHeight : scaleX;

      const targetCenterX = (targetRect.left + targetRect.width / 2 - contentRect.left) / scaleX;
      const targetCenterY = (targetRect.top + targetRect.height / 2 - contentRect.top) / scaleY;

      const desiredZoom = clampZoom(
        Math.max(cameraRef.current.zoom, 0.95),
        MIN_TREE_ZOOM,
        MAX_TREE_ZOOM
      );

      const nextCam = computeFocusCameraOnTarget({
        vpWidth: vpNow.clientWidth,
        vpHeight: vpNow.clientHeight,
        contentWidth: cWidth,
        contentHeight: cHeight,
        targetCenterX,
        targetCenterY,
        targetZoom: desiredZoom,
      });

      if (flyTimerRef.current) window.clearTimeout(flyTimerRef.current);
      vpNow.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'center',
      });
      setIsFlying(!reducedMotion);
      cameraRef.current = nextCam;
      setCamera(nextCam);
      triggerPulse();

      if (!reducedMotion) {
        flyTimerRef.current = window.setTimeout(() => {
          setIsFlying(false);
        }, 560);
      }
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [flyToRequest, viewMode, dataset.units, collapsedUids, elderMode, reducedMotion, treeRoots]);

  // Non-passive wheel listener for exact cursor-centered zoom on the interactive tree canvas
  useEffect(() => {
    if (viewMode !== 'diagram' || elderMode) return;
    const vp = viewportRef.current;
    if (!vp) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.deltaY === 0) return;
      e.preventDefault();

      const content = contentRef.current;
      if (content && content.offsetWidth > 0 && content.offsetHeight > 0) {
        contentSizeRef.current = { width: content.offsetWidth, height: content.offsetHeight };
      }

      const current = cameraRef.current;
      const nextZoom = computeNextZoomFromWheel(
        current.zoom,
        e.deltaY,
        MIN_TREE_ZOOM,
        MAX_TREE_ZOOM,
        { ctrlKey: e.ctrlKey, deltaMode: e.deltaMode }
      );
      if (nextZoom === current.zoom) return;

      const vpRect = vp.getBoundingClientRect();
      const pointerLocalX = e.clientX - vpRect.left;
      const pointerLocalY = e.clientY - vpRect.top;
      const zoomed = zoomCameraAtPoint(current, nextZoom, pointerLocalX, pointerLocalY);
      const clamped = clampCameraPan(
        zoomed.x,
        zoomed.y,
        zoomed.zoom,
        vp.clientWidth,
        vp.clientHeight,
        contentSizeRef.current.width,
        contentSizeRef.current.height
      );
      const nextCamera: CameraState = { x: clamped.x, y: clamped.y, zoom: zoomed.zoom };
      cameraRef.current = nextCamera;
      setCamera(nextCamera);
    };

    vp.addEventListener('wheel', handleWheel, { passive: false });
    return () => vp.removeEventListener('wheel', handleWheel);
  }, [viewMode, elderMode]);

  const zoomTreeAroundCenter = (delta: number) => {
    const current = cameraRef.current;
    const nextZoom = clampZoom(current.zoom + delta, MIN_TREE_ZOOM, MAX_TREE_ZOOM);
    if (nextZoom === current.zoom) return;

    const vp = viewportRef.current;
    const content = contentRef.current;
    if (content && content.offsetWidth > 0 && content.offsetHeight > 0) {
      contentSizeRef.current = { width: content.offsetWidth, height: content.offsetHeight };
    }
    if (!vp || elderMode) {
      const next = { ...current, zoom: nextZoom };
      cameraRef.current = next;
      setCamera(next);
      return;
    }

    const zoomed = zoomCameraAtPoint(current, nextZoom, vp.clientWidth / 2, vp.clientHeight / 2);
    const clamped = clampCameraPan(
      zoomed.x,
      zoomed.y,
      zoomed.zoom,
      vp.clientWidth,
      vp.clientHeight,
      contentSizeRef.current.width,
      contentSizeRef.current.height
    );
    const nextCamera: CameraState = { x: clamped.x, y: clamped.y, zoom: zoomed.zoom };
    cameraRef.current = nextCamera;
    setCamera(nextCamera);
  };

  const resetTreeZoomAndCenter = () => {
    centerTreeViewport(0.85);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (elderMode || !viewportRef.current) return;
    if ((e.target as HTMLElement).closest('button, input, select')) return;
    setIsFlying(false);
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      camX: cameraRef.current.x,
      camY: cameraRef.current.y,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging || !viewportRef.current) return;
    e.preventDefault();
    const vp = viewportRef.current;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    const clamped = clampCameraPan(
      dragStartRef.current.camX + dx,
      dragStartRef.current.camY + dy,
      cameraRef.current.zoom,
      vp.clientWidth,
      vp.clientHeight,
      contentSizeRef.current.width,
      contentSizeRef.current.height
    );
    const nextCamera: CameraState = {
      x: clamped.x,
      y: clamped.y,
      zoom: cameraRef.current.zoom,
    };
    cameraRef.current = nextCamera;
    setCamera(nextCamera);
  };

  const stopDragging = () => setIsDragging(false);

  const handleExportSvg = useCallback(() => {
    if (viewMode === 'diagram' && treeVersion === 'v2') {
      const layout =
        latestV2LayoutRef.current ||
        computeTreeV2Layout(dynamicRootUid ? dataset.units : effectiveUnits, {
          collapsedUids,
          autoExpandedUids: autoExpandedForSearch,
          rootUnitUid: dynamicRootUid,
          config: { compactMode },
        });
      const out = buildTreeV2SvgString(layout, { clanProfile });
      downloadSvgString(out.svg, 'so-do-cay-v2', clanProfile);
      return;
    }
    downloadClanExportSvg(effectiveUnits, clanProfile);
  }, [
    viewMode,
    treeVersion,
    dynamicRootUid,
    dataset.units,
    effectiveUnits,
    collapsedUids,
    autoExpandedForSearch,
    compactMode,
    clanProfile,
  ]);

  const handleExportPng = useCallback(() => {
    if (viewMode === 'diagram' && treeVersion === 'v2') {
      const layout =
        latestV2LayoutRef.current ||
        computeTreeV2Layout(dynamicRootUid ? dataset.units : effectiveUnits, {
          collapsedUids,
          autoExpandedUids: autoExpandedForSearch,
          rootUnitUid: dynamicRootUid,
          config: { compactMode },
        });
      const out = buildTreeV2SvgString(layout, { clanProfile });
      downloadPngFromSvgString(out.width, out.height, out.svg, 'so-do-cay-v2', clanProfile);
      return;
    }
    downloadClanExportPng(effectiveUnits, clanProfile);
  }, [
    viewMode,
    treeVersion,
    dynamicRootUid,
    dataset.units,
    effectiveUnits,
    collapsedUids,
    autoExpandedForSearch,
    compactMode,
    clanProfile,
  ]);

  useEffect(() => {
    if (!onRegisterExportHandlers) return;
    onRegisterExportHandlers({
      exportPng: handleExportPng,
      exportSvg: handleExportSvg,
      exportPdf: () => {
        if (onOpenPrintPoster) onOpenPrintPoster();
        else window.print();
      },
    });
    return () => onRegisterExportHandlers(null);
  }, [onRegisterExportHandlers, handleExportPng, handleExportSvg, onOpenPrintPoster]);

  const focusUnit = focusUnitUid
    ? dataset.units.find((u) => u.uid === focusUnitUid)
    : undefined;

  const highlightedUnit = highlightedUnitUid
    ? dataset.units.find((u) => u.uid === highlightedUnitUid)
    : undefined;

  const highlightedDisplayName = highlightedUnit
    ? highlightedUnit.isDaughterGroup
      ? `${highlightedUnit.daughters.length} Con gái: ${highlightedUnit.daughters
          .map((d) => d.name)
          .join(', ')}`
      : formatPersonDisplayName(
          highlightedUnit.husband.title,
          highlightedUnit.husband.name
        )
    : '';

  return (
    <div className="space-y-6">
      {/* Archival Clan Hero & Metric Strip */}
      <section className="border border-stone-200 dark:border-stone-800 bg-[#F3EFE6]/50 dark:bg-[#1E1B18] rounded-lg p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-3xl space-y-2">
            <div className="text-xs uppercase tracking-widest text-stone-500 dark:text-stone-400 font-medium">
              Tư liệu phả hệ phiên bản {dataset.version}
              {clanProfile?.originRegion ? ` · ${clanProfile.originRegion}` : ' · Dữ liệu gốc đã bóc tách'}
            </div>
            <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-stone-950 dark:text-stone-50 tracking-tight text-balance">
              Gia Phả {clanProfile?.displayName || 'Dòng Họ Đỗ Tự Huy'}
            </h1>
            <p className="text-sm sm:text-base text-stone-700 dark:text-stone-300 leading-relaxed max-w-2xl">
              {clanProfile?.foundingAncestor
                ? `Lưu giữ truyền thống từ ${clanProfile.foundingAncestor}${clanProfile.branchLabel ? ` (${clanProfile.branchLabel})` : ''}.`
                : 'Lưu giữ truyền thống từ Khởi Tổ Tự Huy Uyển (Đời -2) và Cao Cao Tổ Đỗ Quý Công – Tự Huy Giám (Đời -1) qua 8 nhánh hậu duệ trên 6 tờ phả đồ gốc.'}
            </p>
          </div>

          {/* Cultural Seal SVG Emblem */}
          <div className="shrink-0 flex items-center gap-4">
            <svg
              viewBox="0 0 88 88"
              className="w-16 h-16 sm:w-20 sm:h-20 text-[#991B1B] dark:text-red-500"
              aria-hidden="true"
            >
              <rect
                x="4"
                y="4"
                width="80"
                height="80"
                rx="10"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
              />
              <rect
                x="10"
                y="10"
                width="68"
                height="68"
                rx="6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="3 2"
              />
              <text
                x="44"
                y="42"
                textAnchor="middle"
                fontFamily="serif"
                fontSize="24"
                fontWeight="700"
                fill="currentColor"
              >
                ĐỖ
              </text>
              <text
                x="44"
                y="62"
                textAnchor="middle"
                fontFamily="serif"
                fontSize="11"
                fontWeight="600"
                letterSpacing="1.5"
                fill="currentColor"
              >
                TỰ HUY
              </text>
            </svg>
          </div>
        </div>

        {/* Full-Width 4-column KPI Strip */}
        <dl className="mt-6 pt-6 border-t border-stone-200 dark:border-stone-800 grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
          <div>
            <dt className="text-xs text-stone-500 dark:text-stone-400">Tổng cụm gia đình</dt>
            <dd className="text-2xl font-semibold font-mono-tabular text-stone-950 dark:text-stone-50 mt-0.5">
              {dataset.stats.totalUnits}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-stone-500 dark:text-stone-400">Nhân khẩu đã bóc tách</dt>
            <dd className="text-2xl font-semibold font-mono-tabular text-stone-950 dark:text-stone-50 mt-0.5">
              {dataset.stats.totalPersons}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-stone-500 dark:text-stone-400">Chi nhánh / Thế hệ</dt>
            <dd className="text-2xl font-semibold font-mono-tabular text-stone-950 dark:text-stone-50 mt-0.5">
              {dataset.branches.length} nhánh · {dataset.stats.generations.length} đời
            </dd>
          </div>
          <div>
            <dt className="text-xs text-stone-500 dark:text-stone-400">Ghi công Liệt sĩ &amp; TB</dt>
            <dd className="text-2xl font-semibold font-mono-tabular text-[#991B1B] dark:text-red-400 mt-0.5">
              {dataset.stats.martyrsCount} Liệt sĩ · 1 TB
            </dd>
          </div>
        </dl>
      </section>

      {/* Tree Controls Toolbar */}
      <section className="no-print border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-4 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          {/* View Mode Segmented Tabs (4 Views Synchronized) */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label="Kiểu hiển thị phả đồ"
              className="inline-flex flex-wrap p-1 rounded-md bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'diagram'}
                onClick={() => setViewMode('diagram')}
                title="Sơ đồ cây tương tác"
                className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                  viewMode === 'diagram'
                    ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                Sơ đồ cây
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'list'}
                onClick={() => setViewMode('list')}
                title="Danh sách phả hệ dễ đọc"
                className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                  viewMode === 'list'
                    ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                Danh sách phả hệ
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'mindmap'}
                onClick={() => setViewMode('mindmap')}
                className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                  viewMode === 'mindmap'
                    ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                Mindmap
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'timeline'}
                onClick={() => setViewMode('timeline')}
                title="Xem theo đời và thế hệ"
                className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                  viewMode === 'timeline'
                    ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                Theo thế hệ
              </button>
            </div>

            {focusMode !== 'all' && focusUnit && (
              <div className="flex items-center gap-2 text-xs text-[#991B1B] dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 px-3 py-1.5 rounded-md">
                <span>
                  Đang lọc {focusMode === 'ancestors' ? 'tổ tiên của' : 'hậu duệ của'}:{' '}
                  <strong>{formatPersonDisplayName(focusUnit.husband.title, focusUnit.husband.name)}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => onChangeFocus('all', null)}
                  className="underline font-semibold hover:no-underline"
                >
                  Xem toàn họ
                </button>
              </div>
            )}
          </div>

          {/* Search & Branch Filter */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:flex-initial min-w-[200px]">
              <Search
                className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <label htmlFor="tree-search" className="sr-only">
                Tìm kiếm trong cây gia phả
              </label>
              <input
                id="tree-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                title="Hỗ trợ tìm tiếng Việt có dấu hoặc không dấu"
                placeholder="Tìm tên, tự huy, mã số..."
                className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 text-stone-900 dark:text-stone-100 min-h-[40px] focus-visible:outline-2 focus-visible:outline-[#991B1B]"
              />
            </div>

            <div>
              <label htmlFor="tree-branch-filter" className="sr-only">
                Lọc theo nhánh
              </label>
              <select
                id="tree-branch-filter"
                value={selectedBranchId}
                onChange={(e) => {
                  setSelectedBranchId(e.target.value);
                  if (e.target.value !== 'all') {
                    const b = dataset.branches.find((br) => br.branchId === e.target.value);
                    if (b) {
                      setCollapsedUids((prev) => {
                        const next = new Set(prev);
                        next.delete(b.rootUid);
                        return next;
                      });
                    }
                  }
                }}
                className="text-sm rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 text-stone-900 dark:text-stone-100 px-3 py-2 min-h-[40px]"
              >
                <option value="all">Toàn dòng họ</option>
                {dataset.branches.map((b: BranchSummary) => (
                  <option key={b.branchId} value={b.branchId}>
                    {b.branchName} · {b.unitCount} cụm
                  </option>
                ))}
              </select>
            </div>

            {searchQuery.trim() && (
              <span className="text-xs text-stone-600 dark:text-stone-400 tabular-nums">
                {matchedUids.size} kết quả
              </span>
            )}

            {onOpenQuickSearch && (
              <button
                type="button"
                data-testid="open-quick-search-btn"
                onClick={onOpenQuickSearch}
                title="Tìm nhanh toàn hệ thống (Ctrl/Cmd + K)"
                aria-label="Tìm nhanh toàn hệ thống"
                className="px-2.5 py-2 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[40px] inline-flex items-center gap-1.5 text-stone-700 dark:text-stone-200 whitespace-nowrap shrink-0"
              >
                <Search className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Ctrl+K</span>
              </button>
            )}
            {onOpenKinship && (
              <button
                type="button"
                data-testid="open-kinship-btn"
                onClick={() => onOpenKinship(highlightedUnitUid)}
                title="Tra cứu cách xưng hô giữa 2 thành viên"
                aria-label="Tra cứu cách xưng hô"
                className="px-2.5 py-2 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[40px] inline-flex items-center gap-1.5 text-stone-700 dark:text-stone-200 whitespace-nowrap shrink-0"
              >
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Xưng hô</span>
              </button>
            )}
          </div>
        </div>

        {/* Active 2-Way Lineage Highlight Status Bar */}
        {highlightedUnit ? (
          <div
            data-testid="active-lineage-bar"
            className="pt-3 border-t border-stone-200/80 dark:border-stone-800 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm"
          >
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span className="text-stone-700 dark:text-stone-300">
                Đang truy xuất:{' '}
                <strong className="text-stone-950 dark:text-stone-50">
                  {highlightedDisplayName}
                </strong>{' '}
                <span className="text-xs text-stone-500 dark:text-stone-400">
                  · {highlightedUnit.generationLabel} · {highlightedUnit.branchName}
                </span>
              </span>
              <span className={`inline-flex items-center gap-1.5 font-medium tabular-nums ${palette.ancestorBadgeClass}`}>
                <span
                  className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                  style={{ backgroundColor: palette.ancestorSwatch }}
                  aria-hidden="true"
                />
                <span>Tổ tiên: {lineageSets.ancestorUids.size} đời</span>
              </span>
              <span className={`inline-flex items-center gap-1.5 font-medium tabular-nums ${palette.descendantBadgeClass}`}>
                <span
                  className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                  style={{ backgroundColor: palette.descendantSwatch }}
                  aria-hidden="true"
                />
                <span>Hậu duệ: {lineageSets.descendantUids.size} cụm</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {onRequestFlyTo && (
                <button
                  type="button"
                  onClick={() => onRequestFlyTo(highlightedUnit.uid)}
                  className="px-3 py-1.5 text-xs font-medium rounded-md border border-[#991B1B]/40 text-[#991B1B] dark:text-red-300 dark:border-red-800 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center gap-1.5 min-h-[34px] whitespace-nowrap shrink-0"
                >
                  <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Bay tới</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpenProfile(highlightedUnit.uid)}
                className="px-3 py-1.5 text-xs font-medium rounded-md bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 hover:opacity-90 flex items-center gap-1.5 min-h-[34px] whitespace-nowrap shrink-0"
              >
                <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Mở hồ sơ</span>
              </button>
              <button
                type="button"
                onClick={() => onHighlightUnit(null)}
                className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center gap-1 min-h-[34px] whitespace-nowrap shrink-0"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Bỏ chọn</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="pt-2 border-t border-stone-200/70 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
            <span>
              Bấm tên thành viên để tô sáng 2 chiều · Bấm <strong>Hồ sơ</strong> để xem chi tiết.
            </span>
            {(viewMode === 'list' || viewMode === 'timeline') && (
              <div className="inline-flex items-center gap-1.5">
                {viewMode === 'list' && (
                  <>
                    <button
                      type="button"
                      onClick={expandAll}
                      title="Mở rộng tất cả các nhánh"
                      aria-label="Mở rộng tất cả"
                      className="p-1.5 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[30px] min-w-[30px] flex items-center justify-center text-stone-700 dark:text-stone-200"
                    >
                      <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={collapseToBranches}
                      title="Thu gọn về 8 nhánh"
                      aria-label="Thu gọn về 8 nhánh"
                      className="p-1.5 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[30px] min-w-[30px] flex items-center justify-center text-stone-700 dark:text-stone-200"
                    >
                      <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </>
                )}
                <div
                  role="group"
                  aria-label="Màu 2 chiều"
                  className="inline-flex items-center gap-1"
                >
                  {PALETTE_ORDER.map((id) => {
                    const p = LINEAGE_PALETTES[id];
                    const isActive = lineagePalette === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onChangeLineagePalette(id)}
                        aria-pressed={isActive}
                        aria-label={`Màu 2 chiều: ${p.label}`}
                        title={`Màu 2 chiều: ${p.label} — ${p.ancestorLabel} / ${p.descendantLabel}`}
                        data-testid={`palette-swatch-${id}`}
                        className={`inline-flex items-center gap-1 px-1.5 py-1 rounded-md border min-h-[30px] transition-colors ${
                          isActive
                            ? 'border-stone-900 dark:border-stone-100 bg-stone-100 dark:bg-stone-800'
                            : 'border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: p.ancestorSwatch }}
                          aria-hidden="true"
                        />
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: p.descendantSwatch }}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Main Tree Viewport */}
      {viewMode === 'diagram' && (
        <section
          aria-label="Sơ đồ cây gia phả"
          className="border border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-[#161412] rounded-lg overflow-hidden"
        >
          {/* Compact Toolbar + Legend strip */}
          <div className="px-4 py-2.5 bg-[#F3EFE6]/70 dark:bg-[#1E1B18] border-b border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600 dark:text-stone-400">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <div
                role="group"
                aria-label="Phiên bản sơ đồ cây"
                className="inline-flex p-0.5 rounded-md bg-stone-200/70 dark:bg-stone-900 border border-stone-300/80 dark:border-stone-700"
              >
                <button
                  type="button"
                  data-testid="tree-version-v2-btn"
                  aria-pressed={treeVersion === 'v2'}
                  onClick={() => setTreeVersion('v2')}
                  title="Sơ đồ cây V2: vợ chồng tách riêng nối ngang, vợ lẽ xếp dưới vợ cả"
                  className={`px-2 py-1 text-[11px] font-semibold rounded-sm transition-colors whitespace-nowrap ${
                    treeVersion === 'v2'
                      ? 'bg-white dark:bg-stone-800 text-[#991B1B] dark:text-red-400 shadow-xs'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                  }`}
                >
                  Cây V2
                </button>
                <button
                  type="button"
                  data-testid="tree-version-v1-btn"
                  aria-pressed={treeVersion === 'v1'}
                  onClick={() => setTreeVersion('v1')}
                  title="Sơ đồ cây V1 kiểu gọn cũ"
                  className={`px-2 py-1 text-[11px] font-semibold rounded-sm transition-colors whitespace-nowrap ${
                    treeVersion === 'v1'
                      ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                  }`}
                >
                  V1
                </button>
              </div>
              <span className="hidden md:inline">
                {treeVersion === 'v2'
                  ? 'Vợ cả cạnh chồng · Vợ lẽ xếp dưới · Bấm đúp mở hồ sơ'
                  : 'Bấm tên: Tô sáng 2 chiều · Viền đỏ sẫm: Liệt sĩ'}
              </span>
              {kinshipPathUids && kinshipPathUids.size > 0 && onClearKinshipPath && (
                <button
                  type="button"
                  onClick={onClearKinshipPath}
                  className="text-amber-700 dark:text-amber-400 font-semibold underline hover:no-underline"
                >
                  Xóa đường xưng hô ({kinshipPathUids.size})
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={expandAll}
                title="Mở rộng tất cả các nhánh"
                aria-label="Mở rộng tất cả"
                className="p-1.5 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[34px] min-w-[34px] flex items-center justify-center text-stone-700 dark:text-stone-200"
              >
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={collapseToBranches}
                title="Thu gọn về 8 nhánh"
                aria-label="Thu gọn về 8 nhánh"
                className="p-1.5 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[34px] min-w-[34px] flex items-center justify-center text-stone-700 dark:text-stone-200"
              >
                <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setCompactMode((v) => !v)}
                aria-pressed={compactMode}
                title={compactMode ? 'Hiện đầy đủ chi tiết thẻ' : 'Rút gọn chi tiết thẻ'}
                aria-label={compactMode ? 'Hiện đầy đủ chi tiết thẻ' : 'Rút gọn chi tiết thẻ'}
                className={`p-1.5 rounded-md border min-h-[34px] min-w-[34px] flex items-center justify-center transition-colors ${
                  compactMode
                    ? 'bg-stone-900 text-white border-stone-900 dark:bg-stone-100 dark:text-stone-950'
                    : 'border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-200'
                }`}
              >
                <FoldVertical className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              <div
                role="group"
                aria-label="Màu 2 chiều"
                className="inline-flex items-center gap-1 pl-1.5 ml-0.5 border-l border-stone-300/80 dark:border-stone-700"
              >
                {PALETTE_ORDER.map((id) => {
                  const p = LINEAGE_PALETTES[id];
                  const isActive = lineagePalette === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChangeLineagePalette(id)}
                      aria-pressed={isActive}
                      aria-label={`Màu 2 chiều: ${p.label}`}
                      title={`Màu 2 chiều: ${p.label} — ${p.ancestorLabel} / ${p.descendantLabel}`}
                      data-testid={`palette-swatch-${id}`}
                      className={`inline-flex items-center gap-1 px-1.5 py-1.5 rounded-md border min-h-[34px] transition-colors ${
                        isActive
                          ? 'border-stone-900 dark:border-stone-100 bg-white dark:bg-stone-800 ring-1 ring-stone-900/20 dark:ring-stone-100/30'
                          : 'border-stone-300 dark:border-stone-700 bg-white/70 dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: p.ancestorSwatch }}
                        aria-hidden="true"
                      />
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: p.descendantSwatch }}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>

              {!elderMode && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      if (treeVersion === 'v2') setV2CenterSignal((n) => n + 1);
                      else centerTreeViewport();
                    }}
                    title="Căn giữa gốc tổ"
                    aria-label="Căn giữa gốc tổ"
                    className="p-1.5 ml-0.5 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center justify-center min-h-[34px] min-w-[34px] text-stone-700 dark:text-stone-200"
                  >
                    <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <div className="inline-flex items-center border border-stone-300 dark:border-stone-700 rounded-md overflow-hidden bg-white dark:bg-stone-900">
                    <button
                      type="button"
                      onClick={() => zoomTreeAroundCenter(-0.1)}
                      aria-label="Thu nhỏ sơ đồ"
                      title="Thu nhỏ"
                      className="p-1.5 hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[34px] min-w-[34px] flex items-center justify-center"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <span
                      data-testid="tree-zoom-label"
                      className="px-2 font-mono-tabular text-xs border-x border-stone-300 dark:border-stone-700"
                    >
                      {Math.round(camera.zoom * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => zoomTreeAroundCenter(0.1)}
                      aria-label="Phóng to sơ đồ"
                      title="Phóng to"
                      className="p-1.5 hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[34px] min-w-[34px] flex items-center justify-center"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (treeVersion === 'v2') setV2ResetSignal((n) => n + 1);
                        else resetTreeZoomAndCenter();
                      }}
                      aria-label="Đặt lại tỷ lệ 85%"
                      title="Đặt lại tỷ lệ"
                      className="p-1.5 border-l border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[34px] min-w-[34px] flex items-center justify-center"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {treeVersion === 'v2' ? (
            <TreeV2Canvas
              units={effectiveUnits}
              allUnits={dataset.units}
              collapsedUids={collapsedUids}
              autoExpandedUids={autoExpandedForSearch}
              matchedUids={matchedUids}
              highlightedUnitUid={highlightedUnitUid}
              kinshipPathUids={kinshipPathUids}
              lineageSets={lineageSets}
              palette={palette}
              compactMode={compactMode}
              elderMode={elderMode}
              reducedMotion={reducedMotion}
              dynamicRootUid={dynamicRootUid}
              flyToRequest={flyToRequest}
              camera={camera}
              onChangeCamera={(next) => {
                cameraRef.current = next;
                setCamera(next);
              }}
              onToggleCollapse={toggleCollapse}
              onHighlightUnit={onHighlightUnit}
              onOpenProfile={onOpenProfile}
              onSetDynamicRoot={(uid) => {
                if (onChangeDynamicRoot) onChangeDynamicRoot(uid);
              }}
              onOpenKinshipWith={(uid) => {
                if (onOpenKinship) onOpenKinship(uid);
              }}
              onQuickAddChild={onQuickAddChild}
              onLayoutReady={(l) => {
                latestV2LayoutRef.current = l;
              }}
              resetSignal={v2ResetSignal}
              centerSignal={v2CenterSignal}
            />
          ) : (
            <div
              ref={viewportRef}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={stopDragging}
              onMouseLeave={stopDragging}
              data-testid="genealogy-tree-canvas"
              title={elderMode ? undefined : 'Cuộn chuột để thu phóng theo vị trí con trỏ · Kéo nền để di chuyển'}
              className={`relative ${
                elderMode
                  ? 'p-6 sm:p-8 overflow-auto max-h-[720px]'
                  : 'h-[560px] sm:h-[620px] overflow-clip select-none'
              } ${!elderMode && (isDragging ? 'cursor-grabbing' : 'cursor-grab')}`}
            >
              <div
                ref={contentRef}
                style={
                  elderMode
                    ? undefined
                    : {
                        transform: `translate3d(${camera.x}px, ${camera.y}px, 0) scale(${camera.zoom})`,
                        transformOrigin: '0 0',
                      }
                }
                className={
                  elderMode
                    ? 'w-fit mx-auto'
                    : `absolute top-0 left-0 w-max p-4 will-change-transform ${
                        isFlying && !isDragging ? 'transition-transform duration-500 ease-out' : ''
                      }`
                }
              >
                {treeRoots.map((root) => (
                  <DiagramBranchNode
                    key={root.unit.uid}
                    node={root}
                    collapsedUids={collapsedUids}
                    autoExpandedUids={autoExpandedForSearch}
                    matchedUids={matchedUids}
                    pulsingUid={pulsingUid}
                    lineageSets={lineageSets}
                    palette={palette}
                    compactMode={compactMode}
                    onToggleCollapse={toggleCollapse}
                    onHighlightUnit={onHighlightUnit}
                    onOpenProfile={onOpenProfile}
                  />
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {viewMode === 'list' && (
        <section
          aria-label="Danh sách phả hệ phân tầng"
          className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-4 sm:p-6 space-y-2"
        >
          {treeRoots.map((root) => (
            <AccessibleListNode
              key={root.unit.uid}
              node={root}
              depth={0}
              collapsedUids={collapsedUids}
              autoExpandedUids={autoExpandedForSearch}
              matchedUids={matchedUids}
              lineageSets={lineageSets}
              palette={palette}
              onToggleCollapse={toggleCollapse}
              onHighlightUnit={onHighlightUnit}
              onOpenProfile={onOpenProfile}
            />
          ))}
        </section>
      )}

      {viewMode === 'mindmap' && (
        <MindmapCanvas
          units={effectiveUnits}
          roots={treeRoots}
          collapsedUids={collapsedUids}
          autoExpandedUids={autoExpandedForSearch}
          matchedUids={matchedUids}
          lineageSets={lineageSets}
          lineagePalette={lineagePalette}
          palette={palette}
          elderMode={elderMode}
          reducedMotion={reducedMotion}
          flyToRequest={flyToRequest}
          isLevel2Expanded={isLevel2Expanded}
          onExpandAll={expandAll}
          onExpandToLevel2={expandToGeneration2}
          onCollapseToBranches={collapseToBranches}
          onChangeLineagePalette={onChangeLineagePalette}
          onToggleCollapse={toggleCollapse}
          onHighlightUnit={onHighlightUnit}
          onOpenProfile={onOpenProfile}
        />
      )}

      {viewMode === 'timeline' && (
        <section
          aria-label="Phả hệ theo thế hệ"
          className="space-y-4"
        >
          {dataset.stats.generations.map((gen) => {
            const unitsInGen = effectiveUnits.filter((u) => u.generation === gen);
            if (unitsInGen.length === 0) return null;
            return (
              <div
                key={gen}
                className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-5"
              >
                <div className="flex items-center justify-between gap-4 pb-3 mb-4 border-b border-stone-200 dark:border-stone-800">
                  <h2 className="font-serif-display text-xl font-semibold text-stone-950 dark:text-stone-50">
                    {unitsInGen[0].generationLabel}
                  </h2>
                  <span className="text-xs font-mono-tabular text-stone-500 dark:text-stone-400">
                    {unitsInGen.length} cụm gia đình
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {unitsInGen.map((u) => {
                    const isMatch = matchedUids.has(u.uid);
                    const role = getUnitLineageRole(u.uid, lineageSets);
                    const hasActive = lineageSets.selectedUid !== null;

                    let cardClass =
                      'border-stone-200 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800/60';
                    if (role === 'selected') cardClass = palette.selectedNodeClass;
                    else if (role === 'ancestor') cardClass = palette.ancestorNodeClass;
                    else if (role === 'descendant') cardClass = palette.descendantNodeClass;
                    else if (isMatch)
                      cardClass = 'border-[#991B1B] bg-red-50/70 dark:bg-red-950/30';

                    const label = u.isDaughterGroup
                      ? `${u.daughters.length} Con gái: ${u.daughters.map((d) => d.name).join(', ')}`
                      : formatPersonDisplayName(u.husband.title, u.husband.name);

                    return (
                      <div
                        key={u.uid}
                        data-unit-uid={u.uid}
                        data-lineage-role={role}
                        className={`p-3.5 rounded-md border transition-colors flex flex-col justify-between gap-2 ${cardClass} ${
                          hasActive && role === 'none' && !isMatch ? 'opacity-65' : 'opacity-100'
                        }`}
                      >
                        <div>
                          <div className="text-xs text-stone-500 dark:text-stone-400 flex items-center justify-between gap-2">
                            <span>{u.branchName}</span>
                            <div className="flex items-center gap-2 shrink-0">
                              {role === 'selected' && (
                                <span className="font-semibold text-stone-950 dark:text-stone-50">
                                  Đang chọn
                                </span>
                              )}
                              {role === 'ancestor' && (
                                <span className={`font-semibold ${palette.ancestorBadgeClass}`}>
                                  {palette.ancestorLabel}
                                </span>
                              )}
                              {role === 'descendant' && (
                                <span className={`font-semibold ${palette.descendantBadgeClass}`}>
                                  {palette.descendantLabel}
                                </span>
                              )}
                              <span className="font-mono-tabular">{u.paperId || u.sheet}</span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              onHighlightUnit(
                                lineageSets.selectedUid === u.uid ? null : u.uid
                              )
                            }
                            className="mt-1 block w-full text-left font-semibold text-sm text-stone-900 dark:text-stone-100 hover:text-[#991B1B] dark:hover:text-red-400"
                          >
                            {label}
                          </button>

                          {!u.isDaughterGroup && u.wives.length > 0 && (
                            <div className="text-xs text-stone-600 dark:text-stone-400 mt-1 truncate">
                              Phối ngẫu: {u.wives.map((w) => formatPersonDisplayName(w.title, w.name)).join(' · ')}
                            </div>
                          )}
                          {u.notes.length > 0 && (
                            <div className="text-xs text-[#991B1B] dark:text-red-400 font-medium mt-1">
                              {u.notes.join(' · ')}
                            </div>
                          )}
                        </div>

                        <div className="pt-2 border-t border-stone-200/70 dark:border-stone-800/70 flex items-center justify-between text-xs">
                          <span className="text-stone-500 dark:text-stone-400">
                            {u.isDaughterGroup
                              ? 'Nhóm con gái'
                              : u.husband.deceased
                              ? 'Đã khuất'
                              : 'Còn sống'}
                          </span>
                          <button
                            type="button"
                            onClick={() => onOpenProfile(u.uid)}
                            aria-label={`Mở hồ sơ ${label}`}
                            className="inline-flex items-center gap-1 font-medium text-stone-800 dark:text-stone-200 hover:text-[#991B1B] dark:hover:text-red-400 px-2 py-1 rounded-sm border border-stone-300 dark:border-stone-700"
                          >
                            <UserCheck className="w-3 h-3" aria-hidden="true" />
                            <span>Hồ sơ</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
};

interface DiagramNodeProps {
  node: TreeNode;
  collapsedUids: Set<string>;
  autoExpandedUids: Set<string>;
  matchedUids: Set<string>;
  pulsingUid?: string | null;
  lineageSets: LineageHighlightSets;
  palette: LineagePaletteConfig;
  compactMode: boolean;
  onToggleCollapse: (uid: string) => void;
  onHighlightUnit: (uid: string | null) => void;
  onOpenProfile: (uid: string) => void;
}

const DiagramBranchNode: React.FC<DiagramNodeProps> = ({
  node,
  collapsedUids,
  autoExpandedUids,
  matchedUids,
  pulsingUid,
  lineageSets,
  palette,
  compactMode,
  onToggleCollapse,
  onHighlightUnit,
  onOpenProfile,
}) => {
  const { unit, children } = node;
  const hasChildren = children.length > 0;
  const isCollapsed =
    collapsedUids.has(unit.uid) && !autoExpandedUids.has(unit.uid);
  const isMatched = matchedUids.has(unit.uid);
  const isPulsing = pulsingUid === unit.uid;
  const role = getUnitLineageRole(unit.uid, lineageSets);
  const hasActive = lineageSets.selectedUid !== null;

  const primaryLabel = unit.isDaughterGroup
    ? `${unit.daughters.length} Con gái: ${unit.daughters.map((d) => d.name).join(', ')}`
    : formatPersonDisplayName(unit.husband.title, unit.husband.name);

  let cardStyleClass = 'border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1E1B18]';
  if (role === 'selected') {
    cardStyleClass = palette.selectedNodeClass;
  } else if (role === 'ancestor') {
    cardStyleClass = palette.ancestorNodeClass;
  } else if (role === 'descendant') {
    cardStyleClass = palette.descendantNodeClass;
  } else if (isMatched) {
    cardStyleClass = 'border-2 border-[#991B1B] bg-red-50 dark:bg-red-950/40 shadow-sm';
  } else if (unit.isMartyr) {
    cardStyleClass = 'border-[#991B1B]/70 dark:border-red-700 bg-white dark:bg-[#1E1B18]';
  } else if (unit.generation <= -1) {
    cardStyleClass = 'border-amber-800/50 dark:border-amber-700 bg-[#F3EFE6] dark:bg-[#241F1A]';
  }

  // Stem out of parent node highlights if any visible child edge is ancestor or descendant
  const visibleChildEdges = children.map((c) => makeEdgeKey(unit.uid, c.unit.uid));
  const stemColor = visibleChildEdges.some((k) => lineageSets.ancestorEdgeKeys.has(k))
    ? palette.ancestorStroke
    : visibleChildEdges.some((k) => lineageSets.descendantEdgeKeys.has(k))
    ? palette.descendantStroke
    : undefined;

  return (
    <div className="flex flex-col items-center">
      {/* Node Card */}
      <div
        data-unit-uid={unit.uid}
        data-lineage-role={role}
        className={`relative rounded-md border px-3 py-2 text-left transition-all ${
          compactMode ? 'w-[172px]' : 'w-[196px]'
        } ${cardStyleClass} ${
          isPulsing
            ? 'ring-4 ring-[#991B1B]/55 dark:ring-red-400/60 shadow-lg scale-[1.03]'
            : ''
        } ${hasActive && role === 'none' && !isMatched ? 'opacity-65' : 'opacity-100'}`}
      >
        <div className="flex items-center justify-between gap-1.5 text-[11px] text-stone-500 dark:text-stone-400">
          <span className="truncate">
            Đời {unit.generation} · {unit.sheet}
          </span>
          {role === 'selected' ? (
            <span className="font-semibold text-stone-950 dark:text-stone-50 shrink-0">
              Đang chọn
            </span>
          ) : role === 'ancestor' ? (
            <span className={`font-semibold shrink-0 ${palette.ancestorBadgeClass}`}>
              {palette.ancestorLabel}
            </span>
          ) : role === 'descendant' ? (
            <span className={`font-semibold shrink-0 ${palette.descendantBadgeClass}`}>
              {palette.descendantLabel}
            </span>
          ) : (
            unit.paperId && (
              <span className="font-mono-tabular shrink-0">{unit.paperId}</span>
            )
          )}
        </div>

        <button
          type="button"
          onClick={() =>
            onHighlightUnit(lineageSets.selectedUid === unit.uid ? null : unit.uid)
          }
          title={`Tô sáng 2 chiều cho ${primaryLabel}`}
          className="mt-1 block w-full text-left font-semibold text-sm text-stone-950 dark:text-stone-50 hover:text-[#991B1B] dark:hover:text-red-400 leading-snug focus-visible:outline-2 focus-visible:outline-[#991B1B] rounded-xs"
        >
          {primaryLabel}
        </button>

        {!compactMode && !unit.isDaughterGroup && unit.wives.length > 0 && (
          <div className="mt-1 text-xs text-stone-600 dark:text-stone-400 line-clamp-2">
            {unit.wives
              .map((w) => formatPersonDisplayName(w.title, w.name))
              .join(' · ')}
          </div>
        )}

        {!compactMode && unit.notes.length > 0 && (
          <div className="mt-1 text-[11px] font-medium text-[#991B1B] dark:text-red-400">
            {unit.notes.join(' · ')}
          </div>
        )}

        <div className="mt-2 pt-1.5 border-t border-stone-200/70 dark:border-stone-800 flex items-center justify-between gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenProfile(unit.uid);
            }}
            aria-label={`Mở hồ sơ ${primaryLabel}`}
            className="inline-flex items-center gap-1 font-medium text-stone-700 dark:text-stone-300 hover:text-[#991B1B] dark:hover:text-red-400 px-1.5 py-0.5 rounded-sm hover:bg-stone-100 dark:hover:bg-stone-800 shrink-0"
          >
            <UserCheck className="w-3 h-3" aria-hidden="true" />
            <span>Hồ sơ</span>
          </button>

          {hasChildren ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleCollapse(unit.uid);
              }}
              aria-expanded={!isCollapsed}
              aria-label={
                isCollapsed
                  ? `Mở nhánh con của ${primaryLabel} (${children.length} nhánh)`
                  : `Thu gọn nhánh con của ${primaryLabel}`
              }
              className="inline-flex items-center gap-1 font-medium text-stone-800 dark:text-stone-200 hover:text-[#991B1B] dark:hover:text-red-400 px-1.5 py-0.5 rounded-sm bg-stone-100 dark:bg-stone-800 tabular-nums shrink-0"
            >
              {isCollapsed ? (
                <>
                  <ChevronRight className="w-3 h-3" aria-hidden="true" />
                  <span>+{node.subtreeUnitCount - 1}</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3 h-3" aria-hidden="true" />
                  <span>Thu gọn</span>
                </>
              )}
            </button>
          ) : (
            <span className="text-stone-500 dark:text-stone-400 truncate">
              {unit.isDaughterGroup
                ? 'Con gái'
                : unit.husband.deceased
                ? 'Đã khuất'
                : 'Còn sống'}
            </span>
          )}
        </div>
      </div>

      {/* Children Subtree with Clean Orthogonal Connectors */}
      {hasChildren && !isCollapsed && (
        <div className="flex flex-col items-center">
          <div
            aria-hidden="true"
            style={stemColor ? { backgroundColor: stemColor } : undefined}
            className={`${stemColor ? 'w-[2.5px]' : 'w-px bg-stone-300 dark:bg-stone-700'} h-5`}
          />
          <div className="flex items-start gap-5 relative">
            {children.map((child, idx) => {
              const isFirst = idx === 0;
              const isLast = idx === children.length - 1;
              const onlyOne = children.length === 1;
              const edgeKey = makeEdgeKey(unit.uid, child.unit.uid);
              const edgeColor = lineageSets.ancestorEdgeKeys.has(edgeKey)
                ? palette.ancestorStroke
                : lineageSets.descendantEdgeKeys.has(edgeKey)
                ? palette.descendantStroke
                : undefined;

              return (
                <div key={child.unit.uid} className="flex flex-col items-center relative">
                  {!onlyOne && (
                    <div
                      aria-hidden="true"
                      style={edgeColor ? { backgroundColor: edgeColor } : undefined}
                      className={`${
                        edgeColor ? 'h-[2.5px] z-[1]' : 'h-px bg-stone-300 dark:bg-stone-700'
                      } absolute top-0 ${
                        isFirst
                          ? 'left-1/2 right-[-10px]'
                          : isLast
                          ? 'left-[-10px] right-1/2'
                          : 'left-[-10px] right-[-10px]'
                      }`}
                    />
                  )}
                  <div
                    aria-hidden="true"
                    style={edgeColor ? { backgroundColor: edgeColor } : undefined}
                    className={`${edgeColor ? 'w-[2.5px]' : 'w-px bg-stone-300 dark:bg-stone-700'} h-5`}
                  />
                  <DiagramBranchNode
                    node={child}
                    collapsedUids={collapsedUids}
                    autoExpandedUids={autoExpandedUids}
                    matchedUids={matchedUids}
                    pulsingUid={pulsingUid}
                    lineageSets={lineageSets}
                    palette={palette}
                    compactMode={compactMode}
                    onToggleCollapse={onToggleCollapse}
                    onHighlightUnit={onHighlightUnit}
                    onOpenProfile={onOpenProfile}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

interface AccessibleListNodeProps {
  node: TreeNode;
  depth: number;
  collapsedUids: Set<string>;
  autoExpandedUids: Set<string>;
  matchedUids: Set<string>;
  lineageSets: LineageHighlightSets;
  palette: LineagePaletteConfig;
  onToggleCollapse: (uid: string) => void;
  onHighlightUnit: (uid: string | null) => void;
  onOpenProfile: (uid: string) => void;
}

const AccessibleListNode: React.FC<AccessibleListNodeProps> = ({
  node,
  depth,
  collapsedUids,
  autoExpandedUids,
  matchedUids,
  lineageSets,
  palette,
  onToggleCollapse,
  onHighlightUnit,
  onOpenProfile,
}) => {
  const { unit, children } = node;
  const hasChildren = children.length > 0;
  const isCollapsed =
    collapsedUids.has(unit.uid) && !autoExpandedUids.has(unit.uid);
  const isMatched = matchedUids.has(unit.uid);
  const role = getUnitLineageRole(unit.uid, lineageSets);
  const hasActive = lineageSets.selectedUid !== null;

  const label = unit.isDaughterGroup
    ? `${unit.daughters.length} Con gái: ${unit.daughters.map((d) => d.name).join(', ')}`
    : formatPersonDisplayName(unit.husband.title, unit.husband.name);

  let rowClass =
    'border-stone-200 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800/50';
  if (role === 'selected') rowClass = palette.selectedNodeClass;
  else if (role === 'ancestor') rowClass = palette.ancestorNodeClass;
  else if (role === 'descendant') rowClass = palette.descendantNodeClass;
  else if (isMatched) rowClass = 'border-[#991B1B] bg-red-50/70 dark:bg-red-950/30';

  return (
    <div style={{ marginLeft: depth > 0 ? `${Math.min(depth * 20, 120)}px` : 0 }}>
      <div
        data-unit-uid={unit.uid}
        data-lineage-role={role}
        className={`flex flex-wrap items-center justify-between gap-3 py-2.5 px-3 rounded-md border mb-1.5 transition-colors ${rowClass} ${
          hasActive && role === 'none' && !isMatchDimSkip(isMatched) ? 'opacity-65' : 'opacity-100'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {hasChildren ? (
            <button
              type="button"
              onClick={() => onToggleCollapse(unit.uid)}
              aria-expanded={!isCollapsed}
              aria-label={isCollapsed ? `Mở nhánh ${label}` : `Thu gọn nhánh ${label}`}
              className="p-1.5 rounded-sm border border-stone-300 dark:border-stone-700 hover:bg-stone-200 dark:hover:bg-stone-700 min-h-[34px] min-w-[34px] flex items-center justify-center shrink-0"
            >
              {isCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          ) : (
            <span className="w-[34px] text-center text-stone-400 shrink-0" aria-hidden="true">
              —
            </span>
          )}

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onHighlightUnit(lineageSets.selectedUid === unit.uid ? null : unit.uid)
                }
                className="text-left font-semibold text-stone-950 dark:text-stone-50 hover:text-[#991B1B] dark:hover:text-red-400 hover:underline"
              >
                {unit.paperId ? `[${unit.paperId}] ` : ''}
                {label}
              </button>
              {role === 'selected' && (
                <span className="text-xs font-semibold text-stone-950 dark:text-stone-50">
                  · Đang chọn
                </span>
              )}
              {role === 'ancestor' && (
                <span className={`text-xs font-semibold ${palette.ancestorBadgeClass}`}>
                  · {palette.ancestorLabel}
                </span>
              )}
              {role === 'descendant' && (
                <span className={`text-xs font-semibold ${palette.descendantBadgeClass}`}>
                  · {palette.descendantLabel}
                </span>
              )}
            </div>

            <div className="text-xs text-stone-500 dark:text-stone-400 flex flex-wrap items-center gap-x-2">
              <span>{unit.generationLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{unit.sheet}</span>
              {!unit.isDaughterGroup && unit.wives.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    Phối ngẫu:{' '}
                    {unit.wives.map((w) => formatPersonDisplayName(w.title, w.name)).join(', ')}
                  </span>
                </>
              )}
              {unit.notes.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#991B1B] dark:text-red-400 font-medium">
                    {unit.notes.join(', ')}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenProfile(unit.uid)}
          aria-label={`Mở hồ sơ ${label}`}
          className="px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 shrink-0 min-h-[36px] inline-flex items-center gap-1.5"
        >
          <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Hồ sơ</span>
        </button>
      </div>

      {hasChildren && !isCollapsed && (
        <div>
          {children.map((child) => (
            <AccessibleListNode
              key={child.unit.uid}
              node={child}
              depth={depth + 1}
              collapsedUids={collapsedUids}
              autoExpandedUids={autoExpandedUids}
              matchedUids={matchedUids}
              lineageSets={lineageSets}
              palette={palette}
              onToggleCollapse={onToggleCollapse}
              onHighlightUnit={onHighlightUnit}
              onOpenProfile={onOpenProfile}
            />
          ))}
        </div>
      )}
    </div>
  );
};

function isMatchDimSkip(isMatched: boolean): boolean {
  return isMatched;
}

