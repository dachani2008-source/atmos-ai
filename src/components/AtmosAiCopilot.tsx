import { useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { triggerHaptic } from '../domain/haptics';
import type {
  AdvisorMessage,
  AirQualitySnapshot,
  AqiScale,
  AtmosAiInsight,
  CleanAirPlace,
  HouseholdProfile,
} from '../domain/types';

interface AtmosAiCopilotProps {
  isOpen: boolean;
  onClose: () => void;
  onOpen: () => void;
  queuedPrompt: string | null;
  onConsumeQueuedPrompt: () => void;
  snapshot: AirQualitySnapshot;
  scale: AqiScale;
  safeWindowLabel: string;
  cleanPlaces: CleanAirPlace[];
  profile: HouseholdProfile;
}

const QUICK_PROMPTS = [
  'Can I go running?',
  'Best time to go outside',
  'Why is pollution rising?',
  'Find cleaner nearby areas',
] as const;

function StructuredInsightCard({ insight }: { insight: AtmosAiInsight }) {
  const verdictColor =
    insight.verdict === 'RECOMMENDED'
      ? '#35D49A'
      : insight.verdict === 'CAUTION'
        ? '#FFC857'
        : '#FF5364';

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#111720] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className="rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold"
          style={{
            color: verdictColor,
            borderColor: `${verdictColor}55`,
            backgroundColor: `${verdictColor}16`,
          }}
        >
          {insight.verdict}
        </span>
        <span className="font-mono text-[10px] text-[#92A0B2]">
          Confidence: <strong className="text-white">{insight.confidence}</strong>
        </span>
      </div>

      <p className="text-sm font-bold leading-snug text-white">
        {insight.recommendation}
      </p>
      <p className="text-xs leading-relaxed text-[#C6D1DE]">{insight.summary}</p>

      {insight.relevantPollutants.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {insight.relevantPollutants.map((pol) => (
            <span
              key={pol}
              className="rounded-md border border-[#42E8FF]/25 bg-[#42E8FF]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#42E8FF]"
            >
              {pol}
            </span>
          ))}
        </div>
      )}

      {insight.supportingData.length > 0 && (
        <div className="border-t border-white/[0.08] pt-2.5">
          <p className="font-mono text-[10px] font-semibold tracking-wider text-[#92A0B2]">
            SUPPORTING DATA
          </p>
          <ul className="mt-1.5 space-y-1 text-xs text-[#C6D1DE]">
            {insight.supportingData.map((pt, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#42E8FF]" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {insight.suggestedActions.length > 0 && (
        <div className="border-t border-white/[0.08] pt-2.5">
          <p className="font-mono text-[10px] font-semibold tracking-wider text-[#B8FF5C]">
            SUGGESTED ACTIONS
          </p>
          <ul className="mt-1.5 space-y-1.5 text-xs text-white">
            {insight.suggestedActions.map((act, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#35D49A]"
                  aria-hidden="true"
                />
                <span>{act}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-2 text-[10px] text-[#92A0B2]">
        <span className="inline-flex items-center gap-1">
          <Clock3 className="h-3 w-3 text-[#42E8FF]" aria-hidden="true" />
          {insight.timeContext}
        </span>
        <span>{insight.dataProvenance}</span>
      </div>
    </div>
  );
}

/**
 * Floating ATMOS AI Environmental Analyst copilot button + slide-over glass drawer.
 * Displays structured insight cards backed by real Gemini server-side telemetry reasoning.
 */
export function AtmosAiCopilot({
  isOpen,
  onClose,
  onOpen,
  queuedPrompt,
  onConsumeQueuedPrompt,
  snapshot,
  scale,
  safeWindowLabel,
  cleanPlaces,
  profile,
}: AtmosAiCopilotProps) {
  const [messages, setMessages] = useState<AdvisorMessage[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputId = useId();
  const scrollEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const sendQuestion = async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (question.length < 2 || isSending) return;

    triggerHaptic('soft');
    setError(null);
    setInput('');

    const userMsg: AdvisorMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: question,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg].slice(-8);
    setMessages((prev) => [...prev, userMsg]);
    setIsSending(true);

    const cleanerNearbySummary = cleanPlaces
      .slice(0, 3)
      .map(
        (p) =>
          `${p.name} (${p.distanceKm}km, AQI ${scale === 'india' ? p.indiaAqi : p.usAqi}, PM2.5 ${p.pm25})`,
      )
      .join('; ');

    try {
      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          history: nextHistory.slice(0, -1).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          context: {
            cityName: snapshot.location.name,
            usAqi: snapshot.usAqi,
            indiaAqi: snapshot.indiaAqi,
            pm25: snapshot.pollutants.pm25,
            pm10: snapshot.pollutants.pm10,
            no2: snapshot.pollutants.no2,
            o3: snapshot.pollutants.o3,
            windSpeedKmh: snapshot.weather?.windSpeedKmh,
            source: snapshot.source,
            safeWindowLabel,
            cleanerNearbySummary: cleanerNearbySummary || undefined,
            profile,
          },
        }),
      });

      const body = (await res.json().catch(() => ({}))) as {
        reply?: string;
        insight?: AtmosAiInsight;
        error?: string;
      };

      if (!res.ok) {
        throw new Error(body.error ?? `ATMOS AI request failed (${res.status}).`);
      }

      triggerHaptic('success');
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: body.reply ?? body.insight?.recommendation ?? '',
          insight: body.insight,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch (err: unknown) {
      triggerHaptic('warning');
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach ATMOS AI analyst right now.',
      );
    } finally {
      setIsSending(false);
    }
  };

  // Handle prompts dispatched from hero / smart health cards
  useEffect(() => {
    if (isOpen && queuedPrompt) {
      const prompt = queuedPrompt;
      onConsumeQueuedPrompt();
      void sendQuestion(prompt);
    }
  }, [isOpen, queuedPrompt]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const activeAqi = scale === 'india' ? snapshot.indiaAqi : snapshot.usAqi;

  return (
    <>
      {/* Floating Action Button */}
      {!isOpen && (
        <motion.button
          type="button"
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileHover={{ y: -2, scale: 1.03 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => {
            triggerHaptic('soft');
            onOpen();
          }}
          aria-label="Open ATMOS AI environmental copilot"
          className="fixed right-4 bottom-20 z-40 inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[#42E8FF]/45 bg-[#111720]/95 px-4 py-2.5 text-xs font-bold text-white shadow-[0_12px_36px_rgba(66,232,255,0.22)] backdrop-blur-xl transition-colors hover:border-[#42E8FF] lg:right-6 lg:bottom-6 cursor-pointer"
        >
          <Sparkles className="h-4 w-4 text-[#42E8FF]" aria-hidden="true" />
          <span>ATMOS AI</span>
        </motion.button>
      )}

      {/* Slide-Over Copilot Drawer */}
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
              aria-labelledby="atmos-ai-title"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-white/12 bg-[#0B0F16] shadow-2xl"
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#42E8FF]/35 bg-[#42E8FF]/12 text-[#42E8FF]"
                  >
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <div>
                    <h2
                      id="atmos-ai-title"
                      className="font-display text-base font-bold text-white"
                    >
                      ATMOS AI
                    </h2>
                    <p className="font-mono text-[11px] text-[#92A0B2] tabular-nums">
                      {snapshot.location.name} · AQI {activeAqi} · PM2.5{' '}
                      {snapshot.pollutants.pm25} µg/m³
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close ATMOS AI panel"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#111720] text-[#92A0B2] hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Conversation Thread */}
              <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
                {messages.length === 0 ? (
                  <div className="rounded-2xl border border-white/[0.08] bg-[#111720] p-5">
                    <p className="text-sm font-bold text-white">
                      Environmental Intelligence Copilot
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#92A0B2]">
                      Ask about running safety, mask needs, pollution causes,
                      commute timing, or cleaner nearby districts. Responses cite
                      live telemetry and clearly separate measured readings from
                      forecasts.
                    </p>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={
                        msg.role === 'user' ? 'flex justify-end' : 'flex justify-start'
                      }
                    >
                      {msg.role === 'user' ? (
                        <div className="max-w-[85%] rounded-2xl rounded-br-sm border border-[#42E8FF]/30 bg-[#18222D] px-4 py-2.5 text-xs font-medium text-white">
                          {msg.content}
                        </div>
                      ) : msg.insight ? (
                        <div className="w-full">
                          <StructuredInsightCard insight={msg.insight} />
                        </div>
                      ) : (
                        <div className="w-full rounded-xl border border-white/10 bg-[#111720] p-4 text-xs leading-relaxed text-[#C6D1DE]">
                          {msg.content}
                        </div>
                      )}
                    </div>
                  ))
                )}

                {isSending && (
                  <div
                    role="status"
                    className="rounded-xl border border-[#42E8FF]/25 bg-[#111720] p-4 text-xs text-[#42E8FF]"
                  >
                    Analyzing live atmospheric telemetry for {snapshot.location.name}...
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-[#FF5364]/40 bg-[#FF5364]/10 p-3.5 text-xs text-[#FFD4D9]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF5364]" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}
                <div ref={scrollEndRef} />
              </div>

              {/* Quick Prompt Chips + Input */}
              <div className="border-t border-white/[0.08] bg-[#080B10] px-5 py-4">
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      disabled={isSending}
                      onClick={() => void sendQuestion(chip)}
                      className="rounded-lg border border-white/10 bg-[#111720] px-2.5 py-1.5 text-[11px] font-medium text-[#C6D1DE] transition-colors hover:border-[#42E8FF]/45 hover:text-white disabled:opacity-50 cursor-pointer"
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void sendQuestion(input);
                  }}
                  className="flex items-center gap-2"
                >
                  <label htmlFor={inputId} className="sr-only">
                    Ask ATMOS AI about air quality
                  </label>
                  <input
                    id={inputId}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    maxLength={600}
                    placeholder="Ask about running, masks, cleaner areas..."
                    className="min-h-[42px] flex-1 rounded-xl border border-white/12 bg-[#111720] px-3.5 text-xs text-white placeholder-[#92A0B2] focus:border-[#42E8FF]"
                  />
                  <button
                    type="submit"
                    disabled={isSending || input.trim().length < 2}
                    aria-label="Send question to ATMOS AI"
                    className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-[#42E8FF] text-[#080B10] transition-colors hover:bg-[#74EEFF] disabled:opacity-40 cursor-pointer"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
