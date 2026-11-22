import { useId, useMemo, useState } from 'react';
import { Check, Users } from 'lucide-react';
import {
  calculateImpactSummary,
  recommendActionsForProfile,
} from '../domain/impact';
import type {
  ActionCategory,
  HouseholdProfile,
} from '../domain/types';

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

  return (
    <section
      aria-labelledby="simulator-heading"
      className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12"
    >
      {/* Left 7 cols: Prioritized Action Checklist */}
      <div className="flex flex-col gap-5 lg:col-span-7">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="simulator-heading"
              className="text-xl font-semibold text-[#F2F7F5]"
            >
              Tailored Routines, Indoor Hacks &amp; Sustainable Swaps
            </h2>
            <p className="mt-1 text-sm text-[#A3BEB5]">
              Ranked for your lifestyle and current AQI ({activeAqi}). Commit to
              choices below to see their direct health and emissions impact.
            </p>
          </div>

          {selectedActionIds.length > 0 && (
            <button
              type="button"
              onClick={onResetActions}
              className="self-start text-xs font-medium text-[#A3BEB5] underline underline-offset-4 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              Clear selections ({selectedActionIds.length})
            </button>
          )}
        </div>

        {/* Interactive Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter recommendations by category"
          className="flex flex-wrap gap-1.5 rounded-lg border border-emerald-200/10 bg-[#0E1F1C] p-1"
        >
          {CATEGORY_TABS.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-emerald-400/20 text-emerald-200'
                    : 'text-[#A3BEB5] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Action List */}
        <div className="divide-y divide-emerald-200/10 overflow-hidden rounded-xl border border-emerald-200/10 bg-[#0E1F1C]">
          {visibleActions.map((action) => {
            const isCommitted = selectedSet.has(action.id);
            return (
              <div
                key={action.id}
                className={`p-5 transition-colors ${
                  isCommitted ? 'bg-emerald-400/[0.06]' : ''
                }`}
              >
                <div className="flex items-start gap-4">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={isCommitted}
                    aria-label={`${isCommitted ? 'Remove' : 'Commit to'} ${action.title}`}
                    onClick={() => onToggleAction(action.id)}
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                      isCommitted
                        ? 'border-emerald-400 bg-emerald-400 text-[#04120E]'
                        : 'border-emerald-200/30 bg-[#081412] text-transparent hover:border-emerald-300'
                    }`}
                  >
                    <Check className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#8AA89E]">
                      <span className="font-medium text-emerald-300">
                        {CATEGORY_LABEL[action.category]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{action.timing}</span>
                      <span aria-hidden="true">·</span>
                      <span>{action.costLabel}</span>
                    </div>

                    <h3 className="mt-1 text-base font-semibold text-[#F2F7F5]">
                      {action.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#A3BEB5]">
                      {action.summary}
                    </p>

                    <div className="mt-3 border-t border-emerald-200/10 pt-2.5">
                      <p className="text-xs leading-relaxed text-[#D6E6E0]">
                        <span className="font-semibold text-emerald-300">
                          Direct impact:{' '}
                        </span>
                        {action.directImpactExplanation}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-[#8AA89E] tabular-nums">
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

      {/* Right 5 cols: Live Direct Impact Ledger & Community Multiplier */}
      <aside
        aria-labelledby="impact-ledger-heading"
        aria-live="polite"
        className="flex flex-col gap-6 rounded-xl border border-emerald-200/15 bg-[#0E1F1C] p-6 lg:sticky lg:top-24 lg:col-span-5"
      >
        <div>
          <h2
            id="impact-ledger-heading"
            className="text-lg font-semibold text-[#F2F7F5]"
          >
            Direct Impact of Your Choices
          </h2>
          <p className="mt-1 text-xs text-[#A3BEB5] tabular-nums">
            Based on {impact.selectedCount} committed{' '}
            {impact.selectedCount === 1 ? 'action' : 'actions'} at current
            ambient PM2.5 ({ambientPm25} µg/m³).
          </p>
        </div>

        {/* Quantified Household Metrics */}
        <div className="grid grid-cols-1 gap-4 border-y border-emerald-200/10 py-5 sm:grid-cols-2 lg:grid-cols-1">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#D6E6E0]">
                Projected Indoor PM2.5
              </p>
              <p className="text-xs text-[#8AA89E] tabular-nums">
                Down from {impact.baselineIndoorPm25} µg/m³ baseline
              </p>
            </div>
            <div className="text-right font-mono tabular-nums">
              <p
                data-testid="projected-indoor-pm25"
                className="text-2xl font-semibold text-emerald-300"
              >
                {impact.projectedIndoorPm25}
                <span className="ml-1 text-xs font-normal text-[#8AA89E]">
                  µg/m³
                </span>
              </p>
              <p className="text-xs text-emerald-300">
                -{impact.indoorPm25DropPct}% indoor load
              </p>
            </div>
          </div>

          <div className="flex items-baseline justify-between gap-4 border-t border-emerald-200/10 pt-4 sm:border-t-0 sm:pt-0 lg:border-t lg:pt-4">
            <div>
              <p className="text-xs font-medium text-[#D6E6E0]">
                Daily Inhaled PM2.5 Dose
              </p>
              <p className="text-xs text-[#8AA89E] tabular-nums">
                Down from {impact.baselineDailyDoseUg} µg/day
              </p>
            </div>
            <div className="text-right font-mono tabular-nums">
              <p
                data-testid="projected-daily-dose"
                className="text-2xl font-semibold text-[#F2F7F5]"
              >
                {impact.projectedDailyDoseUg}
                <span className="ml-1 text-xs font-normal text-[#8AA89E]">
                  µg/day
                </span>
              </p>
              <p className="text-xs text-emerald-300">
                -{impact.exposureReductionPct}% lung exposure
              </p>
            </div>
          </div>

          <div className="flex items-baseline justify-between gap-4 border-t border-emerald-200/10 pt-4">
            <div>
              <p className="text-xs font-medium text-[#D6E6E0]">
                Household Emissions Avoided
              </p>
              <p className="text-xs text-[#8AA89E] tabular-nums">
                {impact.annualCo2SavedKg.toLocaleString()} kg CO₂e per year
              </p>
            </div>
            <div className="text-right font-mono tabular-nums">
              <p
                data-testid="weekly-co2-saved"
                className="text-2xl font-semibold text-emerald-300"
              >
                {impact.weeklyCo2SavedKg}
                <span className="ml-1 text-xs font-normal text-[#8AA89E]">
                  kg/wk
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Community Scale Multiplier */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={sliderId}
              className="flex items-center gap-2 text-sm font-semibold text-[#F2F7F5]"
            >
              <Users
                className="h-4 w-4 text-emerald-400 shrink-0"
                aria-hidden="true"
              />
              <span>Community Scale Impact</span>
            </label>
            <span
              data-testid="community-households-value"
              className="font-mono text-sm font-semibold text-emerald-300 tabular-nums"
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
            className="mt-3 h-2 w-full cursor-pointer accent-emerald-400"
          />

          <p className="mt-3 text-sm leading-relaxed text-[#D6E6E0] tabular-nums">
            If{' '}
            <strong className="font-semibold text-white">
              {communityHouseholds} families
            </strong>{' '}
            in your apartment block or neighborhood adopt these exact choices,
            your community avoids{' '}
            <strong
              data-testid="community-annual-co2"
              className="font-mono text-emerald-300"
            >
              {impact.communityAnnualCo2SavedKg.toLocaleString()} kg CO₂e
            </strong>{' '}
            every year—roughly equal to the carbon absorbed by{' '}
            <strong className="font-mono text-white">
              {impact.equivalentMatureTrees.toLocaleString()} mature urban trees
            </strong>
            .
          </p>
        </div>
      </aside>
    </section>
  );
}
