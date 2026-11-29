import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bike,
  Car,
  Footprints,
  Navigation,
  Route,
  Search,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import { triggerHaptic } from '../domain/haptics';
import type {
  AqiScale,
  CityLocation,
  CleanAirPlace,
  MapStationPoint,
  RouteOption,
  RouteTravelMode,
} from '../domain/types';
import { LiveAirMap } from './LiveAirMap';

interface CleanerRouteFinderProps {
  originCity: CityLocation;
  stations: MapStationPoint[];
  cleanPlaces: CleanAirPlace[];
  scale: AqiScale;
  isLoadingGrid: boolean;
}

interface DestinationTarget {
  name: string;
  latitude: number;
  longitude: number;
}

const TRAVEL_MODES: ReadonlyArray<{
  id: RouteTravelMode;
  label: string;
  icon: typeof Bike;
}> = [
  { id: 'cycling', label: 'Cycling', icon: Bike },
  { id: 'foot', label: 'Walking', icon: Footprints },
  { id: 'driving', label: 'Driving', icon: Car },
];

/**
 * Cleaner Route Finder: compares real OSRM routing alternatives sampled against
 * live Open-Meteo PM2.5 along waypoints, ranking routes by inhaled PM2.5 exposure
 * or travel duration and plotting Cyan/Amber/Red corridors on the dark map.
 */
export function CleanerRouteFinder({
  originCity,
  stations,
  cleanPlaces,
  scale,
  isLoadingGrid,
}: CleanerRouteFinderProps) {
  const [mode, setMode] = useState<RouteTravelMode>('cycling');
  const [priority, setPriority] = useState<'cleaner' | 'fastest'>('cleaner');
  const [destQuery, setDestQuery] = useState('');
  const [destResults, setDestResults] = useState<CityLocation[]>([]);
  const [destination, setDestination] = useState<DestinationTarget | null>(null);
  const [routes, setRoutes] = useState<RouteOption[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string | undefined>(
    undefined,
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const searchInputId = useId();

  // Build realistic quick-pick destinations around the active city from live parks or outer sectors
  const quickDestinations = useMemo<DestinationTarget[]>(() => {
    if (cleanPlaces.length > 0) {
      return cleanPlaces.slice(0, 4).map((p) => ({
        name: p.name,
        latitude: p.latitude,
        longitude: p.longitude,
      }));
    }
    return stations
      .filter((s) => s.distanceKm >= 2)
      .slice(0, 4)
      .map((s) => ({
        name: s.name,
        latitude: s.latitude,
        longitude: s.longitude,
      }));
  }, [cleanPlaces, stations]);

  // Reset selected destination when city changes
  useEffect(() => {
    setDestination(null);
    setRoutes([]);
    setSelectedRouteId(undefined);
    setError(null);
  }, [originCity.id]);

  // Debounced destination search via Open-Meteo geocoder
  useEffect(() => {
    const trimmed = destQuery.trim();
    if (trimmed.length < 2) {
      setDestResults([]);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetch(`/api/cities/search?q=${encodeURIComponent(trimmed)}`, {
        signal: controller.signal,
      })
        .then((res) => (res.ok ? res.json() : { results: [] }))
        .then((data: { results?: CityLocation[] }) => {
          setDestResults(data.results ?? []);
        })
        .catch(() => {
          // Ignore aborted search
        });
    }, 260);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [destQuery]);

  const compareRouteTo = useCallback(
    async (target: DestinationTarget, activeMode: RouteTravelMode) => {
      setDestination(target);
      setIsLoading(true);
      setError(null);

      try {
        const res = await fetch('/api/routes/compare', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            originLat: originCity.latitude,
            originLon: originCity.longitude,
            destLat: target.latitude,
            destLon: target.longitude,
            mode: activeMode,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          routes?: RouteOption[];
          error?: string;
        };
        if (!res.ok) {
          throw new Error(
            data.error ?? `Unable to compute routes (${res.status}).`,
          );
        }
        const fetched = data.routes ?? [];
        setRoutes(fetched);
        setSelectedRouteId(fetched[0]?.id);
        triggerHaptic('success');
      } catch (err: unknown) {
        triggerHaptic('warning');
        setRoutes([]);
        setError(
          err instanceof Error
            ? err.message
            : 'Could not compare route pollution right now.',
        );
      } finally {
        setIsLoading(false);
      }
    },
    [originCity.latitude, originCity.longitude],
  );

  // Auto-run comparison for first nearby green corridor once loaded
  useEffect(() => {
    if (!destination && quickDestinations.length > 0 && !isLoading) {
      void compareRouteTo(quickDestinations[0], mode);
    }
  }, [destination, quickDestinations, isLoading, compareRouteTo, mode]);

  const sortedRoutes = useMemo(() => {
    const copy = [...routes];
    if (priority === 'fastest') {
      copy.sort((a, b) => a.durationMin - b.durationMin);
    } else {
      copy.sort((a, b) => a.estimatedInhaledUg - b.estimatedInhaledUg);
    }
    return copy;
  }, [routes, priority]);

  return (
    <div className="flex flex-col gap-6">
      <section
        aria-labelledby="route-finder-heading"
        className="rounded-2xl border border-white/[0.09] bg-[#111720] p-5 sm:p-6"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-[11px] font-semibold tracking-wider text-[#42E8FF]">
              EXPOSURE-AWARE NAVIGATION
            </p>
            <h2
              id="route-finder-heading"
              className="mt-1 text-xl font-bold text-white"
            >
              Cleaner Route Finder
            </h2>
            <p className="mt-1 text-xs text-[#92A0B2]">
              Compares live OSRM corridors from {originCity.name} against sampled
              Open-Meteo PM2.5 to quantify inhaled microgram load per trip.
            </p>
          </div>

          {/* Priority Toggle */}
          <div
            role="group"
            aria-label="Route optimization priority"
            className="inline-flex self-start rounded-xl border border-white/[0.09] bg-[#080B10] p-1"
          >
            <button
              type="button"
              aria-pressed={priority === 'cleaner'}
              onClick={() => {
                triggerHaptic('light');
                setPriority('cleaner');
              }}
              className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer ${
                priority === 'cleaner'
                  ? 'bg-[#18222D] text-[#42E8FF]'
                  : 'text-[#92A0B2] hover:text-white'
              }`}
            >
              Cleaner Air
            </button>
            <button
              type="button"
              aria-pressed={priority === 'fastest'}
              onClick={() => {
                triggerHaptic('light');
                setPriority('fastest');
              }}
              className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer ${
                priority === 'fastest'
                  ? 'bg-[#18222D] text-[#42E8FF]'
                  : 'text-[#92A0B2] hover:text-white'
              }`}
            >
              Fastest ETA
            </button>
          </div>
        </div>

        {/* Controls: Travel Mode + Destination Search */}
        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="flex flex-wrap items-center gap-2 lg:col-span-5">
            {TRAVEL_MODES.map((m) => {
              const Icon = m.icon;
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    triggerHaptic('medium');
                    setMode(m.id);
                    if (destination) {
                      void compareRouteTo(destination, m.id);
                    }
                  }}
                  className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-[#42E8FF]/50 bg-[#18222D] text-[#42E8FF]'
                      : 'border-white/[0.09] bg-[#0B0F16] text-[#92A0B2] hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          <div className="relative lg:col-span-7">
            <label htmlFor={searchInputId} className="sr-only">
              Search destination for cleaner route comparison
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#92A0B2]"
              aria-hidden="true"
            />
            <input
              id={searchInputId}
              type="search"
              value={destQuery}
              onChange={(e) => setDestQuery(e.target.value)}
              placeholder={
                destination
                  ? `Destination: ${destination.name} (search another place...)`
                  : 'Search destination district or city...'
              }
              className="min-h-[42px] w-full rounded-xl border border-white/[0.09] bg-[#0B0F16] py-2 pr-3 pl-10 text-xs text-white placeholder-[#92A0B2] focus:border-[#42E8FF]"
            />

            {destResults.length > 0 && (
              <div className="absolute top-full right-0 left-0 z-30 mt-1.5 overflow-hidden rounded-xl border border-white/12 bg-[#111720] shadow-2xl">
                {destResults.map((place) => (
                  <button
                    key={place.id}
                    type="button"
                    onClick={() => {
                      setDestQuery('');
                      setDestResults([]);
                      void compareRouteTo(
                        {
                          name: place.name,
                          latitude: place.latitude,
                          longitude: place.longitude,
                        },
                        mode,
                      );
                    }}
                    className="flex min-h-[40px] w-full items-center justify-between border-b border-white/[0.06] px-4 py-2 text-left text-xs text-white last:border-b-0 hover:bg-[#18222D] cursor-pointer"
                  >
                    <span className="font-semibold">{place.name}</span>
                    <span className="text-[#92A0B2]">
                      {[place.region, place.country].filter(Boolean).join(', ')}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Quick Nearby Corridors */}
        {quickDestinations.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium text-[#92A0B2]">
              Quick corridors:
            </span>
            {quickDestinations.map((dest) => {
              const selected = destination?.name === dest.name;
              return (
                <button
                  key={dest.name}
                  type="button"
                  onClick={() => {
                    triggerHaptic('soft');
                    void compareRouteTo(dest, mode);
                  }}
                  className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#42E8FF]/45 bg-[#42E8FF]/12 text-[#42E8FF]'
                      : 'border-white/[0.08] bg-[#0B0F16] text-[#92A0B2] hover:text-white'
                  }`}
                >
                  <Navigation className="h-3 w-3" aria-hidden="true" />
                  <span>{dest.name}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Error banner */}
        {error && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2.5 rounded-xl border border-[#FF5364]/40 bg-[#FF5364]/10 px-4 py-3 text-xs text-[#FFD4D9]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-[#FF5364]" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* Route Comparison Cards */}
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
          {isLoading ? (
            [0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-36 animate-pulse rounded-xl border border-white/[0.08] bg-[#18222D]/60"
              />
            ))
          ) : (
            sortedRoutes.map((route) => {
              const isSelected = route.id === selectedRouteId;
              const tierColor =
                route.tier === 'cleanest'
                  ? '#42E8FF'
                  : route.tier === 'moderate'
                    ? '#FFC857'
                    : '#FF5364';
              const aqi = scale === 'india' ? route.avgIndiaAqi : route.avgUsAqi;

              return (
                <motion.button
                  key={route.id}
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => {
                    triggerHaptic('light');
                    setSelectedRouteId(route.id);
                  }}
                  className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#42E8FF]/55 bg-[#18222D]'
                      : 'border-white/[0.08] bg-[#0B0F16]/85 hover:border-white/20'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold"
                        style={{ color: tierColor }}
                      >
                        {route.tier === 'cleanest' ? (
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Route className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {route.label}
                      </span>
                      <span className="font-mono text-[11px] text-[#92A0B2] tabular-nums">
                        {route.distanceKm} km
                      </span>
                    </div>

                    <div className="mt-3 flex items-baseline justify-between font-mono tabular-nums">
                      <span className="text-2xl font-bold text-white">
                        {route.durationMin}
                        <span className="ml-1 text-xs font-normal text-[#92A0B2]">
                          min
                        </span>
                      </span>
                      <span
                        className="text-sm font-bold"
                        style={{ color: tierColor }}
                      >
                        AQI {aqi}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-white/[0.08] pt-2.5 font-mono text-[11px] tabular-nums">
                    <span className="text-[#92A0B2]">
                      Est. {route.estimatedInhaledUg} µg inhaled
                    </span>
                    <span
                      className="font-bold"
                      style={{
                        color:
                          route.exposureDeltaPct < 0 ? '#35D49A' : '#92A0B2',
                      }}
                    >
                      {route.exposureDeltaPct < 0
                        ? `${route.exposureDeltaPct}% exposure`
                        : 'Baseline'}
                    </span>
                  </div>
                </motion.button>
              );
            })
          )}
        </div>
      </section>

      {/* Route Map Overlay */}
      <LiveAirMap
        centerCity={originCity}
        stations={stations}
        scale={scale}
        isLoading={isLoadingGrid}
        heightClass="h-[380px]"
        routes={routes}
        selectedRouteId={selectedRouteId}
      />
    </div>
  );
}
