"use client";

import { useState } from "react";
import { Loader2, MessageCircleQuestion, Send, ShieldCheck } from "lucide-react";
import type { AqiData, ChatMessage, ChatResponsePayload, LifestyleProfile } from "@/lib/types";

interface PlanChatProps {
  profile: LifestyleProfile;
  aqi: AqiData;
  planSummary: string;
}

export function PlanChat({ profile, aqi, planSummary }: PlanChatProps) {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const starterQuestions = [
    profile.household.kids > 0
      ? `Is it safe for my ${profile.household.kidAges?.split(",")[0]?.trim() || "6"}-year-old to play outside at 4 pm?`
      : `Is an outdoor walk safe at 4 pm today in ${aqi.city}?`,
    "Does eating jaggery or keeping indoor plants clear smog from lungs?",
    "What is the best low-budget indoor air hack tonight?",
  ];

  const askQuestion = async (qText: string) => {
    const trimmed = qText.trim();
    if (trimmed.length < 2 || loading) return;

    setError(null);
    const userMsg: ChatMessage = {
      role: "user",
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setQuestion("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile,
          aqi,
          planSummary,
          history: messages.slice(-4).map((m) => ({ role: m.role, content: m.content })),
          question: trimmed,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not answer right now. Please retry.");
        return;
      }
      const payload = data as ChatResponsePayload;
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: payload.answer,
          citations: payload.citations,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch {
      setError("Network error contacting SmogWise chat. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    askQuestion(question);
  };

  return (
    <section
      aria-label="Ask a grounded follow-up about your smog plan"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700">
            <MessageCircleQuestion className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Ask a Follow-Up About Today&apos;s Plan
            </h3>
            <p className="text-xs text-slate-500">
              Grounded in {aqi.city}&apos;s live AQI ({aqi.aqiUS}), hourly forecast, and your family
              profile. Refuses medical diagnosis &amp; folk remedies.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
          Safety guardrails active
        </span>
      </div>

      {/* Starter Chips */}
      <div className="mt-4 flex flex-wrap gap-2">
        {starterQuestions.map((starter) => (
          <button
            key={starter}
            type="button"
            disabled={loading}
            onClick={() => askQuestion(starter)}
            className="rounded-full border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-left text-xs font-medium text-emerald-950 transition hover:bg-emerald-100 disabled:opacity-50"
          >
            &ldquo;{starter}&rdquo;
          </button>
        ))}
      </div>

      {/* Conversation History */}
      {messages.length > 0 && (
        <div className="mt-4 space-y-3">
          {messages.map((msg, idx) => (
            <div
              key={`${msg.timestamp}-${idx}`}
              className={`rounded-xl p-3.5 text-sm ${
                msg.role === "user"
                  ? "ml-6 bg-emerald-900 text-white sm:ml-16"
                  : "mr-2 border border-slate-200 bg-slate-50 text-slate-800 sm:mr-12"
              }`}
            >
              <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider opacity-75">
                {msg.role === "user" ? "You" : "SmogWise Co-Pilot"}
              </div>
              <p className="leading-relaxed">{msg.content}</p>
              {msg.citations && msg.citations.length > 0 && (
                <div className="mt-2.5 border-t border-slate-200 pt-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Grounded in
                  </div>
                  <ul className="mt-1 space-y-0.5 font-mono text-[11px] text-slate-600">
                    {msg.citations.map((c) => (
                      <li key={c}>• {c}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {loading && (
        <div className="mt-3 flex items-center gap-2 text-xs font-medium text-emerald-800">
          <Loader2 className="h-4 w-4 animate-spin" />
          Checking hourly AQI forecast &amp; safety guardrails...
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 text-xs font-medium text-rose-700">
          {error}
        </p>
      )}

      {/* Input form */}
      <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
        <label htmlFor="plan-chat-input" className="sr-only">
          Ask a follow-up question
        </label>
        <input
          id="plan-chat-input"
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder='Ask e.g. "Is it safe for my 6-year-old to play outside at 4 pm?"'
          className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
        />
        <button
          type="submit"
          disabled={loading || question.trim().length < 2}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-900 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          Ask
        </button>
      </form>
    </section>
  );
}
