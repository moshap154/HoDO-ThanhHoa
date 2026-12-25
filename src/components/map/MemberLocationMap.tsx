import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { MapPin, Users, Search, Filter, X, Plus, Edit, Eye, Navigation } from 'lucide-react';
import {
  MemberLocation,
  MemberLocationDetail,
  MapLocationWithMember,
  MapSearchFilters,
  MapAccessControlMatrix
} from '../../types/mapMember';
import {
  UnifiedLocation,
  UnifiedAccessControlMatrix,
  UnifiedSearchFilters,
  MapNavigationEvent
} from '../../types/unifiedMap';
import { MemberLocationCard } from './MemberLocationCard';
import { MemberLocationEditor } from './MemberLocationEditor';

interface MemberLocationMapProps {
  // Original props (backward compatibility)
  member: MemberLocation;
  userMatrix: MapAccessControlMatrix;
  userUid: string;
  userRole: string;
  className?: string;

  // New unified props
  locations?: Array<UnifiedLocation | MemberLocationDetail | (UnifiedLocation & { memberInfo?: any })>;
  filters?: UnifiedSearchFilters;
  onFiltersChange?: (filters: Partial<UnifiedSearchFilters>) => void;
  onLocationSelect?: (locationId: string, memberId?: string) => void;
  onNavigate?: (view: string, locationId?: string, memberId?: string) => void;
  currentView?: string;
  selectedLocation?: string | null;
  selectedMember?: string | null;
}

export const MemberLocationMap: React.FC<MemberLocationMapProps> = ({
  // Original props
  member,
  userMatrix,
  userUid,
  userRole,
  className = '',

  // New unified props
  locations = [],
  filters: unifiedFilters,
  onFiltersChange,
  onLocationSelect,
  onNavigate,
  currentView = 'member_location',
  selectedLocation: propSelectedLocation,
  selectedMember: propSelectedMember,
}) => {
  // Local state
  const [selectedLocation, setSelectedLocation] = useState<MemberLocationDetail | null>(null);
  const [editingLocation, setEditingLocation] = useState<MemberLocationDetail | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState<MapSearchFilters>({
    showLiving: true,
    showDeceased: true,
    showVerified: true,
    showUnverified: true,
  });

  // Use provided filters or fall back to defaults
  const effectiveFilters = unifiedFilters || {
    showLiving: true,
    showDeceased: true,
    showVerified: true,
    showUnverified: true,
    searchTerm: '',
    branchId: undefined,
    generation: undefined,
  };

  // Handle location selection with navigation
  const handleLocationSelect = useCallback((locationId: string, memberId?: string) => {
    setSelectedLocation(locationId as any);
    if (onLocationSelect) {
      onLocationSelect(locationId, memberId);
    }
  }, [onLocationSelect]);

  // Handle navigation to other views
  const handleNavigate = useCallback((view: string, locationId?: string, memberId?: string) => {
    if (onNavigate) {
      onNavigate(view, locationId, memberId);
    }
  }, [onNavigate]);

  // Handle filter changes
  const handleFilterChange = useCallback((newFilters: Partial<MapSearchFilters>) => {
    const updatedFilters = { ...filters, ...newFilters };
    setFilters(updatedFilters);

    if (onFiltersChange) {
      // Convert MapSearchFilters to UnifiedSearchFilters
      const unifiedFilters: Partial<UnifiedSearchFilters> = {
        searchTerm: updatedFilters.searchTerm,
        showLiving: updatedFilters.showLiving,
        showDeceased: updatedFilters.showDeceased,
        showVerified: updatedFilters.showVerified,
        showUnverified: updatedFilters.showUnverified,
        branchId: updatedFilters.branchId,
        generation: updatedFilters.generation,
      };
      onFiltersChange(unifiedFilters);
    }
  }, [filters, onFiltersChange]);

  // Mock data for fallback
  const mockLocations: Array<UnifiedLocation | MemberLocationDetail> = [
    {
      id: 'loc1',
      title: 'Nguyễn Văn A',
      layer: 'thanh_vien' as any,
      locationType: 'gravesite',
      branchId: 'main',
      areaLabel: '第一世',
      generation: 1,
      address: 'Nghĩa trang Liễu Giai',
      description: 'Nơi an nghỉ của ông',
      privacy: 'family' as any,
      linkedUnitUid: 'member1',
      linkedPersonName: 'Nguyễn Văn A',
      isSamplePlaceholder: false,
      coordinates: {
        lat: 21.0278,
        lng: 105.8342,
        precision: 'high' as any
      },
      lastMileDirection: 'Bắc',
      verificationStatus: 'verified',
      type: 'gravesite',
      memberInfo: {
        uid: 'member1',
        name: 'Nguyễn Văn A',
        generation: 1,
        generationLabel: '第一世',
        branchId: 'main',
        branchName: 'Chi chính',
        gender: 'male' as const,
        deceased: true,
      },
    },
    {
      id: 'loc2',
      title: 'Nguyễn Thị B',
      layer: 'thanh_vien' as any,
      locationType: 'residence',
      branchId: 'main',
      areaLabel: '第二世',
      generation: 2,
      address: '123 Đường Giải Phóng, Hà Nội',
      description: 'Nơi đang sinh sống',
      privacy: 'public' as any,
      linkedUnitUid: 'member2',
      linkedPersonName: 'Nguyễn Thị B',
      isSamplePlaceholder: false,
      coordinates: {
        lat: 21.0285,
        lng: 105.8402,
        precision: 'high' as any
      },
      lastMileDirection: 'Đông',
      verificationStatus: 'verified',
      memberInfo: {
        uid: 'member2',
        name: 'Nguyễn Thị B',
        generation: 2,
        generationLabel: '第二世',
        branchId: 'main',
        branchName: 'Chi chính',
        gender: 'female' as const,
        deceased: false,
      },
    },
  ];

  // Use provided locations or generate mock data
  const displayLocations = locations.length > 0 ? locations : mockLocations;

  const filteredLocations = useMemo(() => {
    const locationsToFilter = locations.length > 0 ? locations : mockLocations;

    return locationsToFilter.filter((location: any) => {
      // Apply search filter
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        const searchFields = [
          location.memberInfo?.name || '',
          location.title || '',
          location.address || '',
          location.provinceName || '',
        ].join(' ').toLowerCase();

        if (!searchFields.includes(term)) {
          return false;
        }
      }

      // Apply visibility filters
      const isDeceased = location.memberInfo?.deceased || false;
      const verificationStatus = location.verificationStatus || 'verified';

      if (filters.showDeceased === false && isDeceased) {
        return false;
      }

      if (filters.showLiving === false && !isDeceased) {
        return false;
      }

      if (filters.showVerified === false && verificationStatus === 'verified') {
        return false;
      }

      if (filters.showUnverified === false && verificationStatus !== 'verified') {
        return false;
      }

      // Apply branch filter
      if (effectiveFilters.branchId && location.branchId !== effectiveFilters.branchId) {
        return false;
      }

      // Apply generation filter
      if (effectiveFilters.generation !== undefined && location.generation !== effectiveFilters.generation) {
        return false;
      }

      return true;
    });
  }, [locations, searchTerm, filters, effectiveFilters]);

  const handleEdit = (location: MemberLocationDetail) => {
    setEditingLocation(location);
    setIsEditorOpen(true);
  };

  const handleSave = (updatedLocation: Partial<MemberLocationDetail>) => {
    // In real implementation, this would call an API
    console.log('Saving location:', updatedLocation);
    setIsEditorOpen(false);
    setEditingLocation(null);
  };

  const handleDelete = (locationId: string) => {
    // In real implementation, this would call an API
    console.log('Deleting location:', locationId);
  };

  return (
    <div className={`bg-gray-50 rounded-lg ${className}`}>
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-3 sm:p-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4">
          <div className="flex flex-col sm:flex-row sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
            <div className="flex items-center space-x-3">
              <div>
                <h2 className="text-lg sm:text-xl font-semibold text-gray-900 flex items-center space-x-2">
                  <MapPin className="w-4 sm:w-5 h-4 sm:h-5" />
                  <span className="truncate">Bản đồ thành viên</span>
                </h2>
                <p className="text-xs sm:text-sm text-gray-600 truncate">
                  {member.generationLabel} - {member.branchName}
                </p>
              </div>

              {/* Navigation controls */}
              <div className="hidden sm:flex items-center space-x-2">
                <button
                  onClick={() => handleNavigate('geographic_map')}
                  className="flex items-center space-x-1 px-2 sm:px-3 py-1.5 text-xs sm:text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors whitespace-nowrap"
                  title="Xem bản đồ địa lý"
                >
                  <Navigation className="w-3 h-3" />
                  <span className="hidden sm:inline">Bản đồ địa lý</span>
                  <span className="sm:hidden">Địa lý</span>
                </button>
              </div>
            </div>
          </div>

          {userMatrix.canEditLocations && (
            <button
              onClick={() => setIsEditorOpen(true)}
              className="flex items-center space-x-2 px-3 sm:px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm sm:text-base whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Thêm địa điểm</span>
              <span className="sm:hidden">Thêm</span>
            </button>
          )}
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
          <div className="flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm kiếm thành viên..."
              className="w-full pl-10 pr-3 sm:pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            />
          </div>

          <div className="flex items-start sm:items-center space-y-2 sm:space-y-0 sm:space-x-2">
            <Filter className="w-4 h-4 text-gray-600 flex-shrink-0" />
            <div className="flex space-x-2 sm:space-x-0 sm:flex-col sm:space-y-1 sm:items-start">
              <label className="flex items-center space-x-2 text-xs sm:text-sm">
                <input
                  type="checkbox"
                  checked={filters.showLiving}
                  onChange={(e) => setFilters(prev => ({ ...prev, showLiving: e.target.checked }))}
                  className="rounded"
                />
                <span className="whitespace-nowrap">Người sống</span>
              </label>
              <label className="flex items-center space-x-2 text-xs sm:text-sm">
                <input
                  type="checkbox"
                  checked={filters.showDeceased}
                  onChange={(e) => setFilters(prev => ({ ...prev, showDeceased: e.target.checked }))}
                  className="rounded"
                />
                <span className="whitespace-nowrap">Người mất</span>
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Map View */}
      <div className="relative h-64 sm:h-96 bg-gray-100">
        {/* Mock map container - in real implementation, this would be a map library */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center text-gray-500 p-4">
            <MapPin className="w-8 sm:w-12 h-8 sm:h-12 mx-auto mb-2" />
            <p className="text-xs sm:text-sm">Hiển thị bản đồ với tất cả địa điểm</p>
            <p className="text-xs sm:text-sm">({filteredLocations.length} địa điểm)</p>
          </div>
        </div>

        {/* Map markers - mock representation */}
        {filteredLocations.map((location: any, index: number) => (
          <div
            key={location.id}
            className="absolute cursor-pointer group"
            style={{
              left: `${(index * 30) % 80 + 10}%`,
              top: `${(index * 25) % 60 + 20}%`,
            }}
            onClick={() => setSelectedLocation(location)}
          >
            <div className="relative">
              <div className={`w-3 sm:w-4 h-3 sm:h-4 rounded-full border-2 border-white shadow-lg ${
                location.memberInfo.deceased
                  ? 'bg-gray-600'
                  : location.verificationStatus === 'verified'
                  ? 'bg-blue-600'
                  : 'bg-yellow-600'
              }`}>
                <div className="absolute inset-0 rounded-full bg-white opacity-0 group-hover:opacity-20 transition-opacity"></div>
              </div>

              {/* Tooltip */}
              <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 hidden group-hover:block z-10">
                <div className="bg-white rounded-lg shadow-lg p-2 min-w-[120px] sm:min-w-[150px]">
                  <p className="text-xs sm:text-sm font-medium truncate">{location.memberInfo.name}</p>
                  <p className="text-xs text-gray-600">
                    {location.locationType === 'gravesite' ? 'Mộ phần' : 'Nơi ở'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Location List */}
      <div className="p-3 sm:p-4 space-y-3 sm:space-y-4 max-h-64 sm:max-h-96 overflow-y-auto">
        <h3 className="text-base sm:text-lg font-semibold text-gray-900 flex items-center space-x-2">
          <MapPin className="w-4 sm:w-5 h-4 sm:h-5" />
          <span className="truncate">Danh sách địa điểm</span>
          <span className="text-xs sm:text-sm text-gray-500 ml-auto">({filteredLocations.length})</span>
        </h3>

        {filteredLocations.length === 0 ? (
          <div className="text-center py-6 sm:py-8 text-gray-500">
            <Users className="w-6 sm:w-8 h-6 sm:h-8 mx-auto mb-2" />
            <p className="text-xs sm:text-sm">Không tìm thấy địa điểm nào</p>
          </div>
        ) : (
          filteredLocations.map((location: any) => (
            <MemberLocationCard
              key={location.id}
              member={member}
              location={location}
              userRole={userRole}
              userUid={userUid}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onViewDetails={(loc) => console.log('View details:', loc)}
              isSelected={propSelectedLocation === location.id}
              onSelect={() => handleLocationSelect(location.id, location.linkedUnitUid)}
            />
          ))
        )}
      </div>

      {/* Editor Modal */}
      <MemberLocationEditor
        member={member}
        location={editingLocation || undefined}
        isOpen={isEditorOpen}
        onClose={() => {
          setIsEditorOpen(false);
          setEditingLocation(null);
        }}
        onSave={handleSave}
        userRole={userRole}
        userUid={userUid}
      />
    </div>
  );
};