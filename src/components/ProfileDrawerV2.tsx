import React, { useEffect, useMemo } from 'react';
import QRCode from 'qrcode';
import {
  Archive,
  BookOpen,
  Briefcase,
  Calendar,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Lock,
  MapPin,
  PenSquare,
  Plus,
  Printer,
  QrCode,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type {
  AuditLogEntry,
  ClanUnit,
  HeritageAsset,
  MapLocationItem,
  MigrationStage,
  PlacedHallOffering,
  RevisionEntry,
  RoleId,
} from '../types/genealogy';
import type { NavTab } from './Header';
import { LocationQuickPicker } from './LocationQuickPicker';
import {
  formatPersonDisplayName,
  getAncestors,
  getDescendants,
} from '../utils/genealogyParser';
import {
  hasAnyReachableContact,
  resolveDirectChildren,
} from '../utils/notificationWorkflow';
import {
  buildMemberLifeTimeline,
  buildTraditionalProfileHtml,
  canRoleViewByPrivacy,
  getDisplayInitials,
  getMappedAltarSlot,
  getPrivacyLabelVi,
  sanitizeSafeMediaUrl,
} from '../utils/profileDossier';
import {
  computeProfilePriorityChecklist,
  ROLE_PERMISSIONS,
} from '../utils/rbacAndState';
import { useProfileDrawer } from '../hooks/useProfileDrawer';
import { IdentityTab } from './profile/IdentityTab';
import { BioTab } from './profile/BioTab';
import { RelativesTab } from './profile/RelativesTab';
import { LegacyTab } from './profile/LegacyTab';
import { MediaTab } from './profile/MediaTab';
import { SettingsTab } from './profile/SettingsTab';

export type ProfileTabId = 'identity' | 'bio' | 'relatives' | 'legacy' | 'media' | 'settings';
export type ProfileTab = ProfileTabId;

const PROFILE_TABS: Array<{ id: ProfileTabId; num: string; label: string }> = [
  { id: 'identity', num: '1', label: 'Thân nhân' },
  { id: 'relatives', num: '2', label: 'Quan hệ gia đình' },
  { id: 'bio', num: '3', label: 'Tiểu sử cuộc đời' },
  { id: 'legacy', num: '4', label: 'Di sản & Tư liệu' },
  { id: 'media', num: '5', label: 'Hình ảnh – Tư liệu' },
  { id: 'settings', num: '6', label: 'Cài đặt' },
];

interface ProfileDrawerV2Props {
  unit: ClanUnit | null;
  allUnits: ClanUnit[];
  familyName: string;
  activeRole: RoleId;
  activeUserName: string;
  activeBranchScope?: string;
  activeUnitUid?: string;
  auditLogs: AuditLogEntry[];
  assets: HeritageAsset[];
  mapLocations: MapLocationItem[];
  placedOfferings: PlacedHallOffering[];
  revisions?: RevisionEntry[];
  onClose: () => void;
  onSelectUnit: (uid: string) => void;
  onHighlightOnTree?: (uid: string) => void;
  onFocusAncestors: (uid: string) => void;
  onFocusDescendants: (uid: string) => void;
  onOpenProposeEdit: (unit: ClanUnit) => void;
  onOpenProposeChild: (unit: ClanUnit) => void;
  onOpenProposeContact: (unit: ClanUnit) => void;
  onQuickIncense: (unit: ClanUnit) => void;
  onDirectUpdateProfile?: (
    unitUid: string,
    patch: Partial<ClanUnit>,
    summary: string
  ) => void;
  onRestoreRevision?: (revision: RevisionEntry) => void;
  onNavigateTab: (tab: NavTab) => void;
  onOpenUnitOnMap?: (uid: string) => void;
}

export const ProfileDrawerV2: React.FC<ProfileDrawerV2Props> = ({
  unit,
  allUnits,
  familyName,
  activeRole,
  activeUserName,
  activeBranchScope = '',
  activeUnitUid,
  auditLogs,
  assets,
  mapLocations,
  placedOfferings,
  revisions = [],
  onClose,
  onSelectUnit,
  onHighlightOnTree,
  onFocusAncestors,
  onFocusDescendants,
  onOpenProposeEdit,
  onOpenProposeChild,
  onOpenProposeContact,
  onQuickIncense,
  onDirectUpdateProfile,
  onRestoreRevision,
  onNavigateTab,
  onOpenUnitOnMap,
}) => {
  // Use the profile drawer hook
  const {
    activeTab,
    selectedUnit,
    isEditing,
    hasUnsavedChanges,
    editingIdentity,
    setEditingIdentity,
    idForm,
    editingBio,
    setEditingBio,
    bioForm,
    mediaUrlInput,
    mediaFeedback,
    editingProvenance,
    provForm,
    qrDataUrl,
    copiedLink,
    portraitError,
    printPreviewOpen,
    handleTabChange,
    handleSelectUnit,
    startEditing,
    stopEditing,
    markChanges,
    discardChanges,
    handleClose,
    resetForms,
    resetAllStates,
  } = useProfileDrawer();

  // Reset state when unit changes
  useEffect(() => {
    if (unit) {
      resetForms(unit);
      // Generate QR code
      let cancelled = false;
      const shareUrl = `${window.location.origin}/?uid=${encodeURIComponent(unit.uid)}`;
      QRCode.toDataURL(shareUrl, {
        width: 240,
        margin: 1,
        color: { dark: '#1C1917', light: '#FFFFFF' },
      })
        .then((url) => {
          if (!cancelled) {
            // Need to update hook state - would need to expose setter
          }
        })
        .catch(() => {
          if (!cancelled) {
            // Need to update hook state - would need to expose setter
          }
        });

      return () => {
        cancelled = true;
      };
    }
  }, [unit, resetForms]);

  // Update selectedUnit from prop
  useEffect(() => {
    handleSelectUnit(unit);
  }, [unit, handleSelectUnit]);

  // Reset state when unit changes
  useEffect(() => {
    if (unit) {
      resetForms(unit);
      resetAllStates();
      // QR code generation would go here
    }
  }, [unit, resetForms, resetAllStates]);

  const perms = ROLE_PERMISSIONS[activeRole];
  const isGuest = activeRole === 'guest';

  const parent = useMemo(
    () => (unit?.parentUid ? allUnits.find((u) => u.uid === unit.parentUid) : undefined),
    [unit, allUnits]
  );

  const children = useMemo(
    () => (unit ? allUnits.filter((u) => u.parentUid === unit.uid) : []),
    [unit, allUnits]
  );

  const ancestors = useMemo(() => unit ? getAncestors([unit], unit.uid) : [], [unit, allUnits]);
  const descendants = useMemo(() => unit ? getDescendants([unit], unit.uid) : [], [unit, allUnits]);

  // Map tab IDs to match hook
  const tabMap: Record<ProfileTabId, ProfileTabId> = {
    identity: 'identity',
    relatives: 'relatives',
    bio: 'bio',
    legacy: 'legacy',
    media: 'media',
    settings: 'settings',
  };

  // Render active tab
  const renderActiveTab = () => {
    const mappedTab = tabMap[activeTab as ProfileTabId];

    switch (mappedTab) {
      case 'identity':
        return (
          <IdentityTab
            unit={unit!}
            activeRole={activeRole}
            activeUserName={activeUserName}
            activeBranchScope={activeBranchScope}
            isEditing={editingIdentity}
            hasUnsavedChanges={hasUnsavedChanges}
            onStartEdit={() => setEditingIdentity(true)}
            onSave={() => {
              // Handle save logic
              setEditingIdentity(false);
            }}
            onCancel={() => setEditingIdentity(false)}
          />
        );

      case 'bio':
        return (
          <BioTab
            unit={unit!}
            activeRole={activeRole}
            activeUserName={activeUserName}
            isEditing={editingBio}
            hasUnsavedChanges={hasUnsavedChanges}
            onStartEdit={() => setEditingBio(true)}
            onSave={() => {
              // Handle save logic
              setEditingBio(false);
            }}
            onCancel={() => setEditingBio(false)}
          />
        );

      case 'relatives':
        return (
          <RelativesTab
            unit={unit!}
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
            unit={unit!}
            assets={assets}
            activeRole={activeRole}
            activeUserName={activeUserName}
            onSelectAsset={() => {}}
          />
        );

      case 'media':
        return (
          <MediaTab
            unit={unit!}
            activeRole={activeRole}
            activeUserName={activeUserName}
            onSelectMedia={() => {}}
          />
        );

      case 'settings':
        return (
          <SettingsTab
            unit={unit!}
            activeRole={activeRole}
            activeUserName={activeUserName}
            onUpdatePrivacySettings={() => {}}
            onUpdateNotificationSettings={() => {}}
            onUpdateProfileVisibility={() => {}}
          />
        );

      default:
        return null;
    }
  };

  if (!unit) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black bg-opacity-50">
      <div className="absolute inset-y-0 right-0 max-w-full flex">
        <div className="relative w-screen max-w-4xl">
          {/* Header */}
          <div className="h-16 bg-white dark:bg-stone-900 border-b border-stone-200 dark:border-stone-800 px-6 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-stone-900 dark:text-stone-50">
              Hồ sơ cá nhân
            </h2>
            <button
              onClick={handleClose}
              className="p-2 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-md"
            >
              <X className="w-5 h-5 text-stone-500" />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900">
            {PROFILE_TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tabMap[tab.id as ProfileTabId])}
                className={`px-4 py-3 text-sm font-medium border-b-2 border-transparent transition-colors ${
                  activeTab === tab.id
                    ? 'text-[#059669] border-[#059669] bg-white dark:bg-stone-800'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-50 hover:bg-stone-100 dark:hover:bg-stone-800'
                }`}
              >
                <span className="mr-2">{tab.num}</span>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            {renderActiveTab()}
          </div>
        </div>
      </div>
    </div>
  );
};