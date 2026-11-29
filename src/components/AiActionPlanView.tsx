import { useState } from 'react';
import { AlertCircle, Check, Copy, RefreshCw, Sparkles } from 'lucide-react';
import { triggerHaptic } from '../domain/haptics';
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
        <h3 className="text-base font-bold text-white">{title}</h3>
        <p className="mt-0.5 text-xs text-[#92A0B2]">{subtitle}</p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {items.map((item, idx) => (
          <article
            key={`${item.title}-${idx}`}
            className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111720] p-5"
          >
            <div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#92A0B2]">
                <span className="font-semibold text-[#42E8FF]">
                  {item.effort}
                </span>
                <span aria-hidden="true">·</span>
                <span>{item.scheduleOrTrigger}</span>
              </div>

              <h4 className="mt-2 text-sm font-bold text-white">{item.title}</h4>

              <ol className="mt-3 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-[#C6D1DE]">
                {item.steps.map((step, stepIdx) => (
                  <li key={stepIdx}>{step}</li>
                ))}
              </ol>
            </div>

            <div className="mt-4 border-t border-white/[0.08] pt-3">
              <p className="text-xs leading-relaxed text-[#C6D1DE]">
                <span className="font-bold text-[#B8FF5C]">Direct impact: </span>
                {item.directImpact}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-[#92A0B2] tabular-nums">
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
      `ATMOS Urban Air Quality Action Plan — ${cityName} (AQI ${activeAqi})`,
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
      triggerHaptic('success');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  if (isLoading) {
    return (
      <section
        aria-busy="true"
        aria-live="polite"
        aria-label="Generating tailored air quality plan"
        className="flex flex-col gap-5"
      >
        <div className="rounded-2xl border border-white/[0.09] bg-[#111720] p-6">
          <p className="text-xs font-semibold text-[#42E8FF]">
            Crafting personalized winter smog plan for {cityName}...
          </p>
          <div className="mt-3 h-4 w-full max-w-2xl animate-pulse rounded bg-[#18222D]" />
          <div className="mt-2 h-4 w-3/4 max-w-xl animate-pulse rounded bg-[#18222D]" />
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-52 animate-pulse rounded-2xl border border-white/[0.08] bg-[#111720] p-5"
            />
          ))}
        </div>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-[#FF5364]/45 bg-[#FF5364]/10 p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-[#FF5364]"
              aria-hidden="true"
            />
            <div>
              <h2 className="text-sm font-bold text-white">
                Could not generate AI action plan
              </h2>
              <p className="mt-1 text-xs text-[#FFD4D9]">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGenerate}
            className="inline-flex min-h-[38px] items-center gap-2 self-start rounded-xl border border-[#FF5364]/40 bg-[#18222D] px-4 py-2 text-xs font-semibold text-white hover:border-[#FF5364] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {!plan ? (
        <section
          aria-labelledby="empty-plan-heading"
          className="rounded-2xl border border-white/[0.09] bg-[#111720] p-8 text-center sm:p-10"
        >
          <Sparkles
            className="mx-auto h-7 w-7 text-[#42E8FF]"
            aria-hidden="true"
          />
          <h2
            id="empty-plan-heading"
            className="mt-4 text-lg font-bold text-white"
          >
            Generate a Personalized Winter Smog Action Plan
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-xs leading-relaxed text-[#92A0B2]">
            Combines live pollutant readings for {cityName} (AQI {activeAqi}),
            today&apos;s safe ventilation window, and your household lifestyle
            profile into concrete low-emission routines, indoor air hacks, and
            sustainable swaps—each explaining its direct impact.
          </p>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('soft');
              onGenerate();
            }}
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#42E8FF] px-5 py-2.5 text-xs font-bold text-[#080B10] transition-colors hover:bg-[#74EEFF] whitespace-nowrap cursor-pointer"
          >
            <span>Generate Tailored Plan for {cityName}</span>
          </button>
        </section>
      ) : (
        <div className="flex flex-col gap-6" aria-live="polite">
          <section
            aria-labelledby="plan-brief-heading"
            className="rounded-2xl border border-white/[0.09] bg-[#111720] p-6"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="max-w-3xl">
                <p className="font-mono text-[11px] text-[#92A0B2]">
                  Tailored for {cityName} · AQI {activeAqi} · Generated{' '}
                  {new Date(plan.generatedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
                <h2
                  id="plan-brief-heading"
                  className="mt-1.5 text-lg font-bold text-white"
                >
                  Today&apos;s Winter Smog &amp; Low-Emission Plan
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#C6D1DE]">
                  {plan.winterSmogBrief}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-white/12 bg-[#18222D] px-3.5 py-2 text-xs font-semibold text-white hover:border-[#42E8FF]/50 whitespace-nowrap cursor-pointer"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-[#35D49A]" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-[#42E8FF]" aria-hidden="true" />
                  )}
                  <span>{copied ? 'Copied Summary' : 'Copy Summary'}</span>
                </button>
                <button
                  type="button"
                  onClick={onGenerate}
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-xl bg-[#42E8FF] px-3.5 py-2 text-xs font-bold text-[#080B10] hover:bg-[#74EEFF] whitespace-nowrap cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Regenerate</span>
                </button>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-[#FF5364]/35 bg-[#FF5364]/10 px-4 py-3.5">
              <p className="text-xs font-bold text-[#FF8A95]">
                Immediate Household Protection Alert
              </p>
              <p className="mt-1 text-xs leading-relaxed text-white">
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
            subtitle="Practical home filtration, sealing, and wet-cleaning tactics for severe smog days"
            items={plan.indoorAirHacks}
          />

          <RecommendationGroup
            title="03. Sustainable Alternatives"
            subtitle="Cleaner swaps for daily commuting, cooking, heating, and neighborhood waste"
            items={plan.sustainableAlternatives}
          />

          <section
            aria-labelledby="community-note-heading"
            className="rounded-2xl border border-[#42E8FF]/25 bg-[#0B0F16] p-5"
          >
            <h3
              id="community-note-heading"
              className="text-sm font-bold text-[#42E8FF]"
            >
              Neighborhood &amp; Community Multiplier
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#C6D1DE]">
              {plan.communityMultiplierNote}
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
