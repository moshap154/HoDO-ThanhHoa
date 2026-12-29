import React, { useMemo, useRef, useState, useCallback } from 'react';
import {
  BarChart3,
  Check,
  Compass,
  Copy,
  Crosshair,
  ExternalLink,
  Flame,
  Globe,
  Landmark,
  MapPin,
  Minus,
  Navigation,
  Plus,
  RotateCcw,
  Search,
  Share2,
  Shield,
  Users,
  ArrowLeft,
  Grid,
  Layers,
} from 'lucide-react';
import type {
  ClanMyMapConfig,
  ClanUnit,
  GeoLayerKey,
  GeoPointInfo,
  MapLocationItem,
  PrivacyLevel,
  RoleId,
} from '../types/genealogy';
import type {
  UnifiedLocation,
  MemberLocationDetail,
  UnifiedAccessControlMatrix,
  UnifiedSearchFilters,
  MapNavigationEvent,
  MapNavigationState
} from '../types/unifiedMap';
import {
  clanUnitToMemberLocation,
  createUnifiedAccessMatrix
} from '../utils/unifiedMapUtils';
import {
  buildClanMapDataset,
  CENTRAL_HIGHLANDS_GUIDE_PATH,
  type ClanMapPin,
  computeBirthplaceStats,
  computeMigrationStats,
  findNearestProvince,
  GEO_LAYER_META,
  GEO_LAYER_ORDER,
  HOANG_SA_ARCHIPELAGO,
  MAP_SVG_HEIGHT,
  MAP_SVG_WIDTH,
  MEKONG_DELTA_GUIDE_PATH,
  MEKONG_HAU_GUIDE_PATH,
  type MigrationRouteSegment,
  PRECISION_LABELS,
  projectVietnamLatLngToSvg,
  RED_RIVER_DELTA_GUIDE_PATH,
  TRUONG_SA_ARCHIPELAGO,
  unprojectSvgPointToLatLng,
  VIETNAM_COASTAL_ISLANDS,
  VIETNAM_MAINLAND_SVG_PATH,
  VIETNAM_PROVINCE_COORDS,
} from '../utils/clanMapUtils';
import { removeVietnameseTones } from '../utils/genealogyParser';
import type { KmlStagingCandidate } from '../utils/googleMyMapsKml';
import { getPrivacyLabelVi, sanitizeSafeMediaUrl } from '../utils/profileDossier';
import { ROLE_PERMISSIONS } from '../utils/rbacAndState';
import { GoogleMapsInteractiveCanvas } from './GoogleMapsInteractiveCanvas';
import { GoogleMyMapsPanel } from './GoogleMyMapsPanel';
import { SmartLocationWizard } from './SmartLocationWizard';

const LazyGoGoDukMapCanvas = React.lazy(() =>
  import('./GoGoDukMapCanvas').then((mod) => ({ default: mod.GoGoDukMapCanvas }))
);

export interface ClanCustomMapProps {
  // Original props (backward compatibility)
  units: ClanUnit[];
  mapLocations: MapLocationItem[];
  locationDrafts?: MapLocationItem[];
  myMapConfigs?: ClanMyMapConfig[];
  activeRole: RoleId;
  activeUserName: string;
  activeBranchScope?: string;
  activeUnitUid?: string;
  elderMode: boolean;
  reducedMotion: boolean;
  isOffline?: boolean;
  focusedUnitUid?: string | null;
  pendingLocationsCount?: number;
  clanFamilyName?: string;
  onSelectUnit: (uid: string) => void;
  onSaveMapLocation: (params: {
    locationItem: MapLocationItem;
    updateUnitPatch?: {
      unitUid: string;
      mode: 'residence' | 'gravesite';
      areaText: string;
      coords?: GeoPointInfo;
      lastMileDirection: string;
      privacy: PrivacyLevel;
    };
  }) => void;
  onSubmitLocationProposal: (params: {
    targetUnitUid: string;
    mode: 'residence' | 'gravesite';
    layer?: GeoLayerKey;
    areaText: string;
    coords?: GeoPointInfo;
    lastMileDirection: string;
    reason: string;
    mapLocationDraft?: MapLocationItem;
  }) => void;
  onSaveLocationDraft?: (draft: MapLocationItem) => void;
  onDeleteLocationDraft?: (draftId: string) => void;
  onSaveMyMapConfig?: (cfg: ClanMyMapConfig) => Promise<void> | void;
  onStageKmlProposals?: (candidates: KmlStagingCandidate[]) => void;
  onAuditKmlExport?: (info: {
    scope: 'public' | 'member' | 'admin';
    format: 'kml' | 'csv';
    count: number;
  }) => void;
  onQuickIncense?: (uid: string) => void;

  // New unified props
  currentView?: string;
  selectedLocation?: string | null;
  selectedMember?: string | null;
  onLocationSelect?: (locationId: string, memberId?: string) => void;
  onMapInteraction?: (event: MapNavigationEvent) => void;
  mapZoom?: number;
  mapPan?: { x: number; y: number };
  setMapZoom?: (zoom: number) => void;
  setMapPan?: (pan: { x: number; y: number }) => void;
}

const ERA_OPTIONS = [
  { id: 'all', label: 'Mọi thời kỳ' },
  { id: 'pre_1945', label: 'Trước 1945' },
  { id: '1945_1975', label: '1945 – 1975' },
  { id: 'post_1975', label: 'Sau 1975 – nay' },
] as const;

function matchesEraFilter(
  eraFilter: string,
  validFrom?: string,
  migrationPeriod?: string
): boolean {
  if (eraFilter === 'all') return true;
  const text = `${validFrom || ''} ${migrationPeriod || ''}`;
  const yearMatch = text.match(/(1[7-9]\d{2}|20\d{2})/);
  if (!yearMatch) return false;
  const yr = Number(yearMatch[1]);
  if (eraFilter === 'pre_1945') return yr < 1945;
  if (eraFilter === '1945_1975') return yr >= 1945 && yr <= 1975;
  return yr > 1975;
}

export const ClanCustomMap: React.FC<ClanCustomMapProps> = ({
  // Original props
  units,
  mapLocations,
  locationDrafts = [],
  myMapConfigs = [],
  activeRole,
  activeUserName,
  activeBranchScope = 'all',
  activeUnitUid,
  elderMode,
  reducedMotion,
  isOffline = false,
  focusedUnitUid,
  pendingLocationsCount = 0,
  clanFamilyName = 'Đỗ Tự Huy',
  onSelectUnit,
  onSaveMapLocation,
  onSubmitLocationProposal,
  onSaveLocationDraft,
  onDeleteLocationDraft,
  onSaveMyMapConfig,
  onStageKmlProposals,
  onAuditKmlExport,
  onQuickIncense,

  // New unified props
  currentView = 'geographic_map',
  selectedLocation,
  selectedMember,
  onLocationSelect,
  onMapInteraction,
  mapZoom = 1,
  mapPan = { x: 0, y: 0 },
  setMapZoom,
  setMapPan,
}) => {
  // Create unified access matrix
  const unifiedMatrix = useMemo(() =>
    createUnifiedAccessMatrix(activeRole, activeUnitUid || '', [], activeBranchScope),
    [activeRole, activeUnitUid, activeBranchScope]
  );

  // Convert units to unified locations
  const unifiedLocations = useMemo(() =>
    units.map(unit => clanUnitToMemberLocation(unit, units)),
    [units]
  );

  const perms = ROLE_PERMISSIONS[activeRole];
  const isGuest = activeRole === 'guest';

  const [mapScale, setMapScale] = useState<'geo_vietnam' | 'local_cemetery'>('geo_vietnam');
  const [mapEngine, setMapEngine] = useState<'gogoduk' | 'svg_vietnam' | 'google_maps'>('gogoduk');
  const [workspaceTab, setWorkspaceTab] = useState<'internal_map' | 'mymaps_kml'>('internal_map');
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardPreselectUnitUid, setWizardPreselectUnitUid] = useState<string | null>(null);
  const [wizardPreselectMode, setWizardPreselectMode] = useState<'residence' | 'gravesite' | null>(null);
  const [pickOnMapMode, setPickOnMapMode] = useState(false);
  const [pickedCoords, setPickedCoords] = useState<{
    lat: number;
    lng: number;
    provinceName: string;
  } | null>(null);

  // Unified interaction handlers
  const handleLocationSelect = useCallback((locationId: string, memberId?: string) => {
    if (onLocationSelect) {
      onLocationSelect(locationId, memberId);
    }

    // Update selected state
    setSelectedPinId(locationId);
    if (memberId) {
      setSelectedRouteId(null); // Clear route selection when selecting a location
    }
  }, [onLocationSelect]);

  const handleMapInteraction = useCallback((event: MapNavigationEvent) => {
    if (onMapInteraction) {
      onMapInteraction(event);
    }

    // Handle specific interaction types
    switch (event.type) {
      case 'zoom':
        if (event.zoomLevel !== undefined && setMapZoom) {
          setMapZoom(event.zoomLevel);
        }
        break;
      case 'pan':
        if (event.panOffset !== undefined && setMapPan) {
          setMapPan(event.panOffset);
        }
        break;
    }
  }, [onMapInteraction, setMapZoom, setMapPan]);

  const handleNavigateBack = useCallback(() => {
    // Navigate back to unified map
    if (onLocationSelect) {
      onLocationSelect('', undefined);
    }
  }, [onLocationSelect]);

  const [visibleLayers, setVisibleLayers] = useState<Record<GeoLayerKey, boolean>>({
    que_quan: true,
    noi_sinh: true,
    thanh_vien: true,
    di_cu: true,
    mo_phan: true,
    tu_duong: true,
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [provinceFilter, setProvinceFilter] = useState<string>('all');
  const [generationFilter, setGenerationFilter] = useState<string>('all');
  const [eraFilter, setEraFilter] = useState<string>('all');
  const [showUnverified, setShowUnverified] = useState<boolean>(!isGuest);

  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [copiedCoords, setCopiedCoords] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [rightPanelTab, setRightPanelTab] = useState<
    'distribution' | 'birthplace_stats' | 'migration_stats' | 'missing_living' | 'missing_graves'
  >('distribution');

  // Zoom & Pan for Vietnam SVG map
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const mapDataset = useMemo(
    () =>
      buildClanMapDataset({
        units,
        mapLocations,
        activeRole,
        canViewPrivateFields: perms.canViewPrivateFields,
        activeBranchScope,
        activeUnitUid,
      }),
    [units, mapLocations, activeRole, perms.canViewPrivateFields, activeBranchScope, activeUnitUid]
  );

  // Branch & Generation options
  const branchOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const u of units) {
      if (u.branchId.startsWith('branch_')) {
        map.set(u.branchId, u.branchName);
      }
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [units]);

  const generationOptions = useMemo(() => {
    const set = new Set<number>();
    for (const p of mapDataset.pins) {
      if (typeof p.generation === 'number') set.add(p.generation);
    }
    return Array.from(set).sort((a, b) => a - b);
  }, [mapDataset.pins]);

  // Filtered pins across all 6 layers
  const filteredPins = useMemo(() => {
    const q = removeVietnameseTones(searchQuery);
    return mapDataset.pins.filter((pin) => {
      if (!visibleLayers[pin.layer]) return false;
      const isPublicSample = Boolean(pin.isSamplePlaceholder && pin.privacy === 'public');
      if (isGuest && pin.verificationStatus !== 'verified' && !isPublicSample) return false;
      if (!showUnverified && pin.verificationStatus !== 'verified' && !isPublicSample) return false;
      if (branchFilter !== 'all' && pin.branchId && pin.branchId !== branchFilter) {
        return false;
      }
      if (provinceFilter !== 'all' && pin.provinceName !== provinceFilter) {
        return false;
      }
      if (generationFilter !== 'all' && String(pin.generation ?? '') !== generationFilter) {
        return false;
      }
      if (!matchesEraFilter(eraFilter, pin.validFrom, pin.migrationPeriod)) {
        return false;
      }
      if (q) {
        const hay = removeVietnameseTones(
          `${pin.title} ${pin.subtitle} ${pin.areaLabel} ${pin.provinceName} ${pin.districtName || ''} ${pin.wardName || ''} ${pin.historicalPlaceName || ''} ${pin.currentPlaceName || ''} ${pin.cemeteryName || ''} ${pin.lastMileDirection}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    mapDataset.pins,
    visibleLayers,
    isGuest,
    showUnverified,
    branchFilter,
    provinceFilter,
    generationFilter,
    eraFilter,
    searchQuery,
  ]);

  // Filtered migration routes (Layer 4)
  const filteredRoutes = useMemo(() => {
    if (!visibleLayers.di_cu) return [];
    const q = removeVietnameseTones(searchQuery);
    return mapDataset.migrationRoutes.filter((r) => {
      const isPublicSample = Boolean(r.isSamplePlaceholder && r.privacy === 'public');
      if (isGuest && r.verificationStatus !== 'verified' && !isPublicSample) return false;
      if (!showUnverified && r.verificationStatus !== 'verified' && !isPublicSample) return false;
      if (branchFilter !== 'all' && r.branchId && r.branchId !== branchFilter) {
        return false;
      }
      if (generationFilter !== 'all' && String(r.generation ?? '') !== generationFilter) {
        return false;
      }
      if (!matchesEraFilter(eraFilter, r.validFrom, r.periodLabel)) {
        return false;
      }
      if (q) {
        const hay = removeVietnameseTones(
          `${r.title} ${r.fromArea} ${r.toArea} ${r.periodLabel} ${r.reason || ''}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    mapDataset.migrationRoutes,
    visibleLayers.di_cu,
    isGuest,
    showUnverified,
    branchFilter,
    generationFilter,
    eraFilter,
    searchQuery,
  ]);

  const birthplaceStats = useMemo(
    () => computeBirthplaceStats(filteredPins),
    [filteredPins]
  );

  const migrationStats = useMemo(
    () => computeMigrationStats(filteredRoutes),
    [filteredRoutes]
  );

  const selectedPin: ClanMapPin | undefined = useMemo(() => {
    if (selectedPinId) {
      const found =
        filteredPins.find((p) => p.id === selectedPinId) ||
        mapDataset.pins.find((p) => p.id === selectedPinId);
      if (found) return found;
    }
    if (focusedUnitUid) {
      const match = mapDataset.pins.find((p) => p.linkedUnitUid === focusedUnitUid);
      if (match) return match;
    }
    return filteredPins[0] || mapDataset.pins[0];
  }, [selectedPinId, focusedUnitUid, filteredPins, mapDataset.pins]);

  const selectedRoute: MigrationRouteSegment | undefined = useMemo(() => {
    if (!selectedRouteId) return undefined;
    return filteredRoutes.find((r) => r.id === selectedRouteId);
  }, [selectedRouteId, filteredRoutes]);

  const openWizardForUnit = (unit: ClanUnit, mode: 'residence' | 'gravesite') => {
    setWizardPreselectUnitUid(unit.uid);
    setWizardPreselectMode(mode);
    setWorkspaceTab('internal_map');
    setWizardOpen(true);
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!pickOnMapMode) return;
    const svgEl = e.currentTarget;
    const rect = svgEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const rawX = ((e.clientX - rect.left) / rect.width) * MAP_SVG_WIDTH;
    const rawY = ((e.clientY - rect.top) / rect.height) * MAP_SVG_HEIGHT;
    const worldX = (rawX - MAP_SVG_WIDTH / 2 - pan.x) / zoom + MAP_SVG_WIDTH / 2;
    const worldY = (rawY - MAP_SVG_HEIGHT / 2 - pan.y) / zoom + MAP_SVG_HEIGHT / 2;

    const { lat, lng } = unprojectSvgPointToLatLng(worldX, worldY);
    const nearest = findNearestProvince(lat, lng);
    setPickedCoords({ lat, lng, provinceName: nearest.name });
    setPickOnMapMode(false);
    setWizardOpen(true);

    // Emit interaction event
    if (onMapInteraction) {
      handleMapInteraction({
        type: 'click',
        coordinates: { lat, lng },
        timestamp: new Date().toISOString()
      });
    }
  };

  const localCemeteryPins = useMemo(() => {
    return filteredPins.filter(
      (p) => p.layer === 'mo_phan' || p.layer === 'tu_duong' || p.layer === 'que_quan'
    );
  }, [filteredPins]);

  const toggleLayer = (layer: GeoLayerKey) => {
    setVisibleLayers((prev) => ({ ...prev, [layer]: !prev[layer] }));
  };

  const handleCopyCoords = async (pin: ClanMapPin) => {
    try {
      await navigator.clipboard.writeText(`${pin.lat.toFixed(5)}, ${pin.lng.toFixed(5)}`);
      setCopiedCoords(true);
      setTimeout(() => setCopiedCoords(false), 2000);
    } catch {
      setCopiedCoords(false);
    }
  };

  const handleSharePin = async (pin: ClanMapPin) => {
    const link = pin.linkedUnitUid
      ? `${window.location.origin}/?uid=${encodeURIComponent(pin.linkedUnitUid)}`
      : `${window.location.origin}/?pin=${encodeURIComponent(pin.id)}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  const touchBtnHeight = elderMode ? 'min-h-[44px] text-sm' : 'min-h-[38px] text-xs';
  const layerCounts = useMemo(() => {
    const counts: Record<GeoLayerKey, number> = {
      que_quan: 0,
      noi_sinh: 0,
      thanh_vien: 0,
      di_cu: 0,
      mo_phan: 0,
      tu_duong: 0,
    };
    for (const p of mapDataset.pins) {
      const isPublicSample = Boolean(p.isSamplePlaceholder && p.privacy === 'public');
      if (isGuest && p.verificationStatus !== 'verified' && !isPublicSample) continue;
      if (!showUnverified && p.verificationStatus !== 'verified' && !isPublicSample) continue;
      counts[p.layer] += 1;
    }
    return counts;
  }, [mapDataset.pins, isGuest, showUnverified]);

  return (
    <section
      id="clan-custom-map"
      data-testid="clan-custom-map"
      className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg overflow-hidden"
    >
      {/* Header Strip */}
      <div className="px-5 py-4 border-b border-stone-200 dark:border-stone-800 bg-[#F3EFE6]/55 dark:bg-[#221E1A] flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div>
          <div className="text-xs font-medium text-[#991B1B] dark:text-red-400">
            Bản đồ Gia phả Địa lý 5 Lớp (GoGoDuk mặc định · SVG nội bộ &amp; Google Maps tùy chọn)
          </div>
          <h2 className="font-serif-display text-xl sm:text-2xl font-semibold text-stone-950 dark:text-stone-50 mt-0.5">
            Quê Quán · Nơi Sinh · Cư Trú · Di Cư · Mộ Phần &amp; Từ Đường
          </h2>
          <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
            Mặc định hiển thị bản đồ vector GoGoDuk tối ưu cho Việt Nam (kèm Hoàng Sa &amp; Trường Sa), tự động dự phòng sang SVG nội bộ khi ngoại tuyến; Google Maps &amp; My Maps là tùy chọn bổ trợ.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Primary Workspace Switcher */}
          <div
            role="group"
            aria-label="Không gian Bản đồ"
            className="inline-flex p-1 rounded-md bg-stone-200/80 dark:bg-stone-900 border border-stone-300/80 dark:border-stone-700"
          >
            <button
              type="button"
              data-testid="map-workspace-internal"
              onClick={() => setWorkspaceTab('internal_map')}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                workspaceTab === 'internal_map'
                  ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-950 dark:hover:text-stone-100'
              }`}
            >
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Bản đồ 5 lớp</span>
            </button>
            <button
              type="button"
              data-testid="map-workspace-mymaps"
              onClick={() => setWorkspaceTab('mymaps_kml')}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                workspaceTab === 'mymaps_kml'
                  ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-950 dark:hover:text-stone-100'
              }`}
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Google My Maps &amp; KML</span>
            </button>
          </div>

          {workspaceTab === 'internal_map' && (
            <div
              role="group"
              aria-label="Chế độ tỷ lệ bản đồ"
              className="inline-flex p-1 rounded-md bg-stone-200/80 dark:bg-stone-900 border border-stone-300/80 dark:border-stone-700"
            >
              <button
                type="button"
                data-testid="map-scale-vietnam"
                onClick={() => setMapScale('geo_vietnam')}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                  mapScale === 'geo_vietnam'
                    ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-950 dark:hover:text-stone-100'
                }`}
              >
                Việt Nam &amp; Hải ngoại
              </button>
              <button
                type="button"
                data-testid="map-scale-local"
                onClick={() => setMapScale('local_cemetery')}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                  mapScale === 'local_cemetery'
                    ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-950 dark:hover:text-stone-100'
                }`}
              >
                Sơ đồ Nghĩa trang &amp; Quê nhà
              </button>
            </div>
          )}

          {perms.canSubmitProposal && (
            <button
              type="button"
              data-testid="open-add-map-pin-btn"
              onClick={() => {
                setWorkspaceTab('internal_map');
                setWizardPreselectUnitUid(null);
                setWizardPreselectMode(null);
                setWizardOpen((v) => !v);
              }}
              className={`px-3.5 py-2 rounded-md bg-[#991B1B] hover:bg-[#7F1D1D] text-white font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${touchBtnHeight}`}
            >
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {wizardOpen
                  ? 'Đóng khung đóng góp'
                  : `+ Đóng góp vị trí${locationDrafts.length > 0 ? ` (${locationDrafts.length} nháp)` : ''}`}
              </span>
            </button>
          )}
        </div>
      </div>

      {workspaceTab === 'mymaps_kml' ? (
        <div className="p-4 sm:p-5">
          <GoogleMyMapsPanel
            familyName={clanFamilyName}
            pins={mapDataset.pins}
            routes={mapDataset.migrationRoutes}
            myMapConfigs={myMapConfigs}
            units={units}
            activeRole={activeRole}
            activeUserName={activeUserName}
            activeBranchScope={activeBranchScope}
            isOffline={isOffline}
            elderMode={elderMode}
            onSaveMyMapConfig={onSaveMyMapConfig || (() => {})}
            onStageKmlProposals={onStageKmlProposals || (() => {})}
            onAuditKmlExport={onAuditKmlExport || (() => {})}
          />
        </div>
      ) : (
        <>
          {/* 5-Layer + Heritage Toggles & Advanced Filters */}
          <div className="px-5 py-3 border-b border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-[#181614] space-y-3">
            <div
              className="flex flex-wrap items-center gap-2"
              role="group"
              aria-label="Bật tắt 5 lớp địa lý và Từ đường"
            >
              {GEO_LAYER_ORDER.map((layerKey) => {
                const meta = GEO_LAYER_META[layerKey];
                const active = visibleLayers[layerKey];
                const count = layerCounts[layerKey];
                return (
                  <button
                    key={layerKey}
                    type="button"
                    data-testid={`map-layer-toggle-${layerKey}`}
                    aria-pressed={active}
                    onClick={() => toggleLayer(layerKey)}
                    className={`px-2.5 py-1.5 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                      elderMode ? 'min-h-[40px]' : 'min-h-[34px]'
                    } ${
                      active
                        ? 'border-stone-400 dark:border-stone-500 bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50'
                        : 'border-stone-200 dark:border-stone-800 bg-transparent text-stone-500 dark:text-stone-400 opacity-65'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="w-3 h-3 rounded-xs shrink-0"
                      style={{ backgroundColor: meta.colorHex }}
                    />
                    <span>{meta.labelVi}</span>
                    <span className="font-mono-tabular text-[11px] text-stone-500 dark:text-stone-400">
                      ({count})
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search
                  className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  data-testid="map-search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm tên, địa danh cổ/mới, tỉnh, nghĩa trang..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[36px]"
                />
              </div>

              <select
                data-testid="map-branch-filter"
                aria-label="Lọc theo chi/nhánh"
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[36px]"
              >
                <option value="all">Tất cả nhánh</option>
                {branchOptions.map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>

              <select
                data-testid="map-generation-filter"
                aria-label="Lọc theo đời"
                value={generationFilter}
                onChange={(e) => setGenerationFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[36px]"
              >
                <option value="all">Tất cả đời</option>
                {generationOptions.map((g) => (
                  <option key={g} value={String(g)}>
                    Đời {g}
                  </option>
                ))}
              </select>

              <select
                data-testid="map-era-filter"
                aria-label="Lọc theo giai đoạn"
                value={eraFilter}
                onChange={(e) => setEraFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[36px]"
              >
                {ERA_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>

              {!isGuest && (
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showUnverified}
                    onChange={(e) => setShowUnverified(e.target.checked)}
                    className="w-3.5 h-3.5 accent-[#991B1B]"
                  />
                  <span>Hiện điểm ước lượng / mẫu</span>
                </label>
              )}

              {provinceFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setProvinceFilter('all')}
                  className="px-2.5 py-1.5 text-xs rounded-md border border-amber-400 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 whitespace-nowrap"
                >
                  Đang lọc: {provinceFilter} ×
                </button>
              )}
            </div>
          </div>

          {/* Inline Smart Location Wizard */}
          {wizardOpen && (
            <div className="p-4 sm:p-5 border-b border-stone-200 dark:border-stone-800 bg-stone-50/60 dark:bg-[#171412]">
              <SmartLocationWizard
                units={units}
                existingPins={mapDataset.pins}
                mapLocations={mapLocations}
                drafts={locationDrafts}
                activeRole={activeRole}
                activeUserName={activeUserName}
                activeBranchScope={activeBranchScope}
                elderMode={elderMode}
                isOffline={isOffline}
                pickedCoords={pickedCoords}
                pickOnMapMode={pickOnMapMode}
                preselectedUnitUid={wizardPreselectUnitUid}
                preselectedMode={wizardPreselectMode}
                onRequestPickOnMap={() => {
                  setMapScale('geo_vietnam');
                  setPickOnMapMode((v) => !v);
                }}
                onSaveDraft={(draft) => {
                  onSaveLocationDraft?.(draft);
                }}
                onDeleteDraft={onDeleteLocationDraft}
                onSubmitLocationProposal={(payload) => {
                  onSubmitLocationProposal(payload);
                }}
                onDirectVerifyLocation={(params) => {
                  onSaveMapLocation(params);
                  setSelectedPinId(params.locationItem.id);
                }}
                onClose={() => {
                  setWizardOpen(false);
                  setPickOnMapMode(false);
                }}
              />
            </div>
          )}

          {/* Main 2-Column Interactive Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-stone-200 dark:divide-stone-800">
            {/* LEFT COLUMN (7/12): Interactive Custom Map */}
            <div className="lg:col-span-7 p-4 sm:p-5 space-y-3 bg-[#FBF9F5] dark:bg-[#161412]">
              {mapScale === 'geo_vietnam' ? (
                <div className="space-y-3">
                  {/* Map Toolbar (Zoom + Pan Reset) */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="text-stone-600 dark:text-stone-400">
                      {pickOnMapMode ? (
                        <strong className="text-[#991B1B] dark:text-red-400">
                          Chế độ chấm tọa độ đang bật — Hãy bấm vào 1 điểm trên bản đồ bên dưới
                        </strong>
                      ) : (
                        <>
                          Hiển thị{' '}
                          <strong className="font-mono-tabular text-stone-950 dark:text-stone-50">
                            {filteredPins.length}
                          </strong>{' '}
                          điểm &amp;{' '}
                          <strong className="font-mono-tabular text-violet-700 dark:text-violet-300">
                            {filteredRoutes.length}
                          </strong>{' '}
                          tuyến di cư
                        </>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <div
                        role="group"
                        aria-label="Nền bản đồ"
                        className="inline-flex flex-wrap p-0.5 rounded border border-stone-300 dark:border-stone-700 bg-stone-100 dark:bg-stone-900"
                      >
                        <button
                          type="button"
                          data-testid="map-engine-gogoduk"
                          aria-pressed={mapEngine === 'gogoduk'}
                          onClick={() => setMapEngine('gogoduk')}
                          title="Bản đồ vector GoGoDuk mặc định"
                          className={`px-2 py-1 text-[11px] font-medium rounded-xs transition-colors whitespace-nowrap ${
                            mapEngine === 'gogoduk'
                              ? 'bg-white dark:bg-stone-800 text-[#991B1B] dark:text-red-300 shadow-xs'
                              : 'text-stone-600 dark:text-stone-400 hover:text-stone-950 dark:hover:text-stone-100'
                          }`}
                        >
                          GoGoDuk
                        </button>
                        <button
                          type="button"
                          data-testid="map-engine-svg"
                          aria-pressed={mapEngine === 'svg_vietnam'}
                          onClick={() => setMapEngine('svg_vietnam')}
                          title="Bản đồ SVG nội bộ"
                          className={`px-2 py-1 text-[11px] font-medium rounded-xs transition-colors whitespace-nowrap ${
                            mapEngine === 'svg_vietnam'
                              ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                              : 'text-stone-600 dark:text-stone-400 hover:text-stone-950 dark:hover:text-stone-100'
                          }`}
                        >
                          SVG nội bộ
                        </button>
                        <button
                          type="button"
                          data-testid="map-engine-google"
                          aria-pressed={mapEngine === 'google_maps'}
                          onClick={() => setMapEngine('google_maps')}
                          title="Tùy chọn nhúng Google Maps"
                          className={`px-2 py-1 text-[11px] font-medium rounded-xs transition-colors whitespace-nowrap ${
                            mapEngine === 'google_maps'
                              ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                              : 'text-stone-600 dark:text-stone-400 hover:text-stone-950 dark:hover:text-stone-100'
                          }`}
                        >
                          Google Maps
                        </button>
                      </div>

                      {mapEngine === 'svg_vietnam' && (
                        <>
                          <button
                            type="button"
                            aria-label="Thu nhỏ bản đồ"
                            onClick={() =>
                              setZoom((z) => Math.max(0.85, Number((z - 0.25).toFixed(2))))
                            }
                            className="p-1.5 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2 font-mono-tabular text-[11px] text-stone-700 dark:text-stone-300">
                            {Math.round(zoom * 100)}%
                          </span>
                          <button
                            type="button"
                            aria-label="Phóng to bản đồ"
                            onClick={() =>
                              setZoom((z) => Math.min(3.5, Number((z + 0.25).toFixed(2))))
                            }
                            className="p-1.5 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Đặt lại góc nhìn bản đồ"
                            onClick={() => {
                              setZoom(1);
                              setPan({ x: 0, y: 0 });
                            }}
                            className="px-2 py-1.5 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 inline-flex items-center gap-1"
                          >
                            <RotateCcw className="w-3 h-3" aria-hidden="true" />
                            <span>Đặt lại</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Interactive Default Map: Google Maps (Demo Key) with seamless fallback to accurate Vietnam SVG */}
                  {(() => {
                    const svgVietnamMapNode = (
                      <div className="relative rounded-lg border border-stone-300 dark:border-stone-700 bg-[#EBF3F7] dark:bg-[#172129] overflow-hidden select-none">
                    <svg
                      data-testid="clan-vietnam-svg-map"
                      viewBox={`0 0 ${MAP_SVG_WIDTH} ${MAP_SVG_HEIGHT}`}
                      className={`w-full h-[500px] sm:h-[580px] ${
                        pickOnMapMode ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
                      }`}
                      onClick={handleSvgClick}
                      onPointerDown={(e) => {
                        if (pickOnMapMode) return;
                        dragStateRef.current = {
                          active: true,
                          startX: e.clientX,
                          startY: e.clientY,
                          origX: pan.x,
                          origY: pan.y,
                        };
                      }}
                      onPointerMove={(e) => {
                        if (!dragStateRef.current.active) return;
                        const dx = e.clientX - dragStateRef.current.startX;
                        const dy = e.clientY - dragStateRef.current.startY;
                        setPan({
                          x: dragStateRef.current.origX + dx,
                          y: dragStateRef.current.origY + dy,
                        });
                      }}
                      onPointerUp={() => {
                        dragStateRef.current.active = false;
                      }}
                      onPointerLeave={() => {
                        dragStateRef.current.active = false;
                      }}
                    >
                      <defs>
                        <marker
                          id="migration-arrow"
                          viewBox="0 0 10 10"
                          refX="8"
                          refY="5"
                          markerWidth="6"
                          markerHeight="6"
                          orient="auto-start-reverse"
                        >
                          <path d="M 0 1 L 10 5 L 0 9 z" fill="#7C3AED" />
                        </marker>
                      </defs>

                      {/* Real Geographic Lat/Lng Graticule Grid */}
                      <g className="pointer-events-none">
                        {[104, 108, 112, 116].map((degLng) => {
                          const { x } = projectVietnamLatLngToSvg(15, degLng);
                          return (
                            <g key={`lng_${degLng}`}>
                              <line
                                x1={x}
                                y1={16}
                                x2={x}
                                y2={MAP_SVG_HEIGHT - 16}
                                className="stroke-sky-900/10 dark:stroke-sky-200/10"
                                strokeWidth="1"
                              />
                              <text
                                x={x + 3}
                                y={15}
                                className="fill-sky-900/45 dark:fill-sky-200/45 text-[8.5px] font-mono-tabular"
                              >
                                {degLng}°Đ
                              </text>
                            </g>
                          );
                        })}
                        {[22, 20, 18, 16, 14, 12, 10, 8].map((degLat) => {
                          const { y } = projectVietnamLatLngToSvg(degLat, 108);
                          return (
                            <g key={`lat_${degLat}`}>
                              <line
                                x1={18}
                                y1={y}
                                x2={MAP_SVG_WIDTH - 12}
                                y2={y}
                                className="stroke-sky-900/10 dark:stroke-sky-200/10"
                                strokeWidth="1"
                              />
                              <text
                                x={5}
                                y={y - 3}
                                className="fill-sky-900/45 dark:fill-sky-200/45 text-[8.5px] font-mono-tabular"
                              >
                                {degLat}°B
                              </text>
                            </g>
                          );
                        })}
                      </g>

                      <g
                        style={{
                          transform: `translate(${MAP_SVG_WIDTH / 2 + pan.x}px, ${MAP_SVG_HEIGHT / 2 + pan.y}px) scale(${zoom}) translate(${-MAP_SVG_WIDTH / 2}px, ${-MAP_SVG_HEIGHT / 2}px)`,
                          transition: reducedMotion ? 'none' : 'transform 120ms ease-out',
                        }}
                      >
                        {/* Sea Label */}
                        {(() => {
                          const seaPt = projectVietnamLatLngToSvg(14.05, 112.45);
                          return (
                            <text
                              x={seaPt.x}
                              y={seaPt.y}
                              textAnchor="middle"
                              className="fill-sky-800/35 dark:fill-sky-200/30 text-[15px] tracking-[0.35em] font-serif-display font-semibold pointer-events-none select-none"
                            >
                              BIỂN ĐÔNG
                            </text>
                          );
                        })()}

                        {/* Vietnam Mainland */}
                        <path
                          data-testid="vietnam-mainland-path"
                          d={VIETNAM_MAINLAND_SVG_PATH}
                          className="fill-[#F3EFE4] dark:fill-[#2B2621] stroke-[#8B6B47] dark:stroke-amber-700/80"
                          strokeWidth="1.9"
                          strokeLinejoin="round"
                        />

                        {/* Vietnam Coastal Islands (Phú Quốc, Côn Đảo, Cát Bà, Vân Đồn, Cô Tô, Bạch Long Vĩ, Lý Sơn, Phú Quý, Cồn Cỏ, Thổ Chu) */}
                        <g data-testid="vietnam-coastal-islands">
                          {VIETNAM_COASTAL_ISLANDS.map((isl) => (
                            <g key={isl.id} className="pointer-events-none">
                              {isl.path ? (
                                <path
                                  d={isl.path}
                                  className="fill-[#F3EFE4] dark:fill-[#2B2621] stroke-[#8B6B47] dark:stroke-amber-700/80"
                                  strokeWidth="1.3"
                                  strokeLinejoin="round"
                                />
                              ) : (
                                isl.cx !== undefined &&
                                isl.cy !== undefined && (
                                  <circle
                                    cx={isl.cx}
                                    cy={isl.cy}
                                    r={isl.r || 2.2}
                                    className="fill-[#EFE7D4] dark:fill-[#332C25] stroke-[#8B6B47] dark:stroke-amber-600"
                                    strokeWidth="1"
                                  />
                                )
                              )}
                              {isl.labelDx !== undefined &&
                                isl.cx !== undefined &&
                                isl.cy !== undefined && (
                                  <text
                                    x={isl.cx + isl.labelDx}
                                    y={isl.cy + (isl.labelDy ?? 3)}
                                    className="fill-stone-600 dark:fill-stone-400 text-[8.5px] font-medium"
                                  >
                                    {isl.name}
                                  </text>
                                )}
                            </g>
                          ))}
                        </g>

                        {/* Subtle River & Regional Guides */}
                        <path
                          d={RED_RIVER_DELTA_GUIDE_PATH}
                          fill="none"
                          className="stroke-sky-600/50 dark:stroke-sky-400/40"
                          strokeWidth="1.6"
                        />
                        <path
                          d={CENTRAL_HIGHLANDS_GUIDE_PATH}
                          fill="none"
                          className="stroke-amber-700/25 dark:stroke-amber-400/20"
                          strokeWidth="1.4"
                          strokeDasharray="4 4"
                        />
                        <path
                          d={MEKONG_DELTA_GUIDE_PATH}
                          fill="none"
                          className="stroke-sky-600/50 dark:stroke-sky-400/40"
                          strokeWidth="1.6"
                        />
                        <path
                          d={MEKONG_HAU_GUIDE_PATH}
                          fill="none"
                          className="stroke-sky-600/50 dark:stroke-sky-400/40"
                          strokeWidth="1.6"
                        />

                        {/* Regional Labels */}
                        {(() => {
                          const pNorth = projectVietnamLatLngToSvg(21.45, 105.05);
                          const pHighlands = projectVietnamLatLngToSvg(13.25, 107.72);
                          const pSouth = projectVietnamLatLngToSvg(9.65, 105.52);
                          return (
                            <g className="pointer-events-none fill-stone-600/80 dark:fill-stone-400/80 text-[9.5px] font-medium">
                              <text x={pNorth.x} y={pNorth.y} textAnchor="middle">
                                Bắc Bộ
                              </text>
                              <text x={pHighlands.x} y={pHighlands.y} textAnchor="middle">
                                Tây Nguyên
                              </text>
                              <text x={pSouth.x} y={pSouth.y} textAnchor="middle">
                                ĐBSCL
                              </text>
                            </g>
                          );
                        })()}

                        {/* Hoang Sa & Truong Sa Archipelagos of Vietnam */}
                        {[HOANG_SA_ARCHIPELAGO, TRUONG_SA_ARCHIPELAGO].map((arch) => (
                          <g
                            key={arch.id}
                            data-testid={`archipelago-${arch.id}`}
                            className="pointer-events-none"
                          >
                            <path
                              d={arch.boundaryPath}
                              className="fill-sky-200/20 dark:fill-sky-900/20 stroke-[#991B1B]/45 dark:stroke-red-400/45"
                              strokeWidth="1.2"
                              strokeDasharray="5 3"
                              strokeLinejoin="round"
                            />
                            {arch.islands.map((isl) => (
                              <g key={isl.name}>
                                <circle
                                  cx={isl.x}
                                  cy={isl.y}
                                  r={isl.r + 2.2}
                                  className="fill-amber-200/45 dark:fill-amber-700/25"
                                />
                                <circle
                                  cx={isl.x}
                                  cy={isl.y}
                                  r={isl.r}
                                  className="fill-[#B91C1C] dark:fill-red-400 stroke-white dark:stroke-stone-900"
                                  strokeWidth="0.9"
                                />
                                {(isl.showName || zoom >= 1.25) && (
                                  <text
                                    x={isl.x + isl.r + 3.5}
                                    y={isl.y + 3}
                                    className="fill-stone-700 dark:fill-stone-300 text-[8.5px]"
                                  >
                                    {isl.name}
                                  </text>
                                )}
                              </g>
                            ))}
                            <text
                              x={arch.labelX}
                              y={arch.labelY}
                              textAnchor="middle"
                              className="fill-[#991B1B] dark:fill-red-300 text-[10.5px] font-semibold"
                            >
                              {arch.title}
                            </text>
                            <text
                              x={arch.labelX}
                              y={arch.labelY + 11.5}
                              textAnchor="middle"
                              className="fill-stone-700 dark:fill-stone-300 text-[8.8px] font-medium"
                            >
                              {arch.subtitle}
                            </text>
                          </g>
                        ))}

                        {/* Compass Rose (Bottom-left open sea) */}
                        <g transform="translate(64, 792)" className="pointer-events-none opacity-75">
                          <circle
                            r="16"
                            className="fill-white/70 dark:fill-stone-900/70 stroke-stone-400/70 dark:stroke-stone-600"
                            strokeWidth="1"
                          />
                          <polygon points="0,-12 3.5,0 0,-2.5 -3.5,0" className="fill-[#991B1B] dark:fill-red-400" />
                          <polygon points="0,12 3.5,0 0,2.5 -3.5,0" className="fill-stone-400 dark:fill-stone-500" />
                          <text
                            x="0"
                            y="-19"
                            textAnchor="middle"
                            className="fill-stone-700 dark:fill-stone-300 text-[9px] font-bold"
                          >
                            B (N)
                          </text>
                        </g>

                        {/* Hai Ngoai (Overseas) Inset Box */}
                        <g>
                          <rect
                            x="524"
                            y="20"
                            width="196"
                            height="196"
                            rx="8"
                            className="fill-white/90 dark:fill-stone-900/90 stroke-stone-400/70 dark:stroke-stone-600"
                            strokeDasharray="4 3"
                          />
                          <text
                            x="536"
                            y="40"
                            className="fill-stone-800 dark:fill-stone-200 text-[11px] font-semibold"
                          >
                            Khu vực Hải ngoại
                          </text>
                          <text x="536" y="55" className="fill-stone-500 dark:fill-stone-400 text-[9px]">
                            Đông Á · Châu Âu · Bắc Mỹ/Úc
                          </text>
                        </g>

                        {/* Province Reference Dots */}
                        {VIETNAM_PROVINCE_COORDS.filter(
                          (p) => !p.isOverseas && p.id !== 'hoang_sa' && p.id !== 'truong_sa'
                        ).map((p) => {
                          const { x: px, y: py } = projectVietnamLatLngToSvg(p.lat, p.lng);
                          const isKeyNorth = [
                            'thai_binh',
                            'nam_dinh',
                            'ha_noi',
                            'hai_phong',
                            'tp_hcm',
                            'da_nang',
                            'can_tho',
                          ].includes(p.id);
                          if (!isKeyNorth && zoom < 1.35) return null;
                          return (
                            <g key={p.id} className="pointer-events-none">
                              <circle cx={px} cy={py} r="2" className="fill-stone-500/75 dark:fill-stone-400/75" />
                              <text
                                x={px + 5}
                                y={py + 3}
                                className="fill-stone-700 dark:fill-stone-300 text-[9px]"
                              >
                                {p.name}
                              </text>
                            </g>
                          );
                        })}

                        {/* Layer 4: Historical Migration Routes (Arrows) */}
                        {filteredRoutes.map((route) => {
                          const midX = (route.fromX + route.toX) / 2 - 42;
                          const midY = (route.fromY + route.toY) / 2;
                          const isRouteSelected = selectedRouteId === route.id;
                          return (
                            <g
                              key={route.id}
                              data-testid={`map-migration-route-${route.id}`}
                              className="cursor-pointer"
                              onClick={(ev) => {
                                ev.stopPropagation();
                                setSelectedRouteId(route.id);
                              }}
                            >
                              <path
                                d={`M ${route.fromX} ${route.fromY} Q ${midX} ${midY} ${route.toX} ${route.toY}`}
                                fill="none"
                                stroke="#7C3AED"
                                strokeWidth={isRouteSelected ? 3.2 : 2.2}
                                strokeDasharray="6 4"
                                markerEnd="url(#migration-arrow)"
                                opacity={isRouteSelected ? 1 : 0.85}
                              />
                            </g>
                          );
                        })}

                        {/* Render All Filtered Clan Pins across 6 Layers */}
                        {filteredPins.map((pin) => {
                          const meta = GEO_LAYER_META[pin.layer];
                          const isSelected = selectedPin?.id === pin.id;
                          const r = isSelected ? 11 : pin.layer === 'tu_duong' ? 9.5 : 8;
                          const shortTag =
                            pin.layer === 'que_quan'
                              ? 'Q'
                              : pin.layer === 'noi_sinh'
                              ? 'N'
                              : pin.layer === 'thanh_vien'
                              ? pin.locationType === 'workplace'
                                ? 'C'
                                : 'S'
                              : pin.layer === 'di_cu'
                              ? 'D'
                              : pin.layer === 'mo_phan'
                              ? 'M'
                              : 'T';

                          return (
                            <g
                              key={pin.id}
                              data-testid={`map-pin-${pin.id}`}
                              transform={`translate(${pin.x}, ${pin.y})`}
                              className="cursor-pointer"
                              onClick={(ev) => {
                                ev.stopPropagation();
                                setSelectedPinId(pin.id);
                                setSelectedRouteId(null);

                                // Handle unified location selection
                                handleLocationSelect(pin.id, pin.linkedUnitUid);

                                // Emit interaction event
                                handleMapInteraction({
                                  type: 'click',
                                  locationId: pin.id,
                                  memberId: pin.linkedUnitUid,
                                  coordinates: pin.lat && pin.lng ? { lat: pin.lat, lng: pin.lng } : undefined,
                                  timestamp: new Date().toISOString()
                                });
                              }}
                            >
                              {isSelected && (
                                <circle
                                  r={r + 5}
                                  fill="none"
                                  stroke={meta.colorHex}
                                  strokeWidth="2"
                                  strokeDasharray="3 2"
                                />
                              )}

                              {pin.layer === 'mo_phan' ? (
                                <polygon
                                  points={`0,${-r} ${r},0 0,${r} ${-r},0`}
                                  fill={meta.colorHex}
                                  stroke="#FFFFFF"
                                  strokeWidth="1.5"
                                />
                              ) : pin.layer === 'tu_duong' ? (
                                <rect
                                  x={-r}
                                  y={-r}
                                  width={r * 2}
                                  height={r * 2}
                                  rx="3"
                                  fill={meta.colorHex}
                                  stroke="#FFFFFF"
                                  strokeWidth="1.5"
                                />
                              ) : pin.layer === 'que_quan' ? (
                                <polygon
                                  points={`0,${-r - 1} ${r},${r} ${-r},${r}`}
                                  fill={meta.colorHex}
                                  stroke="#FFFFFF"
                                  strokeWidth="1.5"
                                />
                              ) : (
                                <circle
                                  r={r}
                                  fill={meta.colorHex}
                                  stroke="#FFFFFF"
                                  strokeWidth="1.5"
                                />
                              )}

                              <text
                                textAnchor="middle"
                                dominantBaseline="central"
                                className="fill-white text-[9px] font-bold pointer-events-none"
                              >
                                {pin.isMartyr ? '★' : shortTag}
                              </text>

                              {(isSelected || zoom >= 1.5 || pin.layer === 'tu_duong') && (
                                <g transform="translate(12, -2)">
                                  <rect
                                    x="-3"
                                    y="-9"
                                    width={Math.min(185, pin.title.length * 5.6 + 10)}
                                    height="17"
                                    rx="3"
                                    className="fill-white/95 dark:fill-stone-900/95 stroke-stone-300 dark:stroke-stone-700"
                                  />
                                  <text
                                    x="2"
                                    y="2.5"
                                    className="fill-stone-900 dark:fill-stone-100 text-[9.5px] font-medium"
                                  >
                                    {pin.title.length > 28 ? `${pin.title.slice(0, 27)}…` : pin.title}
                                  </text>
                                </g>
                              )}
                            </g>
                          );
                        })}
                      </g>
                    </svg>

                    {/* Bottom Legend inside Map Frame */}
                    <div className="px-3.5 py-2 border-t border-stone-300/80 dark:border-stone-700 bg-white/90 dark:bg-stone-900/90 text-[11px] text-stone-700 dark:text-stone-300 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span>▲ [Q] Quê quán</span>
                        <span>● [N] Nơi sinh</span>
                        <span>● [S/C] Cư trú / Công tác</span>
                        <span>⇢ [D] Di cư lịch sử</span>
                        <span>◆ [M] Mộ phần · ★ Liệt sĩ</span>
                        <span>■ [T] Nhà thờ Tổ</span>
                      </div>
                      <span className="text-stone-500 dark:text-stone-400">
                        Không tự suy diễn địa danh chưa xác minh
                      </span>
                    </div>
                      </div>
                    );

                    if (mapEngine === 'svg_vietnam') {
                      return svgVietnamMapNode;
                    }

                    const handleSelectEnginePin = (pin: ClanMapPin) => {
                      setSelectedPinId(pin.id);
                      setSelectedRouteId(null);
                      handleLocationSelect(pin.id, pin.linkedUnitUid);
                      handleMapInteraction({
                        type: 'click',
                        locationId: pin.id,
                        memberId: pin.linkedUnitUid,
                        coordinates:
                          pin.lat && pin.lng ? { lat: pin.lat, lng: pin.lng } : undefined,
                        timestamp: new Date().toISOString(),
                      });
                    };

                    const handlePickEngineCoords = (lat: number, lng: number) => {
                      const nearest = findNearestProvince(lat, lng);
                      setPickedCoords({ lat, lng, provinceName: nearest.name });
                      setPickOnMapMode(false);
                      setWizardOpen(true);
                      if (onMapInteraction) {
                        handleMapInteraction({
                          type: 'click',
                          coordinates: { lat, lng },
                          timestamp: new Date().toISOString(),
                        });
                      }
                    };

                    if (mapEngine === 'google_maps') {
                      return (
                        <GoogleMapsInteractiveCanvas
                          pins={filteredPins}
                          routes={filteredRoutes}
                          selectedPin={selectedPin}
                          selectedRoute={selectedRoute}
                          isOffline={isOffline}
                          pickOnMapMode={pickOnMapMode}
                          reducedMotion={reducedMotion}
                          onSelectPin={handleSelectEnginePin}
                          onSelectRoute={(route) => setSelectedRouteId(route.id)}
                          onPickCoordinates={handlePickEngineCoords}
                          onSwitchToSvg={() => setMapEngine('svg_vietnam')}
                          fallbackRender={svgVietnamMapNode}
                        />
                      );
                    }

                    return (
                      <React.Suspense
                        fallback={
                          <div className="space-y-2">
                            <div className="px-3 py-2 text-xs text-stone-600 dark:text-stone-400 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-md">
                              Đang tải nền bản đồ vector GoGoDuk…
                            </div>
                            {svgVietnamMapNode}
                          </div>
                        }
                      >
                        <LazyGoGoDukMapCanvas
                          pins={filteredPins}
                          routes={filteredRoutes}
                          selectedPin={selectedPin}
                          selectedRoute={selectedRoute}
                          isOffline={isOffline}
                          pickOnMapMode={pickOnMapMode}
                          reducedMotion={reducedMotion}
                          onSelectPin={handleSelectEnginePin}
                          onSelectRoute={(route) => setSelectedRouteId(route.id)}
                          onPickCoordinates={handlePickEngineCoords}
                          onSwitchToSvg={() => setMapEngine('svg_vietnam')}
                          fallbackRender={svgVietnamMapNode}
                        />
                      </React.Suspense>
                    );
                  })()}
                </div>
              ) : (
                /* SCALE 2: Local Village & Clan Cemetery CSS Grid Map */
                <div data-testid="local-cemetery-grid-map" className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="font-medium text-stone-800 dark:text-stone-200">
                      Sơ đồ Khuôn viên Làng Quê, Nhà thờ Tổ &amp; Nghĩa trang Dòng họ
                    </div>
                    <span className="text-stone-500 dark:text-stone-400">
                      Bấm vào từng lô mộ / công trình để xem hướng dẫn đoạn đường cuối
                    </span>
                  </div>

                  <div className="p-4 rounded-lg border border-stone-300 dark:border-stone-700 bg-[#F3EFE6] dark:bg-[#221D18] space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3.5 rounded-md border border-[#991B1B]/35 bg-white/90 dark:bg-stone-900/80 space-y-2.5">
                        <div className="text-xs font-semibold text-[#991B1B] dark:text-red-400 flex items-center gap-1.5">
                          <Landmark className="w-4 h-4" aria-hidden="true" />
                          <span>Khu 1: Từ Đường &amp; Đất Phát Tích Quê Nhà</span>
                        </div>
                        <div className="space-y-1.5">
                          {localCemeteryPins
                            .filter((p) => p.layer === 'tu_duong' || p.layer === 'que_quan')
                            .map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => setSelectedPinId(p.id)}
                                className={`w-full text-left p-2.5 rounded border text-xs transition-colors ${
                                  selectedPin?.id === p.id
                                    ? 'border-[#991B1B] bg-red-50/70 dark:bg-red-950/35'
                                    : 'border-stone-200 dark:border-stone-800 hover:border-stone-400'
                                }`}
                              >
                                <div className="font-semibold text-stone-950 dark:text-stone-50">
                                  {p.localPlot?.plotCode ? `[${p.localPlot.plotCode}] ` : ''}
                                  {p.title}
                                </div>
                                <div className="text-[11px] text-stone-600 dark:text-stone-400 mt-0.5">
                                  {p.areaLabel}
                                </div>
                              </button>
                            ))}
                        </div>
                      </div>

                      <div className="p-3.5 rounded-md border border-amber-800/35 bg-white/90 dark:bg-stone-900/80 space-y-2.5">
                        <div className="text-xs font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                          <MapPin className="w-4 h-4" aria-hidden="true" />
                          <span>
                            Khu 2: Nghĩa Trang Mộ Tổ &amp; Các Chi (
                            {localCemeteryPins.filter((p) => p.layer === 'mo_phan').length})
                          </span>
                        </div>
                        <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
                          {localCemeteryPins.filter((p) => p.layer === 'mo_phan').length === 0 ? (
                            <div className="text-xs text-stone-500 dark:text-stone-400 py-4 text-center">
                              Chưa có mộ phần nào gắn vị trí. Bấm &ldquo;+ Đóng góp vị trí&rdquo; để bổ sung.
                            </div>
                          ) : (
                            localCemeteryPins
                              .filter((p) => p.layer === 'mo_phan')
                              .map((p) => (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => setSelectedPinId(p.id)}
                                  className={`w-full text-left p-2.5 rounded border text-xs transition-colors ${
                                    selectedPin?.id === p.id
                                      ? 'border-amber-700 bg-amber-50 dark:bg-amber-950/40'
                                      : 'border-stone-200 dark:border-stone-800 hover:border-stone-400'
                                  }`}
                                >
                                  <div className="font-semibold text-stone-950 dark:text-stone-50">
                                    {p.localPlot?.plotCode ? `[${p.localPlot.plotCode}] ` : ''}
                                    {p.isMartyr ? '★ ' : ''}
                                    {p.title}
                                  </div>
                                  <div className="text-[11px] text-stone-600 dark:text-stone-400 mt-0.5">
                                    {p.cemeteryName ? `${p.cemeteryName} · ` : ''}
                                    {p.areaLabel}
                                  </div>
                                </button>
                              ))
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Selected Migration Route Inspector (if clicked) */}
              {selectedRoute && (
                <div
                  data-testid="selected-migration-route-inspector"
                  className="rounded-lg border border-violet-300 dark:border-violet-800 bg-white dark:bg-[#1C1917] p-4 space-y-2 text-xs"
                >
                  <div className="font-semibold text-violet-800 dark:text-violet-300">
                    Tuyến Di Cư Lịch Sử · {selectedRoute.periodLabel}
                    {selectedRoute.isSamplePlaceholder ? ' · Dữ liệu mẫu minh họa' : ''}
                  </div>
                  <div className="text-sm font-semibold text-stone-950 dark:text-stone-50">
                    {selectedRoute.title}
                  </div>
                  <div className="text-stone-600 dark:text-stone-400">
                    Chặng: <strong>{selectedRoute.fromArea}</strong> →{' '}
                    <strong>{selectedRoute.toArea}</strong> · {selectedRoute.branchScope}
                  </div>
                  {selectedRoute.reason && (
                    <div className="text-stone-700 dark:text-stone-300">
                      Bối cảnh: {selectedRoute.reason}
                    </div>
                  )}
                  <div className="text-[11px] text-stone-500 dark:text-stone-400">
                    Lưu ý: Đây là đường nối địa danh di cư trong lịch sử gia tộc, không phải lộ trình giao thông.
                  </div>
                </div>
              )}

              {/* Selected Pin Detail Card */}
              {selectedPin && (
                <div
                  data-testid="selected-map-pin-inspector"
                  className="rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div
                        className={`text-xs font-semibold ${GEO_LAYER_META[selectedPin.layer].badgeTextClass}`}
                      >
                        {GEO_LAYER_META[selectedPin.layer].labelVi} · {selectedPin.provinceName}
                        {selectedPin.isSamplePlaceholder ? ' · Điểm mẫu minh họa' : ''}
                      </div>
                      <h3 className="text-base font-semibold text-stone-950 dark:text-stone-50 mt-0.5">
                        {selectedPin.title}
                      </h3>
                      <div className="text-xs text-stone-500 dark:text-stone-400">
                        {selectedPin.subtitle} · {PRECISION_LABELS[selectedPin.precision]} ·{' '}
                        {getPrivacyLabelVi(selectedPin.privacy)}
                      </div>
                    </div>

                    <span className="text-xs font-mono-tabular text-stone-600 dark:text-stone-400">
                      {selectedPin.lat.toFixed(4)}, {selectedPin.lng.toFixed(4)}
                    </span>
                  </div>

                  <div className="text-xs text-stone-700 dark:text-stone-300 space-y-1">
                    <div>
                      <span className="text-stone-500 dark:text-stone-400">Khu vực: </span>
                      <strong>{selectedPin.areaLabel}</strong>
                    </div>
                    {selectedPin.historicalPlaceName && (
                      <div>
                        <span className="text-stone-500 dark:text-stone-400">Địa danh lịch sử: </span>
                        {selectedPin.historicalPlaceName}
                        {selectedPin.currentPlaceName ? ` → Nay: ${selectedPin.currentPlaceName}` : ''}
                      </div>
                    )}
                    {(selectedPin.cemeteryName || selectedPin.localPlot?.plotCode || selectedPin.caretakerName) && (
                      <div>
                        <span className="text-stone-500 dark:text-stone-400">Mộ phần / Nghĩa trang: </span>
                        {[
                          selectedPin.cemeteryName,
                          selectedPin.localPlot?.plotCode ? `Lô ${selectedPin.localPlot.plotCode}` : '',
                          selectedPin.plotRow,
                          selectedPin.burialDate ? `An táng/Giỗ: ${selectedPin.burialDate}` : '',
                          selectedPin.caretakerName ? `Trông coi: ${selectedPin.caretakerName}` : '',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    )}
                    <div>
                      <span className="text-stone-500 dark:text-stone-400">Hướng dẫn đoạn đường cuối: </span>
                      {selectedPin.lastMileDirection}
                    </div>
                    {selectedPin.sourceEvidence && (
                      <div>
                        <span className="text-stone-500 dark:text-stone-400">Nguồn chứng cứ: </span>
                        {selectedPin.sourceEvidence}
                      </div>
                    )}
                  </div>

                  {selectedPin.imageUrls && selectedPin.imageUrls.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {selectedPin.imageUrls.map((rawUrl, i) => {
                        const safe = sanitizeSafeMediaUrl(rawUrl);
                        if (!safe) return null;
                        return (
                          <img
                            key={`${safe.slice(0, 20)}_${i}`}
                            src={safe}
                            alt={`Ảnh tư liệu ${selectedPin.title}`}
                            referrerPolicy="no-referrer"
                            className="w-20 h-20 rounded border border-stone-200 dark:border-stone-700 object-cover"
                          />
                        );
                      })}
                    </div>
                  )}

                  <div className="pt-2 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center gap-2">
                    {selectedPin.linkedUnitUid && (
                      <button
                        type="button"
                        onClick={() => onSelectUnit(selectedPin.linkedUnitUid!)}
                        className={`px-3 py-1.5 rounded-md border border-stone-300 dark:border-stone-700 font-medium hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap ${touchBtnHeight}`}
                      >
                        Mở hồ sơ phả hệ
                      </button>
                    )}

                    {selectedPin.layer === 'mo_phan' && selectedPin.linkedUnitUid && onQuickIncense && (
                      <button
                        type="button"
                        onClick={() => onQuickIncense(selectedPin.linkedUnitUid!)}
                        className={`px-3 py-1.5 rounded-md bg-[#991B1B] hover:bg-[#7F1D1D] text-white font-medium inline-flex items-center gap-1 whitespace-nowrap ${touchBtnHeight}`}
                      >
                        <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Thắp hương tưởng niệm</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => void handleCopyCoords(selectedPin)}
                      className={`px-2.5 py-1.5 rounded-md border border-stone-300 dark:border-stone-700 font-medium hover:bg-stone-100 dark:hover:bg-stone-800 inline-flex items-center gap-1 whitespace-nowrap ${touchBtnHeight}`}
                    >
                      {copiedCoords ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{copiedCoords ? 'Đã chép tọa độ' : 'Chép tọa độ'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleSharePin(selectedPin)}
                      className={`px-2.5 py-1.5 rounded-md border border-stone-300 dark:border-stone-700 font-medium hover:bg-stone-100 dark:hover:bg-stone-800 inline-flex items-center gap-1 whitespace-nowrap ${touchBtnHeight}`}
                    >
                      <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{copiedLink ? 'Đã chép link' : 'Chia sẻ'}</span>
                    </button>

                    {isOffline ? (
                      <span className="text-[11px] text-amber-800 dark:text-amber-300 ml-auto">
                        Đang ngoại tuyến — không mở chỉ đường ngoài (xem mô tả đoạn đường cuối ở trên)
                      </span>
                    ) : (
                      <div className="flex flex-wrap items-center gap-1.5 ml-auto">
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${selectedPin.lat},${selectedPin.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`px-3 py-1.5 rounded-md border border-stone-300 dark:border-stone-700 font-medium hover:bg-stone-100 dark:hover:bg-stone-800 inline-flex items-center gap-1 whitespace-nowrap ${touchBtnHeight}`}
                        >
                          <Navigation className="w-3 h-3" aria-hidden="true" />
                          <span>Chỉ đường Google Maps</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                        <a
                          href={`https://www.openstreetmap.org/?mlat=${selectedPin.lat}&mlon=${selectedPin.lng}#map=14/${selectedPin.lat}/${selectedPin.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`px-3 py-1.5 rounded-md border border-stone-300 dark:border-stone-700 font-medium hover:bg-stone-100 dark:hover:bg-stone-800 inline-flex items-center gap-1 whitespace-nowrap ${touchBtnHeight}`}
                        >
                          <span>OSM</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT COLUMN (5/12): 5-Layer Coverage & Analytics + Uncollected Lists */}
            <div className="lg:col-span-5 p-4 sm:p-5 space-y-4">
              {/* Coverage Summary Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div className="p-3 rounded-md border border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-stone-900/60">
                  <div className="text-[11px] text-stone-500 dark:text-stone-400 flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                    <span>Đang sống</span>
                  </div>
                  <div
                    data-testid="map-living-coverage-stat"
                    className="font-mono-tabular text-base font-bold text-stone-950 dark:text-stone-50 mt-0.5"
                  >
                    {mapDataset.totals.livingLocated} / {mapDataset.totals.livingTotal}
                  </div>
                  <div className="text-[10px] text-stone-500 dark:text-stone-400">
                    {mapDataset.totals.livingHiddenPrivate > 0
                      ? `${mapDataset.totals.livingHiddenPrivate} ẩn riêng tư`
                      : `${mapDataset.uncollectedLivingUnits.length} chưa gắn`}
                  </div>
                </div>

                <div className="p-3 rounded-md border border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-stone-900/60">
                  <div className="text-[11px] text-stone-500 dark:text-stone-400 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" aria-hidden="true" />
                    <span>Mộ phần</span>
                  </div>
                  <div
                    data-testid="map-graves-coverage-stat"
                    className="font-mono-tabular text-base font-bold text-stone-950 dark:text-stone-50 mt-0.5"
                  >
                    {mapDataset.totals.gravesLocated} / {mapDataset.totals.gravesTotal}
                  </div>
                  <div className="text-[10px] text-stone-500 dark:text-stone-400">
                    {mapDataset.uncollectedDeceasedUnits.length} chưa rõ mộ
                  </div>
                </div>

                <div className="p-3 rounded-md border border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-stone-900/60 col-span-2 sm:col-span-1">
                  <div className="text-[11px] text-stone-500 dark:text-stone-400 flex items-center gap-1">
                    <BarChart3 className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400" aria-hidden="true" />
                    <span>Sinh / Di cư</span>
                  </div>
                  <div className="font-mono-tabular text-base font-bold text-stone-950 dark:text-stone-50 mt-0.5">
                    {mapDataset.totals.birthplacesCount} · {mapDataset.totals.migrationsCount}
                  </div>
                  <div className="text-[10px] text-stone-500 dark:text-stone-400">
                    {pendingLocationsCount > 0
                      ? `${pendingLocationsCount} đề xuất vị trí chờ duyệt`
                      : `${mapDataset.totals.templesAndOrigins} quê & từ đường`}
                  </div>
                </div>
              </div>

              {/* Privacy Assurance Line */}
              <div className="px-3 py-2 rounded-md border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900/50 text-[11px] text-stone-600 dark:text-stone-400 flex items-center gap-2">
                <Shield className="w-3.5 h-3.5 text-stone-500 shrink-0" aria-hidden="true" />
                <span>
                  Nơi ở người sống mặc định riêng tư; chỉ hiển thị theo quyền chia sẻ từng hồ sơ. Không theo dõi GPS nền.
                </span>
              </div>

              {/* Right Panel Tabs */}
              <div
                role="tablist"
                aria-label="Thống kê phân bổ 5 lớp"
                className="flex flex-wrap gap-1 p-1 rounded-md bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800"
              >
                {[
                  {
                    id: 'distribution' as const,
                    label: `Tỉnh/Thành (${mapDataset.provinceDistribution.length})`,
                  },
                  {
                    id: 'birthplace_stats' as const,
                    label: `Nơi sinh (${birthplaceStats.length})`,
                  },
                  {
                    id: 'migration_stats' as const,
                    label: `Di cư (${filteredRoutes.length})`,
                  },
                  {
                    id: 'missing_living' as const,
                    label: `Chưa rõ ở (${mapDataset.uncollectedLivingUnits.length})`,
                  },
                  {
                    id: 'missing_graves' as const,
                    label: `Chưa rõ mộ (${mapDataset.uncollectedDeceasedUnits.length})`,
                  },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={rightPanelTab === t.id}
                    onClick={() => setRightPanelTab(t.id)}
                    className={`px-2 py-1.5 text-[11px] font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                      rightPanelTab === t.id
                        ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                        : 'text-stone-600 dark:text-stone-400 hover:text-stone-950 dark:hover:text-stone-100'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {rightPanelTab === 'distribution' && (
                <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                  {mapDataset.provinceDistribution.length === 0 ? (
                    <div className="p-6 text-center text-xs text-stone-500 dark:text-stone-400 border border-stone-200 dark:border-stone-800 rounded-md">
                      Chưa có điểm địa lý xác thực nào được nhập. Bấm &ldquo;+ Đóng góp vị trí&rdquo; để bổ sung.
                    </div>
                  ) : (
                    mapDataset.provinceDistribution.map((row) => (
                      <button
                        key={row.provinceId}
                        type="button"
                        onClick={() =>
                          setProvinceFilter((cur) =>
                            cur === row.provinceName ? 'all' : row.provinceName
                          )
                        }
                        className={`w-full text-left p-3 rounded-md border transition-colors flex items-center justify-between gap-2 ${
                          provinceFilter === row.provinceName
                            ? 'border-[#991B1B] bg-red-50/50 dark:bg-red-950/25'
                            : 'border-stone-200 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-900/50'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-stone-950 dark:text-stone-50 truncate">
                            {row.provinceName}
                          </div>
                          <div className="text-[11px] text-stone-500 dark:text-stone-400">
                            {row.region}
                          </div>
                        </div>
                        <div className="text-right text-[11px] font-mono-tabular shrink-0 space-y-0.5">
                          <div className="text-blue-700 dark:text-blue-400 font-semibold">
                            Cư trú: {row.livingCount} · Sinh: {row.birthplaceCount}
                          </div>
                          <div className="text-stone-600 dark:text-stone-300">
                            Mộ: {row.gravesCount} · Di cư: {row.migrationCount}
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}

              {rightPanelTab === 'birthplace_stats' && (
                <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1 text-xs">
                  {birthplaceStats.length === 0 ? (
                    <div className="p-6 text-center text-stone-500 dark:text-stone-400 border border-stone-200 dark:border-stone-800 rounded-md">
                      Chưa có thống kê Nơi sinh theo bộ lọc hiện tại.
                    </div>
                  ) : (
                    birthplaceStats.map((row, idx) => (
                      <div
                        key={`${row.provinceName}_${idx}`}
                        className="p-3 rounded-md border border-stone-200 dark:border-stone-800 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-stone-950 dark:text-stone-50 truncate">
                            {row.provinceName}
                          </div>
                          <div className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                            {row.districtName} · {row.wardName}
                          </div>
                        </div>
                        <div className="text-right font-mono-tabular shrink-0">
                          <div className="font-semibold text-teal-700 dark:text-teal-400">
                            {row.count} hồ sơ
                          </div>
                          <div className="text-[10px] text-stone-500">
                            {row.generations.length > 0
                              ? `Đời ${row.generations.join(', ')}`
                              : 'Chưa rõ đời'}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {rightPanelTab === 'migration_stats' && (
                <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1 text-xs">
                  <div className="p-3 rounded-md border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900/50 space-y-1">
                    <div className="font-semibold text-stone-900 dark:text-stone-100">
                      Lịch sử di cư
                    </div>
                    <div className="text-stone-600 dark:text-stone-400">
                      {migrationStats.totalSegments} chặng được ghi nhận chính thức · Điểm đến chính:{' '}
                      {migrationStats.destinationProvinces
                        .slice(0, 3)
                        .map((d) => `${d.provinceName} (${d.count})`)
                        .join(', ') || 'Chưa có'}
                    </div>
                  </div>
                  {filteredRoutes.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setSelectedRouteId(r.id)}
                      className={`w-full text-left p-3 rounded-md border transition-colors ${
                        selectedRouteId === r.id
                          ? 'border-violet-600 bg-violet-50/50 dark:bg-violet-950/30'
                          : 'border-stone-200 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-900/50'
                      }`}
                    >
                      <div className="font-semibold text-stone-950 dark:text-stone-50">
                        {r.fromArea} → {r.toArea}
                      </div>
                      <div className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                        {r.periodLabel} · {r.branchScope}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {rightPanelTab === 'missing_living' && (
                <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                  {mapDataset.uncollectedLivingUnits.map((u) => (
                    <div
                      key={u.uid}
                      className="p-2.5 rounded-md border border-stone-200 dark:border-stone-800 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onSelectUnit(u.uid)}
                          className="font-semibold text-stone-950 dark:text-stone-50 hover:underline truncate block text-left"
                        >
                          {u.husband.title} {u.husband.name}
                        </button>
                        <div className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                          {u.generationLabel} · {u.branchName}
                        </div>
                      </div>
                      {perms.canSubmitProposal && (
                        <button
                          type="button"
                          onClick={() => openWizardForUnit(u, 'residence')}
                          className="px-2.5 py-1.5 rounded border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-[11px] font-medium whitespace-nowrap shrink-0"
                        >
                          Bổ sung nhanh
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {rightPanelTab === 'missing_graves' && (
                <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                  {mapDataset.uncollectedDeceasedUnits.map((u) => (
                    <div
                      key={u.uid}
                      className="p-2.5 rounded-md border border-stone-200 dark:border-stone-800 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onSelectUnit(u.uid)}
                          className="font-semibold text-stone-950 dark:text-stone-50 hover:underline truncate block text-left"
                        >
                          {u.isMartyr ? '★ ' : ''}
                          {u.husband.title} {u.husband.name}
                        </button>
                        <div className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                          {u.generationLabel} · {u.branchName}
                        </div>
                      </div>
                      {perms.canSubmitProposal && (
                        <button
                          type="button"
                          onClick={() => openWizardForUnit(u, 'gravesite')}
                          className="px-2.5 py-1.5 rounded border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-[11px] font-medium whitespace-nowrap shrink-0"
                        >
                          Gắn mộ phần
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
};
