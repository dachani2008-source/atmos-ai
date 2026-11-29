import { useCallback, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AtmosAiCopilot } from './components/AtmosAiCopilot';
import { AtmosHero } from './components/AtmosHero';
import {
  AtmosMobileBottomNav,
  AtmosSidebar,
  AtmosTopHeader,
  type AtmosView,
} from './components/AtmosSidebar';
import { CleanAirPlaces } from './components/CleanAirPlaces';
import { CleanerRouteFinder } from './components/CleanerRouteFinder';
import { CommunityHub } from './components/CommunityHub';
import { ForecastTimeline } from './components/ForecastTimeline';
import { LiveAirMap } from './components/LiveAirMap';
import { NotificationCenter } from './components/NotificationCenter';
import { PollutionAnalytics } from './components/PollutionAnalytics';
import { SmartHealthCards } from './components/SmartHealthCards';
import { findSafeVentilationWindows } from './domain/aqi';
import { FEATURED_CITIES } from './domain/cities';
import { calculateImpactSummary } from './domain/impact';
import type {
  AiTailoredPlan,
  AqiScale,
  CityLocation,
  CleanAirPlace,
  CommunityReport,
  HouseholdProfile,
  NotificationPreferences,
  PaletteMode,
  SmartNotification,
} from './domain/types';
import { useAirQuality } from './hooks/useAirQuality';
import { usePersistentState } from './hooks/usePersistentState';
import { useRegionalIntelligence } from './hooks/useRegionalIntelligence';

const DEFAULT_PROFILE: HouseholdProfile = {
  groupScope: 'family',
  householdSize: 4,
  sensitiveGroups: ['children', 'elderly'],
  commuteMode: 'car',
  cookingFuel: 'lpg',
  purifierAccess: 'none',
  outdoorHoursPerDay: 2.5,
};

const DEFAULT_SELECTED_ACTIONS = [
  'corsi-rosenthal-hepa',
  'midday-ventilation-window',
  'shift-outdoor-exercise',
];

const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  aqiThreshold: 120,
  alertOnSpikes: true,
  alertOnCleanWindow: true,
  alertOnCleanerRoute: true,
};

export default function App() {
  const [activeView, setActiveView] = useState<AtmosView>('overview');
  const [selectedCity, setSelectedCity] = usePersistentState<CityLocation>(
    'atmos-city-v2',
    FEATURED_CITIES[0],
  );
  const [scale, setScale] = usePersistentState<AqiScale>(
    'atmos-scale-v2',
    'india',
  );
  const [paletteMode, setPaletteMode] = usePersistentState<PaletteMode>(
    'atmos-palette-mode-v1',
    'standard',
  );
  const [profile, setProfile] = usePersistentState<HouseholdProfile>(
    'atmos-profile-v2',
    DEFAULT_PROFILE,
  );
  const [selectedActionIds, setSelectedActionIds] = usePersistentState<string[]>(
    'atmos-actions-v3',
    DEFAULT_SELECTED_ACTIONS,
  );
  const [communityHouseholds, setCommunityHouseholds] =
    usePersistentState<number>('atmos-community-households-v2', 25);
  const [reports, setReports] = usePersistentState<CommunityReport[]>(
    'atmos-community-reports-v1',
    [],
  );
  const [notifPrefs, setNotifPrefs] =
    usePersistentState<NotificationPreferences>(
      'atmos-notif-prefs-v1',
      DEFAULT_NOTIFICATION_PREFS,
    );
  const [streakDays] = usePersistentState<number>('atmos-streak-days-v1', 3);

  // Copilot & Notifications Drawer state
  const [isCopilotOpen, setIsCopilotOpen] = useState(false);
  const [queuedPrompt, setQueuedPrompt] = useState<string | null>(null);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  // Map focus state (when user clicks "Map" on a cleaner nearby park)
  const [mapFocus, setMapFocus] = useState<{
    latitude: number;
    longitude: number;
    label?: string;
  } | null>(null);

  // GenAI Action Plan state
  const [aiPlan, setAiPlan] = useState<AiTailoredPlan | null>(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);

  // Live Open-Meteo primary snapshot + regional multi-point grid + parks
  const { snapshot, isLoading, error, refresh } = useAirQuality(selectedCity);
  const { stations, cleanPlaces, isLoadingGrid, isLoadingPlaces } =
    useRegionalIntelligence(selectedCity);

  const activeAqi = scale === 'india' ? snapshot.indiaAqi : snapshot.usAqi;

  const ventilation = useMemo(
    () => findSafeVentilationWindows(snapshot.hourly, scale),
    [snapshot.hourly, scale],
  );

  const impact = useMemo(
    () =>
      calculateImpactSummary({
        selectedActionIds,
        profile,
        ambientPm25: snapshot.pollutants.pm25,
        communityHouseholds,
      }),
    [selectedActionIds, profile, snapshot.pollutants.pm25, communityHouseholds],
  );

  // Derive Personal Exposure Score (0-100, higher = better protected)
  const exposureScore = useMemo(() => {
    const base = Math.max(25, Math.min(96, 100 - Math.round(activeAqi * 0.22)));
    const boost = Math.min(30, Math.round(impact.exposureReductionPct * 0.6));
    return Math.min(99, base + boost);
  }, [activeAqi, impact.exposureReductionPct]);

  // Generate real threshold-triggered Smart Notifications from live telemetry
  const notifications = useMemo<SmartNotification[]>(() => {
    const items: SmartNotification[] = [];

    if (activeAqi >= notifPrefs.aqiThreshold) {
      items.push({
        id: 'threshold-exceeded',
        kind: 'alert',
        severity: activeAqi >= 200 ? 'critical' : 'warning',
        title: `AQI ${activeAqi} exceeds your alert threshold (${notifPrefs.aqiThreshold})`,
        body: `PM2.5 is currently ${snapshot.pollutants.pm25} µg/m³ in ${snapshot.location.name}. Limit intense outdoor exertion and keep indoor filtration active.`,
        actionLabel: 'Ask ATMOS AI',
        targetView: 'overview',
      });
    }

    if (notifPrefs.alertOnSpikes && ventilation.peakAqi > activeAqi + 15) {
      items.push({
        id: 'forecast-spike',
        kind: 'spike',
        severity: 'warning',
        title: `Upcoming pollution spike near ${ventilation.peakHourLabel}`,
        body: `Hourly forecast projects AQI rising to ${ventilation.peakAqi}. Close windows ahead of ${ventilation.peakHourLabel} to prevent indoor infiltration.`,
        actionLabel: 'Inspect 24h Forecast',
        targetView: 'forecast',
      });
    }

    if (notifPrefs.alertOnCleanWindow) {
      items.push({
        id: 'clean-window',
        kind: 'window',
        severity: ventilation.isSafeToOpenWindows ? 'positive' : 'info',
        title: `Best airing window: ${ventilation.startLabel}–${ventilation.endLabel}`,
        body: ventilation.recommendation,
        actionLabel: 'Open Forecast',
        targetView: 'forecast',
      });
    }

    if (notifPrefs.alertOnCleanerRoute && cleanPlaces.length > 0) {
      const cleanest = cleanPlaces[0];
      const placeAqi = scale === 'india' ? cleanest.indiaAqi : cleanest.usAqi;
      items.push({
        id: 'cleaner-place',
        kind: 'route',
        severity: 'positive',
        title: `Cleaner nearby zone: ${cleanest.name} (AQI ${placeAqi})`,
        body: `${cleanest.distanceKm} km away · Best time: ${cleanest.bestTimeWindow}. Compare lower-exposure routes before heading out.`,
        actionLabel: 'Find Cleaner Route',
        targetView: 'routes',
      });
    }

    return items;
  }, [
    activeAqi,
    notifPrefs,
    snapshot.pollutants.pm25,
    snapshot.location.name,
    ventilation,
    cleanPlaces,
    scale,
  ]);

  const handleSelectView = useCallback((view: AtmosView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectCity = useCallback(
    (city: CityLocation) => {
      setSelectedCity(city);
      setMapFocus(null);
      setAiPlan(null);
      setPlanError(null);
    },
    [setSelectedCity],
  );

  const handleAskCopilot = useCallback((prompt: string) => {
    setQueuedPrompt(prompt);
    setIsCopilotOpen(true);
  }, []);

  const handleFocusPlaceOnMap = useCallback((place: CleanAirPlace) => {
    setMapFocus({
      latitude: place.latitude,
      longitude: place.longitude,
      label: place.name,
    });
    setActiveView('map');
  }, []);

  const handleToggleAction = useCallback(
    (actionId: string) => {
      setSelectedActionIds((prev) =>
        prev.includes(actionId)
          ? prev.filter((item) => item !== actionId)
          : [...prev, actionId],
      );
    },
    [setSelectedActionIds],
  );

  const handleResetActions = useCallback(() => {
    setSelectedActionIds([]);
  }, [setSelectedActionIds]);

  const handleAddReport = useCallback(
    (report: CommunityReport) => {
      setReports((prev) => [report, ...prev].slice(0, 30));
    },
    [setReports],
  );

  const handleUpvoteReport = useCallback(
    (id: string) => {
      setReports((prev) =>
        prev.map((rep) =>
          rep.id === id ? { ...rep, upvotes: rep.upvotes + 1 } : rep,
        ),
      );
    },
    [setReports],
  );

  const handleGeneratePlan = useCallback(async () => {
    setIsGeneratingPlan(true);
    setPlanError(null);
    try {
      const response = await fetch('/api/assistant/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cityName: snapshot.location.name,
          country: snapshot.location.country,
          usAqi: snapshot.usAqi,
          indiaAqi: snapshot.indiaAqi,
          pollutants: snapshot.pollutants,
          safeWindowLabel: `${ventilation.startLabel}–${ventilation.endLabel}`,
          profile,
          communityHouseholds,
        }),
      });
      const body = (await response.json().catch(() => ({}))) as
        | AiTailoredPlan
        | { error?: string };

      if (!response.ok) {
        const errMsg =
          'error' in body && body.error
            ? body.error
            : `Action plan request failed (${response.status}).`;
        throw new Error(errMsg);
      }

      setAiPlan(body as AiTailoredPlan);
    } catch (err: unknown) {
      setPlanError(
        err instanceof Error
          ? err.message
          : 'Unable to generate tailored plan right now.',
      );
    } finally {
      setIsGeneratingPlan(false);
    }
  }, [snapshot, ventilation, profile, communityHouseholds]);

  return (
    <div className="atmos-grain min-h-screen bg-[#080B10] text-[#F1F5F9]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#42E8FF] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-[#080B10]"
      >
        Skip to main content
      </a>

      {/* Desktop Left Sidebar */}
      <AtmosSidebar
        activeView={activeView}
        onSelectView={handleSelectView}
        selectedCity={selectedCity}
        onSelectCity={handleSelectCity}
        onOpenCopilot={() => setIsCopilotOpen(true)}
      />

      {/* Main Content Shell */}
      <div className="flex min-h-screen flex-col lg:pl-[240px]">
        <AtmosTopHeader
          selectedCity={selectedCity}
          onSelectCity={handleSelectCity}
          scale={scale}
          onChangeScale={setScale}
          paletteMode={paletteMode}
          onTogglePaletteMode={() =>
            setPaletteMode((prev) => (prev === 'standard' ? 'colorblind' : 'standard'))
          }
          isLoading={isLoading}
          onRefresh={refresh}
          unreadNotifications={notifications.length}
          onOpenNotifications={() => setIsNotificationsOpen(true)}
        />

        <main
          id="main-content"
          className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-7 px-4 py-6 pb-24 sm:px-6 lg:py-8 lg:pb-12"
        >
          {error && (
            <div
              role="status"
              className="rounded-xl border border-[#FFC857]/35 bg-[#FFC857]/10 px-4 py-3 text-xs text-[#FFE5A3]"
            >
              {error} Showing baseline environmental profile for{' '}
              {snapshot.location.name}.
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col gap-7"
            >
              {activeView === 'overview' && (
                <>
                  <AtmosHero
                    snapshot={snapshot}
                    scale={scale}
                    paletteMode={paletteMode}
                    projectedIndoorPm25={impact.projectedIndoorPm25}
                    committedCount={selectedActionIds.length}
                    isLoading={isLoading}
                    onAskCopilot={handleAskCopilot}
                    onOpenMap={() => handleSelectView('map')}
                    onOpenRoutes={() => handleSelectView('routes')}
                  />

                  <SmartHealthCards
                    snapshot={snapshot}
                    scale={scale}
                    paletteMode={paletteMode}
                    profile={profile}
                    onAskCopilot={handleAskCopilot}
                  />

                  <LiveAirMap
                    centerCity={selectedCity}
                    stations={stations}
                    scale={scale}
                    paletteMode={paletteMode}
                    isLoading={isLoadingGrid}
                    heightClass="h-[380px]"
                    onSelectLocationFromGeo={handleSelectCity}
                  />

                  <ForecastTimeline
                    snapshot={snapshot}
                    scale={scale}
                    paletteMode={paletteMode}
                    compact
                  />

                  <CleanAirPlaces
                    places={cleanPlaces}
                    scale={scale}
                    paletteMode={paletteMode}
                    isLoading={isLoadingPlaces}
                    onFocusOnMap={handleFocusPlaceOnMap}
                  />
                </>
              )}

              {activeView === 'map' && (
                <>
                  <LiveAirMap
                    centerCity={selectedCity}
                    stations={stations}
                    scale={scale}
                    paletteMode={paletteMode}
                    isLoading={isLoadingGrid}
                    heightClass="h-[520px]"
                    focusCoords={mapFocus}
                    onSelectLocationFromGeo={handleSelectCity}
                  />
                  <CleanAirPlaces
                    places={cleanPlaces}
                    scale={scale}
                    paletteMode={paletteMode}
                    isLoading={isLoadingPlaces}
                    onFocusOnMap={handleFocusPlaceOnMap}
                  />
                </>
              )}

              {activeView === 'forecast' && (
                <>
                  <ForecastTimeline
                    snapshot={snapshot}
                    scale={scale}
                    paletteMode={paletteMode}
                  />
                  <SmartHealthCards
                    snapshot={snapshot}
                    scale={scale}
                    paletteMode={paletteMode}
                    profile={profile}
                    onAskCopilot={handleAskCopilot}
                  />
                </>
              )}

              {activeView === 'insights' && (
                <PollutionAnalytics
                  snapshot={snapshot}
                  scale={scale}
                  paletteMode={paletteMode}
                  profile={profile}
                  selectedActionIds={selectedActionIds}
                  communityHouseholds={communityHouseholds}
                  streakDays={streakDays}
                />
              )}

              {activeView === 'routes' && (
                <CleanerRouteFinder
                  originCity={selectedCity}
                  stations={stations}
                  cleanPlaces={cleanPlaces}
                  scale={scale}
                  isLoadingGrid={isLoadingGrid}
                />
              )}

              {activeView === 'community' && (
                <CommunityHub
                  snapshot={snapshot}
                  scale={scale}
                  profile={profile}
                  onChangeProfile={setProfile}
                  selectedActionIds={selectedActionIds}
                  onToggleAction={handleToggleAction}
                  onResetActions={handleResetActions}
                  communityHouseholds={communityHouseholds}
                  onChangeCommunityHouseholds={setCommunityHouseholds}
                  aiPlan={aiPlan}
                  isGeneratingPlan={isGeneratingPlan}
                  planError={planError}
                  onGeneratePlan={handleGeneratePlan}
                  reports={reports}
                  onAddReport={handleAddReport}
                  onUpvoteReport={handleUpvoteReport}
                  streakDays={streakDays}
                  exposureScore={exposureScore}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <AtmosMobileBottomNav
        activeView={activeView}
        onSelectView={handleSelectView}
      />

      {/* Floating ATMOS AI Environmental Copilot */}
      <AtmosAiCopilot
        isOpen={isCopilotOpen}
        onOpen={() => setIsCopilotOpen(true)}
        onClose={() => setIsCopilotOpen(false)}
        queuedPrompt={queuedPrompt}
        onConsumeQueuedPrompt={() => setQueuedPrompt(null)}
        snapshot={snapshot}
        scale={scale}
        safeWindowLabel={`${ventilation.startLabel}–${ventilation.endLabel}`}
        cleanPlaces={cleanPlaces}
        profile={profile}
      />

      {/* Slide-Over Smart Notifications Drawer */}
      <NotificationCenter
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        notifications={notifications}
        prefs={notifPrefs}
        onChangePrefs={setNotifPrefs}
        onNavigateView={handleSelectView}
      />
    </div>
  );
}
