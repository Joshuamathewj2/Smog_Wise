/**
 * Grounded follow-up chat and neighborhood community board types.
 */

export type ChatRole = "user" | "assistant";

export interface ChatHistoryEntry {
  role: ChatRole;
  content: string;
}

export interface ChatMessage extends ChatHistoryEntry {
  citations?: string[];
  timestamp: string;
}

export interface ChatResponsePayload {
  answer: string;
  citations: string[];
  provider: string;
  model: string;
  isFallback: boolean;
  guardrailApplied: boolean;
  disclaimer: string;
}

export type CommunityTipCategory =
  | "carpool"
  | "indoor-hack"
  | "school-timing"
  | "errand-batch";

export interface CommunityTip {
  id: string;
  colony: string;
  city: string;
  authorLabel: string;
  category: CommunityTipCategory;
  tip: string;
  estimatedCo2SavedKg?: number;
  createdAt: string;
  isExample: boolean;
  upvotes: number;
}

export type NewCommunityTipInput = Omit<
  CommunityTip,
  "id" | "createdAt" | "isExample" | "upvotes"
>;
