import type { ReactNode } from "react";
import * as React from "react";

export type SegmentedControlOption<TValue extends string> = {
  value: TValue;
  label: ReactNode;
  disabled?: boolean;
};

export type SegmentedControlProps<TValue extends string> = {
  label: string;
  value: TValue;
  options: SegmentedControlOption<TValue>[];
  onChange(value: TValue): void;
  className?: string;
};

export function SegmentedControl<TValue extends string>({
  label,
  value,
  options,
  onChange,
  className
}: SegmentedControlProps<TValue>) {
  return (
    <div
      aria-label={label}
      className={["oveSegmentedControl", className ?? ""]
        .filter(Boolean)
        .join(" ")}
      role="group"
    >
      {options.map(option => (
        <button
          aria-pressed={option.value === value}
          className={[
            "oveSegmentedControl-option",
            option.value === value
              ? "oveSegmentedControl-option-isActive"
              : ""
          ]
            .filter(Boolean)
            .join(" ")}
          disabled={option.disabled}
          key={option.value}
          onClick={() => onChange(option.value)}
          type="button"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
