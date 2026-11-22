import { useEffect, useId, useRef, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { FEATURED_CITIES } from '../domain/cities';
import type { AqiScale, CityLocation } from '../domain/types';

interface CitySearchBarProps {
  selectedCity: CityLocation;
  onSelectCity: (city: CityLocation) => void;
  scale: AqiScale;
  onChangeScale: (scale: AqiScale) => void;
  isLoading: boolean;
  onRefresh: () => void;
}

export function CitySearchBar({
  selectedCity,
  onSelectCity,
  scale,
  onChangeScale,
  isLoading,
  onRefresh,
}: CitySearchBarProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CityLocation[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputId = useId();
  const listboxId = useId();

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearchError(null);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setIsSearching(true);
      setSearchError(null);

      fetch(`/api/cities/search?q=${encodeURIComponent(trimmed)}`, {
        signal: controller.signal,
      })
        .then(async (res) => {
          if (!res.ok) {
            throw new Error('Could not search cities right now.');
          }
          return (await res.json()) as { results: CityLocation[] };
        })
        .then((data) => {
          setResults(data.results);
          setIsDropdownOpen(true);
          setIsSearching(false);
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === 'AbortError') {
            return;
          }
          setSearchError(
            err instanceof Error ? err.message : 'City search failed.',
          );
          setIsSearching(false);
        });
    }, 280);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleChooseCity = (city: CityLocation) => {
    onSelectCity(city);
    setQuery('');
    setResults([]);
    setIsDropdownOpen(false);
  };

  return (
    <section
      aria-label="Location and AQI index controls"
      className="flex flex-col gap-4 border-b border-emerald-200/10 pb-6"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Live City Search Input */}
        <div ref={containerRef} className="relative w-full lg:max-w-md">
          <label htmlFor={inputId} className="sr-only">
            Search any city for live air quality telemetry
          </label>
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#8AA89E]"
              aria-hidden="true"
            />
            <input
              id={inputId}
              type="search"
              role="combobox"
              aria-expanded={isDropdownOpen && results.length > 0}
              aria-controls={listboxId}
              aria-autocomplete="list"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => {
                if (results.length > 0) setIsDropdownOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setIsDropdownOpen(false);
                } else if (e.key === 'Enter' && results.length > 0) {
                  e.preventDefault();
                  handleChooseCity(results[0]);
                }
              }}
              placeholder="Search any city (e.g. Mumbai, Kolkata, London)..."
              className="min-h-[44px] w-full rounded-lg border border-emerald-200/15 bg-[#0E1F1C] py-2.5 pr-4 pl-10 text-sm text-[#F2F7F5] placeholder-[#8AA89E] transition-colors hover:border-emerald-200/25 focus:border-emerald-400"
            />
          </div>

          {isDropdownOpen && (results.length > 0 || isSearching || searchError) && (
            <div
              id={listboxId}
              role="listbox"
              aria-label="Matching cities"
              className="absolute right-0 left-0 z-20 mt-1.5 overflow-hidden rounded-lg border border-emerald-200/15 bg-[#0E1F1C] shadow-xl"
            >
              {isSearching && (
                <p className="px-4 py-3 text-xs text-[#A3BEB5]">
                  Searching locations...
                </p>
              )}
              {searchError && (
                <p role="alert" className="px-4 py-3 text-xs text-rose-300">
                  {searchError}
                </p>
              )}
              {!isSearching &&
                !searchError &&
                results.map((city) => (
                  <button
                    key={city.id}
                    type="button"
                    role="option"
                    aria-selected={city.id === selectedCity.id}
                    onClick={() => handleChooseCity(city)}
                    className="flex min-h-[44px] w-full items-center justify-between border-b border-emerald-200/10 px-4 py-2.5 text-left text-sm text-[#F2F7F5] transition-colors last:border-b-0 hover:bg-emerald-400/10 cursor-pointer"
                  >
                    <span className="font-medium">{city.name}</span>
                    <span className="text-xs text-[#8AA89E]">
                      {[city.region, city.country].filter(Boolean).join(', ')}
                    </span>
                  </button>
                ))}
            </div>
          )}
        </div>

        {/* Scale Segmented Control + Live Refresh */}
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Air quality index scale"
            className="inline-flex items-center rounded-lg border border-emerald-200/15 bg-[#0E1F1C] p-1"
          >
            <button
              type="button"
              aria-pressed={scale === 'india'}
              onClick={() => onChangeScale('india')}
              className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                scale === 'india'
                  ? 'bg-emerald-400/20 text-emerald-200'
                  : 'text-[#A3BEB5] hover:text-[#F2F7F5]'
              }`}
            >
              India NAQI
            </button>
            <button
              type="button"
              aria-pressed={scale === 'us'}
              onClick={() => onChangeScale('us')}
              className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                scale === 'us'
                  ? 'bg-emerald-400/20 text-emerald-200'
                  : 'text-[#A3BEB5] hover:text-[#F2F7F5]'
              }`}
            >
              US EPA AQI
            </button>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            aria-label="Refresh live air quality readings"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-emerald-200/15 bg-[#0E1F1C] px-3.5 py-2 text-xs font-medium text-[#D6E6E0] transition-colors hover:border-emerald-200/30 hover:text-white disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Quick Monitored Cities Bar */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Featured monitored cities">
        <span className="mr-1 text-xs font-medium text-[#8AA89E]">
          Monitored cities:
        </span>
        {FEATURED_CITIES.map((city) => {
          const isSelected = city.id === selectedCity.id;
          return (
            <button
              key={city.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => handleChooseCity(city)}
              className={`min-h-[36px] rounded-md border px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isSelected
                  ? 'border-emerald-400/50 bg-emerald-400/15 text-emerald-200'
                  : 'border-emerald-200/10 bg-transparent text-[#A3BEB5] hover:border-emerald-200/25 hover:text-[#F2F7F5]'
              }`}
            >
              {city.name}
            </button>
          );
        })}
      </div>
    </section>
  );
}
