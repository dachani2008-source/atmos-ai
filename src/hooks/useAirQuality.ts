import { useCallback, useEffect, useRef, useState } from 'react';
import { buildBaselineSnapshot } from '../domain/cities';
import type { AirQualitySnapshot, CityLocation } from '../domain/types';

export interface UseAirQualityResult {
  snapshot: AirQualitySnapshot;
  isLoading: boolean;
  error: string | null;
  refresh: () => void;
}

/**
 * Fetches live Open-Meteo air quality telemetry through the server proxy with
 * AbortController cancellation so rapid city switches never race.
 */
export function useAirQuality(location: CityLocation): UseAirQualityResult {
  const [snapshot, setSnapshot] = useState<AirQualitySnapshot>(() =>
    buildBaselineSnapshot(location),
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState<number>(0);
  const abortRef = useRef<AbortController | null>(null);

  const refresh = useCallback(() => {
    setRefreshTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);
    setError(null);
    // Immediately reflect the newly selected city baseline while live telemetry loads
    setSnapshot((prev) =>
      prev.location.id === location.id ? prev : buildBaselineSnapshot(location),
    );

    const params = new URLSearchParams({
      lat: String(location.latitude),
      lon: String(location.longitude),
      name: location.name,
      region: location.region,
      country: location.country,
      cityId: location.id,
    });

    fetch(`/api/air-quality?${params.toString()}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
      .then(async (res) => {
        if (!res.ok) {
          const body = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          throw new Error(body.error ?? `Air quality request failed (${res.status})`);
        }
        return (await res.json()) as AirQualitySnapshot;
      })
      .then((data) => {
        setSnapshot(data);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to sync live air quality data; showing baseline profile.',
        );
        setIsLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [
    location.id,
    location.latitude,
    location.longitude,
    location.name,
    location.region,
    location.country,
    refreshTick,
  ]);

  return { snapshot, isLoading, error, refresh };
}
