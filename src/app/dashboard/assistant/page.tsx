"use client";

import React, { useEffect, useRef, useState } from "react";
import { AlertOctagon, Bot, Send, ShieldAlert, Sparkles, User } from "lucide-react";
import { useAerisStore } from "@/lib/store/aeris-store";
import { getLocaleStrings } from "@/lib/i18n/strings";
import { formatStandardName } from "@/services/environment/cpcb-aqi";
import { getAQIDetail } from "@/services/environment/aqi-standards";
import { containsUrgentSymptoms } from "@/services/ai/plan-schema";
import { liquidPointerProps } from "@/lib/ui/liquid-glass";
import { MAX_CHAT_HISTORY_ITEMS, MAX_CHAT_MESSAGE_LENGTH } from "@/lib/validation/schemas";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  source?: string;
  urgentMedicalCare?: boolean;
}

const STARTER_QUESTIONS = [
  "Can my kid play cricket today?",
  "Do houseplants clean winter smog?",
  "Give me zero-cost indoor air hacks for AQI > 300",
  "How much CO2 & PM does Metro save vs my scooter?",
];

export default function AssistantPage() {
  const { snapshot, user, location, aqiStandard, language, setLanguage, showToast } =
    useAerisStore();
  const t = getLocaleStrings(language);

  const currentRoundedAqi = Math.round(snapshot?.aqi ?? 336);
  const currentStdName = formatStandardName(aqiStandard);
  const currentBandLabel = getAQIDetail(currentRoundedAqi, aqiStandard).label;

  const welcomeText = `Namaste ${user.name.split(" ")[0] || "there"}! I'm monitoring **${location.name}** (${currentStdName} ${currentRoundedAqi} • ${currentBandLabel}). Ask about school runs, kids' outdoor cricket, purifier/DIY fan sizing, or commute impact — every figure I cite comes straight from calculated telemetry.`;

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: welcomeText,
      source: "AERIS Grounded Coach",
    },
  ]);

  useEffect(() => {
    setMessages((prev) =>
      prev.length === 1 && prev[0].id === "welcome" ? [{ ...prev[0], content: welcomeText }] : prev
    );
  }, [welcomeText]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, isSending]);

  const sendMessage = async (text: string) => {
    const clean = text.trim().slice(0, MAX_CHAT_MESSAGE_LENGTH);
    if (!clean || isSending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: clean,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsSending(true);

    // Client-side instant triage check too (server also enforces identically)
    const urgentDetected = containsUrgentSymptoms(clean);

    try {
      const res = await fetch("/api/v1/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: clean,
          history: messages
            .slice(-MAX_CHAT_HISTORY_ITEMS)
            .map((m) => ({ role: m.role, content: m.content })),
          environmentalContext: snapshot
            ? {
                city: location.name,
                aqi: snapshot.aqi,
                aqiStandard,
                category: snapshot.category,
                dominantPollutant: snapshot.dominantPollutant,
                pm2_5: snapshot.pollutants.pm2_5.value,
                pm10: snapshot.pollutants.pm10.value,
                temperatureC: snapshot.weather.temperatureC,
                humidity: snapshot.weather.relativeHumidity,
                windSpeedKmh: snapshot.weather.windSpeedKmh,
                weatherCondition: snapshot.weather.conditionDescription,
              }
            : undefined,
          userPreferences: {
            ...user,
            language,
          },
        }),
      });

      const data = (await res.json()) as {
        reply?: string;
        source?: string;
        urgentMedicalCare?: boolean;
        error?: string;
        message?: string;
      };

      if (!res.ok) {
        const friendlyError =
          data.error ||
          data.message ||
          "Unable to reach AERIS Coach right now. Please wait a moment and try again.";
        showToast(friendlyError, { tone: "info" });
        setMessages((prev) => [
          ...prev,
          {
            id: `limit-${Date.now()}`,
            role: "assistant",
            content: urgentDetected
              ? `${t.emergencySymptomNotice}\n\n${friendlyError}`
              : friendlyError,
            source: res.status === 429 ? "Rate Limit Notice" : "AERIS Coach",
            urgentMedicalCare: urgentDetected,
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content:
            data.reply ||
            "Sorry, I could not evaluate that question right now. Please check Today's summary.",
          source: data.source || "AERIS Context Engine",
          urgentMedicalCare: Boolean(data.urgentMedicalCare || urgentDetected),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content: urgentDetected
            ? t.emergencySymptomNotice
            : "Connection interrupted. Follow today's Best Outdoor Window and ventilation guardrail on your Daily Plan.",
          source: "Local Safety Guardrail",
          urgentMedicalCare: urgentDetected,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <span className="text-xs font-medium text-accent">
            Grounded GenAI Guidance • {location.name} ({aqiStandard} {snapshot?.aqi ?? 336})
          </span>
          <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Ask AERIS <span className="font-serif italic font-normal text-accent">anything</span>
          </h1>
          <p className="text-xs sm:text-sm text-foreground-secondary">
            Reads your family profile, live smog levels, and exposure calculators before answering.
          </p>
        </div>

        <div
          role="group"
          aria-label="Language"
          className="lg-glass-dock p-0.5 rounded-full inline-flex self-start"
        >
          {(["en", "hi"] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setLanguage(lang)}
              className={`px-3 min-h-[40px] rounded-full text-xs font-semibold ${
                language === lang ? "bg-accent text-background" : "text-foreground-secondary"
              }`}
            >
              {lang === "en" ? "EN" : "हिंदी"}
            </button>
          ))}
        </div>
      </div>

      {/* Persistent Health Disclaimer */}
      <div className="rounded-2xl border border-amber-300/25 bg-amber-300/[0.07] px-4 py-3 flex items-start gap-2.5 text-xs text-foreground-secondary">
        <ShieldAlert className="w-4 h-4 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
        <span>{t.disclaimerShort}</span>
      </div>

      {/* Quick Starters */}
      <div className="flex flex-wrap gap-2">
        {STARTER_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendMessage(q)}
            className="min-h-[40px] px-3.5 py-2 rounded-full border border-white/[0.1] bg-white/[0.03] hover:bg-accent/10 hover:border-accent/35 text-xs text-foreground-secondary hover:text-foreground transition-colors text-left"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Log */}
      <div
        role="log"
        aria-label="AERIS AI Coach conversation"
        aria-live="polite"
        aria-relevant="additions"
        aria-busy={isSending}
        className="atmosphere-card rounded-3xl p-4 sm:p-6 flex flex-col gap-4 min-h-[300px] sm:min-h-[380px] max-h-[50dvh] sm:max-h-[58dvh] overflow-y-auto overscroll-contain"
      >
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex items-start gap-3 ${m.role === "user" ? "flex-row-reverse" : ""}`}
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border ${
                m.urgentMedicalCare
                  ? "bg-aeris-danger/20 border-aeris-danger text-aeris-danger"
                  : m.role === "user"
                    ? "bg-white/[0.08] border-white/[0.15] text-foreground"
                    : "bg-accent/15 border-accent/30 text-accent"
              }`}
            >
              {m.urgentMedicalCare ? (
                <AlertOctagon className="w-4 h-4" aria-hidden="true" />
              ) : m.role === "user" ? (
                <User className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Bot className="w-4 h-4" aria-hidden="true" />
              )}
            </div>

            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed space-y-2 ${
                m.urgentMedicalCare
                  ? "bg-aeris-danger/15 border-2 border-aeris-danger text-foreground"
                  : m.role === "user"
                    ? "bg-accent text-background font-medium"
                    : "bg-white/[0.04] border border-white/[0.08] text-foreground"
              }`}
            >
              {m.urgentMedicalCare && (
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-aeris-danger">
                  <AlertOctagon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Emergency Clinical Guidance First</span>
                </div>
              )}

              <div className="whitespace-pre-line">{m.content.replace(/\*\*(.*?)\*\*/g, "$1")}</div>

              {m.source && m.role === "assistant" && (
                <div className="text-[11px] text-foreground-muted pt-1 border-t border-white/[0.06] flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-accent shrink-0" aria-hidden="true" />
                  <span>{m.source}</span>
                </div>
              )}
            </div>
          </div>
        ))}

        {isSending && (
          <div className="flex items-center gap-2 text-xs text-foreground-secondary pl-11">
            <span className="w-2 h-2 rounded-full bg-accent animate-pulse" aria-hidden="true" />
            <span>Evaluating telemetry &amp; calculators...</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="flex items-center gap-2.5"
      >
        <label htmlFor="assistant-input" className="sr-only">
          Ask AERIS a question about today&apos;s air quality
        </label>
        <input
          id="assistant-input"
          type="text"
          maxLength={MAX_CHAT_MESSAGE_LENGTH}
          aria-describedby="assistant-input-hint"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onFocus={(e) => {
            const el = e.currentTarget;
            setTimeout(() => {
              el.scrollIntoView({ behavior: "smooth", block: "nearest" });
            }, 120);
          }}
          placeholder="Ask about kids' cricket, indoor hacks, masks, or symptoms..."
          className="flex-1 min-w-0 min-h-[48px] rounded-full bg-white/[0.05] border border-white/[0.12] px-5 text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        />
        <span id="assistant-input-hint" className="sr-only">
          Maximum {MAX_CHAT_MESSAGE_LENGTH} characters
        </span>
        <button
          type="submit"
          disabled={isSending || !input.trim()}
          {...liquidPointerProps}
          aria-label="Ask question"
          className="lg-btn lg-btn-prominent min-w-[48px] min-h-[48px] px-5 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-45 shrink-0"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          <span className="hidden sm:inline">Ask</span>
        </button>
      </form>
    </div>
  );
}
