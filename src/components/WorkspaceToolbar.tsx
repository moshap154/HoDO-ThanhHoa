import React from 'react';
import {
  AlertTriangle,
  Contrast,
  Eye,
  Globe,
  LogIn,
  LogOut,
  Moon,
  RefreshCw,
  Share2,
  Shield,
  Sun,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type {
  AppLanguage,
  AuthSessionState,
  FontScalePreset,
  OfflineQueueItem,
  RoleId,
  UiDensityMode,
  UiPreferences,
} from '../types/genealogy';
import { ROLE_PERMISSIONS } from '../utils/rbacAndState';
import { UI_LABELS } from '../utils/p0p1p2AndDashboard';
import { PWAInstallControl } from './PWAInstallControl';

interface WorkspaceToolbarProps {
  prefs: UiPreferences;
  authSession: AuthSessionState;
  effectiveRole: RoleId;
  browserOnline: boolean;
  onUpdatePrefs: (patch: Partial<UiPreferences>) => void;
  pendingProposalCount: number;
  offlineQueue: OfflineQueueItem[];
  onSyncOfflineQueue: () => void;
  onOpenFirstConflict: () => void;
  onJumpToProposals: () => void;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onSetPreviewMode: (mode: 'public' | 'member' | null) => void;
  onQuickShare: () => void;
}

export const WorkspaceToolbar: React.FC<WorkspaceToolbarProps> = ({
  prefs,
  authSession,
  effectiveRole,
  browserOnline,
  onUpdatePrefs,
  pendingProposalCount,
  offlineQueue,
  onSyncOfflineQueue,
  onOpenFirstConflict,
  onJumpToProposals,
  onSignInGoogle,
  onSignOut,
  onSetPreviewMode,
  onQuickShare,
}) => {
  const pendingOfflineCount = offlineQueue.filter((q) => q.status === 'pending').length;
  const conflictCount = offlineQueue.filter((q) => q.status === 'conflict').length;
  const language: AppLanguage = prefs.language || 'vi';
  const density: UiDensityMode = prefs.uiDensityMode || (prefs.elderMode ? 'simple' : 'pro');
  const fontScale: FontScalePreset = prefs.fontScale || (prefs.elderMode ? 'lg' : 'md');
  const labels = UI_LABELS[language];

  const isTrueAdmin =
    authSession.status === 'authenticated' &&
    (authSession.role === 'clan_admin' || authSession.role === 'super_admin');

  const isEffectiveOffline = !browserOnline || prefs.isOfflineSimulated;

  return (
    <section
      aria-label="Thanh công cụ chế độ hiển thị, xác thực và đồng bộ"
      className="no-print bg-[#F3EFE6]/70 dark:bg-[#1E1B18] border-b border-stone-200 dark:border-stone-800"
    >
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        {/* Left: Accessibility, Elder/Pro Mode, Font Scale, Contrast, Theme & Language */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Chế độ giao diện theo độ tuổi"
            className="inline-flex items-center p-0.5 rounded-md bg-stone-200/80 dark:bg-stone-900 border border-stone-300/70 dark:border-stone-700"
          >
            <button
              type="button"
              data-testid="mode-pro-btn"
              onClick={() =>
                onUpdatePrefs({
                  uiDensityMode: 'pro',
                  elderMode: false,
                  fontScale: fontScale === 'lg' ? 'md' : fontScale,
                })
              }
              className={`px-2.5 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                density === 'pro'
                  ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
            >
              {labels.actions.proMode}
            </button>
            <button
              type="button"
              data-testid="mode-simple-btn"
              onClick={() =>
                onUpdatePrefs({
                  uiDensityMode: 'simple',
                  elderMode: true,
                  fontScale: 'lg',
                })
              }
              className={`px-2.5 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 min-h-[34px] flex items-center gap-1.5 ${
                density === 'simple'
                  ? 'bg-[#991B1B] text-white shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{labels.actions.simpleMode}</span>
            </button>
          </div>

          {/* Font Scale Switcher */}
          <div
            role="group"
            aria-label="Cỡ chữ hiển thị"
            className="inline-flex items-center border border-stone-300 dark:border-stone-700 rounded-md overflow-hidden bg-white dark:bg-stone-900"
          >
            {(
              [
                { id: 'sm', label: 'A-' },
                { id: 'md', label: 'A' },
                { id: 'lg', label: 'A+' },
              ] as const
            ).map((preset) => (
              <button
                key={preset.id}
                type="button"
                data-testid={`font-scale-${preset.id}`}
                onClick={() => onUpdatePrefs({ fontScale: preset.id })}
                aria-pressed={fontScale === preset.id}
                className={`px-2 py-1.5 text-xs font-semibold min-h-[34px] whitespace-nowrap shrink-0 ${
                  fontScale === preset.id
                    ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-950'
                    : 'text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onUpdatePrefs({ highContrast: !prefs.highContrast })}
            aria-pressed={prefs.highContrast}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 min-h-[34px] flex items-center gap-1.5 ${
              prefs.highContrast
                ? 'bg-stone-900 text-white border-stone-900 dark:bg-stone-100 dark:text-stone-950 dark:border-stone-100'
                : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800'
            }`}
          >
            <Contrast className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Tương phản cao</span>
          </button>

          <button
            type="button"
            data-testid="theme-toggle-btn"
            onClick={() =>
              onUpdatePrefs({ theme: prefs.theme === 'light' ? 'dark' : 'light' })
            }
            aria-label={
              prefs.theme === 'light' ? 'Chuyển sang giao diện tối' : 'Chuyển sang giao diện sáng'
            }
            className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0 min-h-[34px] flex items-center gap-1.5"
          >
            {prefs.theme === 'light' ? (
              <>
                <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Tối</span>
              </>
            ) : (
              <>
                <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Sáng</span>
              </>
            )}
          </button>

          <button
            type="button"
            data-testid="lang-toggle-btn"
            onClick={() =>
              onUpdatePrefs({ language: language === 'vi' ? 'en' : 'vi' })
            }
            aria-label="Đổi ngôn ngữ hiển thị"
            className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0 min-h-[34px] flex items-center gap-1"
          >
            <Globe className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{language.toUpperCase()}</span>
          </button>
        </div>

        {/* Right: Verified Auth Session, Admin Read-only Preview, Quick Share, Sync */}
        <div className="flex flex-wrap items-center gap-2">
          {pendingProposalCount > 0 && effectiveRole !== 'guest' && (
            <button
              type="button"
              onClick={onJumpToProposals}
              className="text-xs font-medium text-[#991B1B] dark:text-red-400 hover:underline underline-offset-4 whitespace-nowrap shrink-0 tabular-nums"
            >
              {pendingProposalCount} đề xuất chờ
            </button>
          )}

          {/* Server-Verified Role Display (NO self-escalation dropdown) */}
          <div
            data-testid="verified-role-display"
            className="flex items-center gap-1.5 text-xs text-stone-700 dark:text-stone-300 px-2 py-1"
          >
            <Shield className="w-3.5 h-3.5 text-[#991B1B] dark:text-red-400 shrink-0" aria-hidden="true" />
            <span className="font-medium whitespace-nowrap">
              {ROLE_PERMISSIONS[effectiveRole].label}
            </span>
            {authSession.status === 'authenticated' && authSession.displayName && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate max-w-[130px]">{authSession.displayName}</span>
              </>
            )}
          </div>

          {/* Read-only UI Preview Switcher ONLY for verified Admins */}
          {isTrueAdmin && (
            <select
              aria-label="Xem thử giao diện theo vai trò"
              value={authSession.previewRoleOverride || 'actual'}
              onChange={(e) => {
                const v = e.target.value;
                onSetPreviewMode(v === 'actual' ? null : (v as 'public' | 'member'));
              }}
              className="text-xs font-medium bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 border border-stone-300 dark:border-stone-700 rounded-md px-2 py-1.5 min-h-[34px]"
            >
              <option value="actual">Xem đúng quyền (Admin)</option>
              <option value="public">Xem thử chế độ Public</option>
              <option value="member">Xem thử chế độ Member</option>
            </select>
          )}

          {authSession.status === 'authenticated' ? (
            <button
              type="button"
              data-testid="google-signout-btn"
              onClick={onSignOut}
              className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap shrink-0 min-h-[34px] flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{labels.actions.signOut}</span>
            </button>
          ) : (
            <button
              type="button"
              data-testid="google-signin-btn"
              onClick={onSignInGoogle}
              className="px-3 py-1.5 text-xs font-medium rounded-md bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 hover:opacity-90 whitespace-nowrap shrink-0 min-h-[34px] flex items-center gap-1.5"
            >
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{labels.actions.signInGoogle}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onQuickShare}
            className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap shrink-0 min-h-[34px] flex items-center gap-1"
          >
            <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden md:inline">{labels.actions.quickShare}</span>
          </button>

          <PWAInstallControl />

          <button
            type="button"
            data-testid="offline-toggle-btn"
            onClick={() =>
              onUpdatePrefs({ isOfflineSimulated: !prefs.isOfflineSimulated })
            }
            aria-pressed={prefs.isOfflineSimulated}
            title={
              browserOnline
                ? 'Bấm để giả lập chế độ ngoại tuyến kiểm thử đồng bộ hai chiều'
                : 'Trình duyệt đang mất kết nối mạng'
            }
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 min-h-[34px] flex items-center gap-1.5 ${
              isEffectiveOffline
                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border-amber-400 dark:border-amber-700'
                : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800'
            }`}
          >
            {isEffectiveOffline ? (
              <>
                <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Ngoại tuyến</span>
              </>
            ) : (
              <>
                <Wifi className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>Trực tuyến</span>
              </>
            )}
          </button>

          {conflictCount > 0 && (
            <button
              type="button"
              data-testid="toolbar-conflict-btn"
              onClick={onOpenFirstConflict}
              className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-[#991B1B] text-white hover:bg-[#7F1D1D] whitespace-nowrap shrink-0 min-h-[34px] flex items-center gap-1.5 tabular-nums"
            >
              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{conflictCount} xung đột</span>
            </button>
          )}

          {pendingOfflineCount > 0 && !isEffectiveOffline && (
            <button
              type="button"
              data-testid="toolbar-sync-btn"
              onClick={onSyncOfflineQueue}
              className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 hover:opacity-90 whitespace-nowrap shrink-0 min-h-[34px] flex items-center gap-1.5 tabular-nums"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Đồng bộ ({pendingOfflineCount})</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
