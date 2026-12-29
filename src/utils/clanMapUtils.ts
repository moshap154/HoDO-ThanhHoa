import type {
  ClanUnit,
  GeoLocationType,
  GeoPointInfo,
  LocationPrecision,
  MapLocationItem,
  PrivacyLevel,
  RoleId,
} from '../types/genealogy';
import {
  formatPersonDisplayName,
  removeVietnameseTones,
} from './genealogyParser';
import { canRoleViewByPrivacy } from './profileDossier';

export interface ProvincePreset {
  id: string;
  name: string;
  region:
    | 'Đồng bằng Sông Hồng'
    | 'Trung du & Miền núi Bắc Bộ'
    | 'Bắc Trung Bộ'
    | 'Duyên hải Nam Trung Bộ'
    | 'Tây Nguyên'
    | 'Đông Nam Bộ'
    | 'Đồng bằng Sông Cửu Long'
    | 'Hải ngoại';
  lat: number;
  lng: number;
  aliases: string[];
  isOverseas?: boolean;
  insetX?: number;
  insetY?: number;
}

export const VIETNAM_PROVINCE_COORDS: ProvincePreset[] = [
  {
    id: 'thai_binh',
    name: 'Thái Bình',
    region: 'Đồng bằng Sông Hồng',
    lat: 20.4463,
    lng: 106.3365,
    aliases: ['thai binh', 'tien hai', 'kien xuong', 'quynh phu', 'dong hung', 'thai thuy', 'vu thu', 'hung ha'],
  },
  {
    id: 'nam_dinh',
    name: 'Nam Định',
    region: 'Đồng bằng Sông Hồng',
    lat: 20.42,
    lng: 106.1683,
    aliases: ['nam dinh', 'hai hau', 'giao thuy', 'xuan truong', 'truc ninh', 'nghia hung', 'y yen', 'vu ban', 'my loc'],
  },
  {
    id: 'ha_noi',
    name: 'Hà Nội',
    region: 'Đồng bằng Sông Hồng',
    lat: 21.0285,
    lng: 105.8542,
    aliases: ['ha noi', 'hanoi', 'cau giay', 'hoan kiem', 'ba dinh', 'dong da', 'thanh xuan', 'hai ba trung', 'hoang mai', 'long bien', 'ha dong', 'nam tu liem', 'bac tu liem', 'gia lam', 'dong anh', 'soc son', 'son tay'],
  },
  {
    id: 'hai_phong',
    name: 'Hải Phòng',
    region: 'Đồng bằng Sông Hồng',
    lat: 20.8449,
    lng: 106.6881,
    aliases: ['hai phong', 'do son', 'thuy nguyen', 'le chan', 'ngo quyen', 'hai an', 'kien an', 'an duong', 'vinh bao', 'tien lang'],
  },
  {
    id: 'hung_yen',
    name: 'Hưng Yên',
    region: 'Đồng bằng Sông Hồng',
    lat: 20.6464,
    lng: 106.0511,
    aliases: ['hung yen', 'my hao', 'van giang', 'khoai chau', 'yen my', 'an thi', 'kim dong', 'phu cu', 'tien lu'],
  },
  {
    id: 'hai_duong',
    name: 'Hải Dương',
    region: 'Đồng bằng Sông Hồng',
    lat: 20.9373,
    lng: 106.3146,
    aliases: ['hai duong', 'chi linh', 'kinh mon', 'tu ky', 'gia loc', 'cam giang', 'nam sach', 'thanh ha'],
  },
  {
    id: 'ninh_binh',
    name: 'Ninh Bình',
    region: 'Đồng bằng Sông Hồng',
    lat: 20.2506,
    lng: 105.9745,
    aliases: ['ninh binh', 'tam diep', 'hoa lu', 'gia vien', 'nho quan', 'yen khanh', 'kim son', 'yen mo'],
  },
  {
    id: 'ha_nam',
    name: 'Hà Nam',
    region: 'Đồng bằng Sông Hồng',
    lat: 20.5453,
    lng: 105.9122,
    aliases: ['ha nam', 'phu ly', 'duy tien', 'kim bang', 'thanh liem', 'binh luc', 'ly nhan'],
  },
  {
    id: 'bac_ninh',
    name: 'Bắc Ninh',
    region: 'Đồng bằng Sông Hồng',
    lat: 21.1861,
    lng: 106.0763,
    aliases: ['bac ninh', 'tu son', 'yen phong', 'que vo', 'tien du', 'thuan thanh', 'gia binh', 'luong tai'],
  },
  {
    id: 'quang_ninh',
    name: 'Quảng Ninh',
    region: 'Trung du & Miền núi Bắc Bộ',
    lat: 21.0064,
    lng: 107.2925,
    aliases: ['quang ninh', 'ha long', 'cam pha', 'uong bi', 'mong cai', 'dong trieu', 'quang yen'],
  },
  {
    id: 'phu_tho',
    name: 'Phú Thọ',
    region: 'Trung du & Miền núi Bắc Bộ',
    lat: 21.3227,
    lng: 105.402,
    aliases: ['phu tho', 'viet tri', 'lam thao', 'thanh ba', 'doan hung'],
  },
  {
    id: 'thai_nguyen',
    name: 'Thái Nguyên',
    region: 'Trung du & Miền núi Bắc Bộ',
    lat: 21.5672,
    lng: 105.8252,
    aliases: ['thai nguyen', 'song cong', 'pho yen', 'dai tu'],
  },
  {
    id: 'lao_cai',
    name: 'Lào Cai',
    region: 'Trung du & Miền núi Bắc Bộ',
    lat: 22.4809,
    lng: 103.9755,
    aliases: ['lao cai', 'sa pa', 'sapa', 'bao thang'],
  },
  {
    id: 'thanh_hoa',
    name: 'Thanh Hóa',
    region: 'Bắc Trung Bộ',
    lat: 19.8067,
    lng: 105.7852,
    aliases: ['thanh hoa', 'sam son', 'bim son', 'nghi son', 'hoang hoa'],
  },
  {
    id: 'nghe_an',
    name: 'Nghệ An',
    region: 'Bắc Trung Bộ',
    lat: 18.6796,
    lng: 105.6813,
    aliases: ['nghe an', 'vinh', 'cua lo', 'dien chau', 'quynh luu'],
  },
  {
    id: 'hue',
    name: 'Thừa Thiên Huế',
    region: 'Bắc Trung Bộ',
    lat: 16.4637,
    lng: 107.5909,
    aliases: ['hue', 'thua thien hue'],
  },
  {
    id: 'da_nang',
    name: 'Đà Nẵng',
    region: 'Duyên hải Nam Trung Bộ',
    lat: 16.0544,
    lng: 108.2022,
    aliases: ['da nang', 'hai chau', 'son tra', 'ngu hanh son', 'lien chieu', 'thanh khe'],
  },
  {
    id: 'khanh_hoa',
    name: 'Khánh Hòa',
    region: 'Duyên hải Nam Trung Bộ',
    lat: 12.2388,
    lng: 109.1967,
    aliases: ['khanh hoa', 'nha trang', 'cam ranh'],
  },
  {
    id: 'dak_lak',
    name: 'Đắk Lắk',
    region: 'Tây Nguyên',
    lat: 12.6667,
    lng: 108.05,
    aliases: ['dak lak', 'buon ma thuot', 'tay nguyen', 'lam dong', 'da lat', 'gia lai'],
  },
  {
    id: 'tp_hcm',
    name: 'TP. Hồ Chí Minh',
    region: 'Đông Nam Bộ',
    lat: 10.7769,
    lng: 106.7009,
    aliases: ['ho chi minh', 'tphcm', 'tp hcm', 'sai gon', 'saigon', 'thu duc', 'binh thanh', 'tan binh', 'go vap', 'phu nhuan', 'quan 1', 'quan 3', 'quan 7'],
  },
  {
    id: 'binh_duong',
    name: 'Bình Dương',
    region: 'Đông Nam Bộ',
    lat: 11.173,
    lng: 106.652,
    aliases: ['binh duong', 'thu dau mot', 'di an', 'thuan an'],
  },
  {
    id: 'dong_nai',
    name: 'Đồng Nai',
    region: 'Đông Nam Bộ',
    lat: 10.9574,
    lng: 106.8427,
    aliases: ['dong nai', 'bien hoa', 'long thanh', 'nhon trach'],
  },
  {
    id: 'ba_ria_vung_tau',
    name: 'Bà Rịa - Vũng Tàu',
    region: 'Đông Nam Bộ',
    lat: 10.4114,
    lng: 107.1362,
    aliases: ['vung tau', 'ba ria'],
  },
  {
    id: 'can_tho',
    name: 'Cần Thơ',
    region: 'Đồng bằng Sông Cửu Long',
    lat: 10.0452,
    lng: 105.7469,
    aliases: ['can tho', 'ninh kieu', 'cai rang'],
  },
  {
    id: 'hoang_sa',
    name: 'Huyện đảo Hoàng Sa (Đà Nẵng)',
    region: 'Duyên hải Nam Trung Bộ',
    lat: 16.53,
    lng: 111.61,
    aliases: ['hoang sa', 'quan dao hoang sa', 'phu lam', 'tri ton'],
  },
  {
    id: 'truong_sa',
    name: 'Huyện đảo Trường Sa (Khánh Hòa)',
    region: 'Duyên hải Nam Trung Bộ',
    lat: 8.64,
    lng: 111.92,
    aliases: ['truong sa', 'quan dao truong sa', 'truong sa lon', 'song tu tay', 'sinh ton', 'nam yet'],
  },
  {
    id: 'overseas_jp_kr',
    name: 'Hải ngoại · Đông Á (Nhật / Hàn)',
    region: 'Hải ngoại',
    lat: 35.6762,
    lng: 139.6503,
    aliases: ['nhat ban', 'tokyo', 'osaka', 'han quoc', 'seoul', 'dai loan'],
    isOverseas: true,
    insetX: 558,
    insetY: 88,
  },
  {
    id: 'overseas_eu',
    name: 'Hải ngoại · Châu Âu',
    region: 'Hải ngoại',
    lat: 52.52,
    lng: 13.405,
    aliases: ['chau au', 'duc', 'phap', 'anh', 'sec', 'ba lan', 'paris', 'berlin'],
    isOverseas: true,
    insetX: 624,
    insetY: 132,
  },
  {
    id: 'overseas_us_au',
    name: 'Hải ngoại · Bắc Mỹ / Úc',
    region: 'Hải ngoại',
    lat: 37.7749,
    lng: -122.4194,
    aliases: ['my', 'hoa ky', 'california', 'texas', 'canada', 'uc', 'australia', 'sydney', 'melbourne'],
    isOverseas: true,
    insetX: 558,
    insetY: 176,
  },
];

export const MAP_SVG_WIDTH = 740;
export const MAP_SVG_HEIGHT = 860;
export const MAP_LAT_MIN = 6.2;
export const MAP_LAT_MAX = 23.65;
export const MAP_LNG_MIN = 101.6;
export const MAP_LNG_MAX = 117.4;
const MAP_PAD_LEFT = 32;
const MAP_PAD_RIGHT = 28;
const MAP_PAD_TOP = 38;
const MAP_PAD_BOTTOM = 42;
const MAP_DRAW_W = MAP_SVG_WIDTH - MAP_PAD_LEFT - MAP_PAD_RIGHT; // 680
const MAP_DRAW_H = MAP_SVG_HEIGHT - MAP_PAD_TOP - MAP_PAD_BOTTOM; // 780

export function projectVietnamLatLngToSvg(
  lat: number,
  lng: number
): { x: number; y: number; isOverseasInset: boolean } {
  if (lat < 6.0 || lat > 24.0 || lng < 101.2 || lng > 117.8) {
    if (lng > 117.8) {
      return { x: 558, y: 88, isOverseasInset: true };
    }
    if (lng > -20 && lng <= 60) {
      return { x: 624, y: 132, isOverseasInset: true };
    }
    return { x: 558, y: 176, isOverseasInset: true };
  }

  const xRatio = (lng - MAP_LNG_MIN) / (MAP_LNG_MAX - MAP_LNG_MIN);
  const yRatio = (MAP_LAT_MAX - lat) / (MAP_LAT_MAX - MAP_LAT_MIN);
  return {
    x: Number((MAP_PAD_LEFT + xRatio * MAP_DRAW_W).toFixed(1)),
    y: Number((MAP_PAD_TOP + yRatio * MAP_DRAW_H).toFixed(1)),
    isOverseasInset: false,
  };
}

export function unprojectSvgPointToLatLng(
  x: number,
  y: number
): { lat: number; lng: number } {
  const xRatio = Math.max(0, Math.min(1, (x - MAP_PAD_LEFT) / MAP_DRAW_W));
  const yRatio = Math.max(0, Math.min(1, (y - MAP_PAD_TOP) / MAP_DRAW_H));
  const lng = Number((MAP_LNG_MIN + xRatio * (MAP_LNG_MAX - MAP_LNG_MIN)).toFixed(4));
  const lat = Number((MAP_LAT_MAX - yRatio * (MAP_LAT_MAX - MAP_LAT_MIN)).toFixed(4));
  return { lat, lng };
}

export function inferProvinceFromText(rawText?: string): ProvincePreset | undefined {
  const clean = removeVietnameseTones(rawText || '');
  if (!clean) return undefined;
  for (const preset of VIETNAM_PROVINCE_COORDS) {
    const normName = removeVietnameseTones(preset.name);
    if (clean.includes(normName)) return preset;
    if (preset.aliases.some((alias) => clean.includes(alias))) return preset;
  }
  return undefined;
}

export function findNearestProvince(lat: number, lng: number): ProvincePreset {
  if (lat < 6.0 || lat > 24.0 || lng < 101.2 || lng > 117.8) {
    if (lng > 117.8) return VIETNAM_PROVINCE_COORDS.find((p) => p.id === 'overseas_jp_kr')!;
    if (lng > -20 && lng <= 60) return VIETNAM_PROVINCE_COORDS.find((p) => p.id === 'overseas_eu')!;
    return VIETNAM_PROVINCE_COORDS.find((p) => p.id === 'overseas_us_au')!;
  }
  let best = VIETNAM_PROVINCE_COORDS[0];
  let bestDist = Infinity;
  for (const p of VIETNAM_PROVINCE_COORDS) {
    if (p.isOverseas) continue;
    const d = Math.hypot(p.lat - lat, p.lng - lng);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

export function maskCoordsByPrecision(
  lat: number,
  lng: number,
  precision: LocationPrecision
): { lat: number; lng: number; precisionLabel: string } {
  if (precision === 'exact') {
    return {
      lat: Number(lat.toFixed(5)),
      lng: Number(lng.toFixed(5)),
      precisionLabel: 'Tọa độ chính xác',
    };
  }
  if (precision === 'ward_approx') {
    return {
      lat: Number((Math.round(lat / 0.015) * 0.015).toFixed(3)),
      lng: Number((Math.round(lng / 0.015) * 0.015).toFixed(3)),
      precisionLabel: 'Gần đúng cấp Xã/Phường (~1.5km)',
    };
  }
  if (precision === 'province_approx') {
    const nearest = findNearestProvince(lat, lng);
    return {
      lat: nearest.lat,
      lng: nearest.lng,
      precisionLabel: `Cấp Tỉnh/Thành (${nearest.name})`,
    };
  }
  return {
    lat: Number(lat.toFixed(1)),
    lng: Number(lng.toFixed(1)),
    precisionLabel: 'Chỉ tên địa danh',
  };
}

export const PRECISION_LABELS: Record<LocationPrecision, string> = {
  exact: 'Tọa độ chính xác',
  ward_approx: 'Gần đúng cấp Xã/Phường (~1.5km)',
  province_approx: 'Cấp Tỉnh/Thành phố',
  name_only: 'Chỉ ghi tên địa danh',
};

export type GeoLayerMetaItem = {
  key: MapLocationItem['layer'];
  layerOrder: number;
  labelVi: string;
  shortLabelVi: string;
  descriptionVi: string;
  colorHex: string;
  bgClass: string;
  badgeTextClass: string;
};

export const GEO_LAYER_META: Record<MapLocationItem['layer'], GeoLayerMetaItem> = {
  que_quan: {
    key: 'que_quan',
    layerOrder: 1,
    labelVi: 'Lớp 1 · Quê quán tổ tiên',
    shortLabelVi: 'Quê quán tổ tiên',
    descriptionVi: 'Quê gốc dòng họ, nơi phát tích, quê quán thủy tổ và địa danh lịch sử.',
    colorHex: '#B45309',
    bgClass: 'bg-amber-700',
    badgeTextClass: 'text-amber-800 dark:text-amber-200',
  },
  noi_sinh: {
    key: 'noi_sinh',
    layerOrder: 2,
    labelVi: 'Lớp 2 · Nơi sinh',
    shortLabelVi: 'Nơi sinh',
    descriptionVi: 'Nơi sinh từng thành viên, các thế hệ và thống kê theo tỉnh/huyện/xã.',
    colorHex: '#0D9488',
    bgClass: 'bg-teal-600',
    badgeTextClass: 'text-teal-800 dark:text-teal-200',
  },
  thanh_vien: {
    key: 'thanh_vien',
    layerOrder: 3,
    labelVi: 'Lớp 3 · Nơi cư trú & công tác',
    shortLabelVi: 'Nơi cư trú',
    descriptionVi: 'Địa bàn sinh sống trong nước/hải ngoại và nơi công tác tự nguyện (ẩn mặc định GPS nhà riêng).',
    colorHex: '#1D4ED8',
    bgClass: 'bg-blue-700',
    badgeTextClass: 'text-blue-800 dark:text-blue-200',
  },
  di_cu: {
    key: 'di_cu',
    layerOrder: 4,
    labelVi: 'Lớp 4 · Nơi di cư lịch sử',
    shortLabelVi: 'Lịch sử di cư',
    descriptionVi: 'Chặng di cư nối quê gốc → nơi đến theo đời/giai đoạn (tuyến lịch sử, không phải chỉ đường giao thông).',
    colorHex: '#7C3AED',
    bgClass: 'bg-violet-700',
    badgeTextClass: 'text-violet-800 dark:text-violet-200',
  },
  mo_phan: {
    key: 'mo_phan',
    layerOrder: 5,
    labelVi: 'Lớp 5 · Nơi an táng / Mộ phần',
    shortLabelVi: 'Mộ phần & an táng',
    descriptionVi: 'Nghĩa trang, khu mộ tổ, mộ phần thành viên, ảnh bia mộ và hướng dẫn đoạn đường cuối.',
    colorHex: '#4B5563',
    bgClass: 'bg-slate-600',
    badgeTextClass: 'text-slate-700 dark:text-slate-200',
  },
  tu_duong: {
    key: 'tu_duong',
    layerOrder: 6,
    labelVi: 'Di sản · Nhà thờ họ / Từ đường',
    shortLabelVi: 'Nhà thờ họ / Từ đường',
    descriptionVi: 'Nhóm di sản độc lập: Nhà thờ Tổ, từ đường các chi và điểm họp họ truyền thống.',
    colorHex: '#991B1B',
    bgClass: 'bg-red-800',
    badgeTextClass: 'text-red-800 dark:text-red-200',
  },
};

export const GEO_LAYER_ORDER: MapLocationItem['layer'][] = [
  'que_quan',
  'noi_sinh',
  'thanh_vien',
  'di_cu',
  'mo_phan',
  'tu_duong',
];

export interface ClanMapPin {
  id: string;
  sourceType:
    | 'map_location'
    | 'unit_hometown'
    | 'unit_birthplace'
    | 'unit_residence'
    | 'unit_workplace'
    | 'unit_migration'
    | 'unit_gravesite';
  layer: MapLocationItem['layer'];
  locationType?: GeoLocationType;
  title: string;
  subtitle: string;
  branchId?: string;
  branchScope: string;
  generation?: number;
  generationLabel?: string;
  areaLabel: string;
  address?: string;
  historicalPlaceName?: string;
  currentPlaceName?: string;
  validFrom?: string;
  validTo?: string;
  provinceName: string;
  districtName?: string;
  wardName?: string;
  regionName: string;
  lat: number;
  lng: number;
  x: number;
  y: number;
  isOverseasInset: boolean;
  verificationStatus: MapLocationItem['verificationStatus'];
  privacy: PrivacyLevel;
  precision: LocationPrecision;
  isMartyr?: boolean;
  isSamplePlaceholder: boolean;
  linkedUnitUid?: string;
  linkedPersonName?: string;
  lastMileDirection: string;
  sourceEvidence?: string;
  imageUrls?: string[];
  memberCount: number;
  cemeteryName?: string;
  plotRow?: string;
  burialDate?: string;
  caretakerName?: string;
  migrationPeriod?: string;
  migrationReason?: string;
  fromArea?: string;
  localPlot?: MapLocationItem['localPlot'];
  addedBy?: string;
  updatedAt?: string;
  version?: number;
}

export interface MigrationRouteSegment {
  id: string;
  title: string;
  fromArea: string;
  toArea: string;
  fromLat: number;
  fromLng: number;
  toLat: number;
  toLng: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  branchId?: string;
  branchScope: string;
  generation?: number;
  periodLabel: string;
  validFrom?: string;
  validTo?: string;
  reason?: string;
  sourceEvidence?: string;
  verificationStatus: MapLocationItem['verificationStatus'];
  privacy: PrivacyLevel;
  linkedUnitUid?: string;
  isSamplePlaceholder: boolean;
}

export interface ProvinceDistributionSummary {
  provinceId: string;
  provinceName: string;
  region: string;
  livingCount: number;
  birthplaceCount: number;
  gravesCount: number;
  migrationCount: number;
  templeOrOriginCount: number;
  lat: number;
  lng: number;
}

export interface BirthplaceStatRow {
  provinceName: string;
  districtName: string;
  wardName: string;
  count: number;
  generations: number[];
}

export interface DuplicateLocationMatch {
  pinId: string;
  title: string;
  layer: MapLocationItem['layer'];
  distanceKm: number;
  matchReason: string;
}

export interface ClanMapDataset {
  pins: ClanMapPin[];
  migrationRoutes: MigrationRouteSegment[];
  provinceDistribution: ProvinceDistributionSummary[];
  uncollectedLivingUnits: ClanUnit[];
  uncollectedDeceasedUnits: ClanUnit[];
  totals: {
    livingLocated: number;
    livingTotal: number;
    livingHiddenPrivate: number;
    gravesLocated: number;
    gravesTotal: number;
    templesAndOrigins: number;
    hometownsCount: number;
    birthplacesCount: number;
    migrationsCount: number;
    workplacesCount: number;
    pendingReviewCount: number;
  };
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

export function detectDuplicateLocations(
  candidate: {
    title: string;
    layer: MapLocationItem['layer'];
    lat?: number;
    lng?: number;
    linkedUnitUid?: string;
  },
  existingPins: Pick<ClanMapPin, 'id' | 'title' | 'layer' | 'lat' | 'lng' | 'linkedUnitUid'>[]
): {
  isDuplicate: boolean;
  matches: DuplicateLocationMatch[];
} {
  const normCandidate = removeVietnameseTones(candidate.title || '').trim();
  const matches: DuplicateLocationMatch[] = [];

  for (const existing of existingPins) {
    const dist =
      candidate.lat !== undefined && candidate.lng !== undefined
        ? haversineDistanceKm(candidate.lat, candidate.lng, existing.lat, existing.lng)
        : 9999;

    const normExisting = removeVietnameseTones(existing.title || '').trim();
    const sameUnitAndLayer =
      Boolean(candidate.linkedUnitUid) &&
      candidate.linkedUnitUid === existing.linkedUnitUid &&
      candidate.layer === existing.layer;
    const sameName =
      normCandidate.length >= 4 &&
      normExisting.length >= 4 &&
      (normExisting === normCandidate ||
        normExisting.includes(normCandidate) ||
        normCandidate.includes(normExisting));
    const closeProximity = dist <= 2.0 && existing.layer === candidate.layer;

    if (sameUnitAndLayer || closeProximity || (sameName && existing.layer === candidate.layer)) {
      const reasons: string[] = [];
      if (sameUnitAndLayer) reasons.push('Trùng thành viên & cùng lớp bản đồ');
      if (closeProximity) reasons.push(`Cách điểm đã có ${dist} km`);
      if (sameName) reasons.push('Tên địa điểm tương đồng');
      matches.push({
        pinId: existing.id,
        title: existing.title,
        layer: existing.layer,
        distanceKm: dist,
        matchReason: reasons.join(' · '),
      });
    }
  }

  return {
    isDuplicate: matches.length > 0,
    matches: matches.slice(0, 5),
  };
}

export function computeBirthplaceStats(pins: ClanMapPin[]): BirthplaceStatRow[] {
  const map = new Map<string, BirthplaceStatRow & { genSet: Set<number> }>();
  for (const p of pins) {
    if (p.layer !== 'noi_sinh') continue;
    const provinceName = p.provinceName || 'Chưa rõ tỉnh/thành';
    const districtName = p.districtName || 'Chưa rõ quận/huyện';
    const wardName = p.wardName || 'Chưa rõ xã/phường';
    const key = `${provinceName}::${districtName}::${wardName}`;
    let row = map.get(key);
    if (!row) {
      row = {
        provinceName,
        districtName,
        wardName,
        count: 0,
        generations: [],
        genSet: new Set<number>(),
      };
      map.set(key, row);
    }
    row.count += p.memberCount || 1;
    if (typeof p.generation === 'number') row.genSet.add(p.generation);
  }
  return Array.from(map.values())
    .map(({ genSet, ...rest }) => ({
      ...rest,
      generations: Array.from(genSet).sort((a, b) => a - b),
    }))
    .sort((a, b) => b.count - a.count);
}

export function computeMigrationStats(routes: MigrationRouteSegment[]): {
  totalSegments: number;
  destinationProvinces: Array<{ provinceName: string; count: number }>;
  periods: Array<{ periodLabel: string; count: number }>;
} {
  const destMap = new Map<string, number>();
  const periodMap = new Map<string, number>();
  for (const r of routes) {
    const prov = inferProvinceFromText(r.toArea)?.name || r.toArea || 'Khác';
    destMap.set(prov, (destMap.get(prov) || 0) + 1);
    const period = r.periodLabel || 'Chưa rõ giai đoạn';
    periodMap.set(period, (periodMap.get(period) || 0) + 1);
  }
  return {
    totalSegments: routes.length,
    destinationProvinces: Array.from(destMap.entries())
      .map(([provinceName, count]) => ({ provinceName, count }))
      .sort((a, b) => b.count - a.count),
    periods: Array.from(periodMap.entries())
      .map(([periodLabel, count]) => ({ periodLabel, count }))
      .sort((a, b) => b.count - a.count),
  };
}

export function filterDatasetForScope(params: {
  pins: ClanMapPin[];
  routes: MigrationRouteSegment[];
  scope: 'public' | 'member' | 'admin';
  includePrivateResidences?: boolean;
  includeUnverified?: boolean;
}): {
  pins: ClanMapPin[];
  routes: MigrationRouteSegment[];
  redactedCount: number;
} {
  const {
    pins,
    routes,
    scope,
    includePrivateResidences = false,
    includeUnverified = false,
  } = params;

  let redactedCount = 0;

  const filteredPins: ClanMapPin[] = [];
  for (const pin of pins) {
    if (scope === 'public') {
      if (pin.privacy !== 'public' || pin.verificationStatus !== 'verified') {
        redactedCount += 1;
        continue;
      }
      if (pin.layer === 'thanh_vien') {
        // Public NEVER exposes exact home/workplace GPS coordinates
        const masked = maskCoordsByPrecision(pin.lat, pin.lng, 'province_approx');
        filteredPins.push({
          ...pin,
          lat: masked.lat,
          lng: masked.lng,
          precision: 'province_approx',
          address: undefined,
          areaLabel: `${pin.provinceName} (Ẩn địa chỉ chi tiết)`,
          lastMileDirection: 'Vị trí được làm mờ cấp Tỉnh/Thành để bảo vệ riêng tư.',
        });
        continue;
      }
      filteredPins.push(pin);
      continue;
    }

    if (scope === 'member') {
      if (pin.privacy === 'private' || pin.privacy === 'family') {
        redactedCount += 1;
        continue;
      }
      if (!includeUnverified && (pin.verificationStatus === 'draft' || pin.verificationStatus === 'rejected')) {
        redactedCount += 1;
        continue;
      }
      if (pin.layer === 'thanh_vien' && pin.precision === 'exact' && !includePrivateResidences) {
        const masked = maskCoordsByPrecision(pin.lat, pin.lng, 'ward_approx');
        filteredPins.push({
          ...pin,
          lat: masked.lat,
          lng: masked.lng,
          precision: 'ward_approx',
        });
        continue;
      }
      filteredPins.push(pin);
      continue;
    }

    // admin scope
    if (!includePrivateResidences && pin.privacy === 'private' && pin.layer === 'thanh_vien') {
      redactedCount += 1;
      continue;
    }
    if (!includeUnverified && (pin.verificationStatus === 'draft' || pin.verificationStatus === 'rejected')) {
      redactedCount += 1;
      continue;
    }
    filteredPins.push(pin);
  }

  const filteredRoutes = routes.filter((r) => {
    if (scope === 'public') {
      return r.privacy === 'public' && r.verificationStatus === 'verified';
    }
    if (scope === 'member') {
      return (
        (r.privacy === 'public' || r.privacy === 'clan_members') &&
        r.verificationStatus !== 'draft' &&
        r.verificationStatus !== 'rejected'
      );
    }
    return includeUnverified || (r.verificationStatus !== 'draft' && r.verificationStatus !== 'rejected');
  });

  return { pins: filteredPins, routes: filteredRoutes, redactedCount };
}

export function buildClanMapDataset(params: {
  units: ClanUnit[];
  mapLocations: MapLocationItem[];
  activeRole: RoleId;
  canViewPrivateFields: boolean;
  activeBranchScope?: string;
  activeUnitUid?: string;
}): ClanMapDataset {
  const {
    units,
    mapLocations,
    activeRole,
    canViewPrivateFields,
    activeBranchScope = 'all',
    activeUnitUid,
  } = params;
  const isGuest = activeRole === 'guest';

  const pins: ClanMapPin[] = [];
  const migrationRoutes: MigrationRouteSegment[] = [];
  const provinceMap = new Map<string, ProvinceDistributionSummary>();
  const unitByUid = new Map(units.map((u) => [u.uid, u]));

  // Track unit-layer pairs explicitly added via mapLocations so we don't duplicate
  const explicitUnitLayerSet = new Set<string>();

  const ensureProvinceRow = (preset: ProvincePreset) => {
    const existing = provinceMap.get(preset.id);
    if (existing) return existing;
    const row: ProvinceDistributionSummary = {
      provinceId: preset.id,
      provinceName: preset.name,
      region: preset.region,
      livingCount: 0,
      birthplaceCount: 0,
      gravesCount: 0,
      migrationCount: 0,
      templeOrOriginCount: 0,
      lat: preset.lat,
      lng: preset.lng,
    };
    provinceMap.set(preset.id, row);
    return row;
  };

  let pendingReviewCount = 0;

  // 1. Add custom MapLocationItem entries across all 5 layers + tu_duong
  for (const loc of mapLocations) {
    if (loc.verificationStatus === 'pending_review' || loc.verificationStatus === 'needs_info') {
      pendingReviewCount += 1;
    }

    const linkedUnit = loc.linkedUnitUid ? unitByUid.get(loc.linkedUnitUid) : undefined;
    const targetBranch = loc.branchId || linkedUnit?.branchId;
    const isSelf = Boolean(activeUnitUid && loc.linkedUnitUid === activeUnitUid);
    const inSameBranch = Boolean(
      activeBranchScope && activeBranchScope !== 'all' && targetBranch === activeBranchScope
    );

    const canSee =
      isSelf ||
      canRoleViewByPrivacy(loc.privacy, canViewPrivateFields, isGuest, isSelf, inSameBranch);
    if (!canSee) continue;

    // Public (guest) must NEVER see unverified/draft/rejected user locations or exact living GPS
    if (
      isGuest &&
      loc.verificationStatus !== 'verified' &&
      !(loc.isSamplePlaceholder && loc.privacy === 'public')
    ) {
      continue;
    }

    // Do not publish pending/draft pins directly onto official map except for Admin review badge or self
    const isUnapprovedWorkflow =
      loc.verificationStatus === 'draft' ||
      loc.verificationStatus === 'rejected';
    if (isUnapprovedWorkflow && !canViewPrivateFields && !isSelf) {
      continue;
    }

    const inferred =
      (loc.provinceName ? inferProvinceFromText(loc.provinceName) : undefined) ||
      inferProvinceFromText(loc.areaLabel) ||
      inferProvinceFromText(loc.title) ||
      (loc.lat !== undefined && loc.lng !== undefined
        ? findNearestProvince(loc.lat, loc.lng)
        : undefined);

    let lat = loc.lat ?? inferred?.lat ?? 20.4463;
    let lng = loc.lng ?? inferred?.lng ?? 106.3365;
    let effectivePrecision: LocationPrecision = loc.precision || 'province_approx';

    // Strict safeguard: never expose exact living residence/workplace GPS to guest or unauthorized non-self
    if (loc.layer === 'thanh_vien' && effectivePrecision === 'exact' && !canViewPrivateFields && !isSelf) {
      const targetPrec: LocationPrecision = isGuest ? 'province_approx' : 'ward_approx';
      const masked = maskCoordsByPrecision(lat, lng, targetPrec);
      lat = masked.lat;
      lng = masked.lng;
      effectivePrecision = targetPrec;
    }

    const proj = projectVietnamLatLngToSvg(lat, lng);
    const provincePreset = inferred || findNearestProvince(lat, lng);

    const resolvedX =
      proj.isOverseasInset && provincePreset.insetX ? provincePreset.insetX : proj.x;
    const resolvedY =
      proj.isOverseasInset && provincePreset.insetY ? provincePreset.insetY : proj.y;

    if (loc.linkedUnitUid) {
      explicitUnitLayerSet.add(`${loc.linkedUnitUid}::${loc.layer}`);
    }

    const pin: ClanMapPin = {
      id: loc.id,
      sourceType: 'map_location',
      layer: loc.layer,
      locationType: loc.locationType,
      title: loc.title,
      subtitle: loc.branchScope,
      branchId: targetBranch,
      branchScope: loc.branchScope,
      generation: loc.generation ?? linkedUnit?.generation,
      generationLabel: linkedUnit?.generationLabel,
      areaLabel:
        loc.layer === 'thanh_vien' && !canViewPrivateFields && !isSelf && effectivePrecision !== loc.precision
          ? `${provincePreset.name} (Đã làm mờ để bảo vệ riêng tư)`
          : loc.areaLabel,
      address: canViewPrivateFields || isSelf ? loc.address : undefined,
      historicalPlaceName: loc.historicalPlaceName,
      currentPlaceName: loc.currentPlaceName,
      validFrom: loc.validFrom,
      validTo: loc.validTo,
      provinceName: loc.provinceName || provincePreset.name,
      districtName: loc.districtName,
      wardName: loc.wardName,
      regionName: provincePreset.region,
      lat,
      lng,
      x: resolvedX,
      y: resolvedY,
      isOverseasInset: proj.isOverseasInset,
      verificationStatus: loc.verificationStatus,
      privacy: loc.privacy,
      precision: effectivePrecision,
      isMartyr: linkedUnit?.isMartyr,
      isSamplePlaceholder: loc.isSamplePlaceholder,
      linkedUnitUid: loc.linkedUnitUid,
      linkedPersonName: loc.linkedPersonName,
      lastMileDirection: loc.lastMileDirection,
      sourceEvidence: loc.sourceEvidence,
      imageUrls: loc.imageUrls,
      memberCount: loc.memberCount || 1,
      cemeteryName: loc.cemeteryName,
      plotRow: loc.plotRow,
      burialDate: loc.burialDate,
      caretakerName: loc.caretakerName,
      migrationPeriod: loc.migrationPeriod,
      migrationReason: loc.migrationReason,
      fromArea: loc.fromArea,
      localPlot: loc.localPlot,
      addedBy: loc.addedBy,
      updatedAt: loc.updatedAt,
      version: loc.version,
    };
    pins.push(pin);

    // Migration LineString segment when layer === 'di_cu' and fromCoords/fromArea exist
    if (loc.layer === 'di_cu' && (loc.fromLat !== undefined || loc.fromArea)) {
      const fromPreset = loc.fromArea ? inferProvinceFromText(loc.fromArea) : undefined;
      const fromLat = loc.fromLat ?? fromPreset?.lat;
      const fromLng = loc.fromLng ?? fromPreset?.lng;
      if (fromLat !== undefined && fromLng !== undefined) {
        const fromProj = projectVietnamLatLngToSvg(fromLat, fromLng);
        const fromProv = fromPreset || findNearestProvince(fromLat, fromLng);
        migrationRoutes.push({
          id: `route_${loc.id}`,
          title: loc.title,
          fromArea: loc.fromArea || fromProv.name,
          toArea: loc.areaLabel || provincePreset.name,
          fromLat,
          fromLng,
          toLat: lat,
          toLng: lng,
          fromX: fromProj.isOverseasInset && fromProv.insetX ? fromProv.insetX : fromProj.x,
          fromY: fromProj.isOverseasInset && fromProv.insetY ? fromProv.insetY : fromProj.y,
          toX: resolvedX,
          toY: resolvedY,
          branchId: targetBranch,
          branchScope: loc.branchScope,
          generation: loc.generation ?? linkedUnit?.generation,
          periodLabel: loc.migrationPeriod || loc.validFrom || 'Chưa rõ niên đại',
          validFrom: loc.validFrom,
          validTo: loc.validTo,
          reason: loc.migrationReason,
          sourceEvidence: loc.sourceEvidence,
          verificationStatus: loc.verificationStatus,
          privacy: loc.privacy,
          linkedUnitUid: loc.linkedUnitUid,
          isSamplePlaceholder: loc.isSamplePlaceholder,
        });
      }
    }

    if (!loc.isSamplePlaceholder || loc.layer === 'tu_duong' || loc.layer === 'que_quan') {
      const stat = ensureProvinceRow(provincePreset);
      if (loc.layer === 'thanh_vien') stat.livingCount += loc.memberCount || 1;
      else if (loc.layer === 'mo_phan') stat.gravesCount += 1;
      else if (loc.layer === 'noi_sinh') stat.birthplaceCount += loc.memberCount || 1;
      else if (loc.layer === 'di_cu') stat.migrationCount += 1;
      else stat.templeOrOriginCount += 1;
    }
  }

  // 2. Scan all ClanUnits for Layer 1 (hometown), Layer 2 (birthplace), Layer 3 (living residence & workplace), Layer 4 (migrationHistory), Layer 5 (gravesite)
  const uncollectedLivingUnits: ClanUnit[] = [];
  const uncollectedDeceasedUnits: ClanUnit[] = [];
  let livingLocated = 0;
  let livingTotal = 0;
  let livingHiddenPrivate = 0;
  let gravesLocated = 0;
  let gravesTotal = 0;

  for (const unit of units) {
    if (unit.isDaughterGroup || unit.husband.isUnknown) continue;

    const isSelf = Boolean(activeUnitUid && activeUnitUid === unit.uid);
    const inSameBranch = Boolean(
      activeBranchScope && activeBranchScope !== 'all' && unit.branchId === activeBranchScope
    );
    const fullName = formatPersonDisplayName(unit.husband.title, unit.husband.name);
    const hash = unit.uid.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const jitterX = ((hash % 9) - 4) * 3.2;
    const jitterY = (((hash * 7) % 9) - 4) * 3.2;

    // Layer 1: Hometown (que_quan) if documented on unit and not duplicated
    if ((unit.hometown || unit.hometownCoords) && !explicitUnitLayerSet.has(`${unit.uid}::que_quan`)) {
      const htPreset =
        (unit.hometownCoords?.provinceName
          ? inferProvinceFromText(unit.hometownCoords.provinceName)
          : undefined) || inferProvinceFromText(unit.hometown);
      if (unit.hometownCoords || htPreset) {
        const lat = unit.hometownCoords?.lat ?? htPreset!.lat;
        const lng = unit.hometownCoords?.lng ?? htPreset!.lng;
        const provincePreset = htPreset || findNearestProvince(lat, lng);
        const proj = projectVietnamLatLngToSvg(lat, lng);
        const isPublicEligible = !isGuest || unit.husband.dataStatus === 'verified';

        if (isPublicEligible) {
          pins.push({
            id: `pin_hometown_${unit.uid}`,
            sourceType: 'unit_hometown',
            layer: 'que_quan',
            locationType: 'ancestral_origin',
            title: `Quê quán: ${fullName}`,
            subtitle: `${unit.generationLabel} · ${unit.branchName}`,
            branchId: unit.branchId,
            branchScope: unit.branchName,
            generation: unit.generation,
            generationLabel: unit.generationLabel,
            areaLabel: unit.hometown || provincePreset.name,
            provinceName: provincePreset.name,
            regionName: provincePreset.region,
            lat,
            lng,
            x:
              (proj.isOverseasInset && provincePreset.insetX
                ? provincePreset.insetX
                : proj.x) + (unit.hometownCoords ? 0 : jitterX),
            y:
              (proj.isOverseasInset && provincePreset.insetY
                ? provincePreset.insetY
                : proj.y) + (unit.hometownCoords ? 0 : jitterY),
            isOverseasInset: proj.isOverseasInset,
            verificationStatus: unit.hometownCoords ? 'verified' : 'estimated',
            privacy: 'clan_members',
            precision: unit.hometownCoords?.precision || 'province_approx',
            isSamplePlaceholder: false,
            linkedUnitUid: unit.uid,
            linkedPersonName: fullName,
            lastMileDirection: 'Quê quán theo hồ sơ gia phả.',
            memberCount: 1,
          });
          ensureProvinceRow(provincePreset).templeOrOriginCount += 1;
        }
      }
    }

    // Layer 2: Birthplace (noi_sinh) if documented on unit
    if ((unit.birthPlace || unit.birthCoords) && !explicitUnitLayerSet.has(`${unit.uid}::noi_sinh`)) {
      const birthPrivacy = unit.fieldPrivacy?.birthDate || 'clan_members';
      const canSeeBirth =
        isSelf || canRoleViewByPrivacy(birthPrivacy, canViewPrivateFields, isGuest, isSelf, inSameBranch);
      const bpPreset =
        (unit.birthCoords?.provinceName
          ? inferProvinceFromText(unit.birthCoords.provinceName)
          : undefined) || inferProvinceFromText(unit.birthPlace);

      if (canSeeBirth && (unit.birthCoords || bpPreset) && (!isGuest || unit.husband.dataStatus === 'verified')) {
        const lat = unit.birthCoords?.lat ?? bpPreset!.lat;
        const lng = unit.birthCoords?.lng ?? bpPreset!.lng;
        const provincePreset = bpPreset || findNearestProvince(lat, lng);
        const proj = projectVietnamLatLngToSvg(lat, lng);
        pins.push({
          id: `pin_birth_${unit.uid}`,
          sourceType: 'unit_birthplace',
          layer: 'noi_sinh',
          locationType: 'birthplace',
          title: `Nơi sinh: ${fullName}`,
          subtitle: `${unit.generationLabel} · ${unit.branchName}`,
          branchId: unit.branchId,
          branchScope: unit.branchName,
          generation: unit.generation,
          generationLabel: unit.generationLabel,
          areaLabel: unit.birthPlace || provincePreset.name,
          provinceName: provincePreset.name,
          districtName: unit.birthCoords?.districtName,
          wardName: unit.birthCoords?.wardName,
          regionName: provincePreset.region,
          lat,
          lng,
          x:
            (proj.isOverseasInset && provincePreset.insetX
              ? provincePreset.insetX
              : proj.x) + (unit.birthCoords ? 0 : jitterX),
          y:
            (proj.isOverseasInset && provincePreset.insetY
              ? provincePreset.insetY
              : proj.y) + (unit.birthCoords ? 0 : jitterY),
          isOverseasInset: proj.isOverseasInset,
          verificationStatus: unit.birthCoords ? 'verified' : 'estimated',
          privacy: birthPrivacy,
          precision: unit.birthCoords?.precision || 'province_approx',
          isSamplePlaceholder: false,
          linkedUnitUid: unit.uid,
          linkedPersonName: fullName,
          lastMileDirection: 'Ghi nhận nơi sinh từ hồ sơ thành viên.',
          memberCount: 1,
        });
        ensureProvinceRow(provincePreset).birthplaceCount += 1;
      }
    }

    // Layer 4: Documented Migration History on unit (NEVER inferred if migrationHistory is missing!)
    if (unit.migrationHistory && unit.migrationHistory.length > 0) {
      for (const stage of unit.migrationHistory) {
        const canSeeStage =
          isSelf ||
          canRoleViewByPrivacy(stage.privacy, canViewPrivateFields, isGuest, isSelf, inSameBranch);
        if (!canSeeStage) continue;
        if (isGuest && stage.verificationStatus !== 'verified') continue;

        const fromPreset = inferProvinceFromText(stage.fromArea);
        const toPreset = inferProvinceFromText(stage.toArea || stage.provinceName);
        const fromLat = stage.fromLat ?? fromPreset?.lat;
        const fromLng = stage.fromLng ?? fromPreset?.lng;
        const toLat = stage.toLat ?? toPreset?.lat;
        const toLng = stage.toLng ?? toPreset?.lng;

        if (toLat !== undefined && toLng !== undefined) {
          const toProv = toPreset || findNearestProvince(toLat, toLng);
          const toProj = projectVietnamLatLngToSvg(toLat, toLng);
          const toX = toProj.isOverseasInset && toProv.insetX ? toProv.insetX : toProj.x;
          const toY = toProj.isOverseasInset && toProv.insetY ? toProv.insetY : toProj.y;

          pins.push({
            id: `pin_mig_${unit.uid}_${stage.id}`,
            sourceType: 'unit_migration',
            layer: 'di_cu',
            locationType: 'migration_stop',
            title: `Di cư: ${fullName} → ${stage.toArea}`,
            subtitle: `${unit.generationLabel} · ${stage.periodLabel}`,
            branchId: unit.branchId,
            branchScope: unit.branchName,
            generation: unit.generation,
            generationLabel: unit.generationLabel,
            areaLabel: stage.toArea,
            validFrom: stage.validFrom,
            validTo: stage.validTo,
            provinceName: stage.provinceName || toProv.name,
            regionName: toProv.region,
            lat: toLat,
            lng: toLng,
            x: toX,
            y: toY,
            isOverseasInset: toProj.isOverseasInset,
            verificationStatus: stage.verificationStatus,
            privacy: stage.privacy,
            precision: 'province_approx',
            isSamplePlaceholder: false,
            linkedUnitUid: unit.uid,
            linkedPersonName: fullName,
            lastMileDirection: stage.reason || 'Chặng di cư ghi nhận trong phả ký.',
            sourceEvidence: stage.sourceEvidence,
            migrationPeriod: stage.periodLabel,
            migrationReason: stage.reason,
            fromArea: stage.fromArea,
            memberCount: 1,
          });
          ensureProvinceRow(toProv).migrationCount += 1;

          if (fromLat !== undefined && fromLng !== undefined) {
            const fromProv = fromPreset || findNearestProvince(fromLat, fromLng);
            const fromProj = projectVietnamLatLngToSvg(fromLat, fromLng);
            migrationRoutes.push({
              id: `route_${unit.uid}_${stage.id}`,
              title: `${fullName}: ${stage.fromArea} → ${stage.toArea}`,
              fromArea: stage.fromArea,
              toArea: stage.toArea,
              fromLat,
              fromLng,
              toLat,
              toLng,
              fromX: fromProj.isOverseasInset && fromProv.insetX ? fromProv.insetX : fromProj.x,
              fromY: fromProj.isOverseasInset && fromProv.insetY ? fromProv.insetY : fromProj.y,
              toX,
              toY,
              branchId: unit.branchId,
              branchScope: unit.branchName,
              generation: unit.generation,
              periodLabel: stage.periodLabel,
              validFrom: stage.validFrom,
              validTo: stage.validTo,
              reason: stage.reason,
              sourceEvidence: stage.sourceEvidence,
              verificationStatus: stage.verificationStatus,
              privacy: stage.privacy,
              linkedUnitUid: unit.uid,
              isSamplePlaceholder: false,
            });
          }
        }
      }
    }

    if (!unit.husband.deceased) {
      livingTotal += 1;
      const privacy = unit.fieldPrivacy?.residence || unit.residencePrivacy || 'private';
      const canSeeResidence =
        isSelf || canRoleViewByPrivacy(privacy, canViewPrivateFields, isGuest, isSelf, inSameBranch);

      const hasCoords = Boolean(unit.residenceCoords);
      const inferred =
        (unit.residenceCoords?.provinceName
          ? inferProvinceFromText(unit.residenceCoords.provinceName)
          : undefined) ||
        inferProvinceFromText(unit.residenceArea);

      if (hasCoords || inferred) {
        livingLocated += 1;
        if (!canSeeResidence) {
          livingHiddenPrivate += 1;
        } else {
          let lat = unit.residenceCoords?.lat ?? inferred!.lat;
          let lng = unit.residenceCoords?.lng ?? inferred!.lng;
          let effectivePrecision: LocationPrecision =
            unit.residenceCoords?.precision || 'province_approx';

          if (effectivePrecision === 'exact' && !canViewPrivateFields && !isSelf) {
            const targetPrec: LocationPrecision = isGuest ? 'province_approx' : 'ward_approx';
            const masked = maskCoordsByPrecision(lat, lng, targetPrec);
            lat = masked.lat;
            lng = masked.lng;
            effectivePrecision = targetPrec;
          }

          const provincePreset = inferred || findNearestProvince(lat, lng);
          const proj = projectVietnamLatLngToSvg(lat, lng);
          const resJitterX = hasCoords ? 0 : jitterX;
          const resJitterY = hasCoords ? 0 : jitterY;

          pins.push({
            id: `pin_res_${unit.uid}`,
            sourceType: 'unit_residence',
            layer: 'thanh_vien',
            locationType: 'residence',
            title: fullName,
            subtitle: `${unit.generationLabel} · ${unit.branchName}`,
            branchId: unit.branchId,
            branchScope: unit.branchName,
            generation: unit.generation,
            generationLabel: unit.generationLabel,
            areaLabel:
              !canViewPrivateFields && !isSelf && effectivePrecision !== unit.residenceCoords?.precision
                ? `${provincePreset.name} (Ẩn địa chỉ chi tiết)`
                : unit.residenceArea || provincePreset.name,
            provinceName: provincePreset.name,
            districtName: unit.residenceCoords?.districtName,
            wardName: unit.residenceCoords?.wardName,
            regionName: provincePreset.region,
            lat,
            lng,
            x:
              (proj.isOverseasInset && provincePreset.insetX
                ? provincePreset.insetX
                : proj.x) + resJitterX,
            y:
              (proj.isOverseasInset && provincePreset.insetY
                ? provincePreset.insetY
                : proj.y) + resJitterY,
            isOverseasInset: proj.isOverseasInset,
            verificationStatus: hasCoords ? 'verified' : 'estimated',
            privacy,
            precision: effectivePrecision,
            isSamplePlaceholder: false,
            linkedUnitUid: unit.uid,
            linkedPersonName: fullName,
            lastMileDirection:
              'Hiển thị theo mức độ chia sẻ quyền riêng tư do thành viên/gia đình lựa chọn.',
            memberCount: 1,
          });

          const stat = ensureProvinceRow(provincePreset);
          stat.livingCount += 1;
        }
      } else {
        uncollectedLivingUnits.push(unit);
      }

      // Voluntary workplace (only if explicitly shared beyond private)
      if (unit.workplaceArea || unit.workplaceCoords) {
        const wpPrivacy = unit.workplacePrivacy || 'private';
        const canSeeWp =
          isSelf || canRoleViewByPrivacy(wpPrivacy, canViewPrivateFields, isGuest, isSelf, inSameBranch);
        const wpPreset =
          (unit.workplaceCoords?.provinceName
            ? inferProvinceFromText(unit.workplaceCoords.provinceName)
            : undefined) || inferProvinceFromText(unit.workplaceArea);
        if (canSeeWp && (unit.workplaceCoords || wpPreset)) {
          const lat = unit.workplaceCoords?.lat ?? wpPreset!.lat;
          const lng = unit.workplaceCoords?.lng ?? wpPreset!.lng;
          const provincePreset = wpPreset || findNearestProvince(lat, lng);
          const proj = projectVietnamLatLngToSvg(lat, lng);
          pins.push({
            id: `pin_work_${unit.uid}`,
            sourceType: 'unit_workplace',
            layer: 'thanh_vien',
            locationType: 'workplace',
            title: `Công tác: ${fullName}`,
            subtitle: `${unit.occupation || 'Đơn vị công tác'} · ${unit.branchName}`,
            branchId: unit.branchId,
            branchScope: unit.branchName,
            generation: unit.generation,
            generationLabel: unit.generationLabel,
            areaLabel: unit.workplaceArea || provincePreset.name,
            provinceName: provincePreset.name,
            regionName: provincePreset.region,
            lat,
            lng,
            x:
              (proj.isOverseasInset && provincePreset.insetX
                ? provincePreset.insetX
                : proj.x) + (unit.workplaceCoords ? 0 : jitterX),
            y:
              (proj.isOverseasInset && provincePreset.insetY
                ? provincePreset.insetY
                : proj.y) + (unit.workplaceCoords ? 0 : jitterY),
            isOverseasInset: proj.isOverseasInset,
            verificationStatus: unit.workplaceCoords ? 'verified' : 'estimated',
            privacy: wpPrivacy,
            precision: unit.workplaceCoords?.precision || 'province_approx',
            isSamplePlaceholder: false,
            linkedUnitUid: unit.uid,
            linkedPersonName: fullName,
            lastMileDirection: 'Thông tin khu vực công tác do thành viên tự nguyện cung cấp.',
            memberCount: 1,
          });
        }
      }
    } else {
      gravesTotal += 1;
      const hasGraveCoords = Boolean(unit.graveCoords);
      const inferredGrave =
        (unit.graveCoords?.provinceName
          ? inferProvinceFromText(unit.graveCoords.provinceName)
          : undefined) ||
        inferProvinceFromText(unit.gravesiteNote) ||
        inferProvinceFromText(unit.hometown);

      if (hasGraveCoords || (unit.gravesiteNote && inferredGrave)) {
        gravesLocated += 1;
        const lat = unit.graveCoords?.lat ?? inferredGrave!.lat;
        const lng = unit.graveCoords?.lng ?? inferredGrave!.lng;
        const provincePreset = inferredGrave || findNearestProvince(lat, lng);
        const proj = projectVietnamLatLngToSvg(lat, lng);

        const gJitterX = hasGraveCoords ? 0 : ((hash % 7) - 3) * 3.5;
        const gJitterY = hasGraveCoords ? 0 : (((hash * 5) % 7) - 3) * 3.5;

        pins.push({
          id: `pin_grave_${unit.uid}`,
          sourceType: 'unit_gravesite',
          layer: 'mo_phan',
          locationType: 'gravesite',
          title: `Mộ phần ${fullName}`,
          subtitle: `${unit.generationLabel} · ${unit.branchName}`,
          branchId: unit.branchId,
          branchScope: unit.branchName,
          generation: unit.generation,
          generationLabel: unit.generationLabel,
          areaLabel: unit.gravesiteNote || unit.hometown || provincePreset.name,
          provinceName: provincePreset.name,
          regionName: provincePreset.region,
          lat,
          lng,
          x:
            (proj.isOverseasInset && provincePreset.insetX
              ? provincePreset.insetX
              : proj.x) + gJitterX,
          y:
            (proj.isOverseasInset && provincePreset.insetY
              ? provincePreset.insetY
              : proj.y) + gJitterY,
          isOverseasInset: proj.isOverseasInset,
          verificationStatus:
            hasGraveCoords || unit.gravesiteStatus === 'verified' ? 'verified' : 'estimated',
          privacy: 'clan_members',
          precision: unit.graveCoords?.precision || 'ward_approx',
          isMartyr: unit.isMartyr,
          isSamplePlaceholder: false,
          linkedUnitUid: unit.uid,
          linkedPersonName: fullName,
          cemeteryName: unit.graveCoords?.cemeteryName,
          burialDate: unit.burialDate || unit.lunarDeathDate,
          caretakerName: unit.graveCaretakerName,
          imageUrls: unit.tombstoneImageUrl ? [unit.tombstoneImageUrl] : undefined,
          lastMileDirection:
            unit.gravesiteNote || 'Chưa ghi chi tiết đường vào trong nghĩa trang.',
          memberCount: 1,
          localPlot: {
            zone:
              unit.generation <= 1
                ? 'nghia_trang_mo_to'
                : hash % 2 === 0
                ? 'nghia_trang_khu_a'
                : 'nghia_trang_khu_b',
            gridX: 2 + (hash % 7),
            gridY: 4 + (hash % 3),
            plotCode: unit.graveCoords?.plotCode || `M-${unit.paperId || unit.uid.slice(-3)}`,
          },
        });

        const stat = ensureProvinceRow(provincePreset);
        stat.gravesCount += 1;
      } else {
        uncollectedDeceasedUnits.push(unit);
      }
    }
  }

  const provinceDistribution = Array.from(provinceMap.values()).sort(
    (a, b) =>
      b.livingCount +
      b.birthplaceCount +
      b.gravesCount +
      b.migrationCount +
      b.templeOrOriginCount -
      (a.livingCount +
        a.birthplaceCount +
        a.gravesCount +
        a.migrationCount +
        a.templeOrOriginCount)
  );

  return {
    pins,
    migrationRoutes,
    provinceDistribution,
    uncollectedLivingUnits,
    uncollectedDeceasedUnits,
    totals: {
      livingLocated,
      livingTotal,
      livingHiddenPrivate,
      gravesLocated,
      gravesTotal,
      templesAndOrigins: pins.filter(
        (p) => p.layer === 'tu_duong' || p.layer === 'que_quan'
      ).length,
      hometownsCount: pins.filter((p) => p.layer === 'que_quan').length,
      birthplacesCount: pins.filter((p) => p.layer === 'noi_sinh').length,
      migrationsCount:
        migrationRoutes.length || pins.filter((p) => p.layer === 'di_cu').length,
      workplacesCount: pins.filter((p) => p.sourceType === 'unit_workplace').length,
      pendingReviewCount,
    },
  };
}

export interface QuickLocationSuggestion {
  id: string;
  label: string;
  valueText: string;
  sourceNote: string;
  coords?: GeoPointInfo;
}

export function buildQuickLocationSuggestions(params: {
  fieldKind: 'hometown' | 'birthPlace' | 'residence' | 'gravesite' | 'map_area';
  unit?: ClanUnit;
  allUnits?: ClanUnit[];
  mapLocations?: MapLocationItem[];
}): QuickLocationSuggestion[] {
  const { fieldKind, unit, allUnits = [], mapLocations = [] } = params;
  const suggestions: QuickLocationSuggestion[] = [];
  const seenText = new Set<string>();

  const pushUnique = (item: QuickLocationSuggestion) => {
    const key = item.valueText.trim().toLowerCase();
    if (!key || seenText.has(key)) return;
    seenText.add(key);
    suggestions.push(item);
  };

  // 1. Contextual suggestion from direct parent
  if (unit?.parentUid) {
    const parent = allUnits.find((u) => u.uid === unit.parentUid);
    if (parent) {
      const parentName = formatPersonDisplayName(parent.husband.title, parent.husband.name);
      if (fieldKind === 'hometown' && parent.hometown) {
        const pPreset = inferProvinceFromText(parent.hometown);
        pushUnique({
          id: 'parent_hometown',
          label: `Theo quê Cha (${parentName})`,
          valueText: parent.hometown,
          sourceNote: 'Kế thừa trực hệ từ Cha',
          coords: pPreset
            ? { lat: pPreset.lat, lng: pPreset.lng, precision: 'province_approx', provinceName: pPreset.name }
            : undefined,
        });
      }
      if (fieldKind === 'residence' && parent.residenceArea) {
        pushUnique({
          id: 'parent_residence',
          label: `Theo khu vực của Cha (${parentName})`,
          valueText: parent.residenceArea,
          sourceNote: 'Khu vực cư trú từ hồ sơ Cha',
          coords: parent.residenceCoords,
        });
      }
      if (fieldKind === 'gravesite' && parent.gravesiteNote) {
        pushUnique({
          id: 'parent_grave',
          label: `Cùng nghĩa trang Cha (${parentName})`,
          valueText: parent.gravesiteNote,
          sourceNote: 'Nghĩa trang / khu mộ thân phụ',
          coords: parent.graveCoords,
        });
      }
    }
  }

  // 2. Saved clan map locations (Nhà thờ Tổ, Khu mộ tổ, điểm đã ghim)
  for (const loc of mapLocations) {
    const relevant =
      fieldKind === 'map_area' ||
      (fieldKind === 'gravesite' && (loc.layer === 'mo_phan' || loc.layer === 'tu_duong')) ||
      ((fieldKind === 'hometown' || fieldKind === 'birthPlace') &&
        (loc.layer === 'que_quan' || loc.layer === 'tu_duong')) ||
      (fieldKind === 'residence' && loc.layer === 'thanh_vien');

    if (!relevant) continue;
    const textVal =
      loc.layer === 'mo_phan'
        ? `${loc.title} — ${loc.areaLabel}`
        : loc.provinceName || loc.areaLabel;
    pushUnique({
      id: `loc_${loc.id}`,
      label: loc.title,
      valueText: textVal,
      sourceNote: loc.isSamplePlaceholder ? 'Điểm mẫu trên Bản đồ dòng họ' : 'Điểm đã lưu trên Bản đồ dòng họ',
      coords:
        loc.lat !== undefined && loc.lng !== undefined
          ? {
              lat: loc.lat,
              lng: loc.lng,
              precision: loc.precision || 'province_approx',
              provinceName: loc.provinceName,
            }
          : undefined,
    });
  }

  // 3. Common clan & Vietnam provinces presets
  const topPresets =
    fieldKind === 'gravesite'
      ? [
          {
            id: 'grave_que_a',
            label: 'Nghĩa trang Quê nhà · Khu A (Thái Bình)',
            valueText: 'Nghĩa trang Quê nhà, Khu A — Thái Bình',
            sourceNote: 'Mẫu nghĩa trang dòng họ miền Bắc',
            preset: VIETNAM_PROVINCE_COORDS[0],
          },
          {
            id: 'grave_que_b',
            label: 'Nghĩa trang Quê nhà · Khu B (Nam Định)',
            valueText: 'Nghĩa trang Quê nhà, Khu B — Nam Định',
            sourceNote: 'Mẫu nghĩa trang dòng họ miền Bắc',
            preset: VIETNAM_PROVINCE_COORDS[1],
          },
        ]
      : [];

  for (const g of topPresets) {
    pushUnique({
      id: g.id,
      label: g.label,
      valueText: g.valueText,
      sourceNote: g.sourceNote,
      coords: {
        lat: g.preset.lat,
        lng: g.preset.lng,
        precision: 'ward_approx',
        provinceName: g.preset.name,
      },
    });
  }

  for (const p of VIETNAM_PROVINCE_COORDS.slice(0, 8)) {
    pushUnique({
      id: `prov_${p.id}`,
      label: `${p.name} (${p.region})`,
      valueText: p.name,
      sourceNote: 'Điền nhanh tỉnh/thành + tọa độ trung tâm',
      coords: {
        lat: p.lat,
        lng: p.lng,
        precision: 'province_approx',
        provinceName: p.name,
      },
    });
  }

  return suggestions;
}

function geoCoordsToSvgPath(coords: Array<[number, number]>, close = true): string {
  if (coords.length === 0) return '';
  const cmds = coords.map(([lat, lng], idx) => {
    const { x, y } = projectVietnamLatLngToSvg(lat, lng);
    return `${idx === 0 ? 'M' : 'L'} ${x} ${y}`;
  });
  if (close) cmds.push('Z');
  return cmds.join(' ');
}

// High-detail geographic outline of Vietnam mainland computed directly from real [lat, lng] coordinates
// Coastline (Móng Cái -> Cà Mau -> Hà Tiên) + Western/Northern land borders (A Pa Chải -> Lũng Cú -> Móng Cái)
const VIETNAM_MAINLAND_GEO_COORDS: Array<[number, number]> = [
  // Northeast & Red River Delta Coast
  [21.49, 108.05],
  [21.45, 107.92],
  [21.32, 107.60],
  [21.12, 107.42],
  [20.96, 107.09],
  [20.86, 106.82],
  [20.68, 106.80],
  [20.53, 106.60],
  [20.28, 106.56],
  [20.02, 106.15],
  // North Central Coast
  [19.74, 105.91],
  [19.34, 105.80],
  [18.96, 105.66],
  [18.80, 105.72],
  [18.67, 105.79],
  [18.28, 106.11],
  [18.02, 106.45],
  [17.70, 106.50],
  [17.48, 106.62],
  [17.12, 107.06],
  [16.82, 107.25],
  [16.57, 107.64],
  [16.25, 108.08],
  // South Central Coast
  [16.12, 108.31],
  [15.88, 108.39],
  [15.42, 108.80],
  [14.90, 108.95],
  [14.66, 109.07],
  [14.12, 109.20],
  [13.76, 109.24],
  [13.45, 109.24],
  [13.09, 109.33],
  [12.89, 109.46], // Mũi Điện (Extreme East mainland)
  [12.66, 109.40],
  [12.24, 109.21],
  [11.88, 109.22],
  [11.55, 109.08],
  [11.37, 109.02], // Mũi Dinh
  [11.24, 108.76],
  [10.93, 108.29], // Mũi Né
  [10.91, 108.10],
  [10.70, 107.99],
  [10.65, 107.76],
  [10.46, 107.44],
  [10.32, 107.08], // Vũng Tàu
  // Mekong Delta Coast
  [10.40, 106.95],
  [10.26, 106.79],
  [9.92, 106.65],
  [9.62, 106.56],
  [9.48, 106.22],
  [9.18, 105.78],
  [9.02, 105.42],
  [8.68, 105.05],
  [8.58, 104.73], // Đất Mũi Cà Mau (Extreme South mainland)
  [8.88, 104.78],
  [9.30, 104.84],
  [9.62, 105.00],
  [10.01, 105.08],
  [10.17, 104.86],
  [10.38, 104.48], // Hà Tiên
  // Western Land Border (South to North)
  [10.69, 105.05],
  [10.89, 105.33],
  [10.82, 105.94],
  [11.10, 105.84],
  [11.42, 105.99],
  [11.68, 106.42],
  [11.95, 106.68],
  [12.35, 107.38],
  [12.78, 107.55],
  [13.38, 107.58],
  [13.78, 107.48],
  [14.32, 107.52],
  [14.68, 107.56], // Ngã ba Đông Dương
  [15.42, 107.42],
  [15.88, 107.30],
  [16.22, 107.22],
  [16.62, 106.60],
  [17.18, 106.22],
  [17.68, 105.78],
  [18.38, 105.16],
  [18.92, 104.76],
  [19.45, 104.10],
  [19.72, 104.75],
  [20.22, 104.62],
  [20.52, 104.45],
  [20.92, 104.15],
  [21.15, 103.52],
  [21.38, 103.00],
  [21.92, 102.62],
  [22.40, 102.15], // A Pa Chải (Extreme West)
  // Northern Land Border (West to East)
  [22.65, 102.60],
  [22.72, 103.32],
  [22.52, 103.95],
  [22.76, 104.26],
  [22.84, 104.46],
  [23.14, 104.95],
  [23.37, 105.32], // Lũng Cú (Extreme North)
  [23.16, 105.48],
  [22.98, 105.70],
  [22.98, 106.06],
  [22.85, 106.72],
  [22.25, 106.56],
  [21.95, 106.70],
  [21.74, 106.95],
  [21.54, 107.18],
  [21.56, 107.48],
  [21.52, 107.82],
];

export const VIETNAM_MAINLAND_SVG_PATH = geoCoordsToSvgPath(VIETNAM_MAINLAND_GEO_COORDS, true);

export interface VietnamIslandShape {
  id: string;
  name: string;
  path?: string;
  cx?: number;
  cy?: number;
  r?: number;
  labelDx?: number;
  labelDy?: number;
}

export const VIETNAM_COASTAL_ISLANDS: VietnamIslandShape[] = [
  {
    id: 'cat_ba',
    name: 'Cát Bà',
    path: geoCoordsToSvgPath(
      [
        [20.84, 106.94],
        [20.83, 107.10],
        [20.72, 107.09],
        [20.73, 106.95],
      ],
      true
    ),
  },
  {
    id: 'van_don_co_to',
    name: 'Vân Đồn / Cô Tô',
    path: geoCoordsToSvgPath(
      [
        [21.18, 107.44],
        [21.12, 107.60],
        [21.00, 107.56],
        [21.05, 107.42],
      ],
      true
    ),
  },
  {
    id: 'co_to',
    name: 'Cô Tô',
    ...(() => {
      const p = projectVietnamLatLngToSvg(20.98, 107.77);
      return { cx: p.x, cy: p.y, r: 2.2 };
    })(),
  },
  {
    id: 'bach_long_vi',
    name: 'Bạch Long Vĩ',
    ...(() => {
      const p = projectVietnamLatLngToSvg(20.13, 107.73);
      return { cx: p.x, cy: p.y, r: 2.4, labelDx: 6, labelDy: 3 };
    })(),
  },
  {
    id: 'con_co',
    name: 'Cồn Cỏ',
    ...(() => {
      const p = projectVietnamLatLngToSvg(17.16, 107.34);
      return { cx: p.x, cy: p.y, r: 2.0 };
    })(),
  },
  {
    id: 'ly_son',
    name: 'Lý Sơn',
    ...(() => {
      const p = projectVietnamLatLngToSvg(15.38, 109.12);
      return { cx: p.x, cy: p.y, r: 2.3, labelDx: 5, labelDy: 3 };
    })(),
  },
  {
    id: 'phu_quy',
    name: 'Phú Quý',
    ...(() => {
      const p = projectVietnamLatLngToSvg(10.52, 108.94);
      return { cx: p.x, cy: p.y, r: 2.4, labelDx: 6, labelDy: 3 };
    })(),
  },
  {
    id: 'con_dao',
    name: 'Côn Đảo',
    path: geoCoordsToSvgPath(
      [
        [8.75, 106.58],
        [8.72, 106.67],
        [8.63, 106.64],
        [8.65, 106.55],
      ],
      true
    ),
    ...(() => {
      const p = projectVietnamLatLngToSvg(8.68, 106.61);
      return { cx: p.x, cy: p.y, labelDx: 7, labelDy: 3 };
    })(),
  },
  {
    id: 'phu_quoc',
    name: 'Phú Quốc',
    path: geoCoordsToSvgPath(
      [
        [10.45, 103.88],
        [10.43, 104.06],
        [10.14, 104.05],
        [10.00, 104.00],
        [10.16, 103.93],
        [10.35, 103.84],
      ],
      true
    ),
    ...(() => {
      const p = projectVietnamLatLngToSvg(10.22, 103.96);
      return { cx: p.x, cy: p.y, labelDx: -48, labelDy: 3 };
    })(),
  },
  {
    id: 'tho_chu',
    name: 'Thổ Chu',
    ...(() => {
      const p = projectVietnamLatLngToSvg(9.29, 103.47);
      return { cx: p.x, cy: p.y, r: 2.1 };
    })(),
  },
];

export interface ArchipelagoRenderData {
  id: 'hoang_sa' | 'truong_sa';
  title: string;
  subtitle: string;
  boundaryPath: string;
  labelX: number;
  labelY: number;
  islands: Array<{
    name: string;
    lat: number;
    lng: number;
    x: number;
    y: number;
    r: number;
    showName?: boolean;
  }>;
}

export const HOANG_SA_BOUNDARY_COORDS: Array<[number, number]> = [
  [17.25, 111.0],
  [17.25, 113.05],
  [15.6, 113.05],
  [15.6, 111.0],
];

export const TRUONG_SA_BOUNDARY_COORDS: Array<[number, number]> = [
  [11.78, 113.85],
  [11.78, 115.4],
  [10.25, 116.25],
  [7.45, 114.95],
  [7.45, 111.35],
  [9.4, 111.35],
];

export const HOANG_SA_ARCHIPELAGO: ArchipelagoRenderData = {
  id: 'hoang_sa',
  title: 'Quần đảo Hoàng Sa',
  subtitle: '(TP. Đà Nẵng · Việt Nam)',
  boundaryPath: geoCoordsToSvgPath(HOANG_SA_BOUNDARY_COORDS, true),
  ...(() => {
    const lbl = projectVietnamLatLngToSvg(17.42, 112.02);
    return { labelX: lbl.x, labelY: lbl.y };
  })(),
  islands: [
    { name: 'Đá Bắc', lat: 17.09, lng: 111.50, r: 2.0 },
    { name: 'Đảo Cây', lat: 16.98, lng: 112.27, r: 2.3 },
    { name: 'Đảo Phú Lâm', lat: 16.83, lng: 112.34, r: 3.1, showName: true },
    { name: 'Đảo Linh Côn', lat: 16.66, lng: 112.74, r: 2.4 },
    { name: 'Đảo Hoàng Sa', lat: 16.53, lng: 111.61, r: 3.1, showName: true },
    { name: 'Đảo Hữu Nhật', lat: 16.51, lng: 111.58, r: 2.0 },
    { name: 'Đảo Quang Ảnh', lat: 16.45, lng: 111.71, r: 2.2 },
    { name: 'Đảo Duy Mộng', lat: 16.46, lng: 111.74, r: 2.0 },
    { name: 'Đảo Bạch Quy', lat: 16.05, lng: 112.56, r: 2.2 },
    { name: 'Đảo Tri Tôn', lat: 15.78, lng: 111.20, r: 2.6, showName: true },
  ].map((isl) => {
    const p = projectVietnamLatLngToSvg(isl.lat, isl.lng);
    return { ...isl, x: p.x, y: p.y };
  }),
};

export const TRUONG_SA_ARCHIPELAGO: ArchipelagoRenderData = {
  id: 'truong_sa',
  title: 'Quần đảo Trường Sa',
  subtitle: '(Tỉnh Khánh Hòa · Việt Nam)',
  boundaryPath: geoCoordsToSvgPath(TRUONG_SA_BOUNDARY_COORDS, true),
  ...(() => {
    const lbl = projectVietnamLatLngToSvg(12.12, 113.75);
    return { labelX: lbl.x, labelY: lbl.y };
  })(),
  islands: [
    { name: 'Song Tử Tây', lat: 11.43, lng: 114.33, r: 2.8, showName: true },
    { name: 'Thị Tứ', lat: 11.05, lng: 114.28, r: 2.4 },
    { name: 'Loại Ta', lat: 10.67, lng: 114.42, r: 2.2 },
    { name: 'Sơn Ca', lat: 10.38, lng: 114.48, r: 2.4 },
    { name: 'Nam Yết', lat: 10.18, lng: 114.36, r: 2.7, showName: true },
    { name: 'Sinh Tồn', lat: 9.88, lng: 114.33, r: 2.7, showName: true },
    { name: 'Phan Vinh', lat: 8.97, lng: 113.68, r: 2.4 },
    { name: 'Tiên Nữ', lat: 8.85, lng: 114.65, r: 2.5 },
    { name: 'Trường Sa Lớn', lat: 8.64, lng: 111.92, r: 3.1, showName: true },
    { name: 'Đá Lát', lat: 8.67, lng: 111.67, r: 2.1 },
    { name: 'Thuyền Chài', lat: 8.12, lng: 113.38, r: 2.3 },
    { name: 'An Bang', lat: 7.89, lng: 112.92, r: 2.6, showName: true },
  ].map((isl) => {
    const p = projectVietnamLatLngToSvg(isl.lat, isl.lng);
    return { ...isl, x: p.x, y: p.y };
  }),
};

export const RED_RIVER_DELTA_GUIDE_PATH = geoCoordsToSvgPath(
  [
    [22.50, 103.97],
    [21.70, 104.88],
    [21.31, 105.41],
    [21.03, 105.87],
    [20.66, 106.10],
    [20.28, 106.54],
  ],
  false
);

export const CENTRAL_HIGHLANDS_GUIDE_PATH = geoCoordsToSvgPath(
  [
    [14.35, 107.98],
    [13.98, 108.00],
    [12.67, 108.05],
    [11.94, 108.45],
  ],
  false
);

export const MEKONG_DELTA_GUIDE_PATH = geoCoordsToSvgPath(
  [
    [10.80, 105.24],
    [10.46, 105.63],
    [10.25, 105.97],
    [9.95, 106.65],
  ],
  false
);

export const MEKONG_HAU_GUIDE_PATH = geoCoordsToSvgPath(
  [
    [10.70, 105.12],
    [10.38, 105.44],
    [10.04, 105.78],
    [9.48, 106.22],
  ],
  false
);

