/**
 * Accessible semantic HTML table primitives with screen-reader captions and column scopes.
 */

import React from "react";
import { Card } from "./Card";

interface TableCardProps {
  id?: string;
  ariaLabel?: string;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const TableCard = React.memo(function TableCard({
  id,
  ariaLabel,
  header,
  footer,
  children,
  className = "",
}: TableCardProps) {
  return (
    <Card
      id={id}
      as="section"
      aria-label={ariaLabel}
      noPadding
      className={`overflow-hidden ${className}`}
    >
      {header && <div className="border-b border-border p-6">{header}</div>}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          {ariaLabel && <caption className="sr-only">{ariaLabel}</caption>}
          {children}
        </table>
      </div>
      {footer && <div className="border-t border-border bg-surface-subtle/60 p-6">{footer}</div>}
    </Card>
  );
});

export function TableHead({ children }: { children: React.ReactNode }) {
  return (
    <thead className="sticky top-0 z-10 border-b border-border bg-surface-subtle text-xs font-semibold uppercase tracking-wider text-ink-secondary">
      {children}
    </thead>
  );
}

export function TableHeaderCell({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <th scope="col" className={`px-6 py-3.5 font-semibold ${className}`}>
      {children}
    </th>
  );
}

export function TableBody({ children }: { children: React.ReactNode }) {
  return <tbody className="divide-y divide-border bg-surface">{children}</tbody>;
}

export function TableRow({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <tr className={`h-14 transition-colors duration-150 hover:bg-surface-hover ${className}`}>
      {children}
    </tr>
  );
}

export function TableCell({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <td className={`px-6 py-3.5 align-middle text-ink ${className}`}>{children}</td>;
}
