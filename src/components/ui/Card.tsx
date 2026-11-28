/**
 * Surface card and bordered card header layout primitives.
 */

import React from "react";

export interface CardProps extends React.HTMLAttributes<HTMLElement> {
  as?: "div" | "section" | "article";
  noPadding?: boolean;
}

/**
 * Base surface container card primitive.
 */
export const Card = React.memo(function Card({
  as: Component = "div",
  noPadding = false,
  className = "",
  children,
  ...rest
}: CardProps) {
  return (
    <Component
      className={`rounded-card border border-border bg-surface shadow-card ${
        noPadding ? "" : "p-6"
      } ${className}`}
      {...rest}
    >
      {children}
    </Component>
  );
});

export interface CardHeaderProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  bordered?: boolean;
  className?: string;
}

/**
 * Standard card header row with optional icon, subtitle, and right-aligned action slot.
 */
export const CardHeader = React.memo(function CardHeader({
  title,
  subtitle,
  icon,
  action,
  bordered = false,
  className = "",
}: CardHeaderProps) {
  return (
    <div
      className={`flex flex-wrap items-start justify-between gap-4 ${
        bordered ? "border-b border-border pb-4" : ""
      } ${className}`}
    >
      <div className="flex items-start gap-3">
        {icon && (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-tile border border-border bg-surface-subtle text-primary">
            {icon}
          </div>
        )}
        <div>
          <h2 className="text-card-title text-ink">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm text-ink-secondary">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
});
