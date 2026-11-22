import { useState } from 'react';
import { AlertCircle, Check, Copy, RefreshCw, Sparkles } from 'lucide-react';
import type { AiRecommendationItem, AiTailoredPlan } from '../domain/types';

interface AiActionPlanViewProps {
  cityName: string;
  activeAqi: number;
  plan: AiTailoredPlan | null;
  isLoading: boolean;
  error: string | null;
  onGenerate: () => void;
}

function RecommendationGroup({
  title,
  subtitle,
  items,
}: {
  title: string;
  subtitle: string;
  items: AiRecommendationItem[];
}) {
  return (
    <section aria-label={title} className="flex flex-col gap-4">
      <div>
        <h3 className="text-lg font-semibold text-[#F2F7F5]">{title}</h3>
        <p className="mt-0.5 text-xs text-[#8AA89E]">{subtitle}</p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {items.map((item, idx) => (
          <article
            key={`${item.title}-${idx}`}
            className="flex flex-col justify-between rounded-xl border border-emerald-200/10 bg-[#0E1F1C] p-5"
          >
            <div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#8AA89E]">
                <span className="font-medium text-emerald-300">
                  {item.effort}
                </span>
                <span aria-hidden="true">·</span>
                <span>{item.scheduleOrTrigger}</span>
              </div>

              <h4 className="mt-2 text-base font-semibold text-[#F2F7F5]">
                {item.title}
              </h4>

              <ol className="mt-3 list-decimal space-y-1.5 pl-4 text-sm leading-relaxed text-[#A3BEB5]">
                {item.steps.map((step, stepIdx) => (
                  <li key={stepIdx}>{step}</li>
                ))}
              </ol>
            </div>

            <div className="mt-5 border-t border-emerald-200/10 pt-3.5">
              <p className="text-xs leading-relaxed text-[#D6E6E0]">
                <span className="font-semibold text-emerald-300">
                  Direct impact:{' '}
                </span>
                {item.directImpact}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-[#8AA89E] tabular-nums">
                {item.estimatedExposureDropPct > 0 && (
                  <span>-{item.estimatedExposureDropPct}% exposure</span>
                )}
                {item.estimatedCo2WeeklyKg > 0 && (
                  <span>-{item.estimatedCo2WeeklyKg} kg CO₂e/wk</span>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function AiActionPlanView({
  cityName,
  activeAqi,
  plan,
  isLoading,
  error,
  onGenerate,
}: AiActionPlanViewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopySummary = async () => {
    if (!plan) return;
    const lines = [
      `Urban Air Quality Action Plan — ${cityName} (AQI ${activeAqi})`,
      '',
      `Smog Brief: ${plan.winterSmogBrief}`,
      `Immediate Health Alert: ${plan.immediateHealthAlert}`,
      '',
      'Low-Emission Daily Routines:',
      ...plan.lowEmissionRoutines.map(
        (item) => `- ${item.title} (${item.scheduleOrTrigger}): ${item.directImpact}`,
      ),
      '',
      'Indoor Air Quality Hacks:',
      ...plan.indoorAirHacks.map(
        (item) => `- ${item.title}: ${item.directImpact}`,
      ),
      '',
      'Sustainable Alternatives:',
      ...plan.sustainableAlternatives.map(
        (item) => `- ${item.title}: ${item.directImpact}`,
      ),
      '',
      `Community Impact: ${plan.communityMultiplierNote}`,
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable in restricted context
    }
  };

  if (isLoading) {
    return (
      <section
        aria-busy="true"
        aria-live="polite"
        aria-label="Generating tailored air quality plan"
        className="flex flex-col gap-6"
      >
        <div className="rounded-xl border border-emerald-200/10 bg-[#0E1F1C] p-6">
          <div className="h-5 w-48 animate-pulse rounded bg-emerald-200/10" />
          <div className="mt-3 h-4 w-full max-w-2xl animate-pulse rounded bg-emerald-200/10" />
          <div className="mt-2 h-4 w-3/4 max-w-xl animate-pulse rounded bg-emerald-200/10" />
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-56 animate-pulse rounded-xl border border-emerald-200/10 bg-[#0E1F1C] p-5"
            />
          ))}
        </div>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-rose-400/40 bg-rose-950/35 p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-rose-300"
              aria-hidden="true"
            />
            <div>
              <h2 className="text-sm font-semibold text-rose-100">
                Could not generate AI action plan
              </h2>
              <p className="mt-1 text-sm text-rose-200/90">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGenerate}
            className="inline-flex min-h-[40px] items-center gap-2 self-start rounded-lg border border-rose-300/40 bg-rose-900/40 px-4 py-2 text-xs font-semibold text-rose-100 hover:bg-rose-900/70 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {!plan ? (
        <section
          aria-labelledby="empty-plan-heading"
          className="rounded-xl border border-emerald-200/12 bg-[#0E1F1C] p-8 text-center sm:p-12"
        >
          <Sparkles
            className="mx-auto h-7 w-7 text-emerald-400"
            aria-hidden="true"
          />
          <h2
            id="empty-plan-heading"
            className="mt-4 text-xl font-semibold text-[#F2F7F5]"
          >
            Generate a Personalized Winter Smog Action Plan
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-[#A3BEB5]">
            Combines live pollutant readings for {cityName} (AQI {activeAqi}),
            today&apos;s safe ventilation window, and your household lifestyle
            profile into concrete low-emission routines, indoor air hacks, and
            sustainable swaps—each explaining its direct impact.
          </p>
          <button
            type="button"
            onClick={onGenerate}
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-[#04120E] transition-colors hover:bg-emerald-300 whitespace-nowrap cursor-pointer"
          >
            <span>Generate Tailored Plan for {cityName}</span>
          </button>
        </section>
      ) : (
        <div className="flex flex-col gap-8" aria-live="polite">
          {/* Executive Brief & Immediate Health Alert */}
          <section
            aria-labelledby="plan-brief-heading"
            className="rounded-xl border border-emerald-200/15 bg-[#0E1F1C] p-6"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="max-w-3xl">
                <p className="text-xs text-[#8AA89E]">
                  Tailored for {cityName} · AQI {activeAqi} · Generated{' '}
                  {new Date(plan.generatedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
                <h2
                  id="plan-brief-heading"
                  className="mt-1.5 text-xl font-semibold text-[#F2F7F5]"
                >
                  Today&apos;s Winter Smog &amp; Low-Emission Plan
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#D6E6E0]">
                  {plan.winterSmogBrief}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-emerald-200/15 bg-[#081412] px-3.5 py-2 text-xs font-medium text-[#D6E6E0] hover:border-emerald-200/35 hover:text-white whitespace-nowrap cursor-pointer"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{copied ? 'Copied Summary' : 'Copy Summary'}</span>
                </button>
                <button
                  type="button"
                  onClick={onGenerate}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-emerald-400/35 bg-emerald-400/10 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-400/20 whitespace-nowrap cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Regenerate</span>
                </button>
              </div>
            </div>

            <div className="mt-5 rounded-lg border border-rose-400/30 bg-[#3B181C] px-4 py-3.5">
              <p className="text-xs font-semibold text-rose-200">
                Immediate Household Protection Alert
              </p>
              <p className="mt-1 text-sm leading-relaxed text-rose-50">
                {plan.immediateHealthAlert}
              </p>
            </div>
          </section>

          <RecommendationGroup
            title="01. Low-Emission Daily Routines"
            subtitle="Timed schedule adjustments that lower both personal inhalation and neighborhood emissions"
            items={plan.lowEmissionRoutines}
          />

          <RecommendationGroup
            title="02. Indoor Air Quality Hacks"
            subtitle="Practical home filtration, sealing, and clean-cleaning tactics for severe smog days"
            items={plan.indoorAirHacks}
          />

          <RecommendationGroup
            title="03. Sustainable Alternatives"
            subtitle="Cleaner swaps for daily commuting, cooking, heating, and neighborhood waste"
            items={plan.sustainableAlternatives}
          />

          <section
            aria-labelledby="community-note-heading"
            className="rounded-xl border border-emerald-400/25 bg-[#0F241F] p-6"
          >
            <h3
              id="community-note-heading"
              className="text-base font-semibold text-emerald-200"
            >
              Neighborhood &amp; Community Multiplier
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#E6F0EC]">
              {plan.communityMultiplierNote}
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
