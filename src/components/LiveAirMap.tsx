import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { Crosshair, Layers, MapPin } from 'lucide-react';
import { motion } from 'motion/react';
import { classifyAqi } from '../domain/aqi';
import { triggerHaptic } from '../domain/haptics';
import type {
  AqiScale,
  CityLocation,
  MapStationPoint,
  PaletteMode,
  PollutantLayer,
  RouteOption,
} from '../domain/types';

interface LiveAirMapProps {
  centerCity: CityLocation;
  stations: MapStationPoint[];
  scale: AqiScale;
  paletteMode?: PaletteMode;
  isLoading: boolean;
  heightClass?: string;
  routes?: RouteOption[];
  selectedRouteId?: string;
  focusCoords?: { latitude: number; longitude: number; label?: string } | null;
  onSelectLocationFromGeo?: (city: CityLocation) => void;
}

const LAYER_OPTIONS: ReadonlyArray<{
  id: PollutantLayer;
  label: string;
  unit: string;
}> = [
  { id: 'aqi', label: 'AQI', unit: '' },
  { id: 'pm25', label: 'PM2.5', unit: 'µg/m³' },
  { id: 'pm10', label: 'PM10', unit: 'µg/m³' },
  { id: 'no2', label: 'NO₂', unit: 'µg/m³' },
  { id: 'o3', label: 'O₃', unit: 'µg/m³' },
];

function getLayerColor(
  station: MapStationPoint,
  layer: PollutantLayer,
  scale: AqiScale,
  paletteMode: PaletteMode = 'standard',
): { hex: string; displayValue: string } {
  if (layer === 'aqi') {
    const val = scale === 'india' ? station.indiaAqi : station.usAqi;
    return {
      hex: classifyAqi(val, scale, paletteMode).accentHex,
      displayValue: String(val),
    };
  }
  const cGood = paletteMode === 'colorblind' ? '#2DD4BF' : '#34D399';
  const cMod = paletteMode === 'colorblind' ? '#FACC15' : '#FBBF24';
  const cSens = paletteMode === 'colorblind' ? '#EA580C' : '#FB923C';
  const cUnh = paletteMode === 'colorblind' ? '#E879F9' : '#F87171';

  if (layer === 'pm25') {
    const v = station.pm25;
    const hex = v <= 15 ? cGood : v <= 45 ? cMod : v <= 90 ? cSens : cUnh;
    return { hex, displayValue: `${v}` };
  }
  if (layer === 'pm10') {
    const v = station.pm10;
    const hex = v <= 45 ? cGood : v <= 100 ? cMod : v <= 180 ? cSens : cUnh;
    return { hex, displayValue: `${v}` };
  }
  if (layer === 'no2') {
    const v = station.no2;
    const hex = v <= 25 ? cGood : v <= 55 ? cMod : v <= 100 ? cSens : cUnh;
    return { hex, displayValue: `${v}` };
  }
  const v = station.o3;
  const hex = v <= 60 ? cGood : v <= 100 ? cMod : v <= 140 ? cSens : cUnh;
  return { hex, displayValue: `${v}` };
}

/**
 * Interactive dark geospatial air-quality command map built on Leaflet +
 * CartoDB Dark Matter tiles with live multi-point Open-Meteo station nodes,
 * pollution density halos, layer switching, and cleaner route polylines.
 */
export function LiveAirMap({
  centerCity,
  stations,
  scale,
  paletteMode = 'standard',
  isLoading,
  heightClass = 'h-[420px]',
  routes,
  selectedRouteId,
  focusCoords,
  onSelectLocationFromGeo,
}: LiveAirMapProps) {
  const mapElRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const overlayLayerRef = useRef<L.LayerGroup | null>(null);

  const [layer, setLayer] = useState<PollutantLayer>('aqi');
  const [selectedStation, setSelectedStation] =
    useState<MapStationPoint | null>(null);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);

  const activeStation = useMemo(
    () => selectedStation ?? stations[0] ?? null,
    [selectedStation, stations],
  );

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapElRef.current || mapInstanceRef.current) return;

    const map = L.map(mapElRef.current, {
      center: [centerCity.latitude, centerCity.longitude],
      zoom: 11,
      zoomControl: true,
      preferCanvas: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; OpenStreetMap contributors | Telemetry: Open-Meteo',
      maxZoom: 18,
    }).addTo(map);

    overlayLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      overlayLayerRef.current = null;
    };
  }, []);

  // Re-center map smoothly when active city or focused park changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (focusCoords) {
      map.setView([focusCoords.latitude, focusCoords.longitude], 13, {
        animate: true,
      });
      return;
    }

    map.setView([centerCity.latitude, centerCity.longitude], 11, {
      animate: true,
    });
    setSelectedStation(null);
  }, [centerCity.latitude, centerCity.longitude, focusCoords]);

  // Render live Open-Meteo heatmap halos, clickable markers, and optional route polylines
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = overlayLayerRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // 1. Pollution density heatmap halos & station markers
    for (const st of stations) {
      const { hex, displayValue } = getLayerColor(st, layer, scale, paletteMode);

      // Outer atmospheric dispersion halo
      L.circle([st.latitude, st.longitude], {
        radius: 3400,
        stroke: false,
        fillColor: hex,
        fillOpacity: 0.14,
        interactive: false,
      }).addTo(group);

      // Inner concentration core
      const marker = L.circleMarker([st.latitude, st.longitude], {
        radius: st.id === activeStation?.id ? 11 : 8,
        color: '#080B10',
        weight: 2,
        fillColor: hex,
        fillOpacity: 0.92,
      });

      const markerTip = document.createElement('span');
      markerTip.textContent = `${st.name} · ${layer.toUpperCase()} ${displayValue}`;
      marker.bindTooltip(markerTip, {
        direction: 'top',
        offset: [0, -8],
      });

      marker.on('click', () => {
        triggerHaptic('light');
        setSelectedStation(st);
      });

      marker.addTo(group);
    }

    // 2. Cleaner Route Finder polylines (Cyan = cleanest, Amber = moderate, Red = high)
    if (routes && routes.length > 0) {
      const bounds: Array<[number, number]> = [];
      for (const route of routes) {
        if (route.coordinates.length < 2) continue;
        const isSelected = route.id === selectedRouteId;
        const color =
          route.tier === 'cleanest'
            ? '#42E8FF'
            : route.tier === 'moderate'
              ? '#FFC857'
              : '#FF5364';

        const poly = L.polyline(route.coordinates, {
          color,
          weight: isSelected ? 6 : 3.5,
          opacity: isSelected ? 0.96 : 0.55,
          dashArray: route.tier === 'cleanest' ? undefined : '6 6',
        });
        const routeTip = document.createElement('span');
        routeTip.textContent = `${route.label}: ${route.distanceKm} km · ${route.durationMin} min · Avg PM2.5 ${route.avgPm25} µg/m³`;
        poly.bindTooltip(routeTip);
        poly.addTo(group);

        for (const coord of route.coordinates) {
          bounds.push(coord);
        }
      }

      if (bounds.length >= 2) {
        map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
      }
    }
  }, [stations, layer, scale, paletteMode, activeStation?.id, routes, selectedRouteId]);

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setGeoStatus('Browser geolocation is unavailable in this environment.');
      return;
    }
    triggerHaptic('soft');
    setGeoStatus('Detecting coordinates...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        triggerHaptic('success');
        const lat = Math.round(pos.coords.latitude * 10000) / 10000;
        const lon = Math.round(pos.coords.longitude * 10000) / 10000;
        setGeoStatus(null);
        onSelectLocationFromGeo?.({
          id: `gps-${lat}-${lon}`,
          name: 'Current Location',
          region: `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`,
          country: '',
          latitude: lat,
          longitude: lon,
        });
      },
      () => {
        triggerHaptic('warning');
        setGeoStatus('Location permission denied or unavailable.');
      },
      { timeout: 6000 },
    );
  };

  const activeLayerMeta =
    LAYER_OPTIONS.find((opt) => opt.id === layer) ?? LAYER_OPTIONS[0];

  return (
    <section
      aria-labelledby="live-map-heading"
      className="overflow-hidden rounded-2xl border border-white/[0.09] bg-[#111720]"
    >
      {/* Map Command Toolbar */}
      <div className="flex flex-col gap-3 border-b border-white/[0.08] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#42E8FF]" aria-hidden="true" />
            <h2
              id="live-map-heading"
              className="text-base font-bold text-white"
            >
              Live Geospatial Air-Quality Map
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[#92A0B2]">
            {isLoading
              ? 'Loading live Open-Meteo sector grid...'
              : `${stations.length} live regional Open-Meteo grid points around ${centerCity.name} · Click any marker to inspect`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Map pollutant layer"
            className="inline-flex items-center rounded-xl border border-white/[0.09] bg-[#080B10] p-1"
          >
            {LAYER_OPTIONS.map((opt) => {
              const active = layer === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    triggerHaptic('medium');
                    setLayer(opt.id);
                  }}
                  className={`min-h-[32px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#18222D] text-[#42E8FF]'
                      : 'text-[#92A0B2] hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {onSelectLocationFromGeo && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={handleLocateMe}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/12 bg-[#18222D] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:border-[#42E8FF]/50 whitespace-nowrap cursor-pointer"
            >
              <Crosshair className="h-3.5 w-3.5 text-[#42E8FF]" aria-hidden="true" />
              <span>Locate Me</span>
            </motion.button>
          )}
        </div>
      </div>

      {geoStatus && (
        <p
          role="status"
          className="border-b border-white/[0.06] bg-[#18222D] px-5 py-2 text-xs text-[#FFC857]"
        >
          {geoStatus}
        </p>
      )}

      {/* Map Viewport + Floating Station Inspector HUD */}
      <div className="relative isolate z-0">
        <div
          ref={mapElRef}
          data-testid="live-air-map"
          className={`w-full ${heightClass}`}
        />

        {activeStation && (
          <div className="pointer-events-auto m-3 rounded-xl border border-white/12 bg-[#0B0F16]/90 p-4 backdrop-blur-xl sm:absolute sm:bottom-4 sm:left-4 sm:z-[400] sm:m-0 sm:w-72">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#42E8FF]" aria-hidden="true" />
                  <span className="truncate">{activeStation.name}</span>
                </p>
                <p className="mt-0.5 text-[11px] text-[#92A0B2]">
                  {activeStation.sector} sector · {activeStation.distanceKm} km
                  from center
                </p>
              </div>
              <span
                className="font-mono text-xl font-bold tabular-nums"
                style={{
                  color: getLayerColor(activeStation, layer, scale, paletteMode).hex,
                }}
              >
                {getLayerColor(activeStation, layer, scale, paletteMode).displayValue}
                {activeLayerMeta.unit && (
                  <span className="ml-0.5 text-[10px] font-normal text-[#92A0B2]">
                    {activeLayerMeta.unit}
                  </span>
                )}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/[0.08] pt-3 font-mono text-[11px] tabular-nums">
              <div>
                <span className="block text-[#92A0B2]">PM2.5</span>
                <span className="font-semibold text-white">
                  {activeStation.pm25}
                </span>
              </div>
              <div>
                <span className="block text-[#92A0B2]">PM10</span>
                <span className="font-semibold text-white">
                  {activeStation.pm10}
                </span>
              </div>
              <div>
                <span className="block text-[#92A0B2]">NO₂</span>
                <span className="font-semibold text-white">
                  {activeStation.no2}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 6-Tier Palette-Aware Severity Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-[#0B0F16] px-5 py-3 text-[11px] text-[#92A0B2]">
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
          {[
            { label: 'Good', aqi: 25 },
            { label: 'Moderate', aqi: 75 },
            { label: 'Sensitive', aqi: 125 },
            { label: 'Unhealthy', aqi: 175 },
            { label: 'Very Unhealthy', aqi: 250 },
            { label: 'Hazardous', aqi: 350 },
          ].map((tier) => (
            <span key={tier.label} className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: classifyAqi(tier.aqi, 'us', paletteMode).accentHex }}
                aria-hidden="true"
              />
              {tier.label}
            </span>
          ))}
        </div>
        <span>Measured gridded telemetry via Open-Meteo</span>
      </div>
    </section>
  );
}
