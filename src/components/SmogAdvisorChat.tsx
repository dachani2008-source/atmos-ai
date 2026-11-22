import { useId, useState } from 'react';
import { AlertCircle, Send } from 'lucide-react';
import type {
  AdvisorMessage,
  HouseholdProfile,
} from '../domain/types';

interface SmogAdvisorChatProps {
  cityName: string;
  usAqi: number;
  indiaAqi: number;
  pm25: number;
  safeWindowLabel: string;
  profile: HouseholdProfile;
  messages: AdvisorMessage[];
  onAddMessages: (next: AdvisorMessage[]) => void;
}

const QUICK_PROMPTS: readonly string[] = [
  'How do I build an affordable DIY Corsi-Rosenthal box filter for a bedroom?',
  'Is it safe for children or older adults to walk outside today, and what mask helps most?',
  'What zero-cost kitchen changes cut indoor PM2.5 during sealed-window winter days?',
  'How can our 50-household apartment society lower winter smog together this week?',
];

export function SmogAdvisorChat({
  cityName,
  usAqi,
  indiaAqi,
  pm25,
  safeWindowLabel,
  profile,
  messages,
  onAddMessages,
}: SmogAdvisorChatProps) {
  const [question, setQuestion] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputId = useId();

  const submitQuestion = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (trimmed.length < 2 || isSending) {
      return;
    }

    setIsSending(true);
    setError(null);

    const userMessage: AdvisorMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMessage];
    onAddMessages(nextHistory);
    setQuestion('');

    try {
      const response = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          history: messages.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          context: {
            cityName,
            usAqi,
            indiaAqi,
            pm25,
            safeWindowLabel,
            profile,
          },
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
      };

      if (!response.ok || !data.reply) {
        throw new Error(
          data.error ?? `Advisor request failed (${response.status})`,
        );
      }

      const assistantMessage: AdvisorMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toISOString(),
      };
      onAddMessages([...nextHistory, assistantMessage]);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach the smog advisor right now.',
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <section
      aria-labelledby="advisor-heading"
      className="flex flex-col gap-6 rounded-xl border border-emerald-200/10 bg-[#0E1F1C] p-6"
    >
      <div className="border-b border-emerald-200/10 pb-4">
        <h2
          id="advisor-heading"
          className="text-xl font-semibold text-[#F2F7F5]"
        >
          GenAI Winter Smog &amp; Clean-Air Advisor
        </h2>
        <p className="mt-1 text-xs text-[#A3BEB5] tabular-nums">
          Grounded in {cityName} · US AQI {usAqi} · India NAQI {indiaAqi} ·
          PM2.5 {pm25} µg/m³ · Cleanest airing window {safeWindowLabel}
        </p>
      </div>

      {/* Quick-Start Smog Prompts */}
      <div>
        <p className="mb-2.5 text-xs font-medium text-[#8AA89E]">
          Suggested household &amp; community questions:
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={isSending}
              onClick={() => void submitQuestion(prompt)}
              className="min-h-[44px] rounded-lg border border-emerald-200/12 bg-[#081412] px-3.5 py-2.5 text-left text-xs leading-relaxed text-[#D6E6E0] transition-colors hover:border-emerald-400/40 hover:text-white disabled:opacity-60 cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Conversation Transcript */}
      <div
        aria-live="polite"
        aria-label="Advisor conversation transcript"
        className="flex min-h-[260px] max-h-[460px] flex-col gap-4 overflow-y-auto rounded-lg border border-emerald-200/10 bg-[#081412] p-4"
      >
        {messages.length === 0 ? (
          <p className="my-auto text-center text-sm text-[#8AA89E]">
            Ask any question about indoor filtration, school commutes, cooking
            fumes, mask fit, or neighborhood winter-smog actions.
          </p>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <span className="mb-1 text-[11px] font-medium text-[#8AA89E]">
                {msg.role === 'user' ? 'You' : 'Air Quality Assistant'}
              </span>
              <div
                className={`max-w-2xl whitespace-pre-line rounded-lg px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-emerald-400/15 text-[#F2F7F5] border border-emerald-400/25'
                    : 'bg-[#0E1F1C] text-[#E6F0EC] border border-emerald-200/10'
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))
        )}

        {isSending && (
          <p className="text-xs text-emerald-300">
            Analyzing local telemetry and crafting tailored advice...
          </p>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-rose-400/40 bg-rose-950/35 px-4 py-3 text-xs text-rose-100"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-rose-300"
            aria-hidden="true"
          />
          <p>{error}</p>
        </div>
      )}

      {/* Question Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submitQuestion(question);
        }}
        className="flex flex-col gap-3 sm:flex-row"
      >
        <label htmlFor={inputId} className="sr-only">
          Ask the Urban Air Quality Assistant a question
        </label>
        <input
          id={inputId}
          type="text"
          maxLength={600}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about smog safety, indoor air hacks, or low-emission choices..."
          className="min-h-[44px] flex-1 rounded-lg border border-emerald-200/15 bg-[#081412] px-4 py-2.5 text-sm text-[#F2F7F5] placeholder-[#8AA89E] focus:border-emerald-400"
        />
        <button
          type="submit"
          disabled={isSending || question.trim().length < 2}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-[#04120E] transition-colors hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span>Ask Advisor</span>
        </button>
      </form>
    </section>
  );
}
