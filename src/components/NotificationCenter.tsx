import { useEffect, useId } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Route,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { triggerHaptic } from '../domain/haptics';
import type {
  NotificationPreferences,
  SmartNotification,
} from '../domain/types';
import type { AtmosView } from './AtmosSidebar';

interface NotificationCenterProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: SmartNotification[];
  prefs: NotificationPreferences;
  onChangePrefs: (next: NotificationPreferences) => void;
  onNavigateView: (view: AtmosView) => void;
}

/**
 * Smart Notifications slide-over panel with threshold-triggered live AQI alerts,
 * safe ventilation windows, cleaner nearby zone notices, and configurable preferences.
 */
export function NotificationCenter({
  isOpen,
  onClose,
  notifications,
  prefs,
  onChangePrefs,
  onNavigateView,
}: NotificationCenterProps) {
  const thresholdId = useId();

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[1200] flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            aria-hidden="true"
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="notifications-title"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-white/12 bg-[#0B0F16] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <Bell className="h-4 w-4 text-[#42E8FF]" aria-hidden="true" />
                <h2
                  id="notifications-title"
                  className="font-display text-base font-bold text-white"
                >
                  Smart Alerts &amp; Thresholds
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close notifications drawer"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#111720] text-[#92A0B2] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
              {/* Active Triggered Alerts */}
              <div className="space-y-3">
                <p className="font-mono text-[11px] font-semibold tracking-wider text-[#92A0B2]">
                  ACTIVE ENVIRONMENTAL ALERTS ({notifications.length})
                </p>

                {notifications.length === 0 ? (
                  <div className="rounded-xl border border-white/[0.08] bg-[#111720] p-4 text-xs text-[#92A0B2]">
                    All clear — current AQI is below your configured alert
                    threshold ({prefs.aqiThreshold}).
                  </div>
                ) : (
                  notifications.map((note) => {
                    const accent =
                      note.severity === 'critical'
                        ? '#FF5364'
                        : note.severity === 'warning'
                          ? '#FFC857'
                          : note.severity === 'positive'
                            ? '#35D49A'
                            : '#42E8FF';
                    const Icon =
                      note.severity === 'critical' || note.severity === 'warning'
                        ? AlertTriangle
                        : note.kind === 'route'
                          ? Route
                          : note.severity === 'positive'
                            ? CheckCircle2
                            : Sparkles;

                    return (
                      <article
                        key={note.id}
                        className="rounded-xl border border-white/[0.09] bg-[#111720] p-4"
                      >
                        <div className="flex items-start gap-3">
                          <Icon
                            className="mt-0.5 h-4 w-4 shrink-0"
                            style={{ color: accent }}
                            aria-hidden="true"
                          />
                          <div className="min-w-0 flex-1">
                            <h3 className="text-xs font-bold text-white">
                              {note.title}
                            </h3>
                            <p className="mt-1 text-xs leading-relaxed text-[#92A0B2]">
                              {note.body}
                            </p>
                            {note.actionLabel && note.targetView && (
                              <button
                                type="button"
                                onClick={() => {
                                  triggerHaptic('light');
                                  onNavigateView(note.targetView as AtmosView);
                                  onClose();
                                }}
                                className="mt-2 text-[11px] font-semibold text-[#42E8FF] hover:text-[#B8FF5C] cursor-pointer"
                              >
                                {note.actionLabel} →
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>

              {/* Alert Preferences */}
              <div className="rounded-2xl border border-white/[0.08] bg-[#111720] p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  <SlidersHorizontal
                    className="h-3.5 w-3.5 text-[#42E8FF]"
                    aria-hidden="true"
                  />
                  <span>Alert Preferences</span>
                </div>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor={thresholdId} className="text-[#C6D1DE]">
                      AQI Alert Threshold
                    </label>
                    <span className="font-mono font-bold text-[#42E8FF] tabular-nums">
                      AQI {prefs.aqiThreshold}
                    </span>
                  </div>
                  <input
                    id={thresholdId}
                    type="range"
                    min={50}
                    max={300}
                    step={10}
                    value={prefs.aqiThreshold}
                    onChange={(e) =>
                      onChangePrefs({
                        ...prefs,
                        aqiThreshold: Number(e.target.value),
                      })
                    }
                    className="mt-2 h-2 w-full cursor-pointer accent-[#42E8FF]"
                  />
                </div>

                <div className="mt-4 space-y-2.5 text-xs text-[#C6D1DE]">
                  <label className="flex items-center justify-between gap-2 cursor-pointer">
                    <span>Alert on upcoming 24h pollution spikes</span>
                    <input
                      type="checkbox"
                      checked={prefs.alertOnSpikes}
                      onChange={(e) =>
                        onChangePrefs({
                          ...prefs,
                          alertOnSpikes: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-[#42E8FF]"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 cursor-pointer">
                    <span>Highlight cleanest airing window</span>
                    <input
                      type="checkbox"
                      checked={prefs.alertOnCleanWindow}
                      onChange={(e) =>
                        onChangePrefs({
                          ...prefs,
                          alertOnCleanWindow: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-[#42E8FF]"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 cursor-pointer">
                    <span>Suggest cleaner nearby green corridors</span>
                    <input
                      type="checkbox"
                      checked={prefs.alertOnCleanerRoute}
                      onChange={(e) =>
                        onChangePrefs({
                          ...prefs,
                          alertOnCleanerRoute: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-[#42E8FF]"
                    />
                  </label>
                </div>
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
