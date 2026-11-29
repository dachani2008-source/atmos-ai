import { useId, useMemo, useState } from 'react';
import { Check, Users } from 'lucide-react';
import { triggerHaptic } from '../domain/haptics';
import {
  calculateImpactSummary,
  recommendActionsForProfile,
} from '../domain/impact';
import type { ActionCategory, HouseholdProfile } from '../domain/types';

interface ImpactSimulatorProps {
  profile: HouseholdProfile;
  activeAqi: number;
  ambientPm25: number;
  selectedActionIds: string[];
  onToggleAction: (actionId: string) => void;
  onResetActions: () => void;
  communityHouseholds: number;
  onChangeCommunityHouseholds: (count: number) => void;
}

type CategoryFilter = 'all' | ActionCategory;

const CATEGORY_TABS: ReadonlyArray<{ id: CategoryFilter; label: string }> = [
  { id: 'all', label: 'All Actions' },
  { id: 'low-emission-routine', label: 'Low-Emission Routines' },
  { id: 'indoor-hack', label: 'Indoor Air Hacks' },
  { id: 'sustainable-alternative', label: 'Sustainable Alternatives' },
];

const CATEGORY_LABEL: Record<ActionCategory, string> = {
  'low-emission-routine': 'Low-Emission Routine',
  'indoor-hack': 'Indoor Air Hack',
  'sustainable-alternative': 'Sustainable Alternative',
};

export function ImpactSimulator({
  profile,
  activeAqi,
  ambientPm25,
  selectedActionIds,
  onToggleAction,
  onResetActions,
  communityHouseholds,
  onChangeCommunityHouseholds,
}: ImpactSimulatorProps) {
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const sliderId = useId();

  const rankedActions = useMemo(
    () => recommendActionsForProfile(profile, activeAqi),
    [profile, activeAqi],
  );

  const visibleActions = useMemo(
    () =>
      filter === 'all'
        ? rankedActions
        : rankedActions.filter((item) => item.category === filter),
    [rankedActions, filter],
  );

  const impact = useMemo(
    () =>
      calculateImpactSummary({
        selectedActionIds,
        profile,
        ambientPm25,
        communityHouseholds,
      }),
    [selectedActionIds, profile, ambientPm25, communityHouseholds],
  );

  const selectedSet = useMemo(
    () => new Set(selectedActionIds),
    [selectedActionIds],
  );

  const indoorRemainingPct =
    impact.baselineIndoorPm25 > 0
      ? Math.max(
          8,
          Math.round(
            (impact.projectedIndoorPm25 / impact.baselineIndoorPm25) * 100,
          ),
        )
      : 100;

  const doseRemainingPct =
    impact.baselineDailyDoseUg > 0
      ? Math.max(
          8,
          Math.round(
            (impact.projectedDailyDoseUg / impact.baselineDailyDoseUg) * 100,
          ),
        )
      : 100;

  return (
    <section
      aria-labelledby="simulator-heading"
      className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
    >
      {/* Left 7 cols: Prioritized Action Checklist */}
      <div className="flex flex-col gap-4 lg:col-span-7">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="simulator-heading"
              className="text-lg font-bold text-white"
            >
              Tailored Routines, Indoor Hacks &amp; Sustainable Swaps
            </h2>
            <p className="mt-1 text-xs text-[#92A0B2]">
              Ranked for your lifestyle and current AQI ({activeAqi}). Toggle
              choices below to simulate their direct health and emissions impact.
            </p>
          </div>

          {selectedActionIds.length > 0 && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onResetActions();
              }}
              className="self-start text-xs font-semibold text-[#42E8FF] underline underline-offset-4 hover:text-[#B8FF5C] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Clear selections ({selectedActionIds.length})
            </button>
          )}
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter recommendations by category"
          className="flex flex-wrap gap-1.5 rounded-xl border border-white/[0.08] bg-[#0B0F16] p-1"
        >
          {CATEGORY_TABS.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  triggerHaptic('light');
                  setFilter(tab.id);
                }}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#18222D] text-[#42E8FF]'
                    : 'text-[#92A0B2] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Action List */}
        <div className="divide-y divide-white/[0.07] overflow-hidden rounded-2xl border border-white/[0.09] bg-[#111720]">
          {visibleActions.map((action) => {
            const isCommitted = selectedSet.has(action.id);
            return (
              <div
                key={action.id}
                className={`p-5 transition-colors ${
                  isCommitted ? 'bg-[#42E8FF]/[0.06]' : 'hover:bg-white/[0.02]'
                }`}
              >
                <div className="flex items-start gap-4">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={isCommitted}
                    aria-label={`${isCommitted ? 'Remove' : 'Commit to'} ${action.title}`}
                    onClick={() => {
                      triggerHaptic(isCommitted ? 'light' : 'soft');
                      onToggleAction(action.id);
                    }}
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                      isCommitted
                        ? 'border-[#42E8FF] bg-[#42E8FF] text-[#080B10]'
                        : 'border-white/20 bg-[#0B0F16] text-transparent hover:border-[#42E8FF]'
                    }`}
                  >
                    <Check className="h-4 w-4 stroke-[2.75]" aria-hidden="true" />
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#92A0B2]">
                      <span className="font-semibold text-[#42E8FF]">
                        {CATEGORY_LABEL[action.category]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{action.timing}</span>
                      <span aria-hidden="true">·</span>
                      <span>{action.costLabel}</span>
                    </div>

                    <h3 className="mt-1 text-sm font-bold text-white">
                      {action.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#92A0B2]">
                      {action.summary}
                    </p>

                    <div className="mt-3 border-t border-white/[0.07] pt-2.5">
                      <p className="text-xs leading-relaxed text-[#C6D1DE]">
                        <span className="font-bold text-[#B8FF5C]">
                          Direct impact:{' '}
                        </span>
                        {action.directImpactExplanation}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-[#92A0B2] tabular-nums">
                        {action.personalExposureReductionPct > 0 && (
                          <span>
                            -{action.personalExposureReductionPct}% personal
                            PM2.5 dose
                          </span>
                        )}
                        {action.indoorPm25ReductionPct > 0 && (
                          <span>
                            -{action.indoorPm25ReductionPct}% indoor PM2.5
                          </span>
                        )}
                        {action.co2KgPerWeek > 0 && (
                          <span>-{action.co2KgPerWeek} kg CO₂e / week</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right 5 cols: Live Direct Impact Ledger */}
      <aside
        aria-labelledby="impact-ledger-heading"
        aria-live="polite"
        className="flex flex-col gap-5 rounded-2xl border border-white/[0.09] bg-[#111720] p-6 lg:sticky lg:top-20 lg:col-span-5"
      >
        <div>
          <h2 id="impact-ledger-heading" className="text-base font-bold text-white">
            Direct Impact of Your Choices
          </h2>
          <p className="mt-1 text-xs text-[#92A0B2] tabular-nums">
            Live simulation from {impact.selectedCount} committed{' '}
            {impact.selectedCount === 1 ? 'action' : 'actions'} at ambient PM2.5{' '}
            {ambientPm25} µg/m³.
          </p>
        </div>

        <div className="flex flex-col gap-5 border-y border-white/[0.08] py-5">
          <div>
            <div className="flex items-baseline justify-between gap-4">
              <p className="text-xs font-semibold text-[#C6D1DE]">
                Projected Indoor PM2.5
              </p>
              <p
                data-testid="projected-indoor-pm25"
                className="font-mono text-2xl font-bold text-[#42E8FF] tabular-nums"
              >
                {impact.projectedIndoorPm25}
                <span className="ml-1 text-xs font-normal text-[#92A0B2]">
                  µg/m³
                </span>
              </p>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-[#42E8FF] transition-all duration-200"
                style={{ width: `${indoorRemainingPct}%` }}
              />
            </div>
            <div className="mt-1.5 flex justify-between text-xs text-[#92A0B2] tabular-nums">
              <span>Baseline: {impact.baselineIndoorPm25} µg/m³</span>
              <span className="font-semibold text-[#35D49A]">
                -{impact.indoorPm25DropPct}% indoor load
              </span>
            </div>
          </div>

          <div className="border-t border-white/[0.07] pt-4">
            <div className="flex items-baseline justify-between gap-4">
              <p className="text-xs font-semibold text-[#C6D1DE]">
                Daily Inhaled PM2.5 Dose
              </p>
              <p
                data-testid="projected-daily-dose"
                className="font-mono text-2xl font-bold text-white tabular-nums"
              >
                {impact.projectedDailyDoseUg}
                <span className="ml-1 text-xs font-normal text-[#92A0B2]">
                  µg/day
                </span>
              </p>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-[#B8FF5C] transition-all duration-200"
                style={{ width: `${doseRemainingPct}%` }}
              />
            </div>
            <div className="mt-1.5 flex justify-between text-xs text-[#92A0B2] tabular-nums">
              <span>Baseline: {impact.baselineDailyDoseUg} µg/day</span>
              <span className="font-semibold text-[#B8FF5C]">
                -{impact.exposureReductionPct}% lung exposure
              </span>
            </div>
          </div>

          <div className="flex items-baseline justify-between gap-4 border-t border-white/[0.07] pt-4">
            <div>
              <p className="text-xs font-semibold text-[#C6D1DE]">
                Household Emissions Avoided
              </p>
              <p className="text-xs text-[#92A0B2] tabular-nums">
                {impact.annualCo2SavedKg.toLocaleString()} kg CO₂e per year
              </p>
            </div>
            <p
              data-testid="weekly-co2-saved"
              className="font-mono text-2xl font-bold text-[#35D49A] tabular-nums"
            >
              {impact.weeklyCo2SavedKg}
              <span className="ml-1 text-xs font-normal text-[#92A0B2]">
                kg/wk
              </span>
            </p>
          </div>
        </div>

        {/* Community Scale Multiplier */}
        <div className="rounded-xl border border-[#42E8FF]/25 bg-[#0B0F16] p-4">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={sliderId}
              className="flex items-center gap-2 text-xs font-bold text-white"
            >
              <Users
                className="h-4 w-4 shrink-0 text-[#42E8FF]"
                aria-hidden="true"
              />
              <span>Community Scale Impact</span>
            </label>
            <span
              data-testid="community-households-value"
              className="font-mono text-xs font-bold text-[#42E8FF] tabular-nums"
            >
              {communityHouseholds}{' '}
              {communityHouseholds === 1 ? 'household' : 'households'}
            </span>
          </div>

          <input
            id={sliderId}
            type="range"
            min={1}
            max={200}
            step={1}
            value={communityHouseholds}
            onChange={(e) => onChangeCommunityHouseholds(Number(e.target.value))}
            className="mt-3 h-2 w-full cursor-pointer accent-[#42E8FF]"
          />

          <p className="mt-3 text-xs leading-relaxed text-[#C6D1DE] tabular-nums">
            If{' '}
            <strong className="font-bold text-white">
              {communityHouseholds} families
            </strong>{' '}
            in your neighborhood adopt these exact choices, your community
            avoids{' '}
            <strong
              data-testid="community-annual-co2"
              className="font-mono font-bold text-[#B8FF5C]"
            >
              {impact.communityAnnualCo2SavedKg.toLocaleString()} kg CO₂e
            </strong>{' '}
            every year—roughly equal to the carbon absorbed by{' '}
            <strong className="font-mono font-bold text-white">
              {impact.equivalentMatureTrees.toLocaleString()} mature urban trees
            </strong>
            .
          </p>
        </div>
      </aside>
    </section>
  );
}
