/**
 * Grounded follow-up co-pilot Q&A interface with starter chips and live citations.
 */

"use client";

import React from "react";
import { Loader2, MessageCircleQuestion, Send, ShieldCheck } from "lucide-react";
import { useChat } from "@/hooks";
import type { AqiData, LifestyleProfile } from "@/types";
import { Button } from "./ui/Button";
import { Card, CardHeader } from "./ui/Card";
import { Chip, PillBadge } from "./ui/Chip";
import { Input } from "./ui/Input";

export interface PlanChatProps {
  profile: LifestyleProfile;
  aqi: AqiData;
  planSummary: string;
}

/**
 * Renders the grounded follow-up Q&A assistant backed by `/api/chat` and safety guardrails.
 */
export const PlanChat = React.memo(function PlanChat({
  profile,
  aqi,
  planSummary,
}: PlanChatProps) {
  const { question, setQuestion, messages, loading, error, starterQuestions, askQuestion } =
    useChat(profile, aqi, planSummary);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void askQuestion(question);
  };

  return (
    <Card as="section" aria-label="Ask a grounded follow-up about your smog plan">
      <CardHeader
        bordered
        icon={<MessageCircleQuestion className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />}
        title="Ask a Follow-Up About Today's Plan"
        subtitle={`Grounded in ${aqi.city}'s live AQI (${aqi.aqiUS}), hourly forecast, and your family profile. Refuses medical diagnosis & folk remedies.`}
        action={
          <PillBadge tone="neutral">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" strokeWidth={1.75} aria-hidden="true" />
            <span>Safety guardrails active</span>
          </PillBadge>
        }
      />

      <div className="mt-4 flex flex-wrap gap-2">
        {starterQuestions.map((starter) => (
          <Chip
            key={starter}
            disabled={loading}
            onClick={() => void askQuestion(starter)}
            className="text-left font-medium"
          >
            &ldquo;{starter}&rdquo;
          </Chip>
        ))}
      </div>

      <div aria-live="polite" aria-busy={loading}>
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
            <Loader2 className="h-4 w-4 animate-spin text-primary" strokeWidth={1.75} aria-hidden="true" />
            <span>Checking hourly AQI forecast &amp; safety guardrails…</span>
          </div>
        )}
      </div>

      {error && (
        <p role="alert" aria-live="assertive" className="mt-3 text-xs font-medium text-alert-text">
          {error}
        </p>
      )}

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
          <Send className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Ask</span>
        </Button>
      </form>
    </Card>
  );
});
