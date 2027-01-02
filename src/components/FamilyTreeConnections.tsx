import React, { useMemo, useState } from 'react';
import {
  Users,
  MapPin,
  AlertCircle,
  Info,
  TreePine,
  Calendar,
  Search,
  Filter,
  ChevronDown,
  ChevronRight,
  Layers,
  Navigation,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Crown
} from 'lucide-react';
import type { ClanUnit, HallPlacementSlot, RoleId } from '../types/genealogy';
import { createAccessControlMatrix, isFamilyRelated } from '../utils/accessControl';
import { getAncestors, getDescendants } from '../utils/genealogyParser';
import { formatPersonDisplayName } from '../utils/genealogyParser';

interface FamilyTreeConnectionsProps {
  slots: HallPlacementSlot[];
  userRole: RoleId;
  userName: string;
  userUnitUid?: string;
  allUnits: ClanUnit[];
  onSlotClick?: (slotId: string) => void;
  onUnitClick?: (unitUid: string) => void;
}

export function FamilyTreeConnections({
  slots,
  userRole,
  userName,
  userUnitUid,
  allUnits,
  onSlotClick,
  onUnitClick
}: FamilyTreeConnectionsProps) {
  const [selectedGeneration, setSelectedGeneration] = useState<number | null>(null);
  const [selectedBranch, setSelectedBranch] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'tree' | 'list' | 'map'>('tree');
  const [expandedSlots, setExpandedSlots] = useState<Set<string>>(new Set());

  const accessControl = useMemo(() =>
    createAccessControlMatrix(userRole, userName, userUnitUid, allUnits),
    [userRole, userName, userUnitUid, allUnits]
  );

  if (!accessControl.canViewLinkedSlots) {
    return (
      <div className="text-center py-8">
        <div className="inline-flex items-center gap-2 p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
          <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-medium text-amber-800 dark:text-amber-200">
              Không có quyền truy cập thông tin liên kết
            </p>
            <p className="text-sm text-amber-700 dark:text-amber-300">
              Bạn không thể xem liên kết giữa vị trí đặt lễ và cây gia phả
            </p>
          </div>
        </div>
      </div>
    );
  }

  const userUnit = userUnitUid ? allUnits.find(u => u.uid === userUnitUid) : null;

  // Calculate family relationships
  const ancestors = userUnit ? getAncestors(allUnits, userUnit.uid) : [];
  const descendants = userUnit ? getDescendants(allUnits, userUnit.uid) : [];

  // Statistics
  const stats = {
    totalSlots: slots.length,
    occupiedSlots: slots.filter(s => s.occupantUid).length,
    totalUnits: allUnits.length,
    totalGenerations: Math.max(...allUnits.map(u => u.generation)) - Math.min(...allUnits.map(u => u.generation)) + 1,
    totalBranches: new Set(allUnits.map(u => u.branchId)).size,
  };

  // Filter and organize slots by generation and branch
  const groupedSlots = useMemo(() => {
    const groups = new Map<string, typeof slots>();

    slots.forEach(slot => {
      if (slot.occupantUid) {
        const unit = allUnits.find(u => u.uid === slot.occupantUid);
        if (unit) {
          const key = `${unit.branchId}-${unit.generation}`;
          if (!groups.has(key)) {
            groups.set(key, []);
          }
          groups.get(key)?.push(slot);
        }
      }
    });

    return Array.from(groups.entries()).map(([key, slotGroup]) => {
      const [branchId, generation] = key.split('-');
      const branch = allUnits.find(u => u.branchId === branchId);
      return {
        branchId,
        generation: parseInt(generation),
        branchName: branch?.branchName || branchId,
        slots: slotGroup.sort((a, b) => (a.position?.x || 0) - (b.position?.x || 0))
      };
    }).sort((a, b) => a.generation - b.generation);
  }, [slots, allUnits]);

  // Filter based on current selections
  const filteredSlots = useMemo(() => {
    let filtered = [...groupedSlots];

    if (selectedGeneration !== null) {
      filtered = filtered.filter(g => g.generation === selectedGeneration);
    }

    if (selectedBranch !== 'all') {
      filtered = filtered.filter(g => g.branchId === selectedBranch);
    }

    if (searchQuery) {
      filtered = filtered.filter(g =>
        g.branchName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        g.slots.some(s => {
          const unit = allUnits.find(u => u.uid === s.occupantUid);
          return unit && unit.husband?.name.toLowerCase().includes(searchQuery.toLowerCase());
        })
      );
    }

    return filtered;
  }, [groupedSlots, selectedGeneration, selectedBranch, searchQuery, allUnits]);

  // Toggle slot expansion
  const toggleSlotExpansion = (slotId: string) => {
    setExpandedSlots(prev => {
      const next = new Set(prev);
      if (next.has(slotId)) {
        next.delete(slotId);
      } else {
        next.add(slotId);
      }
      return next;
    });
  };
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-stone-200 dark:border-stone-800 pb-4">
        <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
          <TreePine className="w-5 h-5" />
          Kết nối cây gia phả
          {userUnit && (
            <span className="text-sm font-normal text-stone-600 dark:text-stone-400">
              - Từ {formatPersonDisplayName(userUnit.husband.title, userUnit.husband.name)}
            </span>
          )}
        </h3>
        <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
          Khám phá mối liên hệ giữa cây gia phả và vị trí đặt lễ
        </p>
      </div>

      {/* View Tabs */}
      <div className="flex gap-2 border-b border-stone-200 dark:border-stone-800">
        <button
          onClick={() => setViewMode('tree')}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            viewMode === 'tree'
              ? 'text-purple-600 border-b-2 border-purple-600'
              : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-300'
          }`}
        >
          <TreePine className="w-4 h-4 inline mr-1" />
          Cây gia phả
        </button>
        <button
          onClick={() => setViewMode('list')}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            viewMode === 'list'
              ? 'text-purple-600 border-b-2 border-purple-600'
              : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-300'
          }`}
        >
          <Layers className="w-4 h-4 inline mr-1" />
          Danh sách
        </button>
        <button
          onClick={() => setViewMode('map')}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            viewMode === 'map'
              ? 'text-purple-600 border-b-2 border-purple-600'
              : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-300'
          }`}
        >
          <Navigation className="w-4 h-4 inline mr-1" />
          Bản đồ
        </button>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold">{stats.totalSlots}</div>
              <div className="text-xs text-blue-100">Vị trí đặt lễ</div>
            </div>
            <MapPin className="w-8 h-8 opacity-50" />
          </div>
        </div>
        <div className="bg-gradient-to-br from-green-500 to-green-600 text-white rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold">{stats.occupiedSlots}</div>
              <div className="text-xs text-green-100">Đã đặt</div>
            </div>
            <Users className="w-8 h-8 opacity-50" />
          </div>
        </div>
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold">{stats.totalGenerations}</div>
              <div className="text-xs text-purple-100">Thế hệ</div>
            </div>
            <Crown className="w-8 h-8 opacity-50" />
          </div>
        </div>
        <div className="bg-gradient-to-br from-orange-500 to-orange-600 text-white rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold">{stats.totalBranches}</div>
              <div className="text-xs text-orange-100">Chi nhánh</div>
            </div>
            <TreePine className="w-8 h-8 opacity-50" />
          </div>
        </div>
      </div>

      {/* Filter controls */}
      <div className="flex flex-wrap gap-4 items-center bg-stone-50 dark:bg-stone-800/50 rounded-lg p-4">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-stone-600 dark:text-stone-400" />
          <select
            value={selectedGeneration || ''}
            onChange={(e) => setSelectedGeneration(e.target.value ? parseInt(e.target.value) : null)}
            className="border border-stone-300 dark:border-stone-600 rounded px-3 py-1 text-sm bg-white dark:bg-stone-700"
          >
            <option value="">Tất cả thế hệ</option>
            {Array.from(new Set(allUnits.map(u => u.generation))).sort().map(gen => (
              <option key={gen} value={gen}>Thế hệ {gen}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <TreePine className="w-4 h-4 text-stone-600 dark:text-stone-400" />
          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            className="border border-stone-300 dark:border-stone-600 rounded px-3 py-1 text-sm bg-white dark:bg-stone-700"
          >
            <option value="all">Tất cả chi nhánh</option>
            {Array.from(new Set(allUnits.map(u => u.branchId))).map(branchId => {
              const branch = allUnits.find(u => u.branchId === branchId);
              return (
                <option key={branchId} value={branchId}>
                  {branch?.branchName || branchId}
                </option>
              );
            })}
          </select>
        </div>

        <div className="flex items-center gap-2 flex-1 max-w-xs">
          <Search className="w-4 h-4 text-stone-600 dark:text-stone-400" />
          <input
            type="text"
            placeholder="Tìm kiếm họ tên..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="border border-stone-300 dark:border-stone-600 rounded px-3 py-1 text-sm flex-1 bg-white dark:bg-stone-700"
          />
        </div>

        <button
          onClick={() => {
            setSelectedGeneration(null);
            setSelectedBranch('all');
            setSearchQuery('');
          }}
          className="text-sm text-purple-600 hover:text-purple-700 flex items-center gap-1"
        >
          <RotateCcw className="w-4 h-4" />
          Xóa bộ lọc
        </button>
      </div>

      {/* Content based on view mode */}
      {viewMode === 'tree' && (
        <div className="bg-white dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700 p-6">
          <h4 className="font-medium text-stone-900 dark:text-stone-100 mb-4 flex items-center gap-2">
            <TreePine className="w-5 h-5" />
            Cây gia phả và vị trí đặt lễ
          </h4>

          <div className="space-y-6">
            {filteredSlots.map((group, index) => (
              <div key={`${group.branchId}-${group.generation}`} className="border-l-2 border-purple-300 dark:border-purple-600 pl-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 px-3 py-1 rounded-full text-sm">
                    Thế hệ {group.generation}
                  </div>
                  <div className="bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 px-3 py-1 rounded-full text-sm">
                    {group.branchName}
                  </div>
                  <div className="text-sm text-stone-600 dark:text-stone-400 flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    {group.slots.length} vị trí
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {group.slots.map(slot => {
                    const unit = allUnits.find(u => u.uid === slot.occupantUid);
                    return (
                      <div
                        key={slot.id}
                        className="group bg-stone-50 dark:bg-stone-700 rounded-lg p-3 border border-stone-200 dark:border-stone-600 cursor-pointer hover:shadow-md hover:border-purple-400 transition-all duration-200"
                        onClick={() => onSlotClick?.(slot.id)}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-purple-100 dark:bg-purple-900 rounded-full flex items-center justify-center">
                              <MapPin className="w-4 h-4 text-purple-600" />
                            </div>
                            <span className="text-sm font-medium text-stone-900 dark:text-stone-100">
                              Vị trí {slot.position?.x || 0}, {slot.position?.y || 0}
                            </span>
                          </div>
                          {unit && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleSlotExpansion(slot.id);
                              }}
                              className="text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 transition-colors"
                            >
                              {expandedSlots.has(slot.id) ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                            </button>
                          )}
                        </div>

                        {unit && (
                          <>
                            <div className="text-sm text-stone-700 dark:text-stone-300 mb-1 truncate">
                              {formatPersonDisplayName(unit.husband.title, unit.husband.name)}
                            </div>

                            {/* Quick info */}
                            <div className="flex gap-2 mb-2">
                              {unit.paperId && (
                                <span className="text-xs bg-stone-100 dark:bg-stone-600 text-stone-600 dark:text-stone-400 px-2 py-0.5 rounded">
                                  Sổ: {unit.paperId}
                                </span>
                              )}
                              {unit.branchName && (
                                <span className="text-xs bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded">
                                  {unit.branchName}
                                </span>
                              )}
                            </div>

                            {expandedSlots.has(slot.id) && (
                              <div className="text-xs text-stone-600 dark:text-stone-400 mt-2 space-y-1 pt-2 border-t border-stone-200 dark:border-stone-600">
                                <div className="flex items-center gap-1">
                                  <Calendar className="w-3 h-3" />
                                  <span>Cập nhật: {new Date(unit.updatedAt).toLocaleDateString('vi-VN')}</span>
                                </div>
                                {unit.notes && unit.notes.length > 0 && (
                                  <div className="flex items-start gap-1">
                                    <Info className="w-3 h-3 mt-0.5 flex-shrink-0" />
                                    <span>{typeof unit.notes[0] === 'string' ? unit.notes[0] : unit.notes[0]?.content || ''}</span>
                                  </div>
                                )}
                                {unit.husband.deceased && (
                                  <div className="text-orange-600 dark:text-orange-400">
                                    Đã khuất
                                  </div>
                                )}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {filteredSlots.length === 0 && (
            <div className="text-center py-12 text-stone-500 dark:text-stone-400">
              <MapPin className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p className="font-medium">Không tìm thấy kết quả</p>
              <p className="text-sm mt-2">Hãy thử điều chỉnh bộ lọc hoặc tìm kiếm với từ khóa khác</p>
            </div>
          )}
        </div>
      )}

      {viewMode === 'list' && (
        <div className="bg-white dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700 p-6">
          <h4 className="font-medium text-stone-900 dark:text-stone-100 mb-4">
            Danh sách vị trí đặt lễ theo gia phả
          </h4>

          <div className="space-y-4">
            {filteredSlots.map(group => (
              <div key={`${group.branchId}-${group.generation}`} className="border border-stone-200 dark:border-stone-600 rounded-lg overflow-hidden">
                <div className="bg-stone-50 dark:bg-stone-700 px-4 py-3 border-b border-stone-200 dark:border-stone-600">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 px-2 py-1 rounded text-sm">
                        Thế hệ {group.generation}
                      </div>
                      <div className="text-sm font-medium text-stone-900 dark:text-stone-100">
                        {group.branchName}
                      </div>
                    </div>
                    <div className="text-sm text-stone-600 dark:text-stone-400">
                      {group.slots.length} vị trí
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-stone-200 dark:divide-stone-600">
                  {group.slots.map(slot => {
                    const unit = slot.linkedUnitUid
                      ? allUnits.find(u => u.uid === slot.linkedUnitUid)
                      : null;

                    return (
                      <div
                        key={slot.id}
                        className="px-4 py-3 hover:bg-stone-50 dark:hover:bg-stone-700 cursor-pointer transition-colors"
                        onClick={() => onSlotClick?.(slot.id)}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <MapPin className="w-4 h-4 text-purple-600" />
                            <div>
                              <div className="font-medium text-stone-950 dark:text-stone-100">
                                Vị trí {slot.position?.x || 0}, {slot.position?.y || 0}
                              </div>
                              {unit && (
                                <div className="text-sm text-stone-600 dark:text-stone-400">
                                  {formatPersonDisplayName(unit.husband.title, unit.husband.name)}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {unit?.husband?.deceased && (
                              <span className="text-xs text-orange-600 dark:text-orange-400">
                                Đã khuất
                              </span>
                            )}
                            <span className="text-xs text-stone-500 dark:text-stone-400">
                              {unit?.dataStatus === 'verified' ? 'Đã xác minh' : 'Chưa xác minh'}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {viewMode === 'map' && (
        <div className="bg-white dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700 p-6">
          <h4 className="font-medium text-stone-900 dark:text-stone-100 mb-4 flex items-center gap-2">
            <Navigation className="w-5 h-5" />
            Bản đồ kết nối
          </h4>

          <div className="text-center py-12 text-stone-500 dark:text-stone-400">
            <Navigation className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p className="font-medium">Chế độ xem bản đồ đang được phát triển</p>
            <p className="text-sm mt-2">Sẽ bao gồm: bản đồ tương tác, vị trí đặt lễ, và các mối quan hệ địa lý</p>
          </div>
        </div>
      )}

      {/* User relationship summary */}
      {userUnit && (
        <div className="bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-lg p-6 border border-purple-200 dark:border-purple-800">
          <h4 className="font-medium text-stone-900 dark:text-stone-100 mb-4 flex items-center gap-2">
            <Users className="w-5 h-5 text-purple-600" />
            Quan hệ của bạn trong gia phả
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">{ancestors.length}</div>
              <div className="text-sm text-stone-600 dark:text-stone-400">Tổ tiên</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{descendants.length}</div>
              <div className="text-sm text-stone-600 dark:text-stone-400">Hậu duệ</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {ancestors.length + descendants.length + 1}
              </div>
              <div className="text-sm text-stone-600 dark:text-stone-400">Tổng quan hệ</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Helper constant for slot ordering
const HALL_PLACEMENT_ORDER = [
  'slot_khoi_to_bat_huong',
  'slot_cao_cao_to_bat_huong',
  'slot_mam_bong_giua',
  'slot_huong_trai',
  'slot_huong_phai',
  'slot_hoa_trai',
  'slot_hoa_phai',
  'slot_den_trai',
  'slot_den_phai',
  'slot_le_vat_trai',
  'slot_le_vat_phai',
  'slot_sanctuary_left',
  'slot_sanctuary_right',
  'slot_branch_altar_left',
  'slot_branch_altar_right',
  'slot_memorial_tablet_left',
  'slot_memorial_tablet_right',
  'slot_offering_tray_left',
  'slot_offering_tray_right'
];

function getRoleLabel(role: string) {
  const labels: Record<string, string> = {
    guest: 'Khách',
    member: 'Thành viên',
    editor: 'Biên tập viên',
    clan_admin: 'Quản lý họ tộc',
    super_admin: 'Quản trị viên'
  };
  return labels[role] || role;
}