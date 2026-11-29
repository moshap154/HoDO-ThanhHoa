import React, { useMemo, useState } from 'react';
import {
  Check,
  Compass,
  Crosshair,
  MapPin,
  Navigation,
  Search,
  X,
} from 'lucide-react';
import type {
  ClanUnit,
  GeoPointInfo,
  LocationPrecision,
  MapLocationItem,
} from '../types/genealogy';
import {
  buildQuickLocationSuggestions,
  findNearestProvince,
  maskCoordsByPrecision,
  PRECISION_LABELS,
  VIETNAM_PROVINCE_COORDS,
} from '../utils/clanMapUtils';
import { removeVietnameseTones } from '../utils/genealogyParser';

interface LocationQuickPickerProps {
  fieldKind: 'hometown' | 'birthPlace' | 'residence' | 'gravesite' | 'map_area';
  unit?: ClanUnit;
  allUnits?: ClanUnit[];
  mapLocations?: MapLocationItem[];
  onApply: (valueText: string, coords?: GeoPointInfo) => void;
  onOpenOnMap?: () => void;
  buttonLabel?: string;
  testId?: string;
}

export const LocationQuickPicker: React.FC<LocationQuickPickerProps> = ({
  fieldKind,
  unit,
  allUnits = [],
  mapLocations = [],
  onApply,
  onOpenOnMap,
  buttonLabel = 'Lấy nhanh',
  testId,
}) => {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [precision, setPrecision] = useState<LocationPrecision>(
    fieldKind === 'gravesite' ? 'ward_approx' : 'province_approx'
  );
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoStatus, setGeoStatus] = useState<string>('');

  const suggestions = useMemo(
    () =>
      buildQuickLocationSuggestions({
        fieldKind,
        unit,
        allUnits,
        mapLocations,
      }),
    [fieldKind, unit, allUnits, mapLocations]
  );

  const filteredProvinces = useMemo(() => {
    const q = removeVietnameseTones(searchTerm);
    if (!q) return VIETNAM_PROVINCE_COORDS;
    return VIETNAM_PROVINCE_COORDS.filter(
      (p) =>
        removeVietnameseTones(p.name).includes(q) ||
        removeVietnameseTones(p.region).includes(q) ||
        p.aliases.some((a) => a.includes(q))
    );
  }, [searchTerm]);

  const handleUseBrowserGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoStatus('Trình duyệt hiện tại không hỗ trợ định vị GPS.');
      return;
    }
    setGeoLoading(true);
    setGeoStatus('Đang xin quyền vị trí từ thiết bị...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const rawLat = pos.coords.latitude;
        const rawLng = pos.coords.longitude;
        const nearest = findNearestProvince(rawLat, rawLng);
        const masked = maskCoordsByPrecision(rawLat, rawLng, precision);
        const label =
          precision === 'province_approx'
            ? `${nearest.name} (lấy nhanh từ GPS cấp Tỉnh/Thành)`
            : precision === 'ward_approx'
            ? `Khu vực gần ${nearest.name} (${masked.lat}, ${masked.lng})`
            : `${nearest.name} (${masked.lat}, ${masked.lng})`;

        onApply(label, {
          lat: masked.lat,
          lng: masked.lng,
          precision,
          provinceName: nearest.name,
          updatedAt: new Date().toISOString(),
        });
        setGeoLoading(false);
        setGeoStatus(`Đã điền nhanh theo vị trí thiết bị (${masked.precisionLabel}).`);
        setOpen(false);
      },
      (err) => {
        setGeoLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoStatus('Bạn đã từ chối quyền định vị. Vui lòng chọn nhanh từ danh sách bên dưới.');
        } else {
          setGeoStatus('Không lấy được tín hiệu GPS thiết bị. Hãy chọn tỉnh/thành hoặc điểm bản đồ bên dưới.');
        }
      },
      { enableHighAccuracy: precision === 'exact', timeout: 7000 }
    );
  };

  return (
    <div className="relative inline-flex shrink-0">
      <button
        type="button"
        data-testid={testId}
        aria-expanded={open}
        onClick={() => {
          setOpen((v) => !v);
          setGeoStatus('');
        }}
        className="px-2.5 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-[#F3EFE6] dark:bg-stone-800 hover:bg-stone-200/80 dark:hover:bg-stone-700 text-stone-900 dark:text-stone-100 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[38px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#991B1B]"
        title="Lấy nhanh địa điểm từ hồ sơ gia đình, Bản đồ dòng họ, tỉnh/thành hoặc GPS thiết bị"
      >
        <Crosshair className="w-3.5 h-3.5 text-[#991B1B] dark:text-red-400 shrink-0" aria-hidden="true" />
        <span>{buttonLabel}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Lấy thông tin địa điểm nhanh"
          className="absolute right-0 top-full mt-1.5 z-50 w-[330px] sm:w-[370px] rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1C1917] shadow-xl p-3.5 space-y-3 text-xs text-stone-900 dark:text-stone-100"
        >
          <div className="flex items-center justify-between gap-2 border-b border-stone-200 dark:border-stone-800 pb-2">
            <div className="font-semibold flex items-center gap-1.5 text-stone-950 dark:text-stone-50">
              <Compass className="w-3.5 h-3.5 text-[#991B1B] dark:text-red-400" aria-hidden="true" />
              <span>Lấy thông tin địa điểm nhanh</span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng bảng lấy thông tin nhanh"
              className="p-1 rounded hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-500"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 1. Browser GPS + Privacy Precision */}
          <div className="p-2.5 rounded-md border border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-stone-900/70 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-stone-800 dark:text-stone-200">
                Vị trí thiết bị (theo yêu cầu)
              </span>
              <button
                type="button"
                disabled={geoLoading}
                onClick={handleUseBrowserGps}
                className="px-2.5 py-1.5 rounded bg-[#991B1B] hover:bg-[#7F1D1D] text-white font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <Navigation className="w-3 h-3" aria-hidden="true" />
                <span>{geoLoading ? 'Đang lấy...' : 'Lấy GPS hiện tại'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-[11px] text-stone-500 dark:text-stone-400 shrink-0">
                Mức hiển thị:
              </label>
              <select
                value={precision}
                onChange={(e) => setPrecision(e.target.value as LocationPrecision)}
                className="flex-1 px-2 py-1 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-[11px]"
              >
                <option value="province_approx">{PRECISION_LABELS.province_approx}</option>
                <option value="ward_approx">{PRECISION_LABELS.ward_approx}</option>
                <option value="exact">{PRECISION_LABELS.exact}</option>
              </select>
            </div>

            {geoStatus && (
              <div className="text-[11px] text-amber-800 dark:text-amber-300 leading-snug">
                {geoStatus}
              </div>
            )}
          </div>

          {/* 2. Family & Saved Clan Map Landmarks */}
          {suggestions.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
                Gợi ý từ gia đình &amp; Bản đồ dòng họ
              </div>
              <div className="max-h-36 overflow-y-auto space-y-1 pr-0.5">
                {suggestions.slice(0, 6).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      onApply(s.valueText, s.coords);
                      setOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded border border-stone-200 dark:border-stone-800 hover:border-[#991B1B] dark:hover:border-red-500 hover:bg-[#F3EFE6]/60 dark:hover:bg-stone-800/70 transition-colors flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-stone-900 dark:text-stone-100 truncate">
                        {s.label}
                      </div>
                      <div className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                        {s.valueText}
                      </div>
                    </div>
                    <Check className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 3. Quick Province / Region Search */}
          <div className="space-y-1.5">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tìm tỉnh/thành (VD: Thái Bình, Hà Nội, Nhật Bản)..."
                className="w-full pl-8 pr-2.5 py-1.5 rounded border border-stone-300 dark:border-stone-700 bg-transparent text-xs"
              />
            </div>

            <div className="max-h-32 overflow-y-auto flex flex-wrap gap-1.5 pt-0.5">
              {filteredProvinces.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onApply(p.name, {
                      lat: p.lat,
                      lng: p.lng,
                      precision: 'province_approx',
                      provinceName: p.name,
                      updatedAt: new Date().toISOString(),
                    });
                    setOpen(false);
                  }}
                  className="px-2 py-1 rounded border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-900 hover:border-[#991B1B] hover:text-[#991B1B] dark:hover:text-red-400 text-[11px] font-medium whitespace-nowrap"
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          {onOpenOnMap && (
            <div className="pt-2 border-t border-stone-200 dark:border-stone-800 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenOnMap();
                }}
                className="text-[11px] font-medium text-[#991B1B] dark:text-red-400 hover:underline inline-flex items-center gap-1"
              >
                <MapPin className="w-3 h-3" aria-hidden="true" />
                <span>Mở Bản đồ số Dòng họ để chấm điểm</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
