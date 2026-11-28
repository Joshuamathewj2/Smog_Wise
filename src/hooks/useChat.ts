/**
 * Hook for managing grounded follow-up Q&A conversations against `/api/chat`.
 */

"use client";

import { useCallback, useMemo, useState } from "react";
import type { AqiData, ChatMessage, ChatResponsePayload, LifestyleProfile } from "@/types";

export interface UseChatReturn {
  question: string;
  setQuestion: React.Dispatch<React.SetStateAction<string>>;
  messages: ChatMessage[];
  loading: boolean;
  error: string | null;
  starterQuestions: string[];
  askQuestion: (qText: string) => Promise<void>;
}

/**
 * Coordinates follow-up questions, starter prompt chips, and grounded chat responses.
 */
export function useChat(
  profile: LifestyleProfile,
  aqi: AqiData,
  planSummary: string
): UseChatReturn {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const starterQuestions = useMemo(
    () => [
      profile.household.kids > 0
        ? `Is it safe for my ${profile.household.kidAges?.split(",")[0]?.trim() || "6"}-year-old to play outside at 4 pm?`
        : `Is an outdoor walk safe at 4 pm today in ${aqi.city}?`,
      "Does eating jaggery or keeping indoor plants clear smog from lungs?",
      "What is the best low-budget indoor air hack tonight?",
    ],
    [aqi.city, profile.household.kidAges, profile.household.kids]
  );

  const askQuestion = useCallback(
    async (qText: string) => {
      const trimmed = qText.trim();
      if (trimmed.length < 2 || loading) return;

      setError(null);
      const userMsg: ChatMessage = {
        role: "user",
        content: trimmed,
        timestamp: new Date().toISOString(),
      };
      const priorHistory = messages.slice(-4).map((m) => ({ role: m.role, content: m.content }));
      setMessages((prev) => [...prev, userMsg]);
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
            history: priorHistory,
            question: trimmed,
          }),
        });
        const data = (await res.json()) as Partial<ChatResponsePayload> & { error?: string };
        if (!res.ok || !data.answer) {
          setError(data.error || "Could not answer right now. Please retry.");
          return;
        }
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: data.answer as string,
            citations: data.citations,
            timestamp: new Date().toISOString(),
          },
        ]);
      } catch {
        setError("Network error contacting SmogWise chat. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [aqi, loading, messages, planSummary, profile]
  );

  return {
    question,
    setQuestion,
    messages,
    loading,
    error,
    starterQuestions,
    askQuestion,
  };
}
