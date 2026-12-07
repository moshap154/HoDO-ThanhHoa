import React, { useState, useEffect, useCallback } from 'react';
import {
  MapPin,
  Users,
  Search,
  Filter,
  X,
  Plus,
  Edit,
  Eye,
  Navigation,
  RotateCcw,
  Layers,
  Grid,
  BarChart3,
  Compass,
  Globe,
  Settings,
  ArrowLeft
} from 'lucide-react';
import {
  ClanUnit,
  MapLocationItem,
  RoleId,
  GeoPointInfo,
  PrivacyLevel
} from '../types/genealogy';
import {
  MemberLocation,
  MemberLocation as MemberLocationDetail,
  clanUnitToMemberLocation as convertClanUnitToMemberLocation
} from '../types/mapMember';
import {
  UnifiedLocation,
  MemberLocationDetail as UnifiedMemberLocationDetail,
  UnifiedAccessControlMatrix,
  UnifiedSearchFilters,
  MapNavigationEvent,
  MapNavigationState
} from '../types/unifiedMap';
import {
  createUnifiedMapUtils,
  createUnifiedAccessMatrix,
  searchUnifiedLocations,
  clanUnitToUnifiedLocation
} from '../utils/unifiedMapUtils';
import { MemberLocationMap } from './map/MemberLocationMap';
import { ClanCustomMap } from './ClanCustomMap';
import { ROLE_PERMISSIONS } from '../utils/rbacAndState';

// View modes for the unified map
type UnifiedMapView = 'member_location' | 'geographic_map' | 'cemetery_layout' | 'migration_routes';

interface UnifiedMapProps {
  // Data sources
  units: ClanUnit[];
  mapLocations: MapLocationItem[];
  locationDrafts?: MapLocationItem[];
  myMapConfigs?: any[];

  // User context
  activeRole: RoleId;
  activeUserName: string;
  activeBranchScope?: string;
  activeUnitUid?: string;
  userUid: string;
  familyUids?: string[];
  elderMode: boolean;
  reducedMotion: boolean;
  isOffline?: boolean;

  // Callbacks
  onSelectUnit?: (uid: string) => void;
  onSaveMapLocation?: (params: any) => void;
  onSubmitLocationProposal?: (params: any) => void;
  onSaveLocationDraft?: (draft: MapLocationItem) => void;
  onDeleteLocationDraft?: (draftId: string) => void;
  onSaveMyMapConfig?: (cfg: any) => void;
  onStageKmlProposals?: (candidates: any[]) => void;
  onAuditKmlExport?: (info: any) => void;
  onQuickIncense?: (uid: string) => void;
}

export const UnifiedMap: React.FC<UnifiedMapProps> = ({
  units,
  mapLocations,
  locationDrafts = [],
  myMapConfigs = [],
  activeRole,
  activeUserName,
  activeBranchScope = 'all',
  activeUnitUid,
  userUid,
  familyUids = [],
  elderMode,
  reducedMotion,
  isOffline = false,
  onSelectUnit,
  onSaveMapLocation,
  onSubmitLocationProposal,
  onSaveLocationDraft,
  onDeleteLocationDraft,
  onSaveMyMapConfig,
  onStageKmlProposals,
  onAuditKmlExport,
  onQuickIncense
}) => {
  // Initialize utilities
  const utils = createUnifiedMapUtils();

  // Navigation state
  const [currentView, setCurrentView] = useState<UnifiedMapView>('member_location');
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [selectedMember, setSelectedMember] = useState<string | null>(null);
  const [navigationHistory, setNavigationHistory] = useState<UnifiedMapView[]>(['member_location']);

  // Search and filter state
  const [searchFilters, setSearchFilters] = useState<UnifiedSearchFilters>({
    showLiving: true,
    showDeceased: true,
    showVerified: true,
    showUnverified: true,
    visibleLayers: {
      que_quan: true,
      noi_sinh: true,
      thanh_vien: true,
      di_cu: true,
      mo_phan: true,
      tu_duong: true,
    }
  });

  // User access control
  const [userMatrix, setUserMatrix] = useState<UnifiedAccessControlMatrix>(() =>
    utils.createUnifiedAccessMatrix(activeRole, userUid, familyUids, activeBranchScope)
  );

  // Unified data state
  const [unifiedLocations, setUnifiedLocations] = useState<Array<UnifiedLocation | UnifiedMemberLocationDetail>>([]);
  const [memberLocations, setMemberLocations] = useState<MemberLocationDetail[]>([]);
  const [filteredLocations, setFilteredLocations] = useState<Array<UnifiedLocation | UnifiedMemberLocationDetail>>([]);

  // View-specific state
  const [mapZoom, setMapZoom] = useState(1);
  const [mapPan, setMapPan] = useState({ x: 0, y: 0 });
  const [workspaceTab, setWorkspaceTab] = useState<'internal_map' | 'mymaps_kml'>('internal_map');
  const [mapScale, setMapScale] = useState<'geo_vietnam' | 'local_cemetery'>('geo_vietnam');

  // Initialize data
  useEffect(() => {
    // Create unified access matrix
    const newMatrix = utils.createUnifiedAccessMatrix(activeRole, userUid, familyUids, activeBranchScope);
    setUserMatrix(newMatrix);

    // Convert ClanUnits to member locations
    const convertedMemberLocations = units.map(unit => convertClanUnitToMemberLocation(unit));
    setMemberLocations(convertedMemberLocations as unknown as MemberLocationDetail[]);

    // Search and filter unified locations
    const searchedResults = searchUnifiedLocations(units, mapLocations, searchFilters, newMatrix);
    setUnifiedLocations(searchedResults);
    setFilteredLocations(searchedResults);
  }, [units, mapLocations, activeRole, userUid, familyUids, activeBranchScope, searchFilters, utils]);

  // Handle navigation between views
  const handleNavigate = useCallback((newView: string, locationId?: string, memberId?: string) => {
    // Update navigation history
    setNavigationHistory(prev => [...prev, newView as UnifiedMapView]);

    // Set new view
    setCurrentView(newView as UnifiedMapView);

    // Update selections
    if (locationId) {
      setSelectedLocation(locationId);
    }
    if (memberId) {
      setSelectedMember(memberId);
    }

    // Reset view-specific state
    if (newView === 'geographic_map') {
      setMapZoom(1);
      setMapPan({ x: 0, y: 0 });
    }
  }, []);

  // Handle navigation back
  const handleNavigateBack = useCallback(() => {
    if (navigationHistory.length > 1) {
      const newHistory = [...navigationHistory];
      newHistory.pop(); // Remove current view
      const previousView = newHistory[newHistory.length - 1] as UnifiedMapView;
      setNavigationHistory(newHistory);
      setCurrentView(previousView);
    }
  }, [navigationHistory]);

  // Handle location selection
  const handleLocationSelect = useCallback((locationId: string, memberId?: string) => {
    setSelectedLocation(locationId);
    if (memberId) {
      setSelectedMember(memberId);
    }

    // Navigate to geographic map if clicking on a location
    if (currentView !== 'geographic_map') {
      handleNavigate('geographic_map', locationId, memberId);
    }
  }, [currentView, handleNavigate]);

  // Handle search/filter changes
  const handleSearchChange = useCallback((newFilters: Partial<UnifiedSearchFilters>) => {
    const updatedFilters = { ...searchFilters, ...newFilters };
    setSearchFilters(updatedFilters);

    // Apply filters and update results
    const newMatrix = utils.createUnifiedAccessMatrix(activeRole, userUid, familyUids, activeBranchScope);
    const searchedResults = searchUnifiedLocations(units, mapLocations, updatedFilters, newMatrix);
    setFilteredLocations(searchedResults);
  }, [searchFilters, units, mapLocations, activeRole, userUid, familyUids, activeBranchScope, utils]);

  // Handle map interactions
  const handleMapInteraction = useCallback((event: MapNavigationEvent) => {
    switch (event.type) {
      case 'zoom':
        if (event.zoomLevel !== undefined) {
          setMapZoom(event.zoomLevel);
        }
        break;
      case 'pan':
        if (event.panOffset !== undefined) {
          setMapPan(event.panOffset);
        }
        break;
      case 'click':
        if (event.locationId) {
          handleLocationSelect(event.locationId, event.memberId);
        }
        break;
    }
  }, [handleLocationSelect]);

  // Render the current view
  const renderCurrentView = () => {
    switch (currentView) {
      case 'member_location':
        return (
          <MemberLocationMap
            member={memberLocations[0] || {
              uid: userUid,
              name: activeUserName,
              generation: 1,
              generationLabel: '第一世',
              branchId: 'main',
              branchName: 'Chi chính',
              gender: 'unknown' as const,
              deceased: false,
              paperId: '',
              locations: [],
              privacy: { residence: 'public', contact: 'public', locationSharing: 'public', dataStatus: 'uncollected' },
              lastUpdated: new Date().toISOString(),
              updatedBy: 'system'
            }}
            userMatrix={userMatrix}
            userUid={userUid}
            userRole={activeRole}
            onLocationSelect={handleLocationSelect}
            onNavigate={handleNavigate}
            locations={filteredLocations as unknown as Array<UnifiedLocation | MemberLocationDetail>}
            filters={searchFilters}
            onFiltersChange={handleSearchChange}
          />
        );

      case 'geographic_map':
      case 'cemetery_layout':
      case 'migration_routes':
        return (
          <ClanCustomMap
            units={units}
            mapLocations={mapLocations}
            locationDrafts={locationDrafts}
            myMapConfigs={myMapConfigs}
            activeRole={activeRole}
            activeUserName={activeUserName}
            activeBranchScope={activeBranchScope}
            activeUnitUid={activeUnitUid}
            elderMode={elderMode}
            reducedMotion={reducedMotion}
            isOffline={isOffline}
            focusedUnitUid={selectedMember || undefined}
            onSelectUnit={onSelectUnit || (() => {})}
            onSaveMapLocation={onSaveMapLocation || (() => {})}
            onSubmitLocationProposal={onSubmitLocationProposal || (() => {})}
            onSaveLocationDraft={onSaveLocationDraft || (() => {})}
            onDeleteLocationDraft={onDeleteLocationDraft || (() => {})}
            onSaveMyMapConfig={onSaveMyMapConfig || (() => {})}
            onStageKmlProposals={onStageKmlProposals || (() => {})}
            onAuditKmlExport={onAuditKmlExport || (() => {})}
            onQuickIncense={onQuickIncense || (() => {})}
            currentView={currentView}
            selectedLocation={selectedLocation}
            selectedMember={selectedMember}
            onLocationSelect={handleLocationSelect}
            onMapInteraction={handleMapInteraction}
            mapZoom={mapZoom}
            mapPan={mapPan}
            setMapZoom={setMapZoom}
            setMapPan={setMapPan}
          />
        );

      default:
        return null;
    }
  };

  // Navigation breadcrumbs
  const renderNavigationBreadcrumbs = () => {
    return (
      <div className="flex items-center space-x-2 text-sm text-gray-600 mb-4">
        <button
          onClick={() => handleNavigate('member_location')}
          className={`flex items-center space-x-1 px-2 py-1 rounded ${
            currentView === 'member_location'
              ? 'bg-blue-100 text-blue-700'
              : 'hover:bg-gray-100'
          }`}
        >
          <Users className="w-3 h-3" />
          <span>Thành viên</span>
        </button>

        <button
          onClick={() => handleNavigate('geographic_map')}
          className={`flex items-center space-x-1 px-2 py-1 rounded ${
            currentView === 'geographic_map'
              ? 'bg-blue-100 text-blue-700'
              : 'hover:bg-gray-100'
          }`}
        >
          <Compass className="w-3 h-3" />
          <span>Bản đồ địa lý</span>
        </button>

        <button
          onClick={() => handleNavigate('cemetery_layout')}
          className={`flex items-center space-x-1 px-2 py-1 rounded ${
            currentView === 'cemetery_layout'
              ? 'bg-blue-100 text-blue-700'
              : 'hover:bg-gray-100'
          }`}
        >
          <Grid className="w-3 h-3" />
          <span>Sơ đồ nghĩa trang</span>
        </button>

        <button
          onClick={() => handleNavigate('migration_routes')}
          className={`flex items-center space-x-1 px-2 py-1 rounded ${
            currentView === 'migration_routes'
              ? 'bg-blue-100 text-blue-700'
              : 'hover:bg-gray-100'
          }`}
        >
          <BarChart3 className="w-3 h-3" />
          <span>Di cư lịch sử</span>
        </button>
      </div>
    );
  };

  return (
    <div className="unified-map bg-white rounded-lg border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold flex items-center space-x-2">
              <MapPin className="w-6 h-6" />
              <span>Bản Đổng Hợ Thống Nhất</span>
            </h1>
            <p className="text-blue-100 mt-1">
              Hệ thống bản đồ tích hợp giữa vị trí thành viên và bản đồ địa lý gia phả
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <div className="bg-white/20 px-3 py-1 rounded-full text-sm">
              {navigationHistory.length > 1 && (
                <button
                  onClick={handleNavigateBack}
                  className="mr-2 hover:bg-white/30 rounded p-1"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
              {navigationHistory.map((view, index) => (
                <span key={view} className="text-xs">
                  {index === 0 ? 'Trang chủ' :
                   view === 'member_location' ? 'Thành viên' :
                   view === 'geographic_map' ? 'Địa lý' :
                   view === 'cemetery_layout' ? 'Nghĩa trang' : 'Di cư'}
                  {index < navigationHistory.length - 1 && ' › '}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Navigation breadcrumbs */}
        {renderNavigationBreadcrumbs()}

        {/* View mode switcher */}
        <div className="flex items-center space-x-4 mt-4">
          <div className="flex items-center space-x-2">
            <div className="text-xs text-blue-200">Chế độ xem:</div>
            <div className="bg-white/20 rounded-lg p-1 flex space-x-1">
              <button
                onClick={() => handleNavigate('member_location')}
                className={`px-3 py-1 rounded text-sm transition-colors ${
                  currentView === 'member_location'
                    ? 'bg-white text-blue-600 font-medium'
                    : 'text-blue-100 hover:bg-white/10'
                }`}
              >
                Thành viên
              </button>
              <button
                onClick={() => handleNavigate('geographic_map')}
                className={`px-3 py-1 rounded text-sm transition-colors ${
                  currentView === 'geographic_map'
                    ? 'bg-white text-blue-600 font-medium'
                    : 'text-blue-100 hover:bg-white/10'
                }`}
              >
                Địa lý
              </button>
              <button
                onClick={() => handleNavigate('cemetery_layout')}
                className={`px-3 py-1 rounded text-sm transition-colors ${
                  currentView === 'cemetery_layout'
                    ? 'bg-white text-blue-600 font-medium'
                    : 'text-blue-100 hover:bg-white/10'
                }`}
              >
                Nghĩa trang
              </button>
              <button
                onClick={() => handleNavigate('migration_routes')}
                className={`px-3 py-1 rounded text-sm transition-colors ${
                  currentView === 'migration_routes'
                    ? 'bg-white text-blue-600 font-medium'
                    : 'text-blue-100 hover:bg-white/10'
                }`}
              >
                Di cư
              </button>
            </div>
          </div>

          {/* Quick stats */}
          <div className="bg-white/20 rounded-lg px-3 py-1">
            <div className="text-xs text-blue-200">Đã tìm:</div>
            <div className="text-sm font-medium">
              {filteredLocations.length} vị trí
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="p-6">
        {/* Search and filters bar */}
        <div className="mb-6 bg-gray-50 rounded-lg p-4">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Tìm kiếm thành viên, địa danh, tỉnh..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={searchFilters.searchTerm || ''}
                onChange={(e) => handleSearchChange({ searchTerm: e.target.value })}
              />
            </div>

            <div className="flex items-center space-x-2">
              <Filter className="w-4 h-4 text-gray-600" />
              <select
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                value={searchFilters.branchId || 'all'}
                onChange={(e) => handleSearchChange({ branchId: e.target.value === 'all' ? undefined : e.target.value })}
              >
                <option value="all">Tất cả chi nhánh</option>
                {Array.from(new Set(units.map(u => u.branchId))).map(branchId => (
                  <option key={branchId} value={branchId}>
                    {units.find(u => u.branchId === branchId)?.branchName || branchId}
                  </option>
                ))}
              </select>

              <select
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                value={searchFilters.generation || 'all'}
                onChange={(e) => handleSearchChange({ generation: e.target.value === 'all' ? undefined : Number(e.target.value) })}
              >
                <option value="all">Tất cả đời</option>
                {Array.from(new Set(units.map(u => u.generation))).sort().map(gen => (
                  <option key={gen} value={gen}>
                    Đời {gen}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quick filters */}
          <div className="flex flex-wrap gap-2 mt-3">
            <label className="flex items-center space-x-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={searchFilters.showLiving || false}
                onChange={(e) => handleSearchChange({ showLiving: e.target.checked })}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Người sống</span>
            </label>

            <label className="flex items-center space-x-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={searchFilters.showDeceased || false}
                onChange={(e) => handleSearchChange({ showDeceased: e.target.checked })}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Người mất</span>
            </label>

            <label className="flex items-center space-x-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={searchFilters.showVerified || false}
                onChange={(e) => handleSearchChange({ showVerified: e.target.checked })}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Đã xác minh</span>
            </label>

            <label className="flex items-center space-x-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={searchFilters.showUnverified || false}
                onChange={(e) => handleSearchChange({ showUnverified: e.target.checked })}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Chưa xác minh</span>
            </label>
          </div>
        </div>

        {/* Current view content */}
        <div className="transition-all duration-300 ease-in-out">
          {renderCurrentView()}
        </div>
      </div>
    </div>
  );
};