import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronRight,
  GitFork,
  Heart,
  Home,
  Map as MapIcon,
  Minus,
  Plus,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import type { ClanUnit } from '../types/genealogy';
import { formatPersonDisplayName } from '../utils/genealogyParser';
import {
  getUnitLineageRole,
  type LineageHighlightSets,
  type LineagePaletteConfig,
} from '../utils/mindmapLayout';
import {
  computeTreeV2Layout,
  getRootBreadcrumb,
  rectsIntersect,
  type TreeV2LayoutResult,
  type TreeV2PersonCard,
} from '../utils/treeV2Layout';
import {
  clampCameraPan,
  clampZoom,
  computeCenteredCamera,
  computeFocusCameraOnTarget,
  computeNextZoomFromWheel,
  zoomCameraAtPoint,
  type CameraState,
} from '../utils/zoomHelpers';

const MIN_V2_ZOOM = 0.25;
const MAX_V2_ZOOM = 1.9;

interface TreeV2CanvasProps {
  units: ClanUnit[];
  allUnits: ClanUnit[];
  collapsedUids: Set<string>;
  autoExpandedUids: Set<string>;
  matchedUids: Set<string>;
  highlightedUnitUid: string | null;
  kinshipPathUids?: Set<string>;
  lineageSets: LineageHighlightSets;
  palette: LineagePaletteConfig;
  compactMode: boolean;
  elderMode: boolean;
  reducedMotion?: boolean;
  dynamicRootUid: string | null;
  flyToRequest?: { uid: string; seq: number } | null;
  camera: CameraState;
  onChangeCamera: (next: CameraState) => void;
  onToggleCollapse: (uid: string) => void;
  onHighlightUnit: (uid: string | null) => void;
  onOpenProfile: (uid: string) => void;
  onSetDynamicRoot: (uid: string | null) => void;
  onOpenKinshipWith: (uid: string) => void;
  onQuickAddChild?: (unit: ClanUnit) => void;
  onLayoutReady?: (layout: TreeV2LayoutResult) => void;
  resetSignal?: number;
  centerSignal?: number;
}

export const TreeV2Canvas: React.FC<TreeV2CanvasProps> = ({
  units,
  allUnits,
  collapsedUids,
  autoExpandedUids,
  matchedUids,
  highlightedUnitUid,
  kinshipPathUids,
  lineageSets,
  palette,
  compactMode,
  elderMode,
  reducedMotion = false,
  dynamicRootUid,
  flyToRequest,
  camera,
  onChangeCamera,
  onToggleCollapse,
  onHighlightUnit,
  onOpenProfile,
  onSetDynamicRoot,
  onOpenKinshipWith,
  onQuickAddChild,
  onLayoutReady,
  resetSignal,
  centerSignal,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<CameraState>(camera);
  cameraRef.current = camera;

  const [viewportSize, setViewportSize] = useState({ width: 1200, height: 600 });
  const [isDragging, setIsDragging] = useState(false);
  const [isFlying, setIsFlying] = useState(false);
  const [pulsingUid, setPulsingUid] = useState<string | null>(null);
  const [hoveredUnitUid, setHoveredUnitUid] = useState<string | null>(null);
  const [showMinimap, setShowMinimap] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : true
  );
  const lastVpWidthRef = useRef<number>(typeof window !== 'undefined' ? window.innerWidth : 1200);
  const [failedPortraits, setFailedPortraits] = useState<Set<string>>(new Set());

  const dragStartRef = useRef({ x: 0, y: 0, camX: 0, camY: 0 });
  const touchStateRef = useRef<{
    mode: 'none' | 'pan' | 'pinch';
    startX: number;
    startY: number;
    camX: number;
    camY: number;
    startDist: number;
    startZoom: number;
    midX: number;
    midY: number;
  }>({ mode: 'none', startX: 0, startY: 0, camX: 0, camY: 0, startDist: 0, startZoom: 1, midX: 0, midY: 0 });
  const handledFlySeqRef = useRef(0);
  const flyTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const didInitialCenterRef = useRef(false);

  const layout = useMemo(
    () =>
      computeTreeV2Layout(dynamicRootUid ? allUnits : units, {
        collapsedUids,
        autoExpandedUids,
        rootUnitUid: dynamicRootUid,
        config: { compactMode },
      }),
    [units, allUnits, collapsedUids, autoExpandedUids, dynamicRootUid, compactMode]
  );

  useEffect(() => {
    onLayoutReady?.(layout);
  }, [layout, onLayoutReady]);

  const breadcrumb = useMemo(
    () => getRootBreadcrumb(allUnits, dynamicRootUid),
    [allUnits, dynamicRootUid]
  );

  useLayoutEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const update = () => {
      setViewportSize({ width: vp.clientWidth || 1200, height: vp.clientHeight || 600 });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(vp);
    return () => ro.disconnect();
  }, []);

  const centerOnLayout = useCallback(
    (overrideZoom?: number) => {
      const vp = viewportRef.current;
      if (!vp || layout.width === 0) return;
      const vpW = vp.clientWidth || 1200;
      const vpH = vp.clientHeight || 600;
      const defaultReadableZoom = vpW < 640 ? 0.62 : 0.85;
      const targetZoom = clampZoom(
        overrideZoom ?? defaultReadableZoom,
        MIN_V2_ZOOM,
        MAX_V2_ZOOM
      );
      const next = computeCenteredCamera(
        targetZoom,
        vpW,
        vpH,
        layout.width,
        layout.height,
        'top-center'
      );
      cameraRef.current = next;
      onChangeCamera(next);
    },
    [layout.width, layout.height, onChangeCamera]
  );

  // Recenter smoothly when viewport crosses desktop/mobile widths or rotates
  useEffect(() => {
    const prevW = lastVpWidthRef.current;
    if (Math.abs(viewportSize.width - prevW) >= 120) {
      lastVpWidthRef.current = viewportSize.width;
      if (viewportSize.width < 640 && prevW >= 640) {
        setShowMinimap(false);
      }
      if (didInitialCenterRef.current) {
        centerOnLayout();
      }
    }
  }, [viewportSize.width, centerOnLayout]);

  useLayoutEffect(() => {
    if (!didInitialCenterRef.current && layout.width > 0) {
      didInitialCenterRef.current = true;
      centerOnLayout();
    }
  }, [layout.width, centerOnLayout]);

  useEffect(() => {
    if (resetSignal && resetSignal > 0) {
      centerOnLayout(0.85);
    }
  }, [resetSignal, centerOnLayout]);

  useEffect(() => {
    if (centerSignal && centerSignal > 0) {
      centerOnLayout();
    }
  }, [centerSignal, centerOnLayout]);

  useEffect(() => {
    if (dynamicRootUid !== null) {
      centerOnLayout();
    }
  }, [dynamicRootUid]);

  // Smooth fly-to target cluster
  useEffect(() => {
    if (!flyToRequest || flyToRequest.seq === handledFlySeqRef.current) return;
    const cluster = layout.clusterMap.get(flyToRequest.uid);
    if (!cluster) return;
    const vp = viewportRef.current;
    if (!vp) return;

    handledFlySeqRef.current = flyToRequest.seq;
    const targetCenterX = cluster.clusterRect.x + cluster.clusterRect.width / 2;
    const targetCenterY = cluster.clusterRect.y + cluster.clusterRect.height / 2;
    const desiredZoom = clampZoom(Math.max(cameraRef.current.zoom, 0.92), MIN_V2_ZOOM, MAX_V2_ZOOM);
    const nextCam = computeFocusCameraOnTarget({
      vpWidth: vp.clientWidth || 1200,
      vpHeight: vp.clientHeight || 600,
      contentWidth: layout.width,
      contentHeight: layout.height,
      targetCenterX,
      targetCenterY,
      targetZoom: desiredZoom,
    });

    if (flyTimerRef.current) window.clearTimeout(flyTimerRef.current);
    if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    setIsFlying(!reducedMotion);
    setPulsingUid(flyToRequest.uid);
    cameraRef.current = nextCam;
    onChangeCamera(nextCam);

    flyTimerRef.current = window.setTimeout(() => setIsFlying(false), reducedMotion ? 0 : 520);
    pulseTimerRef.current = window.setTimeout(() => {
      setPulsingUid((curr) => (curr === flyToRequest.uid ? null : curr));
    }, 2000);
  }, [flyToRequest, layout, reducedMotion, onChangeCamera]);

  // Cursor-centered wheel zoom
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp || elderMode) return;
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY === 0) return;
      e.preventDefault();
      const current = cameraRef.current;
      const nextZoom = computeNextZoomFromWheel(
        current.zoom,
        e.deltaY,
        MIN_V2_ZOOM,
        MAX_V2_ZOOM,
        { ctrlKey: e.ctrlKey, deltaMode: e.deltaMode }
      );
      if (nextZoom === current.zoom) return;
      const vpRect = vp.getBoundingClientRect();
      const localX = e.clientX - vpRect.left;
      const localY = e.clientY - vpRect.top;
      const zoomed = zoomCameraAtPoint(current, nextZoom, localX, localY);
      const clamped = clampCameraPan(
        zoomed.x,
        zoomed.y,
        zoomed.zoom,
        vp.clientWidth,
        vp.clientHeight,
        layout.width,
        layout.height
      );
      const nextCam: CameraState = { x: clamped.x, y: clamped.y, zoom: zoomed.zoom };
      cameraRef.current = nextCam;
      onChangeCamera(nextCam);
    };
    vp.addEventListener('wheel', onWheel, { passive: false });
    return () => vp.removeEventListener('wheel', onWheel);
  }, [elderMode, layout.width, layout.height, onChangeCamera]);

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (elderMode || !viewportRef.current) return;
    if ((e.target as HTMLElement).closest('button, a, input, select')) return;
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
      layout.width,
      layout.height
    );
    const next: CameraState = {
      x: clamped.x,
      y: clamped.y,
      zoom: cameraRef.current.zoom,
    };
    cameraRef.current = next;
    onChangeCamera(next);
  };

  const stopDragging = () => setIsDragging(false);

  const getTouchDistance = (t1: React.Touch, t2: React.Touch) =>
    Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (elderMode || !viewportRef.current) return;
    if ((e.target as HTMLElement).closest('button, a, input, select')) return;
    setIsFlying(false);
    if (e.touches.length === 1) {
      touchStateRef.current = {
        mode: 'pan',
        startX: e.touches[0].clientX,
        startY: e.touches[0].clientY,
        camX: cameraRef.current.x,
        camY: cameraRef.current.y,
        startDist: 0,
        startZoom: cameraRef.current.zoom,
        midX: 0,
        midY: 0,
      };
    } else if (e.touches.length === 2) {
      const vpRect = viewportRef.current.getBoundingClientRect();
      touchStateRef.current = {
        mode: 'pinch',
        startX: 0,
        startY: 0,
        camX: cameraRef.current.x,
        camY: cameraRef.current.y,
        startDist: getTouchDistance(e.touches[0], e.touches[1]),
        startZoom: cameraRef.current.zoom,
        midX: (e.touches[0].clientX + e.touches[1].clientX) / 2 - vpRect.left,
        midY: (e.touches[0].clientY + e.touches[1].clientY) / 2 - vpRect.top,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const ts = touchStateRef.current;
    const vp = viewportRef.current;
    if (elderMode || !vp || ts.mode === 'none') return;

    if (ts.mode === 'pan' && e.touches.length === 1) {
      const dx = e.touches[0].clientX - ts.startX;
      const dy = e.touches[0].clientY - ts.startY;
      const clamped = clampCameraPan(
        ts.camX + dx,
        ts.camY + dy,
        cameraRef.current.zoom,
        vp.clientWidth,
        vp.clientHeight,
        layout.width,
        layout.height
      );
      const next: CameraState = { x: clamped.x, y: clamped.y, zoom: cameraRef.current.zoom };
      cameraRef.current = next;
      onChangeCamera(next);
    } else if (ts.mode === 'pinch' && e.touches.length === 2 && ts.startDist > 0) {
      const dist = getTouchDistance(e.touches[0], e.touches[1]);
      const ratio = dist / ts.startDist;
      const nextZoom = clampZoom(ts.startZoom * ratio, MIN_V2_ZOOM, MAX_V2_ZOOM);
      const zoomed = zoomCameraAtPoint(
        { x: ts.camX, y: ts.camY, zoom: ts.startZoom },
        nextZoom,
        ts.midX,
        ts.midY
      );
      const clamped = clampCameraPan(
        zoomed.x,
        zoomed.y,
        zoomed.zoom,
        vp.clientWidth,
        vp.clientHeight,
        layout.width,
        layout.height
      );
      const next: CameraState = { x: clamped.x, y: clamped.y, zoom: zoomed.zoom };
      cameraRef.current = next;
      onChangeCamera(next);
    }
  };

  const handleTouchEnd = () => {
    touchStateRef.current.mode = 'none';
  };

  const handleMinimapJump = (e: React.MouseEvent<HTMLDivElement>) => {
    const vp = viewportRef.current;
    if (!vp || layout.width === 0 || layout.height === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const fracX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const fracY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const targetWorldX = fracX * layout.width;
    const targetWorldY = fracY * layout.height;
    const next = computeFocusCameraOnTarget({
      vpWidth: vp.clientWidth,
      vpHeight: vp.clientHeight,
      contentWidth: layout.width,
      contentHeight: layout.height,
      targetCenterX: targetWorldX,
      targetCenterY: targetWorldY,
      targetZoom: cameraRef.current.zoom,
    });
    cameraRef.current = next;
    onChangeCamera(next);
  };

  // Viewport culling in world coordinates so 300+ cards stay ultra-responsive
  const visibleWorldRect = useMemo(() => {
    const z = Math.max(camera.zoom, 0.1);
    const pad = 280;
    return {
      x: -camera.x / z - pad,
      y: -camera.y / z - pad,
      width: viewportSize.width / z + pad * 2,
      height: viewportSize.height / z + pad * 2,
    };
  }, [camera.x, camera.y, camera.zoom, viewportSize.width, viewportSize.height]);

  const visibleClusters = useMemo(() => {
    if (elderMode) return layout.clusters;
    return layout.clusters.filter((c) => rectsIntersect(c.clusterRect, visibleWorldRect));
  }, [layout.clusters, visibleWorldRect, elderMode]);

  const hasKinshipPath = Boolean(kinshipPathUids && kinshipPathUids.size > 0);
  const hasLineageHighlight = Boolean(highlightedUnitUid);

  const getCardClasses = (card: TreeV2PersonCard): string => {
    const isMatched = matchedUids.has(card.unitUid);
    const isPulsing = pulsingUid === card.unitUid;
    const isOnKinshipPath = Boolean(kinshipPathUids && kinshipPathUids.has(card.unitUid));
    const role = getUnitLineageRole(card.unitUid, lineageSets);

    if (isPulsing) {
      return 'ring-2 ring-[#991B1B] dark:ring-red-400 bg-red-50 dark:bg-red-950/50 border-[#991B1B] dark:border-red-400';
    }
    if (isOnKinshipPath) {
      return 'bg-amber-50 dark:bg-amber-950/40 border-amber-600 dark:border-amber-400 ring-2 ring-amber-500/40';
    }
    if (isMatched) {
      return 'bg-amber-50 dark:bg-amber-950/40 border-amber-600 dark:border-amber-400 ring-1 ring-amber-500/40';
    }
    if (role === 'selected') {
      return 'bg-stone-900 text-white border-stone-900 dark:bg-stone-100 dark:text-stone-950 dark:border-stone-100 shadow-sm';
    }
    if (role === 'ancestor') {
      return `${palette.ancestorNodeClass} shadow-xs`;
    }
    if (role === 'descendant') {
      return `${palette.descendantNodeClass} shadow-xs`;
    }
    if (card.isMartyr) {
      return 'bg-red-50/80 dark:bg-red-950/25 border-[#991B1B] dark:border-red-700 text-stone-900 dark:text-stone-100';
    }
    if (card.kind === 'daughter_group') {
      return 'bg-violet-50/70 dark:bg-violet-950/25 border-violet-300 dark:border-violet-800 text-stone-900 dark:text-stone-100';
    }
    if (card.kind === 'wife') {
      return 'bg-[#FAF7F2] dark:bg-[#231F1B] border-stone-300/90 dark:border-stone-700 text-stone-900 dark:text-stone-100 hover:border-stone-400 dark:hover:border-stone-500';
    }
    return 'bg-white dark:bg-[#1E1B18] border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100 hover:border-stone-500 dark:hover:border-stone-500';
  };

  const getInitials = (name: string) => {
    const parts = name.replace(/^[-–•\s]+/, '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return parts[parts.length - 1].charAt(0).toUpperCase();
  };

  const renderCard = (card: TreeV2PersonCard) => {
    const role = getUnitLineageRole(card.unitUid, lineageSets);
    const isDimmed =
      (hasLineageHighlight && role === 'none' && !matchedUids.has(card.unitUid)) ||
      (hasKinshipPath && !(kinshipPathUids?.has(card.unitUid)));
    const isSelected = role === 'selected';
    const hasValidPortrait = Boolean(card.portraitUrl && !failedPortraits.has(card.portraitUrl));
    const parentUnitObj = allUnits.find((u) => u.uid === card.unitUid);

    return (
      <div
        key={card.id}
        data-unit-uid={card.kind === 'husband' || card.kind === 'daughter_group' ? card.unitUid : undefined}
        data-card-id={card.id}
        data-card-kind={card.kind}
        onMouseEnter={() => setHoveredUnitUid(card.unitUid)}
        onMouseLeave={() => setHoveredUnitUid((curr) => (curr === card.unitUid ? null : curr))}
        style={{
          position: 'absolute',
          left: card.rect.x,
          top: card.rect.y,
          width: card.rect.width,
          height: card.rect.height,
        }}
        className={`rounded-md border transition-colors transition-opacity duration-150 ${getCardClasses(
          card
        )} ${isDimmed ? 'opacity-30' : 'opacity-100'} flex flex-col justify-between p-2`}
      >
        <button
          type="button"
          onClick={() => onHighlightUnit(card.unitUid)}
          onDoubleClick={() => onOpenProfile(card.unitUid)}
          title={`${card.displayName} · ${card.subtitle}${card.motherLabel ? ` · ${card.motherLabel}` : ''}${card.marriageDate ? ` · Cưới ${card.marriageDate}` : ''}${card.lunarDeathDate ? ` · Giỗ ${card.lunarDeathDate}` : ''} (Nhấn để tô sáng, nhấn đúp mở hồ sơ)`}
          className="text-left w-full flex-1 min-h-0 flex items-start gap-1.5 focus-visible:outline-2 focus-visible:outline-[#991B1B] rounded-xs"
        >
          {!compactMode && (
            hasValidPortrait ? (
              <img
                src={card.portraitUrl}
                alt={card.displayName}
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedPortraits((prev) => new Set(prev).add(card.portraitUrl!))
                }
                className="w-6 h-6 rounded-full object-cover shrink-0 border border-black/10 mt-0.5"
              />
            ) : (
              <span
                aria-hidden="true"
                className={`w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-[9.5px] font-semibold mt-0.5 ${
                  isSelected
                    ? 'bg-white/20 text-white dark:bg-black/15 dark:text-stone-900'
                    : card.kind === 'wife'
                    ? 'bg-amber-100/90 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200'
                    : card.kind === 'daughter_group'
                    ? 'bg-violet-100 text-violet-900 dark:bg-violet-900/40 dark:text-violet-200'
                    : card.isMartyr
                    ? 'bg-red-100 text-[#991B1B] dark:bg-red-900/50 dark:text-red-200'
                    : 'bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-200'
                }`}
              >
                {getInitials(card.name || card.displayName)}
              </span>
            )
          )}
          <span className="flex-1 min-w-0 flex flex-col justify-start">
            <span
              className={`font-semibold leading-snug line-clamp-1 ${
                elderMode ? 'text-[13.5px]' : compactMode ? 'text-[11px]' : 'text-[12px]'
              } ${card.isMartyr && !isSelected ? 'text-[#991B1B] dark:text-red-400' : ''}`}
            >
              {card.displayName}
            </span>
            <span
              className={`mt-0.5 line-clamp-1 ${
                compactMode ? 'text-[9.5px]' : 'text-[10.5px]'
              } ${isSelected ? 'text-stone-300 dark:text-stone-600' : 'text-stone-500 dark:text-stone-400'}`}
            >
              {card.motherLabel ? `${card.motherLabel}` : card.subtitle}
            </span>
          </span>
        </button>

        {!compactMode && (
          <div className="flex items-center justify-between gap-1 pt-1 border-t border-black/5 dark:border-white/5 text-[9.5px]">
            <span
              className={`font-medium truncate ${
                isSelected
                  ? 'text-stone-200 dark:text-stone-700'
                  : card.isMartyr
                  ? 'text-[#991B1B] dark:text-red-400'
                  : card.relationshipType === 'adopted'
                  ? 'text-sky-700 dark:text-sky-400'
                  : card.deceased
                  ? 'text-stone-500 dark:text-stone-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {card.statusLabel}
              {card.marriageStatus === 'divorced' && card.kind === 'husband' ? ' · Ly hôn' : ''}
              {card.lunarDeathDate ? ` · ${card.lunarDeathDate}` : ''}
            </span>
            {card.kind !== 'wife' && (
              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenProfile(card.unitUid);
                  }}
                  aria-label={`Mở hồ sơ ${card.displayName}`}
                  title="Mở hồ sơ"
                  className={`p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 ${
                    isSelected ? 'text-white dark:text-stone-900' : 'text-stone-500 dark:text-stone-400'
                  }`}
                >
                  <UserCheck className="w-3 h-3" aria-hidden="true" />
                </button>
                {(hoveredUnitUid === card.unitUid || isSelected) && (
                  <>
                    {onQuickAddChild && parentUnitObj && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onQuickAddChild(parentUnitObj);
                        }}
                        aria-label={`Thêm con cho ${card.displayName}`}
                        title="Thêm nhanh con / hậu duệ"
                        className={`p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 ${
                          isSelected ? 'text-white dark:text-stone-900' : 'text-[#991B1B] dark:text-red-400'
                        }`}
                      >
                        <UserPlus className="w-3 h-3" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSetDynamicRoot(card.unitUid);
                      }}
                      aria-label={`Đặt ${card.displayName} làm gốc cây`}
                      title="Đặt làm gốc cây"
                      className={`p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 ${
                        isSelected ? 'text-white dark:text-stone-900' : 'text-stone-500 dark:text-stone-400'
                      }`}
                    >
                      <GitFork className="w-3 h-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenKinshipWith(card.unitUid);
                      }}
                      aria-label={`Tính xưng hô với ${card.displayName}`}
                      title="Tính xưng hô"
                      className={`p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 ${
                        isSelected ? 'text-white dark:text-stone-900' : 'text-stone-500 dark:text-stone-400'
                      }`}
                    >
                      <Users className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col">
      {/* Dynamic Root Breadcrumb Bar */}
      {dynamicRootUid && breadcrumb.length > 0 && (
        <div
          data-testid="tree-v2-breadcrumb"
          className="px-4 py-2 bg-amber-50/70 dark:bg-amber-950/20 border-b border-amber-200/80 dark:border-amber-900/50 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <nav aria-label="Đường dẫn gốc cây" className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => onSetDynamicRoot(null)}
              className="inline-flex items-center gap-1 font-medium text-[#991B1B] dark:text-red-400 hover:underline whitespace-nowrap"
            >
              <Home className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Thượng Tổ</span>
            </button>
            {breadcrumb.map((anc, idx) => {
              const isLast = idx === breadcrumb.length - 1;
              const name = formatPersonDisplayName(anc.husband.title, anc.husband.name);
              return (
                <React.Fragment key={anc.uid}>
                  <ChevronRight className="w-3 h-3 text-stone-400 shrink-0" aria-hidden="true" />
                  <button
                    type="button"
                    disabled={isLast}
                    onClick={() => onSetDynamicRoot(anc.uid)}
                    className={`whitespace-nowrap ${
                      isLast
                        ? 'font-semibold text-stone-900 dark:text-stone-100 cursor-default'
                        : 'text-stone-600 dark:text-stone-300 hover:text-stone-950 dark:hover:text-white hover:underline'
                    }`}
                  >
                    {name}
                  </button>
                </React.Fragment>
              );
            })}
          </nav>
          <button
            type="button"
            onClick={() => onSetDynamicRoot(null)}
            className="text-xs font-medium text-stone-700 dark:text-stone-200 hover:underline whitespace-nowrap"
          >
            Về toàn dòng họ
          </button>
        </div>
      )}

      {/* Interactive Viewport */}
      <div
        ref={viewportRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={stopDragging}
        onMouseLeave={stopDragging}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        data-testid="tree-v2-canvas"
        data-cluster-count={layout.clusters.length}
        data-card-count={layout.cards.length}
        title={elderMode ? undefined : 'Cuộn chuột hoặc chụm 2 ngón để thu phóng · Kéo nền để di chuyển'}
        className={`relative ${
          elderMode
            ? 'p-4 overflow-auto max-h-[720px]'
            : 'h-[580px] sm:h-[640px] overflow-clip select-none touch-none'
        } ${!elderMode && (isDragging ? 'cursor-grabbing' : 'cursor-grab')}`}
      >
        <div
          style={
            elderMode
              ? {
                  width: layout.width,
                  height: layout.height,
                  position: 'relative',
                  margin: '0 auto',
                  textRendering: 'geometricPrecision',
                }
              : {
                  width: layout.width,
                  height: layout.height,
                  transform: `translate(${Math.round(camera.x)}px, ${Math.round(camera.y)}px) scale(${camera.zoom})`,
                  transformOrigin: '0 0',
                  textRendering: 'geometricPrecision',
                }
          }
          className={
            elderMode
              ? 'relative antialiased'
              : `absolute top-0 left-0 antialiased ${
                  isFlying && !isDragging && !reducedMotion
                    ? 'transition-transform duration-500 ease-out'
                    : ''
                }`
          }
        >
          {/* Orthogonal SVG Connector Layer */}
          <svg
            width={layout.width}
            height={layout.height}
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            shapeRendering="crispEdges"
            className="absolute inset-0 pointer-events-none"
            aria-hidden="true"
          >
            {layout.edges.map((edge) => {
              const isMarriage = edge.kind !== 'parent_child';
              const isPrimaryMarriage = edge.kind === 'marriage_primary';
              const isKinEdge =
                hasKinshipPath &&
                Boolean(kinshipPathUids?.has(edge.fromUid) && kinshipPathUids?.has(edge.toUid));
              const isAncEdge =
                edge.kind === 'parent_child' &&
                hasLineageHighlight &&
                (lineageSets.ancestorUids.has(edge.fromUid) || edge.fromUid === highlightedUnitUid) &&
                (lineageSets.ancestorUids.has(edge.toUid) || edge.toUid === highlightedUnitUid);
              const isDescEdge =
                edge.kind === 'parent_child' &&
                hasLineageHighlight &&
                (lineageSets.descendantUids.has(edge.fromUid) || edge.fromUid === highlightedUnitUid) &&
                (lineageSets.descendantUids.has(edge.toUid) || edge.toUid === highlightedUnitUid);

              let stroke = isMarriage ? '#991B1B' : '#78716C';
              let strokeWidth = isPrimaryMarriage ? 2 : 1.5;
              let opacity = hasLineageHighlight || hasKinshipPath ? 0.22 : isMarriage ? 1 : 0.78;

              if (isKinEdge) {
                stroke = '#D97706';
                strokeWidth = 2.5;
                opacity = 1;
              } else if (isAncEdge) {
                stroke = palette.ancestorSwatch;
                strokeWidth = 2.5;
                opacity = 1;
              } else if (isDescEdge) {
                stroke = palette.descendantSwatch;
                strokeWidth = 2.5;
                opacity = 1;
              } else if (isMarriage && (edge.fromUid === highlightedUnitUid || kinshipPathUids?.has(edge.fromUid))) {
                opacity = 1;
              }

              return (
                <path
                  key={edge.id}
                  d={edge.d}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={strokeWidth}
                  strokeOpacity={opacity}
                  strokeLinecap="square"
                  strokeLinejoin="miter"
                  vectorEffect="non-scaling-stroke"
                  strokeDasharray={edge.dashed ? '5 4' : undefined}
                />
              );
            })}
          </svg>

          {/* Cards, Marriage Junction Symbols, and Collapse Toggles */}
          {visibleClusters.map((cluster) => (
            <React.Fragment key={cluster.unitUid}>
              {cluster.allCards.map(renderCard)}

              {cluster.marriageBar && cluster.toggleAnchor ? (
                <button
                  type="button"
                  data-testid={`tree-v2-marriage-toggle-${cluster.unitUid}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleCollapse(cluster.unitUid);
                  }}
                  aria-expanded={!cluster.toggleAnchor.isCollapsed}
                  aria-label={
                    cluster.toggleAnchor.isCollapsed
                      ? `Mở ${cluster.toggleAnchor.childCount} hậu duệ`
                      : `Thu gọn ${cluster.toggleAnchor.childCount} hậu duệ`
                  }
                  title={
                    cluster.toggleAnchor.isCollapsed
                      ? `Mở nhánh (${cluster.toggleAnchor.childCount} cụm)`
                      : 'Thu gọn nhánh'
                  }
                  style={{
                    position: 'absolute',
                    left: cluster.marriageBar.cx - 20,
                    top: cluster.marriageBar.cy - 20,
                    width: 40,
                    height: 40,
                  }}
                  className={`rounded-full bg-[#FBF9F5] dark:bg-[#161412] border-[1.5px] flex flex-col items-center justify-center gap-0.5 shadow-xs z-10 transition-colors cursor-pointer ${
                    cluster.toggleAnchor.isCollapsed
                      ? 'border-[#991B1B]/80 dark:border-red-500/80 hover:bg-red-50 dark:hover:bg-red-950/40'
                      : 'border-[#991B1B]/60 dark:border-red-500/70 hover:bg-stone-100 dark:hover:bg-stone-800'
                  }`}
                >
                  <Heart
                    className="w-3 h-3 text-[#991B1B] dark:text-red-400 fill-[#991B1B]/20 shrink-0"
                    aria-hidden="true"
                  />
                  {cluster.toggleAnchor.isCollapsed ? (
                    <span className="text-[9.5px] font-bold font-mono-tabular leading-none text-[#991B1B] dark:text-red-300">
                      +{cluster.toggleAnchor.childCount}
                    </span>
                  ) : (
                    <Minus
                      className="w-2.5 h-2.5 text-stone-600 dark:text-stone-300 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </button>
              ) : cluster.marriageBar ? (
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: cluster.marriageBar.cx - 11,
                    top: cluster.marriageBar.cy - 11,
                    width: 22,
                    height: 22,
                  }}
                  className="rounded-full bg-[#FBF9F5] dark:bg-[#161412] border border-[#991B1B]/70 dark:border-red-500/80 flex items-center justify-center shadow-xs pointer-events-none"
                >
                  <Heart className="w-3 h-3 text-[#991B1B] dark:text-red-400 fill-[#991B1B]/20" />
                </div>
              ) : null}

              {!cluster.marriageBar && cluster.toggleAnchor && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleCollapse(cluster.unitUid);
                  }}
                  aria-expanded={!cluster.toggleAnchor.isCollapsed}
                  aria-label={
                    cluster.toggleAnchor.isCollapsed
                      ? `Mở ${cluster.toggleAnchor.childCount} hậu duệ`
                      : `Thu gọn ${cluster.toggleAnchor.childCount} hậu duệ`
                  }
                  title={
                    cluster.toggleAnchor.isCollapsed
                      ? `Mở nhánh (${cluster.toggleAnchor.childCount} cụm)`
                      : 'Thu gọn nhánh'
                  }
                  style={{
                    position: 'absolute',
                    left: cluster.toggleAnchor.x - 16,
                    top: cluster.toggleAnchor.y - 10,
                    height: 20,
                  }}
                  className="px-1.5 min-w-[32px] rounded-full border border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 text-[10px] font-semibold font-mono-tabular text-stone-700 dark:text-stone-200 inline-flex items-center justify-center gap-0.5 shadow-xs z-10"
                >
                  {cluster.toggleAnchor.isCollapsed ? (
                    <>
                      <Plus className="w-2.5 h-2.5" aria-hidden="true" />
                      <span>{cluster.toggleAnchor.childCount}</span>
                    </>
                  ) : (
                    <Minus className="w-2.5 h-2.5" aria-hidden="true" />
                  )}
                </button>
              )}
            </React.Fragment>
          ))}
        </div>

        {/* Interactive Mini-Map Navigator */}
        {!elderMode && layout.clusters.length > 1 && (
          <div className="no-print absolute right-3 bottom-3 z-20 flex flex-col items-end gap-1">
            {showMinimap && (
              <div
                data-testid="tree-v2-minimap"
                onClick={handleMinimapJump}
                title="Bấm để nhảy nhanh tới vị trí trên sơ đồ"
                className="relative w-36 h-24 sm:w-44 sm:h-28 rounded-md border border-stone-300/90 dark:border-stone-700 bg-white/90 dark:bg-[#1C1917]/90 backdrop-blur-xs shadow-md overflow-hidden cursor-crosshair"
              >
                <svg
                  viewBox={`0 0 ${Math.max(layout.width, 1)} ${Math.max(layout.height, 1)}`}
                  preserveAspectRatio="xMidYMid meet"
                  className="w-full h-full pointer-events-none"
                  aria-hidden="true"
                >
                  {layout.clusters.map((c) => {
                    const isSel = c.unitUid === highlightedUnitUid;
                    const fill = isSel
                      ? '#991B1B'
                      : c.unit.isMartyr
                      ? '#DC2626'
                      : '#78716C';
                    return (
                      <rect
                        key={c.unitUid}
                        x={c.clusterRect.x}
                        y={c.clusterRect.y}
                        width={Math.max(c.clusterRect.width, 20)}
                        height={Math.max(c.clusterRect.height, 20)}
                        rx={8}
                        fill={fill}
                        opacity={isSel ? 1 : 0.65}
                      />
                    );
                  })}
                  <rect
                    x={Math.max(0, -camera.x / Math.max(camera.zoom, 0.1))}
                    y={Math.max(0, -camera.y / Math.max(camera.zoom, 0.1))}
                    width={Math.min(layout.width, viewportSize.width / Math.max(camera.zoom, 0.1))}
                    height={Math.min(layout.height, viewportSize.height / Math.max(camera.zoom, 0.1))}
                    fill="#991B1B"
                    fillOpacity={0.12}
                    stroke="#991B1B"
                    strokeWidth={Math.max(layout.width / 80, 12)}
                  />
                </svg>
              </div>
            )}
            <button
              type="button"
              onClick={() => setShowMinimap((v) => !v)}
              aria-pressed={showMinimap}
              aria-label={showMinimap ? 'Ẩn bản đồ thu nhỏ' : 'Hiện bản đồ thu nhỏ'}
              title={showMinimap ? 'Ẩn mini-map' : 'Hiện mini-map'}
              className="px-2 py-1 rounded-md border border-stone-300 dark:border-stone-700 bg-white/90 dark:bg-stone-900/90 text-[10px] font-medium text-stone-700 dark:text-stone-200 inline-flex items-center gap-1 shadow-xs hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <MapIcon className="w-3 h-3" aria-hidden="true" />
              <span>{showMinimap ? 'Ẩn bản đồ nhỏ' : 'Bản đồ nhỏ'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
