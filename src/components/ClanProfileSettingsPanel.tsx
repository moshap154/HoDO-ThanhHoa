import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CalendarDays,
  CheckCircle2,
  Eye,
  Info,
  Mail,
  MapPin,
  RotateCcw,
  Save,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type { ClanProfileSettings } from '../types/genealogy';
import {
  CLAN_PROFILE_MAX_LENGTHS,
  DEFAULT_CLAN_PROFILE,
  formatClanDocumentTitle,
  formatClanHeaderTitle,
  isDefaultClanProfile,
  sanitizeClanProfile,
  validateClanProfile,
} from '../utils/clanProfile';

interface ClanProfileSettingsPanelProps {
  profile: ClanProfileSettings;
  canEdit: boolean;
  firestoreConnected: boolean | null;
  onChangeDraft: (next: ClanProfileSettings) => void;
  onSaveProfile: (next: ClanProfileSettings) => void;
  onResetProfile: () => void;
}

export const ClanProfileSettingsPanel: React.FC<ClanProfileSettingsPanelProps> = ({
  profile,
  canEdit,
  firestoreConnected,
  onChangeDraft,
  onSaveProfile,
  onResetProfile,
}) => {
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [localSavedMessage, setLocalSavedMessage] = useState<string | null>(null);

  const isUsingDefaults = useMemo(() => isDefaultClanProfile(profile), [profile]);
  const previewHeaderTitle = useMemo(() => formatClanHeaderTitle(profile), [profile]);
  const previewDocTitle = useMemo(() => formatClanDocumentTitle(profile), [profile]);

  const updateField = <K extends keyof ClanProfileSettings>(
    field: K,
    value: ClanProfileSettings[K]
  ) => {
    setValidationErrors([]);
    setLocalSavedMessage(null);
    onChangeDraft({
      ...profile,
      [field]: value,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    const errors = validateClanProfile(profile);
    if (errors.length > 0) {
      setValidationErrors(errors);
      setLocalSavedMessage(null);
      return;
    }
    const clean = sanitizeClanProfile(profile);
    setValidationErrors([]);
    onSaveProfile(clean);
    setLocalSavedMessage(
      firestoreConnected
        ? 'Đã lưu thông tin dòng họ và đồng bộ lên Firestore.'
        : 'Đã lưu thông tin dòng họ vào bộ nhớ trình duyệt.'
    );
    window.setTimeout(() => setLocalSavedMessage(null), 4500);
  };

  const handleFillDefaults = () => {
    if (!canEdit) return;
    setValidationErrors([]);
    onChangeDraft({ ...DEFAULT_CLAN_PROFILE });
    onResetProfile();
    setLocalSavedMessage(
      'Đã điền lại dữ liệu gợi ý mặc định: Dòng Họ Đỗ Tự Huy · nguồn gốc nhánh Nông Cống - Thanh Hóa.'
    );
    window.setTimeout(() => setLocalSavedMessage(null), 4500);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6"
      data-testid="clan-profile-settings-panel"
    >
      {/* Suggested Default Context Banner */}
      <div className="border border-stone-200 dark:border-stone-800 bg-[#F3EFE6]/70 dark:bg-[#1E1B18] rounded-lg p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start gap-3 text-xs sm:text-sm text-stone-700 dark:text-stone-300">
          <Info
            className="w-4 h-4 text-[#991B1B] dark:text-red-400 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="leading-relaxed">
            <div className="font-semibold text-stone-950 dark:text-stone-100">
              {isUsingDefaults
                ? 'Đang dùng thông tin gợi ý mặc định'
                : 'Đang dùng thông tin dòng họ đã tùy chỉnh'}
            </div>
            <p className="mt-0.5">
              Gợi ý mặc định: <strong>Dòng Họ Đỗ Tự Huy</strong> · nguồn gốc nhánh{' '}
              <strong>Nông Cống - Thanh Hóa</strong>. Mọi thay đổi được cập nhật ngay trên Thanh
              tiêu đề, Trang Tổng quan, Phả đồ, Bản đồ KML và Chân trang.
            </p>
          </div>
        </div>

        {canEdit && (
          <button
            type="button"
            data-testid="btn-reset-clan-profile"
            onClick={handleFillDefaults}
            className="px-3.5 py-2 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[38px]"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Điền lại gợi ý mặc định</span>
          </button>
        )}
      </div>

      {validationErrors.length > 0 && (
        <div
          role="alert"
          className="border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 rounded-lg px-4 py-3 text-xs sm:text-sm text-red-900 dark:text-red-200 space-y-1"
        >
          {validationErrors.map((err) => (
            <div key={err} className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{err}</span>
            </div>
          ))}
        </div>
      )}

      {localSavedMessage && (
        <div
          role="status"
          data-testid="clan-profile-saved-notice"
          className="border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 rounded-lg px-4 py-3 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{localSavedMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Configurable Form */}
        <section className="lg:col-span-8 border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-5 sm:p-6 space-y-6">
          <div className="border-b border-stone-200 dark:border-stone-800 pb-3">
            <h2 className="font-serif-display text-xl font-semibold text-stone-950 dark:text-stone-50">
              Khai báo thông tin dòng họ
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
              Điền thông tin chính thức của dòng họ, nguồn gốc nhánh, địa chỉ Từ đường và đầu mối
              liên lạc công khai.
            </p>
          </div>

          {/* Group 1: Identity & Origin */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <label htmlFor="clan-display-name" className="block font-medium mb-1">
                Tên đầy đủ dòng họ <span className="text-[#991B1B]">*</span>
              </label>
              <input
                id="clan-display-name"
                data-testid="input-clan-display-name"
                type="text"
                disabled={!canEdit}
                maxLength={CLAN_PROFILE_MAX_LENGTHS.displayName}
                value={profile.displayName}
                onChange={(e) => updateField('displayName', e.target.value)}
                placeholder={DEFAULT_CLAN_PROFILE.displayName}
                className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 min-h-[42px]"
              />
            </div>

            <div>
              <label htmlFor="clan-short-name" className="block font-medium mb-1">
                Tên hiển thị rút gọn <span className="text-[#991B1B]">*</span>
              </label>
              <input
                id="clan-short-name"
                data-testid="input-clan-short-name"
                type="text"
                disabled={!canEdit}
                maxLength={CLAN_PROFILE_MAX_LENGTHS.shortName}
                value={profile.shortName}
                onChange={(e) => updateField('shortName', e.target.value)}
                placeholder={DEFAULT_CLAN_PROFILE.shortName}
                className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 min-h-[42px]"
              />
              <span className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5 block">
                Dùng cho thanh tiêu đề, xuất tệp KML và phiếu in hồ sơ.
              </span>
            </div>

            <div>
              <label
                htmlFor="clan-origin-region"
                className="flex font-medium mb-1 items-center gap-1.5"
              >
                <MapPin className="w-3.5 h-3.5 text-[#991B1B] dark:text-red-400" aria-hidden="true" />
                <span>Nguồn gốc / Quê phát tích</span>
              </label>
              <input
                id="clan-origin-region"
                data-testid="input-clan-origin-region"
                type="text"
                disabled={!canEdit}
                maxLength={CLAN_PROFILE_MAX_LENGTHS.originRegion}
                value={profile.originRegion}
                onChange={(e) => updateField('originRegion', e.target.value)}
                placeholder={DEFAULT_CLAN_PROFILE.originRegion}
                className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 min-h-[42px]"
              />
            </div>

            <div>
              <label htmlFor="clan-branch-label" className="block font-medium mb-1">
                Nhánh / Phân chi
              </label>
              <input
                id="clan-branch-label"
                data-testid="input-clan-branch-label"
                type="text"
                disabled={!canEdit}
                maxLength={CLAN_PROFILE_MAX_LENGTHS.branchLabel}
                value={profile.branchLabel}
                onChange={(e) => updateField('branchLabel', e.target.value)}
                placeholder={DEFAULT_CLAN_PROFILE.branchLabel}
                className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 min-h-[42px]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="clan-founding-ancestor" className="block font-medium mb-1">
                Thủy tổ / Tiền nhân tiêu biểu
              </label>
              <input
                id="clan-founding-ancestor"
                type="text"
                disabled={!canEdit}
                maxLength={CLAN_PROFILE_MAX_LENGTHS.foundingAncestor}
                value={profile.foundingAncestor}
                onChange={(e) => updateField('foundingAncestor', e.target.value)}
                placeholder={DEFAULT_CLAN_PROFILE.foundingAncestor}
                className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 min-h-[42px]"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="clan-hall-address"
                className="flex font-medium mb-1 items-center gap-1.5"
              >
                <Building2
                  className="w-3.5 h-3.5 text-[#991B1B] dark:text-red-400"
                  aria-hidden="true"
                />
                <span>Địa chỉ Nhà thờ Tổ / Từ đường</span>
              </label>
              <input
                id="clan-hall-address"
                data-testid="input-clan-hall-address"
                type="text"
                disabled={!canEdit}
                maxLength={CLAN_PROFILE_MAX_LENGTHS.ancestralHallAddress}
                value={profile.ancestralHallAddress}
                onChange={(e) => updateField('ancestralHallAddress', e.target.value)}
                placeholder={DEFAULT_CLAN_PROFILE.ancestralHallAddress}
                className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 min-h-[42px]"
              />
            </div>

            <div>
              <label
                htmlFor="clan-anniversary-date"
                className="flex font-medium mb-1 items-center gap-1.5"
              >
                <CalendarDays
                  className="w-3.5 h-3.5 text-[#991B1B] dark:text-red-400"
                  aria-hidden="true"
                />
                <span>Ngày giỗ Tổ thường niên</span>
              </label>
              <input
                id="clan-anniversary-date"
                type="text"
                disabled={!canEdit}
                maxLength={CLAN_PROFILE_MAX_LENGTHS.anniversaryDateText}
                value={profile.anniversaryDateText}
                onChange={(e) => updateField('anniversaryDateText', e.target.value)}
                placeholder={DEFAULT_CLAN_PROFILE.anniversaryDateText}
                className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 min-h-[42px]"
              />
            </div>

            <div>
              <label htmlFor="clan-tagline" className="block font-medium mb-1">
                Khẩu hiệu / Dòng phụ chân trang
              </label>
              <input
                id="clan-tagline"
                type="text"
                disabled={!canEdit}
                maxLength={CLAN_PROFILE_MAX_LENGTHS.tagline}
                value={profile.tagline}
                onChange={(e) => updateField('tagline', e.target.value)}
                placeholder={DEFAULT_CLAN_PROFILE.tagline}
                className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 min-h-[42px]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="clan-description" className="block font-medium mb-1">
                Giới thiệu ngắn về dòng họ
              </label>
              <textarea
                id="clan-description"
                rows={3}
                disabled={!canEdit}
                maxLength={CLAN_PROFILE_MAX_LENGTHS.description}
                value={profile.description}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder={DEFAULT_CLAN_PROFILE.description}
                className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 leading-relaxed"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="clan-origin-note" className="block font-medium mb-1">
                Ghi chú tư liệu &amp; xác minh nguồn gốc
              </label>
              <textarea
                id="clan-origin-note"
                rows={2}
                disabled={!canEdit}
                maxLength={CLAN_PROFILE_MAX_LENGTHS.originNote}
                value={profile.originNote}
                onChange={(e) => updateField('originNote', e.target.value)}
                placeholder={DEFAULT_CLAN_PROFILE.originNote}
                className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 leading-relaxed"
              />
            </div>
          </div>

          {/* Group 2: Public Contact Info */}
          <div className="pt-4 border-t border-stone-200 dark:border-stone-800 space-y-3 text-sm">
            <div className="flex items-start gap-2 text-xs text-stone-600 dark:text-stone-400">
              <ShieldCheck
                className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                <strong>Đầu mối liên lạc công khai (Tùy chọn):</strong> Thông tin dưới đây hiển thị
                cho con cháu tra cứu. Vui lòng không nhập số điện thoại nhà riêng hoặc dữ liệu nhạy
                cảm cá nhân.
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="clan-contact-person"
                  className="flex font-medium mb-1 items-center gap-1.5"
                >
                  <UserCheck className="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
                  <span>Đại diện Ban liên lạc</span>
                </label>
                <input
                  id="clan-contact-person"
                  type="text"
                  disabled={!canEdit}
                  maxLength={CLAN_PROFILE_MAX_LENGTHS.contactPerson}
                  value={profile.contactPerson}
                  onChange={(e) => updateField('contactPerson', e.target.value)}
                  placeholder="VD: Ban Biên Tập Gia Phả / Trưởng chi"
                  className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 min-h-[42px]"
                />
              </div>

              <div>
                <label
                  htmlFor="clan-contact-email"
                  className="flex font-medium mb-1 items-center gap-1.5"
                >
                  <Mail className="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
                  <span>Email liên hệ chính thức</span>
                </label>
                <input
                  id="clan-contact-email"
                  type="email"
                  disabled={!canEdit}
                  maxLength={CLAN_PROFILE_MAX_LENGTHS.contactEmail}
                  value={profile.contactEmail}
                  onChange={(e) => updateField('contactEmail', e.target.value)}
                  placeholder="VD: banbientap@tenmien.vn"
                  className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 min-h-[42px]"
                />
              </div>
            </div>
          </div>

          {canEdit && (
            <div className="pt-2 flex flex-wrap items-center justify-end gap-2">
              <button
                type="submit"
                data-testid="btn-save-clan-profile"
                className="px-4 py-2.5 text-sm font-medium rounded-md bg-[#991B1B] hover:bg-[#7F1D1D] text-white inline-flex items-center gap-2 min-h-[42px]"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>Lưu thông tin dòng họ</span>
              </button>
            </div>
          )}
        </section>

        {/* Live Preview Column */}
        <aside className="lg:col-span-4 border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-stone-200 dark:border-stone-800 pb-3">
            <Eye className="w-4 h-4 text-[#991B1B] dark:text-red-400" aria-hidden="true" />
            <h3 className="font-serif-display text-lg font-semibold text-stone-950 dark:text-stone-50">
              Xem trước hiển thị
            </h3>
          </div>

          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-md border border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-stone-900/60 space-y-1">
              <div className="text-[10px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Thanh tiêu đề
              </div>
              <div
                data-testid="preview-clan-header"
                className="font-serif-display text-lg font-semibold text-stone-950 dark:text-stone-50"
              >
                {previewHeaderTitle}
              </div>
              <div className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                Tab trình duyệt: {previewDocTitle}
              </div>
            </div>

            <div className="p-3.5 rounded-md border border-stone-200 dark:border-stone-800 bg-[#F3EFE6]/70 dark:bg-[#1E1B18] space-y-1.5">
              <div className="text-[10px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Banner Bảng Tổng quan
              </div>
              <div className="text-[11px] font-medium text-[#991B1B] dark:text-red-400 uppercase tracking-wide">
                {profile.originRegion || 'Chưa khai báo nguồn gốc'}
              </div>
              <div
                data-testid="preview-clan-dashboard-title"
                className="font-serif-display text-base font-semibold text-stone-950 dark:text-stone-50"
              >
                Bảng Tổng Quan Gia Phả {profile.displayName || DEFAULT_CLAN_PROFILE.displayName}
              </div>
              {profile.branchLabel && (
                <div className="text-stone-700 dark:text-stone-300 font-medium">
                  {profile.branchLabel}
                </div>
              )}
              {profile.ancestralHallAddress && (
                <div className="text-stone-600 dark:text-stone-400 flex items-start gap-1.5 pt-0.5">
                  <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{profile.ancestralHallAddress}</span>
                </div>
              )}
              {profile.anniversaryDateText && (
                <div className="text-stone-600 dark:text-stone-400 flex items-start gap-1.5">
                  <CalendarDays className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Giỗ Tổ: {profile.anniversaryDateText}</span>
                </div>
              )}
            </div>

            <div className="p-3.5 rounded-md border border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-stone-900/60 space-y-1">
              <div className="text-[10px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Chân trang
              </div>
              <div className="text-stone-700 dark:text-stone-300 leading-relaxed">
                Gia Phả {profile.displayName || DEFAULT_CLAN_PROFILE.displayName}
                {profile.originRegion ? ` · ${profile.originRegion}` : ''}
                {profile.tagline ? ` · ${profile.tagline}` : ''}
              </div>
              {(profile.contactPerson || profile.contactEmail) && (
                <div className="text-stone-500 dark:text-stone-400 pt-1">
                  Liên hệ: {[profile.contactPerson, profile.contactEmail].filter(Boolean).join(' · ')}
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </form>
  );
};
