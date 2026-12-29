import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Crosshair,
  GitFork,
  Layers,
  Maximize2,
  Minimize2,
  Orbit,
  RotateCcw,
  UserCheck,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { ClanUnit, TreeNode } from '../types/genealogy';
import { formatPersonDisplayName } from '../utils/genealogyParser';
import {
  computeHorizontalMindmap,
  computeRadialMindmap,
  getUnitLineageRole,
  LINEAGE_PALETTES,
  RADIAL_BRANCH_COLORS,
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

const MIN_MINDMAP_ZOOM = 0.3;
const MAX_MINDMAP_ZOOM = 1.8;

export type MindmapLayoutMode = 'horizontal' | 'radial';

const PALETTE_ORDER: LineagePaletteId[] = ['amber-teal', 'crimson-blue', 'plum-forest'];

interface MindmapCanvasProps {
  units: ClanUnit[];
  roots: TreeNode[];
  collapsedUids: Set<string>;
  autoExpandedUids: Set<string>;
  matchedUids: Set<string>;
  lineageSets: LineageHighlightSets;
  lineagePalette: LineagePaletteId;
  palette: LineagePaletteConfig;
  elderMode: boolean;
  reducedMotion?: boolean;
  flyToRequest?: { uid: string; seq: number } | null;
  isLevel2Expanded: boolean;
  onExpandAll: () => void;
  onExpandToLevel2: () => void;
  onCollapseToBranches: () => void;
  onChangeLineagePalette: (paletteId: LineagePaletteId) => void;
  onToggleCollapse: (uid: string) => void;
  onHighlightUnit: (uid: string | null) => void;
  onOpenProfile: (uid: string) => void;
}

function sanitizeMarkerId(color: string): string {
  return `arrow-${color.replace(/[^a-zA-Z0-9]/g, '')}`;
}

export const MindmapCanvas: React.FC<MindmapCanvasProps> = ({
  units,
  roots,
  collapsedUids,
  autoExpandedUids,
  matchedUids,
  lineageSets,
  lineagePalette,
  palette,
  elderMode,
  reducedMotion = false,
  flyToRequest,
  isLevel2Expanded,
  onExpandAll,
  onExpandToLevel2,
  onCollapseToBranches,
  onChangeLineagePalette,
  onToggleCollapse,
  onHighlightUnit,
  onOpenProfile,
}) => {
  const [layoutMode, setLayoutMode] = useState<MindmapLayoutMode>('radial');
  const [camera, setCamera] = useState<CameraState>({
    x: 0,
    y: 0,
    zoom: isLevel2Expanded ? 0.56 : 0.68,
  });
  const [isFlying, setIsFlying] = useState(false);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<CameraState>(camera);
  cameraRef.current = camera;
  const handledFlySeqRef = useRef<number>(0);
  const flyTimerRef = useRef<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{
    x: number;
    y: number;
    camX: number;
    camY: number;
  }>({ x: 0, y: 0, camX: 0, camY: 0 });

  const layout = useMemo(() => {
    if (layoutMode === 'radial') {
      return computeRadialMindmap(units, collapsedUids, autoExpandedUids, 'n_clan_root');
    }
    return computeHorizontalMindmap(roots, collapsedUids, autoExpandedUids);
  }, [layoutMode, units, roots, collapsedUids, autoExpandedUids]);

  const layoutSizeRef = useRef<{ width: number; height: number }>({
    width: layout.width,
    height: layout.height,
  });
  layoutSizeRef.current = { width: layout.width, height: layout.height };

  const centerViewport = useCallback(
    (overrideZoom?: number) => {
      const vp = viewportRef.current;
      if (!vp) return;
      const targetZoom = overrideZoom ?? cameraRef.current.zoom;
      if (elderMode) {
        if (layoutMode === 'radial') {
          vp.scrollTo({
            left: Math.max(0, (vp.scrollWidth - vp.clientWidth) / 2),
            top: Math.max(0, (vp.scrollHeight - vp.clientHeight) / 2),
          });
        } else {
          vp.scrollTo({
            left: 0,
            top: Math.max(0, (vp.scrollHeight - vp.clientHeight) / 2),
          });
        }
        return;
      }
      const next = computeCenteredCamera(
        targetZoom,
        vp.clientWidth,
        vp.clientHeight,
        layoutSizeRef.current.width,
        layoutSizeRef.current.height,
        layoutMode === 'radial' ? 'center' : 'left-middle'
      );
      cameraRef.current = next;
      setCamera(next);
    },
    [layoutMode, elderMode]
  );

  useLayoutEffect(() => {
    if (flyToRequest && flyToRequest.seq !== handledFlySeqRef.current) {
      return;
    }
    centerViewport();
  }, [layoutMode, units.length, isLevel2Expanded, elderMode, centerViewport, flyToRequest]);

  // Smoothly fly camera to highlighted node when requested
  useLayoutEffect(() => {
    if (!flyToRequest || flyToRequest.seq === handledFlySeqRef.current) return;
    const vp = viewportRef.current;
    const targetNode = layout.nodes.find((n) => n.unit.uid === flyToRequest.uid);
    if (!vp || !targetNode) return;

    handledFlySeqRef.current = flyToRequest.seq;
    const targetCenterX = targetNode.x + targetNode.width / 2;
    const targetCenterY = targetNode.y + targetNode.height / 2;

    if (elderMode) {
      const scrollLeft = Math.max(0, targetCenterX * cameraRef.current.zoom - vp.clientWidth / 2);
      const scrollTop = Math.max(0, targetCenterY * cameraRef.current.zoom - vp.clientHeight / 2);
      vp.scrollTo({
        left: scrollLeft,
        top: scrollTop,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
      return;
    }

    const desiredZoom = clampZoom(
      Math.max(cameraRef.current.zoom, layoutMode === 'radial' ? 0.88 : 0.95),
      MIN_MINDMAP_ZOOM,
      MAX_MINDMAP_ZOOM
    );
    const nextCam = computeFocusCameraOnTarget({
      vpWidth: vp.clientWidth,
      vpHeight: vp.clientHeight,
      contentWidth: layout.width,
      contentHeight: layout.height,
      targetCenterX,
      targetCenterY,
      targetZoom: desiredZoom,
    });

    if (flyTimerRef.current) window.clearTimeout(flyTimerRef.current);
    vp.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'center',
    });
    setIsFlying(!reducedMotion);
    cameraRef.current = nextCam;
    setCamera(nextCam);
    if (!reducedMotion) {
      flyTimerRef.current = window.setTimeout(() => {
        setIsFlying(false);
      }, 560);
    }
  }, [flyToRequest, layout, elderMode, reducedMotion, layoutMode]);

  // Non-passive wheel listener for exact cursor-centered zoom (mouse wheel & trackpad pinch)
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp || elderMode) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.deltaY === 0) return;
      e.preventDefault();

      const current = cameraRef.current;
      const nextZoom = computeNextZoomFromWheel(
        current.zoom,
        e.deltaY,
        MIN_MINDMAP_ZOOM,
        MAX_MINDMAP_ZOOM,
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
        layoutSizeRef.current.width,
        layoutSizeRef.current.height
      );
      const nextCamera: CameraState = { x: clamped.x, y: clamped.y, zoom: zoomed.zoom };
      cameraRef.current = nextCamera;
      setCamera(nextCamera);
    };

    vp.addEventListener('wheel', handleWheel, { passive: false });
    return () => vp.removeEventListener('wheel', handleWheel);
  }, [elderMode]);

  const zoomAroundCenter = (delta: number) => {
    const current = cameraRef.current;
    const nextZoom = clampZoom(current.zoom + delta, MIN_MINDMAP_ZOOM, MAX_MINDMAP_ZOOM);
    if (nextZoom === current.zoom) return;

    const vp = viewportRef.current;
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
      layoutSizeRef.current.width,
      layoutSizeRef.current.height
    );
    const nextCamera: CameraState = { x: clamped.x, y: clamped.y, zoom: zoomed.zoom };
    cameraRef.current = nextCamera;
    setCamera(nextCamera);
  };

  const resetZoomAndCenter = (nextZoom: number) => {
    centerViewport(nextZoom);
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
      layoutSizeRef.current.width,
      layoutSizeRef.current.height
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

  const hasActiveLineage = lineageSets.selectedUid !== null;
  const centerHub = layout.centerHub;

  // Collect all unique stroke colors needed for SVG arrowhead markers
  const markerColors = useMemo(() => {
    const set = new Set<string>([
      ...RADIAL_BRANCH_COLORS,
      palette.ancestorStroke,
      palette.descendantStroke,
      '#57534E',
      '#A8A29E',
    ]);
    return Array.from(set);
  }, [palette.ancestorStroke, palette.descendantStroke]);

  return (
    <section
      aria-label="Sơ đồ Mindmap dòng họ"
      className="border border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-[#161412] rounded-lg overflow-hidden"
    >
      {/* Mindmap Header Bar */}
      <div className="px-4 py-3 bg-[#F3EFE6]/70 dark:bg-[#1E1B18] border-b border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Kiểu bố trí Mindmap"
            className="inline-flex p-0.5 rounded-md bg-stone-200/70 dark:bg-stone-900 border border-stone-300 dark:border-stone-700"
          >
            <button
              type="button"
              onClick={() => {
                setLayoutMode('horizontal');
                const next = { ...cameraRef.current, zoom: 0.85 };
                cameraRef.current = next;
                setCamera(next);
              }}
              aria-pressed={layoutMode === 'horizontal'}
              title="Bố trí mindmap ngang từ trái sang phải"
              className={`px-3 py-1.5 text-xs font-medium rounded-sm flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[34px] transition-colors ${
                layoutMode === 'horizontal'
                  ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              <GitFork className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mindmap ngang</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setLayoutMode('radial');
                const next = { ...cameraRef.current, zoom: isLevel2Expanded ? 0.56 : 0.68 };
                cameraRef.current = next;
                setCamera(next);
              }}
              aria-pressed={layoutMode === 'radial'}
              title="Bố trí mindmap tỏa tròn quanh gốc tổ"
              className={`px-3 py-1.5 text-xs font-medium rounded-sm flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[34px] transition-colors ${
                layoutMode === 'radial'
                  ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              <Orbit className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tỏa tròn 360°</span>
            </button>
          </div>

          {layoutMode === 'radial' && (
            <button
              type="button"
              data-testid="radial-depth-toggle"
              onClick={() => {
                if (isLevel2Expanded) {
                  onCollapseToBranches();
                  const next = { ...cameraRef.current, zoom: 0.68 };
                  cameraRef.current = next;
                  setCamera(next);
                } else {
                  onExpandToLevel2();
                  const next = { ...cameraRef.current, zoom: 0.56 };
                  cameraRef.current = next;
                  setCamera(next);
                }
              }}
              aria-pressed={isLevel2Expanded}
              title={isLevel2Expanded ? 'Thu gọn về 8 nhánh đời 1' : 'Mở sẵn tới đời 2'}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[34px] transition-colors ${
                isLevel2Expanded
                  ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 border-stone-900 dark:border-stone-100'
                  : 'bg-white dark:bg-stone-900 border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800'
              }`}
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isLevel2Expanded ? 'Thu về 8 nhánh' : 'Mở tới đời 2'}</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {/* Compact icon + tooltip expand/collapse controls (spot 2) */}
          <button
            type="button"
            data-testid="mindmap-expand-all-btn"
            onClick={onExpandAll}
            title="Mở rộng tất cả các nhánh"
            aria-label="Mở rộng tất cả"
            className="p-1.5 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[34px] min-w-[34px] flex items-center justify-center text-stone-700 dark:text-stone-200"
          >
            <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-testid="mindmap-collapse-branches-btn"
            onClick={onCollapseToBranches}
            title="Thu gọn về 8 nhánh"
            aria-label="Thu gọn về 8 nhánh"
            className="p-1.5 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[34px] min-w-[34px] flex items-center justify-center text-stone-700 dark:text-stone-200"
          >
            <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          {/* Compact 2-way lineage color palette dots with tooltips */}
          <div
            role="group"
            aria-label="Màu 2 chiều"
            data-testid="mindmap-palette-group"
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

          <button
            type="button"
            onClick={() => centerViewport()}
            title={layoutMode === 'radial' ? 'Căn tâm vòng tròn' : 'Căn gốc tổ'}
            aria-label={layoutMode === 'radial' ? 'Căn tâm vòng tròn' : 'Căn gốc tổ'}
            className="p-1.5 ml-0.5 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center justify-center min-h-[34px] min-w-[34px] text-stone-700 dark:text-stone-200"
          >
            <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <div className="inline-flex items-center border border-stone-300 dark:border-stone-700 rounded-md overflow-hidden bg-white dark:bg-stone-900">
            <button
              type="button"
              onClick={() => zoomAroundCenter(-0.12)}
              aria-label="Thu nhỏ Mindmap"
              title="Thu nhỏ"
              className="p-1.5 hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[34px] min-w-[34px] flex items-center justify-center"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span
              data-testid="mindmap-zoom-label"
              className="px-2 font-mono-tabular text-xs border-x border-stone-300 dark:border-stone-700"
            >
              {Math.round(camera.zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => zoomAroundCenter(0.12)}
              aria-label="Phóng to Mindmap"
              title="Phóng to"
              className="p-1.5 hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[34px] min-w-[34px] flex items-center justify-center"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                resetZoomAndCenter(
                  layoutMode === 'radial' ? (isLevel2Expanded ? 0.56 : 0.68) : 0.85
                )
              }
              aria-label="Đặt lại tỷ lệ Mindmap"
              title="Đặt lại tỷ lệ"
              className="p-1.5 border-l border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[34px] min-w-[34px] flex items-center justify-center"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Pan/Zoom Mindmap Viewport */}
      <div
        ref={viewportRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={stopDragging}
        onMouseLeave={stopDragging}
        data-testid={`mindmap-canvas-${layoutMode}`}
        title={elderMode ? undefined : 'Cuộn chuột để thu phóng tại con trỏ · Kéo nền để di chuyển'}
        className={`relative h-[690px] ${
          elderMode ? 'overflow-auto p-4' : 'overflow-clip select-none'
        } ${!elderMode && (isDragging ? 'cursor-grabbing' : 'cursor-grab')}`}
      >
        <div
          style={
            elderMode
              ? {
                  width: `${layout.width * camera.zoom}px`,
                  height: `${layout.height * camera.zoom}px`,
                }
              : undefined
          }
          className={elderMode ? 'relative mx-auto shrink-0 overflow-hidden' : 'contents'}
        >
          <div
            style={{
              width: `${layout.width}px`,
              height: `${layout.height}px`,
              transform: elderMode
                ? `scale(${camera.zoom})`
                : `translate3d(${camera.x}px, ${camera.y}px, 0) scale(${camera.zoom})`,
              transformOrigin: '0 0',
            }}
            className={
              elderMode
                ? 'relative'
                : `absolute top-0 left-0 will-change-transform ${
                    isFlying && !isDragging ? 'transition-transform duration-500 ease-out' : ''
                  }`
            }
          >
          {/* SVG Layer: Unified Center Circle, Numbered Anchors & Directional Arrows */}
          <svg
            width={layout.width}
            height={layout.height}
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            className="absolute inset-0 pointer-events-none text-stone-400 dark:text-stone-600"
            aria-hidden="true"
          >
            <defs>
              {markerColors.map((c) => (
                <marker
                  key={c}
                  id={sanitizeMarkerId(c)}
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6.5"
                  markerHeight="6.5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={c} />
                </marker>
              ))}
            </defs>

            {/* Unified Center Hub Circle (gom Đời -2 nối Đời -1) */}
            {layoutMode === 'radial' && centerHub && (
              <g data-testid="radial-center-hub">
                <circle
                  cx={centerHub.cx}
                  cy={centerHub.cy}
                  r={centerHub.outerRingRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  opacity="0.55"
                />
                <circle
                  cx={centerHub.cx}
                  cy={centerHub.cy}
                  r={centerHub.radius}
                  className="fill-[#F3EFE6] dark:fill-[#241F1A] stroke-stone-300 dark:stroke-stone-700"
                  strokeWidth="2"
                />
              </g>
            )}

            {/* Edges / Arrows */}
            {layout.edges.map((edge) => {
              const isAncEdge = lineageSets.ancestorEdgeKeys.has(edge.key);
              const isDescEdge = lineageSets.descendantEdgeKeys.has(edge.key);

              let stroke = edge.branchColor || '#A8A29E';
              if (edge.isInternalCenterEdge) {
                stroke = isAncEdge
                  ? palette.ancestorStroke
                  : isDescEdge
                  ? palette.descendantStroke
                  : '#78716C';
              } else if (isAncEdge) {
                stroke = palette.ancestorStroke;
              } else if (isDescEdge) {
                stroke = palette.descendantStroke;
              }

              const strokeWidth = isAncEdge || isDescEdge ? 3.2 : edge.isBranchArrow ? 2.6 : 1.75;
              const opacity =
                hasActiveLineage && !isAncEdge && !isDescEdge ? 0.25 : 0.95;

              const useArrowMarker = layoutMode === 'radial';
              const markerId = useArrowMarker ? `url(#${sanitizeMarkerId(stroke)})` : undefined;

              return (
                <g key={edge.key} opacity={opacity}>
                  <path
                    d={edge.pathD}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={strokeWidth}
                    strokeLinecap="round"
                    markerEnd={markerId}
                  />
                  {edge.isBranchArrow &&
                    edge.anchorX !== undefined &&
                    edge.anchorY !== undefined &&
                    edge.anchorNumber !== undefined && (
                      <g>
                        <circle
                          cx={edge.anchorX}
                          cy={edge.anchorY}
                          r="12"
                          fill={stroke}
                          className="stroke-[#FBF9F5] dark:stroke-[#161412]"
                          strokeWidth="2"
                        />
                        <text
                          x={edge.anchorX}
                          y={edge.anchorY + 4}
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight="700"
                          fill="#FFFFFF"
                          fontFamily="sans-serif"
                        >
                          {edge.anchorNumber}
                        </text>
                      </g>
                    )}
                </g>
              );
            })}
          </svg>

          {/* Interactive HTML Nodes */}
          {layout.nodes.map((node) => {
            const { unit } = node;
            const role = getUnitLineageRole(unit.uid, lineageSets);
            const isMatched = matchedUids.has(unit.uid);
            const isDimmed = hasActiveLineage && role === 'none' && !isMatched;

            const label = unit.isDaughterGroup
              ? `${unit.daughters.length} Con gái: ${unit.daughters.map((d) => d.name).join(', ')}`
              : formatPersonDisplayName(unit.husband.title, unit.husband.name);

            // 1) RADIAL CENTER HUB NODES (Đời -2 & Đời -1 inside unified circle)
            if (
              layoutMode === 'radial' &&
              (node.nodeKind === 'center_top' || node.nodeKind === 'center_main')
            ) {
              const isSelected = role === 'selected';
              const isAnc = role === 'ancestor';
              const isDesc = role === 'descendant';
              return (
                <div
                  key={unit.uid}
                  data-unit-uid={unit.uid}
                  data-lineage-role={role}
                  style={{
                    left: `${node.x}px`,
                    top: `${node.y}px`,
                    width: `${node.width}px`,
                    height: `${node.height}px`,
                  }}
                  className={`absolute rounded-lg px-2.5 py-1.5 flex flex-col items-center justify-center text-center transition-all ${
                    isSelected
                      ? 'ring-2 ring-stone-950 dark:ring-white bg-white/95 dark:bg-stone-900 shadow-xs'
                      : isAnc
                      ? `${palette.ancestorNodeClass}`
                      : isDesc
                      ? `${palette.descendantNodeClass}`
                      : isMatched
                      ? 'ring-2 ring-[#991B1B] bg-red-50/90 dark:bg-red-950/40'
                      : 'bg-transparent'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1.5 text-[10px] leading-none text-stone-600 dark:text-stone-400">
                    <span className="font-mono-tabular font-medium">
                      {unit.generation === -2 ? 'Đời -2 · Khởi Tổ' : 'Đời -1 · Cao Cao Tổ'}
                    </span>
                    {role === 'selected' && (
                      <span className="font-semibold text-stone-950 dark:text-stone-50">
                        · Đang chọn
                      </span>
                    )}
                    {role === 'ancestor' && (
                      <span className={`font-semibold ${palette.ancestorBadgeClass}`}>
                        · {palette.ancestorLabel}
                      </span>
                    )}
                    {role === 'descendant' && (
                      <span className={`font-semibold ${palette.descendantBadgeClass}`}>
                        · {palette.descendantLabel}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onHighlightUnit(lineageSets.selectedUid === unit.uid ? null : unit.uid)
                    }
                    title={`Tô sáng 2 chiều cho ${label}`}
                    className={`mt-1 font-serif-display font-bold text-stone-950 dark:text-stone-50 hover:text-[#991B1B] dark:hover:text-red-400 leading-tight focus-visible:outline-2 focus-visible:outline-[#991B1B] rounded-xs ${
                      node.nodeKind === 'center_top' ? 'text-xs' : 'text-[13px]'
                    }`}
                  >
                    {unit.generation === -2
                      ? 'TỰ HUY UYỂN'
                      : 'ĐỖ QUÝ CÔNG – TỰ HUY GIÁM'}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenProfile(unit.uid);
                    }}
                    aria-label={`Mở hồ sơ ${label}`}
                    className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-stone-700 dark:text-stone-300 hover:text-[#991B1B] dark:hover:text-red-400 px-1.5 py-0.5 rounded-xs hover:bg-black/5 dark:hover:bg-white/10"
                  >
                    <UserCheck className="w-2.5 h-2.5" aria-hidden="true" />
                    <span>Hồ sơ</span>
                  </button>
                </div>
              );
            }

            // 2) RADIAL ĐỜI 1 CIRCULAR BRANCH HUBS (8 distinct colors)
            if (layoutMode === 'radial' && node.nodeKind === 'branch_circle') {
              const fillColor =
                role === 'ancestor'
                  ? palette.ancestorSwatch
                  : role === 'descendant'
                  ? palette.descendantSwatch
                  : node.branchColor || '#991B1B';

              return (
                <div
                  key={unit.uid}
                  data-unit-uid={unit.uid}
                  data-lineage-role={role}
                  style={{
                    left: `${node.x}px`,
                    top: `${node.y}px`,
                    width: `${node.width}px`,
                    height: `${node.height}px`,
                    backgroundColor: fillColor,
                  }}
                  className={`absolute rounded-full p-2.5 text-white shadow-sm flex flex-col items-center justify-between text-center transition-all ${
                    role === 'selected'
                      ? 'ring-4 ring-stone-950 dark:ring-white ring-offset-2 ring-offset-[#FBF9F5] dark:ring-offset-[#161412]'
                      : isMatched
                      ? 'ring-3 ring-[#991B1B] ring-offset-2 ring-offset-[#FBF9F5]'
                      : ''
                  } ${isDimmed ? 'opacity-30 hover:opacity-95' : 'opacity-100'}`}
                >
                  <div className="text-[10px] font-medium text-white/90 leading-none pt-0.5">
                    {role === 'selected'
                      ? 'Đang chọn'
                      : role === 'ancestor'
                      ? palette.ancestorLabel
                      : role === 'descendant'
                      ? palette.descendantLabel
                      : `Nhánh ${node.branchIndex} · Đời 1`}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onHighlightUnit(lineageSets.selectedUid === unit.uid ? null : unit.uid)
                    }
                    title={`Tô sáng 2 chiều cho ${label}`}
                    className="w-full font-semibold text-xs leading-tight text-white hover:underline underline-offset-2 line-clamp-2 focus-visible:outline-2 focus-visible:outline-white rounded-xs px-1"
                  >
                    {label}
                  </button>

                  <div className="flex items-center justify-center gap-1 pb-0.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenProfile(unit.uid);
                      }}
                      aria-label={`Mở hồ sơ ${label}`}
                      className="inline-flex items-center gap-0.5 text-[10px] font-medium text-white bg-black/25 hover:bg-black/40 px-1.5 py-0.5 rounded-sm"
                    >
                      <UserCheck className="w-2.5 h-2.5" aria-hidden="true" />
                      <span>Hồ sơ</span>
                    </button>
                    {node.hasChildren && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleCollapse(unit.uid);
                        }}
                        aria-expanded={!node.isCollapsed}
                        aria-label={
                          node.isCollapsed
                            ? `Mở nhánh ${label} (${node.subtreeUnitCount - 1} cụm)`
                            : `Thu gọn nhánh ${label}`
                        }
                        className="inline-flex items-center gap-0.5 font-mono-tabular text-[10px] font-semibold text-white bg-white/20 hover:bg-white/35 px-1.5 py-0.5 rounded-sm"
                      >
                        {node.isCollapsed ? (
                          <span>+{node.subtreeUnitCount - 1}</span>
                        ) : (
                          <span>−</span>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            }

            // 3) RADIAL ĐỜI 2+ AIRY OUTER LABELS WITH ARROWS
            if (layoutMode === 'radial' && node.nodeKind === 'outer_label') {
              const accentColor =
                role === 'ancestor'
                  ? palette.ancestorSwatch
                  : role === 'descendant'
                  ? palette.descendantSwatch
                  : node.branchColor || '#57534E';

              return (
                <div
                  key={unit.uid}
                  data-unit-uid={unit.uid}
                  data-lineage-role={role}
                  style={{
                    left: `${node.x}px`,
                    top: `${node.y}px`,
                    width: `${node.width}px`,
                    height: `${node.height}px`,
                  }}
                  className={`absolute rounded-md px-2 py-1 flex flex-col justify-center bg-[#FBF9F5]/92 dark:bg-[#161412]/92 transition-all ${
                    role === 'selected'
                      ? 'ring-2 ring-stone-950 dark:ring-white bg-white dark:bg-stone-900 shadow-xs'
                      : role === 'ancestor'
                      ? `${palette.ancestorNodeClass}`
                      : role === 'descendant'
                      ? `${palette.descendantNodeClass}`
                      : isMatched
                      ? 'ring-2 ring-[#991B1B] bg-red-50/90 dark:bg-red-950/40'
                      : ''
                  } ${isDimmed ? 'opacity-30 hover:opacity-95' : 'opacity-100'}`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      onHighlightUnit(lineageSets.selectedUid === unit.uid ? null : unit.uid)
                    }
                    title={`Tô sáng 2 chiều cho ${label}`}
                    className="text-left font-semibold text-[11px] leading-tight truncate text-stone-900 dark:text-stone-100 hover:underline focus-visible:outline-2 focus-visible:outline-[#991B1B]"
                    style={
                      role === 'ancestor' || role === 'descendant'
                        ? { color: accentColor }
                        : undefined
                    }
                  >
                    {label}
                  </button>

                  <div className="mt-0.5 flex items-center justify-between gap-1 text-[10px] leading-none text-stone-500 dark:text-stone-400">
                    <span className="truncate font-mono-tabular">
                      Đời {unit.generation}
                      {role === 'selected'
                        ? ' · Chọn'
                        : role === 'ancestor'
                        ? ` · ${palette.ancestorLabel}`
                        : role === 'descendant'
                        ? ` · ${palette.descendantLabel}`
                        : ''}
                    </span>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenProfile(unit.uid);
                        }}
                        aria-label={`Mở hồ sơ ${label}`}
                        className="text-stone-700 dark:text-stone-300 hover:text-[#991B1B] dark:hover:text-red-400 font-medium underline-offset-2 hover:underline"
                      >
                        Hồ sơ
                      </button>
                      {node.hasChildren && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleCollapse(unit.uid);
                          }}
                          aria-expanded={!node.isCollapsed}
                          aria-label={
                            node.isCollapsed
                              ? `Mở nhánh ${label} (${node.subtreeUnitCount - 1} cụm)`
                              : `Thu gọn nhánh ${label}`
                          }
                          className="font-mono-tabular font-semibold px-1 py-0.5 rounded-xs bg-stone-200/80 dark:bg-stone-800 text-stone-800 dark:text-stone-200"
                        >
                          {node.isCollapsed ? `+${node.subtreeUnitCount - 1}` : '−'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            }

            // 4) HORIZONTAL MINDMAP CARDS (Trái → Phải)
            let cardStyleClass =
              'border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1E1B18]';
            if (role === 'selected') {
              cardStyleClass = palette.selectedNodeClass;
            } else if (role === 'ancestor') {
              cardStyleClass = palette.ancestorNodeClass;
            } else if (role === 'descendant') {
              cardStyleClass = palette.descendantNodeClass;
            } else if (isMatched) {
              cardStyleClass =
                'border-2 border-[#991B1B] bg-red-50/90 dark:bg-red-950/40';
            } else if (unit.generation <= -1) {
              cardStyleClass =
                'border border-amber-800/60 dark:border-amber-700 bg-[#F3EFE6] dark:bg-[#241F1A]';
            } else if (unit.isMartyr) {
              cardStyleClass =
                'border border-[#991B1B]/70 dark:border-red-700 bg-white dark:bg-[#1E1B18]';
            }

            return (
              <div
                key={unit.uid}
                data-unit-uid={unit.uid}
                data-lineage-role={role}
                style={{
                  left: `${node.x}px`,
                  top: `${node.y}px`,
                  width: `${node.width}px`,
                  height: `${node.height}px`,
                }}
                className={`absolute rounded-md px-2.5 py-1.5 shadow-xs transition-all flex flex-col justify-between overflow-hidden ${cardStyleClass} ${
                  isDimmed ? 'opacity-45 hover:opacity-100' : 'opacity-100'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[10px] leading-none text-stone-500 dark:text-stone-400">
                  <span className="truncate font-mono-tabular">
                    Đời {unit.generation}
                    {unit.paperId ? ` · ${unit.paperId}` : ''}
                  </span>
                  {role === 'selected' && (
                    <span className="font-semibold text-stone-950 dark:text-stone-50 shrink-0">
                      Đang chọn
                    </span>
                  )}
                  {role === 'ancestor' && (
                    <span className={`font-semibold shrink-0 ${palette.ancestorBadgeClass}`}>
                      {palette.ancestorLabel}
                    </span>
                  )}
                  {role === 'descendant' && (
                    <span className={`font-semibold shrink-0 ${palette.descendantBadgeClass}`}>
                      {palette.descendantLabel}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onHighlightUnit(
                      lineageSets.selectedUid === unit.uid ? null : unit.uid
                    )
                  }
                  title={`Tô sáng 2 chiều cho ${label}`}
                  className="text-left font-semibold text-stone-950 dark:text-stone-50 hover:text-[#991B1B] dark:hover:text-red-400 truncate focus-visible:outline-2 focus-visible:outline-[#991B1B] rounded-xs text-xs leading-snug"
                >
                  {label}
                </button>

                <div className="flex items-center justify-between gap-1 text-[10px] leading-none">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenProfile(unit.uid);
                    }}
                    aria-label={`Mở hồ sơ ${label}`}
                    className="inline-flex items-center gap-1 text-stone-700 dark:text-stone-300 hover:text-[#991B1B] dark:hover:text-red-400 font-medium py-0.5 px-1 rounded-xs hover:bg-stone-100 dark:hover:bg-stone-800 shrink-0"
                  >
                    <UserCheck className="w-2.5 h-2.5" aria-hidden="true" />
                    <span>Hồ sơ</span>
                  </button>

                  {node.hasChildren ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleCollapse(unit.uid);
                      }}
                      aria-expanded={!node.isCollapsed}
                      aria-label={
                        node.isCollapsed
                          ? `Mở nhánh ${label} (${node.subtreeUnitCount - 1} cụm)`
                          : `Thu gọn nhánh ${label}`
                      }
                      className="inline-flex items-center gap-0.5 font-mono-tabular font-medium text-stone-800 dark:text-stone-200 hover:text-[#991B1B] dark:hover:text-red-400 px-1.5 py-0.5 rounded-xs bg-stone-100 dark:bg-stone-800 shrink-0"
                    >
                      {node.isCollapsed ? (
                        <>
                          <ChevronRight className="w-2.5 h-2.5" aria-hidden="true" />
                          <span>+{node.subtreeUnitCount - 1}</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-2.5 h-2.5" aria-hidden="true" />
                          <span>Thu gọn</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <span className="text-stone-400 truncate">
                      {unit.isDaughterGroup
                        ? 'Con gái'
                        : unit.husband.deceased
                        ? 'Đã khuất'
                        : 'Còn sống'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
          </div>
        </div>
      </div>
    </section>
  );
};
