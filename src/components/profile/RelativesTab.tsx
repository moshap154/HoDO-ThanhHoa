import React from 'react';
import type { ClanUnit, RoleId } from '../../types/genealogy';
import { getAncestors, getDescendants } from '../../utils/genealogyParser';
import { formatPersonDisplayName } from '../../utils/genealogyParser';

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
  // Calculate relatives
  const ancestors = getAncestors([unit], unit.uid);
  const descendants = getDescendants([unit], unit.uid);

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

  return (
    <div className="space-y-8">
      <div className="border-b border-stone-200 dark:border-stone-800 pb-4">
        <h2 className="font-serif-display text-xl font-semibold text-stone-950 dark:text-stone-50">
          Quan hệ gia đình
        </h2>
        <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
          Khám phá cây gia phả và các mối quan hệ
        </p>
      </div>

      {/* Family Tree Overview */}
      <div className="bg-stone-50 dark:bg-stone-800/50 rounded-lg p-6">
        <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50 mb-4">
          Tổng quan quan hệ
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="text-center p-4 bg-white dark:bg-stone-800 rounded-lg">
            <div className="text-2xl font-bold text-[#059669]">{ancestors.length}</div>
            <div className="text-sm text-stone-600 dark:text-stone-400">Tổ tiên</div>
          </div>
          <div className="text-center p-4 bg-white dark:bg-stone-800 rounded-lg">
            <div className="text-2xl font-bold text-[#059669]">{descendants.length}</div>
            <div className="text-sm text-stone-600 dark:text-stone-400">Hậu duệ</div>
          </div>
          <div className="text-center p-4 bg-white dark:bg-stone-800 rounded-lg">
            <div className="text-2xl font-bold text-[#059669]">{directChildren.length}</div>
            <div className="text-sm text-stone-600 dark:text-stone-400">Con trực hệ</div>
          </div>
        </div>
      </div>

      {/* Parents & Siblings */}
      {(ancestors.length > 0 || siblings.length > 0) && (
        <div className="space-y-4">
          <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50">
            Thân hệ trước
          </h3>

          {ancestors.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-stone-700 dark:text-stone-300">
                Tổ tiên
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {ancestors.slice(0, 10).map((ancestor) => (
                  <RelativeCard
                    key={ancestor.uid}
                    unit={ancestor}
                    relation={ancestor.generation < unit.generation ? 'Tổ tiên' : 'Người lớn tuổi'}
                    onSelectUnit={onSelectUnit}
                  />
                ))}
                {ancestors.length > 10 && (
                  <div className="flex items-center justify-center p-4 bg-stone-100 dark:bg-stone-800 rounded-lg text-sm text-stone-600 dark:text-stone-400">
                    +{ancestors.length - 10} tổ tiên khác
                  </div>
                )}
              </div>
            </div>
          )}

          {siblings.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-stone-700 dark:text-stone-300">
                Anh chị em
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {siblings.map((sibling) => (
                  <RelativeCard
                    key={sibling.uid}
                    unit={sibling}
                    relation="Anh chị em"
                    onSelectUnit={onSelectUnit}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Spouse */}
      {unit.wives && unit.wives.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50">
            Vợ
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {unit.wives.map((wife, index) => (
              <div key={index} className="bg-white dark:bg-stone-800 rounded-lg p-4 border border-stone-200 dark:border-stone-700">
                <div className="flex items-center gap-3">
                  {(wife.contactChannels as any)?.photoUrl ? (
                    <img
                      src={(wife.contactChannels as any).photoUrl}
                      alt={formatPersonDisplayName(wife.title, wife.name)}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-stone-100 dark:bg-stone-700 flex items-center justify-center text-sm font-bold text-stone-600 dark:text-stone-400">
                      {formatPersonDisplayName(wife.title, wife.name).charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <h4 className="font-medium text-stone-950 dark:text-stone-50">
                      {formatPersonDisplayName(wife.title, wife.name)}
                    </h4>
                    <p className="text-sm text-stone-600 dark:text-stone-400">
                      Vợ của {formatPersonDisplayName(unit.husband.title, unit.husband.name)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Children */}
      {directChildren.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50">
            Con
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {directChildren.map((child) => (
              <RelativeCard
                key={child.uid}
                unit={child}
                relation="Con"
                onSelectUnit={onSelectUnit}
              />
            ))}
          </div>
        </div>
      )}

      {/* Daughters */}
      {unit.daughters && unit.daughters.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50">
            Con gái
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {unit.daughters.map((daughter, index) => (
              <div
                key={index}
                className="bg-white dark:bg-stone-800 rounded-lg p-4 border border-stone-200 dark:border-stone-700 cursor-pointer hover:bg-stone-50 dark:hover:bg-stone-700 transition-colors"
                onClick={() => onSelectUnit?.(unit.uid)} // Navigate to parent to view daughter
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-stone-100 dark:bg-stone-700 flex items-center justify-center text-sm font-bold text-stone-600 dark:text-stone-400">
                    {formatPersonDisplayName(daughter.title, daughter.name).charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="font-medium text-stone-950 dark:text-stone-50">
                      {formatPersonDisplayName(daughter.title, daughter.name)}
                    </h4>
                    <p className="text-sm text-stone-600 dark:text-stone-400">
                      Con của {formatPersonDisplayName(unit.husband.title, unit.husband.name)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Descendants */}
      {descendants.filter(d => d.uid !== unit.uid && !directChildren.includes(d)).length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50">
            Hậu duệ
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {descendants
              .filter(d => d.uid !== unit.uid && !directChildren.includes(d))
              .slice(0, 10)
              .map((descendant) => (
                <RelativeCard
                  key={descendant.uid}
                  unit={descendant}
                  relation={descendant.generation > unit.generation ? 'Hậu duệ' : 'Người nhỏ tuổi'}
                  onSelectUnit={onSelectUnit}
                />
              ))}
            {descendants.filter(d => d.uid !== unit.uid && !directChildren.includes(d)).length > 10 && (
              <div className="flex items-center justify-center p-4 bg-stone-100 dark:bg-stone-800 rounded-lg text-sm text-stone-600 dark:text-stone-400">
                +{descendants.filter(d => d.uid !== unit.uid && !directChildren.includes(d)).length - 10} hậu duệ khác
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

interface RelativeCardProps {
  unit: ClanUnit;
  relation: string;
  onSelectUnit?: (unitUid: string) => void;
}

function RelativeCard({ unit, relation, onSelectUnit }: RelativeCardProps) {
  return (
    <div
      className="bg-white dark:bg-stone-800 rounded-lg p-4 border border-stone-200 dark:border-stone-700 cursor-pointer hover:bg-stone-50 dark:hover:bg-stone-700 transition-colors"
      onClick={() => onSelectUnit?.(unit.uid)}
    >
      <div className="flex items-center gap-3">
        {(unit.husband as any).portraitUrl ? (
          <img
            src={(unit.husband as any).portraitUrl}
            alt={formatPersonDisplayName(unit.husband.title, unit.husband.name)}
            className="w-12 h-12 rounded-full object-cover"
          />
        ) : (
          <div className="w-12 h-12 rounded-full bg-stone-100 dark:bg-stone-700 flex items-center justify-center text-sm font-bold text-stone-600 dark:text-stone-400">
            {formatPersonDisplayName(unit.husband.title, unit.husband.name).charAt(0).toUpperCase()}
          </div>
        )}
        <div className="flex-1">
          <h4 className="font-medium text-stone-950 dark:text-stone-50">
            {formatPersonDisplayName(unit.husband.title, unit.husband.name)}
          </h4>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-xs px-2 py-1 bg-stone-100 dark:bg-stone-700 text-stone-600 dark:text-stone-400 rounded">
              {relation}
            </span>
            <span className="text-xs text-stone-500 dark:text-stone-400">
              Thế hệ {unit.generation}
            </span>
            {unit.branchName && (
              <span className="text-xs text-stone-500 dark:text-stone-400">
                {unit.branchName}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}