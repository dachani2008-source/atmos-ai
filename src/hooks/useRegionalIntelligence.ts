import { useEffect, useState } from 'react';
import type {
  CityLocation,
  CleanAirPlace,
  MapStationPoint,
} from '../domain/types';

export interface RegionalIntelligenceState {
  stations: MapStationPoint[];
  cleanPlaces: CleanAirPlace[];
  isLoadingGrid: boolean;
  isLoadingPlaces: boolean;
}

/**
 * Fetches live multi-point Open-Meteo AQI grid and nearby clean-air parks
 * for the selected city with AbortController cancellation.
 */
export function useRegionalIntelligence(
  location: CityLocation,
): RegionalIntelligenceState {
  const [stations, setStations] = useState<MapStationPoint[]>([]);
  const [cleanPlaces, setCleanPlaces] = useState<CleanAirPlace[]>([]);
  const [isLoadingGrid, setIsLoadingGrid] = useState<boolean>(true);
  const [isLoadingPlaces, setIsLoadingPlaces] = useState<boolean>(true);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoadingGrid(true);
    setIsLoadingPlaces(true);

    const params = new URLSearchParams({
      lat: String(location.latitude),
      lon: String(location.longitude),
      name: location.name,
    });

    fetch(`/api/air-quality/grid?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : { stations: [] }))
      .then((data: { stations?: MapStationPoint[] }) => {
        setStations(data.stations ?? []);
        setIsLoadingGrid(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setStations([]);
        setIsLoadingGrid(false);
      });

    fetch(`/api/places/cleaner?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : { places: [] }))
      .then((data: { places?: CleanAirPlace[] }) => {
        setCleanPlaces(data.places ?? []);
        setIsLoadingPlaces(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setCleanPlaces([]);
        setIsLoadingPlaces(false);
      });

    return () => controller.abort();
  }, [location.latitude, location.longitude, location.name]);

  return { stations, cleanPlaces, isLoadingGrid, isLoadingPlaces };
}
