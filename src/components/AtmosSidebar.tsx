import { useEffect, useId, useRef, useState } from 'react';
import {
  Activity,
  Bell,
  Clock3,
  Compass,
  Eye,
  LayoutDashboard,
  MapPin,
  RefreshCw,
  Route,
  Search,
  Sparkles,
  Users,
  Wind,
} from 'lucide-react';
import { motion } from 'motion/react';
import { FEATURED_CITIES } from '../domain/cities';
import { triggerHaptic } from '../domain/haptics';
import type { AqiScale, CityLocation, PaletteMode } from '../domain/types';

export type AtmosView =
  | 'overview'
  | 'map'
  | 'forecast'
  | 'insights'
  | 'routes'
  | 'community';

interface AtmosNavProps {
  activeView: AtmosView;
  onSelectView: (view: AtmosView) => void;
  selectedCity: CityLocation;
  onSelectCity: (city: CityLocation) => void;
  scale: AqiScale;
  onChangeScale: (scale: AqiScale) => void;
  paletteMode: PaletteMode;
  onTogglePaletteMode: () => void;
  isLoading: boolean;
  onRefresh: () => void;
  unreadNotifications: number;
  onOpenNotifications: () => void;
  onOpenCopilot: () => void;
}

const NAV_ITEMS: ReadonlyArray<{
  id: AtmosView;
  label: string;
  mobileLabel: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', mobileLabel: 'Overview', icon: LayoutDashboard },
  { id: 'map', label: 'Live Map', mobileLabel: 'Map', icon: Compass },
  { id: 'forecast', label: 'Forecast', mobileLabel: 'Forecast', icon: Clock3 },
  { id: 'insights', label: 'Insights', mobileLabel: 'Insights', icon: Activity },
  { id: 'routes', label: 'Cleaner Routes', mobileLabel: 'Routes', icon: Route },
  { id: 'community', label: 'Community', mobileLabel: 'Community', icon: Users },
];

export function AtmosSidebar({
  activeView,
  onSelectView,
  selectedCity,
  onSelectCity,
  onOpenCopilot,
}: Pick<
  AtmosNavProps,
  'activeView' | 'onSelectView' | 'selectedCity' | 'onSelectCity' | 'onOpenCopilot'
>) {
  return (
    <aside
      aria-label="Primary sidebar navigation"
      className="fixed inset-y-0 left-0 z-30 hidden w-[240px] flex-col justify-between border-r border-white/[0.08] bg-[#0B0F16]/95 px-4 py-6 backdrop-blur-xl lg:flex"
    >
      <div className="flex flex-col gap-8">
        {/* ATMOS Brand Mark */}
        <a
          href="#main-content"
          onClick={(e) => {
            e.preventDefault();
            triggerHaptic('light');
            onSelectView('overview');
          }}
          className="flex items-center gap-3 px-2"
        >
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#42E8FF]/30 bg-gradient-to-br from-[#42E8FF]/20 to-[#18222D] text-[#42E8FF] shadow-[0_0_24px_rgba(66,232,255,0.18)]"
          >
            <Wind className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <span className="block font-display text-lg font-bold tracking-tight text-white">
              ATMOS
            </span>
            <span className="block text-[11px] font-medium text-[#92A0B2]">
              Environmental Intelligence
            </span>
          </div>
        </a>

        {/* Navigation Links */}
        <nav aria-label="Command views" className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <motion.button
                key={item.id}
                type="button"
                whileTap={{ scale: 0.98 }}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  triggerHaptic('light');
                  onSelectView(item.id);
                }}
                className={`group relative flex min-h-[42px] items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#18222D] text-white'
                    : 'text-[#92A0B2] hover:bg-white/[0.04] hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl border border-[#42E8FF]/30 bg-[#18222D]"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  className={`relative z-10 h-4 w-4 shrink-0 transition-colors ${
                    isActive
                      ? 'text-[#42E8FF]'
                      : 'text-[#92A0B2] group-hover:text-white'
                  }`}
                  aria-hidden="true"
                />
                <span className="relative z-10 whitespace-nowrap">
                  {item.label}
                </span>
              </motion.button>
            );
          })}
        </nav>

        {/* Quick Monitored Regions */}
        <div className="border-t border-white/[0.08] pt-5">
          <p className="px-2 text-[11px] font-medium text-[#92A0B2]">
            Monitored Regions
          </p>
          <div className="mt-2.5 flex flex-col gap-0.5">
            {FEATURED_CITIES.map((city) => {
              const selected = city.id === selectedCity.id;
              return (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    onSelectCity(city);
                  }}
                  className={`flex min-h-[34px] items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#42E8FF]/12 text-[#42E8FF]'
                      : 'text-[#92A0B2] hover:bg-white/[0.04] hover:text-white'
                  }`}
                >
                  <span className="truncate">{city.name}</span>
                  <span className="text-[10px] text-[#92A0B2]">
                    {city.country.slice(0, 3)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sidebar ATMOS AI Trigger */}
      <motion.button
        type="button"
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => {
          triggerHaptic('soft');
          onOpenCopilot();
        }}
        className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#42E8FF]/35 bg-gradient-to-r from-[#42E8FF]/15 to-[#B8FF5C]/10 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-[#42E8FF]/60 cursor-pointer"
      >
        <Sparkles className="h-4 w-4 text-[#42E8FF]" aria-hidden="true" />
        <span>Ask ATMOS AI</span>
      </motion.button>
    </aside>
  );
}

export function AtmosTopHeader({
  selectedCity,
  onSelectCity,
  scale,
  onChangeScale,
  paletteMode,
  onTogglePaletteMode,
  isLoading,
  onRefresh,
  unreadNotifications,
  onOpenNotifications,
}: Omit<AtmosNavProps, 'activeView' | 'onSelectView' | 'onOpenCopilot'>) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CityLocation[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const searchId = useId();
  const listId = useId();

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setIsSearching(true);
      fetch(`/api/cities/search?q=${encodeURIComponent(trimmed)}`, {
        signal: controller.signal,
      })
        .then((res) => (res.ok ? res.json() : { results: [] }))
        .then((data: { results?: CityLocation[] }) => {
          setResults(data.results ?? []);
          setIsOpen(true);
          setIsSearching(false);
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setIsSearching(false);
        });
    }, 260);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    const closeOutside = (event: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', closeOutside);
    return () => document.removeEventListener('mousedown', closeOutside);
  }, []);

  const choose = (city: CityLocation) => {
    triggerHaptic('soft');
    onSelectCity(city);
    setQuery('');
    setResults([]);
    setIsOpen(false);
  };

  return (
    <header className="sticky top-0 z-20 border-b border-white/[0.07] bg-[#080B10]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-6 lg:flex-nowrap lg:gap-6">
        {/* Mobile Brand + Active Location */}
        <div className="flex items-center gap-2.5 lg:hidden">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#42E8FF]/30 bg-[#18222D] text-[#42E8FF]"
          >
            <Wind className="h-4 w-4" />
          </span>
          <span className="font-display text-base font-bold tracking-tight text-white">
            ATMOS
          </span>
        </div>

        {/* Active Location + Search Combobox (Responsive mobile + desktop) */}
        <div
          ref={boxRef}
          className="relative order-3 flex w-full items-center gap-3 md:order-none md:flex-1 md:max-w-md"
        >
          <label htmlFor={searchId} className="sr-only">
            Search any global city for live air quality
          </label>
          <div className="relative w-full">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#92A0B2]"
              aria-hidden="true"
            />
            <input
              id={searchId}
              type="search"
              role="combobox"
              aria-expanded={isOpen && results.length > 0}
              aria-controls={listId}
              aria-autocomplete="list"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => {
                if (results.length > 0) setIsOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setIsOpen(false);
                if (e.key === 'Enter' && results.length > 0) {
                  e.preventDefault();
                  choose(results[0]);
                }
              }}
              placeholder={`Search city (Active: ${selectedCity.name})...`}
              className="min-h-[40px] w-full rounded-xl border border-white/[0.09] bg-[#111720] py-2 pr-3 pl-10 text-sm text-white placeholder-[#92A0B2] transition-colors hover:border-white/20 focus:border-[#42E8FF]"
            />
          </div>

          {isOpen && (results.length > 0 || isSearching) && (
            <div
              id={listId}
              role="listbox"
              aria-label="Matching cities"
              className="absolute top-full right-0 left-0 z-30 mt-2 overflow-hidden rounded-xl border border-white/12 bg-[#111720] shadow-2xl"
            >
              {isSearching ? (
                <p className="px-4 py-3 text-xs text-[#92A0B2]">
                  Searching global airsheds...
                </p>
              ) : (
                results.map((city) => (
                  <button
                    key={city.id}
                    type="button"
                    role="option"
                    aria-selected={city.id === selectedCity.id}
                    onClick={() => choose(city)}
                    className="flex min-h-[42px] w-full items-center justify-between border-b border-white/[0.06] px-4 py-2.5 text-left text-sm text-white transition-colors last:border-b-0 hover:bg-[#18222D] cursor-pointer"
                  >
                    <span className="flex items-center gap-2 font-medium">
                      <MapPin className="h-3.5 w-3.5 text-[#42E8FF]" aria-hidden="true" />
                      {city.name}
                    </span>
                    <span className="text-xs text-[#92A0B2]">
                      {[city.region, city.country].filter(Boolean).join(', ')}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Right Utility Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Air quality index standard"
            className="inline-flex items-center rounded-xl border border-white/[0.09] bg-[#111720] p-0.5"
          >
            <button
              type="button"
              aria-pressed={scale === 'india'}
              onClick={() => {
                triggerHaptic('light');
                onChangeScale('india');
              }}
              className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                scale === 'india'
                  ? 'bg-[#18222D] text-[#42E8FF]'
                  : 'text-[#92A0B2] hover:text-white'
              }`}
            >
              NAQI
            </button>
            <button
              type="button"
              aria-pressed={scale === 'us'}
              onClick={() => {
                triggerHaptic('light');
                onChangeScale('us');
              }}
              className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                scale === 'us'
                  ? 'bg-[#18222D] text-[#42E8FF]'
                  : 'text-[#92A0B2] hover:text-white'
              }`}
            >
              US AQI
            </button>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            aria-pressed={paletteMode === 'colorblind'}
            onClick={() => {
              triggerHaptic('light');
              onTogglePaletteMode();
            }}
            title={
              paletteMode === 'colorblind'
                ? 'Switch to standard 6-tier AQI palette'
                : 'Enable Deuteranopia colorblind-safe AQI palette'
            }
            aria-label={
              paletteMode === 'colorblind'
                ? 'Colorblind-safe palette enabled; click for standard palette'
                : 'Enable colorblind-safe AQI palette'
            }
            className={`inline-flex h-[38px] items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              paletteMode === 'colorblind'
                ? 'border-[#2DD4BF]/60 bg-[#2DD4BF]/15 text-[#2DD4BF]'
                : 'border-white/[0.09] bg-[#111720] text-[#92A0B2] hover:border-white/20 hover:text-white'
            }`}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">
              {paletteMode === 'colorblind' ? 'CB-Safe' : 'Vision'}
            </span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => {
              triggerHaptic('soft');
              onRefresh();
            }}
            disabled={isLoading}
            aria-label="Refresh live air quality telemetry"
            className="flex h-[38px] w-[38px] items-center justify-center rounded-xl border border-white/[0.09] bg-[#111720] text-[#92A0B2] transition-colors hover:border-white/20 hover:text-white disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? 'animate-spin text-[#42E8FF]' : ''}`}
              aria-hidden="true"
            />
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => {
              triggerHaptic('soft');
              onOpenNotifications();
            }}
            aria-label={`Open smart notifications (${unreadNotifications} active alerts)`}
            className="relative flex h-[38px] w-[38px] items-center justify-center rounded-xl border border-white/[0.09] bg-[#111720] text-[#92A0B2] transition-colors hover:border-[#42E8FF]/40 hover:text-white cursor-pointer"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {unreadNotifications > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#FF5364] px-1 font-mono text-[10px] font-bold text-white tabular-nums">
                {unreadNotifications}
              </span>
            )}
          </motion.button>
        </div>
      </div>
    </header>
  );
}

export function AtmosMobileBottomNav({
  activeView,
  onSelectView,
}: Pick<AtmosNavProps, 'activeView' | 'onSelectView'>) {
  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-white/[0.09] bg-[#0B0F16]/95 px-1 py-1.5 backdrop-blur-xl lg:hidden"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = activeView === item.id;
        return (
          <button
            key={item.id}
            type="button"
            aria-current={isActive ? 'page' : undefined}
            onClick={() => {
              triggerHaptic('light');
              onSelectView(item.id);
            }}
            className={`flex min-h-[46px] flex-col items-center justify-center gap-1 rounded-lg px-1 py-1 text-[10px] font-semibold transition-colors cursor-pointer ${
              isActive ? 'text-[#42E8FF]' : 'text-[#92A0B2] hover:text-white'
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{item.mobileLabel}</span>
          </button>
        );
      })}
    </nav>
  );
}
