import { AnchorButton, Intent, Tooltip } from "@blueprintjs/core";
import type { ReactNode } from "react";
import * as React from "react";

export type ToolbarIconButtonProps = {
  icon: ReactNode;
  tooltip?: ReactNode;
  active?: boolean;
  disabled?: boolean;
  onClick?(): void;
  className?: string;
  style?: React.CSSProperties;
  title?: string;
  tabIndex?: number;
  id?: string;
  ["data-tip"]?: string;
};

export function ToolbarIconButton({
  icon,
  tooltip,
  active = false,
  disabled = false,
  onClick,
  className,
  ...buttonProps
}: ToolbarIconButtonProps) {
  const button = (
    <AnchorButton
      {...buttonProps}
      intent={Intent.PRIMARY}
      onClick={onClick}
      active={active}
      disabled={disabled}
      minimal
      icon={React.isValidElement(icon) ? icon : <>{icon}</>}
      className={className}
    />
  );

  if (!tooltip) {
    return button;
  }

  return (
    <Tooltip portalClassName="ve-toolbar-item-popover" content={tooltip}>
      {button}
    </Tooltip>
  );
}
