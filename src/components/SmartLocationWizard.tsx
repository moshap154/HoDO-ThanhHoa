import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Crosshair,
  FileCheck2,
  ImagePlus,
  MapPin,
  Navigation,
  Save,
  Send,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ClanUnit,
  GeoLayerKey,
  GeoLocationType,
  GeoPointInfo,
  LocationPrecision,
  LocationWorkflowStatus,
  MapLocationItem,
  PrivacyLevel,
  RoleId,
} from '../types/genealogy';
import {
  type ClanMapPin,
  detectDuplicateLocations,
  findNearestProvince,
  GEO_LAYER_META,
  GEO_LAYER_ORDER,
  inferProvinceFromText,
  PRECISION_LABELS,
  VIETNAM_PROVINCE_COORDS,
} from '../utils/clanMapUtils';
import { formatPersonDisplayName } from '../utils/genealogyParser';
import { getPrivacyLabelVi, sanitizeSafeMediaUrl } from '../utils/profileDossier';
import { ROLE_PERMISSIONS } from '../utils/rbacAndState';
import { LocationQuickPicker } from './LocationQuickPicker';

export interface SmartLocationWizardProps {
  units: ClanUnit[];
  existingPins: ClanMapPin[];
  mapLocations: MapLocationItem[];
  drafts: MapLocationItem[];
  activeRole: RoleId;
  activeUserName: string;
  activeBranchScope: string;
  elderMode: boolean;
  isOffline: boolean;
  pickedCoords?: { lat: number; lng: number; provinceName: string } | null;
  pickOnMapMode?: boolean;
  editingDraft?: MapLocationItem | null;
  preselectedUnitUid?: string | null;
  preselectedMode?: 'residence' | 'gravesite' | null;
  onRequestPickOnMap: () => void;
  onSaveDraft: (draft: MapLocationItem) => void;
  onDeleteDraft?: (draftId: string) => void;
  onSubmitLocationProposal: (params: {
    targetUnitUid: string;
    mode: 'residence' | 'gravesite';
    layer?: GeoLayerKey;
    areaText: string;
    coords?: GeoPointInfo;
    lastMileDirection: string;
    reason: string;
    mapLocationDraft: MapLocationItem;
  }) => void;
  onDirectVerifyLocation: (params: {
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
  onClose?: () => void;
}

const LAYER_TO_LOCATION_TYPES: Record<
  GeoLayerKey,
  Array<{ id: GeoLocationType; label: string }>
> = {
  que_quan: [
    { id: 'ancestral_origin', label: 'Quê gốc / Nơi phát tích dòng họ' },
    { id: 'heritage_site', label: 'Địa danh lịch sử dòng họ' },
  ],
  noi_sinh: [{ id: 'birthplace', label: 'Nơi sinh thành viên' }],
  thanh_vien: [
    { id: 'residence', label: 'Nơi cư trú hiện nay (ẩn mặc định GPS)' },
    { id: 'workplace', label: 'Đơn vị / Khu vực công tác tự nguyện' },
  ],
  di_cu: [{ id: 'migration_stop', label: 'Chặng di cư lịch sử có tư liệu' }],
  mo_phan: [{ id: 'gravesite', label: 'Mộ phần / Khu mộ tổ tiên' }],
  tu_duong: [
    { id: 'ancestral_hall', label: 'Nhà thờ Tổ / Từ đường chi' },
    { id: 'gathering_point', label: 'Địa điểm họp họ / giỗ tổ' },
  ],
};

const WORKFLOW_STATUS_LABELS: Record<LocationWorkflowStatus, string> = {
  draft: 'Bản nháp trên máy',
  pending_review: 'Đang chờ duyệt',
  needs_info: 'Cần bổ sung chứng cứ',
  verified: 'Đã xác minh chính thức',
  rejected: 'Bị từ chối',
  editing: 'Đang chỉnh sửa',
  conflict: 'Xung đột phiên bản',
};

export const SmartLocationWizard: React.FC<SmartLocationWizardProps> = ({
  units,
  existingPins,
  mapLocations,
  drafts,
  activeRole,
  activeUserName,
  elderMode,
  isOffline,
  pickedCoords,
  pickOnMapMode = false,
  editingDraft,
  preselectedUnitUid,
  preselectedMode,
  onRequestPickOnMap,
  onSaveDraft,
  onDeleteDraft,
  onSubmitLocationProposal,
  onDirectVerifyLocation,
  onClose,
}) => {
  const perms = ROLE_PERMISSIONS[activeRole];
  const canDirectVerify = perms.canApproveProposal || perms.canEditDirect;

  const [draftId, setDraftId] = useState<string>('');
  const [layer, setLayer] = useState<GeoLayerKey>(
    preselectedMode === 'gravesite' ? 'mo_phan' : 'thanh_vien'
  );
  const [locationType, setLocationType] = useState<GeoLocationType>(
    preselectedMode === 'gravesite' ? 'gravesite' : 'residence'
  );
  const [linkedUnitUid, setLinkedUnitUid] = useState<string>(preselectedUnitUid || '');
  const [title, setTitle] = useState<string>('');
  const [historicalPlaceName, setHistoricalPlaceName] = useState<string>('');
  const [currentPlaceName, setCurrentPlaceName] = useState<string>('');
  const [areaLabel, setAreaLabel] = useState<string>('');
  const [provinceName, setProvinceName] = useState<string>('Thái Bình');
  const [districtName, setDistrictName] = useState<string>('');
  const [wardName, setWardName] = useState<string>('');
  const [validFrom, setValidFrom] = useState<string>('');
  const [validTo, setValidTo] = useState<string>('');
  const [latStr, setLatStr] = useState<string>('20.4463');
  const [lngStr, setLngStr] = useState<string>('106.3365');
  const [precision, setPrecision] = useState<LocationPrecision>('ward_approx');
  const [privacy, setPrivacy] = useState<PrivacyLevel>('private');
  const [lastMileDirection, setLastMileDirection] = useState<string>('');
  const [sourceEvidence, setSourceEvidence] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [imageUrlInput, setImageUrlInput] = useState<string>('');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [localZone, setLocalZone] =
    useState<NonNullable<MapLocationItem['localPlot']>['zone']>('nghia_trang_khu_a');
  const [cemeteryName, setCemeteryName] = useState<string>('');
  const [plotCode, setPlotCode] = useState<string>('');
  const [plotRow, setPlotRow] = useState<string>('');
  const [burialDate, setBurialDate] = useState<string>('');
  const [caretakerName, setCaretakerName] = useState<string>('');
  const [fromArea, setFromArea] = useState<string>('Thái Bình');
  const [fromLatStr, setFromLatStr] = useState<string>('20.4463');
  const [fromLngStr, setFromLngStr] = useState<string>('106.3365');
  const [migrationPeriod, setMigrationPeriod] = useState<string>('');
  const [migrationReason, setMigrationReason] = useState<string>('');

  const [geoLoading, setGeoLoading] = useState(false);
  const [feedback, setFeedback] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [publicPrivacyWarnAccepted, setPublicPrivacyWarnAccepted] = useState(false);

  // Sync incoming map click coordinates
  useEffect(() => {
    if (!pickedCoords) return;
    setLatStr(String(pickedCoords.lat));
    setLngStr(String(pickedCoords.lng));
    setProvinceName(pickedCoords.provinceName);
    setAreaLabel((prev) =>
      prev.trim() ? prev : `${pickedCoords.provinceName} (${pickedCoords.lat}, ${pickedCoords.lng})`
    );
    setFeedback(
      `Đã nhận tọa độ (${pickedCoords.lat}, ${pickedCoords.lng}) tại ${pickedCoords.provinceName} từ bản đồ.`
    );
  }, [pickedCoords]);

  // Pre-fill if linkedUnitUid / mode comes from parent
  useEffect(() => {
    if (!preselectedUnitUid) return;
    const u = units.find((x) => x.uid === preselectedUnitUid);
    if (!u) return;
    const targetLayer: GeoLayerKey = preselectedMode === 'gravesite' ? 'mo_phan' : 'thanh_vien';
    setLinkedUnitUid(u.uid);
    setLayer(targetLayer);
    setLocationType(preselectedMode === 'gravesite' ? 'gravesite' : 'residence');
    const personName = formatPersonDisplayName(u.husband.title, u.husband.name);
    setTitle(preselectedMode === 'gravesite' ? `Mộ phần ${personName}` : `Nơi ở: ${personName}`);
    setPrivacy(preselectedMode === 'gravesite' ? 'clan_members' : u.residencePrivacy || 'private');
    setPrecision(preselectedMode === 'gravesite' ? 'ward_approx' : 'province_approx');
    const defaultProv =
      inferProvinceFromText(
        preselectedMode === 'gravesite' ? u.gravesiteNote || u.hometown : u.residenceArea
      ) || VIETNAM_PROVINCE_COORDS[0];
    setProvinceName(defaultProv.name);
    if (preselectedMode === 'gravesite' && u.graveCoords) {
      setLatStr(String(u.graveCoords.lat));
      setLngStr(String(u.graveCoords.lng));
      setAreaLabel(u.gravesiteNote || defaultProv.name);
      setCemeteryName(u.graveCoords.cemeteryName || '');
      setPlotCode(u.graveCoords.plotCode || '');
    } else if (preselectedMode === 'residence' && u.residenceCoords) {
      setLatStr(String(u.residenceCoords.lat));
      setLngStr(String(u.residenceCoords.lng));
      setAreaLabel(u.residenceArea || defaultProv.name);
    } else {
      setLatStr(String(defaultProv.lat));
      setLngStr(String(defaultProv.lng));
    }
  }, [preselectedUnitUid, preselectedMode, units]);

  // Load an existing draft if chosen
  const loadDraftIntoForm = (draft: MapLocationItem) => {
    setDraftId(draft.id);
    setLayer(draft.layer);
    setLocationType(draft.locationType || LAYER_TO_LOCATION_TYPES[draft.layer][0].id);
    setLinkedUnitUid(draft.linkedUnitUid || '');
    setTitle(draft.title || '');
    setHistoricalPlaceName(draft.historicalPlaceName || '');
    setCurrentPlaceName(draft.currentPlaceName || '');
    setAreaLabel(draft.areaLabel || '');
    setProvinceName(draft.provinceName || 'Thái Bình');
    setDistrictName(draft.districtName || '');
    setWardName(draft.wardName || '');
    setValidFrom(draft.validFrom || '');
    setValidTo(draft.validTo || '');
    setLatStr(draft.lat !== undefined ? String(draft.lat) : '20.4463');
    setLngStr(draft.lng !== undefined ? String(draft.lng) : '106.3365');
    setPrecision(draft.precision || 'ward_approx');
    setPrivacy(draft.privacy || 'private');
    setLastMileDirection(draft.lastMileDirection || '');
    setSourceEvidence(draft.sourceEvidence || '');
    setImageUrls(draft.imageUrls || []);
    setCemeteryName(draft.cemeteryName || '');
    setPlotCode(draft.localPlot?.plotCode || '');
    setPlotRow(draft.plotRow || '');
    setBurialDate(draft.burialDate || '');
    setCaretakerName(draft.caretakerName || '');
    setFromArea(draft.fromArea || '');
    setFromLatStr(draft.fromLat !== undefined ? String(draft.fromLat) : '');
    setFromLngStr(draft.fromLng !== undefined ? String(draft.fromLng) : '');
    setMigrationPeriod(draft.migrationPeriod || '');
    setMigrationReason(draft.migrationReason || '');
    setFeedback(`Đang mở bản nháp "${draft.title}".`);
    setErrorMsg('');
  };

  useEffect(() => {
    if (editingDraft) {
      loadDraftIntoForm(editingDraft);
    }
  }, [editingDraft]);

  const handleLayerChange = (nextLayer: GeoLayerKey) => {
    setLayer(nextLayer);
    const defaultType = LAYER_TO_LOCATION_TYPES[nextLayer][0].id;
    setLocationType(defaultType);
    if (nextLayer === 'thanh_vien') {
      setPrivacy('private');
      setPrecision('province_approx');
    } else if (nextLayer === 'tu_duong' || nextLayer === 'que_quan') {
      setPrivacy('clan_members');
      setPrecision('ward_approx');
    } else {
      setPrivacy('clan_members');
      setPrecision('ward_approx');
    }
    setPublicPrivacyWarnAccepted(false);
  };

  const selectedUnit = useMemo(
    () => units.find((u) => u.uid === linkedUnitUid),
    [units, linkedUnitUid]
  );

  const parsedLat = Number(latStr);
  const parsedLng = Number(lngStr);
  const hasValidCoords = Number.isFinite(parsedLat) && Number.isFinite(parsedLng);

  // Dynamic duplicate / nearby check (< 2km or matching person+layer or title)
  const duplicateCheck = useMemo(() => {
    if (!title.trim() && !linkedUnitUid && !hasValidCoords) {
      return { isDuplicate: false, matches: [] };
    }
    return detectDuplicateLocations(
      {
        title: title.trim() || areaLabel.trim(),
        layer,
        lat: hasValidCoords ? parsedLat : undefined,
        lng: hasValidCoords ? parsedLng : undefined,
        linkedUnitUid: linkedUnitUid || undefined,
      },
      existingPins
    );
  }, [title, areaLabel, layer, hasValidCoords, parsedLat, parsedLng, linkedUnitUid, existingPins]);

  const handleBrowserGps = () => {
    setErrorMsg('');
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setErrorMsg('Trình duyệt không hỗ trợ định vị GPS. Hãy chọn tỉnh/thành hoặc chấm trên bản đồ.');
      return;
    }
    setGeoLoading(true);
    setFeedback('Đang xin quyền truy cập GPS từ thiết bị (chỉ lấy 1 lần theo yêu cầu)...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const rawLat = Number(pos.coords.latitude.toFixed(5));
        const rawLng = Number(pos.coords.longitude.toFixed(5));
        const nearest = findNearestProvince(rawLat, rawLng);
        setLatStr(String(rawLat));
        setLngStr(String(rawLng));
        setProvinceName(nearest.name);
        if (!areaLabel.trim()) {
          setAreaLabel(`${nearest.name} (GPS: ${rawLat}, ${rawLng})`);
        }
        setGeoLoading(false);
        setFeedback(`Đã lấy tọa độ GPS thiết bị (${rawLat}, ${rawLng}) gần ${nearest.name}. Vui lòng kiểm tra mức chia sẻ riêng tư trước khi gửi.`);
      },
      (err) => {
        setGeoLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setErrorMsg('Bạn đã từ chối quyền định vị GPS. Hãy chọn Tỉnh/Thành hoặc bấm "Chấm trực tiếp trên Bản đồ".');
        } else {
          setErrorMsg('Không thể lấy tín hiệu GPS (cần HTTPS hoặc bật dịch vụ định vị). Bạn có thể chọn tỉnh hoặc chấm trên bản đồ.');
        }
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleUploadPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setErrorMsg('Chỉ hỗ trợ ảnh định dạng PNG, JPEG hoặc WebP.');
      return;
    }
    if (file.size > 400 * 1024) {
      setErrorMsg('Ảnh vượt quá giới hạn 400KB để bảo đảm đồng bộ ngoại tuyến. Vui lòng chọn ảnh nhẹ hơn.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const str = typeof reader.result === 'string' ? reader.result : '';
      const safe = sanitizeSafeMediaUrl(str);
      if (safe) {
        setImageUrls((prev) => [...prev.slice(0, 3), safe]);
        setErrorMsg('');
        setFeedback('Đã đính kèm ảnh tư liệu / bia mộ.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddImageUrl = () => {
    const safe = sanitizeSafeMediaUrl(imageUrlInput);
    if (!safe) {
      setErrorMsg('URL ảnh không hợp lệ (chỉ chấp nhận https:// hoặc http://).');
      return;
    }
    setImageUrls((prev) => [...prev.slice(0, 3), safe]);
    setImageUrlInput('');
    setErrorMsg('');
  };

  const buildLocationObject = (status: LocationWorkflowStatus): MapLocationItem | null => {
    const cleanArea = areaLabel.trim() || provinceName.trim();
    if (!cleanArea) {
      setErrorMsg('Vui lòng nhập Khu vực / Địa danh hoặc chọn Tỉnh/Thành.');
      return null;
    }

    const cleanTitle =
      title.trim() ||
      (selectedUnit
        ? `${GEO_LAYER_META[layer].shortLabelVi}: ${formatPersonDisplayName(
            selectedUnit.husband.title,
            selectedUnit.husband.name
          )}`
        : cleanArea);

    if (
      layer === 'thanh_vien' &&
      privacy === 'public' &&
      !publicPrivacyWarnAccepted
    ) {
      setErrorMsg(
        'Vị trí người đang sống mặc định là Riêng tư. Vui lòng tích xác nhận đồng ý trước khi đặt ở mức Công khai.'
      );
      return null;
    }

    const finalLat = hasValidCoords ? parsedLat : findNearestProvince(20.4463, 106.3365).lat;
    const finalLng = hasValidCoords ? parsedLng : findNearestProvince(20.4463, 106.3365).lng;
    const fromParsedLat = Number(fromLatStr);
    const fromParsedLng = Number(fromLngStr);

    const existingId = draftId || `loc_${layer}_${Date.now()}`;
    return {
      id: existingId,
      title: cleanTitle,
      layer,
      locationType,
      branchId: selectedUnit?.branchId || 'all',
      branchScope: selectedUnit ? selectedUnit.branchName : 'Toàn dòng họ',
      generation: selectedUnit?.generation,
      areaLabel: cleanArea,
      historicalPlaceName: historicalPlaceName.trim() || undefined,
      currentPlaceName: currentPlaceName.trim() || undefined,
      provinceName: provinceName.trim() || findNearestProvince(finalLat, finalLng).name,
      districtName: districtName.trim() || undefined,
      wardName: wardName.trim() || undefined,
      validFrom: validFrom.trim() || undefined,
      validTo: validTo.trim() || undefined,
      geometryType: layer === 'di_cu' ? 'LineString' : 'Point',
      lat: finalLat,
      lng: finalLng,
      precision,
      privacy,
      verificationStatus: status,
      linkedUnitUid: selectedUnit?.uid,
      linkedPersonName: selectedUnit
        ? formatPersonDisplayName(selectedUnit.husband.title, selectedUnit.husband.name)
        : undefined,
      isSamplePlaceholder: false,
      lastMileDirection:
        lastMileDirection.trim() ||
        (layer === 'mo_phan'
          ? 'Cần bổ sung chỉ dẫn đoạn đường cuối vào nghĩa trang.'
          : 'Ghi nhận vị trí theo khai báo thành viên.'),
      sourceEvidence: sourceEvidence.trim() || 'Thành viên cung cấp trên Bản đồ số',
      imageUrls: imageUrls.length > 0 ? imageUrls : undefined,
      memberCount: 1,
      cemeteryName: layer === 'mo_phan' ? cemeteryName.trim() || undefined : undefined,
      plotRow: layer === 'mo_phan' ? plotRow.trim() || undefined : undefined,
      burialDate: layer === 'mo_phan' ? burialDate.trim() || undefined : undefined,
      caretakerName: layer === 'mo_phan' ? caretakerName.trim() || undefined : undefined,
      localPlot:
        layer === 'mo_phan' || layer === 'tu_duong'
          ? {
              zone: layer === 'tu_duong' ? 'tu_duong' : localZone,
              gridX: 4,
              gridY: layer === 'tu_duong' ? 2 : 5,
              plotCode: plotCode.trim() || undefined,
            }
          : undefined,
      fromArea: layer === 'di_cu' ? fromArea.trim() || undefined : undefined,
      fromLat: layer === 'di_cu' && Number.isFinite(fromParsedLat) ? fromParsedLat : undefined,
      fromLng: layer === 'di_cu' && Number.isFinite(fromParsedLng) ? fromParsedLng : undefined,
      migrationPeriod: layer === 'di_cu' ? migrationPeriod.trim() || undefined : undefined,
      migrationReason: layer === 'di_cu' ? migrationReason.trim() || undefined : undefined,
      addedBy: activeUserName,
      syncStatus: isOffline ? 'pending_sync' : status === 'draft' ? 'local_draft' : 'synced',
      version: 1,
      updatedAt: new Date().toISOString(),
    };
  };

  const handleSaveDraftClick = () => {
    setErrorMsg('');
    const loc = buildLocationObject('draft');
    if (!loc) return;
    setDraftId(loc.id);
    onSaveDraft(loc);
    setFeedback(`Đã lưu bản nháp "${loc.title}" trên thiết bị${isOffline ? ' (sẽ sẵn sàng gửi khi có mạng)' : ''}.`);
  };

  const handleSubmitProposalClick = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const loc = buildLocationObject('pending_review');
    if (!loc) return;
    if (!sourceEvidence.trim() && !reason.trim()) {
      setErrorMsg('Vui lòng nhập Lý do hoặc Nguồn chứng cứ để Ban quản trị đối chiếu.');
      return;
    }

    const fallbackUnitUid =
      selectedUnit?.uid ||
      units.find((u) => !u.isDaughterGroup)?.uid ||
      'n_ancestor_gen_minus_2';

    const coords: GeoPointInfo = {
      lat: loc.lat ?? 20.4463,
      lng: loc.lng ?? 106.3365,
      precision: loc.precision || 'ward_approx',
      provinceName: loc.provinceName,
      districtName: loc.districtName,
      wardName: loc.wardName,
      cemeteryName: loc.cemeteryName,
      plotCode: loc.localPlot?.plotCode,
      updatedAt: new Date().toISOString(),
    };

    onSubmitLocationProposal({
      targetUnitUid: fallbackUnitUid,
      mode: layer === 'mo_phan' ? 'gravesite' : 'residence',
      layer,
      areaText: loc.areaLabel,
      coords,
      lastMileDirection: loc.lastMileDirection,
      reason:
        reason.trim() ||
        `Đề xuất bổ sung ${GEO_LAYER_META[layer].labelVi}: ${loc.title}`,
      mapLocationDraft: loc,
    });

    if (draftId && onDeleteDraft) {
      onDeleteDraft(draftId);
      setDraftId('');
    }
    setFeedback(
      isOffline
        ? 'Đang ngoại tuyến: Đề xuất vị trí đã được xếp vào hàng đợi đồng bộ.'
        : 'Đã gửi đề xuất vị trí (trạng thái Đang chờ duyệt) tới Ban quản trị.'
    );
  };

  const handleDirectVerifyClick = () => {
    if (!canDirectVerify) return;
    setErrorMsg('');
    const loc = buildLocationObject('verified');
    if (!loc) return;

    const coords: GeoPointInfo = {
      lat: loc.lat ?? 20.4463,
      lng: loc.lng ?? 106.3365,
      precision: loc.precision || 'ward_approx',
      provinceName: loc.provinceName,
      districtName: loc.districtName,
      wardName: loc.wardName,
      cemeteryName: loc.cemeteryName,
      plotCode: loc.localPlot?.plotCode,
      updatedAt: new Date().toISOString(),
    };

    onDirectVerifyLocation({
      locationItem: loc,
      updateUnitPatch:
        selectedUnit && (layer === 'thanh_vien' || layer === 'mo_phan')
          ? {
              unitUid: selectedUnit.uid,
              mode: layer === 'thanh_vien' ? 'residence' : 'gravesite',
              areaText: loc.areaLabel,
              coords,
              lastMileDirection: loc.lastMileDirection,
              privacy: loc.privacy,
            }
          : undefined,
    });

    if (draftId && onDeleteDraft) {
      onDeleteDraft(draftId);
      setDraftId('');
    }
    setFeedback(`Đã lưu và xác minh chính thức "${loc.title}" lên Bản đồ 5 lớp.`);
  };

  const touchBtnHeight = elderMode ? 'min-h-[44px] text-sm' : 'min-h-[38px] text-xs';

  return (
    <div
      data-testid="smart-location-wizard"
      className="border border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-[#1A1715] rounded-lg p-4 sm:p-5 space-y-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-3">
        <div>
          <div className="text-xs font-medium text-[#991B1B] dark:text-red-400">
            Quy trình đóng góp vị trí có kiểm duyệt · Hỗ trợ lưu nháp ngoại tuyến
          </div>
          <h3 className="font-serif-display text-lg sm:text-xl font-semibold text-stone-950 dark:text-stone-50 mt-0.5">
            Đóng Góp &amp; Cập Nhật Điểm Địa Lý Gia Phả (5 Lớp)
          </h3>
          <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
            {canDirectVerify
              ? 'Quản trị viên có thể lưu nháp, gửi duyệt hoặc xác minh chính thức ngay.'
              : 'Thành viên chỉ lưu nháp hoặc gửi đề xuất chờ duyệt — không tự ý ghi đè dữ liệu chính thức.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="wizard-pick-on-map-btn"
            onClick={onRequestPickOnMap}
            className={`px-3 py-2 rounded-md border font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${touchBtnHeight} ${
              pickOnMapMode
                ? 'bg-[#991B1B] text-white border-[#991B1B]'
                : 'border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{pickOnMapMode ? 'Đang chờ bấm lên bản đồ...' : 'Chấm trên Bản đồ'}</span>
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng khung đóng góp vị trí"
              className="p-2 rounded-md hover:bg-stone-200/70 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-400 min-h-[38px] min-w-[38px] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Saved Local Drafts Tray */}
      {drafts.length > 0 && (
        <div className="p-3.5 rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900/70 space-y-2">
          <div className="text-xs font-semibold text-stone-800 dark:text-stone-200 flex items-center justify-between gap-2">
            <span>Bản nháp đã lưu trên thiết bị ({drafts.length})</span>
            <span className="text-[11px] font-normal text-stone-500 dark:text-stone-400">
              {WORKFLOW_STATUS_LABELS.draft}
            </span>
          </div>
          <div className="divide-y divide-stone-200 dark:divide-stone-800">
            {drafts.map((d) => (
              <div key={d.id} className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-medium text-stone-950 dark:text-stone-50 truncate">
                    {d.title}
                  </div>
                  <div className="text-[11px] text-stone-500 dark:text-stone-400">
                    {GEO_LAYER_META[d.layer].labelVi} · {d.areaLabel} ·{' '}
                    {WORKFLOW_STATUS_LABELS[d.verificationStatus as LocationWorkflowStatus] ||
                      d.verificationStatus}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => loadDraftIntoForm(d)}
                    className="px-2.5 py-1.5 rounded border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 font-medium"
                  >
                    Tiếp tục sửa
                  </button>
                  {onDeleteDraft && (
                    <button
                      type="button"
                      onClick={() => onDeleteDraft(d.id)}
                      aria-label={`Xóa bản nháp ${d.title}`}
                      className="p-1.5 rounded border border-stone-200 dark:border-stone-700 text-stone-500 hover:text-red-700 dark:hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="p-3 rounded-md border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-xs font-medium text-red-800 dark:text-red-300 flex items-start gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="p-3 rounded-md border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs font-medium text-emerald-900 dark:text-emerald-200 flex items-start gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      <form onSubmit={handleSubmitProposalClick} className="space-y-4 text-xs">
        {/* Step 1 & 2: Layer + Member Link */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="block space-y-1">
            <span className="font-semibold text-stone-800 dark:text-stone-200">
              Bước 1 · Chọn Lớp Bản Đồ *
            </span>
            <select
              data-testid="wizard-layer-select"
              value={layer}
              onChange={(e) => handleLayerChange(e.target.value as GeoLayerKey)}
              className={`w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 ${touchBtnHeight}`}
            >
              {GEO_LAYER_ORDER.map((k) => (
                <option key={k} value={k}>
                  {GEO_LAYER_META[k].labelVi}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="font-semibold text-stone-800 dark:text-stone-200">
              Loại địa điểm chi tiết
            </span>
            <select
              data-testid="wizard-location-type-select"
              value={locationType}
              onChange={(e) => setLocationType(e.target.value as GeoLocationType)}
              className={`w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 ${touchBtnHeight}`}
            >
              {LAYER_TO_LOCATION_TYPES[layer].map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="font-semibold text-stone-800 dark:text-stone-200">
              Bước 2 · Liên kết Thành viên / Cụ tổ
            </span>
            <select
              data-testid="wizard-unit-select"
              value={linkedUnitUid}
              onChange={(e) => {
                const uid = e.target.value;
                setLinkedUnitUid(uid);
                const u = units.find((x) => x.uid === uid);
                if (u) {
                  const nm = formatPersonDisplayName(u.husband.title, u.husband.name);
                  setTitle(`${GEO_LAYER_META[layer].shortLabelVi}: ${nm}`);
                }
              }}
              className={`w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 ${touchBtnHeight}`}
            >
              <option value="">-- Địa điểm chung toàn họ / chi --</option>
              {units
                .filter((u) => !u.isDaughterGroup && !u.husband.isUnknown)
                .slice(0, 160)
                .map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {u.paperId ? `[${u.paperId}] ` : ''}
                    {formatPersonDisplayName(u.husband.title, u.husband.name)} · {u.generationLabel} ({u.branchName})
                  </option>
                ))}
            </select>
          </label>
        </div>

        {/* Step 3: Place names & timeline */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="block space-y-1 lg:col-span-2">
            <span className="font-semibold text-stone-800 dark:text-stone-200">
              Bước 3 · Tên địa điểm hiển thị *
            </span>
            <input
              data-testid="wizard-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Mộ phần Cụ Đỗ Văn ... / Nơi sinh Ông ..."
              className={`w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 ${touchBtnHeight}`}
            />
          </label>

          <label className="block space-y-1">
            <span className="font-medium text-stone-700 dark:text-stone-300">
              Tên địa danh cổ / lịch sử (nếu có)
            </span>
            <input
              type="text"
              value={historicalPlaceName}
              onChange={(e) => setHistoricalPlaceName(e.target.value)}
              placeholder="VD: Tổng ... Phủ Kiến Xương"
              className={`w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 ${touchBtnHeight}`}
            />
          </label>

          <label className="block space-y-1">
            <span className="font-medium text-stone-700 dark:text-stone-300">
              Tên hành chính hiện nay
            </span>
            <input
              type="text"
              value={currentPlaceName}
              onChange={(e) => setCurrentPlaceName(e.target.value)}
              placeholder="VD: Xã ..., Huyện ..., Thái Bình"
              className={`w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 ${touchBtnHeight}`}
            />
          </label>
        </div>

        {/* Area, Province, District, Ward, Period */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-5 space-y-1">
            <label htmlFor="wizard-area-input" className="block font-semibold text-stone-800 dark:text-stone-200">
              Khu vực / Địa chỉ mô tả *
            </label>
            <div className="flex items-center gap-2">
              <input
                id="wizard-area-input"
                data-testid="wizard-area-input"
                type="text"
                value={areaLabel}
                onChange={(e) => {
                  const val = e.target.value;
                  setAreaLabel(val);
                  const matched = inferProvinceFromText(val);
                  if (matched) {
                    setProvinceName(matched.name);
                    setLatStr(String(matched.lat));
                    setLngStr(String(matched.lng));
                  }
                }}
                placeholder="VD: Huyện Kiến Xương, Thái Bình"
                className={`flex-1 min-w-0 px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 ${touchBtnHeight}`}
              />
              <LocationQuickPicker
                testId="wizard-quick-pick-btn"
                fieldKind={layer === 'mo_phan' ? 'gravesite' : layer === 'noi_sinh' ? 'birthPlace' : 'map_area'}
                unit={selectedUnit}
                allUnits={units}
                mapLocations={mapLocations}
                onApply={(valText, coords) => {
                  setAreaLabel(valText);
                  if (coords) {
                    setLatStr(String(coords.lat));
                    setLngStr(String(coords.lng));
                    setPrecision(coords.precision);
                    if (coords.provinceName) setProvinceName(coords.provinceName);
                  }
                }}
              />
            </div>
          </div>

          <label className="lg:col-span-3 space-y-1 block">
            <span className="font-medium text-stone-700 dark:text-stone-300">Tỉnh / Thành / Hải ngoại</span>
            <select
              value={provinceName}
              onChange={(e) => {
                const prov = VIETNAM_PROVINCE_COORDS.find((p) => p.name === e.target.value);
                setProvinceName(e.target.value);
                if (prov) {
                  setLatStr(String(prov.lat));
                  setLngStr(String(prov.lng));
                }
              }}
              className={`w-full px-2.5 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 ${touchBtnHeight}`}
            >
              {VIETNAM_PROVINCE_COORDS.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>

          <label className="lg:col-span-2 space-y-1 block">
            <span className="font-medium text-stone-700 dark:text-stone-300">Quận / Huyện</span>
            <input
              type="text"
              value={districtName}
              onChange={(e) => setDistrictName(e.target.value)}
              placeholder="VD: Kiến Xương"
              className={`w-full px-2.5 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 ${touchBtnHeight}`}
            />
          </label>

          <label className="lg:col-span-2 space-y-1 block">
            <span className="font-medium text-stone-700 dark:text-stone-300">Xã / Phường</span>
            <input
              type="text"
              value={wardName}
              onChange={(e) => setWardName(e.target.value)}
              placeholder="VD: Vũ Quý"
              className={`w-full px-2.5 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 ${touchBtnHeight}`}
            />
          </label>
        </div>

        {/* Step 4: Coordinates + Browser GPS + Time range */}
        <div className="p-3.5 rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900/60 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-semibold text-stone-800 dark:text-stone-200 flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-[#991B1B] dark:text-red-400" aria-hidden="true" />
              <span>Bước 4 · Tọa độ &amp; Giai đoạn lịch sử</span>
            </div>
            <button
              type="button"
              data-testid="wizard-gps-btn"
              disabled={geoLoading}
              onClick={handleBrowserGps}
              className={`px-3 py-1.5 rounded-md bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50 ${touchBtnHeight}`}
            >
              <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{geoLoading ? 'Đang định vị...' : 'Lấy GPS thiết bị hiện tại'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label className="block space-y-1">
              <span className="text-stone-600 dark:text-stone-400">Vĩ độ (Lat)</span>
              <input
                data-testid="wizard-lat-input"
                type="text"
                value={latStr}
                onChange={(e) => setLatStr(e.target.value)}
                className={`w-full px-2.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent font-mono-tabular ${touchBtnHeight}`}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-stone-600 dark:text-stone-400">Kinh độ (Lng)</span>
              <input
                data-testid="wizard-lng-input"
                type="text"
                value={lngStr}
                onChange={(e) => setLngStr(e.target.value)}
                className={`w-full px-2.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent font-mono-tabular ${touchBtnHeight}`}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-stone-600 dark:text-stone-400">Từ năm / Giai đoạn</span>
              <input
                type="text"
                value={validFrom}
                onChange={(e) => setValidFrom(e.target.value)}
                placeholder="VD: 1954"
                className={`w-full px-2.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent font-mono-tabular ${touchBtnHeight}`}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-stone-600 dark:text-stone-400">Đến năm (nếu có)</span>
              <input
                type="text"
                value={validTo}
                onChange={(e) => setValidTo(e.target.value)}
                placeholder="VD: nay"
                className={`w-full px-2.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent font-mono-tabular ${touchBtnHeight}`}
              />
            </label>
          </div>
        </div>

        {/* Conditional Layer 4: Migration */}
        {layer === 'di_cu' && (
          <div className="p-3.5 rounded-md border border-violet-300/80 dark:border-violet-800/70 bg-violet-50/40 dark:bg-violet-950/20 space-y-3">
            <div className="font-semibold text-violet-900 dark:text-violet-200 flex flex-wrap items-center justify-between gap-2">
              <span>Chi tiết Chặng Di Cư Lịch Sử (Lớp 4)</span>
              <span className="text-[11px] font-normal">
                Chỉ ghi nhận chặng di cư có tư liệu/lời kể xác thực — không tự suy đoán
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="block space-y-1">
                <span className="text-stone-700 dark:text-stone-300">Nơi xuất phát (Điểm đi) *</span>
                <input
                  type="text"
                  value={fromArea}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFromArea(val);
                    const p = inferProvinceFromText(val);
                    if (p) {
                      setFromLatStr(String(p.lat));
                      setFromLngStr(String(p.lng));
                    }
                  }}
                  placeholder="VD: Thái Bình"
                  className={`w-full px-2.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 ${touchBtnHeight}`}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-stone-700 dark:text-stone-300">Vĩ độ đi (Lat)</span>
                <input
                  type="text"
                  value={fromLatStr}
                  onChange={(e) => setFromLatStr(e.target.value)}
                  className={`w-full px-2.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono-tabular ${touchBtnHeight}`}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-stone-700 dark:text-stone-300">Kinh độ đi (Lng)</span>
                <input
                  type="text"
                  value={fromLngStr}
                  onChange={(e) => setFromLngStr(e.target.value)}
                  className={`w-full px-2.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono-tabular ${touchBtnHeight}`}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-stone-700 dark:text-stone-300">Giai đoạn di cư</span>
                <input
                  type="text"
                  value={migrationPeriod}
                  onChange={(e) => setMigrationPeriod(e.target.value)}
                  placeholder="VD: 1975–1990"
                  className={`w-full px-2.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 ${touchBtnHeight}`}
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-stone-700 dark:text-stone-300">Bối cảnh / Lý do di cư</span>
              <input
                type="text"
                value={migrationReason}
                onChange={(e) => setMigrationReason(e.target.value)}
                placeholder="VD: Chuyển công tác, lập nghiệp tại miền Nam..."
                className={`w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 ${touchBtnHeight}`}
              />
            </label>
          </div>
        )}

        {/* Conditional Layer 5: Gravesite */}
        {layer === 'mo_phan' && (
          <div className="p-3.5 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900/70 space-y-3">
            <div className="font-semibold text-stone-900 dark:text-stone-100">
              Thông tin Nghĩa Trang &amp; Mộ Phần (Lớp 5)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <label className="block space-y-1">
                <span className="text-stone-600 dark:text-stone-400">Tên nghĩa trang</span>
                <input
                  data-testid="wizard-cemetery-input"
                  type="text"
                  value={cemeteryName}
                  onChange={(e) => setCemeteryName(e.target.value)}
                  placeholder="VD: Nghĩa trang Quê nhà"
                  className={`w-full px-2.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent ${touchBtnHeight}`}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-stone-600 dark:text-stone-400">Khu nghĩa trang</span>
                <select
                  value={localZone}
                  onChange={(e) =>
                    setLocalZone(e.target.value as NonNullable<MapLocationItem['localPlot']>['zone'])
                  }
                  className={`w-full px-2.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 ${touchBtnHeight}`}
                >
                  <option value="nghia_trang_mo_to">Khu Mộ Tổ</option>
                  <option value="nghia_trang_khu_a">Nghĩa trang Khu A</option>
                  <option value="nghia_trang_khu_b">Nghĩa trang Khu B</option>
                  <option value="ngo_xom">Ngõ xóm / Đất gia đình</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-stone-600 dark:text-stone-400">Mã lô / Số mộ</span>
                <input
                  type="text"
                  value={plotCode}
                  onChange={(e) => setPlotCode(e.target.value)}
                  placeholder="VD: B-12"
                  className={`w-full px-2.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent font-mono-tabular ${touchBtnHeight}`}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-stone-600 dark:text-stone-400">Hàng / Hướng mộ</span>
                <input
                  type="text"
                  value={plotRow}
                  onChange={(e) => setPlotRow(e.target.value)}
                  placeholder="VD: Hàng 3 · Hướng Đông Nam"
                  className={`w-full px-2.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent ${touchBtnHeight}`}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-stone-600 dark:text-stone-400">Ngày an táng / Người trông coi</span>
                <input
                  type="text"
                  value={caretakerName || burialDate}
                  onChange={(e) => setCaretakerName(e.target.value)}
                  placeholder="VD: Ông Đỗ Văn ... trông coi"
                  className={`w-full px-2.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent ${touchBtnHeight}`}
                />
              </label>
            </div>
          </div>
        )}

        {/* Step 5 & 6: Last-mile direction + Evidence + Photo */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="font-semibold text-stone-800 dark:text-stone-200">
              Bước 5 · Mô tả đường vào đoạn cuối / Lưu ý thực địa
            </span>
            <input
              data-testid="wizard-direction-input"
              type="text"
              value={lastMileDirection}
              onChange={(e) => setLastMileDirection(e.target.value)}
              placeholder="VD: Từ cổng nghĩa trang đi thẳng 40m, rẽ trái qua cây đa..."
              className={`w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 ${touchBtnHeight}`}
            />
          </label>

          <label className="block space-y-1">
            <span className="font-semibold text-stone-800 dark:text-stone-200">
              Nguồn chứng cứ / Lý do cập nhật *
            </span>
            <input
              data-testid="wizard-evidence-input"
              type="text"
              value={sourceEvidence}
              onChange={(e) => setSourceEvidence(e.target.value)}
              placeholder="VD: Ảnh bia mộ chụp ngày tảo mộ, lời kể trưởng chi..."
              className={`w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 ${touchBtnHeight}`}
            />
          </label>
        </div>

        {/* Photo attachment */}
        <div className="p-3 rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900/50 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-stone-800 dark:text-stone-200 flex items-center gap-1.5">
              <ImagePlus className="w-4 h-4 text-stone-600 dark:text-stone-400" aria-hidden="true" />
              <span>Ảnh hiện trạng / Bia mộ / Nhà thờ họ (tùy chọn, tối đa 400KB/ảnh)</span>
            </span>
            <label className="px-3 py-1.5 rounded border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 cursor-pointer font-medium">
              <span>Chọn ảnh từ máy</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleUploadPhoto}
                className="sr-only"
              />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={imageUrlInput}
              onChange={(e) => setImageUrlInput(e.target.value)}
              placeholder="Hoặc dán URL ảnh (https://...) rồi bấm Thêm ảnh"
              className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
            <button
              type="button"
              onClick={handleAddImageUrl}
              className="px-3 py-1.5 rounded border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 font-medium"
            >
              Thêm URL ảnh
            </button>
          </div>
          {imageUrls.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {imageUrls.map((url, idx) => (
                <div
                  key={`${url.slice(0, 24)}_${idx}`}
                  className="relative w-16 h-16 rounded border border-stone-300 dark:border-stone-700 overflow-hidden bg-stone-100 dark:bg-stone-800"
                >
                  <img
                    src={url}
                    alt={`Ảnh chứng cứ ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setImageUrls((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Gỡ ảnh"
                    className="absolute top-0.5 right-0.5 bg-black/70 text-white rounded p-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Duplicate Guard Banner */}
        {duplicateCheck.isDuplicate && (
          <div
            data-testid="wizard-duplicate-warning"
            className="p-3 rounded-md border border-amber-300 dark:border-amber-800 bg-amber-50/75 dark:bg-amber-950/30 text-amber-950 dark:text-amber-200 space-y-1.5"
          >
            <div className="font-semibold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Cảnh báo trùng lặp vị trí gần kề (&lt; 2 km hoặc cùng thành viên)</span>
            </div>
            <ul className="space-y-1 text-[11px] pl-5 list-disc">
              {duplicateCheck.matches.map((m) => (
                <li key={m.pinId}>
                  <strong>{m.title}</strong> · {m.matchReason}
                </li>
              ))}
            </ul>
            <div className="text-[11px]">
              Nếu đây là một địa điểm mới hoặc cần chỉnh tọa độ cũ, hãy ghi rõ trong phần Lý do bên dưới.
            </div>
          </div>
        )}

        {/* Privacy & Precision + Living Safety Warning */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="font-semibold text-stone-800 dark:text-stone-200">
              Bước 6 · Quyền riêng tư hiển thị (5 mức)
            </span>
            <select
              data-testid="wizard-privacy-select"
              value={privacy}
              onChange={(e) => {
                setPrivacy(e.target.value as PrivacyLevel);
                setPublicPrivacyWarnAccepted(false);
              }}
              className={`w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 ${touchBtnHeight}`}
            >
              <option value="private">{getPrivacyLabelVi('private')}</option>
              <option value="family">{getPrivacyLabelVi('family')}</option>
              <option value="branch_only">{getPrivacyLabelVi('branch_only')}</option>
              <option value="clan_members">{getPrivacyLabelVi('clan_members')}</option>
              <option value="public">{getPrivacyLabelVi('public')}</option>
            </select>
          </label>

          <label className="block space-y-1">
            <span className="font-semibold text-stone-800 dark:text-stone-200">
              Mức độ chính xác tọa độ
            </span>
            <select
              data-testid="wizard-precision-select"
              value={precision}
              onChange={(e) => setPrecision(e.target.value as LocationPrecision)}
              className={`w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 ${touchBtnHeight}`}
            >
              <option value="province_approx">{PRECISION_LABELS.province_approx}</option>
              <option value="ward_approx">{PRECISION_LABELS.ward_approx}</option>
              <option value="exact">{PRECISION_LABELS.exact}</option>
              <option value="name_only">{PRECISION_LABELS.name_only}</option>
            </select>
          </label>
        </div>

        {layer === 'thanh_vien' && privacy === 'public' && (
          <div className="p-3 rounded-md border border-red-300 dark:border-red-800 bg-red-50/70 dark:bg-red-950/30 text-red-900 dark:text-red-200 space-y-2">
            <div className="font-semibold flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Cảnh báo bảo vệ riêng tư thành viên đang sống</span>
            </div>
            <p className="text-[11px] leading-relaxed">
              Vị trí nơi ở của thành viên còn sống mặc định luôn là Riêng tư. Ngay cả khi bạn chọn Công khai, hệ thống công khai vẫn tự động làm mờ tọa độ về cấp Tỉnh/Thành và ẩn địa chỉ cụ thể.
            </p>
            <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
              <input
                type="checkbox"
                checked={publicPrivacyWarnAccepted}
                onChange={(e) => setPublicPrivacyWarnAccepted(e.target.checked)}
                className="w-4 h-4 accent-[#991B1B]"
              />
              <span>Tôi hiểu và tự nguyện đồng ý chia sẻ ở mức Tỉnh/Thành</span>
            </label>
          </div>
        )}

        <label className="block space-y-1">
          <span className="font-medium text-stone-700 dark:text-stone-300">
            Ghi chú gửi người kiểm duyệt (tùy chọn)
          </span>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="VD: Bổ sung theo thông tin họp chi đầu năm..."
            className={`w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 ${touchBtnHeight}`}
          />
        </label>

        {/* Actions */}
        <div className="pt-3 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            data-testid="wizard-save-draft-btn"
            onClick={handleSaveDraftClick}
            className={`px-4 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${touchBtnHeight}`}
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Lưu nháp trên máy</span>
          </button>

          <button
            type="submit"
            data-testid="wizard-submit-proposal-btn"
            className={`px-4 py-2 rounded-md bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 font-medium hover:opacity-90 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${touchBtnHeight}`}
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {isOffline ? 'Lưu đề xuất chờ đồng bộ' : 'Gửi đề xuất chờ duyệt'}
            </span>
          </button>

          {canDirectVerify && (
            <button
              type="button"
              data-testid="wizard-direct-verify-btn"
              onClick={handleDirectVerifyClick}
              className={`px-4 py-2 rounded-md bg-[#991B1B] hover:bg-[#7F1D1D] text-white font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${touchBtnHeight}`}
            >
              <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Lưu &amp; Xác minh chính thức</span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
