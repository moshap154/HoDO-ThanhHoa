import React from 'react';
import type { ClanUnit, RoleId } from '../../types/genealogy';
import { IdentityTab } from './IdentityTab';
import { BioTab } from './BioTab';
import { RelativesTab } from './RelativesTab';
import { LegacyTab } from './LegacyTab';
import { MediaTab } from './MediaTab';
import { SettingsTab } from './SettingsTab';
import { MemberLocationMap } from '../map/MemberLocationMap';
import { createMapAccessControlMatrix } from '../../utils/mapMember';

interface ProfileTabContainerProps {
  unit: ClanUnit;
  allUnits: ClanUnit[];
  assets: any[]; // Would be HeritageAsset[] in real app
  activeRole: RoleId;
  activeUserName: string;
  activeBranchScope?: string;
  activeTab: 'identity' | 'bio' | 'relatives' | 'legacy' | 'media' | 'locations' | 'settings';
  isEditing?: boolean;
  hasUnsavedChanges?: boolean;
  onStartEdit?: () => void;
  onSave?: () => void;
  onCancel?: () => void;
  onSelectUnit?: (unitUid: string) => void;
  onSelectAsset?: (assetId: string) => void;
  onSelectMedia?: (mediaId: string) => void;
}

export function ProfileTabContainer({
  unit,
  allUnits,
  assets,
  activeRole,
  activeUserName,
  activeBranchScope,
  activeTab,
  isEditing = false,
  hasUnsavedChanges = false,
  onStartEdit,
  onSave,
  onCancel,
  onSelectUnit,
  onSelectAsset,
  onSelectMedia,
}: ProfileTabContainerProps) {
  // Create access control matrix for map features
  const mapAccessControl = createMapAccessControlMatrix(
    activeRole,
    unit.uid,
    // In real implementation, get family UIDs from unit or context
  );

  // Render the active tab component
  const renderActiveTab = () => {
    switch (activeTab) {
      case 'identity':
        return (
          <IdentityTab
            unit={unit}
            activeRole={activeRole}
            activeUserName={activeUserName}
            activeBranchScope={activeBranchScope}
            isEditing={isEditing}
            hasUnsavedChanges={hasUnsavedChanges}
            onStartEdit={onStartEdit}
            onSave={onSave}
            onCancel={onCancel}
          />
        );

      case 'bio':
        return (
          <BioTab
            unit={unit}
            activeRole={activeRole}
            activeUserName={activeUserName}
            isEditing={isEditing}
            hasUnsavedChanges={hasUnsavedChanges}
            onStartEdit={onStartEdit}
            onSave={onSave}
            onCancel={onCancel}
          />
        );

      case 'relatives':
        return (
          <RelativesTab
            unit={unit}
            allUnits={allUnits}
            activeRole={activeRole}
            activeUserName={activeUserName}
            activeBranchScope={activeBranchScope}
            onSelectUnit={onSelectUnit}
          />
        );

      case 'legacy':
        return (
          <LegacyTab
            unit={unit}
            assets={assets}
            activeRole={activeRole}
            activeUserName={activeUserName}
            onSelectAsset={onSelectAsset}
          />
        );

      case 'media':
        return (
          <MediaTab
            unit={unit}
            activeRole={activeRole}
            activeUserName={activeUserName}
            onSelectMedia={onSelectMedia}
          />
        );

      case 'locations':
        return (
          <MemberLocationMap
            member={{
              uid: unit.uid,
              paperId: unit.paperId,
              name: unit.husband.name,
              generation: unit.generation,
              generationLabel: unit.generationLabel,
              branchId: unit.branchId,
              branchName: unit.branchName,
              gender: unit.gender || 'unknown',
              deceased: unit.husband.deceased,
              locations: [], // In real implementation, get from props or API
              primaryLocation: undefined,
              privacy: {
                residence: unit.residencePrivacy || 'public',
                contact: 'public',
                locationSharing: unit.residencePrivacy || 'public',
                dataStatus: unit.dataStatus || 'uncollected',
              },
              lastUpdated: new Date().toISOString(),
              updatedBy: 'system',
            }}
            userMatrix={mapAccessControl}
            userUid={unit.uid}
            userRole={activeRole}
          />
        );

      case 'settings':
        return (
          <SettingsTab
            unit={unit}
            activeRole={activeRole}
            activeUserName={activeUserName}
            onUpdatePrivacySettings={() => {}}
            onUpdateNotificationSettings={() => {}}
            onUpdateProfileVisibility={() => {}}
          />
        );

      default:
        return (
          <div className="text-center py-12">
            <p className="text-stone-600 dark:text-stone-400">
              Tab không tồn tại
            </p>
          </div>
        );
    }
  };

  return (
    <div className="flex-1 overflow-y-auto">
      {renderActiveTab()}
    </div>
  );
}