import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  APILoadingStatus,
  InfoWindow,
  Map as GoogleMap,
  type MapMouseEvent,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  ExternalLink,
  Layers,
  Maximize2,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import type { ClanMapPin, MigrationRouteSegment } from '../utils/clanMapUtils';
import { GEO_LAYER_META, PRECISION_LABELS } from '../utils/clanMapUtils';
import {
  buildArchipelagoBoundaries,
  buildCurvedMigrationPath,
  computeBoundsForPins,
  getConfiguredGoogleMapsApiKey,
  getLayerPinVisual,
  GOOGLE_MAP_TYPE_OPTIONS,
  GOOGLE_MAPS_ATTRIBUTION_ID,
  GOOGLE_MAPS_DEFAULT_CENTER,
  GOOGLE_MAPS_DEFAULT_MAP_ID,
  GOOGLE_MAPS_DEFAULT_ZOOM,
  GOOGLE_MAPS_DEMO_KEY_URL,
  GOOGLE_MAPS_PROHIBITED_TERRITORIES_URL,
  type GoogleMapTypeOption,
  isValidLatLng,
} from '../utils/googleMapsConfig';

export interface GoogleMapsInteractiveCanvasProps {
  pins: ClanMapPin[];
  routes: MigrationRouteSegment[];
  selectedPin?: ClanMapPin;
  selectedRoute?: MigrationRouteSegment;
  isOffline?: boolean;
  pickOnMapMode: boolean;
  reducedMotion?: boolean;
  onSelectPin: (pin: ClanMapPin) => void;
  onSelectRoute: (route: MigrationRouteSegment) => void;
  onPickCoordinates: (lat: number, lng: number) => void;
  onSwitchToSvg?: () => void;
  /** Accurate built-in Vietnam 5-layer SVG map (with Hoàng Sa & Trường Sa) used whenever Google Maps is unavailable. */
  fallbackRender: React.ReactNode;
}

/**
 * Renders dashed sovereignty boundary polygons for Hoàng Sa and Trường Sa using
 * imperative google.maps.Polygon refs (no legacy markers).
 */
const SovereigntyPolygonLayer: React.FC = () => {
  const map = useMap();
  const polygonsRef = useRef<google.maps.Polygon[]>([]);
  const archipelagos = useMemo(() => buildArchipelagoBoundaries(), []);

  useEffect(() => {
    if (!map || typeof google === 'undefined' || !google.maps?.Polygon) return;

    polygonsRef.current.forEach((poly) => poly.setMap(null));
    polygonsRef.current = [];

    const dashLineSymbol: google.maps.Symbol = {
      path: 'M 0,-1 0,1',
      strokeOpacity: 0.72,
      strokeColor: '#991B1B',
      scale: 2.2,
    };

    for (const arch of archipelagos) {
      const poly = new google.maps.Polygon({
        paths: arch.path,
        strokeColor: '#991B1B',
        strokeOpacity: 0,
        strokeWeight: 1.5,
        fillColor: '#BAE6FD',
        fillOpacity: 0.14,
        clickable: false,
        icons: [
          {
            icon: dashLineSymbol,
            offset: '0',
            repeat: '12px',
          },
        ],
      });
      poly.setMap(map);
      polygonsRef.current.push(poly);
    }

    return () => {
      polygonsRef.current.forEach((poly) => poly.setMap(null));
      polygonsRef.current = [];
    };
  }, [map, archipelagos]);

  return null;
};

/**
 * Renders curved historical migration routes (Layer 4) as imperative
 * google.maps.Polyline instances with forward arrow symbols.
 */
const MigrationRoutesPolylineLayer: React.FC<{
  routes: MigrationRouteSegment[];
  selectedRouteId?: string;
  onSelectRoute: (route: MigrationRouteSegment) => void;
}> = ({ routes, selectedRouteId, onSelectRoute }) => {
  const map = useMap();
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const onSelectRouteRef = useRef(onSelectRoute);
  onSelectRouteRef.current = onSelectRoute;

  const routeSignature = useMemo(
    () =>
      routes
        .map(
          (r) =>
            `${r.id}:${r.fromLat.toFixed(4)},${r.fromLng.toFixed(4)}->${r.toLat.toFixed(4)},${r.toLng.toFixed(4)}:${r.id === selectedRouteId ? 1 : 0}`
        )
        .join('|'),
    [routes, selectedRouteId]
  );

  useEffect(() => {
    if (!map || typeof google === 'undefined' || !google.maps?.Polyline) return;

    polylinesRef.current.forEach((pl) => pl.setMap(null));
    polylinesRef.current = [];

    for (const route of routes) {
      if (
        !isValidLatLng(route.fromLat, route.fromLng) ||
        !isValidLatLng(route.toLat, route.toLng)
      ) {
        continue;
      }

      const isSelected = route.id === selectedRouteId;
      const path = buildCurvedMigrationPath(
        { lat: route.fromLat, lng: route.fromLng },
        { lat: route.toLat, lng: route.toLng },
        18
      );

      const line = new google.maps.Polyline({
        path,
        geodesic: false,
        strokeColor: isSelected ? '#5B21B6' : '#7C3AED',
        strokeOpacity: 0,
        strokeWeight: isSelected ? 3.5 : 2.5,
        clickable: true,
        zIndex: isSelected ? 40 : 20,
        icons: [
          {
            icon: {
              path: 'M 0,-1 0,1',
              strokeOpacity: isSelected ? 0.95 : 0.78,
              strokeColor: isSelected ? '#5B21B6' : '#7C3AED',
              scale: isSelected ? 3 : 2.4,
            },
            offset: '0',
            repeat: '11px',
          },
          {
            icon: {
              path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
              scale: isSelected ? 4.2 : 3.4,
              strokeColor: isSelected ? '#5B21B6' : '#7C3AED',
              fillColor: '#7C3AED',
              fillOpacity: 1,
            },
            offset: '100%',
          },
        ],
      });

      line.addListener('click', () => {
        onSelectRouteRef.current(route);
      });
      line.setMap(map);
      polylinesRef.current.push(line);
    }

    return () => {
      polylinesRef.current.forEach((pl) => pl.setMap(null));
      polylinesRef.current = [];
    };
    // Depend only on primitive signature and map instance to prevent redundant redraws.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, routeSignature]);

  return null;
};

/**
 * Single AdvancedMarker with optional anchored InfoWindow.
 */
const ClanAdvancedMarker: React.FC<{
  pin: ClanMapPin;
  isSelected: boolean;
  isInfoOpen: boolean;
  onSelect: (pin: ClanMapPin) => void;
  onCloseInfo: () => void;
}> = ({ pin, isSelected, isInfoOpen, onSelect, onCloseInfo }) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const visual = getLayerPinVisual(pin.layer, pin.locationType, pin.isMartyr);
  const meta = GEO_LAYER_META[pin.layer];

  const shapeClass =
    visual.shape === 'square'
      ? 'rounded-[4px]'
      : visual.shape === 'diamond'
      ? 'rotate-45 rounded-[2px]'
      : visual.shape === 'triangle'
      ? 'rounded-[4px]'
      : 'rounded-full';

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: pin.lat, lng: pin.lng }}
        title={`${pin.title} — ${meta.shortLabelVi}`}
        zIndex={isSelected ? 100 : pin.layer === 'tu_duong' ? 80 : 50}
        onClick={() => onSelect(pin)}
      >
        <div
          data-testid={`gmap-pin-${pin.id}`}
          aria-label={`${pin.title} (${visual.ariaLabel})`}
          className={`flex items-center justify-center border-2 border-white shadow-md transition-transform cursor-pointer select-none ${shapeClass} ${
            isSelected ? 'w-8 h-8 ring-2 ring-amber-400 scale-110' : 'w-6 h-6 hover:scale-110'
          }`}
          style={{ backgroundColor: visual.colorHex }}
        >
          <span
            className={`text-[10px] font-bold text-white leading-none ${
              visual.shape === 'diamond' ? '-rotate-45' : ''
            }`}
          >
            {visual.shortGlyph}
          </span>
        </div>
      </AdvancedMarker>

      {isInfoOpen && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={onCloseInfo}>
          <div className="p-0.5 text-stone-900 text-xs space-y-1 max-w-[235px]">
            <div className="flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-xs shrink-0"
                style={{ backgroundColor: meta.colorHex }}
              />
              <span className="text-[10px] font-semibold uppercase tracking-wide text-stone-500">
                {meta.shortLabelVi}
              </span>
            </div>
            <div className="font-semibold text-[13px] leading-snug text-stone-950">
              {pin.title}
            </div>
            <div className="text-[11px] text-stone-600">{pin.areaLabel}</div>
            {pin.generationLabel && (
              <div className="text-[11px] text-stone-500">
                {pin.generationLabel} · {pin.branchScope}
              </div>
            )}
            <div className="text-[10px] text-stone-500 pt-1 border-t border-stone-200 flex items-center justify-between gap-2">
              <span>{PRECISION_LABELS[pin.precision]}</span>
              <span className="font-mono">
                {pin.lat.toFixed(3)}, {pin.lng.toFixed(3)}
              </span>
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

/**
 * Monitors @vis.gl/react-google-maps loading status inside <APIProvider> and
 * bubbles failure states so the outer shell cleanly renders the built-in SVG map.
 */
const ApiLoadStatusWatcher: React.FC<{ onFatalError: () => void }> = ({ onFatalError }) => {
  const status = useApiLoadingStatus();
  const notifiedRef = useRef(false);

  useEffect(() => {
    if (
      !notifiedRef.current &&
      (status === APILoadingStatus.AUTH_FAILURE || status === APILoadingStatus.FAILED)
    ) {
      notifiedRef.current = true;
      onFatalError();
    }
  }, [status, onFatalError]);

  return null;
};

/**
 * Floating camera controls inside <APIProvider> that use useMap() safely.
 */
const FloatingMapControls: React.FC<{
  pins: ClanMapPin[];
  mapTypeId: GoogleMapTypeOption;
  onChangeMapType: (type: GoogleMapTypeOption) => void;
  onSwitchToSvg?: () => void;
}> = ({ pins, mapTypeId, onChangeMapType, onSwitchToSvg }) => {
  const map = useMap();

  const handleResetVietnam = useCallback(() => {
    if (!map) return;
    map.setCenter(GOOGLE_MAPS_DEFAULT_CENTER);
    map.setZoom(GOOGLE_MAPS_DEFAULT_ZOOM);
  }, [map]);

  const handleFitFiltered = useCallback(() => {
    if (!map) return;
    const bounds = computeBoundsForPins(pins, false);
    if (!bounds) {
      handleResetVietnam();
      return;
    }
    map.fitBounds(bounds, 48);
  }, [map, pins, handleResetVietnam]);

  return (
    <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
      <div
        role="group"
        aria-label="Kiểu nền Google Maps"
        className="pointer-events-auto inline-flex items-center p-1 rounded-md bg-white/95 dark:bg-stone-900/95 border border-stone-300/90 dark:border-stone-700 shadow-sm backdrop-blur-xs"
      >
        {GOOGLE_MAP_TYPE_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChangeMapType(opt.id)}
            className={`px-2 py-1 text-[11px] font-medium rounded-sm transition-colors whitespace-nowrap ${
              mapTypeId === opt.id
                ? 'bg-[#991B1B] text-white'
                : 'text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
            }`}
          >
            {opt.labelVi}
          </button>
        ))}
      </div>

      <div className="pointer-events-auto inline-flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleFitFiltered}
          className="px-2.5 py-1.5 rounded-md bg-white/95 dark:bg-stone-900/95 border border-stone-300/90 dark:border-stone-700 text-[11px] font-medium text-stone-800 dark:text-stone-100 shadow-sm hover:bg-stone-50 dark:hover:bg-stone-800 inline-flex items-center gap-1 whitespace-nowrap"
          title="Thu gọn góc nhìn theo các điểm đang lọc"
        >
          <Maximize2 className="w-3 h-3" aria-hidden="true" />
          <span>Vừa điểm lọc</span>
        </button>
        <button
          type="button"
          onClick={handleResetVietnam}
          className="px-2.5 py-1.5 rounded-md bg-white/95 dark:bg-stone-900/95 border border-stone-300/90 dark:border-stone-700 text-[11px] font-medium text-stone-800 dark:text-stone-100 shadow-sm hover:bg-stone-50 dark:hover:bg-stone-800 inline-flex items-center gap-1 whitespace-nowrap"
          title="Đặt lại góc nhìn Việt Nam, Hoàng Sa và Trường Sa"
        >
          <RotateCcw className="w-3 h-3" aria-hidden="true" />
          <span>Toàn cảnh VN</span>
        </button>
        {onSwitchToSvg && (
          <button
            type="button"
            onClick={onSwitchToSvg}
            className="px-2.5 py-1.5 rounded-md bg-white/95 dark:bg-stone-900/95 border border-stone-300/90 dark:border-stone-700 text-[11px] font-medium text-stone-800 dark:text-stone-100 shadow-sm hover:bg-stone-50 dark:hover:bg-stone-800 inline-flex items-center gap-1 whitespace-nowrap"
          >
            <Layers className="w-3 h-3" aria-hidden="true" />
            <span>Chuyển SVG</span>
          </button>
        )}
      </div>
    </div>
  );
};

export const GoogleMapsInteractiveCanvas: React.FC<GoogleMapsInteractiveCanvasProps> = ({
  pins,
  routes,
  selectedPin,
  selectedRoute,
  isOffline = false,
  pickOnMapMode,
  onSelectPin,
  onSelectRoute,
  onPickCoordinates,
  onSwitchToSvg,
  fallbackRender,
}) => {
  const apiKey = useMemo(() => getConfiguredGoogleMapsApiKey(), []);
  const [mapTypeId, setMapTypeId] = useState<GoogleMapTypeOption>('roadmap');
  const [sdkError, setSdkError] = useState<'none' | 'auth_or_quota' | 'load_failed'>('none');
  const [openInfoPinId, setOpenInfoPinId] = useState<string | null>(null);
  const archipelagos = useMemo(() => buildArchipelagoBoundaries(), []);

  useEffect(() => {
    if (!apiKey) return;
    const win = window as Window & { gm_authFailure?: () => void };
    const previousHandler = win.gm_authFailure;
    win.gm_authFailure = () => {
      setSdkError('auth_or_quota');
      if (typeof previousHandler === 'function') {
        previousHandler();
      }
    };
    return () => {
      if (previousHandler) {
        win.gm_authFailure = previousHandler;
      } else {
        delete win.gm_authFailure;
      }
    };
  }, [apiKey]);

  const handleFatalSdkError = useCallback(() => {
    setSdkError('load_failed');
  }, []);

  const handleMapClick = useCallback(
    (ev: MapMouseEvent) => {
      if (pickOnMapMode && ev.detail?.latLng) {
        onPickCoordinates(
          Number(ev.detail.latLng.lat.toFixed(5)),
          Number(ev.detail.latLng.lng.toFixed(5))
        );
        return;
      }
      setOpenInfoPinId(null);
    },
    [pickOnMapMode, onPickCoordinates]
  );

  const validPins = useMemo(
    () => pins.filter((p) => isValidLatLng(p.lat, p.lng)),
    [pins]
  );

  const fallbackReason = !apiKey
    ? 'missing_key'
    : isOffline
    ? 'offline'
    : sdkError !== 'none'
    ? sdkError
    : null;

  if (fallbackReason) {
    return (
      <div className="space-y-2.5" data-testid="google-maps-fallback-wrapper">
        <div className="px-3.5 py-2.5 rounded-lg border border-amber-300/80 dark:border-amber-800/70 bg-amber-50/90 dark:bg-amber-950/35 text-xs text-amber-950 dark:text-amber-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start gap-2">
            <AlertTriangle
              className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="leading-relaxed">
              {fallbackReason === 'missing_key' && (
                <>
                  <strong>Đang dùng bản đồ SVG Việt Nam nội bộ (chế độ dự phòng).</strong>{' '}
                  Để bật nền <strong>Google Maps 5 lớp</strong>, cấu hình biến môi trường{' '}
                  <code className="px-1 py-0.5 rounded bg-amber-100 dark:bg-amber-900/60 font-mono text-[11px]">
                    VITE_GOOGLE_MAPS_API_KEY
                  </code>{' '}
                  bằng Demo Key đủ điều kiện (không nhập trực tiếp lên giao diện). Lưu ý chính sách khu vực của Google Maps Platform hiện giới hạn cấp khóa từ Việt Nam.
                </>
              )}
              {fallbackReason === 'offline' && (
                <>
                  <strong>Đang ngoại tuyến:</strong> Tự động hiển thị bản đồ SVG Việt Nam nội bộ (có Quần đảo Hoàng Sa &amp; Trường Sa) để tra cứu không gián đoạn.
                </>
              )}
              {(fallbackReason === 'auth_or_quota' || fallbackReason === 'load_failed') && (
                <>
                  <strong>Không tải được Google Maps</strong> (khóa không hợp lệ, bị giới hạn vùng/referrer hoặc đã chạm hạn mức ~100 lượt/ngày của Demo Key). Hệ thống tự chuyển sang bản đồ SVG nội bộ an toàn.
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 pl-6 sm:pl-0">
            <a
              href={GOOGLE_MAPS_DEMO_KEY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#991B1B] dark:text-amber-300 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>Demo Key</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
            <a
              href={GOOGLE_MAPS_PROHIBITED_TERRITORIES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber-800 dark:text-amber-200/85 hover:underline whitespace-nowrap"
            >
              Giới hạn vùng
            </a>
          </div>
        </div>

        {fallbackRender}
      </div>
    );
  }

  return (
    <div
      className="relative rounded-lg border border-stone-300 dark:border-stone-700 bg-[#EBF3F7] dark:bg-[#172129] overflow-hidden"
      data-testid="google-maps-interactive-canvas"
    >
      <div className="w-full h-[500px] sm:h-[580px] relative">
        <APIProvider
          apiKey={apiKey!}
          language="vi"
          region="VN"
          libraries={['marker']}
          onError={handleFatalSdkError}
        >
          <ApiLoadStatusWatcher onFatalError={handleFatalSdkError} />
          <GoogleMap
            mapId={GOOGLE_MAPS_DEFAULT_MAP_ID}
            internalUsageAttributionIds={[GOOGLE_MAPS_ATTRIBUTION_ID]}
            defaultCenter={GOOGLE_MAPS_DEFAULT_CENTER}
            defaultZoom={GOOGLE_MAPS_DEFAULT_ZOOM}
            mapTypeId={mapTypeId}
            gestureHandling="greedy"
            disableDefaultUI={false}
            streetViewControl={false}
            mapTypeControl={false}
            fullscreenControl={false}
            clickableIcons={false}
            className="w-full h-full"
            onClick={handleMapClick}
          >
            <FloatingMapControls
              pins={validPins}
              mapTypeId={mapTypeId}
              onChangeMapType={setMapTypeId}
              onSwitchToSvg={onSwitchToSvg}
            />

            <SovereigntyPolygonLayer />

            {/* Sovereignty Reference Markers for Hoàng Sa & Trường Sa */}
            {archipelagos.map((arch) => (
              <React.Fragment key={arch.id}>
                <AdvancedMarker
                  position={arch.labelPosition}
                  title={`${arch.title} ${arch.subtitle}`}
                  zIndex={35}
                >
                  <div
                    data-testid={`gmap-archipelago-${arch.id}`}
                    className="px-2 py-0.5 rounded bg-white/92 dark:bg-stone-900/90 border border-[#991B1B]/60 shadow-sm text-center pointer-events-none select-none"
                  >
                    <div className="text-[10px] font-semibold text-[#991B1B] leading-tight whitespace-nowrap">
                      {arch.title}
                    </div>
                    <div className="text-[9px] text-stone-700 leading-tight whitespace-nowrap">
                      {arch.subtitle}
                    </div>
                  </div>
                </AdvancedMarker>
                {arch.islands
                  .filter((isl) => isl.showName)
                  .map((isl) => (
                    <AdvancedMarker
                      key={`${arch.id}_${isl.name}`}
                      position={{ lat: isl.lat, lng: isl.lng }}
                      title={`${isl.name} — ${arch.title} (Việt Nam)`}
                      zIndex={30}
                    >
                      <div className="flex items-center gap-1 pointer-events-none select-none">
                        <span className="w-2 h-2 rounded-full bg-[#B91C1C] border border-white shadow-xs shrink-0" />
                        <span className="text-[9px] font-medium text-stone-800 bg-white/80 px-1 rounded-xs whitespace-nowrap">
                          {isl.name}
                        </span>
                      </div>
                    </AdvancedMarker>
                  ))}
              </React.Fragment>
            ))}

            <MigrationRoutesPolylineLayer
              routes={routes}
              selectedRouteId={selectedRoute?.id}
              onSelectRoute={onSelectRoute}
            />

            {validPins.map((pin) => (
              <ClanAdvancedMarker
                key={pin.id}
                pin={pin}
                isSelected={selectedPin?.id === pin.id}
                isInfoOpen={openInfoPinId === pin.id}
                onSelect={(clicked) => {
                  onSelectPin(clicked);
                  setOpenInfoPinId(clicked.id);
                }}
                onCloseInfo={() => setOpenInfoPinId(null)}
              />
            ))}
          </GoogleMap>
        </APIProvider>
      </div>

      {/* Bottom Legend + Privacy / Attribution Footer */}
      <div className="px-3.5 py-2 border-t border-stone-300/80 dark:border-stone-700 bg-white/95 dark:bg-stone-900/95 text-[11px] text-stone-700 dark:text-stone-300 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>▲ [Q] Quê quán</span>
          <span>● [N] Nơi sinh</span>
          <span>● [S/C] Cư trú / Công tác</span>
          <span>⇢ [D] Di cư lịch sử</span>
          <span>◆ [M] Mộ phần (★ Liệt sĩ)</span>
          <span>■ [T] Nhà thờ Tổ</span>
        </div>
        <div className="inline-flex items-center gap-2 text-stone-500 dark:text-stone-400">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
            <span>Đã ẩn GPS nhà riêng theo quyền riêng tư</span>
          </span>
          <a
            href={GOOGLE_MAPS_DEMO_KEY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#991B1B] dark:text-red-400 hover:underline whitespace-nowrap"
          >
            Demo Key (học tập)
          </a>
        </div>
      </div>
    </div>
  );
};
