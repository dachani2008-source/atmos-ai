import { ArrowUpRight, Clock3, MapPin, Trees } from 'lucide-react';
import { motion } from 'motion/react';
import { classifyAqi } from '../domain/aqi';
import { triggerHaptic } from '../domain/haptics';
import type { AqiScale, CleanAirPlace, PaletteMode } from '../domain/types';

interface CleanAirPlacesProps {
  places: CleanAirPlace[];
  scale: AqiScale;
  paletteMode?: PaletteMode;
  isLoading: boolean;
  onFocusOnMap: (place: CleanAirPlace) => void;
}

/**
 * CLEANER PLACES NEAR YOU cards sourced from live Open-Meteo AQI grid +
 * OpenStreetMap park discovery showing distance, live AQI, quality tier,
 * and best time to visit.
 */
export function CleanAirPlaces({
  places,
  scale,
  paletteMode = 'standard',
  isLoading,
  onFocusOnMap,
}: CleanAirPlacesProps) {
  return (
    <section
      aria-labelledby="clean-places-heading"
      className="rounded-2xl border border-white/[0.09] bg-[#111720] p-5 sm:p-6"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-semibold tracking-wider text-[#B8FF5C]">
            CLEANER PLACES NEAR YOU
          </p>
          <h2
            id="clean-places-heading"
            className="mt-1 text-lg font-bold text-white"
          >
            Lower-Exposure Parks &amp; Green Corridors
          </h2>
          <p className="mt-0.5 text-xs text-[#92A0B2]">
            Ranked by live regional Open-Meteo particulate measurements.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs text-[#92A0B2]">
          <Trees className="h-3.5 w-3.5 text-[#35D49A]" aria-hidden="true" />
          <span>{places.length} green zones indexed</span>
        </span>
      </div>

      {isLoading ? (
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-36 animate-pulse rounded-xl border border-white/[0.07] bg-[#18222D]/60"
            />
          ))}
        </div>
      ) : places.length === 0 ? (
        <p className="mt-5 rounded-xl border border-white/[0.07] bg-[#0B0F16] p-4 text-xs text-[#92A0B2]">
          No nearby green zones loaded yet. Refresh telemetry or choose another city.
        </p>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {places.map((place) => {
            const aqi = scale === 'india' ? place.indiaAqi : place.usAqi;
            const info = classifyAqi(aqi, scale, paletteMode);
            return (
              <motion.article
                key={place.id}
                whileHover={{ y: -2 }}
                className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#0B0F16]/85 p-4 transition-colors hover:border-[#42E8FF]/35"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-sm font-bold text-white">
                        <MapPin
                          className="h-3.5 w-3.5 shrink-0 text-[#35D49A]"
                          aria-hidden="true"
                        />
                        <span className="truncate">{place.name}</span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#92A0B2]">
                        {place.kind} · {place.distanceKm} km away
                      </p>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <span
                        className="block text-xl font-bold"
                        style={{ color: info.accentHex }}
                      >
                        {aqi}
                      </span>
                      <span className="text-[10px] text-[#92A0B2]">
                        {scale === 'india' ? 'NAQI' : 'US AQI'}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/[0.07] pt-3 text-[11px] text-[#92A0B2]">
                    <span
                      className="font-semibold"
                      style={{ color: info.accentHex }}
                    >
                      {info.label}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      PM2.5 {place.pm25} µg/m³
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/[0.07] pt-3">
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#92A0B2]">
                    <Clock3 className="h-3 w-3 text-[#42E8FF]" aria-hidden="true" />
                    <span>Best: {place.bestTimeWindow}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('soft');
                      onFocusOnMap(place);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#42E8FF] transition-colors hover:text-[#B8FF5C] cursor-pointer"
                  >
                    <span>Map</span>
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </section>
  );
}
