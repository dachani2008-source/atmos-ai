import { useCallback, useMemo, useState } from 'react';
import { AiActionPlanView } from './components/AiActionPlanView';
import { AqiOverviewPanel } from './components/AqiOverviewPanel';
import { CitySearchBar } from './components/CitySearchBar';
import { ImpactSimulator } from './components/ImpactSimulator';
import { ProfileConfigurator } from './components/ProfileConfigurator';
import { SmogAdvisorChat } from './components/SmogAdvisorChat';
import { TopBar, type ActiveTab } from './components/TopBar';
import { findSafeVentilationWindows } from './domain/aqi';
import { FEATURED_CITIES } from './domain/cities';
import type {
  AdvisorMessage,
  AiTailoredPlan,
  AqiScale,
  CityLocation,
  HouseholdProfile,
} from './domain/types';
import { useAirQuality } from './hooks/useAirQuality';
import { usePersistentState } from './hooks/usePersistentState';

const DEFAULT_PROFILE: HouseholdProfile = {
  groupScope: 'family',
  householdSize: 4,
  sensitiveGroups: ['children', 'elderly'],
  commuteMode: 'car',
  cookingFuel: 'lpg',
  purifierAccess: 'none',
  outdoorHoursPerDay: 2,
};

const DEFAULT_SELECTED_ACTIONS = [
  'midday-ventilation-window',
  'corsi-rosenthal-hepa',
  'kitchen-exhaust-lid',
];

function isValidProfile(value: unknown): value is HouseholdProfile {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<HouseholdProfile>;
  return (
    typeof candidate.groupScope === 'string' &&
    typeof candidate.commuteMode === 'string' &&
    typeof candidate.cookingFuel === 'string' &&
    typeof candidate.purifierAccess === 'string' &&
    Array.isArray(candidate.sensitiveGroups) &&
    typeof candidate.outdoorHoursPerDay === 'number'
  );
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [selectedCity, setSelectedCity] = useState<CityLocation>(
    FEATURED_CITIES[0],
  );
  const [scale, setScale] = usePersistentState<AqiScale>(
    'uaqa:aqi-scale',
    'india',
    (v): v is AqiScale => v === 'us' || v === 'india',
  );
  const [profile, setProfile] = usePersistentState<HouseholdProfile>(
    'uaqa:profile',
    DEFAULT_PROFILE,
    isValidProfile,
  );
  const [selectedActionIds, setSelectedActionIds] = usePersistentState<string[]>(
    'uaqa:committed-actions',
    DEFAULT_SELECTED_ACTIONS,
    isStringArray,
  );
  const [communityHouseholds, setCommunityHouseholds] =
    usePersistentState<number>(
      'uaqa:community-households',
      25,
      (v): v is number => typeof v === 'number' && v >= 1 && v <= 200,
    );

  const [aiPlan, setAiPlan] = useState<AiTailoredPlan | null>(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [advisorMessages, setAdvisorMessages] = useState<AdvisorMessage[]>([]);

  const { snapshot, isLoading, error, refresh } = useAirQuality(selectedCity);

  const activeAqi = scale === 'india' ? snapshot.indiaAqi : snapshot.usAqi;
  const ventilation = useMemo(
    () => findSafeVentilationWindows(snapshot.hourly, scale),
    [snapshot.hourly, scale],
  );
  const safeWindowLabel = `${ventilation.startLabel}–${ventilation.endLabel}`;

  const handleToggleAction = useCallback(
    (actionId: string) => {
      setSelectedActionIds((prev) =>
        prev.includes(actionId)
          ? prev.filter((id) => id !== actionId)
          : [...prev, actionId],
      );
    },
    [setSelectedActionIds],
  );

  const handleResetActions = useCallback(() => {
    setSelectedActionIds([]);
  }, [setSelectedActionIds]);

  const handleGeneratePlan = useCallback(async () => {
    setActiveTab('plan');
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
          safeWindowLabel,
          profile,
          communityHouseholds,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as
        | AiTailoredPlan
        | { error?: string };

      if (!response.ok || !('lowEmissionRoutines' in data)) {
        const message =
          'error' in data && data.error
            ? data.error
            : `Failed to generate plan (${response.status}).`;
        throw new Error(message);
      }

      setAiPlan(data);
    } catch (err: unknown) {
      setPlanError(
        err instanceof Error
          ? err.message
          : 'Unable to reach the AI planner right now.',
      );
    } finally {
      setIsGeneratingPlan(false);
    }
  }, [
    snapshot.location.name,
    snapshot.location.country,
    snapshot.usAqi,
    snapshot.indiaAqi,
    snapshot.pollutants,
    safeWindowLabel,
    profile,
    communityHouseholds,
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-[#081412] text-[#F2F7F5]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-emerald-400 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#04120E]"
      >
        Skip to main content
      </a>

      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onGeneratePlan={() => void handleGeneratePlan()}
        isGeneratingPlan={isGeneratingPlan}
      />

      <main
        id="main-content"
        className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-6 sm:px-6 sm:py-8"
      >
        <CitySearchBar
          selectedCity={selectedCity}
          onSelectCity={(city) => {
            setSelectedCity(city);
            setAiPlan(null);
            setPlanError(null);
          }}
          scale={scale}
          onChangeScale={setScale}
          isLoading={isLoading}
          onRefresh={refresh}
        />

        {activeTab === 'overview' && (
          <AqiOverviewPanel
            snapshot={snapshot}
            scale={scale}
            isLoading={isLoading}
            error={error}
            onNavigateToRoutines={() => setActiveTab('routines')}
            onGeneratePlan={() => void handleGeneratePlan()}
          />
        )}

        {activeTab === 'routines' && (
          <div className="flex flex-col gap-8">
            <ProfileConfigurator profile={profile} onChange={setProfile} />
            <ImpactSimulator
              profile={profile}
              activeAqi={activeAqi}
              ambientPm25={snapshot.pollutants.pm25}
              selectedActionIds={selectedActionIds}
              onToggleAction={handleToggleAction}
              onResetActions={handleResetActions}
              communityHouseholds={communityHouseholds}
              onChangeCommunityHouseholds={setCommunityHouseholds}
            />
          </div>
        )}

        {activeTab === 'plan' && (
          <div className="flex flex-col gap-8">
            <ProfileConfigurator profile={profile} onChange={setProfile} />
            <AiActionPlanView
              cityName={snapshot.location.name}
              activeAqi={activeAqi}
              plan={aiPlan}
              isLoading={isGeneratingPlan}
              error={planError}
              onGenerate={() => void handleGeneratePlan()}
            />
          </div>
        )}

        {activeTab === 'advisor' && (
          <SmogAdvisorChat
            cityName={snapshot.location.name}
            usAqi={snapshot.usAqi}
            indiaAqi={snapshot.indiaAqi}
            pm25={snapshot.pollutants.pm25}
            safeWindowLabel={safeWindowLabel}
            profile={profile}
            messages={advisorMessages}
            onAddMessages={setAdvisorMessages}
          />
        )}
      </main>

      <footer className="mt-12 border-t border-emerald-200/10 py-6">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 text-xs text-[#8AA89E] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            Urban Air Quality Assistant · Telemetry via Open-Meteo · Guidance
            aligned with WHO &amp; CPCB air quality standards
          </p>
          <p>Informational guidance only; consult a physician for acute respiratory symptoms.</p>
        </div>
      </footer>
    </div>
  );
}
