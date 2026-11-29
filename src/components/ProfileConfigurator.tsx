import { useId } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { triggerHaptic } from '../domain/haptics';
import type {
  CommuteMode,
  CookingFuel,
  GroupScope,
  HouseholdProfile,
  PurifierAccess,
  SensitiveGroup,
} from '../domain/types';

interface ProfileConfiguratorProps {
  profile: HouseholdProfile;
  onChange: (next: HouseholdProfile) => void;
}

const SENSITIVE_OPTIONS: ReadonlyArray<{ id: SensitiveGroup; label: string }> = [
  { id: 'children', label: 'Infants / Children' },
  { id: 'elderly', label: 'Older Adults (65+)' },
  { id: 'asthma', label: 'Asthma / Respiratory' },
  { id: 'pregnant', label: 'Pregnant Members' },
];

export function ProfileConfigurator({
  profile,
  onChange,
}: ProfileConfiguratorProps) {
  const scopeId = useId();
  const commuteId = useId();
  const fuelId = useId();
  const purifierId = useId();
  const outdoorId = useId();

  const toggleSensitive = (group: SensitiveGroup) => {
    triggerHaptic('light');
    const exists = profile.sensitiveGroups.includes(group);
    const next = exists
      ? profile.sensitiveGroups.filter((item) => item !== group)
      : [...profile.sensitiveGroups, group];
    onChange({ ...profile, sensitiveGroups: next });
  };

  return (
    <section
      aria-labelledby="profile-heading"
      className="rounded-2xl border border-white/[0.09] bg-[#111720] p-6"
    >
      <div className="mb-5 flex items-start gap-2.5">
        <SlidersHorizontal
          className="mt-1 h-4 w-4 shrink-0 text-[#42E8FF]"
          aria-hidden="true"
        />
        <div>
          <h2 id="profile-heading" className="text-base font-bold text-white">
            Household &amp; Lifestyle Profile
          </h2>
          <p className="mt-0.5 text-xs text-[#92A0B2]">
            Health guidance, inhalation math, and ATMOS AI plans adapt directly
            to your family vulnerabilities, commute, and home setup.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor={scopeId}
            className="block text-xs font-semibold text-[#C6D1DE]"
          >
            Planning Scope
          </label>
          <select
            id={scopeId}
            value={profile.groupScope}
            onChange={(e) =>
              onChange({
                ...profile,
                groupScope: e.target.value as GroupScope,
              })
            }
            className="mt-1.5 min-h-[42px] w-full rounded-xl border border-white/12 bg-[#0B0F16] px-3 text-xs text-white"
          >
            <option value="individual">Individual</option>
            <option value="family">Family Household</option>
            <option value="community">Residential Society / Community</option>
          </select>
        </div>

        <div>
          <label
            htmlFor={commuteId}
            className="block text-xs font-semibold text-[#C6D1DE]"
          >
            Primary Daily Commute
          </label>
          <select
            id={commuteId}
            value={profile.commuteMode}
            onChange={(e) =>
              onChange({
                ...profile,
                commuteMode: e.target.value as CommuteMode,
              })
            }
            className="mt-1.5 min-h-[42px] w-full rounded-xl border border-white/12 bg-[#0B0F16] px-3 text-xs text-white"
          >
            <option value="car">Private Car</option>
            <option value="two-wheeler">Two-Wheeler / Scooter</option>
            <option value="public-transit">Metro / Bus Transit</option>
            <option value="walk-cycle">Walking / Cycling</option>
            <option value="remote">Work / Study From Home</option>
          </select>
        </div>

        <div>
          <label
            htmlFor={fuelId}
            className="block text-xs font-semibold text-[#C6D1DE]"
          >
            Cooking &amp; Heating Fuel
          </label>
          <select
            id={fuelId}
            value={profile.cookingFuel}
            onChange={(e) =>
              onChange({
                ...profile,
                cookingFuel: e.target.value as CookingFuel,
              })
            }
            className="mt-1.5 min-h-[42px] w-full rounded-xl border border-white/12 bg-[#0B0F16] px-3 text-xs text-white"
          >
            <option value="lpg">LPG / Piped Gas</option>
            <option value="induction-electric">Induction / Electric</option>
            <option value="biomass-wood">Wood / Coal / Biomass</option>
            <option value="mixed">Mixed Gas + Space Heaters</option>
          </select>
        </div>

        <div>
          <label
            htmlFor={purifierId}
            className="block text-xs font-semibold text-[#C6D1DE]"
          >
            Indoor Air Filtration
          </label>
          <select
            id={purifierId}
            value={profile.purifierAccess}
            onChange={(e) =>
              onChange({
                ...profile,
                purifierAccess: e.target.value as PurifierAccess,
              })
            }
            className="mt-1.5 min-h-[42px] w-full rounded-xl border border-white/12 bg-[#0B0F16] px-3 text-xs text-white"
          >
            <option value="none">No Purifier Yet</option>
            <option value="diy-fan">DIY Box-Fan / MERV-13</option>
            <option value="hepa">HEPA Air Purifier</option>
          </select>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 border-t border-white/[0.08] pt-5 lg:grid-cols-12">
        <fieldset className="lg:col-span-8">
          <legend className="text-xs font-semibold text-[#C6D1DE]">
            Sensitive Household Members
          </legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {SENSITIVE_OPTIONS.map((option) => {
              const checked = profile.sensitiveGroups.includes(option.id);
              return (
                <label
                  key={option.id}
                  className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    checked
                      ? 'border-[#42E8FF]/50 bg-[#42E8FF]/12 text-[#42E8FF]'
                      : 'border-white/10 bg-[#0B0F16] text-[#92A0B2] hover:border-white/20 hover:text-white'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSensitive(option.id)}
                    className="h-3.5 w-3.5 accent-[#42E8FF]"
                  />
                  <span>{option.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="lg:col-span-4">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor={outdoorId} className="font-semibold text-[#C6D1DE]">
              Daily Outdoor Exposure
            </label>
            <span className="font-mono font-bold text-[#42E8FF] tabular-nums">
              {profile.outdoorHoursPerDay} hrs/day
            </span>
          </div>
          <input
            id={outdoorId}
            type="range"
            min={0.5}
            max={10}
            step={0.5}
            value={profile.outdoorHoursPerDay}
            onChange={(e) =>
              onChange({
                ...profile,
                outdoorHoursPerDay: Number(e.target.value),
              })
            }
            className="mt-3 h-2 w-full cursor-pointer accent-[#42E8FF]"
          />
          <div className="mt-1 flex justify-between font-mono text-[10px] text-[#92A0B2] tabular-nums">
            <span>0.5h</span>
            <span>5h</span>
            <span>10h</span>
          </div>
        </div>
      </div>
    </section>
  );
}
