import React, { useState, useEffect } from 'react';
import { MapPin, Users, Search, Filter, X, Plus, Edit, Eye } from 'lucide-react';
import {
  MemberLocation,
  MemberLocationDetail,
  MapLocationWithMember,
  MapSearchFilters,
  MapAccessControlMatrix
} from '../../types/mapMember';
import { MemberLocationCard } from './MemberLocationCard';
import { MemberLocationEditor } from './MemberLocationEditor';

interface MemberLocationMapProps {
  member: MemberLocation;
  userMatrix: MapAccessControlMatrix;
  userUid: string;
  userRole: string;
  className?: string;
}

export const MemberLocationMap: React.FC<MemberLocationMapProps> = ({
  member,
  userMatrix,
  userUid,
  userRole,
  className = '',
}) => {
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

  // Mock data - in real implementation, this would come from props or API
  const mockLocations: MapLocationWithMember[] = [
    {
      id: 'loc1',
      title: 'Nguyễn Văn A',
      layer: 'thanh_vien',
      locationType: 'gravesite',
      branchId: 'main',
      branchScope: 'main',
      areaLabel: '第一世',
      generation: 1,
      address: 'Nghĩa trang Liễu Giai',
      description: 'Nơi an nghỉ của ông',
      privacy: 'family',
      linkedUnitUid: 'member1',
      linkedPersonName: 'Nguyễn Văn A',
      isSamplePlaceholder: false,
      lat: 21.0278,
      lng: 105.8342,
      lastMileDirection: 'Bắc',
      verificationStatus: 'verified',
      memberInfo: {
        uid: 'member1',
        name: 'Nguyễn Văn A',
        generation: 1,
        generationLabel: '第一世',
        branchId: 'main',
        branchName: 'Chi chính',
        gender: 'male',
        deceased: true,
      },
    },
    {
      id: 'loc2',
      title: 'Nguyễn Thị B',
      layer: 'thanh_vien',
      locationType: 'residence',
      branchId: 'main',
      branchScope: 'main',
      areaLabel: '第二世',
      generation: 2,
      address: '123 Đường Giải Phóng, Hà Nội',
      description: 'Nơi đang sinh sống',
      privacy: 'public',
      linkedUnitUid: 'member2',
      linkedPersonName: 'Nguyễn Thị B',
      isSamplePlaceholder: false,
      lat: 21.0285,
      lng: 105.8402,
      lastMileDirection: 'Đông',
      verificationStatus: 'verified',
      memberInfo: {
        uid: 'member2',
        name: 'Nguyễn Thị B',
        generation: 2,
        generationLabel: '第二世',
        branchId: 'main',
        branchName: 'Chi chính',
        gender: 'female',
        deceased: false,
      },
    },
  ];

  const filteredLocations = mockLocations.filter(location => {
    // Apply search filter
    if (searchTerm && !location.memberInfo.name.toLowerCase().includes(searchTerm.toLowerCase())) {
      return false;
    }

    // Apply visibility filters
    if (filters.showDeceased === false && location.memberInfo.deceased) {
      return false;
    }

    if (filters.showLiving === false && !location.memberInfo.deceased) {
      return false;
    }

    if (filters.showVerified === false && location.verificationStatus === 'verified') {
      return false;
    }

    if (filters.showUnverified === false && location.verificationStatus !== 'verified') {
      return false;
    }

    return true;
  });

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
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              Bản đồ thành viên dòng họ
            </h2>
            <p className="text-sm text-gray-600">
              {member.generationLabel} - {member.branchName}
            </p>
          </div>

          {userMatrix.canEditLocations && (
            <button
              onClick={() => setIsEditorOpen(true)}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm địa điểm</span>
            </button>
          )}
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm kiếm thành viên..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-gray-600" />
            <div className="flex space-x-2">
              <label className="flex items-center space-x-2 text-sm">
                <input
                  type="checkbox"
                  checked={filters.showLiving}
                  onChange={(e) => setFilters(prev => ({ ...prev, showLiving: e.target.checked }))}
                />
                <span>Người sống</span>
              </label>
              <label className="flex items-center space-x-2 text-sm">
                <input
                  type="checkbox"
                  checked={filters.showDeceased}
                  onChange={(e) => setFilters(prev => ({ ...prev, showDeceased: e.target.checked }))}
                />
                <span>Người mất</span>
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Map View */}
      <div className="relative h-96 bg-gray-100">
        {/* Mock map container - in real implementation, this would be a map library */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center text-gray-500">
            <MapPin className="w-12 h-12 mx-auto mb-2" />
            <p>Hiển thị bản đồ với tất cả địa điểm</p>
            <p className="text-sm">({filteredLocations.length} địa điểm)</p>
          </div>
        </div>

        {/* Map markers - mock representation */}
        {filteredLocations.map((location, index) => (
          <div
            key={location.id}
            className="absolute cursor-pointer group"
            style={{
              left: `${(index * 30) % 80 + 10}%`,
              top: `${(index * 25) % 60 + 20}%`,
            }}
            onClick={() => setSelectedLocation(location.memberInfo.deceased ?
              mockLocations.find(l => l.id === location.id)?.locationDetail || null : null)}
          >
            <div className="relative">
              <div className={`w-4 h-4 rounded-full border-2 border-white shadow-lg ${
                location.memberInfo.deceased
                  ? 'bg-gray-600'
                  : location.verificationStatus === 'verified'
                  ? 'bg-blue-600'
                  : 'bg-yellow-600'
              }`}>
                <div className="absolute inset-0 rounded-full bg-white opacity-0 group-hover:opacity-20 transition-opacity"></div>
              </div>

              {/* Tooltip */}
              <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 hidden group-hover:block">
                <div className="bg-white rounded-lg shadow-lg p-2 min-w-[150px]">
                  <p className="text-sm font-medium">{location.memberInfo.name}</p>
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
      <div className="p-4 space-y-4 max-h-96 overflow-y-auto">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
          <MapPin className="w-5 h-5" />
          <span>Danh sách địa điểm</span>
          <span className="text-sm text-gray-500">({filteredLocations.length})</span>
        </h3>

        {filteredLocations.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Users className="w-8 h-8 mx-auto mb-2" />
            <p>Không tìm thấy địa điểm nào</p>
          </div>
        ) : (
          filteredLocations.map((location) => (
            <MemberLocationCard
              key={location.id}
              member={member}
              location={location.memberInfo.deceased ?
                mockLocations.find(l => l.id === location.id)?.locationDetail || {} as any :
                {} as any}
              userRole={userRole}
              userUid={userUid}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onViewDetails={(loc) => console.log('View details:', loc)}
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