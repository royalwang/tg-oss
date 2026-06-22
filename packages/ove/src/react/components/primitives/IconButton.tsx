import type { ButtonHTMLAttributes, ReactNode } from "react";
import * as React from "react";

export type IconButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "children"
> & {
  icon: ReactNode;
  label: string;
  tooltip?: string;
  isActive?: boolean;
};

export function IconButton({
  icon,
  label,
  tooltip,
  isActive = false,
  className,
  type = "button",
  ...buttonProps
}: IconButtonProps) {
  return (
    <button
      {...buttonProps}
      aria-label={label}
      aria-pressed={isActive || undefined}
      className={[
        "oveIconButton",
        isActive ? "oveIconButton-isActive" : "",
        className ?? ""
      ]
        .filter(Boolean)
        .join(" ")}
      title={tooltip ?? label}
      type={type}
    >
      {icon}
    </button>
  );
}
