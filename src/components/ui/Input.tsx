/**
 * Accessible labeled Input and Select form controls with WCAG 1.4.11 non-text border contrast.
 */

import React from "react";

interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  label?: string;
  hideLabel?: boolean;
  inputSize?: "md" | "lg";
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
  containerClassName?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    id,
    label,
    hideLabel = false,
    inputSize = "md",
    leftIcon,
    rightSlot,
    containerClassName = "",
    className = "",
    ...rest
  },
  ref
) {
  const heightClass = inputSize === "lg" ? "h-14 text-base" : "h-11 text-sm";
  const plClass = leftIcon ? "pl-11" : "pl-3.5";
  const prClass = rightSlot ? "pr-10" : "pr-3.5";

  return (
    <div className={containerClassName}>
      {label && (
        <label
          htmlFor={id}
          className={
            hideLabel
              ? "sr-only"
              : "mb-1.5 block text-[13px] font-medium text-ink-secondary"
          }
        >
          {label}
        </label>
      )}
      <div className="relative">
        {leftIcon && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted"
          >
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          id={id}
          className={`w-full rounded-control border border-[#64748B] bg-surface text-ink placeholder:text-ink-muted transition-colors duration-150 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 ${heightClass} ${plClass} ${prClass} ${className}`}
          {...rest}
        />
        {rightSlot && (
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2">{rightSlot}</div>
        )}
      </div>
    </div>
  );
});

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hideLabel?: boolean;
  containerClassName?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { id, label, hideLabel = false, containerClassName = "", className = "", children, ...rest },
  ref
) {
  return (
    <div className={containerClassName}>
      {label && (
        <label
          htmlFor={id}
          className={
            hideLabel
              ? "sr-only"
              : "mb-1.5 block text-[13px] font-medium text-ink-secondary"
          }
        >
          {label}
        </label>
      )}
      <select
        ref={ref}
        id={id}
        className={`h-11 w-full rounded-control border border-[#64748B] bg-surface px-3.5 text-sm text-ink transition-colors duration-150 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 ${className}`}
        {...rest}
      >
        {children}
      </select>
    </div>
  );
});
