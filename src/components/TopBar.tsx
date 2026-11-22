import { Leaf } from 'lucide-react';

export type ActiveTab = 'overview' | 'routines' | 'plan' | 'advisor';

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onGeneratePlan: () => void;
  isGeneratingPlan: boolean;
}

const NAV_ITEMS: ReadonlyArray<{ id: ActiveTab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'routines', label: 'Routines & Impact' },
  { id: 'plan', label: 'GenAI Plan' },
  { id: 'advisor', label: 'Smog Advisor' },
];

export function TopBar({
  activeTab,
  onSelectTab,
  onGeneratePlan,
  isGeneratingPlan,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-emerald-200/10 bg-[#081412]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#main-content"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('overview');
          }}
          className="flex items-center gap-2.5 text-base font-semibold tracking-tight text-[#F2F7F5] whitespace-nowrap shrink-0 sm:text-lg"
        >
          <Leaf
            className="h-5 w-5 text-emerald-400 shrink-0"
            aria-hidden="true"
          />
          <span>Urban Air Quality Assistant</span>
        </a>

        {/* Zone 2: Single-line primary navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-emerald-300'
                    : 'text-[#A3BEB5] hover:text-[#F2F7F5]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[13px] h-0.5 bg-emerald-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onGeneratePlan}
            disabled={isGeneratingPlan}
            className="min-h-[40px] rounded-lg bg-emerald-400 px-4 py-2 text-xs font-semibold text-[#04120E] transition-colors hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer sm:text-sm"
          >
            {isGeneratingPlan ? 'Generating Plan...' : 'Generate AI Plan'}
          </button>
        </div>
      </div>

      {/* Compact single-row mobile navigation bar (keeps sticky height <= 15% of 844px viewport) */}
      <nav
        aria-label="Mobile navigation"
        className="flex items-center gap-1 overflow-x-auto border-t border-emerald-200/10 px-3 py-1.5 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectTab(item.id)}
              className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-emerald-400/15 text-emerald-300'
                  : 'text-[#A3BEB5] hover:text-[#F2F7F5]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
