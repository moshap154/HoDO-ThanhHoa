import React, { useState } from 'react';
import {
  Archive,
  Download,
  FileUp,
  RefreshCw,
  RotateCcw,
  Upload,
} from 'lucide-react';
import type {
  ClanMyMapConfig,
  GeoLayerKey,
  GeoPointInfo,
  HeritageAsset,
  MapLocationItem,
  OfflineQueueItem,
  ParsedClanDataset,
  PrivacyLevel,
  RoleId,
  StagedImportCandidate,
} from '../types/genealogy';
import type { KmlStagingCandidate } from '../utils/googleMyMapsKml';
import {
  exportToEnhancedClanJson,
  exportToGedcom,
  parseStagedImportContent,
  parseWorkbookBufferToCandidates,
} from '../utils/genealogyParser';
import { ROLE_PERMISSIONS } from '../utils/rbacAndState';
import { getFirebaseServices } from '../utils/firebaseClient';
import { ClanCustomMap } from './ClanCustomMap';

interface HeritageAndImportProps {
  dataset: ParsedClanDataset;
  assets: HeritageAsset[];
  mapLocations: MapLocationItem[];
  locationDrafts?: MapLocationItem[];
  myMapConfigs?: ClanMyMapConfig[];
  offlineQueue: OfflineQueueItem[];
  activeRole: RoleId;
  activeUserName: string;
  activeBranchScope?: string;
  activeUnitUid?: string;
  elderMode: boolean;
  reducedMotion: boolean;
  isOffline?: boolean;
  focusedMapUnitUid?: string | null;
  pendingLocationsCount?: number;
  lastSyncedAt: string;
  clanFamilyName?: string;
  onSelectUnit: (uid: string) => void;
  onSaveMapLocation: (params: {
    locationItem: MapLocationItem;
    updateUnitPatch?: {
      unitUid: string;
      mode: 'residence' | 'gravesite';
      areaText: string;
      coords?: GeoPointInfo;
      lastMileDirection: string;
      privacy: PrivacyLevel;
    };
  }) => void;
  onSubmitLocationProposal: (params: {
    targetUnitUid: string;
    mode: 'residence' | 'gravesite';
    layer?: GeoLayerKey;
    areaText: string;
    coords?: GeoPointInfo;
    lastMileDirection: string;
    reason: string;
    mapLocationDraft?: MapLocationItem;
  }) => void;
  onSaveLocationDraft?: (draft: MapLocationItem) => void;
  onDeleteLocationDraft?: (draftId: string) => void;
  onSaveMyMapConfig?: (cfg: ClanMyMapConfig) => Promise<void> | void;
  onStageKmlProposals?: (candidates: KmlStagingCandidate[]) => void;
  onAuditKmlExport?: (info: {
    scope: 'public' | 'member' | 'admin';
    format: 'kml' | 'csv';
    count: number;
  }) => void;
  onQuickIncense?: (uid: string) => void;
  onCommitStagedImport: (candidates: StagedImportCandidate[]) => void;
  onSyncOfflineQueue: () => void;
  onResetToOriginalSeed: () => void;
}

export const HeritageAndImport: React.FC<HeritageAndImportProps> = ({
  dataset,
  assets,
  mapLocations,
  locationDrafts = [],
  myMapConfigs = [],
  offlineQueue,
  activeRole,
  activeUserName,
  activeBranchScope,
  activeUnitUid,
  elderMode,
  reducedMotion,
  isOffline = false,
  focusedMapUnitUid,
  pendingLocationsCount = 0,
  lastSyncedAt,
  clanFamilyName,
  onSelectUnit,
  onSaveMapLocation,
  onSubmitLocationProposal,
  onSaveLocationDraft,
  onDeleteLocationDraft,
  onSaveMyMapConfig,
  onStageKmlProposals,
  onAuditKmlExport,
  onQuickIncense,
  onCommitStagedImport,
  onSyncOfflineQueue,
  onResetToOriginalSeed,
}) => {
  const perms = ROLE_PERMISSIONS[activeRole];
  const [sectionView, setSectionView] = useState<'all' | 'map' | 'archive' | 'import'>('all');
  const [stagedCandidates, setStagedCandidates] = useState<StagedImportCandidate[]>([]);
  const [stagedFileName, setStagedFileName] = useState('');
  const [importFeedback, setImportFeedback] = useState('');
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const [extractingRemote, setExtractingRemote] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setImportFeedback('Tệp vượt quá giới hạn an toàn 5MB.');
      return;
    }

    const lower = file.name.toLowerCase();
    setStagedFileName(file.name);

    // 1. Excel workbooks (.xlsx / .xls) parsed safely client-side
    if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
      const buf = await file.arrayBuffer();
      const candidates = parseWorkbookBufferToCandidates(buf, file.name, dataset.units);
      setStagedCandidates(candidates);
      setImportFeedback(
        candidates.length > 0
          ? `Đã bóc tách ${candidates.length} dòng từ bảng tính Excel ${file.name} vào vùng xem trước (chưa ghi vào dữ liệu chính).`
          : 'Không tìm thấy cột dữ liệu hợp lệ (name / Họ tên) trong bảng tính Excel.'
      );
      return;
    }

    // 2. PDF / DOCX / Scanned Images / Hán Nôm -> Express Server Proxy (/api/extract-heritage)
    if (
      lower.endsWith('.pdf') ||
      lower.endsWith('.docx') ||
      lower.endsWith('.png') ||
      lower.endsWith('.jpg') ||
      lower.endsWith('.jpeg') ||
      lower.endsWith('.webp')
    ) {
      setExtractingRemote(true);
      setImportFeedback(`Đang gửi ${file.name} tới bộ bóc tách tài liệu máy chủ...`);
      try {
        const { auth } = getFirebaseServices();
        const idToken = auth.currentUser ? await auth.currentUser.getIdToken() : null;
        if (!idToken) {
          setStagedCandidates([]);
          setImportFeedback(
            'Vui lòng đăng nhập tài khoản Firebase đã xác minh để sử dụng bộ bóc tách tài liệu máy chủ.'
          );
          return;
        }
        const buf = await file.arrayBuffer();
        const bytes = new Uint8Array(buf);
        let binary = '';
        for (let i = 0; i < bytes.length; i += 1) {
          binary += String.fromCharCode(bytes[i]);
        }
        const base64Data = btoa(binary);
        const res = await fetch('/api/extract-heritage', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            fileName: file.name,
            mimeType: file.type || 'application/octet-stream',
            base64Data,
          }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          status?: string;
          message?: string;
          candidates?: Array<{
            name: string;
            title?: string;
            generation?: number;
            parentHint?: string;
            deceased?: boolean;
            extractionMode?: 'verbatim' | 'inferred';
            confidence?: number;
            sourceLocationHint?: string;
          }>;
        };
        if (!res.ok || !data.ok) {
          setStagedCandidates([]);
          setImportFeedback(
            data.message ||
              'Máy chủ chưa cấu hình khóa GEMINI_API_KEY cho phân tích OCR/PDF/Hán Nôm. Vui lòng sử dụng JSON/CSV/GEDCOM/Excel hoặc cấu hình Secret trên máy chủ.'
          );
          return;
        }
        const sourceFmt: StagedImportCandidate['sourceFormat'] = lower.endsWith('.pdf')
          ? 'pdf'
          : lower.endsWith('.docx')
          ? 'docx'
          : 'image_ocr';
        const candidates: StagedImportCandidate[] = (data.candidates || []).map((c, idx) => ({
          tempId: `stg_ai_${Date.now()}_${idx}`,
          sourceFormat: sourceFmt,
          extractionMode: c.extractionMode || 'inferred',
          confidence: typeof c.confidence === 'number' ? c.confidence : 0.78,
          name: c.name,
          title: c.title || 'Ông/Bà',
          generation: typeof c.generation === 'number' ? c.generation : 5,
          parentHint: c.parentHint || 'Trích xuất từ tài liệu tải lên',
          deceased: Boolean(c.deceased),
          sourceLocationHint: c.sourceLocationHint || file.name,
          selectedAction: 'import_as_draft',
        }));
        setStagedCandidates(candidates);
        setImportFeedback(
          candidates.length > 0
            ? `Máy chủ đã bóc tách ${candidates.length} ứng viên từ ${file.name} (trạng thái nháp — cần kiểm duyệt trước khi nhập).`
            : 'Máy chủ đã phân tích xong nhưng không phát hiện hồ sơ thành viên rõ ràng.'
        );
      } catch {
        setImportFeedback(
          'Không kết nối được API bóc tách máy chủ (/api/extract-heritage). Bạn vẫn có thể nhập trực tiếp JSON, CSV, Excel hoặc GEDCOM.'
        );
      } finally {
        setExtractingRemote(false);
      }
      return;
    }

    // 3. Plain JSON / CSV / GEDCOM
    const text = await file.text();
    const candidates = parseStagedImportContent(text, file.name, dataset.units);
    setStagedCandidates(candidates);
    setImportFeedback(
      candidates.length > 0
        ? `Đã bóc tách ${candidates.length} ứng viên hồ sơ từ ${file.name} vào vùng xem trước (chưa ghi vào dữ liệu chính).`
        : 'Không trích xuất được bản ghi hợp lệ từ tệp này. Hỗ trợ .json, .csv, .xlsx, .ged, .pdf hoặc ảnh scan.'
    );
  };

  const handleLoadSampleCsvPreview = () => {
    const sampleCsv = [
      'name,title,generation,parentHint,deceased',
      'Đỗ Hoàng Hiệp,Ông,5,n_2_2_2_1,false',
      'Đỗ Minh Nhật,Ông,6,n_8_1_1_2_1,false',
      'Đỗ Thị Lan Anh,Bà,6,n_7_6_1_1_1,false',
    ].join('\n');
    const candidates = parseStagedImportContent(
      sampleCsv,
      'mau_bo_sung_doi_6.csv',
      dataset.units
    );
    setStagedFileName('mau_bo_sung_doi_6.csv (Mẫu kiểm thử)');
    setStagedCandidates(candidates);
    setImportFeedback(
      `Đã bóc tách ${candidates.length} ứng viên từ mẫu CSV: phát hiện 1 hồ sơ trùng lặp (Đỗ Hoàng Hiệp) và 2 hồ sơ mới.`
    );
  };

  const handleExportJson = () => {
    const payload = exportToEnhancedClanJson(dataset);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gia_pha_ho_do_${dataset.units.length}_cum.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportGedcom = () => {
    const ged = exportToGedcom(dataset.units, dataset.familyName);
    const blob = new Blob([ged], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gia_pha_ho_do_tu_huy.ged';
    a.click();
    URL.revokeObjectURL(url);
  };

  const updateCandidateAction = (
    tempId: string,
    action: StagedImportCandidate['selectedAction']
  ) => {
    setStagedCandidates((prev) =>
      prev.map((c) => (c.tempId === tempId ? { ...c, selectedAction: action } : c))
    );
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-stone-200 dark:border-stone-800 pb-4 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-semibold text-stone-950 dark:text-stone-50">
            Bản Đồ Số Dòng Họ, Kho Tư Liệu &amp; Bóc Tách Dữ Liệu
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
            Xem phân bổ thành viên đang sống, vị trí mộ phần tổ tiên trên Bản đồ tuỳ chỉnh dòng họ, lưu giữ tư liệu phả ký và nhập xuất GEDCOM / JSON.
          </p>
        </div>

        <div
          role="group"
          aria-label="Phân khu Tư liệu & Bản đồ"
          className="inline-flex flex-wrap p-1 rounded-md bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 gap-1 shrink-0"
        >
          {[
            { id: 'all', label: 'Tất cả' },
            { id: 'map', label: 'Bản đồ Dòng họ' },
            { id: 'archive', label: `Kho Tư liệu (${assets.length})` },
            { id: 'import', label: 'Bóc tách & GEDCOM' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              data-testid={`heritage-section-tab-${tab.id}`}
              onClick={() => setSectionView(tab.id as typeof sectionView)}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                sectionView === tab.id
                  ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-950 dark:hover:text-stone-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Section 1: Custom Interactive Clan Map */}
      {(sectionView === 'all' || sectionView === 'map') && (
        <ClanCustomMap
          units={dataset.units}
          mapLocations={mapLocations}
          locationDrafts={locationDrafts}
          myMapConfigs={myMapConfigs}
          activeRole={activeRole}
          activeUserName={activeUserName}
          activeBranchScope={activeBranchScope}
          activeUnitUid={activeUnitUid}
          elderMode={elderMode}
          reducedMotion={reducedMotion}
          isOffline={isOffline}
          focusedUnitUid={focusedMapUnitUid}
          pendingLocationsCount={pendingLocationsCount}
          clanFamilyName={clanFamilyName || dataset.familyName}
          onSelectUnit={onSelectUnit}
          onSaveMapLocation={onSaveMapLocation}
          onSubmitLocationProposal={onSubmitLocationProposal}
          onSaveLocationDraft={onSaveLocationDraft}
          onDeleteLocationDraft={onDeleteLocationDraft}
          onSaveMyMapConfig={onSaveMyMapConfig}
          onStageKmlProposals={onStageKmlProposals}
          onAuditKmlExport={onAuditKmlExport}
          onQuickIncense={onQuickIncense}
        />
      )}

      {/* Section 2: Digital Heritage Archive */}
      {(sectionView === 'all' || sectionView === 'archive') && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Archive className="w-5 h-5 text-stone-500" aria-hidden="true" />
            <h2 className="font-serif-display text-xl font-semibold">
              Kho Tư Liệu &amp; Phả Ký Số ({assets.length})
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {assets.map((asset) => (
              <article
                key={asset.id}
                className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-5 space-y-2.5 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="text-xs text-stone-500 dark:text-stone-400">
                    {asset.periodLabel} · Phiên bản {asset.version}
                  </div>
                  <h3 className="font-semibold text-base text-stone-950 dark:text-stone-50">
                    {asset.title}
                  </h3>
                  <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                    {asset.summary}
                  </p>
                </div>
                <div className="pt-3 border-t border-stone-200 dark:border-stone-800 text-xs text-stone-500 dark:text-stone-400 flex items-center justify-between gap-2">
                  <span className="truncate">Nguồn: {asset.source}</span>
                  {asset.linkedUnitUid && (
                    <button
                      type="button"
                      onClick={() => onSelectUnit(asset.linkedUnitUid!)}
                      className="text-[#991B1B] dark:text-red-400 font-medium hover:underline shrink-0"
                    >
                      Mở hồ sơ
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Section 3: Staged Data Extractor & GEDCOM/JSON Export */}
      {(sectionView === 'all' || sectionView === 'import') && (
        <section className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
          <div>
            <h2 className="font-serif-display text-xl font-semibold flex items-center gap-2">
              <FileUp className="w-5 h-5 text-stone-500" aria-hidden="true" />
              <span>Bóc Tách Tệp Tải Lên &amp; Nhập Xuất Chuẩn Quốc Tế</span>
            </h2>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
              Hỗ trợ xem trước tách biệt dữ liệu gốc/suy luận, phát hiện trùng lặp và tạo bản nhập nháp có kiểm duyệt.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!perms.canExportData}
              onClick={handleExportGedcom}
              className="px-3.5 py-2 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-45 flex items-center gap-1.5 min-h-[38px]"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Xuất GEDCOM</span>
            </button>
            <button
              type="button"
              disabled={!perms.canExportData}
              onClick={handleExportJson}
              className="px-3.5 py-2 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-45 flex items-center gap-1.5 min-h-[38px]"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Xuất JSON V1.1</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 text-xs font-medium cursor-pointer hover:opacity-90 min-h-[40px]">
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>
              {extractingRemote
                ? 'Đang phân tích tài liệu...'
                : 'Chọn tệp JSON / CSV / Excel / GEDCOM / PDF / Ảnh scan'}
            </span>
            <input
              type="file"
              disabled={extractingRemote}
              accept=".json,.csv,.ged,.txt,.xlsx,.xls,.pdf,.docx,.png,.jpg,.jpeg,.webp"
              onChange={handleFileUpload}
              className="sr-only"
            />
          </label>

          <button
            type="button"
            onClick={handleLoadSampleCsvPreview}
            className="px-3.5 py-2 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[40px]"
          >
            Thử bóc tách tệp CSV mẫu
          </button>
        </div>

        {importFeedback && (
          <div className="text-xs p-3 rounded-md bg-[#F3EFE6] dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-stone-800 dark:text-stone-200">
            {importFeedback}
          </div>
        )}

        {stagedCandidates.length > 0 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold">
                Bảng xem trước bóc tách: {stagedFileName}
              </span>
              {perms.canImportData ? (
                <button
                  type="button"
                  onClick={() => {
                    onCommitStagedImport(stagedCandidates);
                    setStagedCandidates([]);
                    setImportFeedback(
                      'Đã tạo các đề xuất nhập nháp từ bảng xem trước vào mục Đề Xuất để kiểm duyệt.'
                    );
                  }}
                  className="px-3.5 py-2 rounded-md bg-[#991B1B] hover:bg-[#7F1D1D] text-white font-medium min-h-[38px]"
                >
                  Gửi vào hàng đợi duyệt
                </button>
              ) : (
                <span className="text-amber-700 dark:text-amber-400">
                  Cần vai trò Biên tập viên hoặc Quản trị dòng họ để đưa dữ liệu bóc tách vào hàng đợi.
                </span>
              )}
            </div>

            <div className="overflow-x-auto border border-stone-200 dark:border-stone-800 rounded-md">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-stone-50 dark:bg-stone-900 border-b border-stone-200 dark:border-stone-800 text-stone-500">
                    <th className="py-2.5 px-3 font-semibold">Họ tên trích xuất</th>
                    <th className="py-2.5 px-3 font-semibold">Nguồn trích</th>
                    <th className="py-2.5 px-3 font-semibold">Độ tin cậy</th>
                    <th className="py-2.5 px-3 font-semibold">Cảnh báo trùng lặp</th>
                    <th className="py-2.5 px-3 font-semibold">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200/70 dark:divide-stone-800">
                  {stagedCandidates.map((c) => (
                    <tr key={c.tempId}>
                      <td className="py-2.5 px-3 font-medium">
                        {c.title} {c.name} · Đời {c.generation}
                      </td>
                      <td className="py-2.5 px-3">
                        {c.extractionMode === 'verbatim' ? 'Nguyên văn' : 'Suy luận'} ({c.sourceFormat.toUpperCase()})
                      </td>
                      <td className="py-2.5 px-3 font-mono-tabular">
                        {Math.round(c.confidence * 100)}%
                      </td>
                      <td className="py-2.5 px-3">
                        {c.duplicateMatchName ? (
                          <span className="text-amber-700 dark:text-amber-400 font-medium">
                            Nghi trùng: {c.duplicateMatchName}
                          </span>
                        ) : (
                          <span className="text-emerald-700 dark:text-emerald-400">
                            Không trùng
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        <select
                          aria-label={`Chọn xử lý cho ${c.name}`}
                          value={c.selectedAction}
                          onChange={(e) =>
                            updateCandidateAction(
                              c.tempId,
                              e.target.value as StagedImportCandidate['selectedAction']
                            )
                          }
                          className="px-2 py-1 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                        >
                          <option value="import_as_draft">Nhập làm bản nháp</option>
                          <option value="skip">Bỏ qua</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        </section>
      )}

      {/* Section 4: Offline Outbox Queue & Reset to Original 152-node JSON */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif-display text-lg font-semibold">
              Hàng Đợi Đồng Bộ Ngoại Tuyến ({offlineQueue.length})
            </h2>
            <button
              type="button"
              onClick={onSyncOfflineQueue}
              disabled={offlineQueue.filter((q) => q.status === 'pending').length === 0}
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-45 flex items-center gap-1.5 min-h-[34px]"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Đồng bộ ngay</span>
            </button>
          </div>
          <p className="text-xs text-stone-500 dark:text-stone-400 font-mono-tabular">
            Đồng bộ gần nhất: {new Date(lastSyncedAt).toLocaleString('vi-VN')}
          </p>
          {offlineQueue.length === 0 ? (
            <p className="text-sm text-stone-600 dark:text-stone-400">
              Chưa có thao tác ngoại tuyến nào đang chờ. Bật chế độ &ldquo;Đang Ngoại tuyến&rdquo; trên thanh công cụ để thử ghi nháp khi mất mạng.
            </p>
          ) : (
            <ul className="divide-y divide-stone-200 dark:divide-stone-800 text-xs">
              {offlineQueue.map((item) => (
                <li key={item.id} className="py-2 flex items-center justify-between gap-2">
                  <span>{item.summary}</span>
                  <span className="font-mono-tabular font-medium">
                    {item.status === 'pending' ? 'Đang chờ' : 'Đã đồng bộ'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border border-stone-200 dark:border-stone-800 bg-[#F3EFE6]/50 dark:bg-[#1E1B18] rounded-lg p-5 space-y-3">
          <h2 className="font-serif-display text-lg font-semibold">
            Khôi Phục Dữ Liệu Gốc Đã Bóc Tách
          </h2>
          <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
            Dữ liệu gốc được bóc tách tự động từ tệp{' '}
            <code className="font-mono-tabular">gia_pha_ho_do_v1.1_152_thanh_vien_48a7105e.json</code>{' '}
            trong lần khởi tạo đầu tiên. Bạn có thể khôi phục nguyên trạng 152 cụm hồ sơ ban đầu bất cứ lúc nào.
          </p>
          {!resetConfirmOpen ? (
            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              className="px-3.5 py-2 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 inline-flex items-center gap-1.5 min-h-[38px]"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Khôi phục dữ liệu gốc 152 cụm</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs font-medium text-[#991B1B] dark:text-red-400">
                Xác nhận đặt lại toàn bộ thay đổi cục bộ?
              </span>
              <button
                type="button"
                onClick={() => {
                  onResetToOriginalSeed();
                  setResetConfirmOpen(false);
                }}
                className="px-3 py-1.5 text-xs font-medium rounded-md bg-[#991B1B] text-white min-h-[34px]"
              >
                Đồng ý khôi phục
              </button>
              <button
                type="button"
                onClick={() => setResetConfirmOpen(false)}
                className="px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 min-h-[34px]"
              >
                Hủy
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
