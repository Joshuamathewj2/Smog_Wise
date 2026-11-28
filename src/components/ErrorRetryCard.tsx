/**
 * Reusable accessible error alert card with an inline retry button.
 */

"use client";

import React from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "./ui/Button";
import { Card } from "./ui/Card";

export interface ErrorRetryCardProps {
  message: string;
  actionLabel?: string;
  onRetry: () => void;
}

/**
 * Announces transient API errors assertively and offers a single-click retry action.
 */
export const ErrorRetryCard = React.memo(function ErrorRetryCard({
  message,
  actionLabel = "Retry",
  onRetry,
}: ErrorRetryCardProps) {
  return (
    <Card
      role="alert"
      aria-live="assertive"
      aria-atomic="true"
      className="flex flex-wrap items-center justify-between gap-4 border-alert-text/25 bg-alert-bg"
    >
      <div className="flex items-center gap-3 text-sm font-medium text-alert-text">
        <AlertCircle className="h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span>{message}</span>
      </div>
      <Button variant="primary" size="sm" onClick={onRetry}>
        {actionLabel}
      </Button>
    </Card>
  );
});
