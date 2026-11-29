import type {
  GeoLayerKey,
  LocationPrecision,
  MapLocationItem,
  PrivacyLevel,
} from '../types/genealogy';
import {
  ClanMapPin,
  filterDatasetForScope,
  GEO_LAYER_META,
  GEO_LAYER_ORDER,
  haversineDistanceKm,
  MigrationRouteSegment,
} from './clanMapUtils';
import { removeVietnameseTones } from './genealogyParser';

export interface KmlStagingCandidate {
  tempId: string;
  folderHint: string;
  layer: GeoLayerKey;
  geometryType: 'Point' | 'LineString';
  title: string;
  description: string;
  areaLabel: string;
  branchScope: string;
  generation?: number;
  lat: number;
  lng: number;
  fromLat?: number;
  fromLng?: number;
  historicalPlaceName?: string;
  currentPlaceName?: string;
  validFrom?: string;
  validTo?: string;
  sourceEvidence?: string;
  cemeteryName?: string;
  plotCode?: string;
  burialDate?: string;
  caretakerName?: string;
  lastMileDirection: string;
  privacy: PrivacyLevel;
  precision: LocationPrecision;
  diffStatus: 'new' | 'coord_changed' | 'duplicate';
  matchedPinId?: string;
  matchedPinTitle?: string;
  beforeCoords?: { lat: number; lng: number };
  afterCoords: { lat: number; lng: number };
  distanceDeltaKm?: number;
  selectedAction: 'create_proposal' | 'skip';
}

const MY_MAPS_ID_REGEX = /^[a-zA-Z0-9_-]{8,80}$/;

/**
 * Extracts and validates Google My Maps `mid` from embed/viewer/edit URLs or a clean map ID.
 */
export function parseGoogleMyMapsId(rawInput: string): string | null {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) return null;

  if (MY_MAPS_ID_REGEX.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (
      host !== 'www.google.com' &&
      host !== 'google.com' &&
      host !== 'maps.google.com'
    ) {
      return null;
    }
    if (!parsed.pathname.startsWith('/maps/d/')) {
      return null;
    }
    const mid = parsed.searchParams.get('mid');
    if (mid && MY_MAPS_ID_REGEX.test(mid)) {
      return mid;
    }
  } catch {
    return null;
  }

  return null;
}

export function buildGoogleMyMapsEmbedUrl(mapId: string): string | null {
  if (!MY_MAPS_ID_REGEX.test(mapId)) return null;
  return `https://www.google.com/maps/d/u/0/embed?mid=${encodeURIComponent(mapId)}`;
}

export function buildGoogleMyMapsEditUrl(mapId: string): string | null {
  if (!MY_MAPS_ID_REGEX.test(mapId)) return null;
  return `https://www.google.com/maps/d/u/0/edit?mid=${encodeURIComponent(mapId)}`;
}

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function unescapeXml(str: string): string {
  return String(str || '')
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&');
}

function toKmlColorAbgr(hexRgb: string, alphaHex = 'ff'): string {
  const clean = hexRgb.replace('#', '').padStart(6, '0');
  const r = clean.slice(0, 2);
  const g = clean.slice(2, 4);
  const b = clean.slice(4, 6);
  return `${alphaHex}${b}${g}${r}`.toLowerCase();
}

export function generateClanKml(params: {
  familyName: string;
  pins: ClanMapPin[];
  routes: MigrationRouteSegment[];
  scope: 'public' | 'member' | 'admin';
  exportedBy: string;
  includePrivateResidences?: boolean;
  includeUnverified?: boolean;
}): {
  kmlContent: string;
  exportedPinCount: number;
  exportedRouteCount: number;
  redactedCount: number;
} {
  const {
    familyName,
    pins,
    routes,
    scope,
    exportedBy,
    includePrivateResidences = false,
    includeUnverified = false,
  } = params;

  const filtered = filterDatasetForScope({
    pins,
    routes,
    scope,
    includePrivateResidences,
    includeUnverified,
  });

  const stylesXml = GEO_LAYER_ORDER.map((layerKey) => {
    const meta = GEO_LAYER_META[layerKey];
    const kmlColor = toKmlColorAbgr(meta.colorHex, 'ff');
    return `  <Style id="style_${layerKey}">
    <IconStyle>
      <color>${kmlColor}</color>
      <scale>1.1</scale>
    </IconStyle>
    <LineStyle>
      <color>${kmlColor}</color>
      <width>3</width>
    </LineStyle>
  </Style>`;
  }).join('\n');

  const renderExtendedData = (pairs: Array<[string, string | number | undefined]>) => {
    const valid = pairs.filter(([, val]) => val !== undefined && String(val).trim() !== '');
    if (valid.length === 0) return '';
    return `      <ExtendedData>\n${valid
      .map(
        ([name, val]) =>
          `        <Data name="${escapeXml(name)}"><value>${escapeXml(String(val))}</value></Data>`
      )
      .join('\n')}\n      </ExtendedData>`;
  };

  const foldersXml = GEO_LAYER_ORDER.map((layerKey) => {
    const meta = GEO_LAYER_META[layerKey];
    const layerPins = filtered.pins.filter((p) => p.layer === layerKey);
    const layerRoutes = layerKey === 'di_cu' ? filtered.routes : [];

    const pinPlacemarks = layerPins
      .map((pin) => {
        const descParts = [
          `Lớp: ${meta.labelVi}`,
          `Chi / Phạm vi: ${pin.branchScope}`,
          pin.generation ? `Đời thứ: ${pin.generation}` : '',
          `Khu vực: ${pin.areaLabel}`,
          pin.historicalPlaceName ? `Địa danh lịch sử: ${pin.historicalPlaceName}` : '',
          pin.currentPlaceName ? `Địa danh hiện nay: ${pin.currentPlaceName}` : '',
          pin.cemeteryName ? `Nghĩa trang: ${pin.cemeteryName}` : '',
          pin.localPlot?.plotCode ? `Mã lô mộ: ${pin.localPlot.plotCode}` : '',
          pin.burialDate ? `Ngày an táng / giỗ: ${pin.burialDate}` : '',
          pin.caretakerName ? `Người trông coi: ${pin.caretakerName}` : '',
          `Hướng dẫn: ${pin.lastMileDirection}`,
          `Mức chia sẻ: ${pin.privacy} (${pin.precision}) · Trạng thái: ${pin.verificationStatus}`,
        ].filter(Boolean);

        return `    <Placemark>
      <name>${escapeXml(pin.title)}</name>
      <description>${escapeXml(descParts.join('\n'))}</description>
      <styleUrl>#style_${layerKey}</styleUrl>
${renderExtendedData([
  ['layer', layerKey],
  ['locationType', pin.locationType],
  ['branchScope', pin.branchScope],
  ['generation', pin.generation],
  ['areaLabel', pin.areaLabel],
  ['provinceName', pin.provinceName],
  ['historicalPlaceName', pin.historicalPlaceName],
  ['currentPlaceName', pin.currentPlaceName],
  ['validFrom', pin.validFrom],
  ['validTo', pin.validTo],
  ['cemeteryName', pin.cemeteryName],
  ['plotCode', pin.localPlot?.plotCode],
  ['burialDate', pin.burialDate],
  ['caretakerName', pin.caretakerName],
  ['lastMileDirection', pin.lastMileDirection],
  ['sourceEvidence', pin.sourceEvidence],
  ['privacy', pin.privacy],
  ['precision', pin.precision],
  ['verificationStatus', pin.verificationStatus],
  ['linkedUnitUid', pin.linkedUnitUid],
])}
      <Point>
        <coordinates>${pin.lng},${pin.lat},0</coordinates>
      </Point>
    </Placemark>`;
      })
      .join('\n');

    const routePlacemarks = layerRoutes
      .map((route) => {
        const desc = [
          'Tuyến di cư lịch sử giữa các địa danh — KHÔNG phải tuyến chỉ đường giao thông.',
          `Chặng: ${route.fromArea} → ${route.toArea}`,
          `Giai đoạn: ${route.periodLabel}`,
          route.reason ? `Lý do: ${route.reason}` : '',
          route.sourceEvidence ? `Nguồn chứng cứ: ${route.sourceEvidence}` : '',
        ]
          .filter(Boolean)
          .join('\n');

        return `    <Placemark>
      <name>${escapeXml(route.title)}</name>
      <description>${escapeXml(desc)}</description>
      <styleUrl>#style_di_cu</styleUrl>
${renderExtendedData([
  ['layer', 'di_cu'],
  ['geometryType', 'LineString'],
  ['fromArea', route.fromArea],
  ['toArea', route.toArea],
  ['periodLabel', route.periodLabel],
  ['branchScope', route.branchScope],
  ['generation', route.generation],
  ['reason', route.reason],
  ['sourceEvidence', route.sourceEvidence],
  ['privacy', route.privacy],
  ['verificationStatus', route.verificationStatus],
  ['linkedUnitUid', route.linkedUnitUid],
])}
      <LineString>
        <tessellate>1</tessellate>
        <coordinates>${route.fromLng},${route.fromLat},0 ${route.toLng},${route.toLat},0</coordinates>
      </LineString>
    </Placemark>`;
      })
      .join('\n');

    return `  <Folder>
    <name>${escapeXml(meta.labelVi)}</name>
    <description>${escapeXml(meta.descriptionVi)}</description>
${[pinPlacemarks, routePlacemarks].filter(Boolean).join('\n')}
  </Folder>`;
  }).join('\n');

  const kmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
<Document>
  <name>${escapeXml(`Bản đồ Gia phả Địa lý 5 lớp - ${familyName} (${scope})`)}</name>
  <description>${escapeXml(
    `Xuất bản từ Nền tảng Gia phả trực tuyến lúc ${new Date().toISOString()} bởi ${exportedBy}. Chế độ lọc quyền: ${scope.toUpperCase()} (Đã ẩn/lược bỏ ${filtered.redactedCount} điểm riêng tư hoặc chưa duyệt). Tệp KML là bản sao xuất tĩnh để mở bằng Google My Maps, không phải đồng bộ trực tiếp.`
  )}</description>
${stylesXml}
${foldersXml}
</Document>
</kml>`;

  return {
    kmlContent,
    exportedPinCount: filtered.pins.length,
    exportedRouteCount: filtered.routes.length,
    redactedCount: filtered.redactedCount,
  };
}

export function generateClanCsvBackup(
  pins: ClanMapPin[],
  routes: MigrationRouteSegment[]
): string {
  const escapeCsv = (v: unknown) => {
    const s = String(v ?? '').replace(/"/g, '""');
    return `"${s}"`;
  };

  const headers = [
    'id',
    'geometryType',
    'layer',
    'title',
    'branchScope',
    'generation',
    'areaLabel',
    'provinceName',
    'lat',
    'lng',
    'fromArea',
    'migrationPeriod',
    'cemeteryName',
    'plotCode',
    'burialDate',
    'caretakerName',
    'privacy',
    'precision',
    'verificationStatus',
    'lastMileDirection',
    'sourceEvidence',
  ];

  const pinRows = pins.map((p) =>
    [
      p.id,
      'Point',
      p.layer,
      p.title,
      p.branchScope,
      p.generation ?? '',
      p.areaLabel,
      p.provinceName,
      p.lat,
      p.lng,
      p.fromArea ?? '',
      p.migrationPeriod ?? '',
      p.cemeteryName ?? '',
      p.localPlot?.plotCode ?? '',
      p.burialDate ?? '',
      p.caretakerName ?? '',
      p.privacy,
      p.precision,
      p.verificationStatus,
      p.lastMileDirection,
      p.sourceEvidence ?? '',
    ]
      .map(escapeCsv)
      .join(',')
  );

  const routeRows = routes.map((r) =>
    [
      r.id,
      'LineString',
      'di_cu',
      r.title,
      r.branchScope,
      r.generation ?? '',
      r.toArea,
      '',
      r.toLat,
      r.toLng,
      r.fromArea,
      r.periodLabel,
      '',
      '',
      '',
      '',
      r.privacy,
      'province_approx',
      r.verificationStatus,
      r.reason ?? '',
      r.sourceEvidence ?? '',
    ]
      .map(escapeCsv)
      .join(',')
  );

  return `\uFEFF${headers.join(',')}\n${[...pinRows, ...routeRows].join('\n')}`;
}

function extractTagContent(block: string, tagName: string): string {
  const re = new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = block.match(re);
  if (!match) return '';
  return unescapeXml(match[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim());
}

function extractExtendedDataMap(block: string): Record<string, string> {
  const out: Record<string, string> = {};
  const dataRe = /<Data\s+name=["']([^"']+)["'][^>]*>[\s\S]*?<value>([\s\S]*?)<\/value>[\s\S]*?<\/Data>/gi;
  let m: RegExpExecArray | null;
  while ((m = dataRe.exec(block)) !== null) {
    out[m[1]] = unescapeXml(m[2].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim());
  }
  return out;
}

function inferLayerFromFolderOrName(folderName: string, title: string, extLayer?: string): GeoLayerKey {
  if (
    extLayer === 'que_quan' ||
    extLayer === 'noi_sinh' ||
    extLayer === 'thanh_vien' ||
    extLayer === 'di_cu' ||
    extLayer === 'mo_phan' ||
    extLayer === 'tu_duong'
  ) {
    return extLayer;
  }
  const combined = removeVietnameseTones(`${folderName} ${title}`);
  if (combined.includes('mo phan') || combined.includes('nghia trang') || combined.includes('an tang')) {
    return 'mo_phan';
  }
  if (combined.includes('tu duong') || combined.includes('nha tho')) {
    return 'tu_duong';
  }
  if (combined.includes('di cu') || combined.includes('chuyen cu')) {
    return 'di_cu';
  }
  if (combined.includes('noi sinh') || combined.includes('sinh ha')) {
    return 'noi_sinh';
  }
  if (combined.includes('que quan') || combined.includes('phat tich') || combined.includes('dat goc')) {
    return 'que_quan';
  }
  return 'thanh_vien';
}

function parseCoordinatesPair(rawCoords: string): Array<{ lat: number; lng: number }> {
  return rawCoords
    .trim()
    .split(/\s+/)
    .map((tuple) => {
      const parts = tuple.split(',').map(Number);
      if (parts.length >= 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
        return { lng: parts[0], lat: parts[1] };
      }
      return null;
    })
    .filter((v): v is { lat: number; lng: number } => v !== null);
}

/**
 * Pure-TS KML Staging Parser (works identically in Browser & Node test runner).
 * Never mutates official data directly; produces diff staging candidates for user confirmation & proposal creation.
 */
export function parseKmlToStagingCandidates(
  kmlText: string,
  existingPins: ClanMapPin[]
): {
  candidates: KmlStagingCandidate[];
  warnings: string[];
} {
  const warnings: string[] = [];
  const candidates: KmlStagingCandidate[] = [];

  if (!kmlText || !kmlText.includes('<Placemark')) {
    warnings.push('Không tìm thấy thẻ <Placemark> hợp lệ trong tệp KML.');
    return { candidates, warnings };
  }

  // Extract folders if present, otherwise treat whole document as single anonymous folder
  const folderBlocks: Array<{ folderName: string; body: string }> = [];
  const folderRe = /<Folder[^>]*>([\s\S]*?)<\/Folder>/gi;
  let fm: RegExpExecArray | null;
  while ((fm = folderRe.exec(kmlText)) !== null) {
    const body = fm[1];
    const folderName = extractTagContent(body, 'name') || 'Thư mục KML';
    folderBlocks.push({ folderName, body });
  }
  if (folderBlocks.length === 0) {
    folderBlocks.push({ folderName: 'Bản đồ nhập từ KML', body: kmlText });
  }

  let seq = 0;
  for (const { folderName, body } of folderBlocks) {
    const placemarkRe = /<Placemark[^>]*>([\s\S]*?)<\/Placemark>/gi;
    let pm: RegExpExecArray | null;
    while ((pm = placemarkRe.exec(body)) !== null) {
      const pBlock = pm[1];
      const title = extractTagContent(pBlock, 'name') || `Địa điểm KML #${seq + 1}`;
      const description = extractTagContent(pBlock, 'description');
      const ext = extractExtendedDataMap(pBlock);

      const lineBlock = extractTagContent(pBlock, 'LineString');
      const pointBlock = extractTagContent(pBlock, 'Point');
      const isLine = Boolean(lineBlock);
      const rawCoordText = isLine
        ? extractTagContent(lineBlock, 'coordinates')
        : extractTagContent(pointBlock || pBlock, 'coordinates');

      const coordPairs = parseCoordinatesPair(rawCoordText);
      if (coordPairs.length === 0) {
        warnings.push(`Bỏ qua "${title}" vì thiếu tọa độ hợp lệ.`);
        continue;
      }

      const endCoord = coordPairs[coordPairs.length - 1];
      const startCoord = isLine && coordPairs.length >= 2 ? coordPairs[0] : undefined;
      const layer = inferLayerFromFolderOrName(folderName, title, ext.layer);

      const normTitle = removeVietnameseTones(title);
      const existingMatch =
        existingPins.find((p) => {
          if (ext.linkedUnitUid && p.linkedUnitUid === ext.linkedUnitUid && p.layer === layer) {
            return true;
          }
          return removeVietnameseTones(p.title) === normTitle && p.layer === layer;
        }) ||
        existingPins.find(
          (p) =>
            p.layer === layer &&
            haversineDistanceKm(endCoord.lat, endCoord.lng, p.lat, p.lng) < 0.15
        );

      let diffStatus: KmlStagingCandidate['diffStatus'] = 'new';
      let distanceDeltaKm: number | undefined;

      if (existingMatch) {
        distanceDeltaKm = haversineDistanceKm(
          existingMatch.lat,
          existingMatch.lng,
          endCoord.lat,
          endCoord.lng
        );
        diffStatus = distanceDeltaKm > 0.05 ? 'coord_changed' : 'duplicate';
      }

      const rawPrivacy = ext.privacy as PrivacyLevel | undefined;
      const safePrivacy: PrivacyLevel =
        rawPrivacy === 'private' ||
        rawPrivacy === 'family' ||
        rawPrivacy === 'branch_only' ||
        rawPrivacy === 'clan_members' ||
        rawPrivacy === 'public'
          ? rawPrivacy
          : layer === 'thanh_vien'
          ? 'private'
          : 'clan_members';

      const rawPrecision = ext.precision as LocationPrecision | undefined;
      const safePrecision: LocationPrecision =
        rawPrecision === 'exact' ||
        rawPrecision === 'ward_approx' ||
        rawPrecision === 'province_approx' ||
        rawPrecision === 'name_only'
          ? rawPrecision
          : 'ward_approx';

      seq += 1;
      candidates.push({
        tempId: `kml_stg_${seq}`,
        folderHint: folderName,
        layer: isLine ? 'di_cu' : layer,
        geometryType: isLine ? 'LineString' : 'Point',
        title,
        description,
        areaLabel: ext.areaLabel || ext.toArea || folderName,
        branchScope: ext.branchScope || 'Toàn dòng họ',
        generation: ext.generation ? Number(ext.generation) : undefined,
        lat: Number(endCoord.lat.toFixed(5)),
        lng: Number(endCoord.lng.toFixed(5)),
        fromLat: startCoord ? Number(startCoord.lat.toFixed(5)) : undefined,
        fromLng: startCoord ? Number(startCoord.lng.toFixed(5)) : undefined,
        historicalPlaceName: ext.historicalPlaceName,
        currentPlaceName: ext.currentPlaceName,
        validFrom: ext.validFrom,
        validTo: ext.validTo,
        sourceEvidence: ext.sourceEvidence || `Nhập đối chiếu từ Google My Maps KML (${folderName})`,
        cemeteryName: ext.cemeteryName,
        plotCode: ext.plotCode,
        burialDate: ext.burialDate,
        caretakerName: ext.caretakerName,
        lastMileDirection:
          ext.lastMileDirection || description || 'Nhập từ KML — cần kiểm tra đoạn đường thực tế.',
        privacy: safePrivacy,
        precision: safePrecision,
        diffStatus,
        matchedPinId: existingMatch?.id,
        matchedPinTitle: existingMatch?.title,
        beforeCoords: existingMatch
          ? { lat: existingMatch.lat, lng: existingMatch.lng }
          : undefined,
        afterCoords: { lat: Number(endCoord.lat.toFixed(5)), lng: Number(endCoord.lng.toFixed(5)) },
        distanceDeltaKm,
        selectedAction: diffStatus === 'duplicate' ? 'skip' : 'create_proposal',
      });
    }
  }

  return { candidates, warnings };
}

export function kmlCandidateToMapLocationDraft(
  candidate: KmlStagingCandidate,
  actorName: string
): MapLocationItem {
  return {
    id: `loc_kml_${Date.now()}_${candidate.tempId}`,
    title: candidate.title,
    layer: candidate.layer,
    locationType:
      candidate.layer === 'que_quan'
        ? 'ancestral_origin'
        : candidate.layer === 'noi_sinh'
        ? 'birthplace'
        : candidate.layer === 'di_cu'
        ? 'migration_stop'
        : candidate.layer === 'mo_phan'
        ? 'gravesite'
        : candidate.layer === 'tu_duong'
        ? 'ancestral_hall'
        : 'residence',
    branchScope: candidate.branchScope,
    generation: candidate.generation,
    areaLabel: candidate.areaLabel,
    historicalPlaceName: candidate.historicalPlaceName,
    currentPlaceName: candidate.currentPlaceName,
    validFrom: candidate.validFrom,
    validTo: candidate.validTo,
    geometryType: candidate.geometryType,
    lastMileDirection: candidate.lastMileDirection,
    description: candidate.description,
    sourceEvidence: candidate.sourceEvidence,
    verificationStatus: 'pending_review',
    privacy: candidate.privacy,
    isSamplePlaceholder: false,
    lat: candidate.lat,
    lng: candidate.lng,
    fromLat: candidate.fromLat,
    fromLng: candidate.fromLng,
    precision: candidate.precision,
    cemeteryName: candidate.cemeteryName,
    burialDate: candidate.burialDate,
    caretakerName: candidate.caretakerName,
    localPlot: candidate.plotCode
      ? {
          zone: candidate.layer === 'mo_phan' ? 'nghia_trang_khu_a' : 'ngo_xom',
          gridX: 4,
          gridY: 4,
          plotCode: candidate.plotCode,
        }
      : undefined,
    addedBy: actorName,
    updatedAt: new Date().toISOString(),
    version: 1,
  };
}
