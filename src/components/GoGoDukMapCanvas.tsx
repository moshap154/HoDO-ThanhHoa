import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type GeoJSONSource,
  LngLatBounds,
  Map as MapLibreMap,
  type MapLayerMouseEvent,
  Marker,
  NavigationControl,
  Popup,
  ScaleControl,
  setWorkerUrl,
} from 'maplibre-gl';
import mapLibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';

// Ensure MapLibre GL v6 spawns its ES module worker cleanly under Vite dev & production builds.
setWorkerUrl(mapLibreWorkerUrl);
import {
  AlertTriangle,
  ExternalLink,
  Layers,
  Maximize2,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import type { ClanMapPin, MigrationRouteSegment } from '../utils/clanMapUtils';
import {
  GEO_LAYER_META,
  HOANG_SA_ARCHIPELAGO,
  PRECISION_LABELS,
  TRUONG_SA_ARCHIPELAGO,
} from '../utils/clanMapUtils';
import { getLayerPinVisual, isValidLatLng } from '../utils/googleMapsConfig';
import {
  buildArchipelagoBoundariesGeoJson,
  buildMigrationArrowPointsGeoJson,
  buildMigrationRoutesGeoJson,
  computeMapLibreBoundsForPins,
  computeMarkerSpreadOffsets,
  detectWebGLSupport,
  GOGODUK_DEFAULT_CENTER,
  GOGODUK_DEFAULT_ZOOM,
  GOGODUK_DOCS_URL,
  GOGODUK_PORTAL_URL,
  GOGODUK_STYLE_URL,
} from '../utils/gogodukMapConfig';

export interface GoGoDukMapCanvasProps {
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
  /** Built-in accurate Vietnam 5-layer SVG map (with Hoàng Sa & Trường Sa) used offline or if WebGL/style fails. */
  fallbackRender: React.ReactNode;
}

const ARCHIPELAGO_SOURCE_ID = 'clan-sovereignty-archipelagos';
const MIGRATION_SOURCE_ID = 'clan-migration-routes';

function buildMarkerElement(pin: ClanMapPin, isSelected: boolean): HTMLButtonElement {
  const visual = getLayerPinVisual(pin.layer, pin.locationType, pin.isMartyr);
  const meta = GEO_LAYER_META[pin.layer];

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.setAttribute('data-testid', `gogoduk-pin-${pin.id}`);
  btn.setAttribute('aria-label', `${pin.title} (${visual.ariaLabel})`);
  btn.title = `${pin.title} — ${meta.shortLabelVi}`;

  const sizePx = isSelected ? 32 : pin.layer === 'tu_duong' ? 28 : 24;
  btn.style.width = `${sizePx}px`;
  btn.style.height = `${sizePx}px`;
  btn.style.backgroundColor = visual.colorHex;
  btn.style.border = isSelected ? '2.5px solid #FBBF24' : '2px solid #FFFFFF';
  btn.style.boxShadow = isSelected
    ? '0 0 0 3px rgba(251, 191, 36, 0.35), 0 4px 10px rgba(0,0,0,0.28)'
    : '0 2px 6px rgba(0,0,0,0.25)';
  btn.style.display = 'flex';
  btn.style.alignItems = 'center';
  btn.style.justifyContent = 'center';
  btn.style.cursor = 'pointer';
  btn.style.padding = '0';
  btn.style.color = '#FFFFFF';
  btn.style.fontWeight = '700';
  btn.style.fontSize = isSelected ? '11px' : '10px';
  btn.style.lineHeight = '1';
  btn.style.borderRadius =
    visual.shape === 'square' || visual.shape === 'triangle'
      ? '5px'
      : visual.shape === 'diamond'
      ? '3px'
      : '9999px';

  if (visual.shape === 'diamond') {
    btn.style.transform = 'rotate(45deg)';
  }

  const label = document.createElement('span');
  label.textContent = visual.shortGlyph;
  if (visual.shape === 'diamond') {
    label.style.transform = 'rotate(-45deg)';
    label.style.display = 'inline-block';
  }
  btn.appendChild(label);

  return btn;
}

function buildPopupContent(pin: ClanMapPin): HTMLDivElement {
  const meta = GEO_LAYER_META[pin.layer];
  const root = document.createElement('div');
  root.style.maxWidth = '235px';
  root.style.fontSize = '12px';
  root.style.color = '#1C1917';
  root.style.lineHeight = '1.4';

  const layerRow = document.createElement('div');
  layerRow.style.display = 'flex';
  layerRow.style.alignItems = 'center';
  layerRow.style.gap = '6px';
  layerRow.style.marginBottom = '4px';

  const swatch = document.createElement('span');
  swatch.style.width = '10px';
  swatch.style.height = '10px';
  swatch.style.borderRadius = '2px';
  swatch.style.backgroundColor = meta.colorHex;
  swatch.style.flexShrink = '0';

  const layerTxt = document.createElement('span');
  layerTxt.textContent = meta.shortLabelVi;
  layerTxt.style.fontSize = '10px';
  layerTxt.style.fontWeight = '600';
  layerTxt.style.textTransform = 'uppercase';
  layerTxt.style.color = '#57534E';

  layerRow.appendChild(swatch);
  layerRow.appendChild(layerTxt);
  root.appendChild(layerRow);

  const titleEl = document.createElement('div');
  titleEl.textContent = pin.title;
  titleEl.style.fontWeight = '600';
  titleEl.style.fontSize = '13px';
  titleEl.style.marginBottom = '2px';
  titleEl.style.color = '#0C0A09';
  root.appendChild(titleEl);

  const areaEl = document.createElement('div');
  areaEl.textContent = pin.areaLabel;
  areaEl.style.fontSize = '11px';
  areaEl.style.color = '#44403C';
  root.appendChild(areaEl);

  if (pin.generationLabel) {
    const genEl = document.createElement('div');
    genEl.textContent = `${pin.generationLabel} · ${pin.branchScope}`;
    genEl.style.fontSize = '11px';
    genEl.style.color = '#78716C';
    genEl.style.marginTop = '2px';
    root.appendChild(genEl);
  }

  const footerEl = document.createElement('div');
  footerEl.style.display = 'flex';
  footerEl.style.justifyContent = 'space-between';
  footerEl.style.gap = '8px';
  footerEl.style.borderTop = '1px solid #E7E5E4';
  footerEl.style.marginTop = '6px';
  footerEl.style.paddingTop = '4px';
  footerEl.style.fontSize = '10px';
  footerEl.style.color = '#78716C';

  const precEl = document.createElement('span');
  precEl.textContent = PRECISION_LABELS[pin.precision];

  const coordEl = document.createElement('span');
  coordEl.textContent = `${pin.lat.toFixed(3)}, ${pin.lng.toFixed(3)}`;
  coordEl.style.fontFamily = 'ui-monospace, monospace';

  footerEl.appendChild(precEl);
  footerEl.appendChild(coordEl);
  root.appendChild(footerEl);

  return root;
}

export const GoGoDukMapCanvas: React.FC<GoGoDukMapCanvasProps> = ({
  pins,
  routes,
  selectedPin,
  selectedRoute,
  isOffline = false,
  pickOnMapMode,
  reducedMotion = false,
  onSelectPin,
  onSelectRoute,
  onPickCoordinates,
  onSwitchToSvg,
  fallbackRender,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const arrowMarkersRef = useRef<Marker[]>([]);
  const archMarkersRef = useRef<Marker[]>([]);
  const popupRef = useRef<Popup | null>(null);

  const onSelectPinRef = useRef(onSelectPin);
  onSelectPinRef.current = onSelectPin;
  const onSelectRouteRef = useRef(onSelectRoute);
  onSelectRouteRef.current = onSelectRoute;
  const onPickCoordsRef = useRef(onPickCoordinates);
  onPickCoordsRef.current = onPickCoordinates;
  const pickModeRef = useRef(pickOnMapMode);
  pickModeRef.current = pickOnMapMode;
  const routesRef = useRef(routes);
  routesRef.current = routes;

  const [webglAvailable] = useState<boolean>(() => detectWebGLSupport());
  const [styleLoaded, setStyleLoaded] = useState(false);
  const [loadError, setLoadError] = useState<'none' | 'style_failed'>('none');

  const validPins = useMemo(
    () => pins.filter((p) => isValidLatLng(p.lat, p.lng)),
    [pins]
  );

  const fallbackReason = isOffline
    ? 'offline'
    : !webglAvailable
    ? 'no_webgl'
    : loadError !== 'none'
    ? loadError
    : null;

  // Initialize MapLibre GL JS with GoGoDuk live vector style
  useEffect(() => {
    if (fallbackReason || !containerRef.current || mapRef.current) return;

    let disposed = false;
    let loaded = false;

    let map: MapLibreMap;
    try {
      map = new MapLibreMap({
        container: containerRef.current,
        style: GOGODUK_STYLE_URL,
        center: GOGODUK_DEFAULT_CENTER,
        zoom: GOGODUK_DEFAULT_ZOOM,
        minZoom: 3.5,
        maxZoom: 18,
        attributionControl: { compact: true },
      });
    } catch {
      setLoadError('style_failed');
      return;
    }

    mapRef.current = map;
    map.addControl(new NavigationControl({ showCompass: true }), 'bottom-right');
    map.addControl(new ScaleControl({ unit: 'metric' }), 'bottom-left');

    const failTimer = window.setTimeout(() => {
      if (!disposed && !loaded) {
        setLoadError('style_failed');
      }
    }, 10000);

    map.on('style.load', () => {
      if (disposed) return;
      loaded = true;
      window.clearTimeout(failTimer);

      // Sovereignty reference polygons for Hoàng Sa & Trường Sa (shared coordinates with SVG map)
      if (!map.getSource(ARCHIPELAGO_SOURCE_ID)) {
        map.addSource(ARCHIPELAGO_SOURCE_ID, {
          type: 'geojson',
          data: buildArchipelagoBoundariesGeoJson(),
        });
        map.addLayer({
          id: 'clan-archipelagos-fill',
          type: 'fill',
          source: ARCHIPELAGO_SOURCE_ID,
          paint: {
            'fill-color': '#991B1B',
            'fill-opacity': 0.06,
          },
        });
        map.addLayer({
          id: 'clan-archipelagos-line',
          type: 'line',
          source: ARCHIPELAGO_SOURCE_ID,
          paint: {
            'line-color': '#991B1B',
            'line-width': 1.4,
            'line-opacity': 0.65,
            'line-dasharray': [4, 3],
          },
        });
      }

      // Layer 4: Historical Migration Routes (dashed curved LineStrings)
      if (!map.getSource(MIGRATION_SOURCE_ID)) {
        map.addSource(MIGRATION_SOURCE_ID, {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
        });
        map.addLayer({
          id: 'clan-migration-lines',
          type: 'line',
          source: MIGRATION_SOURCE_ID,
          layout: {
            'line-cap': 'round',
            'line-join': 'round',
          },
          paint: {
            'line-color': [
              'case',
              ['get', 'isSelected'],
              '#5B21B6',
              '#7C3AED',
            ],
            'line-width': ['case', ['get', 'isSelected'], 3.6, 2.5],
            'line-dasharray': [3, 2],
            'line-opacity': 0.9,
          },
        });
      }

      // Subtle sovereignty reference labels reinforcing Đà Nẵng / Khánh Hòa administration
      const archLabelSpecs = [
        {
          id: HOANG_SA_ARCHIPELAGO.id,
          lng: 112.0,
          lat: 17.35,
          title: HOANG_SA_ARCHIPELAGO.title,
          subtitle: HOANG_SA_ARCHIPELAGO.subtitle,
        },
        {
          id: TRUONG_SA_ARCHIPELAGO.id,
          lng: 113.75,
          lat: 12.1,
          title: TRUONG_SA_ARCHIPELAGO.title,
          subtitle: TRUONG_SA_ARCHIPELAGO.subtitle,
        },
      ];
      archMarkersRef.current.forEach((m) => m.remove());
      archMarkersRef.current = archLabelSpecs.map((item) => {
        const badge = document.createElement('div');
        badge.setAttribute('data-testid', `gogoduk-archipelago-${item.id}`);
        badge.style.padding = '2px 7px';
        badge.style.borderRadius = '4px';
        badge.style.backgroundColor = 'rgba(255,255,255,0.92)';
        badge.style.border = '1px solid rgba(153,27,27,0.5)';
        badge.style.boxShadow = '0 1px 4px rgba(0,0,0,0.12)';
        badge.style.textAlign = 'center';
        badge.style.pointerEvents = 'none';
        badge.style.whiteSpace = 'nowrap';

        const t = document.createElement('div');
        t.textContent = item.title;
        t.style.fontSize = '10px';
        t.style.fontWeight = '700';
        t.style.color = '#991B1B';
        t.style.lineHeight = '1.2';

        const s = document.createElement('div');
        s.textContent = item.subtitle;
        s.style.fontSize = '8.5px';
        s.style.color = '#44403C';
        s.style.lineHeight = '1.2';

        badge.appendChild(t);
        badge.appendChild(s);

        return new Marker({ element: badge, anchor: 'center' })
          .setLngLat([item.lng, item.lat])
          .addTo(map);
      });

      map.on('click', 'clan-migration-lines', (ev: MapLayerMouseEvent) => {
        const featureId = ev.features?.[0]?.properties?.id;
        if (!featureId) return;
        const found = routesRef.current.find((r) => r.id === String(featureId));
        if (found) onSelectRouteRef.current(found);
      });

      map.on('mouseenter', 'clan-migration-lines', () => {
        if (!pickModeRef.current) map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'clan-migration-lines', () => {
        map.getCanvas().style.cursor = pickModeRef.current ? 'crosshair' : '';
      });

      map.on('click', (ev) => {
        if (pickModeRef.current) {
          onPickCoordsRef.current(
            Number(ev.lngLat.lat.toFixed(5)),
            Number(ev.lngLat.lng.toFixed(5))
          );
        }
      });

      setStyleLoaded(true);
    });

    map.on('error', () => {
      if (!disposed && !loaded) {
        window.clearTimeout(failTimer);
        setLoadError('style_failed');
      }
    });

    return () => {
      disposed = true;
      window.clearTimeout(failTimer);
      popupRef.current?.remove();
      popupRef.current = null;
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      arrowMarkersRef.current.forEach((m) => m.remove());
      arrowMarkersRef.current = [];
      archMarkersRef.current.forEach((m) => m.remove());
      archMarkersRef.current = [];
      map.remove();
      mapRef.current = null;
      setStyleLoaded(false);
    };
  }, [fallbackReason]);

  // Update crosshair cursor dynamically when pickOnMapMode changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.getCanvas().style.cursor = pickOnMapMode ? 'crosshair' : '';
  }, [pickOnMapMode]);

  // Sync Layer 4 migration routes GeoJSON + crisp SVG arrow markers (no font PBF dependency)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleLoaded) return;

    const lineSource = map.getSource(MIGRATION_SOURCE_ID) as GeoJSONSource | undefined;
    if (lineSource) {
      lineSource.setData(buildMigrationRoutesGeoJson(routes, selectedRoute?.id));
    }

    arrowMarkersRef.current.forEach((m) => m.remove());
    arrowMarkersRef.current = [];

    const arrows = buildMigrationArrowPointsGeoJson(routes, selectedRoute?.id);
    for (const feat of arrows.features) {
      const bearing = Number(feat.properties.bearing || 0);
      const isSelected = Boolean(feat.properties.isSelected);
      const arrowWrap = document.createElement('div');
      arrowWrap.style.width = '14px';
      arrowWrap.style.height = '14px';
      arrowWrap.style.pointerEvents = 'none';
      arrowWrap.style.display = 'flex';
      arrowWrap.style.alignItems = 'center';
      arrowWrap.style.justifyContent = 'center';

      const svgNs = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(svgNs, 'svg');
      svg.setAttribute('viewBox', '0 0 12 12');
      svg.setAttribute('width', isSelected ? '14' : '12');
      svg.setAttribute('height', isSelected ? '14' : '12');
      svg.style.transform = `rotate(${bearing}deg)`;
      const poly = document.createElementNS(svgNs, 'polygon');
      poly.setAttribute('points', '6,1 11,11 6,8.5 1,11');
      poly.setAttribute('fill', isSelected ? '#5B21B6' : '#7C3AED');
      poly.setAttribute('stroke', '#FFFFFF');
      poly.setAttribute('stroke-width', '1');
      svg.appendChild(poly);
      arrowWrap.appendChild(svg);

      const m = new Marker({ element: arrowWrap, anchor: 'center' })
        .setLngLat(feat.geometry.coordinates)
        .addTo(map);
      arrowMarkersRef.current.push(m);
    }
  }, [routes, selectedRoute?.id, styleLoaded]);

  // Sync all 5+1 layer Markers + Popup (fanning out co-located pins cleanly)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleLoaded) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const spreadOffsets = computeMarkerSpreadOffsets(validPins, 28);

    for (const pin of validPins) {
      const isSelected = selectedPin?.id === pin.id;
      const offset = spreadOffsets[pin.id] || [0, 0];
      const el = buildMarkerElement(pin, isSelected);
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (pickModeRef.current) {
          onPickCoordsRef.current(
            Number(pin.lat.toFixed(5)),
            Number(pin.lng.toFixed(5))
          );
          return;
        }
        onSelectPinRef.current(pin);
        popupRef.current?.remove();
        popupRef.current = new Popup({ offset: 18, closeButton: true })
          .setLngLat([pin.lng, pin.lat])
          .setDOMContent(buildPopupContent(pin))
          .addTo(map);
      });

      const marker = new Marker({ element: el, anchor: 'center', offset })
        .setLngLat([pin.lng, pin.lat])
        .addTo(map);
      markersRef.current.push(marker);
    }
  }, [validPins, selectedPin?.id, styleLoaded]);

  const handleResetVietnam = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo({
      center: GOGODUK_DEFAULT_CENTER,
      zoom: GOGODUK_DEFAULT_ZOOM,
      duration: reducedMotion ? 0 : 600,
    });
  }, [reducedMotion]);

  const handleFitFiltered = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const rawBounds = computeMapLibreBoundsForPins(validPins, false);
    if (!rawBounds) {
      handleResetVietnam();
      return;
    }
    const bounds = new LngLatBounds(rawBounds[0], rawBounds[1]);
    map.fitBounds(bounds, {
      padding: 52,
      maxZoom: 13,
      duration: reducedMotion ? 0 : 600,
    });
  }, [validPins, handleResetVietnam, reducedMotion]);

  if (fallbackReason) {
    return (
      <div className="space-y-2.5" data-testid="gogoduk-fallback-wrapper">
        <div className="px-3.5 py-2.5 rounded-lg border border-amber-300/80 dark:border-amber-800/70 bg-amber-50/90 dark:bg-amber-950/35 text-xs text-amber-950 dark:text-amber-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start gap-2">
            <AlertTriangle
              className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="leading-relaxed">
              {fallbackReason === 'offline' && (
                <>
                  <strong>Đang ngoại tuyến:</strong> Tự động dùng bản đồ SVG Việt Nam nội bộ (có Quần đảo Hoàng Sa &amp; Trường Sa) để tra cứu không gián đoạn.
                </>
              )}
              {fallbackReason === 'no_webgl' && (
                <>
                  <strong>Trình duyệt này chưa hỗ trợ WebGL</strong> nên tạm hiển thị bản đồ SVG Việt Nam nội bộ thay cho nền vector <strong>GoGoDuk</strong>.
                </>
              )}
              {fallbackReason === 'style_failed' && (
                <>
                  <strong>Không tải được tile vector GoGoDuk</strong> (có thể do mạng chậm hoặc bị chặn). Hệ thống tự chuyển sang bản đồ SVG nội bộ an toàn.
                </>
              )}
            </div>
          </div>

          <a
            href={GOGODUK_PORTAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[#991B1B] dark:text-amber-300 hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 pl-6 sm:pl-0"
          >
            <span>GoGoDuk Map</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        </div>

        {fallbackRender}
      </div>
    );
  }

  return (
    <div
      className="relative rounded-lg border border-stone-300 dark:border-stone-700 bg-[#EBF3F7] dark:bg-[#172129] overflow-hidden"
      data-testid="gogoduk-interactive-canvas"
    >
      <div className="relative w-full h-[500px] sm:h-[580px]">
        <div ref={containerRef} className="w-full h-full" />

        {/* Floating Controls */}
        <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-white/95 dark:bg-stone-900/95 border border-stone-300/90 dark:border-stone-700 shadow-sm text-[11px] font-medium text-stone-800 dark:text-stone-100">
            <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" aria-hidden="true" />
            <span>GoGoDuk Vector · Việt Nam</span>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 max-w-full">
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
            <ShieldCheck
              className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400"
              aria-hidden="true"
            />
            <span>Ẩn GPS nhà riêng</span>
          </span>
          <a
            href={GOGODUK_DOCS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#991B1B] dark:text-red-400 hover:underline whitespace-nowrap"
          >
            GoGoDuk API
          </a>
        </div>
      </div>
    </div>
  );
};
