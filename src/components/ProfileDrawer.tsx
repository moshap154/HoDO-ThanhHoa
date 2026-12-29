import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Archive,
  ArrowUpRight,
  Award,
  BookOpen,
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  CircleAlert,
  Copy,
  Crosshair,
  Download,
  ExternalLink,
  Flame,
  GitBranch,
  History,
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
  CareerTimelineEntry,
  ClanUnit,
  FieldPrivacySettings,
  GeoPointInfo,
  HeritageAsset,
  MapLocationItem,
  MigrationStage,
  PlacedHallOffering,
  PrivacyLevel,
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

export type ProfileTabId =
  | 'identity'
  | 'relations'
  | 'biography'
  | 'rituals'
  | 'media'
  | 'verification'
  | 'privacy';

const PROFILE_TABS: Array<{ id: ProfileTabId; num: string; label: string }> = [
  { id: 'identity', num: '1', label: 'Thân nhân' },
  { id: 'relations', num: '2', label: 'Quan hệ gia đình' },
  { id: 'biography', num: '3', label: 'Tiểu sử cuộc đời' },
  { id: 'rituals', num: '4', label: 'Giỗ chạp – Thờ cúng' },
  { id: 'media', num: '5', label: 'Hình ảnh – Tư liệu' },
  { id: 'verification', num: '6', label: 'Xác minh thông tin' },
  { id: 'privacy', num: '7', label: 'Quyền riêng tư' },
];

interface ProfileDrawerProps {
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

export const ProfileDrawer: React.FC<ProfileDrawerProps> = ({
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
  const [activeTab, setActiveTab] = useState<ProfileTabId>('identity');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [portraitError, setPortraitError] = useState(false);
  const [printPreviewOpen, setPrintPreviewOpen] = useState(false);

  // Direct-edit inline states (available only to role with canEditDirect)
  const [editingIdentity, setEditingIdentity] = useState(false);
  const [idForm, setIdForm] = useState({
    courtesyName: '',
    gender: 'male' as 'male' | 'female' | 'unknown',
    solarBirthDate: '',
    lunarBirthDate: '',
    solarDeathDate: '',
    lunarDeathDate: '',
    birthPlace: '',
    occupation: '',
    motherName: '',
    motherSpouseUid: '',
    relationshipType: 'biological' as 'biological' | 'adopted' | 'step',
    marriageStatus: 'married' as 'married' | 'divorced' | 'widowed',
    marriageDate: '',
    hometown: '',
    residenceArea: '',
    residenceHistoryText: '',
    workplaceArea: '',
    workplacePrivacy: 'branch_only' as PrivacyLevel,
    gravesiteNote: '',
    gravesiteStatus: 'unknown' as 'verified' | 'estimated' | 'unknown',
    burialDate: '',
    graveCaretakerName: '',
    tombstoneImageUrl: '',
    residenceCoords: undefined as GeoPointInfo | undefined,
    graveCoords: undefined as GeoPointInfo | undefined,
    birthCoords: undefined as GeoPointInfo | undefined,
    workplaceCoords: undefined as GeoPointInfo | undefined,
    migrationHistory: [] as MigrationStage[],
  });
  const [newMigration, setNewMigration] = useState({
    fromArea: '',
    toArea: '',
    periodLabel: '',
    reason: '',
  });

  const [editingBio, setEditingBio] = useState(false);
  const [bioForm, setBioForm] = useState({
    biography: '',
    achievementsText: '',
    contributionsText: '',
  });
  const [newMilestone, setNewMilestone] = useState({
    period: '',
    title: '',
    location: '',
    note: '',
  });

  const [mediaUrlInput, setMediaUrlInput] = useState('');
  const [mediaFeedback, setMediaFeedback] = useState('');

  const [editingProvenance, setEditingProvenance] = useState(false);
  const [provForm, setProvForm] = useState({
    sourceName: '',
    sourceProvider: '',
    verifiedBy: '',
  });

  // Reset sub-editors & generate QR code when selected member changes
  useEffect(() => {
    setEditingIdentity(false);
    setEditingBio(false);
    setEditingProvenance(false);
    setPortraitError(false);
    setPrintPreviewOpen(false);
    setCopiedLink(false);
    setMediaFeedback('');

    if (!unit) {
      setQrDataUrl('');
      return;
    }

    setIdForm({
      courtesyName: unit.courtesyName || '',
      gender: unit.gender || (unit.isDaughterGroup ? 'female' : 'male'),
      solarBirthDate: unit.solarBirthDate || '',
      lunarBirthDate: unit.lunarBirthDate || '',
      solarDeathDate: unit.solarDeathDate || '',
      lunarDeathDate: unit.lunarDeathDate || '',
      birthPlace: unit.birthPlace || '',
      occupation: unit.occupation || '',
      motherName: unit.motherName || '',
      motherSpouseUid: unit.motherSpouseUid || '',
      relationshipType: unit.relationshipType || 'biological',
      marriageStatus: unit.marriageStatus || 'married',
      marriageDate: unit.marriageDate || '',
      hometown: unit.hometown || '',
      residenceArea: unit.residenceArea || '',
      residenceHistoryText: (unit.residenceHistory || []).join('\n'),
      workplaceArea: unit.workplaceArea || '',
      workplacePrivacy: unit.workplacePrivacy || 'branch_only',
      gravesiteNote: unit.gravesiteNote || '',
      gravesiteStatus: unit.gravesiteStatus || 'unknown',
      burialDate: unit.burialDate || '',
      graveCaretakerName: unit.graveCaretakerName || '',
      tombstoneImageUrl: unit.tombstoneImageUrl || '',
      residenceCoords: unit.residenceCoords,
      graveCoords: unit.graveCoords,
      birthCoords: unit.birthCoords,
      workplaceCoords: unit.workplaceCoords,
      migrationHistory: unit.migrationHistory || [],
    });
    setNewMigration({ fromArea: '', toArea: '', periodLabel: '', reason: '' });

    setBioForm({
      biography: unit.biography || '',
      achievementsText: (unit.achievements || []).join('\n'),
      contributionsText: (unit.clanContributions || []).join('\n'),
    });

    setMediaUrlInput(unit.portraitUrl || '');

    setProvForm({
      sourceName: unit.sourceName || `Phả đồ gốc V1.1 (${unit.sheet})`,
      sourceProvider: unit.sourceProvider || '',
      verifiedBy: unit.verifiedBy || activeUserName,
    });

    let cancelled = false;
    const shareUrl = `${window.location.origin}/?uid=${encodeURIComponent(unit.uid)}`;
    QRCode.toDataURL(shareUrl, {
      width: 240,
      margin: 1,
      color: { dark: '#1C1917', light: '#FFFFFF' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [unit, activeUserName]);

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

  const ancestors = useMemo(
    () => (unit ? getAncestors(allUnits, unit.uid) : []),
    [unit, allUnits]
  );

  const descendantsCount = useMemo(
    () => (unit ? getDescendants(allUnits, unit.uid).length : 0),
    [unit, allUnits]
  );

  const priorityChecklist = useMemo(
    () => (unit ? computeProfilePriorityChecklist(unit, parent, children.length) : []),
    [unit, parent, children.length]
  );

  if (!unit) return null;

  const completedPriorityCount = priorityChecklist.filter((c) => c.completed).length;

  const isFamilyMember = Boolean(
    activeUnitUid &&
      (unit.uid === activeUnitUid ||
        unit.parentUid === activeUnitUid ||
        parent?.uid === activeUnitUid)
  );
  const inSameBranch = Boolean(
    activeBranchScope &&
      (unit.branchId === activeBranchScope ||
        unit.branchName.includes(activeBranchScope))
  );

  const canViewBirthDate = canRoleViewByPrivacy(
    unit.fieldPrivacy?.birthDate || (unit.husband.deceased ? 'clan_members' : 'private'),
    perms.canViewPrivateFields,
    isGuest,
    isFamilyMember,
    inSameBranch
  );
  const canViewResidence = canRoleViewByPrivacy(
    unit.fieldPrivacy?.residence || unit.residencePrivacy,
    perms.canViewPrivateFields,
    isGuest,
    isFamilyMember,
    inSameBranch
  );
  const canViewWorkplace = canRoleViewByPrivacy(
    unit.workplacePrivacy || unit.fieldPrivacy?.career || 'branch_only',
    perms.canViewPrivateFields,
    isGuest,
    isFamilyMember,
    inSameBranch
  );
  const canViewContact = canRoleViewByPrivacy(
    unit.fieldPrivacy?.contact || unit.contactChannels?.contactPrivacy || 'private',
    perms.canViewPrivateFields,
    isGuest,
    isFamilyMember,
    inSameBranch
  );
  const canViewCareer = canRoleViewByPrivacy(
    unit.fieldPrivacy?.career || 'clan_members',
    perms.canViewPrivateFields,
    isGuest,
    isFamilyMember,
    inSameBranch
  );
  const canViewMedia = canRoleViewByPrivacy(
    unit.fieldPrivacy?.media || 'clan_members',
    perms.canViewPrivateFields,
    isGuest,
    isFamilyMember,
    inSameBranch
  );

  const eligibleDirectChildren =
    !unit.isDaughterGroup && (unit.husband.deceased || unit.wives.some((w) => w.deceased))
      ? resolveDirectChildren(allUnits, unit.uid, {
          includeSpousesInLaw: false,
          excludeDeceasedAndUnknown: true,
        })
      : [];

  const hasContactInfo = hasAnyReachableContact(unit.contactChannels);
  const primaryTitle = unit.isDaughterGroup
    ? `Nhóm ${unit.daughters.length} Con Gái (${unit.paperId || unit.uid})`
    : formatPersonDisplayName(unit.husband.title, unit.husband.name);

  const safePortraitUrl = sanitizeSafeMediaUrl(unit.portraitUrl);
  const avatarInitials = getDisplayInitials(unit.husband.name || primaryTitle);
  const profileShareUrl = `${window.location.origin}/?uid=${encodeURIComponent(unit.uid)}`;

  const resolvedMotherSpouse =
    unit.motherSpouseUid && parent
      ? parent.wives.find((w) => w.uid === unit.motherSpouseUid)
      : undefined;

  const motherDisplay = resolvedMotherSpouse
    ? formatPersonDisplayName(resolvedMotherSpouse.title, resolvedMotherSpouse.name)
    : unit.motherName
    ? unit.motherName
    : parent?.wives[0]
    ? formatPersonDisplayName(parent.wives[0].title, parent.wives[0].name)
    : 'Chưa cập nhật';

  const spouseQuickSummary = unit.isDaughterGroup
    ? `${unit.daughters.length} người con gái`
    : unit.wives.length === 0
    ? 'Chưa cập nhật'
    : unit.wives.map((w) => formatPersonDisplayName(w.title, w.name)).join(', ');

  const birthDateQuickSummary = !canViewBirthDate
    ? 'Ẩn theo quyền riêng tư'
    : unit.solarBirthDate || unit.lunarBirthDate
    ? [unit.solarBirthDate ? `DL: ${unit.solarBirthDate}` : '', unit.lunarBirthDate ? `ÂL: ${unit.lunarBirthDate}` : '']
        .filter(Boolean)
        .join(' · ')
    : 'Chưa cập nhật';

  const mappedAltarSlot = getMappedAltarSlot(unit);
  const slotOfferings = placedOfferings.filter((o) => o.slotId === mappedAltarSlot.id);

  const linkedAssets = assets.filter(
    (a) =>
      a.linkedUnitUid === unit.uid ||
      a.linkedUnitUid === unit.parentUid ||
      a.source.includes(unit.sheet)
  );

  const linkedLocations = mapLocations.filter(
    (loc) =>
      loc.linkedUnitUid === unit.uid ||
      loc.branchScope.includes(unit.branchName.split('—')[0].trim()) ||
      loc.layer === 'tu_duong'
  );

  const unitAuditLogs = auditLogs.filter((log) => log.targetUid === unit.uid);

  // Structured vertical life timeline (Sinh, Kết hôn, Sinh con, Công tác, Mất)
  const lifeTimeline = buildMemberLifeTimeline({
    unit,
    children,
    canViewBirthDate,
    canViewCareer,
  });

  const canDirectEdit = Boolean(perms.canEditDirect && onDirectUpdateProfile);

  const handleSaveIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onDirectUpdateProfile) return;
    const residenceHistory = idForm.residenceHistoryText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const safeTombstoneUrl = idForm.tombstoneImageUrl.trim()
      ? sanitizeSafeMediaUrl(idForm.tombstoneImageUrl.trim()) || undefined
      : undefined;
    onDirectUpdateProfile(
      unit.uid,
      {
        courtesyName: idForm.courtesyName.trim() || undefined,
        gender: idForm.gender,
        solarBirthDate: idForm.solarBirthDate.trim() || undefined,
        lunarBirthDate: idForm.lunarBirthDate.trim() || undefined,
        solarDeathDate: idForm.solarDeathDate.trim() || undefined,
        lunarDeathDate: idForm.lunarDeathDate.trim() || undefined,
        birthPlace: idForm.birthPlace.trim() || undefined,
        birthCoords: idForm.birthCoords,
        occupation: idForm.occupation.trim() || undefined,
        motherName: idForm.motherName.trim() || undefined,
        motherSpouseUid: idForm.motherSpouseUid || undefined,
        relationshipType: idForm.relationshipType,
        marriageStatus: idForm.marriageStatus,
        marriageDate: idForm.marriageDate.trim() || undefined,
        hometown: idForm.hometown.trim() || undefined,
        residenceArea: idForm.residenceArea.trim() || undefined,
        residenceHistory,
        workplaceArea: idForm.workplaceArea.trim() || undefined,
        workplaceCoords: idForm.workplaceCoords,
        workplacePrivacy: idForm.workplacePrivacy,
        gravesiteNote: idForm.gravesiteNote.trim() || undefined,
        gravesiteStatus: idForm.gravesiteStatus,
        burialDate: idForm.burialDate.trim() || undefined,
        graveCaretakerName: idForm.graveCaretakerName.trim() || undefined,
        tombstoneImageUrl: safeTombstoneUrl,
        residenceCoords: idForm.residenceCoords,
        graveCoords: idForm.graveCoords,
        migrationHistory: idForm.migrationHistory,
      },
      `Cập nhật trực tiếp thân nhân, quê quán, di cư & mộ phần cho ${primaryTitle}`
    );
    setEditingIdentity(false);
  };

  const handleSaveBio = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onDirectUpdateProfile) return;
    const achievements = bioForm.achievementsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const clanContributions = bioForm.contributionsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    onDirectUpdateProfile(
      unit.uid,
      {
        biography: bioForm.biography.trim() || undefined,
        achievements,
        clanContributions,
      },
      `Cập nhật tiểu sử & đóng góp dòng họ cho ${primaryTitle}`
    );
    setEditingBio(false);
  };

  const handleAddCareerMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onDirectUpdateProfile || !newMilestone.period.trim() || !newMilestone.title.trim()) return;
    const nextItem: CareerTimelineEntry = {
      id: `ct_${Date.now()}`,
      period: newMilestone.period.trim(),
      title: newMilestone.title.trim(),
      location: newMilestone.location.trim() || undefined,
      note: newMilestone.note.trim() || undefined,
    };
    const nextTimeline = [...(unit.careerTimeline || []), nextItem];
    onDirectUpdateProfile(
      unit.uid,
      { careerTimeline: nextTimeline },
      `Thêm mốc dòng thời gian "${nextItem.title}" (${nextItem.period}) cho ${primaryTitle}`
    );
    setNewMilestone({ period: '', title: '', location: '', note: '' });
  };

  const handleRemoveCareerMilestone = (id: string) => {
    if (!onDirectUpdateProfile) return;
    const nextTimeline = (unit.careerTimeline || []).filter((c) => c.id !== id);
    onDirectUpdateProfile(
      unit.uid,
      { careerTimeline: nextTimeline },
      `Xóa mốc công tác khỏi tiểu sử của ${primaryTitle}`
    );
  };

  const handleSavePortraitUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onDirectUpdateProfile) return;
    const trimmed = mediaUrlInput.trim();
    if (!trimmed) {
      onDirectUpdateProfile(
        unit.uid,
        { portraitUrl: undefined },
        `Gỡ ảnh chân dung của ${primaryTitle}`
      );
      setPortraitError(false);
      setMediaFeedback('Đã gỡ ảnh chân dung.');
      return;
    }
    const safe = sanitizeSafeMediaUrl(trimmed);
    if (!safe) {
      setMediaFeedback('URL ảnh không hợp lệ. Chỉ chấp nhận https://, http:// hoặc ảnh Base64.');
      return;
    }
    onDirectUpdateProfile(
      unit.uid,
      { portraitUrl: safe },
      `Cập nhật ảnh chân dung cho ${primaryTitle}`
    );
    setPortraitError(false);
    setMediaFeedback('Đã lưu ảnh chân dung vào hồ sơ.');
  };

  const handleUploadPortraitFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onDirectUpdateProfile) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setMediaFeedback('Chỉ hỗ trợ ảnh định dạng PNG, JPEG hoặc WebP.');
      return;
    }
    if (file.size > 400 * 1024) {
      setMediaFeedback('Ảnh tải lên vượt quá 400KB. Vui lòng chọn ảnh nhẹ hơn để bảo toàn bộ nhớ offline.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const safe = sanitizeSafeMediaUrl(result);
      if (safe) {
        setMediaUrlInput(safe);
        onDirectUpdateProfile(
          unit.uid,
          { portraitUrl: safe },
          `Tải lên ảnh chân dung mới cho ${primaryTitle}`
        );
        setPortraitError(false);
        setMediaFeedback('Đã lưu ảnh chân dung từ thiết bị.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProvenance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onDirectUpdateProfile) return;
    onDirectUpdateProfile(
      unit.uid,
      {
        sourceName: provForm.sourceName.trim() || undefined,
        sourceProvider: provForm.sourceProvider.trim() || undefined,
        verifiedBy: provForm.verifiedBy.trim() || activeUserName,
        verifiedAt: new Date().toISOString(),
        dataStatus: 'verified',
      },
      `Cập nhật nguồn cung cấp & xác minh hồ sơ cho ${primaryTitle}`
    );
    setEditingProvenance(false);
  };

  const handleUpdateFieldPrivacy = (
    fieldKey: keyof FieldPrivacySettings,
    value: PrivacyLevel
  ) => {
    if (!onDirectUpdateProfile) return;
    const currentPrivacy: FieldPrivacySettings = unit.fieldPrivacy || {
      birthDate: unit.husband.deceased ? 'clan_members' : 'private',
      contact: unit.contactChannels?.contactPrivacy || 'private',
      residence: unit.residencePrivacy || 'private',
      career: 'clan_members',
      media: 'clan_members',
    };
    const nextPrivacy: FieldPrivacySettings = {
      ...currentPrivacy,
      [fieldKey]: value,
    };
    onDirectUpdateProfile(
      unit.uid,
      {
        fieldPrivacy: nextPrivacy,
        ...(fieldKey === 'residence' ? { residencePrivacy: value } : {}),
        ...(fieldKey === 'contact' && unit.contactChannels
          ? { contactChannels: { ...unit.contactChannels, contactPrivacy: value } }
          : {}),
      },
      `Cập nhật quyền riêng tư trường "${fieldKey}" → ${getPrivacyLabelVi(value)} cho ${primaryTitle}`
    );
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(profileShareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleDownloadQrPng = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `qr_${unit.paperId || unit.uid}.png`;
    a.click();
  };

  const handleDownloadTraditionalHtml = () => {
    const html = buildTraditionalProfileHtml({
      unit,
      parent,
      children,
      ancestors,
      qrDataUrl,
      exportedAt: new Date().toISOString(),
      familyName,
    });
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ho_so_gia_pha_${unit.paperId || unit.uid}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleTriggerPrintPdf = () => {
    document.body.classList.add('printing-profile');
    const cleanup = () => {
      document.body.classList.remove('printing-profile');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => {
      window.print();
      setTimeout(cleanup, 1500);
    }, 50);
  };

  return (
    <div
      className="profile-dialog-backdrop fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-drawer-title"
    >
      <div className="profile-dialog-panel w-full max-w-3xl bg-[#FBF9F5] dark:bg-[#181614] text-stone-900 dark:text-stone-100 h-full overflow-y-auto border-l border-stone-200 dark:border-stone-800 shadow-2xl flex flex-col">
        {/* Interactive Chrome Wrapper (Hidden when printing Traditional A4 Sheet) */}
        <div className="profile-drawer-interactive flex flex-col flex-1 min-h-0">
          {/* Top Bar */}
          <div className="sticky top-0 z-20 bg-[#FBF9F5]/95 dark:bg-[#181614]/95 backdrop-blur-sm border-b border-stone-200 dark:border-stone-800 px-5 sm:px-6 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-xs font-semibold uppercase tracking-widest text-[#991B1B] dark:text-red-400 whitespace-nowrap">
                HỒ SƠ THÀNH VIÊN
              </span>
              <span className="text-stone-300 dark:text-stone-700" aria-hidden="true">
                ·
              </span>
              <span
                className={`text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap ${
                  unit.dataStatus === 'verified'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-700 dark:text-amber-400'
                }`}
              >
                {unit.dataStatus === 'verified' ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Đã xác nhận</span>
                  </>
                ) : (
                  <>
                    <CircleAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Chưa thu thập đủ [?]</span>
                  </>
                )}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {perms.canExportData && (
                <button
                  type="button"
                  onClick={() => setPrintPreviewOpen((v) => !v)}
                  className="px-3 py-1.5 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs font-medium text-stone-800 dark:text-stone-200 inline-flex items-center gap-1.5 min-h-[38px] whitespace-nowrap shrink-0"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{printPreviewOpen ? 'Quay lại hồ sơ' : 'Xuất PDF / In mẫu cổ'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng hồ sơ chi tiết"
                className="p-2 rounded-md border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300 min-h-[38px] min-w-[38px] flex items-center justify-center shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Print Preview Overlay or Standard 8-Tab Profile */}
          {printPreviewOpen ? (
            <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F3EFE6] dark:bg-[#221F1B] border border-stone-200 dark:border-stone-700 rounded-lg p-3.5">
                <div className="text-xs text-stone-700 dark:text-stone-300">
                  Bản xem trước phiếu hồ sơ phả hệ truyền thống khổ A4. Bạn có thể in trực tiếp hoặc lưu thành PDF qua hộp thoại in trình duyệt.
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleTriggerPrintPdf}
                    className="px-3.5 py-2 rounded-md bg-[#991B1B] text-white hover:bg-[#7F1D1D] text-xs font-medium inline-flex items-center gap-1.5 min-h-[38px] whitespace-nowrap shrink-0"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>In / Lưu PDF (A4)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadTraditionalHtml}
                    className="px-3.5 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs font-medium inline-flex items-center gap-1.5 min-h-[38px] whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Tải phiếu lưu trữ (.html)</span>
                  </button>
                </div>
              </div>

              {/* A4 Traditional Sheet Preview */}
              <div className="bg-white text-stone-900 border-2 border-amber-900/40 rounded-sm p-6 sm:p-8 shadow-sm font-serif-display space-y-5">
                <div className="flex items-start justify-between gap-4 border-b-2 border-[#991B1B] pb-4">
                  <div>
                    <div className="text-[11px] font-sans uppercase tracking-[0.14em] text-[#991B1B] font-semibold">
                      GIA PHẢ DÒNG HỌ {familyName.toUpperCase()} · PHIẾU LƯU TRỮ PHẢ HỆ
                    </div>
                    <h3 className="text-2xl font-bold mt-1 text-stone-950">{primaryTitle}</h3>
                    <div className="font-sans text-xs text-stone-600 mt-1">
                      {unit.generationLabel} · {unit.branchName} · {unit.sheet}
                    </div>
                    <div className="font-sans text-xs text-stone-700 mt-0.5 tabular-nums">
                      Mã phả hệ: <strong>{unit.paperId || unit.uid}</strong> · Trạng thái:{' '}
                      {unit.dataStatus === 'verified' ? 'Đã xác nhận' : 'Chưa thu thập đủ [?]'}
                    </div>
                  </div>
                  {qrDataUrl && (
                    <img
                      src={qrDataUrl}
                      alt={`Mã QR hồ sơ ${primaryTitle}`}
                      className="w-20 h-20 border border-stone-300 p-1 bg-white shrink-0"
                    />
                  )}
                </div>

                <div className="font-sans text-sm space-y-4">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#991B1B] border-b border-stone-200 pb-1 mb-2">
                      I. Nhân thân &amp; Phả danh
                    </h4>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs">
                      <div>
                        <dt className="text-stone-500">Tên húy / Tên tự / Hán-Nôm:</dt>
                        <dd className="font-medium text-stone-900">{unit.courtesyName || 'Chưa cập nhật'}</dd>
                      </div>
                      <div>
                        <dt className="text-stone-500">Ngày sinh:</dt>
                        <dd className="font-medium text-stone-900">{birthDateQuickSummary}</dd>
                      </div>
                      <div>
                        <dt className="text-stone-500">Quê quán / Nơi sinh:</dt>
                        <dd className="font-medium text-stone-900">
                          {[unit.hometown, unit.birthPlace].filter(Boolean).join(' · ') || 'Chưa cập nhật'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-stone-500">Nghề nghiệp / Công tác:</dt>
                        <dd className="font-medium text-stone-900">{unit.occupation || 'Chưa cập nhật'}</dd>
                      </div>
                    </dl>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#991B1B] border-b border-stone-200 pb-1 mb-2">
                      II. Quan hệ huyết thống &amp; Gia đình
                    </h4>
                    <div className="text-xs space-y-1 text-stone-800">
                      <div>
                        <strong>Trực hệ:</strong>{' '}
                        {ancestors.map((a) => (a.isDaughterGroup ? `Con gái (${a.paperId})` : a.husband.name)).join(' → ')}
                      </div>
                      <div>
                        <strong>Cha:</strong>{' '}
                        {parent ? formatPersonDisplayName(parent.husband.title, parent.husband.name) : 'Khởi tổ / Chưa ghi nhận'}
                        {' · '}
                        <strong>Mẹ:</strong> {motherDisplay}
                      </div>
                      <div>
                        <strong>Phối ngẫu:</strong> {spouseQuickSummary}
                      </div>
                      <div>
                        <strong>Con / Nhánh trực thuộc ({children.length}):</strong>{' '}
                        {children.length > 0
                          ? children
                              .map((c) =>
                                c.isDaughterGroup
                                  ? `${c.daughters.length} con gái`
                                  : formatPersonDisplayName(c.husband.title, c.husband.name)
                              )
                              .join(', ')
                          : 'Chưa ghi nhận nhánh con'}
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#991B1B] border-b border-stone-200 pb-1 mb-2">
                      III. Tiểu sử &amp; Truy vết nguồn gốc
                    </h4>
                    <p className="text-xs text-stone-800 leading-relaxed mb-2">
                      {unit.biography || 'Chưa cập nhật tiểu sử tóm tắt.'}
                    </p>
                    <div className="text-xs text-stone-700">
                      <strong>Nguồn phả ký:</strong> {unit.sourceName || 'Phả đồ gốc V1.1'}
                      {unit.sourceProvider ? ` · Cung cấp: ${unit.sourceProvider}` : ''}
                      {unit.verifiedBy ? ` · Xác minh: ${unit.verifiedBy}` : ''}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto">
              {/* Top Member Summary Card */}
              <div className="px-5 sm:px-6 pt-5 pb-4 bg-[#F3EFE6]/55 dark:bg-[#1E1B18]/75 border-b border-stone-200 dark:border-stone-800 space-y-4">
                <div className="flex items-start gap-4">
                  {/* Portrait or Archival Monogram */}
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 flex items-center justify-center shrink-0 overflow-hidden shadow-xs">
                    {safePortraitUrl && !portraitError && canViewMedia ? (
                      <img
                        src={safePortraitUrl}
                        alt={`Chân dung ${primaryTitle}`}
                        referrerPolicy="no-referrer"
                        onError={() => setPortraitError(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-serif-display text-xl sm:text-2xl font-semibold text-[#991B1B] dark:text-red-400 select-none">
                        {avatarInitials}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h2
                      id="profile-drawer-title"
                      className="font-serif-display text-2xl sm:text-[26px] font-semibold text-stone-950 dark:text-stone-50 leading-tight break-words"
                    >
                      {primaryTitle}
                    </h2>
                    {unit.courtesyName && (
                      <div className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                        Tên tự / húy / chữ Hán-Nôm: <strong className="text-stone-900 dark:text-stone-200">{unit.courtesyName}</strong>
                      </div>
                    )}
                    <div className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-medium">{unit.generationLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{unit.branchName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{unit.sheet}</span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                      <span className="font-mono-tabular font-semibold text-stone-900 dark:text-stone-100">
                        Mã: {unit.paperId || 'Chưa đánh số'}
                      </span>
                      <span className="text-stone-300 dark:text-stone-700" aria-hidden="true">
                        |
                      </span>
                      <span className="text-stone-600 dark:text-stone-400">
                        {unit.isDaughterGroup
                          ? 'Nhóm con gái'
                          : unit.husband.deceased
                          ? 'Đã khuất'
                          : 'Còn sống · Đang theo dõi'}
                      </span>
                      {unit.isMartyr && (
                        <>
                          <span className="text-stone-300 dark:text-stone-700" aria-hidden="true">
                            |
                          </span>
                          <span className="font-semibold text-[#991B1B] dark:text-red-400">
                            Liệt sĩ
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* 4 Quick Summary Tiles (Matching User Spec) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="bg-white dark:bg-[#141210] border border-stone-200/90 dark:border-stone-800 rounded-md px-3 py-2.5">
                    <div className="text-[11px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
                      Ngày sinh
                    </div>
                    <div className="text-xs sm:text-sm font-medium text-stone-900 dark:text-stone-100 mt-0.5 break-words">
                      {birthDateQuickSummary}
                    </div>
                  </div>

                  <div className="bg-white dark:bg-[#141210] border border-stone-200/90 dark:border-stone-800 rounded-md px-3 py-2.5">
                    <div className="text-[11px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
                      Quê quán
                    </div>
                    <div className="text-xs sm:text-sm font-medium text-stone-900 dark:text-stone-100 mt-0.5 break-words">
                      {unit.hometown || 'Chưa cập nhật'}
                    </div>
                  </div>

                  <div className="bg-white dark:bg-[#141210] border border-stone-200/90 dark:border-stone-800 rounded-md px-3 py-2.5">
                    <div className="text-[11px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
                      Cha
                    </div>
                    <div className="text-xs sm:text-sm font-medium mt-0.5">
                      {parent ? (
                        <button
                          type="button"
                          onClick={() => onSelectUnit(parent.uid)}
                          className="text-left text-[#991B1B] dark:text-red-400 hover:underline inline-flex items-center gap-0.5 font-medium"
                        >
                          <span className="line-clamp-2">
                            {formatPersonDisplayName(parent.husband.title, parent.husband.name)}
                          </span>
                          <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                        </button>
                      ) : (
                        <span className="text-stone-600 dark:text-stone-400">
                          Tra cứu theo phả hệ
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="bg-white dark:bg-[#141210] border border-stone-200/90 dark:border-stone-800 rounded-md px-3 py-2.5">
                    <div className="text-[11px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
                      {unit.isDaughterGroup ? 'Nhóm ghi nhận' : 'Vợ / Phối ngẫu'}
                    </div>
                    <div className="text-xs sm:text-sm font-medium text-stone-900 dark:text-stone-100 mt-0.5 break-words">
                      {spouseQuickSummary}
                    </div>
                  </div>
                </div>

                {/* Completion Hint Strip (Honest Status) */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-600 dark:text-stone-400">
                  <span>
                    Hiển thị theo dữ liệu thực tế từ gia phả số hóa (không tự suy diễn trường chưa có).
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('verification')}
                    className="font-medium text-[#991B1B] dark:text-red-400 hover:underline tabular-nums whitespace-nowrap shrink-0"
                  >
                    Độ đầy đủ trọng yếu: {completedPriorityCount}/5 mục →
                  </button>
                </div>
              </div>

              {/* 8 Numbered Tabs Bar */}
              <div className="sticky top-[62px] z-10 bg-[#FBF9F5] dark:bg-[#181614] border-b border-stone-200 dark:border-stone-800 px-5 sm:px-6 pt-2">
                <div
                  role="tablist"
                  aria-label="Các phân hệ hồ sơ thành viên"
                  className="flex items-center gap-1 overflow-x-auto pb-0.5"
                >
                  {PROFILE_TABS.map((tab) => {
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-3 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 min-h-[40px] flex items-center gap-1.5 ${
                          isActive
                            ? 'border-[#991B1B] text-[#991B1B] dark:border-red-400 dark:text-red-300 font-semibold'
                            : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-950 dark:hover:text-stone-100 hover:border-stone-300 dark:hover:border-stone-700'
                        }`}
                      >
                        <span className="font-mono-tabular opacity-75">{tab.num}.</span>
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tab Content Panels */}
              <div className="p-5 sm:p-6 space-y-5">
                {/* TAB 1: THÂN NHÂN, QUÊ QUÁN & MỘ PHẦN */}
                {activeTab === 'identity' && (
                  <section className="space-y-5" aria-label="1. Thân nhân, Quê quán và Mộ phần">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-stone-950 dark:text-stone-50">
                          1. Thân nhân, Quê quán &amp; Mộ phần (P0 &amp; P1)
                        </h3>
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          Mã định danh ổn định <span className="font-mono-tabular">{unit.uid}</span> · Định danh cá nhân, quê quán, cư trú và thông tin mộ phần
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {canDirectEdit && (
                          <button
                            type="button"
                            onClick={() => setEditingIdentity((v) => !v)}
                            className="px-3 py-1.5 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs font-medium min-h-[36px] whitespace-nowrap shrink-0"
                          >
                            {editingIdentity ? 'Đóng chỉnh sửa' : 'Sửa trực tiếp (Quản trị)'}
                          </button>
                        )}
                        {perms.canSubmitProposal && (
                          <button
                            type="button"
                            onClick={() => onOpenProposeEdit(unit)}
                            className="px-3 py-1.5 rounded-md bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 text-xs font-medium hover:opacity-90 min-h-[36px] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                          >
                            <PenSquare className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Đề xuất bổ sung</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {editingIdentity && canDirectEdit ? (
                      <form
                        onSubmit={handleSaveIdentity}
                        className="bg-white dark:bg-[#141210] border border-stone-300 dark:border-stone-700 rounded-lg p-4 space-y-4 text-xs"
                      >
                        <div className="font-semibold text-stone-900 dark:text-stone-100">
                          Cập nhật trực tiếp thân nhân, quê quán &amp; mộ phần (ghi Audit Log tự động)
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <label className="block space-y-1">
                            <span className="text-stone-600 dark:text-stone-400">Tên tự / Tên húy / Chữ Hán-Nôm</span>
                            <input
                              type="text"
                              value={idForm.courtesyName}
                              onChange={(e) => setIdForm({ ...idForm, courtesyName: e.target.value })}
                              placeholder="VD: Tự Xuân Sơn / Hán tự..."
                              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                            />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-stone-600 dark:text-stone-400">Giới tính</span>
                            <select
                              value={idForm.gender}
                              onChange={(e) =>
                                setIdForm({ ...idForm, gender: e.target.value as 'male' | 'female' | 'unknown' })
                              }
                              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm"
                            >
                              <option value="male">Nam</option>
                              <option value="female">Nữ</option>
                              <option value="unknown">Chưa rõ</option>
                            </select>
                          </label>
                          <label className="block space-y-1">
                            <span className="text-stone-600 dark:text-stone-400">Ngày sinh Dương lịch</span>
                            <input
                              type="text"
                              value={idForm.solarBirthDate}
                              onChange={(e) => setIdForm({ ...idForm, solarBirthDate: e.target.value })}
                              placeholder="VD: 12/08/1968 hoặc 1968"
                              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                            />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-stone-600 dark:text-stone-400">Ngày sinh Âm lịch</span>
                            <input
                              type="text"
                              value={idForm.lunarBirthDate}
                              onChange={(e) => setIdForm({ ...idForm, lunarBirthDate: e.target.value })}
                              placeholder="VD: 20/06 năm Mậu Thân"
                              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                            />
                          </label>
                          <div className="space-y-1">
                            <span className="block text-stone-600 dark:text-stone-400">Quê quán (Gốc tích)</span>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={idForm.hometown}
                                onChange={(e) => setIdForm({ ...idForm, hometown: e.target.value })}
                                placeholder="VD: Thái Bình / Nam Định..."
                                className="flex-1 min-w-0 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                              />
                              <LocationQuickPicker
                                testId="profile-quick-hometown-btn"
                                fieldKind="hometown"
                                unit={unit}
                                allUnits={allUnits}
                                mapLocations={mapLocations}
                                onApply={(val) => setIdForm((prev) => ({ ...prev, hometown: val }))}
                              />
                            </div>
                          </div>
                          <div className="space-y-1">
                            <span className="block text-stone-600 dark:text-stone-400">Nơi sinh</span>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={idForm.birthPlace}
                                onChange={(e) => setIdForm({ ...idForm, birthPlace: e.target.value })}
                                placeholder="VD: Xã ..., Huyện ..., Tỉnh ..."
                                className="flex-1 min-w-0 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                              />
                              <LocationQuickPicker
                                testId="profile-quick-birthplace-btn"
                                fieldKind="birthPlace"
                                unit={unit}
                                allUnits={allUnits}
                                mapLocations={mapLocations}
                                onApply={(val, coords) =>
                                  setIdForm((prev) => ({
                                    ...prev,
                                    birthPlace: val,
                                    birthCoords: coords ?? prev.birthCoords,
                                  }))
                                }
                              />
                            </div>
                          </div>
                          <label className="block space-y-1">
                            <span className="text-stone-600 dark:text-stone-400">Nghề nghiệp / Chức vụ</span>
                            <input
                              type="text"
                              value={idForm.occupation}
                              onChange={(e) => setIdForm({ ...idForm, occupation: e.target.value })}
                              placeholder="VD: Kỹ sư, Giáo viên, Nông nghiệp..."
                              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                            />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-stone-600 dark:text-stone-400">Họ tên Mẹ đẻ (nếu cần bổ sung rõ)</span>
                            <input
                              type="text"
                              value={idForm.motherName}
                              onChange={(e) => setIdForm({ ...idForm, motherName: e.target.value })}
                              placeholder="VD: Bà ..."
                              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                            />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-stone-600 dark:text-stone-400">Chọn Mẹ từ phối ngẫu của cha</span>
                            <select
                              data-testid="profile-mother-spouse-select"
                              value={idForm.motherSpouseUid}
                              onChange={(e) => {
                                const selectedUid = e.target.value;
                                const matchedWife = parent?.wives.find((w) => w.uid === selectedUid);
                                setIdForm((prev) => ({
                                  ...prev,
                                  motherSpouseUid: selectedUid,
                                  motherName: matchedWife
                                    ? formatPersonDisplayName(matchedWife.title, matchedWife.name)
                                    : prev.motherName,
                                }));
                              }}
                              disabled={!parent || parent.wives.length === 0}
                              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm disabled:opacity-60"
                            >
                              <option value="">
                                {parent && parent.wives.length > 0
                                  ? '-- Chọn theo danh sách vợ của cha --'
                                  : '-- Cha chưa có danh sách phối ngẫu --'}
                              </option>
                              {parent?.wives.map((w, idx) => (
                                <option key={w.uid} value={w.uid}>
                                  {idx === 0 ? 'Vợ cả' : `Vợ ${idx + 1}`}: {formatPersonDisplayName(w.title, w.name)}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="block space-y-1">
                            <span className="text-stone-600 dark:text-stone-400">Quan hệ với cha mẹ</span>
                            <select
                              data-testid="profile-relationship-type-select"
                              value={idForm.relationshipType}
                              onChange={(e) =>
                                setIdForm({
                                  ...idForm,
                                  relationshipType: e.target.value as 'biological' | 'adopted' | 'step',
                                })
                              }
                              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm"
                            >
                              <option value="biological">Con ruột</option>
                              <option value="adopted">Con nuôi</option>
                              <option value="step">Con riêng</option>
                            </select>
                          </label>
                          <label className="block space-y-1">
                            <span className="text-stone-600 dark:text-stone-400">Tình trạng hôn nhân</span>
                            <select
                              data-testid="profile-marriage-status-select"
                              value={idForm.marriageStatus}
                              onChange={(e) =>
                                setIdForm({
                                  ...idForm,
                                  marriageStatus: e.target.value as 'married' | 'divorced' | 'widowed',
                                })
                              }
                              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm"
                            >
                              <option value="married">Đang kết hôn / Đã lập gia đình</option>
                              <option value="divorced">Đã ly hôn</option>
                              <option value="widowed">Góa bụa</option>
                            </select>
                          </label>
                          <label className="block space-y-1">
                            <span className="text-stone-600 dark:text-stone-400">Ngày / Năm kết hôn</span>
                            <input
                              type="text"
                              data-testid="profile-marriage-date-input"
                              value={idForm.marriageDate}
                              onChange={(e) => setIdForm({ ...idForm, marriageDate: e.target.value })}
                              placeholder="VD: 1998 hoặc 12/05/1998"
                              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                            />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-stone-600 dark:text-stone-400">Ngày giỗ Âm lịch (nếu đã khuất)</span>
                            <input
                              type="text"
                              value={idForm.lunarDeathDate}
                              onChange={(e) => setIdForm({ ...idForm, lunarDeathDate: e.target.value })}
                              placeholder="VD: 15/02 Âm lịch"
                              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                            />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-stone-600 dark:text-stone-400">Ngày mất Dương lịch (nếu có)</span>
                            <input
                              type="text"
                              value={idForm.solarDeathDate}
                              onChange={(e) => setIdForm({ ...idForm, solarDeathDate: e.target.value })}
                              placeholder="VD: 10/03/1995"
                              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                            />
                          </label>
                          <div className="space-y-1 sm:col-span-2">
                            <span className="block text-stone-600 dark:text-stone-400">Nơi ở hiện nay (khu vực gần đúng)</span>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={idForm.residenceArea}
                                onChange={(e) => setIdForm({ ...idForm, residenceArea: e.target.value })}
                                placeholder="VD: Quận Cầu Giấy, Hà Nội (không ghi số nhà chi tiết nếu cần riêng tư)"
                                className="flex-1 min-w-0 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                              />
                              <LocationQuickPicker
                                testId="profile-quick-residence-btn"
                                fieldKind="residence"
                                unit={unit}
                                allUnits={allUnits}
                                mapLocations={mapLocations}
                                onApply={(val, coords) =>
                                  setIdForm((prev) => ({
                                    ...prev,
                                    residenceArea: val,
                                    residenceCoords: coords ?? prev.residenceCoords,
                                  }))
                                }
                                onOpenOnMap={
                                  onOpenUnitOnMap ? () => onOpenUnitOnMap(unit.uid) : () => onNavigateTab('heritage')
                                }
                              />
                            </div>
                          </div>
                          <label className="block space-y-1">
                            <span className="text-stone-600 dark:text-stone-400">Nơi công tác (tự nguyện)</span>
                            <input
                              type="text"
                              value={idForm.workplaceArea}
                              onChange={(e) => setIdForm({ ...idForm, workplaceArea: e.target.value })}
                              placeholder="VD: ĐH Bách Khoa Hà Nội..."
                              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                            />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-stone-600 dark:text-stone-400">Quyền riêng tư nơi công tác</span>
                            <select
                              value={idForm.workplacePrivacy}
                              onChange={(e) =>
                                setIdForm({ ...idForm, workplacePrivacy: e.target.value as PrivacyLevel })
                              }
                              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm"
                            >
                              <option value="private">Riêng tư (Ban quản trị)</option>
                              <option value="family">Gia đình &amp; trực hệ gần</option>
                              <option value="branch_only">Chỉ thành viên trong chi</option>
                              <option value="clan_members">Thành viên toàn dòng họ</option>
                              <option value="public">Công khai</option>
                            </select>
                          </label>
                          <label className="block space-y-1 sm:col-span-2">
                            <span className="text-stone-600 dark:text-stone-400">Lịch sử cư trú theo giai đoạn (mỗi dòng một giai đoạn)</span>
                            <textarea
                              rows={2}
                              value={idForm.residenceHistoryText}
                              onChange={(e) => setIdForm({ ...idForm, residenceHistoryText: e.target.value })}
                              placeholder="VD: 1968–1986: Thái Bình&#10;1986–nay: Hà Nội"
                              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                            />
                          </label>
                          <div className="space-y-1">
                            <span className="block text-stone-600 dark:text-stone-400">Mộ phần / Nghĩa trang / Chỉ dẫn đường vào</span>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={idForm.gravesiteNote}
                                onChange={(e) => setIdForm({ ...idForm, gravesiteNote: e.target.value })}
                                placeholder="VD: Nghĩa trang quê nhà, khu B..."
                                className="flex-1 min-w-0 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                              />
                              <LocationQuickPicker
                                testId="profile-quick-gravesite-btn"
                                fieldKind="gravesite"
                                unit={unit}
                                allUnits={allUnits}
                                mapLocations={mapLocations}
                                onApply={(val, coords) =>
                                  setIdForm((prev) => ({
                                    ...prev,
                                    gravesiteNote: val,
                                    graveCoords: coords ?? prev.graveCoords,
                                    gravesiteStatus: coords ? 'verified' : prev.gravesiteStatus,
                                  }))
                                }
                                onOpenOnMap={
                                  onOpenUnitOnMap ? () => onOpenUnitOnMap(unit.uid) : () => onNavigateTab('heritage')
                                }
                              />
                            </div>
                          </div>
                          <label className="block space-y-1">
                            <span className="text-stone-600 dark:text-stone-400">Trạng thái vị trí mộ phần</span>
                            <select
                              value={idForm.gravesiteStatus}
                              onChange={(e) =>
                                setIdForm({
                                  ...idForm,
                                  gravesiteStatus: e.target.value as 'verified' | 'estimated' | 'unknown',
                                })
                              }
                              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm"
                            >
                              <option value="verified">Đã xác minh thực tế</option>
                              <option value="estimated">Ước lượng khu vực</option>
                              <option value="unknown">Chưa rõ</option>
                            </select>
                          </label>
                          <label className="block space-y-1">
                            <span className="text-stone-600 dark:text-stone-400">Ngày an táng / cải táng</span>
                            <input
                              type="text"
                              value={idForm.burialDate}
                              onChange={(e) => setIdForm({ ...idForm, burialDate: e.target.value })}
                              placeholder="VD: 18/02/1996 hoặc năm 1998"
                              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                            />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-stone-600 dark:text-stone-400">Người quản lý / hương khói phần mộ</span>
                            <input
                              type="text"
                              value={idForm.graveCaretakerName}
                              onChange={(e) => setIdForm({ ...idForm, graveCaretakerName: e.target.value })}
                              placeholder="VD: Ông Đỗ Văn ..."
                              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                            />
                          </label>
                          <label className="block space-y-1 sm:col-span-2">
                            <span className="text-stone-600 dark:text-stone-400">URL ảnh bia mộ (https://)</span>
                            <input
                              type="url"
                              value={idForm.tombstoneImageUrl}
                              onChange={(e) => setIdForm({ ...idForm, tombstoneImageUrl: e.target.value })}
                              placeholder="https://..."
                              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                            />
                          </label>

                          <div className="sm:col-span-2 pt-2 border-t border-stone-200 dark:border-stone-800 space-y-2">
                            <div className="font-semibold text-stone-800 dark:text-stone-200">
                              Chặng di cư lịch sử (Lớp 4 — Không theo dõi thời gian thực)
                            </div>
                            {idForm.migrationHistory.map((m) => (
                              <div
                                key={m.id}
                                className="flex items-center justify-between gap-2 p-2 rounded border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900"
                              >
                                <span>
                                  <strong>{m.periodLabel || 'Chặng'}:</strong> {m.fromArea} → {m.toArea}
                                  {m.reason ? ` (${m.reason})` : ''}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setIdForm((prev) => ({
                                      ...prev,
                                      migrationHistory: prev.migrationHistory.filter((x) => x.id !== m.id),
                                    }))
                                  }
                                  className="text-red-700 dark:text-red-400 hover:underline shrink-0"
                                >
                                  Xóa
                                </button>
                              </div>
                            ))}
                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                              <input
                                type="text"
                                value={newMigration.fromArea}
                                onChange={(e) => setNewMigration({ ...newMigration, fromArea: e.target.value })}
                                placeholder="Điểm đi (VD: Thái Bình)"
                                className="px-2.5 py-1.5 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-xs"
                              />
                              <input
                                type="text"
                                value={newMigration.toArea}
                                onChange={(e) => setNewMigration({ ...newMigration, toArea: e.target.value })}
                                placeholder="Điểm đến (VD: Hà Nội)"
                                className="px-2.5 py-1.5 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-xs"
                              />
                              <input
                                type="text"
                                value={newMigration.periodLabel}
                                onChange={(e) => setNewMigration({ ...newMigration, periodLabel: e.target.value })}
                                placeholder="Thời kỳ (VD: 1965–1975)"
                                className="px-2.5 py-1.5 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-xs"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (!newMigration.fromArea.trim() || !newMigration.toArea.trim()) return;
                                  const nextStage: MigrationStage = {
                                    id: `mig_${Date.now()}`,
                                    order: idForm.migrationHistory.length + 1,
                                    fromArea: newMigration.fromArea.trim(),
                                    toArea: newMigration.toArea.trim(),
                                    periodLabel: newMigration.periodLabel.trim() || 'Chưa rõ thời kỳ',
                                    reason: newMigration.reason.trim() || undefined,
                                    verificationStatus: 'verified',
                                    privacy: 'clan_members',
                                  };
                                  setIdForm((prev) => ({
                                    ...prev,
                                    migrationHistory: [...prev.migrationHistory, nextStage],
                                  }));
                                  setNewMigration({ fromArea: '', toArea: '', periodLabel: '', reason: '' });
                                }}
                                className="px-2.5 py-1.5 rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 font-medium text-xs"
                              >
                                + Thêm chặng di cư
                              </button>
                            </div>
                          </div>
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => setEditingIdentity(false)}
                            className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700"
                          >
                            Hủy
                          </button>
                          <button
                            type="submit"
                            className="px-4 py-2 rounded bg-[#991B1B] text-white font-medium"
                          >
                            Lưu thay đổi
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="space-y-4">
                        <dl className="divide-y divide-stone-200 dark:divide-stone-800 border border-stone-200 dark:border-stone-800 rounded-lg bg-white dark:bg-[#141210] text-sm">
                          <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <dt className="text-stone-500 dark:text-stone-400">Họ tên khai sinh / Danh xưng</dt>
                            <dd className="sm:col-span-2 font-medium">{primaryTitle}</dd>
                          </div>
                          <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <dt className="text-stone-500 dark:text-stone-400">Tên húy / Tên tự / Hán-Nôm</dt>
                            <dd className="sm:col-span-2">{unit.courtesyName || 'Chưa cập nhật'}</dd>
                          </div>
                          <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <dt className="text-stone-500 dark:text-stone-400">Giới tính</dt>
                            <dd className="sm:col-span-2">
                              {unit.gender === 'female' ? 'Nữ' : unit.gender === 'unknown' ? 'Chưa rõ' : 'Nam'}
                            </dd>
                          </div>
                          <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <dt className="text-stone-500 dark:text-stone-400">Đời / Nhánh / Tờ · Mã phả hệ</dt>
                            <dd className="sm:col-span-2 font-mono-tabular">
                              {unit.generationLabel} · {unit.branchName} · {unit.sheet} · Mã {unit.paperId || unit.uid}
                            </dd>
                          </div>
                          <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <dt className="text-stone-500 dark:text-stone-400">Ngày sinh (Dương / Âm lịch)</dt>
                            <dd className="sm:col-span-2 flex items-center gap-1.5">
                              {!canViewBirthDate && <Lock className="w-3.5 h-3.5 text-stone-400" aria-hidden="true" />}
                              <span>{birthDateQuickSummary}</span>
                            </dd>
                          </div>
                          <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <dt className="text-stone-500 dark:text-stone-400">Tình trạng &amp; Ngày mất</dt>
                            <dd className="sm:col-span-2">
                              {unit.husband.deceased ? (
                                <span>
                                  Đã khuất
                                  {unit.lunarDeathDate ? ` · Giỗ ÂL: ${unit.lunarDeathDate}` : ''}
                                  {unit.solarDeathDate ? ` · Mất DL: ${unit.solarDeathDate}` : ''}
                                </span>
                              ) : (
                                'Còn sống · Đang theo dõi'
                              )}
                            </dd>
                          </div>
                          <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <dt className="text-stone-500 dark:text-stone-400">Nghề nghiệp / Công tác</dt>
                            <dd className="sm:col-span-2">{unit.occupation || 'Chưa cập nhật'}</dd>
                          </div>
                        </dl>

                        {/* Merged Block: Quê quán, Cư trú & Mộ phần */}
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-sm font-semibold text-stone-950 dark:text-stone-50 flex items-center gap-1.5">
                              <MapPin className="w-4 h-4 text-[#991B1B] dark:text-red-400" aria-hidden="true" />
                              <span>Quê quán, Cư trú &amp; Mộ phần</span>
                            </h4>
                            <button
                              type="button"
                              onClick={() =>
                                onOpenUnitOnMap ? onOpenUnitOnMap(unit.uid) : onNavigateTab('heritage')
                              }
                              className="px-3 py-1.5 rounded-md border border-stone-300 dark:border-stone-700 text-xs font-medium hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[34px] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                            >
                              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Mở bản đồ dòng họ</span>
                            </button>
                          </div>

                          <dl className="divide-y divide-stone-200 dark:divide-stone-800 border border-stone-200 dark:border-stone-800 rounded-lg bg-white dark:bg-[#141210] text-sm">
                            <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <dt className="text-stone-500 dark:text-stone-400">Quê quán (Gốc tích)</dt>
                              <dd className="sm:col-span-2 font-medium">{unit.hometown || 'Chưa cập nhật'}</dd>
                            </div>
                            <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <dt className="text-stone-500 dark:text-stone-400">Nơi sinh</dt>
                              <dd className="sm:col-span-2">{unit.birthPlace || 'Chưa cập nhật'}</dd>
                            </div>
                            <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <dt className="text-stone-500 dark:text-stone-400">Nơi ở hiện tại</dt>
                              <dd className="sm:col-span-2 flex items-center gap-1.5">
                                {!canViewResidence ? (
                                  <>
                                    <Lock className="w-3.5 h-3.5 text-stone-400" aria-hidden="true" />
                                    <span className="text-stone-500">Ẩn theo chính sách riêng tư</span>
                                  </>
                                ) : (
                                  <span>{unit.residenceArea || 'Chưa khai báo'}</span>
                                )}
                              </dd>
                            </div>
                            <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <dt className="text-stone-500 dark:text-stone-400">Nơi công tác</dt>
                              <dd className="sm:col-span-2 flex items-center gap-1.5">
                                {!canViewWorkplace ? (
                                  <>
                                    <Lock className="w-3.5 h-3.5 text-stone-400" aria-hidden="true" />
                                    <span className="text-stone-500">Ẩn theo chính sách riêng tư</span>
                                  </>
                                ) : (
                                  <span>{unit.workplaceArea || 'Chưa khai báo'}</span>
                                )}
                              </dd>
                            </div>
                            <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <dt className="text-stone-500 dark:text-stone-400">Lịch sử di cư &amp; cư trú (Lớp 4)</dt>
                              <dd className="sm:col-span-2">
                                {!canViewResidence ? (
                                  <span className="text-stone-500">Ẩn theo chính sách riêng tư</span>
                                ) : (
                                  <div className="space-y-1.5">
                                    {unit.migrationHistory && unit.migrationHistory.length > 0 && (
                                      <ul className="space-y-1">
                                        {unit.migrationHistory.map((m) => (
                                          <li key={m.id}>
                                            • <span className="font-medium">{m.periodLabel}:</span> {m.fromArea} → {m.toArea}
                                          </li>
                                        ))}
                                      </ul>
                                    )}
                                    {unit.residenceHistory && unit.residenceHistory.length > 0 ? (
                                      <ul className="space-y-1 text-stone-600 dark:text-stone-400">
                                        {unit.residenceHistory.map((item, idx) => (
                                          <li key={idx}>• {item}</li>
                                        ))}
                                      </ul>
                                    ) : (
                                      (!unit.migrationHistory || unit.migrationHistory.length === 0) && 'Chưa cập nhật'
                                    )}
                                  </div>
                                )}
                              </dd>
                            </div>
                            <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <dt className="text-stone-500 dark:text-stone-400">Mộ phần / An táng</dt>
                              <dd className="sm:col-span-2 space-y-1">
                                <div>
                                  {unit.gravesiteNote || 'Chưa xác minh tọa độ'}{' '}
                                  {unit.gravesiteStatus && (
                                    <span className="text-xs text-stone-500">
                                      ({unit.gravesiteStatus === 'verified' ? 'Đã xác minh' : unit.gravesiteStatus === 'estimated' ? 'Ước lượng' : 'Chưa rõ'})
                                    </span>
                                  )}
                                </div>
                                {(unit.burialDate || unit.graveCaretakerName) && (
                                  <div className="text-xs text-stone-500 dark:text-stone-400">
                                    {unit.burialDate ? `An táng: ${unit.burialDate}` : ''}
                                    {unit.burialDate && unit.graveCaretakerName ? ' · ' : ''}
                                    {unit.graveCaretakerName ? `Trông coi: ${unit.graveCaretakerName}` : ''}
                                  </div>
                                )}
                                {sanitizeSafeMediaUrl(unit.tombstoneImageUrl) && (
                                  <img
                                    src={sanitizeSafeMediaUrl(unit.tombstoneImageUrl)!}
                                    alt={`Bia mộ ${primaryTitle}`}
                                    className="mt-1.5 h-24 w-36 object-cover rounded border border-stone-300 dark:border-stone-700"
                                  />
                                )}
                              </dd>
                            </div>
                          </dl>

                          <div className="bg-white dark:bg-[#141210] border border-stone-200 dark:border-stone-800 rounded-lg p-4 space-y-2.5">
                            <h5 className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                              Điểm bản đồ dòng họ liên quan ({linkedLocations.length})
                            </h5>
                            {linkedLocations.map((loc) => (
                              <div key={loc.id} className="p-3 rounded border border-stone-200 dark:border-stone-800 text-xs space-y-1">
                                <div className="font-semibold text-stone-900 dark:text-stone-100">{loc.title}</div>
                                <div className="text-stone-600 dark:text-stone-400">{loc.areaLabel}</div>
                                <div className="text-stone-500 dark:text-stone-400">
                                  Đoạn đường cuối: {loc.lastMileDirection}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {unit.notes.length > 0 && (
                      <div className="border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/25 rounded-lg p-4">
                        <div className="text-xs font-semibold uppercase tracking-wider text-amber-900 dark:text-amber-300 mb-1.5">
                          Ghi chú từ phả đồ gốc
                        </div>
                        <ul className="space-y-1 text-sm text-stone-800 dark:text-stone-200">
                          {unit.notes.map((n, idx) => (
                            <li key={idx}>• {n}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </section>
                )}

                {/* TAB 2: QUAN HỆ GIA ĐÌNH */}
                {activeTab === 'relations' && (
                  <section className="space-y-5" aria-label="2. Quan hệ gia đình">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-stone-950 dark:text-stone-50">
                          2. Quan hệ Gia đình &amp; Huyết thống
                        </h3>
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          Tra cứu ngược lên Khởi Tổ và xuôi xuống các thế hệ con cháu
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => onFocusAncestors(unit.uid)}
                          className="px-3 py-1.5 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs font-medium inline-flex items-center gap-1.5 min-h-[36px] whitespace-nowrap shrink-0"
                        >
                          <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Xem cây tổ tiên</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onFocusDescendants(unit.uid)}
                          className="px-3 py-1.5 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs font-medium inline-flex items-center gap-1.5 min-h-[36px] whitespace-nowrap shrink-0"
                        >
                          <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Nhánh hậu duệ</span>
                        </button>
                      </div>
                    </div>

                    {/* Trực hệ Breadcrumb */}
                    <div className="bg-white dark:bg-[#141210] border border-stone-200 dark:border-stone-800 rounded-lg p-4">
                      <div className="text-xs uppercase tracking-wider text-stone-500 dark:text-stone-400 font-medium mb-2">
                        Chuỗi trực hệ từ Khởi Tổ ({ancestors.length} đời)
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-sm">
                        {ancestors.map((anc, idx) => (
                          <React.Fragment key={anc.uid}>
                            <button
                              type="button"
                              onClick={() => onSelectUnit(anc.uid)}
                              className={`hover:underline underline-offset-2 text-left ${
                                anc.uid === unit.uid
                                  ? 'font-semibold text-[#991B1B] dark:text-red-400'
                                  : 'text-stone-700 dark:text-stone-300'
                              }`}
                            >
                              {anc.isDaughterGroup
                                ? `Con gái (${anc.paperId})`
                                : anc.husband.name}
                            </button>
                            {idx < ancestors.length - 1 && (
                              <span className="text-stone-400" aria-hidden="true">
                                /
                              </span>
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>

                    {/* Cha / Mẹ */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="bg-white dark:bg-[#141210] border border-stone-200 dark:border-stone-800 rounded-lg p-4">
                        <div className="text-xs text-stone-500 dark:text-stone-400">Cha trực hệ</div>
                        {parent ? (
                          <button
                            type="button"
                            onClick={() => onSelectUnit(parent.uid)}
                            className="mt-1 font-medium text-sm text-[#991B1B] dark:text-red-400 hover:underline inline-flex items-center gap-1"
                          >
                            <span>
                              [{parent.paperId || parent.uid}]{' '}
                              {formatPersonDisplayName(parent.husband.title, parent.husband.name)}
                            </span>
                            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        ) : (
                          <div className="mt-1 text-sm text-stone-600 dark:text-stone-400">
                            Bậc Khởi tổ / Chưa gắn nhánh cha
                          </div>
                        )}
                      </div>

                      <div className="bg-white dark:bg-[#141210] border border-stone-200 dark:border-stone-800 rounded-lg p-4">
                        <div className="text-xs text-stone-500 dark:text-stone-400">Mẹ</div>
                        <div className="mt-1 text-sm font-medium text-stone-900 dark:text-stone-100">
                          {motherDisplay}
                        </div>
                        {(unit.relationshipType && unit.relationshipType !== 'biological') ||
                        (unit.marriageStatus && unit.marriageStatus !== 'married') ||
                        unit.marriageDate ? (
                          <div className="mt-1.5 text-xs text-stone-600 dark:text-stone-400">
                            {[
                              unit.relationshipType === 'adopted'
                                ? 'Con nuôi'
                                : unit.relationshipType === 'step'
                                ? 'Con riêng'
                                : '',
                              unit.marriageStatus === 'divorced'
                                ? 'Đã ly hôn'
                                : unit.marriageStatus === 'widowed'
                                ? 'Góa bụa'
                                : '',
                              unit.marriageDate ? `Cưới: ${unit.marriageDate}` : '',
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {/* Spouses or Daughters */}
                    <div className="bg-white dark:bg-[#141210] border border-stone-200 dark:border-stone-800 rounded-lg p-4">
                      <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                        <Users className="w-4 h-4 text-stone-500" aria-hidden="true" />
                        <span>
                          {unit.isDaughterGroup
                            ? `Danh sách con gái trong phả đồ gốc (${unit.daughters.length})`
                            : `Phối ngẫu / Vợ (${unit.wives.length})`}
                        </span>
                      </h4>
                      {unit.isDaughterGroup ? (
                        <ul className="divide-y divide-stone-200 dark:divide-stone-800">
                          {unit.daughters.map((d) => (
                            <li key={d.order} className="py-2 flex items-center justify-between text-sm">
                              <span className="font-medium">
                                {d.order}. {formatPersonDisplayName(d.title, d.name)}
                              </span>
                              <span className="text-xs text-stone-500 dark:text-stone-400">
                                {d.deceased ? 'Đã khuất' : 'Còn sống / Đang theo dõi'}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : unit.wives.length === 0 ? (
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          Chưa ghi nhận thông tin phối ngẫu trong bản phả V1.1.
                        </p>
                      ) : (
                        <ul className="divide-y divide-stone-200 dark:divide-stone-800">
                          {unit.wives.map((w) => (
                            <li key={w.order} className="py-2.5 flex items-center justify-between text-sm gap-2">
                              <div>
                                <span className="font-medium">
                                  {unit.wives.length > 1 ? `Bà ${w.order}: ` : ''}
                                  {formatPersonDisplayName(w.title, w.name)}
                                </span>
                                {w.isUnknown && (
                                  <span className="ml-2 text-xs text-amber-700 dark:text-amber-400">
                                    (Chưa thu thập tên rõ)
                                  </span>
                                )}
                              </div>
                              <span className="text-xs text-stone-500 dark:text-stone-400 shrink-0">
                                {w.deceased ? 'Đã khuất' : 'Còn sống'}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Direct Children */}
                    <div className="bg-white dark:bg-[#141210] border border-stone-200 dark:border-stone-800 rounded-lg p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-sm font-semibold tabular-nums">
                          Con / Nhánh trực thuộc ({children.length} cụm · tổng {descendantsCount} hậu duệ)
                        </h4>
                        {perms.canSubmitProposal && (
                          <button
                            type="button"
                            onClick={() => onOpenProposeChild(unit)}
                            className="px-3 py-1.5 rounded-md bg-[#991B1B] text-white hover:bg-[#7F1D1D] text-xs font-medium min-h-[34px] whitespace-nowrap shrink-0"
                          >
                            + Đề xuất thêm con/hậu duệ
                          </button>
                        )}
                      </div>

                      {children.length === 0 ? (
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          Chưa có nhánh con được ghi nhận dưới hồ sơ này.
                        </p>
                      ) : (
                        <ul className="space-y-2">
                          {children.map((c) => (
                            <li key={c.uid}>
                              <button
                                type="button"
                                onClick={() => onSelectUnit(c.uid)}
                                className="w-full text-left px-3.5 py-2.5 rounded-md border border-stone-200 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-900 text-sm flex items-center justify-between gap-2 transition-colors"
                              >
                                <span className="font-medium">
                                  {c.paperId ? `[${c.paperId}] ` : ''}
                                  {c.isDaughterGroup
                                    ? `${c.daughters.length} Con gái: ${c.daughters.map((d) => d.name).join(', ')}`
                                    : formatPersonDisplayName(c.husband.title, c.husband.name)}
                                </span>
                                <span className="text-xs text-stone-500 dark:text-stone-400 shrink-0 tabular-nums">
                                  {c.generationLabel} →
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </section>
                )}

                {/* TAB 3: TIỂU SỬ CUỘC ĐỜI (DÒNG THỜI GIAN) */}
                {activeTab === 'biography' && (
                  <section className="space-y-5" aria-label="3. Tiểu sử cuộc đời">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-stone-950 dark:text-stone-50">
                          3. Tiểu sử &amp; Dòng thời gian cuộc đời
                        </h3>
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          Các mốc sinh, kết hôn, sinh con, công tác, thành tích và đóng góp dòng họ
                        </p>
                      </div>
                      {canDirectEdit && (
                        <button
                          type="button"
                          onClick={() => setEditingBio((v) => !v)}
                          className="px-3 py-1.5 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs font-medium min-h-[36px] whitespace-nowrap shrink-0"
                        >
                          {editingBio ? 'Đóng chỉnh sửa' : 'Sửa tiểu sử & thành tích'}
                        </button>
                      )}
                    </div>

                    {editingBio && canDirectEdit ? (
                      <form
                        onSubmit={handleSaveBio}
                        className="bg-white dark:bg-[#141210] border border-stone-300 dark:border-stone-700 rounded-lg p-4 space-y-3 text-xs"
                      >
                        <label className="block space-y-1">
                          <span className="font-medium text-stone-700 dark:text-stone-300">Tiểu sử tóm tắt</span>
                          <textarea
                            rows={4}
                            value={bioForm.biography}
                            onChange={(e) => setBioForm({ ...bioForm, biography: e.target.value })}
                            placeholder="Ghi nhận quá trình học tập, lập thân, gia phong và công trạng..."
                            className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="font-medium text-stone-700 dark:text-stone-300">
                            Thành tích / Danh hiệu (mỗi dòng một mục)
                          </span>
                          <textarea
                            rows={3}
                            value={bioForm.achievementsText}
                            onChange={(e) => setBioForm({ ...bioForm, achievementsText: e.target.value })}
                            placeholder="VD: Huy chương Kháng chiến hạng Nhất"
                            className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="font-medium text-stone-700 dark:text-stone-300">
                            Đóng góp với gia đình &amp; dòng họ (mỗi dòng một mục)
                          </span>
                          <textarea
                            rows={3}
                            value={bioForm.contributionsText}
                            onChange={(e) => setBioForm({ ...bioForm, contributionsText: e.target.value })}
                            placeholder="VD: Tham gia biên tập phả đồ nhánh 7 năm 2024"
                            className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                          />
                        </label>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingBio(false)}
                            className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700"
                          >
                            Hủy
                          </button>
                          <button type="submit" className="px-4 py-2 rounded bg-[#991B1B] text-white font-medium">
                            Lưu tiểu sử
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="bg-white dark:bg-[#141210] border border-stone-200 dark:border-stone-800 rounded-lg p-4 space-y-3">
                        <div className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                          Tiểu sử tóm tắt
                        </div>
                        <p className="text-sm text-stone-800 dark:text-stone-200 leading-relaxed">
                          {unit.biography || 'Chưa cập nhật tiểu sử tóm tắt.'}
                        </p>
                      </div>
                    )}

                    {/* Structured Vertical Life Timeline */}
                    <div className="bg-white dark:bg-[#141210] border border-stone-200 dark:border-stone-800 rounded-lg p-4 sm:p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm font-semibold">
                          <BookOpen className="w-4 h-4 text-[#991B1B] dark:text-red-400" aria-hidden="true" />
                          <span>Dòng thời gian cuộc đời ({lifeTimeline.length} mốc)</span>
                        </div>
                        <div className="text-[11px] text-stone-500 dark:text-stone-400 font-mono-tabular">
                          Sinh · Kết hôn · Sinh con · Công tác{!unit.isDaughterGroup && unit.husband.deceased ? ' · Mất' : ''}
                        </div>
                      </div>

                      <ol
                        data-testid="life-vertical-timeline"
                        className="relative pl-7 space-y-4 border-l-2 border-stone-300 dark:border-stone-700 ml-3 py-1"
                      >
                        {lifeTimeline.map((item) => {
                          const markerColorClass = !item.isRecorded
                            ? 'bg-stone-200 dark:bg-stone-800 text-stone-500 dark:text-stone-400 border-stone-300 dark:border-stone-600'
                            : item.kind === 'birth'
                            ? 'bg-emerald-600 text-white border-emerald-700'
                            : item.kind === 'marriage'
                            ? 'bg-amber-600 text-white border-amber-700'
                            : item.kind === 'child'
                            ? 'bg-sky-600 text-white border-sky-700'
                            : item.kind === 'death'
                            ? 'bg-[#991B1B] text-white border-[#7F1D1D]'
                            : 'bg-stone-800 dark:bg-stone-200 text-white dark:text-stone-950 border-stone-900 dark:border-stone-100';

                          const IconComp =
                            item.kind === 'birth'
                              ? Calendar
                              : item.kind === 'marriage'
                              ? Users
                              : item.kind === 'child'
                              ? GitBranch
                              : item.kind === 'death'
                              ? Flame
                              : Briefcase;

                          return (
                            <li
                              key={item.key}
                              data-milestone-kind={item.kind}
                              className={`relative rounded-md border p-3.5 transition-colors ${
                                item.isRecorded
                                  ? 'border-stone-200 dark:border-stone-800 bg-[#FBF9F5]/65 dark:bg-[#191614]'
                                  : 'border-dashed border-stone-300 dark:border-stone-700 bg-stone-50/50 dark:bg-stone-900/30 opacity-85'
                              }`}
                            >
                              <span
                                aria-hidden="true"
                                className={`absolute -left-[41px] top-3.5 w-6 h-6 rounded-full border flex items-center justify-center ring-4 ring-white dark:ring-[#141210] ${markerColorClass}`}
                              >
                                <IconComp className="w-3 h-3" />
                              </span>

                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <span className="font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-300">
                                    {item.categoryLabel}
                                  </span>
                                  <span className="text-stone-300 dark:text-stone-700" aria-hidden="true">
                                    ·
                                  </span>
                                  <span className="font-mono-tabular font-semibold text-[#991B1B] dark:text-red-400">
                                    {item.period}
                                  </span>
                                </div>

                                <div className="flex items-center gap-2">
                                  {!item.isRecorded && item.kind === 'birth' && (
                                    <button
                                      type="button"
                                      onClick={() => setActiveTab('identity')}
                                      className="text-[11px] font-medium text-[#991B1B] dark:text-red-400 hover:underline whitespace-nowrap shrink-0"
                                    >
                                      Cập nhật tại 1. Thân nhân →
                                    </button>
                                  )}
                                  {item.linkedChildUid && (
                                    <button
                                      type="button"
                                      onClick={() => onSelectUnit(item.linkedChildUid!)}
                                      className="text-[11px] font-medium text-[#991B1B] dark:text-red-400 hover:underline inline-flex items-center gap-0.5 whitespace-nowrap shrink-0"
                                    >
                                      <span>Mở hồ sơ</span>
                                      <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                                    </button>
                                  )}
                                  {item.careerEntryId && canDirectEdit && (
                                    <button
                                      type="button"
                                      aria-label={`Xóa mốc ${item.title}`}
                                      onClick={() => handleRemoveCareerMilestone(item.careerEntryId!)}
                                      className="text-stone-400 hover:text-red-600 p-1"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>

                              <div className="text-sm font-semibold text-stone-950 dark:text-stone-50 mt-1">
                                {item.title}
                              </div>
                              {item.detail && (
                                <div className="text-xs text-stone-600 dark:text-stone-400 mt-1 leading-relaxed">
                                  {item.detail}
                                </div>
                              )}
                            </li>
                          );
                        })}
                      </ol>

                      {canDirectEdit && (
                        <form
                          onSubmit={handleAddCareerMilestone}
                          className="pt-3 border-t border-stone-200 dark:border-stone-800 space-y-2.5 text-xs"
                        >
                          <div className="font-semibold text-stone-800 dark:text-stone-200 flex items-center gap-1.5">
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Thêm mốc công tác / sự kiện vào dòng thời gian</span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input
                              type="text"
                              value={newMilestone.period}
                              onChange={(e) => setNewMilestone({ ...newMilestone, period: e.target.value })}
                              placeholder="Thời gian (VD: 1992–2018)"
                              className="px-2.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                            />
                            <input
                              type="text"
                              value={newMilestone.title}
                              onChange={(e) => setNewMilestone({ ...newMilestone, title: e.target.value })}
                              placeholder="Sự kiện / Chức vụ"
                              className="px-2.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                            />
                            <input
                              type="text"
                              value={newMilestone.location}
                              onChange={(e) => setNewMilestone({ ...newMilestone, location: e.target.value })}
                              placeholder="Địa điểm (không bắt buộc)"
                              className="px-2.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                            />
                          </div>
                          <div className="flex justify-end">
                            <button
                              type="submit"
                              className="px-3 py-1.5 rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 font-medium"
                            >
                              + Thêm mốc
                            </button>
                          </div>
                        </form>
                      )}
                    </div>

                    {/* P2 Achievements & Clan Contributions */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="bg-white dark:bg-[#141210] border border-stone-200 dark:border-stone-800 rounded-lg p-4">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-2 flex items-center gap-1.5">
                          <Award className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Thành tích &amp; Danh hiệu (P2)</span>
                        </h4>
                        {unit.achievements && unit.achievements.length > 0 ? (
                          <ul className="space-y-1.5 text-sm">
                            {unit.achievements.map((a, idx) => (
                              <li key={idx}>• {a}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-stone-500 dark:text-stone-400">Chưa ghi nhận.</p>
                        )}
                      </div>

                      <div className="bg-white dark:bg-[#141210] border border-stone-200 dark:border-stone-800 rounded-lg p-4">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-2">
                          Đóng góp cho dòng họ (P2)
                        </h4>
                        {unit.clanContributions && unit.clanContributions.length > 0 ? (
                          <ul className="space-y-1.5 text-sm">
                            {unit.clanContributions.map((c, idx) => (
                              <li key={idx}>• {c}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-stone-500 dark:text-stone-400">Chưa ghi nhận.</p>
                        )}
                      </div>
                    </div>
                  </section>
                )}

                {/* TAB 4: GIỖ CHẠP – THỜ CÚNG */}
                {activeTab === 'rituals' && (
                  <section className="space-y-5" aria-label="4. Giỗ chạp và Thờ cúng">
                    <div>
                      <h3 className="text-base font-semibold text-stone-950 dark:text-stone-50">
                        4. Giỗ chạp – Thờ cúng &amp; Nhà thờ Tổ trực tuyến
                      </h3>
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        Lịch ngày kỵ theo Âm lịch, con trực thuộc nhận nhắc giỗ tự động và vị trí dâng lễ tại Từ đường
                      </p>
                    </div>

                    <dl className="divide-y divide-stone-200 dark:divide-stone-800 border border-stone-200 dark:border-stone-800 rounded-lg bg-white dark:bg-[#141210] text-sm">
                      <div className="px-4 py-3 flex justify-between gap-4">
                        <dt className="text-stone-500 dark:text-stone-400">Ngày giỗ Âm lịch</dt>
                        <dd className="font-medium font-mono-tabular">
                          {unit.lunarDeathDate || 'Chưa thu thập'}
                        </dd>
                      </div>
                      <div className="px-4 py-3 flex justify-between gap-4">
                        <dt className="text-stone-500 dark:text-stone-400">Ngày mất Dương lịch</dt>
                        <dd className="font-medium font-mono-tabular">
                          {unit.solarDeathDate || 'Chưa thu thập'}
                        </dd>
                      </div>
                      <div className="px-4 py-3 flex justify-between gap-4">
                        <dt className="text-stone-500 dark:text-stone-400">Ban thờ tương ứng tại Nhà thờ Tổ</dt>
                        <dd className="font-medium text-right text-[#991B1B] dark:text-red-400">
                          {mappedAltarSlot.label}
                        </dd>
                      </div>
                    </dl>

                    {/* Placed Offerings on Mapped Altar */}
                    <div className="bg-white dark:bg-[#141210] border border-stone-200 dark:border-stone-800 rounded-lg p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-sm font-semibold">
                          Lễ vật đang hiện hữu tại vị trí "{mappedAltarSlot.label}" ({slotOfferings.length})
                        </h4>
                        <button
                          type="button"
                          onClick={() => onNavigateTab('ancestral_hall')}
                          className="text-xs font-medium text-[#991B1B] dark:text-red-400 hover:underline whitespace-nowrap shrink-0"
                        >
                          Vào Nhà thờ Tổ →
                        </button>
                      </div>
                      {slotOfferings.length === 0 ? (
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          Chưa có lễ vật nào đang đặt tại vị trí này. Bạn có thể dâng hương hoặc đặt lễ vật trực tuyến.
                        </p>
                      ) : (
                        <ul className="space-y-2 text-xs">
                          {slotOfferings.map((pl) => (
                            <li
                              key={pl.id}
                              className="p-2.5 rounded border border-stone-200 dark:border-stone-800 flex items-center justify-between gap-2"
                            >
                              <div>
                                <div className="font-semibold text-stone-900 dark:text-stone-100">
                                  {pl.itemName} · {pl.isAnonymous ? 'Thành viên ẩn danh' : pl.donorName}
                                </div>
                                <div className="text-stone-600 dark:text-stone-400 mt-0.5">
                                  {pl.dedicationNote}
                                </div>
                              </div>
                              <span
                                className={`font-medium shrink-0 ${
                                  pl.status === 'displayed_on_altar'
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-amber-700 dark:text-amber-400'
                                }`}
                              >
                                {pl.status === 'displayed_on_altar' ? 'Đang an vị' : 'Chờ đối soát'}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Direct Children Auto Reminder */}
                    <div className="bg-white dark:bg-[#141210] border border-stone-200 dark:border-stone-800 rounded-lg p-4 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-sm font-semibold">
                          Con trực thuộc nhận nhắc giỗ tự động ({eligibleDirectChildren.length})
                        </h4>
                        <button
                          type="button"
                          onClick={() => onNavigateTab('settings')}
                          className="text-xs font-medium text-[#991B1B] dark:text-red-400 hover:underline whitespace-nowrap shrink-0"
                        >
                          Cấu hình lịch nhắc Zalo/MXH/SMS →
                        </button>
                      </div>
                      {eligibleDirectChildren.length > 0 ? (
                        <ul className="space-y-1.5 text-xs text-stone-700 dark:text-stone-300">
                          {eligibleDirectChildren.map((c) => (
                            <li key={c.personId} className="flex items-center justify-between gap-2 py-1 border-b border-stone-100 dark:border-stone-800/70">
                              <span className="font-medium">
                                {c.displayName} ({c.relation})
                              </span>
                              <span className="text-stone-500">
                                {c.contactChannels?.notificationOptIn ? 'Đã bật Opt-in' : 'Chưa bật Opt-in'}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          {unit.husband.deceased
                            ? 'Chưa ghi nhận con trực thuộc còn sống đủ điều kiện gửi nhắc tự động.'
                            : 'Hồ sơ hiện đang còn sống — luồng nhắc giỗ chỉ kích hoạt với hồ sơ tổ tiên đã khuất.'}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onQuickIncense(unit)}
                        className="px-3.5 py-2 rounded-md border border-amber-700/40 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-xs font-medium inline-flex items-center gap-1.5 min-h-[38px]"
                      >
                        <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Thắp hương &amp; Ghi lời tri ân</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigateTab('ancestral_hall')}
                        className="px-3.5 py-2 rounded-md bg-[#991B1B] text-white hover:bg-[#7F1D1D] text-xs font-medium inline-flex items-center gap-1.5 min-h-[38px]"
                      >
                        <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Đặt lễ vật tại Nhà thờ Tổ</span>
                      </button>
                    </div>
                  </section>
                )}

                {/* TAB 5: HÌNH ẢNH – TƯ LIỆU */}
                {activeTab === 'media' && (
                  <section className="space-y-5" aria-label="5. Hình ảnh và Tư liệu">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-stone-950 dark:text-stone-50">
                          5. Hình ảnh Chân dung &amp; Tư liệu Lịch sử
                        </h3>
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          Ảnh chân dung, gia phả gốc, văn bia, ghi âm và tài liệu gắn với thành viên hoặc tờ phả
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigateTab('heritage')}
                        className="px-3 py-1.5 rounded-md border border-stone-300 dark:border-stone-700 text-xs font-medium hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[36px] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                      >
                        <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Kho Di Sản Số</span>
                      </button>
                    </div>

                    {/* Portrait card & direct upload */}
                    <div className="bg-white dark:bg-[#141210] border border-stone-200 dark:border-stone-800 rounded-lg p-4 space-y-3">
                      <div className="flex items-center gap-4">
                        <div className="w-20 h-20 rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-900 flex items-center justify-center overflow-hidden shrink-0">
                          {safePortraitUrl && !portraitError && canViewMedia ? (
                            <img
                              src={safePortraitUrl}
                              alt={`Chân dung ${primaryTitle}`}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ImageIcon className="w-7 h-7 text-stone-400" aria-hidden="true" />
                          )}
                        </div>
                        <div className="text-xs space-y-1">
                          <div className="font-semibold text-sm text-stone-900 dark:text-stone-100">
                            Ảnh chân dung chính thức
                          </div>
                          <div className="text-stone-600 dark:text-stone-400">
                            {!canViewMedia
                              ? 'Ẩn theo chính sách riêng tư của hồ sơ.'
                              : safePortraitUrl
                              ? 'Đã gắn ảnh chân dung vào hồ sơ.'
                              : 'Chưa có ảnh chân dung (ưu tiên số 04 cần bổ sung).'}
                          </div>
                        </div>
                      </div>

                      {canDirectEdit && (
                        <div className="pt-3 border-t border-stone-200 dark:border-stone-800 space-y-2.5 text-xs">
                          <form onSubmit={handleSavePortraitUrl} className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="url"
                              value={mediaUrlInput}
                              onChange={(e) => setMediaUrlInput(e.target.value)}
                              placeholder="Dán liên kết ảnh (https://...) hoặc chọn tệp bên dưới"
                              className="flex-1 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-xs"
                            />
                            <button
                              type="submit"
                              className="px-3.5 py-2 rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 font-medium whitespace-nowrap shrink-0"
                            >
                              Lưu URL ảnh
                            </button>
                          </form>
                          <div className="flex flex-wrap items-center gap-3">
                            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-stone-300 dark:border-stone-700 cursor-pointer hover:bg-stone-100 dark:hover:bg-stone-800 font-medium">
                              <span>Tải ảnh từ máy (&lt; 400KB)</span>
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                onChange={handleUploadPortraitFile}
                                className="sr-only"
                              />
                            </label>
                            {mediaFeedback && (
                              <span className="text-stone-600 dark:text-stone-300">{mediaFeedback}</span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Linked Heritage Assets */}
                    <div className="bg-white dark:bg-[#141210] border border-stone-200 dark:border-stone-800 rounded-lg p-4 space-y-3">
                      <h4 className="text-sm font-semibold">
                        Tư liệu gốc, Phả ký &amp; Văn bia liên quan ({linkedAssets.length})
                      </h4>
                      {linkedAssets.length === 0 ? (
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          Chưa có tư liệu số riêng gắn với {primaryTitle}. Mở Kho Di Sản Số để tải lên hoặc liên kết.
                        </p>
                      ) : (
                        <ul className="space-y-2.5">
                          {linkedAssets.map((ast) => (
                            <li
                              key={ast.id}
                              className="p-3 rounded-md border border-stone-200 dark:border-stone-800 text-xs space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-sm text-stone-900 dark:text-stone-100">
                                  {ast.title}
                                </span>
                                <span className="font-mono-tabular text-stone-500">v{ast.version}</span>
                              </div>
                              <div className="text-stone-600 dark:text-stone-400">{ast.summary}</div>
                              <div className="text-stone-500">
                                Nguồn: {ast.source} · Cung cấp: {ast.contributor}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </section>
                )}

                {/* TAB 6: XÁC MINH THÔNG TIN (PROVENANCE, 5 PRIORITY ITEMS, QR CODE, AUDIT LOG) */}
                {activeTab === 'verification' && (
                  <section className="space-y-5" aria-label="6. Xác minh thông tin">
                    <div>
                      <h3 className="text-base font-semibold text-stone-950 dark:text-stone-50">
                        6. Truy vết Nguồn gốc, Ưu tiên Bổ sung, QR Code &amp; Lịch sử Thay đổi
                      </h3>
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        Trả lời trọn vẹn: Thông tin do ai cung cấp, ai xác nhận và độ đầy đủ 5 nhóm trọng yếu
                      </p>
                    </div>

                    {/* 5 Priority Recommendations (01..05) */}
                    <div className="bg-white dark:bg-[#141210] border border-stone-200 dark:border-stone-800 rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-semibold">
                          5 thông tin trọng yếu cần hoàn thiện ngay ({completedPriorityCount}/5)
                        </h4>
                        <span className="font-mono-tabular text-xs font-semibold text-[#991B1B] dark:text-red-400">
                          {Math.round((completedPriorityCount / 5) * 100)}%
                        </span>
                      </div>

                      <div className="w-full h-2 bg-stone-200 dark:bg-stone-800 rounded-sm overflow-hidden">
                        <div
                          className="h-full bg-[#991B1B] dark:bg-red-500 transition-all"
                          style={{ width: `${(completedPriorityCount / 5) * 100}%` }}
                        />
                      </div>

                      <ol className="divide-y divide-stone-200 dark:divide-stone-800 text-xs">
                        {priorityChecklist.map((item) => (
                          <li key={item.code} className="py-2.5 flex items-start justify-between gap-3">
                            <div className="flex items-start gap-2.5 min-w-0">
                              <span className="font-mono-tabular font-bold text-stone-400 mt-0.5 shrink-0">
                                {item.code}
                              </span>
                              <div className="min-w-0">
                                <div className="font-semibold text-stone-900 dark:text-stone-100">
                                  {item.label}
                                </div>
                                <div className="text-stone-600 dark:text-stone-400 mt-0.5">
                                  {item.detail}
                                </div>
                              </div>
                            </div>
                            <span
                              className={`font-medium shrink-0 ${
                                item.completed
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-amber-700 dark:text-amber-400'
                              }`}
                            >
                              {item.completed ? 'Đã đủ' : 'Cần bổ sung'}
                            </span>
                          </li>
                        ))}
                      </ol>
                    </div>

                    {/* Truy vết nguồn gốc (Provenance) */}
                    <div className="bg-white dark:bg-[#141210] border border-stone-200 dark:border-stone-800 rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-semibold flex items-center gap-1.5">
                          <UserCheck className="w-4 h-4 text-[#991B1B] dark:text-red-400" aria-hidden="true" />
                          <span>Truy vết nguồn gốc hồ sơ</span>
                        </h4>
                        {canDirectEdit && (
                          <button
                            type="button"
                            onClick={() => setEditingProvenance((v) => !v)}
                            className="text-xs font-medium text-[#991B1B] dark:text-red-400 hover:underline"
                          >
                            {editingProvenance ? 'Đóng' : 'Cập nhật nguồn xác minh'}
                          </button>
                        )}
                      </div>

                      {editingProvenance && canDirectEdit ? (
                        <form onSubmit={handleSaveProvenance} className="space-y-2.5 text-xs">
                          <label className="block space-y-1">
                            <span className="text-stone-600 dark:text-stone-400">Nguồn phả ký / Tài liệu gốc</span>
                            <input
                              type="text"
                              value={provForm.sourceName}
                              onChange={(e) => setProvForm({ ...provForm, sourceName: e.target.value })}
                              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                            />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-stone-600 dark:text-stone-400">Người cung cấp thông tin</span>
                            <input
                              type="text"
                              value={provForm.sourceProvider}
                              onChange={(e) => setProvForm({ ...provForm, sourceProvider: e.target.value })}
                              placeholder="VD: Ông Đỗ Xuân Sơn / Trưởng chi nhánh 7"
                              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                            />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-stone-600 dark:text-stone-400">Người xác nhận / Kiểm duyệt</span>
                            <input
                              type="text"
                              value={provForm.verifiedBy}
                              onChange={(e) => setProvForm({ ...provForm, verifiedBy: e.target.value })}
                              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                            />
                          </label>
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingProvenance(false)}
                              className="px-3 py-1.5 rounded border border-stone-300 dark:border-stone-700"
                            >
                              Hủy
                            </button>
                            <button type="submit" className="px-3.5 py-1.5 rounded bg-[#991B1B] text-white font-medium">
                              Lưu xác minh
                            </button>
                          </div>
                        </form>
                      ) : (
                        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div>
                            <dt className="text-stone-500 dark:text-stone-400">Nguồn phả ký</dt>
                            <dd className="font-medium mt-0.5">{unit.sourceName || `Phả đồ gốc V1.1 (${unit.sheet})`}</dd>
                          </div>
                          <div>
                            <dt className="text-stone-500 dark:text-stone-400">Người cung cấp thông tin</dt>
                            <dd className="font-medium mt-0.5">{unit.sourceProvider || 'Chưa cập nhật'}</dd>
                          </div>
                          <div>
                            <dt className="text-stone-500 dark:text-stone-400">Người xác nhận chính thức</dt>
                            <dd className="font-medium mt-0.5">{unit.verifiedBy || 'Chưa gắn người xác minh'}</dd>
                          </div>
                          <div>
                            <dt className="text-stone-500 dark:text-stone-400">Thời điểm xác nhận gần nhất</dt>
                            <dd className="font-mono-tabular mt-0.5">
                              {unit.verifiedAt
                                ? new Date(unit.verifiedAt).toLocaleString('vi-VN')
                                : 'Chưa cập nhật'}
                            </dd>
                          </div>
                        </dl>
                      )}
                    </div>

                    {/* Personal QR Code Deep-Link */}
                    <div className="bg-white dark:bg-[#141210] border border-stone-200 dark:border-stone-800 rounded-lg p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                      <div className="p-2 bg-white border border-stone-300 rounded-md shrink-0">
                        {qrDataUrl ? (
                          <img
                            src={qrDataUrl}
                            alt={`Mã QR tra cứu hồ sơ ${primaryTitle}`}
                            className="w-24 h-24 block"
                          />
                        ) : (
                          <div className="w-24 h-24 flex items-center justify-center text-stone-400">
                            <QrCode className="w-8 h-8" aria-hidden="true" />
                          </div>
                        )}
                      </div>
                      <div className="space-y-2 min-w-0 flex-1 text-xs">
                        <div className="font-semibold text-sm text-stone-900 dark:text-stone-100">
                          Mã QR định danh hồ sơ cá nhân
                        </div>
                        <p className="text-stone-600 dark:text-stone-400">
                          In trên bia mộ, sổ gia phả giấy hoặc gửi cho con cháu quét để mở thẳng đúng hồ sơ này.
                        </p>
                        <div className="font-mono-tabular text-[11px] text-stone-500 break-all">
                          {profileShareUrl}
                        </div>
                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            onClick={handleDownloadQrPng}
                            disabled={!qrDataUrl}
                            className="px-3 py-1.5 rounded border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 font-medium inline-flex items-center gap-1.5 disabled:opacity-50"
                          >
                            <Download className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Tải ảnh QR (.png)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleCopyShareLink()}
                            className="px-3 py-1.5 rounded border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 font-medium inline-flex items-center gap-1.5"
                          >
                            {copiedLink ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                                <span>Đã sao chép liên kết</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Sao chép liên kết</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Audit History (Lịch sử thay đổi) */}
                    <div className="bg-white dark:bg-[#141210] border border-stone-200 dark:border-stone-800 rounded-lg p-4 space-y-3">
                      <h4 className="text-sm font-semibold flex items-center gap-1.5">
                        <History className="w-4 h-4 text-stone-500" aria-hidden="true" />
                        <span>Lịch sử thay đổi hồ sơ ({unitAuditLogs.length})</span>
                      </h4>
                      {unitAuditLogs.length === 0 ? (
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          Chưa có bản ghi chỉnh sửa riêng sau khi khởi tạo từ bộ dữ liệu gốc V1.1.
                        </p>
                      ) : (
                        <ul className="divide-y divide-stone-200 dark:divide-stone-800 text-xs">
                          {unitAuditLogs.map((log) => (
                            <li key={log.id} className="py-2.5 space-y-1">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-semibold text-stone-900 dark:text-stone-100">
                                  {log.summary}
                                </span>
                                <span className="font-mono-tabular text-stone-500">
                                  {new Date(log.timestamp).toLocaleString('vi-VN')}
                                </span>
                              </div>
                              <div className="text-stone-600 dark:text-stone-400">
                                Thực hiện: <strong>{log.actor}</strong> ({ROLE_PERMISSIONS[log.actorRole]?.label || log.actorRole}) · Mã thao tác: <span className="font-mono-tabular">{log.action}</span>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Version Revisions & Restore */}
                    {(() => {
                      const unitRevisions = revisions.filter((r) => r.entityId === unit.uid);
                      return (
                        <div className="bg-white dark:bg-[#141210] border border-stone-200 dark:border-stone-800 rounded-lg p-4 space-y-3">
                          <h4 className="text-sm font-semibold flex items-center gap-1.5">
                            <History className="w-4 h-4 text-[#991B1B] dark:text-red-400" aria-hidden="true" />
                            <span>Phiên bản &amp; Khôi phục Hồ sơ ({unitRevisions.length})</span>
                          </h4>
                          {unitRevisions.length === 0 ? (
                            <p className="text-xs text-stone-500 dark:text-stone-400">
                              Hồ sơ đang ở phiên bản gốc v{unit.version || 1}. Khi có đề xuất được duyệt hoặc sửa trực tiếp, hệ thống sẽ tự lưu ảnh chụp để khôi phục khi cần.
                            </p>
                          ) : (
                            <ul className="divide-y divide-stone-200 dark:divide-stone-800 text-xs">
                              {unitRevisions.map((rev) => (
                                <li key={rev.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                                  <div>
                                    <div className="font-semibold text-stone-900 dark:text-stone-100">
                                      Phiên bản v{rev.version} · {rev.changedBy}
                                    </div>
                                    <div className="text-stone-500">
                                      {rev.reason || 'Cập nhật hồ sơ'} · {new Date(rev.changedAt).toLocaleString('vi-VN')}
                                    </div>
                                  </div>
                                  {canDirectEdit && onRestoreRevision && (
                                    <button
                                      type="button"
                                      onClick={() => onRestoreRevision(rev)}
                                      className="px-2.5 py-1 rounded border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 font-medium"
                                    >
                                      Khôi phục v{rev.version}
                                    </button>
                                  )}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })()}
                  </section>
                )}

                {/* TAB 7: QUYỀN RIÊNG TƯ */}
                {activeTab === 'privacy' && (
                  <section className="space-y-5" aria-label="7. Quyền riêng tư">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-stone-950 dark:text-stone-50">
                          7. Kiểm soát Quyền riêng tư theo Trường dữ liệu
                        </h3>
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          Vai trò hiện tại của bạn: <strong>{perms.label}</strong>
                        </p>
                      </div>
                      {perms.canSubmitProposal && (
                        <button
                          type="button"
                          onClick={() => onOpenProposeContact(unit)}
                          className="px-3 py-1.5 rounded-md border border-stone-300 dark:border-stone-700 text-xs font-medium hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[36px] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                        >
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Đề xuất cập nhật liên hệ</span>
                        </button>
                      )}
                    </div>

                    <div className="bg-white dark:bg-[#141210] border border-stone-200 dark:border-stone-800 rounded-lg divide-y divide-stone-200 dark:divide-stone-800 text-xs">
                      {(
                        [
                          {
                            key: 'birthDate' as const,
                            label: 'Ngày tháng năm sinh đầy đủ',
                            level:
                              unit.fieldPrivacy?.birthDate ||
                              (unit.husband.deceased ? 'clan_members' : 'private'),
                            visible: canViewBirthDate,
                          },
                          {
                            key: 'contact' as const,
                            label: 'Số điện thoại, Zalo & MXH (Nhắc giỗ)',
                            level:
                              unit.fieldPrivacy?.contact ||
                              unit.contactChannels?.contactPrivacy ||
                              'private',
                            visible: canViewContact,
                          },
                          {
                            key: 'residence' as const,
                            label: 'Nơi ở hiện tại & Lịch sử cư trú',
                            level: unit.fieldPrivacy?.residence || unit.residencePrivacy || 'private',
                            visible: canViewResidence,
                          },
                          {
                            key: 'career' as const,
                            label: 'Quá trình công tác & Thành tích',
                            level: unit.fieldPrivacy?.career || 'clan_members',
                            visible: canViewCareer,
                          },
                          {
                            key: 'media' as const,
                            label: 'Ảnh chân dung & Tư liệu đính kèm',
                            level: unit.fieldPrivacy?.media || 'clan_members',
                            visible: canViewMedia,
                          },
                        ] as const
                      ).map((row) => (
                        <div
                          key={row.key}
                          className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-semibold text-sm text-stone-900 dark:text-stone-100">
                              {row.label}
                            </div>
                            <div className="text-stone-500 dark:text-stone-400 mt-0.5">
                              {row.visible
                                ? 'Đang hiển thị với vai trò hiện tại'
                                : 'Đang ẩn với vai trò hiện tại'}
                            </div>
                          </div>

                          {canDirectEdit ? (
                            <select
                              aria-label={`Quyền riêng tư cho ${row.label}`}
                              value={row.level}
                              onChange={(e) =>
                                handleUpdateFieldPrivacy(row.key, e.target.value as PrivacyLevel)
                              }
                              className="px-2.5 py-1.5 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-medium"
                            >
                              <option value="private">Riêng tư (Ban quản trị)</option>
                              <option value="family">Gia đình &amp; trực hệ gần</option>
                              <option value="branch_only">Chỉ thành viên trong chi</option>
                              <option value="clan_members">Thành viên toàn dòng họ</option>
                              <option value="public">Công khai (cả khách mời)</option>
                            </select>
                          ) : (
                            <span className="font-medium text-stone-700 dark:text-stone-300 inline-flex items-center gap-1">
                              <ShieldCheck className="w-3.5 h-3.5 text-stone-400" aria-hidden="true" />
                              <span>{getPrivacyLabelVi(row.level)}</span>
                            </span>
                          )}
                        </div>
                      ))}
                    </div>

                    {!unit.isDaughterGroup && !unit.husband.deceased && (
                      <div className="bg-white dark:bg-[#141210] border border-stone-200 dark:border-stone-800 rounded-lg p-4 space-y-2 text-xs">
                        <div className="font-semibold text-sm">Kênh liên hệ nhận nhắc giỗ (Zalo / MXH / SMS)</div>
                        {!canViewContact ? (
                          <div className="flex items-center gap-1.5 text-stone-500">
                            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Thông tin liên hệ được bảo vệ theo cấu hình riêng tư.</span>
                          </div>
                        ) : hasContactInfo ? (
                          <div className="font-mono-tabular text-stone-700 dark:text-stone-300">
                            {[
                              unit.contactChannels?.zaloId ? `Zalo: ${unit.contactChannels.zaloId}` : '',
                              unit.contactChannels?.phone ? `SMS: ${unit.contactChannels.phone}` : '',
                              unit.contactChannels?.socialHandle
                                ? `MXH: ${unit.contactChannels.socialHandle}`
                                : '',
                            ]
                              .filter(Boolean)
                              .join(' · ')}{' '}
                            ({unit.contactChannels?.notificationOptIn ? 'Đã bật Opt-in' : 'Chưa bật Opt-in'})
                          </div>
                        ) : (
                          <div className="text-stone-500 dark:text-stone-400">
                            Chưa thu thập thông tin Zalo / SĐT / MXH của thành viên này.
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                )}
              </div>
            </div>
          )}

          {/* Persistent Quick Navigation Footer */}
          <div className="sticky bottom-0 bg-[#F3EFE6] dark:bg-[#1E1B18] border-t border-stone-200 dark:border-stone-800 px-5 py-3 flex flex-wrap gap-2">
            {onHighlightOnTree && (
              <button
                type="button"
                onClick={() => onHighlightOnTree(unit.uid)}
                className="px-3 py-2 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[38px] flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Tô sáng trên phả đồ</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onQuickIncense(unit)}
              className="px-3 py-2 text-xs font-medium rounded-md border border-amber-700/40 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50 min-h-[38px] flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Flame className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Thắp hương</span>
            </button>
            {perms.canSubmitProposal && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenProposeEdit(unit)}
                  className="px-3 py-2 text-xs font-medium rounded-md bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 hover:opacity-90 min-h-[38px] flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <PenSquare className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Đề xuất sửa</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenProposeChild(unit)}
                  className="px-3 py-2 text-xs font-medium rounded-md bg-[#991B1B] text-white hover:bg-[#7F1D1D] min-h-[38px] whitespace-nowrap shrink-0"
                >
                  + Thêm con/hậu duệ
                </button>
              </>
            )}
          </div>
        </div>

        {/* Hidden Clean Multi-Page A4 Printable Sheet (Rendered ONLY during browser print) */}
        <div
          id="traditional-profile-print-sheet"
          className="hidden profile-print-container bg-white text-black p-8 font-serif-display"
        >
          <div className="border-2 border-stone-800 p-6 space-y-4">
            <div className="flex items-start justify-between border-b-2 border-[#991B1B] pb-3">
              <div>
                <div className="text-xs uppercase tracking-widest text-[#991B1B] font-bold">
                  GIA PHẢ DÒNG HỌ {familyName.toUpperCase()} · PHIẾU HỒ SƠ CÁ NHÂN
                </div>
                <h1 className="text-2xl font-bold mt-1">{primaryTitle}</h1>
                <div className="text-xs text-stone-700 mt-1">
                  {unit.generationLabel} · {unit.branchName} · {unit.sheet} · Mã {unit.paperId || unit.uid}
                </div>
              </div>
              {qrDataUrl && <img src={qrDataUrl} alt="QR" className="w-20 h-20 border p-1" />}
            </div>

            <div className="text-xs space-y-2 font-sans">
              <div>
                <strong>Tên tự/húy:</strong> {unit.courtesyName || 'Chưa cập nhật'} ·{' '}
                <strong>Ngày sinh:</strong> {birthDateQuickSummary}
              </div>
              <div>
                <strong>Cha:</strong>{' '}
                {parent ? formatPersonDisplayName(parent.husband.title, parent.husband.name) : 'Khởi tổ / Chưa ghi nhận'} ·{' '}
                <strong>Mẹ:</strong> {motherDisplay}
              </div>
              <div>
                <strong>Phối ngẫu:</strong> {spouseQuickSummary}
              </div>
              <div>
                <strong>Quê quán / Nơi sinh:</strong>{' '}
                {[unit.hometown, unit.birthPlace].filter(Boolean).join(' · ') || 'Chưa cập nhật'}
              </div>
              <div>
                <strong>Tiểu sử:</strong> {unit.biography || 'Chưa cập nhật tiểu sử tóm tắt.'}
              </div>
              <div>
                <strong>Nguồn &amp; Xác minh:</strong> {unit.sourceName || 'Phả đồ gốc V1.1'}
                {unit.sourceProvider ? ` · Cung cấp: ${unit.sourceProvider}` : ''}
                {unit.verifiedBy ? ` · Xác minh: ${unit.verifiedBy}` : ''}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
