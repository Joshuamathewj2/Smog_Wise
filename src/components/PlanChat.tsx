"use client";

import { useState } from "react";
import { Loader2, MessageCircleQuestion, Send, ShieldCheck } from "lucide-react";
import type { AqiData, ChatMessage, ChatResponsePayload, LifestyleProfile } from "@/lib/types";
import { Button } from "./ui/Button";
import { Card, CardHeader } from "./ui/Card";
import { Chip, PillBadge } from "./ui/Chip";
import { Input } from "./ui/Input";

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
    <Card as="section" aria-label="Ask a grounded follow-up about your smog plan">
      <CardHeader
        bordered
        icon={<MessageCircleQuestion className="h-5 w-5" strokeWidth={1.75} />}
        title="Ask a Follow-Up About Today's Plan"
        subtitle={`Grounded in ${aqi.city}'s live AQI (${aqi.aqiUS}), hourly forecast, and your family profile. Refuses medical diagnosis & folk remedies.`}
        action={
          <PillBadge tone="neutral">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" strokeWidth={1.75} />
            <span>Safety guardrails active</span>
          </PillBadge>
        }
      />

      {/* Starter Chips */}
      <div className="mt-4 flex flex-wrap gap-2">
        {starterQuestions.map((starter) => (
          <Chip
            key={starter}
            disabled={loading}
            onClick={() => askQuestion(starter)}
            className="text-left font-medium"
          >
            &ldquo;{starter}&rdquo;
          </Chip>
        ))}
      </div>

      {/* Conversation History */}
      {messages.length > 0 && (
        <div className="mt-5 space-y-3">
          {messages.map((msg, idx) => (
            <div
              key={`${msg.timestamp}-${idx}`}
              className={`rounded-tile p-4 text-sm ${
                msg.role === "user"
                  ? "ml-6 bg-primary text-white sm:ml-16"
                  : "mr-2 border border-border bg-surface-subtle text-ink sm:mr-12"
              }`}
            >
              <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider opacity-80">
                {msg.role === "user" ? "You" : "SmogWise Co-Pilot"}
              </div>
              <p className="leading-relaxed">{msg.content}</p>
              {msg.citations && msg.citations.length > 0 && (
                <div className="mt-3 border-t border-border pt-2.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Grounded in
                  </div>
                  <ul className="tabular-nums mt-1 space-y-0.5 text-xs text-ink-secondary">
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
        <div className="mt-4 flex items-center gap-2 text-xs font-medium text-ink-secondary">
          <Loader2 className="h-4 w-4 animate-spin text-primary" strokeWidth={1.75} />
          <span>Checking hourly AQI forecast &amp; safety guardrails…</span>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 text-xs font-medium text-alert-text">
          {error}
        </p>
      )}

      {/* Input form */}
      <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-2.5 sm:flex-row">
        <Input
          id="plan-chat-input"
          label="Ask a follow-up question"
          hideLabel
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder='Ask e.g. "Is it safe for my 6-year-old to play outside at 4 pm?"'
          containerClassName="flex-1"
        />
        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled={loading || question.trim().length < 2}
        >
          <Send className="h-4 w-4" strokeWidth={1.75} />
          <span>Ask</span>
        </Button>
      </form>
    </Card>
  );
}
