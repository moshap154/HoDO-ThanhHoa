import React, { useMemo } from 'react';
import { Users, MapPin, AlertCircle, Info } from 'lucide-react';
import type { ClanUnit, HallPlacementSlot, RoleId } from '../types/genealogy';
import { createAccessControlMatrix, isFamilyRelated } from '../utils/accessControl';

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

  const connectedSlots = useMemo(() => {
    return slots.filter(slot => {
      if (!slot.linkedUnitUid) return false;

      // For admin roles, show all connections
      if (accessControl.canViewGraveCoords) return true;

      // For members, only show connections to family
      if (userUnit) {
        return isFamilyRelated(userUnit, slot.linkedUnitUid, allUnits);
      }

      return false;
    });
  }, [slots, accessControl, userUnit, allUnits]);

  const groupedSlots = useMemo(() => {
    const groups = new Map<string, typeof slots>();

    connectedSlots.forEach(slot => {
      if (!slot.linkedUnitUid) return;

      const unit = allUnits.find(u => u.uid === slot.linkedUnitUid);
      const generation = unit?.generation?.toString() || 'unknown';

      if (!groups.has(generation)) {
        groups.set(generation, []);
      }
      groups.get(generation)!.push(slot);
    });

    return Array.from(groups.entries()).map(([generation, slots]) => ({
      generation,
      slots: slots.sort((a, b) => {
        const aIndex = HALL_PLACEMENT_ORDER.indexOf(a.id);
        const bIndex = HALL_PLACEMENT_ORDER.indexOf(b.id);
        return aIndex - bIndex;
      })
    }));
  }, [connectedSlots, allUnits]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-semibold text-stone-950 dark:text-stone-50 flex items-center gap-2">
            <Users className="w-5 h-5" />
            Liên kết Cây gia phả & Bản đồ
          </h3>
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
            Các vị trí đặt lễ vật được liên kết với thành viên trong gia phả
          </p>
        </div>

        {userUnit && (
          <div className="text-sm">
            <span className="bg-blue-100 dark:bg-blue-900/30 px-3 py-1.5 rounded-full">
              <MapPin className="w-4 h-4 inline mr-1" />
              {userUnit.husband?.name || userUnit.wives[0]?.name || 'N/A'} (Thế hệ {userUnit.generation})
            </span>
          </div>
        )}
      </div>

      {/* Access Info */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
        <div className="flex items-start gap-2">
          <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
          <div className="text-sm">
            <p className="font-medium text-blue-800 dark:text-blue-200">
              Quyền truy cập: {getRoleLabel(userRole)}
            </p>
            <p className="text-blue-700 dark:text-blue-300">
              {accessControl.canViewGraveCoords
                ? 'Bạn có thể xem tất cả các vị trí và liên kết.'
                : 'Chỉ hiển thị các vị trí liên quan đến gia đình bạn.'
              }
            </p>
          </div>
        </div>
      </div>

      {/* Connections */}
      {groupedSlots.length > 0 ? (
        <div className="space-y-4">
          {groupedSlots.map(({ generation, slots }) => {
            const unit = generation !== 'unknown'
              ? allUnits.find(u => u.generation.toString() === generation)
              : null;

            return (
              <div key={generation} className="border border-stone-200 dark:border-stone-800 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                    <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
                      {generation}
                    </span>
                  </div>
                  <h4 className="font-medium text-stone-950 dark:text-stone-50">
                    {unit ? unit.husband?.name || unit.wives[0]?.name || `Thế hệ ${generation}` : `Thế hệ ${generation}`}
                  </h4>
                  {unit && (
                    <span className="text-xs text-stone-500 dark:text-stone-400">
                      {slots.length} vị trí
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {slots.map((slot) => {
                    const unit = slot.linkedUnitUid
                      ? allUnits.find(u => u.uid === slot.linkedUnitUid)
                      : null;

                    return (
                      <button
                        key={slot.id}
                        onClick={() => onSlotClick?.(slot.id)}
                        className="text-left p-3 rounded border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors group"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-stone-950 dark:text-stone-50 text-sm truncate">
                              {slot.shortCode}
                            </div>
                            <div className="text-xs text-stone-600 dark:text-stone-400 mt-1 truncate">
                              {slot.label}
                            </div>
                            {unit && (
                              <div className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                                ← {unit.husband?.name || unit.wives[0]?.name || 'N/A'}
                              </div>
                            )}
                          </div>
                          <MapPin className="w-4 h-4 text-stone-400 group-hover:text-blue-600 flex-shrink-0 mt-0.5" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-8">
          <p className="text-stone-500 dark:text-stone-400">
            Không tìm thấy liên kết với cây gia phả cho các vị trí này.
          </p>
        </div>
      )}

      {/* Legend */}
      <div className="bg-stone-50 dark:bg-stone-800 rounded-lg p-3">
        <h5 className="font-medium text-stone-900 dark:text-stone-100 mb-2 text-sm">
          Chú thích
        </h5>
        <div className="space-y-1 text-xs text-stone-600 dark:text-stone-400">
          <div className="flex items-center gap-2">
            <MapPin className="w-3 h-3 text-blue-500" />
            <span>Vị trí đặt lễ</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
            <span>Thế hệ trong gia phả</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs">←</span>
            <span>Liên kết đến thành viên</span>
          </div>
        </div>
      </div>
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