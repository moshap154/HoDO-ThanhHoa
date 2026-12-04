import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Globe,
  Layers,
  Lock,
  Save,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import type {
  ClanMyMapConfig,
  ClanUnit,
  GeoLayerKey,
  PrivacyLevel,
  RoleId,
} from '../types/genealogy';
import {
  type ClanMapPin,
  GEO_LAYER_META,
  GEO_LAYER_ORDER,
  type MigrationRouteSegment,
} from '../utils/clanMapUtils';
import {
  buildGoogleMyMapsEditUrl,
  buildGoogleMyMapsEmbedUrl,
  generateClanCsvBackup,
  generateClanKml,
  type KmlStagingCandidate,
  parseGoogleMyMapsId,
  parseKmlToStagingCandidates,
} from '../utils/googleMyMapsKml';
import { canRoleViewByPrivacy, getPrivacyLabelVi } from '../utils/profileDossier';
import { getFirebaseServices } from '../utils/firebaseClient';
import { ROLE_PERMISSIONS } from '../utils/rbacAndState';

export interface GoogleMyMapsPanelProps {
  familyName: string;
  pins: ClanMapPin[];
  routes: MigrationRouteSegment[];
  myMapConfigs: ClanMyMapConfig[];
  units: ClanUnit[];
  activeRole: RoleId;
  activeUserName: string;
  activeBranchScope: string;
  isOffline: boolean;
  elderMode: boolean;
  onSaveMyMapConfig: (cfg: ClanMyMapConfig) => Promise<void> | void;
  onStageKmlProposals: (candidates: KmlStagingCandidate[]) => void;
  onAuditKmlExport: (info: {
    scope: 'public' | 'member' | 'admin';
    format: 'kml' | 'csv';
    count: number;
  }) => void;
}

export const GoogleMyMapsPanel: React.FC<GoogleMyMapsPanelProps> = ({
  familyName,
  pins,
  routes,
  myMapConfigs,
  units,
  activeRole,
  activeUserName,
  activeBranchScope,
  isOffline,
  elderMode,
  onSaveMyMapConfig,
  onStageKmlProposals,
  onAuditKmlExport,
}) => {
  const perms = ROLE_PERMISSIONS[activeRole];
  const isGuest = activeRole === 'guest';
  const isAdmin = activeRole === 'super_admin' || activeRole === 'clan_admin';

  // Role-filtered visible My Maps configurations
  const accessibleConfigs = useMemo(() => {
    return myMapConfigs.filter((cfg) => {
      const inSameBranch = Boolean(
        activeBranchScope &&
          activeBranchScope !== 'all' &&
          (cfg.branchId === 'all' || cfg.branchId === activeBranchScope)
      );
      return canRoleViewByPrivacy(
        cfg.visibility,
        perms.canViewPrivateFields,
        isGuest,
        false,
        inSameBranch
      );
    });
  }, [myMapConfigs, activeBranchScope, perms.canViewPrivateFields, isGuest]);

  const [selectedConfigId, setSelectedConfigId] = useState<string>(
    accessibleConfigs[0]?.id || myMapConfigs[0]?.id || 'mymap_clan_all'
  );
  const activeConfig =
    accessibleConfigs.find((c) => c.id === selectedConfigId) || accessibleConfigs[0];

  // Admin Config Editor state
  const [configOpen, setConfigOpen] = useState(false);
  const [rawMapInput, setRawMapInput] = useState<string>(activeConfig?.mapId || '');
  const [configLabel, setConfigLabel] = useState<string>(
    activeConfig?.label || 'Bản đồ Google My Maps Dòng họ'
  );
  const [configBranchId, setConfigBranchId] = useState<string>(
    activeConfig?.branchId || 'all'
  );
  const [configVisibility, setConfigVisibility] = useState<PrivacyLevel>(
    activeConfig?.visibility || 'clan_members'
  );
  const [configLayers, setConfigLayers] = useState<GeoLayerKey[]>(
    activeConfig?.layersIncluded || [...GEO_LAYER_ORDER]
  );
  const [configSaving, setConfigSaving] = useState(false);
  const [panelFeedback, setPanelFeedback] = useState<string>('');
  const [panelError, setPanelError] = useState<string>('');

  // KML Export options
  const maxAllowedScope: 'public' | 'member' | 'admin' = isAdmin
    ? 'admin'
    : activeRole === 'guest'
    ? 'public'
    : 'member';
  const [exportScope, setExportScope] = useState<'public' | 'member' | 'admin'>(
    maxAllowedScope === 'admin' ? 'member' : maxAllowedScope
  );
  const [includePrivateResidences, setIncludePrivateResidences] = useState(false);
  const [confirmPrivateExport, setConfirmPrivateExport] = useState(false);
  const [includeUnverified, setIncludeUnverified] = useState(false);
  const [exporting, setExporting] = useState(false);

  // 7-Step KML Staging Import state
  const [kmlTextInput, setKmlTextInput] = useState('');
  const [kmlCandidates, setKmlCandidates] = useState<KmlStagingCandidate[]>([]);
  const [kmlWarnings, setKmlWarnings] = useState<string[]>([]);
  const [kmlSourceName, setKmlSourceName] = useState('');

  const branchOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const u of units) {
      if (u.branchId.startsWith('branch_')) {
        map.set(u.branchId, u.branchName);
      }
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [units]);

  const validMid = activeConfig?.mapId ? parseGoogleMyMapsId(activeConfig.mapId) : null;
  const embedUrl = validMid ? buildGoogleMyMapsEmbedUrl(validMid) : null;
  const editUrl = validMid ? buildGoogleMyMapsEditUrl(validMid) : null;
  const touchBtnHeight = elderMode ? 'min-h-[44px] text-sm' : 'min-h-[38px] text-xs';

  const selectConfig = (cfg: ClanMyMapConfig) => {
    setSelectedConfigId(cfg.id);
    setRawMapInput(cfg.mapId || '');
    setConfigLabel(cfg.label);
    setConfigBranchId(cfg.branchId);
    setConfigVisibility(cfg.visibility);
    setConfigLayers(cfg.layersIncluded || [...GEO_LAYER_ORDER]);
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setPanelError('');
    setPanelFeedback('');
    const parsedId = rawMapInput.trim() ? parseGoogleMyMapsId(rawMapInput) : '';
    if (rawMapInput.trim() && !parsedId) {
      setPanelError(
        'URL hoặc ID Google My Maps không hợp lệ. Hãy dán đường dẫn https://www.google.com/maps/d/...?mid=... hoặc mã mid hợp lệ.'
      );
      return;
    }

    const branchMatch = branchOptions.find(([id]) => id === configBranchId);
    const branchName =
      configBranchId === 'all'
        ? 'Toàn dòng họ (8 nhánh)'
        : branchMatch?.[1] || configBranchId;

    const targetId =
      activeConfig?.branchId === configBranchId
        ? activeConfig.id
        : configBranchId === 'all'
        ? 'mymap_clan_all'
        : `mymap_${configBranchId}`;

    const nextCfg: ClanMyMapConfig = {
      id: targetId,
      label: configLabel.trim() || `Google My Maps — ${branchName}`,
      branchId: configBranchId,
      branchName,
      mapId: parsedId || '',
      visibility: configVisibility,
      layersIncluded: configLayers.length > 0 ? configLayers : [...GEO_LAYER_ORDER],
      description:
        'Bản đồ bổ trợ xem & chia sẻ trên Google My Maps (CSDL Gia phả nội bộ vẫn là nguồn chính thức).',
      updatedAt: new Date().toISOString(),
      updatedByUid: activeUserName,
    };

    setConfigSaving(true);
    try {
      await onSaveMyMapConfig(nextCfg);
      setSelectedConfigId(nextCfg.id);
      setConfigOpen(false);
      setPanelFeedback(
        parsedId
          ? `Đã lưu cấu hình Google My Maps (${parsedId}) cho ${branchName}.`
          : `Đã cập nhật cấu hình bản đồ ${branchName} (chưa gắn mã mid).`
      );
    } finally {
      setConfigSaving(false);
    }
  };

  const handleExportKml = async () => {
    setPanelError('');
    setPanelFeedback('');
    if (!perms.canExportData) {
      setPanelError('Vai trò hiện tại không có quyền xuất KML.');
      return;
    }
    if (includePrivateResidences && !confirmPrivateExport) {
      setPanelError(
        'Vui lòng tích xác nhận đồng ý trước khi xuất dữ liệu nơi ở riêng tư ra tệp KML.'
      );
      return;
    }

    const effectiveScope =
      exportScope === 'admin' && !isAdmin
        ? maxAllowedScope
        : exportScope === 'member' && isGuest
        ? 'public'
        : exportScope;

    setExporting(true);
    try {
      let kmlContent = '';
      let exportedPinCount = 0;
      let exportedRouteCount = 0;
      let redactedCount = 0;

      if (!isOffline) {
        let authDeniedMsg = '';
        try {
          const { auth } = getFirebaseServices();
          const idToken = auth.currentUser ? await auth.currentUser.getIdToken() : null;
          if (idToken) {
            const res = await fetch('/api/kml/export', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${idToken}`,
              },
              body: JSON.stringify({
                familyName,
                pins,
                routes,
                scope: effectiveScope,
                exportedBy: activeUserName,
                includePrivateResidences: isAdmin ? includePrivateResidences : false,
                includeUnverified: isAdmin ? includeUnverified : false,
              }),
            });
            const json = (await res.json()) as {
              ok: boolean;
              message?: string;
              kmlContent: string;
              exportedPinCount: number;
              exportedRouteCount: number;
              redactedCount: number;
            };
            if (res.ok && json.ok && json.kmlContent) {
              kmlContent = json.kmlContent;
              exportedPinCount = json.exportedPinCount;
              exportedRouteCount = json.exportedRouteCount;
              redactedCount = json.redactedCount;
            } else if (res.status === 401 || res.status === 403) {
              authDeniedMsg =
                json.message || 'Phiên đăng nhập không đủ quyền xuất KML từ máy chủ.';
            }
          }
        } catch {
          // Fallback to offline generator below
        }
        if (authDeniedMsg) {
          setPanelError(authDeniedMsg);
          return;
        }
      }

      if (!kmlContent) {
        const localGen = generateClanKml({
          familyName,
          pins,
          routes,
          scope: effectiveScope,
          exportedBy: activeUserName,
          includePrivateResidences: isAdmin ? includePrivateResidences : false,
          includeUnverified: isAdmin ? includeUnverified : false,
        });
        kmlContent = localGen.kmlContent;
        exportedPinCount = localGen.exportedPinCount;
        exportedRouteCount = localGen.exportedRouteCount;
        redactedCount = localGen.redactedCount;
      }

      const blob = new Blob([kmlContent], {
        type: 'application/vnd.google-earth.kml+xml;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ban_do_gia_pha_5_lop_${effectiveScope}.kml`;
      a.click();
      URL.revokeObjectURL(url);

      onAuditKmlExport({
        scope: effectiveScope,
        format: 'kml',
        count: exportedPinCount + exportedRouteCount,
      });
      setPanelFeedback(
        `Đã xuất tệp KML 6 thư mục (${exportedPinCount} điểm + ${exportedRouteCount} tuyến di cư · đã ẩn ${redactedCount} điểm riêng tư/chưa duyệt). Mở tệp này bằng Import trong Google My Maps.`
      );
    } finally {
      setExporting(false);
    }
  };

  const handleExportCsv = () => {
    if (!perms.canExportData) return;
    // Generate CSV directly using scoped pins/routes
    const csvPins = pins.filter((p) => {
      if (isAdmin) return includePrivateResidences || p.privacy !== 'private';
      return p.privacy !== 'private' && p.privacy !== 'family';
    });
    const csvText = generateClanCsvBackup(csvPins, routes);
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sao_luu_toa_do_gia_pha.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onAuditKmlExport({
      scope: isAdmin ? exportScope : maxAllowedScope,
      format: 'csv',
      count: csvPins.length,
    });
    setPanelFeedback(`Đã tải xuống tệp sao lưu CSV (${csvPins.length} điểm tọa độ).`);
  };

  const handleKmlFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPanelError('');
    if (file.size > 5 * 1024 * 1024) {
      setPanelError('Tệp KML vượt quá giới hạn 5MB.');
      return;
    }
    const text = await file.text();
    const res = parseKmlToStagingCandidates(text, pins);
    setKmlSourceName(file.name);
    setKmlCandidates(res.candidates);
    setKmlWarnings(res.warnings);
    setPanelFeedback(
      res.candidates.length > 0
        ? `Đã bóc tách ${res.candidates.length} mục từ ${file.name} vào vùng xem trước Staging (chưa thay đổi bản đồ chính thức).`
        : 'Không tìm thấy Placemark hợp lệ trong tệp KML.'
    );
  };

  const handleParsePastedKml = () => {
    setPanelError('');
    if (!kmlTextInput.trim()) {
      setPanelError('Vui lòng dán nội dung XML KML hoặc chọn tệp .kml.');
      return;
    }
    const res = parseKmlToStagingCandidates(kmlTextInput, pins);
    setKmlSourceName('KML dán trực tiếp');
    setKmlCandidates(res.candidates);
    setKmlWarnings(res.warnings);
    setPanelFeedback(
      res.candidates.length > 0
        ? `Đã bóc tách ${res.candidates.length} mục vào bảng đối chiếu trước/sau.`
        : 'Không tìm thấy Placemark hợp lệ trong đoạn KML vừa dán.'
    );
  };

  const handleCommitStagedKml = () => {
    const chosen = kmlCandidates.filter((c) => c.selectedAction === 'create_proposal');
    if (chosen.length === 0) {
      setPanelError('Chưa có mục nào được chọn để tạo đề xuất.');
      return;
    }
    onStageKmlProposals(chosen);
    setKmlCandidates([]);
    setKmlTextInput('');
    setPanelFeedback(
      `Đã đưa ${chosen.length} đề xuất vị trí từ KML (${kmlSourceName}) vào hàng chờ kiểm duyệt.`
    );
  };

  return (
    <div
      data-testid="google-my-maps-panel"
      className="border border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-[#191614] rounded-lg p-4 sm:p-5 space-y-5 text-xs"
    >
      {/* Honest Architecture Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-3">
        <div>
          <div className="text-xs font-medium text-[#991B1B] dark:text-red-400">
            Công cụ bổ trợ · Bản đồ nội bộ là nguồn dữ liệu gốc duy nhất
          </div>
          <h3 className="font-serif-display text-lg sm:text-xl font-semibold text-stone-950 dark:text-stone-50 mt-0.5">
            Google My Maps &amp; Xuất / Nhập KML Đối Chiếu
          </h3>
          <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
            Xuất tệp KML gồm 6 thư mục để nhập vào Google My Maps, nhúng xem bản đồ theo từng chi, và đối chiếu tệp KML tải lại qua vùng duyệt (không đồng bộ thời gian thực tự động).
          </p>
        </div>

        {(perms.canManageSystemSettings || perms.canEditDirect) && (
          <button
            type="button"
            data-testid="toggle-mymaps-config-btn"
            onClick={() => setConfigOpen((v) => !v)}
            className={`px-3.5 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 font-medium whitespace-nowrap shrink-0 ${touchBtnHeight}`}
          >
            {configOpen ? 'Đóng cấu hình My Maps' : 'Cấu hình Link Google My Maps'}
          </button>
        )}
      </div>

      {panelError && (
        <div
          role="alert"
          className="p-3 rounded-md border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300 font-medium flex items-start gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{panelError}</span>
        </div>
      )}

      {panelFeedback && (
        <div
          role="status"
          className="p-3 rounded-md border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200 font-medium flex items-start gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{panelFeedback}</span>
        </div>
      )}

      {/* Admin My Maps URL/ID Configuration Form */}
      {configOpen && (perms.canManageSystemSettings || perms.canEditDirect) && (
        <form
          onSubmit={handleSaveConfig}
          data-testid="mymaps-config-form"
          className="p-4 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 space-y-3"
        >
          <div className="font-semibold text-sm text-stone-950 dark:text-stone-50">
            Cấu hình Liên Kết Google My Maps (Toàn họ hoặc theo từng Chi)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="block space-y-1 lg:col-span-2">
              <span className="font-medium text-stone-700 dark:text-stone-300">
                Link hoặc Mã ID Google My Maps (mid)
              </span>
              <input
                data-testid="mymaps-id-input"
                type="text"
                value={rawMapInput}
                onChange={(e) => setRawMapInput(e.target.value)}
                placeholder="https://www.google.com/maps/d/edit?mid=... hoặc mã mid"
                className={`w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent font-mono-tabular ${touchBtnHeight}`}
              />
            </label>
            <label className="block space-y-1">
              <span className="font-medium text-stone-700 dark:text-stone-300">Phạm vi Chi / Nhánh</span>
              <select
                value={configBranchId}
                onChange={(e) => setConfigBranchId(e.target.value)}
                className={`w-full px-2.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 ${touchBtnHeight}`}
              >
                <option value="all">Toàn dòng họ (8 nhánh)</option>
                {branchOptions.map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="font-medium text-stone-700 dark:text-stone-300">Quyền xem nhúng</span>
              <select
                value={configVisibility}
                onChange={(e) => setConfigVisibility(e.target.value as PrivacyLevel)}
                className={`w-full px-2.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 ${touchBtnHeight}`}
              >
                <option value="public">{getPrivacyLabelVi('public')}</option>
                <option value="clan_members">{getPrivacyLabelVi('clan_members')}</option>
                <option value="branch_only">{getPrivacyLabelVi('branch_only')}</option>
                <option value="private">{getPrivacyLabelVi('private')}</option>
              </select>
            </label>
          </div>
          <label className="block space-y-1">
            <span className="font-medium text-stone-700 dark:text-stone-300">Tên hiển thị bản đồ</span>
            <input
              type="text"
              value={configLabel}
              onChange={(e) => setConfigLabel(e.target.value)}
              className={`w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent ${touchBtnHeight}`}
            />
          </label>
          <div className="space-y-1">
            <span className="font-medium text-stone-700 dark:text-stone-300 block">
              Các lớp dự kiến đưa vào bản đồ My Maps này:
            </span>
            <div className="flex flex-wrap gap-2">
              {GEO_LAYER_ORDER.map((k) => {
                const checked = configLayers.includes(k);
                return (
                  <label key={k} className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setConfigLayers((prev) =>
                          e.target.checked ? [...prev, k] : prev.filter((x) => x !== k)
                        )
                      }
                      className="w-3.5 h-3.5 accent-[#991B1B]"
                    />
                    <span>{GEO_LAYER_META[k].shortLabelVi}</span>
                  </label>
                );
              })}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setConfigOpen(false)}
              className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700"
            >
              Hủy
            </button>
            <button
              type="submit"
              data-testid="save-mymaps-config-btn"
              disabled={configSaving}
              className="px-4 py-2 rounded bg-[#991B1B] hover:bg-[#7F1D1D] text-white font-medium inline-flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{configSaving ? 'Đang lưu...' : 'Lưu cấu hình'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Map Switcher + Embed Iframe */}
      <div className="p-4 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {accessibleConfigs.map((cfg) => (
              <button
                key={cfg.id}
                type="button"
                onClick={() => selectConfig(cfg)}
                className={`px-3 py-1.5 rounded-md border font-medium whitespace-nowrap shrink-0 transition-colors ${
                  activeConfig?.id === cfg.id
                    ? 'border-[#991B1B] bg-red-50/60 dark:bg-red-950/30 text-stone-950 dark:text-stone-50'
                    : 'border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
                }`}
              >
                {cfg.branchName}
              </button>
            ))}
          </div>

          {embedUrl && !isOffline && (
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={embedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1.5 rounded border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 inline-flex items-center gap-1 font-medium"
              >
                <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Mở trên Google My Maps</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
              {isAdmin && editUrl && (
                <a
                  href={editUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 rounded border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 inline-flex items-center gap-1 font-medium"
                >
                  <span>Chỉnh sửa trên My Maps</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              )}
            </div>
          )}
        </div>

        {activeConfig && (
          <div className="text-[11px] text-stone-600 dark:text-stone-400 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              <strong>{activeConfig.label}</strong>
            </span>
            <span>· Quyền hiển thị: {getPrivacyLabelVi(activeConfig.visibility)}</span>
            {activeConfig.mapId && (
              <span className="font-mono-tabular">· MID: {activeConfig.mapId}</span>
            )}
          </div>
        )}

        {isOffline ? (
          <div
            data-testid="mymaps-offline-fallback"
            className="p-5 rounded-md border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900/70 text-center space-y-2"
          >
            <div className="font-semibold text-stone-900 dark:text-stone-100">
              Google My Maps không khả dụng khi thiết bị đang Ngoại tuyến
            </div>
            <p className="text-stone-600 dark:text-stone-400 max-w-xl mx-auto leading-relaxed">
              Vui lòng sử dụng <strong>Bản đồ nội bộ 5 lớp</strong> và <strong>Sơ đồ Nghĩa trang</strong> ngay trong ứng dụng — mọi dữ liệu đã lưu vẫn tra cứu và lập bản nháp bình thường.
            </p>
          </div>
        ) : embedUrl ? (
          <div className="rounded-md overflow-hidden border border-stone-300 dark:border-stone-700 bg-stone-100 dark:bg-stone-900">
            <iframe
              title={activeConfig?.label || 'Google My Maps Gia Phả'}
              src={embedUrl}
              className="w-full h-[380px] sm:h-[440px] border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        ) : (
          <div
            data-testid="mymaps-unconfigured-notice"
            className="p-5 rounded-md border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900/60 space-y-2"
          >
            <div className="font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-[#991B1B] dark:text-red-400" aria-hidden="true" />
              <span>Chưa gắn mã ID Google My Maps cho phạm vi này</span>
            </div>
            <p className="text-stone-600 dark:text-stone-400 leading-relaxed">
              Để kích hoạt: (1) Bấm <strong>Xuất tệp KML 6 thư mục</strong> ở khung bên dưới, (2) Mở Google My Maps và tạo bản đồ mới bằng cách Import tệp KML đó, (3) Bấm &ldquo;Cấu hình Link Google My Maps&rdquo; và dán đường dẫn bản đồ vào hệ thống.
            </p>
          </div>
        )}
      </div>

      {/* Export 6-Folder KML + CSV & 7-Step Import KML Staging */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Export Box */}
        <div className="p-4 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] space-y-3">
          <div className="font-semibold text-sm text-stone-950 dark:text-stone-50 flex items-center gap-1.5">
            <Download className="w-4 h-4 text-[#991B1B] dark:text-red-400" aria-hidden="true" />
            <span>Xuất KML (6 Lớp) cho Google My Maps &amp; Sao Lưu CSV</span>
          </div>
          <p className="text-stone-600 dark:text-stone-400 leading-relaxed">
            Hệ thống tự động lọc theo quyền trước khi tạo tệp: chế độ Public luôn làm mờ tọa độ thành viên sống về cấp Tỉnh/Thành và loại bỏ điểm chưa duyệt.
          </p>

          {perms.canExportData ? (
            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="font-medium text-stone-700 dark:text-stone-300">
                  Mức lọc bảo mật khi xuất
                </span>
                <select
                  data-testid="kml-export-scope-select"
                  value={exportScope}
                  onChange={(e) =>
                    setExportScope(e.target.value as 'public' | 'member' | 'admin')
                  }
                  className={`w-full px-2.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 ${touchBtnHeight}`}
                >
                  <option value="public">Public — Chỉ công khai, làm mờ nơi ở người sống</option>
                  {activeRole !== 'guest' && (
                    <option value="member">Member — Hiển thị nội bộ dòng họ (làm mờ Xã/Phường)</option>
                  )}
                  {isAdmin && (
                    <option value="admin">Admin — Dữ liệu đầy đủ theo lựa chọn kiểm soát</option>
                  )}
                </select>
              </label>

              {isAdmin && exportScope === 'admin' && (
                <div className="p-3 rounded border border-amber-300/80 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/25 space-y-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeUnverified}
                      onChange={(e) => setIncludeUnverified(e.target.checked)}
                      className="w-3.5 h-3.5 accent-[#991B1B]"
                    />
                    <span>Bao gồm cả điểm ước lượng / đang chờ duyệt</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includePrivateResidences}
                      onChange={(e) => {
                        setIncludePrivateResidences(e.target.checked);
                        if (!e.target.checked) setConfirmPrivateExport(false);
                      }}
                      className="w-3.5 h-3.5 accent-[#991B1B]"
                    />
                    <span>Bao gồm điểm cư trú đánh dấu Riêng tư (Private)</span>
                  </label>
                  {includePrivateResidences && (
                    <label className="flex items-start gap-2 cursor-pointer text-red-800 dark:text-red-300 font-medium pl-5">
                      <input
                        type="checkbox"
                        checked={confirmPrivateExport}
                        onChange={(e) => setConfirmPrivateExport(e.target.checked)}
                        className="w-3.5 h-3.5 accent-[#991B1B] mt-0.5"
                      />
                      <span>
                        Cảnh báo: Không chia sẻ công khai tệp KML này khi đang chứa tọa độ nhà riêng thành viên.
                      </span>
                    </label>
                  )}
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  data-testid="export-kml-btn"
                  disabled={exporting}
                  onClick={() => void handleExportKml()}
                  className={`px-3.5 py-2 rounded-md bg-[#991B1B] hover:bg-[#7F1D1D] text-white font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${touchBtnHeight}`}
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{exporting ? 'Đang tạo KML...' : 'Xuất tệp KML 6 lớp (.kml)'}</span>
                </button>
                <button
                  type="button"
                  data-testid="export-map-csv-btn"
                  onClick={handleExportCsv}
                  className={`px-3.5 py-2 rounded-md border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${touchBtnHeight}`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sao lưu bảng CSV</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900 flex items-center gap-2 text-stone-600 dark:text-stone-400">
              <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Chế độ Khách (Public) không có quyền tải tệp KML tọa độ.</span>
            </div>
          )}
        </div>

        {/* 7-Step KML Staging Import Box */}
        <div className="p-4 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] space-y-3">
          <div className="font-semibold text-sm text-stone-950 dark:text-stone-50 flex items-center gap-1.5">
            <Upload className="w-4 h-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <span>Nhập Đối Chiếu KML Từ Google My Maps (Staging 7 Bước)</span>
          </div>
          <p className="text-stone-600 dark:text-stone-400 leading-relaxed">
            Tệp KML tải về từ Google My Maps chỉ đi vào bảng so sánh chênh lệch trước/sau và tạo Đề xuất chờ duyệt — không bao giờ tự ghi đè dữ liệu chính thức.
          </p>

          {perms.canSubmitProposal ? (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <label className={`px-3.5 py-2 rounded-md bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 font-medium cursor-pointer inline-flex items-center gap-1.5 ${touchBtnHeight}`}>
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Chọn tệp .kml (≤ 5MB)</span>
                  <input
                    data-testid="import-kml-file-input"
                    type="file"
                    accept=".kml,.xml"
                    onChange={(e) => void handleKmlFileUpload(e)}
                    className="sr-only"
                  />
                </label>
                <button
                  type="button"
                  data-testid="parse-pasted-kml-btn"
                  onClick={handleParsePastedKml}
                  className={`px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 font-medium ${touchBtnHeight}`}
                >
                  Phân tích KML đã dán
                </button>
              </div>

              <textarea
                data-testid="kml-paste-textarea"
                rows={3}
                value={kmlTextInput}
                onChange={(e) => setKmlTextInput(e.target.value)}
                placeholder="Hoặc dán nhanh nội dung XML KML từ Google My Maps vào đây để xem trước chênh lệch..."
                className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent font-mono-tabular text-[11px]"
              />
            </div>
          ) : (
            <div className="p-3 rounded border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900 flex items-center gap-2 text-stone-600 dark:text-stone-400">
              <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Vui lòng đăng nhập thành viên hoặc quản trị để nhập đối chiếu KML.</span>
            </div>
          )}
        </div>
      </div>

      {/* Staging Diff Preview Table */}
      {(kmlCandidates.length > 0 || kmlWarnings.length > 0) && (
        <div
          data-testid="kml-staging-preview"
          className="p-4 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1C1917] space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-semibold text-sm text-stone-950 dark:text-stone-50">
                Bảng Đối Chiếu KML Trước Khi Tạo Đề Xuất ({kmlCandidates.length} mục · {kmlSourceName})
              </div>
              <div className="text-[11px] text-stone-500 dark:text-stone-400">
                Điểm trùng khớp không thay đổi tọa độ sẽ tự động mặc định &ldquo;Bỏ qua&rdquo;.
              </div>
            </div>
            {kmlCandidates.length > 0 && (
              <button
                type="button"
                data-testid="commit-kml-staging-btn"
                onClick={handleCommitStagedKml}
                className={`px-4 py-2 rounded-md bg-[#991B1B] hover:bg-[#7F1D1D] text-white font-medium whitespace-nowrap shrink-0 ${touchBtnHeight}`}
              >
                Tạo Đề Xuất Chờ Duyệt Từ KML
              </button>
            )}
          </div>

          {kmlWarnings.length > 0 && (
            <ul className="text-[11px] text-amber-800 dark:text-amber-300 space-y-0.5 list-disc pl-5">
              {kmlWarnings.map((w, idx) => (
                <li key={idx}>{w}</li>
              ))}
            </ul>
          )}

          {kmlCandidates.length > 0 && (
            <div className="overflow-x-auto border border-stone-200 dark:border-stone-800 rounded-md">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-stone-50 dark:bg-stone-900 border-b border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-400">
                    <th className="py-2 px-3 font-semibold">Thư mục / Lớp</th>
                    <th className="py-2 px-3 font-semibold">Tên điểm</th>
                    <th className="py-2 px-3 font-semibold">So sánh Tọa độ (Trước → Sau)</th>
                    <th className="py-2 px-3 font-semibold">Trạng thái</th>
                    <th className="py-2 px-3 font-semibold">Xử lý</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                  {kmlCandidates.map((c) => (
                    <tr key={c.tempId}>
                      <td className="py-2 px-3 whitespace-nowrap">
                        <div className="font-medium">{GEO_LAYER_META[c.layer].shortLabelVi}</div>
                        <div className="text-[11px] text-stone-500">{c.folderHint}</div>
                      </td>
                      <td className="py-2 px-3">
                        <div className="font-medium text-stone-950 dark:text-stone-50">
                          {c.title}
                        </div>
                        <div className="text-[11px] text-stone-500">{c.areaLabel}</div>
                      </td>
                      <td className="py-2 px-3 font-mono-tabular text-[11px]">
                        {c.beforeCoords ? (
                          <span>
                            ({c.beforeCoords.lat.toFixed(4)}, {c.beforeCoords.lng.toFixed(4)}) → (
                            {c.afterCoords.lat.toFixed(4)}, {c.afterCoords.lng.toFixed(4)})
                            {c.distanceDeltaKm !== undefined ? ` · Δ ${c.distanceDeltaKm} km` : ''}
                          </span>
                        ) : (
                          <span>
                            Điểm mới ({c.afterCoords.lat.toFixed(4)}, {c.afterCoords.lng.toFixed(4)})
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        {c.diffStatus === 'new' && (
                          <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                            Điểm mới
                          </span>
                        )}
                        {c.diffStatus === 'coord_changed' && (
                          <span className="text-amber-700 dark:text-amber-300 font-semibold">
                            Đổi tọa độ
                          </span>
                        )}
                        {c.diffStatus === 'duplicate' && (
                          <span className="text-stone-500 dark:text-stone-400">
                            Trùng điểm hiện có
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-3">
                        <select
                          aria-label={`Xử lý ${c.title}`}
                          value={c.selectedAction}
                          onChange={(e) =>
                            setKmlCandidates((prev) =>
                              prev.map((row) =>
                                row.tempId === c.tempId
                                  ? {
                                      ...row,
                                      selectedAction: e.target.value as 'create_proposal' | 'skip',
                                    }
                                  : row
                              )
                            )
                          }
                          className="px-2 py-1 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                        >
                          <option value="create_proposal">Tạo đề xuất chờ duyệt</option>
                          <option value="skip">Bỏ qua</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
