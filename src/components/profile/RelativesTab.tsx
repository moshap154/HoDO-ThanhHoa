import React, { useState } from 'react';
import { User, Users, Crown, Calendar, MapPin, Mail, Phone, Info, Eye } from 'lucide-react';
import type { ClanUnit, RoleId, PersonRecord } from '../../types/genealogy';
import { getAncestors, getDescendants, formatPersonDisplayName } from '../../utils/genealogyParser';
import { ROLE_PERMISSIONS } from '../../utils/rbacAndState';
import { MemberFlashcard } from '../MemberFlashcard';

interface RelativesTabProps {
  unit: ClanUnit;
  allUnits: ClanUnit[];
  activeRole: RoleId;
  activeUserName: string;
  activeBranchScope?: string;
  onSelectUnit?: (unitUid: string) => void;
}

export function RelativesTab({
  unit,
  allUnits,
  activeRole,
  activeUserName,
  activeBranchScope,
  onSelectUnit,
}: RelativesTabProps) {
  const [selectedView, setSelectedView] = useState<'overview' | 'tree' | 'details'>('overview');
  const [showLivingOnly, setShowLivingOnly] = useState(false);
  const [generationFilter, setGenerationFilter] = useState<number | null>(null);
  const [showFlashcard, setShowFlashcard] = useState<{unit: ClanUnit, person?: PersonRecord} | null>(null);

  // Calculate relatives
  const ancestors = getAncestors([unit], unit.uid);
  const descendants = getDescendants([unit], unit.uid);

  // Filter living persons based on permissions
  const canViewLiving = ROLE_PERMISSIONS[activeRole]?.canViewPrivateFields || false;

  // Find siblings (same parent and branch)
  const siblings = allUnits.filter(u =>
    u.uid !== unit.uid &&
    u.parentUid === unit.parentUid &&
    u.branchId === unit.branchId
  );

  // Find direct children (through daughters)
  const directChildren = allUnits.filter(u =>
    u.parentUid === unit.uid
  );

  // Find in-laws (spouses' relatives)
  const inLaws = allUnits.filter(u => {
    if (unit.wives && unit.wives.length > 0) {
      return unit.wives.some(wife =>
        u.parentUid === wife.uid || // Wife's parents
        allUnits.some(ancestor =>
          ancestor.uid === wife.uid && u.parentUid === ancestor.uid // Wife's siblings
        )
      );
    }
    return false;
  });

  // Collateral relatives (same generation, different branch)
  const collateralRelatives = allUnits.filter(u =>
    u.uid !== unit.uid &&
    u.generation === unit.generation &&
    u.branchId !== unit.branchId
  );

  // Filter based on user preferences
  const filteredRelatives = allUnits.filter(u => {
    if (showLivingOnly && u.husband && u.husband.deceased) return false;
    if (generationFilter !== null && u.generation !== generationFilter) return false;
    return true;
  });

  // Create mock person records for units (simplified for demo)
  const createPersonRecord = (unit: ClanUnit): PersonRecord => ({
    personId: unit.uid,
    unitUid: unit.uid,
    paperId: unit.paperId,
    roleInUnit: 'patriarch',
    orderInUnit: 1,
    title: unit.husband.title,
    name: unit.husband.name,
    displayName: formatPersonDisplayName(unit.husband.title, unit.husband.name),
    generation: unit.generation,
    generationLabel: unit.generationLabel,
    branchId: unit.branchId,
    branchName: unit.branchName,
    sheet: unit.sheet,
    deceased: unit.husband.deceased,
    isUnknown: unit.husband.isUnknown,
    isMartyr: unit.isMartyr,
    notes: unit.notes,
    dataStatus: unit.dataStatus,
    lunarDeathDate: unit.lunarDeathDate,
  });

  // Statistics
  const stats = {
    totalRelatives: allUnits.filter(u => u.uid !== unit.uid).length,
    totalGenerations: Math.max(...allUnits.map(u => u.generation)) - Math.min(...allUnits.map(u => u.generation)) + 1,
    totalLiving: canViewLiving ? allUnits.filter(u => u.husband && !u.husband.deceased).length : 0,
    totalBranches: new Set(allUnits.map(u => u.branchId)).size,
  };

  // Handler for flashcard actions
  const handleFlashcardAction = (action: string, unitUid: string) => {
    if (action === 'view') {
      onSelectUnit?.(unitUid);
    }
    // Add more actions as needed: edit, message, map
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-stone-200 dark:border-stone-800 pb-4">
        <h2 className="font-serif-display text-xl font-semibold text-stone-950 dark:text-stone-50 flex items-center gap-2">
          <Users className="w-5 h-5" />
          Quan hệ gia đình
        </h2>
        <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
          Khám phá cây gia phả và các mối quan hệ huyết thống
        </p>
      </div>

      {/* View Tabs */}
      <div className="flex gap-2 border-b border-stone-200 dark:border-stone-800">
        <button
          onClick={() => setSelectedView('overview')}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            selectedView === 'overview'
              ? 'text-purple-600 border-b-2 border-purple-600'
              : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-300'
          }`}
        >
          Tổng quan
        </button>
        <button
          onClick={() => setSelectedView('tree')}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            selectedView === 'tree'
              ? 'text-purple-600 border-b-2 border-purple-600'
              : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-300'
          }`}
        >
          Cây gia phả
        </button>
        <button
          onClick={() => setSelectedView('details')}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            selectedView === 'details'
              ? 'text-purple-600 border-b-2 border-purple-600'
              : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-300'
          }`}
        >
          Chi tiết
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 items-center justify-between bg-stone-50 dark:bg-stone-800/50 rounded-lg p-4">
        <div className="flex gap-4">
          {canViewLiving && (
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showLivingOnly}
                onChange={(e) => setShowLivingOnly(e.target.checked)}
                className="rounded text-purple-600 focus:ring-purple-500"
              />
              <span className="text-sm text-stone-700 dark:text-stone-300">Chỉ hiển thị người sống</span>
            </label>
          )}
          <div className="flex items-center gap-2">
            <label className="text-sm text-stone-700 dark:text-stone-300">Thế hệ:</label>
            <select
              value={generationFilter || ''}
              onChange={(e) => setGenerationFilter(e.target.value ? parseInt(e.target.value) : null)}
              className="rounded border border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-700 px-3 py-1 text-sm"
            >
              <option value="">Tất cả</option>
              {Array.from(new Set(allUnits.map(u => u.generation))).sort().map(gen => (
                <option key={gen} value={gen}>Thế hệ {gen}</option>
              ))}
            </select>
          </div>
        </div>
        <button
          onClick={() => {
            setShowLivingOnly(false);
            setGenerationFilter(null);
          }}
          className="text-sm text-purple-600 hover:text-purple-700"
        >
          Xóa bộ lọc
        </button>
      </div>

      {selectedView === 'overview' && (
        <div className="space-y-6">
          {/* Statistics Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-purple-100 text-sm">Tổng quan quan hệ</p>
                  <p className="text-2xl font-bold">{stats.totalRelatives}</p>
                </div>
                <Users className="w-8 h-8 opacity-50" />
              </div>
            </div>
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-100 text-sm">Số thế hệ</p>
                  <p className="text-2xl font-bold">{stats.totalGenerations}</p>
                </div>
                <Crown className="w-8 h-8 opacity-50" />
              </div>
            </div>
            <div className="bg-gradient-to-br from-green-500 to-green-600 text-white rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-green-100 text-sm">Chi nhánh</p>
                  <p className="text-2xl font-bold">{stats.totalBranches}</p>
                </div>
                <MapPin className="w-8 h-8 opacity-50" />
              </div>
            </div>
            {canViewLiving && (
              <div className="bg-gradient-to-br from-orange-500 to-orange-600 text-white rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-orange-100 text-sm">Người sống</p>
                    <p className="text-2xl font-bold">{stats.totalLiving}</p>
                  </div>
                  <User className="w-8 h-8 opacity-50" />
                </div>
              </div>
            )}
          </div>

              {/* Family Tree Overview */}
          <div className="bg-stone-50 dark:bg-stone-800/50 rounded-lg p-6">
            <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50 mb-4">
              Tổng quan quan hệ
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="text-center p-4 bg-white dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700">
                <div className="text-2xl font-bold text-purple-600">{ancestors.length}</div>
                <div className="text-sm text-stone-600 dark:text-stone-400">Tổ tiên</div>
              </div>
              <div className="text-center p-4 bg-white dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700">
                <div className="text-2xl font-bold text-blue-600">{descendants.length}</div>
                <div className="text-sm text-stone-600 dark:text-stone-400">Hậu duệ</div>
              </div>
              <div className="text-center p-4 bg-white dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700">
                <div className="text-2xl font-bold text-green-600">{directChildren.length}</div>
                <div className="text-sm text-stone-600 dark:text-stone-400">Con trực hệ</div>
              </div>
            </div>

            {/* Additional Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
              <div className="text-center p-3 bg-white dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700">
                <div className="text-xl font-semibold text-orange-600">{siblings.length}</div>
                <div className="text-xs text-stone-600 dark:text-stone-400">Anh chị em</div>
              </div>
              <div className="text-center p-3 bg-white dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700">
                <div className="text-xl font-semibold text-red-600">{inLaws.length}</div>
                <div className="text-xs text-stone-600 dark:text-stone-400">Họ hàng mới</div>
              </div>
              <div className="text-center p-3 bg-white dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700">
                <div className="text-xl font-semibold text-indigo-600">{collateralRelatives.length}</div>
                <div className="text-xs text-stone-600 dark:text-stone-400">Họ hàng bên</div>
              </div>
            </div>
          </div>

          {/* Direct Relationship Sections */}
          <div className="space-y-6">
            {/* Close Family Members */}
            <div className="bg-white dark:bg-stone-800 rounded-lg p-6 border border-stone-200 dark:border-stone-700">
              <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50 mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-purple-600" />
                Gia đình cận huyết thống
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Parents & Siblings */}
                {(ancestors.length > 0 || siblings.length > 0) && (
                  <div className="space-y-4">
                    <h4 className="text-sm font-medium text-stone-700 dark:text-stone-300">
                      Thân hệ trước
                    </h4>

                    {ancestors.length > 0 && (
                      <div className="space-y-2">
                        <h5 className="text-xs font-medium text-stone-600 dark:text-stone-400">Tổ tiên ({ancestors.length})</h5>
                        <div className="grid grid-cols-1 gap-2 max-h-40 overflow-y-auto">
                          {ancestors.slice(0, 8).map((ancestor) => (
                            <RelativeCard
                              key={ancestor.uid}
                              unit={ancestor}
                              relation={ancestor.generation < unit.generation ? 'Tổ tiên' : 'Người lớn tuổi'}
                              canViewLiving={canViewLiving}
                              onSelectUnit={onSelectUnit}
                              onShowFlashcard={(u) => setShowFlashcard({ unit: u, person: createPersonRecord(u) })}
                            />
                          ))}
                          {ancestors.length > 8 && (
                            <div className="flex items-center justify-center p-2 bg-stone-100 dark:bg-stone-700 rounded text-xs text-stone-600 dark:text-stone-400">
                              +{ancestors.length - 8} tổ tiên khác
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {siblings.length > 0 && (
                      <div className="space-y-2">
                        <h5 className="text-xs font-medium text-stone-600 dark:text-stone-400">Anh chị em ({siblings.length})</h5>
                        <div className="grid grid-cols-1 gap-2">
                          {siblings.map((sibling) => (
                            <RelativeCard
                              key={sibling.uid}
                              unit={sibling}
                              relation="Anh chị em"
                              canViewLiving={canViewLiving}
                              onSelectUnit={onSelectUnit}
                              onShowFlashcard={(u) => setShowFlashcard({ unit: u, person: createPersonRecord(u) })}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Spouse & Children */}
                <div className="space-y-4">
                  {(unit.wives && unit.wives.length > 0) && (
                    <div className="space-y-2">
                      <h5 className="text-xs font-medium text-stone-600 dark:text-stone-400">Vợ ({unit.wives.length})</h5>
                      <div className="grid grid-cols-1 gap-2">
                        {unit.wives.map((wife, index) => (
                          <div
                            key={index}
                            className="bg-stone-50 dark:bg-stone-700 rounded-lg p-3 border border-stone-200 dark:border-stone-600 cursor-pointer hover:bg-stone-100 dark:hover:bg-stone-600 transition-colors"
                            onClick={() => onSelectUnit?.(unit.uid)}
                          >
                            <div className="flex items-center gap-3">
                              {(wife.contactChannels as any)?.photoUrl ? (
                                <img
                                  src={(wife.contactChannels as any).photoUrl}
                                  alt={formatPersonDisplayName(wife.title, wife.name)}
                                  className="w-10 h-10 rounded-full object-cover"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-full bg-purple-100 dark:bg-purple-900 flex items-center justify-center text-xs font-bold text-purple-600 dark:text-purple-400">
                                  {formatPersonDisplayName(wife.title, wife.name).charAt(0).toUpperCase()}
                                </div>
                              )}
                              <div className="flex-1">
                                <h4 className="font-medium text-stone-950 dark:text-stone-50 text-sm">
                                  {formatPersonDisplayName(wife.title, wife.name)}
                                </h4>
                                <p className="text-xs text-stone-600 dark:text-stone-400">
                                  Vợ của {formatPersonDisplayName(unit.husband.title, unit.husband.name)}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {directChildren.length > 0 && (
                    <div className="space-y-2">
                      <h5 className="text-xs font-medium text-stone-600 dark:text-stone-400">Con trực hệ ({directChildren.length})</h5>
                      <div className="grid grid-cols-1 gap-2">
                        {directChildren.map((child) => (
                          <RelativeCard
                            key={child.uid}
                            unit={child}
                            relation="Con"
                            canViewLiving={canViewLiving}
                            onSelectUnit={onSelectUnit}
                            onShowFlashcard={(u) => setShowFlashcard({ unit: u, person: createPersonRecord(u) })}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Extended Family */}
            {(inLaws.length > 0 || collateralRelatives.length > 0 || descendants.filter(d => d.uid !== unit.uid && !directChildren.includes(d)).length > 0) && (
              <div className="bg-white dark:bg-stone-800 rounded-lg p-6 border border-stone-200 dark:border-stone-700">
                <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50 mb-4 flex items-center gap-2">
                  <Users className="w-5 h-5 text-blue-600" />
                  Gia đình mở rộng
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* In-laws */}
                  {inLaws.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-sm font-medium text-stone-700 dark:text-stone-300 flex items-center gap-2">
                        <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                        Họ hàng mới ({inLaws.length})
                      </h4>
                      <div className="space-y-2">
                        {inLaws.slice(0, 6).map((inLaw) => (
                          <RelativeCard
                            key={inLaw.uid}
                            unit={inLaw}
                            relation="Họ hàng mới"
                            canViewLiving={canViewLiving}
                            onSelectUnit={onSelectUnit}
                            onShowFlashcard={(u) => setShowFlashcard({ unit: u, person: createPersonRecord(u) })}
                          />
                        ))}
                        {inLaws.length > 6 && (
                          <div className="flex items-center justify-center p-2 bg-stone-100 dark:bg-stone-700 rounded text-xs text-stone-600 dark:text-stone-400">
                            +{inLaws.length - 6} khác
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Collateral Relatives */}
                  {collateralRelatives.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-sm font-medium text-stone-700 dark:text-stone-300 flex items-center gap-2">
                        <span className="w-2 h-2 bg-indigo-500 rounded-full"></span>
                        Họ hàng bên ({collateralRelatives.length})
                      </h4>
                      <div className="space-y-2">
                        {collateralRelatives.slice(0, 6).map((relative) => (
                          <RelativeCard
                            key={relative.uid}
                            unit={relative}
                            relation="Họ hàng cùng thế hệ"
                            canViewLiving={canViewLiving}
                            onSelectUnit={onSelectUnit}
                            onShowFlashcard={(u) => setShowFlashcard({ unit: u, person: createPersonRecord(u) })}
                          />
                        ))}
                        {collateralRelatives.length > 6 && (
                          <div className="flex items-center justify-center p-2 bg-stone-100 dark:bg-stone-700 rounded text-xs text-stone-600 dark:text-stone-400">
                            +{collateralRelatives.length - 6} khác
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Descendants */}
                  {descendants.filter(d => d.uid !== unit.uid && !directChildren.includes(d)).length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-sm font-medium text-stone-700 dark:text-stone-300 flex items-center gap-2">
                        <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                        Hậu duệ ({descendants.filter(d => d.uid !== unit.uid && !directChildren.includes(d)).length})
                      </h4>
                      <div className="space-y-2">
                        {descendants
                          .filter(d => d.uid !== unit.uid && !directChildren.includes(d))
                          .slice(0, 6)
                          .map((descendant) => (
                            <RelativeCard
                              key={descendant.uid}
                              unit={descendant}
                              relation="Hậu duệ"
                              canViewLiving={canViewLiving}
                              onSelectUnit={onSelectUnit}
                            />
                          ))}
                        {descendants.filter(d => d.uid !== unit.uid && !directChildren.includes(d)).length > 6 && (
                          <div className="flex items-center justify-center p-2 bg-stone-100 dark:bg-stone-700 rounded text-xs text-stone-600 dark:text-stone-400">
                            +{descendants.filter(d => d.uid !== unit.uid && !directChildren.includes(d)).length - 6} khác
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {selectedView === 'tree' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-stone-800 rounded-lg p-6 border border-stone-200 dark:border-stone-700">
            <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50 mb-4">
              Cây gia phả trực quan
            </h3>
            <div className="text-center py-12 text-stone-500 dark:text-stone-400">
              <Users className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p>Chế độ xem cây gia phả đang được phát triển</p>
              <p className="text-sm mt-2">Sẽ bao gồm: sơ đồ cây tương tác, timeline thế hệ, và mối quan hệ họ hàng</p>
            </div>
          </div>
        </div>
      )}

      {selectedView === 'details' && (
        <div className="space-y-4">
          {/* Generation Overview */}
          <div className="bg-white dark:bg-stone-800 rounded-lg p-6 border border-stone-200 dark:border-stone-700">
            <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50 mb-4">
              Tổng quan theo thế hệ
            </h3>

            <div className="space-y-4">
              {Array.from(new Set(allUnits.map(u => u.generation))).sort().map(gen => {
                const genUnits = allUnits.filter(u => u.generation === gen);
                const livingCount = canViewLiving ? genUnits.filter(u => u.husband && !u.husband.deceased).length : 0;

                return (
                  <div key={gen} className="border border-stone-200 dark:border-stone-700 rounded-lg p-4">
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="font-medium text-stone-950 dark:text-stone-50">Thế hệ {gen}</h4>
                      <span className="text-sm text-stone-600 dark:text-stone-400">
                        {genUnits.length} thành viên {canViewLiving && `• ${livingCount} người sống`}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                      {genUnits.slice(0, 6).map(u => (
                        <RelativeCard
                          key={u.uid}
                          unit={u}
                          relation="Thành thế hệ"
                          canViewLiving={canViewLiving}
                          onSelectUnit={onSelectUnit}
                        />
                      ))}
                      {genUnits.length > 6 && (
                        <div className="flex items-center justify-center p-3 bg-stone-100 dark:bg-stone-700 rounded text-sm text-stone-600 dark:text-stone-400">
                          +{genUnits.length - 6} khác
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Branch Overview */}
          <div className="bg-white dark:bg-stone-800 rounded-lg p-6 border border-stone-200 dark:border-stone-700">
            <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50 mb-4">
              Tổng quan theo chi nhánh
            </h3>

            <div className="space-y-4">
              {Array.from(new Set(allUnits.map(u => u.branchId))).map(branchId => {
                const branchUnits = allUnits.filter(u => u.branchId === branchId);
                const branch = branchUnits[0];

                return (
                  <div key={branchId} className="border border-stone-200 dark:border-stone-700 rounded-lg p-4">
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="font-medium text-stone-950 dark:text-stone-50">{branch?.branchName || branchId}</h4>
                      <span className="text-sm text-stone-600 dark:text-stone-400">
                        {branchUnits.length} thành viên
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                      {branchUnits.slice(0, 6).map(u => (
                        <RelativeCard
                          key={u.uid}
                          unit={u}
                          relation={`${branch?.branchName || branchId}`}
                          canViewLiving={canViewLiving}
                          onSelectUnit={onSelectUnit}
                        />
                      ))}
                      {branchUnits.length > 6 && (
                        <div className="flex items-center justify-center p-3 bg-stone-100 dark:bg-stone-700 rounded text-sm text-stone-600 dark:text-stone-400">
                          +{branchUnits.length - 6} khác
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


interface RelativeCardProps {
  unit: ClanUnit;
  relation: string;
  canViewLiving: boolean;
  onSelectUnit?: (unitUid: string) => void;
  onShowFlashcard?: (unit: ClanUnit) => void;
}

function RelativeCard({ unit, relation, canViewLiving, onSelectUnit, onShowFlashcard }: RelativeCardProps) {
  const isLiving = unit.husband && !unit.husband.deceased;
  const generationLabel = unit.generation === 0 ? 'Khởi tổ' :
                          unit.generation === 1 ? 'Cao tổ' :
                          unit.generation === 2 ? 'Tổ' :
                          `Thế ${unit.generation}`;

  return (
    <div
      className="group bg-white dark:bg-stone-800 rounded-lg p-4 border border-stone-200 dark:border-stone-700 hover:shadow-md hover:border-purple-400 transition-all duration-200"
    >
      {/* Name and relation */}
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-stone-900 dark:text-stone-100 truncate">
            {unit.husband.name}
          </h4>
          <p className="text-xs text-stone-600 dark:text-stone-400">
            {generationLabel} · {unit.branchName}
          </p>
        </div>
        <div className="flex items-center gap-2 ml-2">
          {/* Quick flashcard button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onShowFlashcard?.(unit);
            }}
            className="p-1.5 rounded-full hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors"
            title="Xem nhanh"
          >
            <Eye className="w-4 h-4 text-purple-600" />
          </button>
          {/* Original click handler for profile view */}
          {onSelectUnit && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onSelectUnit(unit.uid);
              }}
              className="p-1.5 rounded-full hover:bg-stone-100 dark:hover:bg-stone-700 transition-colors"
              title="Xem hồ sơ"
            >
              <User className="w-4 h-4 text-stone-600" />
            </button>
          )}
        </div>
      </div>
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div className="relative flex-shrink-0">
          {(unit.contactChannels as any)?.photoUrl || unit.portraitUrl ? (
            <img
              src={(unit.contactChannels as any)?.photoUrl || unit.portraitUrl}
              alt={formatPersonDisplayName(unit.husband.title, unit.husband.name)}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-full object-cover ring-2 ring-stone-100 dark:ring-stone-700"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white font-bold text-sm">
              {formatPersonDisplayName(unit.husband.title, unit.husband.name).charAt(0).toUpperCase()}
            </div>
          )}
          {/* Living status indicator */}
          {isLiving && canViewLiving && (
            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white dark:border-stone-800 flex items-center justify-center">
              <div className="w-2 h-2 bg-white rounded-full"></div>
            </div>
          )}
        </div>

        {/* Information */}
        <div className="flex-1 min-w-0">
          {/* Name and basic info */}
          <div>
            <h4 className="font-medium text-stone-950 dark:text-stone-50 truncate">
              {formatPersonDisplayName(unit.husband.title, unit.husband.name)}
            </h4>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">{relation}</p>
          </div>

          {/* Additional info */}
          <div className="mt-2 flex flex-wrap gap-2 items-center">
            <span className="text-xs bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 px-2 py-1 rounded-full">
              {generationLabel}
            </span>
            {unit.branchName && (
              <span className="text-xs bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 px-2 py-1 rounded-full">
                {unit.branchName}
              </span>
            )}
            {unit.husband.deceased && (
              <span className="text-xs bg-stone-100 dark:bg-stone-700 text-stone-600 dark:text-stone-400 px-2 py-1 rounded-full">
                Đã khuất
              </span>
            )}
            {unit.paperId && (
              <span className="text-xs bg-stone-100 dark:bg-stone-700 text-stone-600 dark:text-stone-400 px-2 py-1 rounded-full">
                Sổ: {unit.paperId}
              </span>
            )}
          </div>

          {/* Quick actions */}
          <div className="mt-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            {unit.notes && unit.notes.length > 0 && (
              <span title="Có ghi chú" className="inline-flex">
                <Info className="w-3 h-3 text-stone-400 flex-shrink-0" aria-hidden="true" />
              </span>
            )}
          </div>
        </div>

        {/* Quick view indicator */}
        <div className="opacity-0 group-hover:opacity-100 transition-opacity">
          <svg className="w-4 h-4 text-stone-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </div>
      </div>
    </div>
  );
}