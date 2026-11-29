import { useId, useMemo, useState } from 'react';
import {
  Award,
  Flame,
  Megaphone,
  ShieldCheck,
  ThumbsUp,
  TrendingDown,
} from 'lucide-react';
import { motion } from 'motion/react';
import { triggerHaptic } from '../domain/haptics';
import type {
  AiTailoredPlan,
  AirQualitySnapshot,
  AqiScale,
  CommunityReport,
  HouseholdProfile,
} from '../domain/types';
import { AiActionPlanView } from './AiActionPlanView';
import { ImpactSimulator } from './ImpactSimulator';
import { ProfileConfigurator } from './ProfileConfigurator';

interface CommunityHubProps {
  snapshot: AirQualitySnapshot;
  scale: AqiScale;
  profile: HouseholdProfile;
  onChangeProfile: (next: HouseholdProfile) => void;
  selectedActionIds: string[];
  onToggleAction: (id: string) => void;
  onResetActions: () => void;
  communityHouseholds: number;
  onChangeCommunityHouseholds: (count: number) => void;
  aiPlan: AiTailoredPlan | null;
  isGeneratingPlan: boolean;
  planError: string | null;
  onGeneratePlan: () => void;
  reports: CommunityReport[];
  onAddReport: (report: CommunityReport) => void;
  onUpvoteReport: (id: string) => void;
  streakDays: number;
  exposureScore: number;
}

const REPORT_CATEGORIES: ReadonlyArray<{
  id: CommunityReport['category'];
  label: string;
}> = [
  { id: 'smoke', label: 'Smoke / Haze Plume' },
  { id: 'construction-dust', label: 'Construction Dust' },
  { id: 'waste-burning', label: 'Open Waste Burning' },
  { id: 'traffic-idling', label: 'Heavy Traffic Idling' },
  { id: 'clean-air-win', label: 'Clean-Air Community Win' },
];

type HubSubTab = 'simulator' | 'ai-plan' | 'reports';

/**
 * Community & Eco-Impact Hub: combines clean-air milestones, household profile,
 * interactive Direct Impact Simulator, personalized GenAI Winter Smog Plan,
 * and local community pollution reporting persisted in localStorage.
 */
export function CommunityHub({
  snapshot,
  scale,
  profile,
  onChangeProfile,
  selectedActionIds,
  onToggleAction,
  onResetActions,
  communityHouseholds,
  onChangeCommunityHouseholds,
  aiPlan,
  isGeneratingPlan,
  planError,
  onGeneratePlan,
  reports,
  onAddReport,
  onUpvoteReport,
  streakDays,
  exposureScore,
}: CommunityHubProps) {
  const [subTab, setSubTab] = useState<HubSubTab>('simulator');
  const [category, setCategory] =
    useState<CommunityReport['category']>('smoke');
  const [title, setTitle] = useState('');
  const [area, setArea] = useState('');
  const [notes, setNotes] = useState('');
  const [severity, setSeverity] = useState<CommunityReport['severity']>('medium');

  const catId = useId();
  const titleId = useId();
  const areaId = useId();
  const notesId = useId();

  const activeAqi = scale === 'india' ? snapshot.indiaAqi : snapshot.usAqi;

  const milestoneText = useMemo(() => {
    if (selectedActionIds.length >= 6) return 'Neighborhood Air Guardian';
    if (selectedActionIds.length >= 3) return 'Active Clean-Air Household';
    return 'Getting Started';
  }, [selectedActionIds.length]);

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanArea = area.trim() || snapshot.location.name;
    if (cleanTitle.length < 3) return;

    triggerHaptic('success');
    onAddReport({
      id: `rep-${Date.now()}`,
      category,
      title: cleanTitle.slice(0, 90),
      area: cleanArea.slice(0, 60),
      notes: notes.trim().slice(0, 240),
      severity,
      timestamp: new Date().toISOString(),
      upvotes: 1,
    });
    setTitle('');
    setArea('');
    setNotes('');
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Subtle Clean-Air Engagement & Exposure Score Strip */}
      <section
        aria-label="Clean-air milestones and personal exposure score"
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      >
        <div className="rounded-2xl border border-white/[0.08] bg-[#111720] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#92A0B2]">
              Personal Exposure Score
            </span>
            <ShieldCheck className="h-4 w-4 text-[#42E8FF]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-white tabular-nums">
            {exposureScore}
            <span className="ml-1 text-xs font-normal text-[#92A0B2]">/100</span>
          </p>
          <p className="mt-1 text-[11px] text-[#92A0B2]">
            Higher score reflects stronger indoor protection &amp; low-emission habits.
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#111720] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#92A0B2]">
              Clean-Air Check-In Streak
            </span>
            <Flame className="h-4 w-4 text-[#B8FF5C]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-white tabular-nums">
            {streakDays}
            <span className="ml-1 text-xs font-normal text-[#92A0B2]">
              {streakDays === 1 ? 'day' : 'days'}
            </span>
          </p>
          <p className="mt-1 text-[11px] text-[#92A0B2]">
            Consistent daily AQI checks help avoid peak morning inversions.
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#111720] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#92A0B2]">
              Eco-Action Milestone
            </span>
            <Award className="h-4 w-4 text-[#35D49A]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-display text-lg font-bold text-white">
            {milestoneText}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#42E8FF] tabular-nums">
            {selectedActionIds.length} active household commitments ·{' '}
            {reports.length} local reports
          </p>
        </div>
      </section>

      {/* Household Profile Always Accessible */}
      <ProfileConfigurator profile={profile} onChange={onChangeProfile} />

      {/* Sub-Navigation: Direct Impact Simulator / Tailored GenAI Plan / Community Reports */}
      <div
        role="tablist"
        aria-label="Community and impact modules"
        className="flex flex-wrap gap-2 rounded-2xl border border-white/[0.09] bg-[#111720] p-1.5"
      >
        {(
          [
            { id: 'simulator', label: 'Direct Impact Simulator', icon: TrendingDown },
            { id: 'ai-plan', label: 'GenAI Winter Smog Plan', icon: ShieldCheck },
            { id: 'reports', label: `Community Reports (${reports.length})`, icon: Megaphone },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                triggerHaptic('light');
                setSubTab(tab.id);
              }}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#18222D] text-[#42E8FF]'
                  : 'text-[#92A0B2] hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {subTab === 'simulator' && (
        <ImpactSimulator
          profile={profile}
          activeAqi={activeAqi}
          ambientPm25={snapshot.pollutants.pm25}
          selectedActionIds={selectedActionIds}
          onToggleAction={onToggleAction}
          onResetActions={onResetActions}
          communityHouseholds={communityHouseholds}
          onChangeCommunityHouseholds={onChangeCommunityHouseholds}
        />
      )}

      {subTab === 'ai-plan' && (
        <AiActionPlanView
          cityName={snapshot.location.name}
          activeAqi={activeAqi}
          plan={aiPlan}
          isLoading={isGeneratingPlan}
          error={planError}
          onGenerate={onGeneratePlan}
        />
      )}

      {subTab === 'reports' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Submit Community Report Form */}
          <form
            onSubmit={handleSubmitReport}
            className="flex flex-col gap-4 rounded-2xl border border-white/[0.09] bg-[#111720] p-6 lg:col-span-5"
          >
            <div>
              <h3 className="text-base font-bold text-white">
                Log Local Air-Quality Observation
              </h3>
              <p className="mt-1 text-xs text-[#92A0B2]">
                Report visible smoke, construction dust, waste burning, or a
                clean-air community initiative in your neighborhood.
              </p>
            </div>

            <div>
              <label htmlFor={catId} className="block text-xs font-semibold text-[#C6D1DE]">
                Incident Category
              </label>
              <select
                id={catId}
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as CommunityReport['category'])
                }
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-white/12 bg-[#0B0F16] px-3 text-xs text-white"
              >
                {REPORT_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor={titleId} className="block text-xs font-semibold text-[#C6D1DE]">
                Short Summary
              </label>
              <input
                id={titleId}
                type="text"
                required
                minLength={3}
                maxLength={90}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Uncovered gravel dust near metro construction"
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-white/12 bg-[#0B0F16] px-3 text-xs text-white placeholder-[#92A0B2]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor={areaId} className="block text-xs font-semibold text-[#C6D1DE]">
                  Neighborhood / Sector
                </label>
                <input
                  id={areaId}
                  type="text"
                  maxLength={60}
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder={snapshot.location.name}
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-white/12 bg-[#0B0F16] px-3 text-xs text-white placeholder-[#92A0B2]"
                />
              </div>
              <div>
                <span className="block text-xs font-semibold text-[#C6D1DE]">
                  Severity
                </span>
                <div className="mt-1.5 grid grid-cols-3 gap-1">
                  {(['low', 'medium', 'high'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      aria-pressed={severity === lvl}
                      onClick={() => setSeverity(lvl)}
                      className={`min-h-[42px] rounded-xl border text-[11px] font-semibold capitalize cursor-pointer ${
                        severity === lvl
                          ? 'border-[#42E8FF]/50 bg-[#18222D] text-[#42E8FF]'
                          : 'border-white/10 bg-[#0B0F16] text-[#92A0B2]'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label htmlFor={notesId} className="block text-xs font-semibold text-[#C6D1DE]">
                Details (optional)
              </label>
              <textarea
                id={notesId}
                rows={3}
                maxLength={240}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Observed wind direction, visibility, or mitigation steps..."
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#0B0F16] p-3 text-xs text-white placeholder-[#92A0B2]"
              />
            </div>

            <motion.button
              type="submit"
              whileTap={{ scale: 0.98 }}
              className="min-h-[44px] w-full rounded-xl bg-[#42E8FF] px-4 text-xs font-bold text-[#080B10] transition-colors hover:bg-[#74EEFF] cursor-pointer"
            >
              Publish Local Observation
            </motion.button>
          </form>

          {/* Local Reports Feed */}
          <div className="flex flex-col gap-3 lg:col-span-7">
            <h3 className="text-sm font-bold text-white">
              Community Air-Quality Log (Saved Locally)
            </h3>
            {reports.length === 0 ? (
              <div className="rounded-2xl border border-white/[0.08] bg-[#111720] p-6 text-xs text-[#92A0B2]">
                No local observations logged yet. Use the form to record visible
                smoke, dust hotspots, or clean-air wins in your neighborhood.
              </div>
            ) : (
              reports.map((rep) => {
                const sevColor =
                  rep.category === 'clean-air-win'
                    ? '#35D49A'
                    : rep.severity === 'high'
                      ? '#FF5364'
                      : rep.severity === 'medium'
                        ? '#FFC857'
                        : '#42E8FF';
                return (
                  <article
                    key={rep.id}
                    className="rounded-2xl border border-white/[0.08] bg-[#111720] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span
                            className="font-mono font-bold uppercase"
                            style={{ color: sevColor }}
                          >
                            {rep.category.replace('-', ' ')}
                          </span>
                          <span className="text-[#92A0B2]">· {rep.area}</span>
                        </div>
                        <h4 className="mt-1 text-sm font-bold text-white">
                          {rep.title}
                        </h4>
                        {rep.notes && (
                          <p className="mt-1 text-xs leading-relaxed text-[#92A0B2]">
                            {rep.notes}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          onUpvoteReport(rep.id);
                        }}
                        aria-label={`Confirm observation (${rep.upvotes} confirmations)`}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-white/10 bg-[#0B0F16] px-3 font-mono text-xs font-semibold text-white hover:border-[#42E8FF]/45 cursor-pointer"
                      >
                        <ThumbsUp className="h-3.5 w-3.5 text-[#42E8FF]" aria-hidden="true" />
                        <span>{rep.upvotes}</span>
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
