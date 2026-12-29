import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BellRing,
  Building2,
  CheckCircle2,
  DatabaseZap,
  MessageSquare,
  Play,
  RotateCcw,
  Save,
  Settings2,
  ShieldAlert,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { DEFAULT_SYSTEM_SETTINGS } from '../data/seedData';
import type {
  ClanProfileSettings,
  ClanUnit,
  ContactChannels,
  IncenseTribute,
  MemberWallet,
  NotificationChannelId,
  NotificationDispatchLogItem,
  PlacedHallOffering,
  PrivacyLevel,
  SystemSettings,
  UiPreferences,
} from '../types/genealogy';
import { DEFAULT_CLAN_PROFILE, resolveClanProfile } from '../utils/clanProfile';
import {
  auditClanDataForAutomation,
  hasAnyReachableContact,
  reorderChannelPriority,
  simulateAnniversaryDispatchBatch,
} from '../utils/notificationWorkflow';
import { ROLE_PERMISSIONS } from '../utils/rbacAndState';
import { ClanProfileSettingsPanel } from './ClanProfileSettingsPanel';
import { MemberWalletSettingsPanel } from './MemberWalletSettingsPanel';

interface SystemSettingsPageProps {
  units: ClanUnit[];
  settings: SystemSettings;
  prefs: UiPreferences;
  dispatchLogs: NotificationDispatchLogItem[];
  wallet: MemberWallet;
  placedOfferings?: PlacedHallOffering[];
  tributes?: IncenseTribute[];
  firestoreConnected?: boolean | null;
  onSaveSettings: (next: SystemSettings) => void;
  onResetSettings: () => void;
  onUpdatePrefs: (patch: Partial<UiPreferences>) => void;
  onUpgradeAncestorDeathDate: (unitUid: string, lunarDeathDate: string, spouseOrder?: number) => void;
  onUpgradeDirectChildContact: (params: {
    unitUid: string;
    relation: 'Con trai trực thuộc' | 'Con gái trực thuộc';
    daughterOrder?: number;
    contact: ContactChannels;
  }) => void;
  onRunDispatchPreview: (logs: NotificationDispatchLogItem[]) => void;
  onOpenProfile: (uid: string) => void;
  onOpenProposeContact: (unit: ClanUnit) => void;
  onTopUpWallet: (
    mode: 'virtual_merit' | 'vnd_sandbox' | 'vnd_bank_adapter',
    amount: number,
    paymentChannelLabel?: string
  ) => { message: string; referenceCode?: string; transactionId?: string };
  onConfirmBankTopup: (transactionId: string) => { ok: boolean; message: string };
  onOpenAncestralHall: () => void;
}

type SettingsSectionTab =
  | 'clan_info'
  | 'automation'
  | 'data_upgrade'
  | 'dispatch_preview'
  | 'general'
  | 'wallet';

const CHANNEL_SHORT_LABEL: Record<NotificationChannelId, string> = {
  zalo: 'Zalo OA / ZNS',
  social: 'Mạng xã hội',
  sms: 'SMS',
  email: 'Email',
  web_push: 'Web Push',
};

export const SystemSettingsPage: React.FC<SystemSettingsPageProps> = ({
  units,
  settings,
  prefs,
  dispatchLogs,
  wallet,
  placedOfferings = [],
  tributes = [],
  firestoreConnected = null,
  onSaveSettings,
  onResetSettings,
  onUpdatePrefs,
  onUpgradeAncestorDeathDate,
  onUpgradeDirectChildContact,
  onRunDispatchPreview,
  onOpenProfile,
  onOpenProposeContact,
  onTopUpWallet,
  onConfirmBankTopup,
  onOpenAncestralHall,
}) => {
  const perms = ROLE_PERMISSIONS[prefs.activeRole];
  const canEditSystem = perms.canManageSystemSettings;

  const [activeSubTab, setActiveSubTab] = useState<SettingsSectionTab>('clan_info');
  const [draft, setDraft] = useState<SystemSettings>(() => ({
    ...settings,
    clanProfile: resolveClanProfile(settings),
  }));
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    setDraft({
      ...settings,
      clanProfile: resolveClanProfile(settings),
    });
  }, [settings]);

  // Data Upgrade filters & inline editors
  const [auditFilter, setAuditFilter] = useState<'all' | 'missing_date' | 'missing_contact' | 'ready'>('all');
  const [auditSearch, setAuditSearch] = useState('');
  const [editingDateUid, setEditingDateUid] = useState<string | null>(null);
  const [dateInput, setDateInput] = useState('');
  const [editingChildKey, setEditingChildKey] = useState<string | null>(null);
  const [childPhone, setChildPhone] = useState('');
  const [childZalo, setChildZalo] = useState('');
  const [childSocial, setChildSocial] = useState('');
  const [childSocialPlatform, setChildSocialPlatform] =
    useState<NonNullable<ContactChannels['socialPlatform']>>('facebook_messenger');
  const [childEmail, setChildEmail] = useState('');
  const [childPreferred, setChildPreferred] = useState<NotificationChannelId>('zalo');
  const [childOptIn, setChildOptIn] = useState(true);
  const [childPrivacy, setChildPrivacy] = useState<PrivacyLevel>('private');

  // Dispatch preview target selector
  const [previewScope, setPreviewScope] = useState<'all_with_date' | 'all_deceased_parents' | string>('all_deceased_parents');

  const auditSummary = useMemo(() => auditClanDataForAutomation(units), [units]);

  const filteredReadiness = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return auditSummary.readinessItems.filter((item) => {
      if (auditFilter === 'missing_date' && item.hasValidLunarDeathDate) return false;
      if (
        auditFilter === 'missing_contact' &&
        item.directChildrenWithContactCount === item.directChildren.length
      ) {
        return false;
      }
      if (
        auditFilter === 'ready' &&
        (!item.hasValidLunarDeathDate || item.directChildrenWithContactCount === 0)
      ) {
        return false;
      }
      if (!q) return true;
      const childNames = item.directChildren.map((c) => c.displayName.toLowerCase()).join(' ');
      return (
        item.ancestorDisplayName.toLowerCase().includes(q) ||
        item.branchName.toLowerCase().includes(q) ||
        item.paperId.toLowerCase().includes(q) ||
        childNames.includes(q)
      );
    });
  }, [auditSummary.readinessItems, auditFilter, auditSearch]);

  const updateAutomation = (patch: Partial<SystemSettings['anniversaryAutomation']>) => {
    setDraft((prev) => ({
      ...prev,
      anniversaryAutomation: {
        ...prev.anniversaryAutomation,
        ...patch,
      },
    }));
  };

  const updateAdapter = (
    channel: NotificationChannelId,
    patch: Partial<SystemSettings['anniversaryAutomation']['adapters'][NotificationChannelId]>
  ) => {
    setDraft((prev) => ({
      ...prev,
      anniversaryAutomation: {
        ...prev.anniversaryAutomation,
        adapters: {
          ...prev.anniversaryAutomation.adapters,
          [channel]: {
            ...prev.anniversaryAutomation.adapters[channel],
            ...patch,
          },
        },
      },
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditSystem) return;
    onSaveSettings(draft);
    setSavedNotice('Đã lưu cấu hình hệ thống & quy tắc thông báo giỗ tự động.');
    setTimeout(() => setSavedNotice(null), 4000);
  };

  const handleStartEditDate = (unitUid: string, current: string) => {
    setEditingDateUid(unitUid);
    setDateInput(current);
  };

  const handleSaveDate = (unitUid: string) => {
    if (!dateInput.trim()) return;
    onUpgradeAncestorDeathDate(unitUid, dateInput.trim());
    setEditingDateUid(null);
    setDateInput('');
  };

  const handleStartEditChild = (
    key: string,
    contact?: ContactChannels
  ) => {
    const alreadyHasContact = hasAnyReachableContact(contact);
    setEditingChildKey(key);
    setChildPhone(contact?.phone || '');
    setChildZalo(contact?.zaloId || '');
    setChildSocial(contact?.socialHandle || '');
    setChildSocialPlatform(contact?.socialPlatform || 'facebook_messenger');
    setChildEmail(contact?.email || '');
    setChildPreferred(contact?.preferredChannel || 'zalo');
    setChildOptIn(alreadyHasContact ? Boolean(contact?.notificationOptIn) : true);
    setChildPrivacy(contact?.contactPrivacy || 'private');
  };

  const handleSaveChildContact = (
    unitUid: string,
    relation: 'Con trai trực thuộc' | 'Con gái trực thuộc',
    daughterOrder?: number
  ) => {
    const nextContact: ContactChannels = {
      phone: childPhone.trim() || undefined,
      zaloId: childZalo.trim() || undefined,
      zaloOaFollowed: Boolean(childZalo.trim()),
      socialPlatform: childSocialPlatform,
      socialHandle: childSocial.trim() || undefined,
      email: childEmail.trim() || undefined,
      preferredChannel: childPreferred,
      notificationOptIn: childOptIn,
      contactPrivacy: childPrivacy,
      dataStatus:
        childPhone.trim() || childZalo.trim() || childSocial.trim() || childEmail.trim()
          ? 'verified'
          : 'uncollected',
    };

    onUpgradeDirectChildContact({
      unitUid,
      relation,
      daughterOrder,
      contact: nextContact,
    });
    setEditingChildKey(null);
  };

  const handleRunDryPreview = () => {
    const logs = simulateAnniversaryDispatchBatch(
      units,
      draft.anniversaryAutomation,
      draft.clanDisplayName,
      previewScope === 'all_with_date'
        ? { onlyUnitsWithLunarDate: true }
        : previewScope === 'all_deceased_parents'
        ? {}
        : { targetAncestorUid: previewScope }
    );
    onRunDispatchPreview(logs);
    setActiveSubTab('dispatch_preview');
  };

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
        <div>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-semibold text-stone-950 dark:text-stone-50">
            Cài đặt Hệ thống &amp; Luồng Thông báo Giỗ Tự động
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1 max-w-3xl">
            Cấu hình thời điểm kích hoạt nhắc giỗ trước ngày kỵ, thứ tự kênh gửi (Zalo OA / MXH / SMS),
            kiểm tra độ sẵn sàng dữ liệu của 152 cụm gia đình và nhắm đúng đối tượng con trực thuộc còn sống.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleRunDryPreview}
            className="px-4 py-2 text-sm font-medium rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center gap-2 min-h-[40px] whitespace-nowrap"
          >
            <Play className="w-4 h-4 text-[#991B1B] dark:text-red-400" aria-hidden="true" />
            <span>Chạy thử luồng nhắc giỗ</span>
          </button>

          {canEditSystem && (
            <button
              type="button"
              onClick={() => {
                onSaveSettings(draft);
                setSavedNotice('Đã lưu cấu hình hệ thống.');
                setTimeout(() => setSavedNotice(null), 4000);
              }}
              className="px-4 py-2 text-sm font-medium rounded-md bg-[#991B1B] hover:bg-[#7F1D1D] text-white flex items-center gap-2 min-h-[40px] whitespace-nowrap"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>Lưu cấu hình hệ thống</span>
            </button>
          )}
        </div>
      </div>

      {/* Role Notice if not Clan Admin */}
      {!canEditSystem && (
        <div
          role="note"
          className="border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 rounded-lg px-4 py-3 text-sm text-amber-950 dark:text-amber-200 flex items-start gap-3"
        >
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            Vai trò hiện tại (<strong>{perms.label}</strong>) chỉ được phép xem cấu hình và chạy xem trước luồng thông báo.
            Chỉ <strong>Quản trị dòng họ</strong> mới có quyền thay đổi cấu hình tự động hóa hoặc nâng cấp trực tiếp dữ liệu gốc.
          </div>
        </div>
      )}

      {savedNotice && (
        <div
          role="status"
          className="border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 rounded-lg px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div
        role="tablist"
        aria-label="Phân mục cài đặt hệ thống"
        className="inline-flex flex-wrap p-1 rounded-md bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 gap-1"
      >
        {[
          {
            id: 'clan_info' as const,
            label: '1. Thông tin dòng họ',
            icon: Building2,
          },
          {
            id: 'automation' as const,
            label: '2. Báo giỗ & Kênh gửi',
            icon: BellRing,
          },
          {
            id: 'data_upgrade' as const,
            label: `3. Nâng cấp Data (${auditSummary.deceasedUnitsWithLivingDirectChildrenCount})`,
            icon: DatabaseZap,
          },
          {
            id: 'dispatch_preview' as const,
            label: `4. Hàng đợi gửi (${dispatchLogs.length})`,
            icon: MessageSquare,
          },
          {
            id: 'general' as const,
            label: '5. Chung & Tiếp cận',
            icon: Settings2,
          },
          {
            id: 'wallet' as const,
            label: '6. Ví & Công đức',
            icon: Wallet,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              data-testid={`settings-subtab-${tab.id}`}
              aria-selected={active}
              onClick={() => setActiveSubTab(tab.id)}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-sm transition-colors flex items-center gap-2 min-h-[38px] whitespace-nowrap ${
                active
                  ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SECTION 0: CLAN PROFILE SETTINGS */}
      {activeSubTab === 'clan_info' && (
        <ClanProfileSettingsPanel
          profile={resolveClanProfile(draft)}
          canEdit={canEditSystem}
          firestoreConnected={firestoreConnected}
          onChangeDraft={(nextProfile: ClanProfileSettings) =>
            setDraft((prev) => ({
              ...prev,
              clanDisplayName: nextProfile.displayName,
              clanProfile: nextProfile,
            }))
          }
          onSaveProfile={(cleanProfile: ClanProfileSettings) => {
            const nextSettings: SystemSettings = {
              ...draft,
              clanDisplayName: cleanProfile.displayName,
              clanProfile: cleanProfile,
            };
            setDraft(nextSettings);
            onSaveSettings(nextSettings);
          }}
          onResetProfile={() => {
            const nextSettings: SystemSettings = {
              ...draft,
              clanDisplayName: DEFAULT_CLAN_PROFILE.displayName,
              clanProfile: { ...DEFAULT_CLAN_PROFILE },
            };
            setDraft(nextSettings);
            onSaveSettings(nextSettings);
          }}
        />
      )}

      {/* SECTION 1: AUTOMATION RULE & CHANNELS */}
      {activeSubTab === 'automation' && (
        <form onSubmit={handleSave} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Trigger Timing & Recipient Scope */}
            <section className="lg:col-span-5 border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-6 space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-3">
                <div>
                  <h2 className="font-serif-display text-xl font-semibold text-stone-950 dark:text-stone-50">
                    Quy tắc kích hoạt tự động
                  </h2>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                    Tính toán theo ngày giỗ Âm lịch (múi giờ Việt Nam UTC+7) và chỉ gửi tới người nhận hợp lệ.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium shrink-0">
                  <input
                    type="checkbox"
                    disabled={!canEditSystem}
                    checked={draft.anniversaryAutomation.enabled}
                    onChange={(e) => updateAutomation({ enabled: e.target.checked })}
                    className="w-4 h-4 accent-[#991B1B]"
                  />
                  <span>{draft.anniversaryAutomation.enabled ? 'Đang bật' : 'Đang tắt'}</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <label htmlFor="cfg-lead-days" className="block font-medium mb-1">
                    Số ngày báo trước
                  </label>
                  <input
                    id="cfg-lead-days"
                    type="number"
                    min={1}
                    max={30}
                    disabled={!canEditSystem}
                    value={draft.anniversaryAutomation.leadDaysBefore}
                    onChange={(e) =>
                      updateAutomation({
                        leadDaysBefore: Math.max(1, Math.min(30, Number(e.target.value) || 1)),
                      })
                    }
                    className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 font-mono-tabular min-h-[40px]"
                  />
                </div>

                <div>
                  <label htmlFor="cfg-send-hour" className="block font-medium mb-1">
                    Giờ kích hoạt gửi
                  </label>
                  <input
                    id="cfg-send-hour"
                    type="number"
                    min={0}
                    max={23}
                    disabled={!canEditSystem}
                    value={draft.anniversaryAutomation.sendHourLocal}
                    onChange={(e) =>
                      updateAutomation({
                        sendHourLocal: Math.max(0, Math.min(23, Number(e.target.value) || 8)),
                      })
                    }
                    className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 font-mono-tabular min-h-[40px]"
                  />
                </div>

                <div>
                  <label htmlFor="cfg-second-reminder" className="block font-medium mb-1">
                    Nhắc lại lần 2 trước
                  </label>
                  <select
                    id="cfg-second-reminder"
                    disabled={!canEditSystem}
                    value={draft.anniversaryAutomation.secondReminderHoursBefore}
                    onChange={(e) =>
                      updateAutomation({ secondReminderHoursBefore: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 min-h-[40px]"
                  >
                    <option value={0}>Không gửi nhắc lần 2</option>
                    <option value={6}>Trước 6 giờ</option>
                    <option value={12}>Trước 12 giờ</option>
                    <option value={24}>Trước 24 giờ</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="cfg-dedup-hours" className="block font-medium mb-1">
                    Chống gửi trùng
                  </label>
                  <input
                    id="cfg-dedup-hours"
                    type="number"
                    min={1}
                    max={168}
                    disabled={!canEditSystem}
                    value={draft.anniversaryAutomation.deduplicateWindowHours}
                    onChange={(e) =>
                      updateAutomation({
                        deduplicateWindowHours: Math.max(1, Number(e.target.value) || 24),
                      })
                    }
                    className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 font-mono-tabular min-h-[40px]"
                  />
                </div>

                <div>
                  <label htmlFor="cfg-quiet-start" className="block font-medium mb-1">
                    Giờ yên lặng bắt đầu
                  </label>
                  <input
                    id="cfg-quiet-start"
                    type="number"
                    min={18}
                    max={23}
                    disabled={!canEditSystem}
                    value={draft.anniversaryAutomation.quietHoursStart}
                    onChange={(e) =>
                      updateAutomation({
                        quietHoursStart: Math.max(18, Math.min(23, Number(e.target.value) || 21)),
                      })
                    }
                    className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 font-mono-tabular min-h-[40px]"
                  />
                </div>

                <div>
                  <label htmlFor="cfg-quiet-end" className="block font-medium mb-1">
                    Giờ yên lặng kết thúc
                  </label>
                  <input
                    id="cfg-quiet-end"
                    type="number"
                    min={4}
                    max={10}
                    disabled={!canEditSystem}
                    value={draft.anniversaryAutomation.quietHoursEnd}
                    onChange={(e) =>
                      updateAutomation({
                        quietHoursEnd: Math.max(4, Math.min(10, Number(e.target.value) || 7)),
                      })
                    }
                    className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 font-mono-tabular min-h-[40px]"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-stone-200 dark:border-stone-800 text-sm">
                <div>
                  <label htmlFor="cfg-recipient-scope" className="block font-medium mb-1">
                    Đối tượng nhận thông báo tự động
                  </label>
                  <select
                    id="cfg-recipient-scope"
                    disabled={!canEditSystem}
                    value={draft.anniversaryAutomation.recipientScope}
                    onChange={(e) =>
                      updateAutomation({
                        recipientScope: e.target.value as
                          | 'direct_children_only'
                          | 'direct_children_and_spouses',
                      })
                    }
                    className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 min-h-[40px]"
                  >
                    <option value="direct_children_only">
                      Chỉ con trực thuộc còn sống (Con trai &amp; Con gái ruột)
                    </option>
                    <option value="direct_children_and_spouses">
                      Con trực thuộc &amp; dâu/rể trực thuộc còn sống
                    </option>
                  </select>
                </div>

                <label className="flex items-start gap-2.5 cursor-pointer text-xs text-stone-700 dark:text-stone-300">
                  <input
                    type="checkbox"
                    disabled={!canEditSystem}
                    checked={draft.anniversaryAutomation.excludeDeceasedAndUnknown}
                    onChange={(e) =>
                      updateAutomation({ excludeDeceasedAndUnknown: e.target.checked })
                    }
                    className="w-4 h-4 mt-0.5 accent-[#991B1B]"
                  />
                  <span>
                    Tự động loại trừ người đã khuất và các hồ sơ chưa rõ tên (<code className="font-mono-tabular">[?]</code>).
                  </span>
                </label>
              </div>
            </section>

            {/* Right: Channel Priority & Honest Adapter Configurations */}
            <section className="lg:col-span-7 border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-6 space-y-4">
              <div className="border-b border-stone-200 dark:border-stone-800 pb-3">
                <h2 className="font-serif-display text-xl font-semibold text-stone-950 dark:text-stone-50">
                  Thứ tự ưu tiên kênh gửi (Zalo / MXH / SMS / Email)
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                  Khi kích hoạt trước {draft.anniversaryAutomation.leadDaysBefore} ngày, hệ thống chọn kênh đầu tiên
                  có dữ liệu liên hệ của con trực thuộc và đã bật đồng ý nhận tin (Opt-in). Nếu kênh trước thiếu dữ liệu hoặc lỗi sẽ chuyển sang kênh dự phòng kế tiếp.
                </p>
              </div>

              <div className="space-y-3">
                {draft.anniversaryAutomation.channelPriority.map((ch, idx) => {
                  const adapter = draft.anniversaryAutomation.adapters[ch];
                  return (
                    <div
                      key={ch}
                      className="border border-stone-200 dark:border-stone-800 rounded-md p-4 bg-[#FBF9F5]/60 dark:bg-stone-900/50 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="font-mono-tabular text-xs font-semibold text-stone-500 dark:text-stone-400">
                              Ưu tiên #{idx + 1}
                            </span>
                            <span className="font-semibold text-sm text-stone-950 dark:text-stone-50">
                              {adapter.label}
                            </span>
                            <span aria-hidden="true" className="text-stone-400">·</span>
                            <span className="text-xs text-amber-700 dark:text-amber-400 font-medium whitespace-nowrap">
                              {adapter.configured
                                ? 'Đã cấu hình máy chủ'
                                : 'Chưa cấu hình API'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={!canEditSystem || idx === 0}
                            onClick={() =>
                              updateAutomation({
                                channelPriority: reorderChannelPriority(
                                  draft.anniversaryAutomation.channelPriority,
                                  ch,
                                  'up'
                                ),
                              })
                            }
                            aria-label={`Tăng ưu tiên kênh ${adapter.label}`}
                            className="p-1.5 rounded border border-stone-300 dark:border-stone-700 disabled:opacity-35 hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[32px] min-w-[32px] flex items-center justify-center"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={
                              !canEditSystem ||
                              idx === draft.anniversaryAutomation.channelPriority.length - 1
                            }
                            onClick={() =>
                              updateAutomation({
                                channelPriority: reorderChannelPriority(
                                  draft.anniversaryAutomation.channelPriority,
                                  ch,
                                  'down'
                                ),
                              })
                            }
                            aria-label={`Giảm ưu tiên kênh ${adapter.label}`}
                            className="p-1.5 rounded border border-stone-300 dark:border-stone-700 disabled:opacity-35 hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[32px] min-w-[32px] flex items-center justify-center"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <label className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer ml-1">
                            <input
                              type="checkbox"
                              disabled={!canEditSystem}
                              checked={adapter.enabled}
                              onChange={(e) =>
                                updateAdapter(ch, { enabled: e.target.checked })
                              }
                              className="w-4 h-4 accent-[#991B1B]"
                            />
                            <span>Bật</span>
                          </label>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <span className="text-stone-500 dark:text-stone-400">Nhà cung cấp: </span>
                          <span className="font-medium text-stone-800 dark:text-stone-200">
                            {adapter.providerName}
                          </span>
                        </div>
                        <div>
                          <span className="text-stone-500 dark:text-stone-400">Biến môi trường backend: </span>
                          <code className="font-mono-tabular text-stone-700 dark:text-stone-300">
                            {adapter.envVarKeys.join(', ')}
                          </code>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                        <label
                          htmlFor={`hint-${ch}`}
                          className="text-xs text-stone-600 dark:text-stone-400 shrink-0"
                        >
                          Mã OA / Brandname / Kênh mẫu (không nhập mật khẩu):
                        </label>
                        <input
                          id={`hint-${ch}`}
                          type="text"
                          disabled={!canEditSystem}
                          value={adapter.endpointOrAccountHint}
                          onChange={(e) =>
                            updateAdapter(ch, { endpointOrAccountHint: e.target.value })
                          }
                          placeholder={
                            ch === 'zalo'
                              ? 'Ví dụ: OA Gia Phả Họ Đỗ (ID định danh công khai)'
                              : ch === 'sms'
                              ? 'Ví dụ: Brandname HODO_TUHUY'
                              : 'Ví dụ: Trang/Nhóm liên lạc dòng họ'
                          }
                          className="flex-1 px-2.5 py-1.5 text-xs rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[34px]"
                        />
                      </div>

                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        {adapter.honestStatusNote}
                      </p>
                    </div>
                  );
                })}
              </div>

              {canEditSystem && (
                <div className="pt-2 flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDraft(DEFAULT_SYSTEM_SETTINGS);
                      onResetSettings();
                      setSavedNotice('Đã khôi phục cài đặt mặc định.');
                    }}
                    className="px-3.5 py-2 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center gap-1.5 min-h-[40px]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Khôi phục mặc định</span>
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium rounded-md bg-[#991B1B] hover:bg-[#7F1D1D] text-white flex items-center gap-1.5 min-h-[40px]"
                  >
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Lưu cấu hình luồng nhắc giỗ</span>
                  </button>
                </div>
              )}
            </section>
          </div>
        </form>
      )}

      {/* SECTION 2: DATA AUDIT & DIRECT-CHILDREN UPGRADE */}
      {activeSubTab === 'data_upgrade' && (
        <section className="space-y-6">
          {/* 4-column Audit Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-4">
              <div className="text-xs text-stone-500 dark:text-stone-400">
                Cụ đã khuất có con trực thuộc
              </div>
              <div className="text-2xl font-semibold font-mono-tabular mt-1 text-stone-950 dark:text-stone-50">
                {auditSummary.deceasedUnitsWithLivingDirectChildrenCount}
                <span className="text-xs font-normal text-stone-500 dark:text-stone-400 ml-1.5">
                  / {auditSummary.deceasedAncestorUnitsCount} cụ đã khuất
                </span>
              </div>
            </div>

            <div className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-4">
              <div className="text-xs text-stone-500 dark:text-stone-400">
                Con trực thuộc còn sống
              </div>
              <div className="text-2xl font-semibold font-mono-tabular mt-1 text-stone-950 dark:text-stone-50">
                {auditSummary.totalLivingDirectChildrenCount}
                <span className="text-xs font-normal text-stone-500 dark:text-stone-400 ml-1.5">
                  ({auditSummary.totalLivingDirectSonsCount} trai · {auditSummary.totalLivingDirectDaughtersCount} gái)
                </span>
              </div>
            </div>

            <div className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-4">
              <div className="text-xs text-stone-500 dark:text-stone-400">
                Đã có Ngày giỗ Âm lịch
              </div>
              <div className="text-2xl font-semibold font-mono-tabular mt-1 text-[#991B1B] dark:text-red-400">
                {auditSummary.unitsWithLunarDeathDateCount}
                <span className="text-xs font-normal text-stone-500 dark:text-stone-400 ml-1.5">
                  / {auditSummary.deceasedUnitsWithLivingDirectChildrenCount} cụm
                </span>
              </div>
            </div>

            <div className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-4">
              <div className="text-xs text-stone-500 dark:text-stone-400">
                Con có Zalo / MXH / SMS &amp; Opt-in
              </div>
              <div className="text-2xl font-semibold font-mono-tabular mt-1 text-emerald-700 dark:text-emerald-400">
                {auditSummary.livingDirectChildrenWithContactCount}
                <span className="text-xs font-normal text-stone-500 dark:text-stone-400 ml-1.5">
                  / {auditSummary.totalLivingDirectChildrenCount} người
                </span>
              </div>
            </div>
          </div>

          <div className="border border-stone-200 dark:border-stone-800 bg-[#F3EFE6]/60 dark:bg-[#1E1B18] rounded-lg p-4 text-xs sm:text-sm text-stone-700 dark:text-stone-300">
            <strong>Kết quả kiểm tra tệp gốc V1.1:</strong> Tệp phả đồ hiện có{' '}
            <strong className="font-mono-tabular">{auditSummary.deceasedUnitsWithLivingDirectChildrenCount}</strong>{' '}
            cụ đã khuất có con trực thuộc còn sống (<strong className="font-mono-tabular">{auditSummary.totalLivingDirectChildrenCount}</strong>{' '}
            người con), nhưng bản JSON V1.1 ban đầu chưa lưu trường <code className="font-mono-tabular">lunarDeathDate</code> và{' '}
            <code className="font-mono-tabular">contactChannels</code>. Bạn có thể bổ sung trực tiếp ngay dưới đây (với quyền Quản trị) hoặc gửi Đề xuất chỉnh sửa; hệ thống không tự bịa số điện thoại giả.
          </div>

          {/* Search & Filter Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="inline-flex flex-wrap p-1 rounded-md bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 gap-1">
              {[
                { id: 'all' as const, label: `Tất cả (${auditSummary.readinessItems.length})` },
                { id: 'missing_date' as const, label: 'Thiếu ngày giỗ' },
                { id: 'missing_contact' as const, label: 'Thiếu Zalo/MXH/SMS' },
                { id: 'ready' as const, label: 'Đã sẵn sàng dữ liệu' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setAuditFilter(f.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors min-h-[34px] ${
                    auditFilter === f.id
                      ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                      : 'text-stone-600 dark:text-stone-400'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="w-full sm:w-72">
              <label htmlFor="audit-search" className="sr-only">
                Tìm theo tên cụ hoặc con trực thuộc
              </label>
              <input
                id="audit-search"
                type="search"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Tìm tên cụ, nhánh, mã hoặc tên con..."
                className="w-full px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[38px]"
              />
            </div>
          </div>

          {/* Readiness List */}
          <div className="space-y-4">
            {filteredReadiness.map((item) => {
              const unitObj = units.find((u) => u.uid === item.unitUid);
              const isEditingDate = editingDateUid === item.unitUid;
              return (
                <article
                  key={item.unitUid}
                  className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-5 space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 border-b border-stone-200/80 dark:border-stone-800 pb-3">
                    <div>
                      <div className="text-xs text-stone-500 dark:text-stone-400 flex flex-wrap items-center gap-x-2">
                        <span className="font-mono-tabular">[{item.paperId || item.unitUid}]</span>
                        <span aria-hidden="true">·</span>
                        <span>Đời {item.generation}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.branchName}</span>
                        {!item.hasDeceasedPatriarch && item.deceasedSpouses.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-amber-700 dark:text-amber-400 font-medium">
                              Giỗ Mẹ ({item.deceasedSpouses.map((s) => s.displayName).join(', ')})
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="text-lg font-semibold text-stone-950 dark:text-stone-50 mt-0.5">
                        <button
                          type="button"
                          onClick={() => onOpenProfile(item.unitUid)}
                          className="hover:underline underline-offset-2 text-left"
                        >
                          {item.ancestorDisplayName}
                        </button>
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isEditingDate ? (
                        <div className="flex items-center gap-2">
                          <label htmlFor={`date-edit-${item.unitUid}`} className="sr-only">
                            Ngày giỗ Âm lịch cho {item.ancestorDisplayName}
                          </label>
                          <input
                            id={`date-edit-${item.unitUid}`}
                            type="text"
                            value={dateInput}
                            onChange={(e) => setDateInput(e.target.value)}
                            placeholder="VD: 15/02 Âm lịch"
                            className="px-2.5 py-1.5 text-xs rounded border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 min-h-[34px] w-40"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveDate(item.unitUid)}
                            className="px-3 py-1.5 text-xs font-medium rounded bg-[#991B1B] text-white min-h-[34px]"
                          >
                            Lưu
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingDateUid(null)}
                            className="px-2.5 py-1.5 text-xs rounded border border-stone-300 dark:border-stone-700 min-h-[34px]"
                          >
                            Hủy
                          </button>
                        </div>
                      ) : (
                        <>
                          <span
                            className={`text-xs font-medium ${
                              item.hasValidLunarDeathDate
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            Ngày giỗ Âm lịch:{' '}
                            {item.hasValidLunarDeathDate
                              ? item.lunarDeathDate
                              : 'Chưa thu thập'}
                          </span>
                          {canEditSystem ? (
                            <button
                              type="button"
                              onClick={() =>
                                handleStartEditDate(item.unitUid, item.lunarDeathDate)
                              }
                              className="px-2.5 py-1 text-xs font-medium rounded border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[32px]"
                            >
                              {item.hasValidLunarDeathDate ? 'Sửa ngày giỗ' : '+ Nhập ngày giỗ'}
                            </button>
                          ) : (
                            unitObj && (
                              <button
                                type="button"
                                onClick={() => onOpenProposeContact(unitObj)}
                                className="px-2.5 py-1 text-xs font-medium rounded border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[32px]"
                              >
                                Đề xuất bổ sung
                              </button>
                            )
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  {/* Direct Children Recipients List */}
                  <div className="space-y-2">
                    <div className="text-xs font-medium text-stone-600 dark:text-stone-400 tabular-nums">
                      Con trực thuộc còn sống ({item.directChildren.length} người ·{' '}
                      {item.directChildrenWithContactCount} đã có kênh nhận tin):
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {item.directChildren.map((child) => {
                        const childKey = `${item.unitUid}__${child.personId}`;
                        const isEditingChild = editingChildKey === childKey;
                        const hasContact = hasAnyReachableContact(child.contactChannels);
                        const optedIn = Boolean(child.contactChannels?.notificationOptIn);

                        return (
                          <div
                            key={child.personId}
                            className="border border-stone-200 dark:border-stone-800 rounded-md p-3 bg-[#FBF9F5]/60 dark:bg-stone-900/40 space-y-2 text-xs"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="font-semibold text-sm text-stone-900 dark:text-stone-100">
                                  {child.displayName}
                                </div>
                                <div className="text-stone-500 dark:text-stone-400">
                                  {child.relation} ·{' '}
                                  {hasContact && optedIn ? (
                                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                                      Sẵn sàng nhận tin
                                    </span>
                                  ) : hasContact ? (
                                    <span className="text-amber-700 dark:text-amber-400">
                                      Đã có SĐT/Kênh nhưng chưa bật Opt-in
                                    </span>
                                  ) : (
                                    <span className="text-stone-500 dark:text-stone-400">
                                      Chưa thu thập Zalo / MXH / SMS
                                    </span>
                                  )}
                                </div>
                              </div>

                              {canEditSystem && !isEditingChild && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleStartEditChild(childKey, child.contactChannels)
                                  }
                                  className="px-2.5 py-1 rounded border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 shrink-0 min-h-[30px]"
                                >
                                  {hasContact ? 'Cập nhật kênh' : '+ Thêm Zalo/MXH/SMS'}
                                </button>
                              )}
                            </div>

                            {hasContact && !isEditingChild && (
                              <div className="text-stone-600 dark:text-stone-400 flex flex-wrap gap-x-3 gap-y-1 font-mono-tabular">
                                {child.contactChannels?.zaloId && (
                                  <span>Zalo: {child.contactChannels.zaloId}</span>
                                )}
                                {child.contactChannels?.phone && (
                                  <span>SĐT/SMS: {child.contactChannels.phone}</span>
                                )}
                                {child.contactChannels?.socialHandle && (
                                  <span>MXH: {child.contactChannels.socialHandle}</span>
                                )}
                              </div>
                            )}

                            {isEditingChild && (
                              <div className="pt-2 border-t border-stone-200 dark:border-stone-800 space-y-2">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  <div>
                                    <label htmlFor={`zalo-${childKey}`} className="block mb-0.5 text-stone-600 dark:text-stone-400">
                                      Zalo ID / SĐT Zalo
                                    </label>
                                    <input
                                      id={`zalo-${childKey}`}
                                      type="text"
                                      value={childZalo}
                                      onChange={(e) => setChildZalo(e.target.value)}
                                      placeholder="Zalo ID hoặc SĐT đăng ký"
                                      className="w-full px-2 py-1.5 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[34px]"
                                    />
                                  </div>
                                  <div>
                                    <label htmlFor={`phone-${childKey}`} className="block mb-0.5 text-stone-600 dark:text-stone-400">
                                      Số điện thoại (SMS)
                                    </label>
                                    <input
                                      id={`phone-${childKey}`}
                                      type="text"
                                      value={childPhone}
                                      onChange={(e) => setChildPhone(e.target.value)}
                                      placeholder="09xxxxxxxx"
                                      className="w-full px-2 py-1.5 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[34px]"
                                    />
                                  </div>
                                  <div>
                                    <label htmlFor={`social-${childKey}`} className="block mb-0.5 text-stone-600 dark:text-stone-400">
                                      MXH ({childSocialPlatform === 'facebook_messenger' ? 'Messenger' : 'Telegram'})
                                    </label>
                                    <input
                                      id={`social-${childKey}`}
                                      type="text"
                                      value={childSocial}
                                      onChange={(e) => setChildSocial(e.target.value)}
                                      placeholder="@username hoặc link hồ sơ"
                                      className="w-full px-2 py-1.5 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[34px]"
                                    />
                                  </div>
                                  <div>
                                    <label htmlFor={`pref-${childKey}`} className="block mb-0.5 text-stone-600 dark:text-stone-400">
                                      Kênh ưu tiên
                                    </label>
                                    <select
                                      id={`pref-${childKey}`}
                                      value={childPreferred}
                                      onChange={(e) =>
                                        setChildPreferred(e.target.value as NotificationChannelId)
                                      }
                                      className="w-full px-2 py-1.5 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[34px]"
                                    >
                                      <option value="zalo">Zalo OA</option>
                                      <option value="social">Mạng xã hội</option>
                                      <option value="sms">SMS</option>
                                      <option value="email">Email</option>
                                    </select>
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={childOptIn}
                                      onChange={(e) => setChildOptIn(e.target.checked)}
                                      className="w-4 h-4 accent-[#991B1B]"
                                    />
                                    <span>Đồng ý nhận nhắc giỗ tự động</span>
                                  </label>

                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setEditingChildKey(null)}
                                      className="px-2.5 py-1 rounded border border-stone-300 dark:border-stone-700 min-h-[32px]"
                                    >
                                      Hủy
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleSaveChildContact(
                                          child.unitUid,
                                          child.relation as
                                            | 'Con trai trực thuộc'
                                            | 'Con gái trực thuộc',
                                          child.daughterOrder
                                        )
                                      }
                                      className="px-3 py-1 rounded bg-[#991B1B] text-white font-medium min-h-[32px]"
                                    >
                                      Lưu liên hệ
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* SECTION 3: DRY-RUN DISPATCH QUEUE PREVIEW */}
      {activeSubTab === 'dispatch_preview' && (
        <section className="space-y-5">
          <div className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-serif-display text-xl font-semibold text-stone-950 dark:text-stone-50">
                Kiểm tra hàng đợi gửi thử
              </h2>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                Hệ thống quét chính xác con trực thuộc còn sống của các cụ đã khuất, áp dụng quy tắc{' '}
                <strong>trước {draft.anniversaryAutomation.leadDaysBefore} ngày</strong> và thứ tự kênh{' '}
                <span className="font-medium">
                  {draft.anniversaryAutomation.channelPriority
                    .map((c) => CHANNEL_SHORT_LABEL[c])
                    .join(' → ')}
                </span>
                . Không có tin nhắn thật nào được gửi khi chưa gắn API key máy chủ.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <label htmlFor="preview-scope" className="sr-only">
                Phạm vi quét hàng đợi
              </label>
              <select
                id="preview-scope"
                value={previewScope}
                onChange={(e) => setPreviewScope(e.target.value)}
                className="px-3 py-2 text-xs rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 min-h-[40px]"
              >
                <option value="all_deceased_parents">
                  Tất cả {auditSummary.deceasedUnitsWithLivingDirectChildrenCount} cụ có con trực thuộc
                </option>
                <option value="all_with_date">
                  Chỉ các cụ đã có Ngày giỗ Âm lịch ({auditSummary.unitsWithLunarDeathDateCount})
                </option>
                {auditSummary.readinessItems.map((it) => (
                  <option key={it.unitUid} value={it.unitUid}>
                    {it.ancestorDisplayName} ({it.directChildren.length} con)
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleRunDryPreview}
                className="px-4 py-2 text-xs font-medium rounded-md bg-[#991B1B] hover:bg-[#7F1D1D] text-white flex items-center gap-1.5 min-h-[40px]"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Quét &amp; Tạo hàng đợi mẫu</span>
              </button>
            </div>
          </div>

          {dispatchLogs.length === 0 ? (
            <div className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-8 text-center text-sm text-stone-500 dark:text-stone-400">
              Bấm nút <strong>Quét &amp; Tạo hàng đợi mẫu</strong> để xem chính xác những người con trực thuộc nào sẽ nhận thông báo trước{' '}
              {draft.anniversaryAutomation.leadDaysBefore} ngày giỗ và trạng thái từng kênh Zalo / MXH / SMS.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="text-xs text-stone-600 dark:text-stone-400 flex flex-wrap gap-x-4 gap-y-1 tabular-nums">
                <span>
                  Tổng mục quét: <strong>{dispatchLogs.length}</strong>
                </span>
                <span className="text-emerald-700 dark:text-emerald-400">
                  Đủ dữ liệu (Chờ cấu hình API):{' '}
                  <strong>
                    {
                      dispatchLogs.filter(
                        (l) => l.status === 'blocked_no_api_key' || l.status === 'queued_sandbox'
                      ).length
                    }
                  </strong>
                </span>
                <span className="text-amber-700 dark:text-amber-400">
                  Thiếu ngày giỗ Âm lịch:{' '}
                  <strong>
                    {dispatchLogs.filter((l) => l.status === 'skipped_missing_date').length}
                  </strong>
                </span>
                <span>
                  Thiếu SĐT/Zalo/MXH hoặc chưa Opt-in:{' '}
                  <strong>
                    {
                      dispatchLogs.filter(
                        (l) => l.status === 'skipped_no_contact' || l.status === 'skipped_opted_out'
                      ).length
                    }
                  </strong>
                </span>
              </div>

              <div className="space-y-3">
                {dispatchLogs.map((log) => (
                  <article
                    key={log.id}
                    className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-4 space-y-2 text-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-xs text-stone-500 dark:text-stone-400 flex flex-wrap items-center gap-x-2">
                          <span>Giỗ: <strong>{log.ancestorName}</strong></span>
                          <span aria-hidden="true">·</span>
                          <span>Ngày kỵ: {log.lunarDeathDate}</span>
                          <span aria-hidden="true">·</span>
                          <span>Kích hoạt: {log.triggerOffsetLabel}</span>
                        </div>
                        <div className="font-semibold text-stone-950 dark:text-stone-50 mt-0.5 flex items-center gap-2">
                          <UserCheck className="w-4 h-4 text-stone-500 shrink-0" aria-hidden="true" />
                          <span>
                            {log.recipientName} ({log.recipientRelation})
                          </span>
                        </div>
                      </div>

                      <div className="text-xs font-medium text-right">
                        <div
                          className={
                            log.status === 'blocked_no_api_key' || log.status === 'queued_sandbox'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }
                        >
                          {log.selectedChannel
                            ? `Kênh chọn: ${CHANNEL_SHORT_LABEL[log.selectedChannel]}`
                            : 'Chưa chọn được kênh'}
                        </div>
                        <div className="text-stone-500 dark:text-stone-400 mt-0.5">
                          {log.statusReason}
                        </div>
                      </div>
                    </div>

                    <div className="p-3 rounded bg-[#FBF9F5] dark:bg-stone-900 border border-stone-200/70 dark:border-stone-800 text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
                      <span className="font-medium text-stone-500 dark:text-stone-400">
                        Nội dung tin nhắn dự kiến:{' '}
                      </span>
                      {log.messagePreview}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* SECTION 4: GENERAL SYSTEM & ACCESSIBILITY */}
      {activeSubTab === 'general' && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-6 space-y-4 text-sm">
            <h2 className="font-serif-display text-xl font-semibold text-stone-950 dark:text-stone-50 border-b border-stone-200 dark:border-stone-800 pb-3">
              Cấu hình dòng họ &amp; Quyền riêng tư
            </h2>

            <div>
              <label htmlFor="sys-clan-name" className="block font-medium mb-1">
                Tên hiển thị dòng họ
              </label>
              <input
                id="sys-clan-name"
                type="text"
                disabled={!canEditSystem}
                value={draft.clanDisplayName}
                onChange={(e) => {
                  const val = e.target.value;
                  setDraft((prev) => ({
                    ...prev,
                    clanDisplayName: val,
                    clanProfile: {
                      ...resolveClanProfile(prev),
                      displayName: val,
                    },
                  }));
                }}
                className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 min-h-[40px]"
              />
            </div>

            <div>
              <label htmlFor="sys-default-privacy" className="block font-medium mb-1">
                Quyền riêng tư mặc định cho thành viên còn sống
              </label>
              <select
                id="sys-default-privacy"
                disabled={!canEditSystem}
                value={draft.defaultPrivacyForLiving}
                onChange={(e) =>
                  setDraft({ ...draft, defaultPrivacyForLiving: e.target.value as PrivacyLevel })
                }
                className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 min-h-[40px]"
              >
                <option value="private">Riêng tư (Khuyến nghị — chỉ người có quyền mới xem SĐT/Nơi ở)</option>
                <option value="branch_only">Chỉ thành viên trong chi</option>
                <option value="clan_members">Thành viên dòng họ đã duyệt</option>
              </select>
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer text-xs text-stone-700 dark:text-stone-300 pt-1">
              <input
                type="checkbox"
                disabled={!canEditSystem}
                checked={draft.requireApprovalForCoreLineage}
                onChange={(e) =>
                  setDraft({ ...draft, requireApprovalForCoreLineage: e.target.checked })
                }
                className="w-4 h-4 mt-0.5 accent-[#991B1B]"
              />
              <span>
                Bắt buộc mọi sửa đổi huyết thống cốt lõi đi qua quy trình Đề xuất &amp; Duyệt kèm nhật ký kiểm toán.
              </span>
            </label>

            {canEditSystem && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onSaveSettings(draft);
                    setSavedNotice('Đã lưu cấu hình chung.');
                  }}
                  className="px-4 py-2 text-xs font-medium rounded-md bg-[#991B1B] text-white min-h-[40px]"
                >
                  Lưu cấu hình chung
                </button>
              </div>
            )}
          </div>

          <div className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-6 space-y-4 text-sm">
            <h2 className="font-serif-display text-xl font-semibold text-stone-950 dark:text-stone-50 border-b border-stone-200 dark:border-stone-800 pb-3">
              Giao diện theo độ tuổi &amp; Nhu cầu sử dụng
            </h2>

            <div className="space-y-3">
              <label className="flex items-center justify-between gap-3 py-2 border-b border-stone-200/70 dark:border-stone-800/70 cursor-pointer">
                <div>
                  <div className="font-medium">Chế độ dễ đọc</div>
                  <div className="text-xs text-stone-500 dark:text-stone-400">
                    Chữ lớn, nút bấm lớn, ưu tiên danh sách phả hệ thay cho kéo thả phức tạp.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.elderMode}
                  onChange={(e) => onUpdatePrefs({ elderMode: e.target.checked })}
                  className="w-5 h-5 accent-[#991B1B]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 py-2 border-b border-stone-200/70 dark:border-stone-800/70 cursor-pointer">
                <div>
                  <div className="font-medium">Độ tương phản cao</div>
                  <div className="text-xs text-stone-500 dark:text-stone-400">
                    Tăng độ đậm chữ và đường viền phân tách.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.highContrast}
                  onChange={(e) => onUpdatePrefs({ highContrast: e.target.checked })}
                  className="w-5 h-5 accent-[#991B1B]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 py-2 border-b border-stone-200/70 dark:border-stone-800/70 cursor-pointer">
                <div>
                  <div className="font-medium">Giảm hiệu ứng chuyển động</div>
                  <div className="text-xs text-stone-500 dark:text-stone-400">
                    Hạn chế hiệu ứng chuyển cảnh cho người nhạy cảm chuyển động.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.reducedMotion}
                  onChange={(e) => onUpdatePrefs({ reducedMotion: e.target.checked })}
                  className="w-5 h-5 accent-[#991B1B]"
                />
              </label>

              <div className="flex items-center justify-between gap-3 py-2">
                <div>
                  <div className="font-medium">Giao diện Sáng / Tối</div>
                  <div className="text-xs text-stone-500 dark:text-stone-400">
                    Chuyển đổi tông giấy lưu trữ sáng hoặc nền tối dịu mắt.
                  </div>
                </div>
                <select
                  aria-label="Chọn giao diện sáng hoặc tối"
                  value={prefs.theme}
                  onChange={(e) =>
                    onUpdatePrefs({ theme: e.target.value as 'light' | 'dark' })
                  }
                  className="px-3 py-1.5 text-xs rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 min-h-[38px]"
                >
                  <option value="light">Nền Sáng</option>
                  <option value="dark">Nền Tối</option>
                </select>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 5: MEMBER WALLET, CÔNG ĐỨC & PURCHASE HISTORY */}
      {activeSubTab === 'wallet' && (
        <MemberWalletSettingsPanel
          wallet={wallet}
          placedOfferings={placedOfferings}
          tributes={tributes}
          reducedMotion={prefs.reducedMotion}
          canConfirmBankTopup={perms.canReconcileFunds || canEditSystem}
          isOffline={prefs.isOfflineSimulated}
          onTopUpWallet={onTopUpWallet}
          onConfirmBankTopup={onConfirmBankTopup}
          onOpenAncestralHall={onOpenAncestralHall}
        />
      )}
    </div>
  );
};
