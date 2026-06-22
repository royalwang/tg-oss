import {
  Icon as BlueprintIcon,
  Popover,
  Position,
  Tooltip
} from "@blueprintjs/core";
import * as React from "react";
import { isValidElement, useRef } from "react";
import { ToolbarIconButton } from "./ToolbarIconButton";

export type ToolbarPopoverButtonProps = {
  icon?: React.ReactNode;
  label?: React.ReactNode;
  isOpen?: boolean;
  isActive?: boolean;
  disabled?: boolean;
  tooltip?: React.ReactNode;
  dropdownTooltip?: React.ReactNode;
  tooltipDisabled?: boolean;
  popoverDisabled?: boolean;
  noDropdownIcon?: boolean;
  renderIconAbove?: boolean;
  dropdownIcon?: React.ReactNode;
  className?: string;
  targetClassName?: string;
  targetWrapperClassName?: string;
  dropdownClassName?: string;
  dropdownStyle?: React.CSSProperties;
  dataTestId?: string;
  onPrimaryClick?(): void;
  onToggleOpen?(): void;
  renderTargetWrapper?(target: React.ReactNode): React.ReactNode;
  children?: React.ReactNode;
};

export function ToolbarPopoverButton({
  icon,
  label,
  isOpen = false,
  isActive = false,
  disabled = false,
  tooltip,
  dropdownTooltip,
  tooltipDisabled,
  popoverDisabled,
  noDropdownIcon,
  renderIconAbove,
  dropdownIcon,
  className,
  targetClassName,
  targetWrapperClassName,
  dropdownClassName,
  dropdownStyle,
  dataTestId,
  onPrimaryClick,
  onToggleOpen,
  renderTargetWrapper,
  children
}: ToolbarPopoverButtonProps) {
  const dropdownNodeRef = useRef(null as any);

  const buttonTarget = (
    <div
      className={[targetWrapperClassName ?? "", className ?? ""]
        .filter(Boolean)
        .join(" ")}
    >
      {renderIconAbove && icon ? (
        <div>
          <div className="veToolbarItem">{icon}</div>
        </div>
      ) : null}

      {icon && !renderIconAbove ? (
        <ToolbarIconButton
          active={isActive}
          disabled={disabled}
          icon={isValidElement(icon) ? icon : <>{icon}</>}
          onClick={onPrimaryClick}
          tooltip={tooltipDisabled ? undefined : tooltip ?? label}
        />
      ) : null}

      {children && !noDropdownIcon ? (
        <Tooltip disabled={tooltipDisabled} content={dropdownTooltip}>
          <div
            className={[
              isOpen ? "isOpen" : "",
              dropdownIcon ? "" : "veToolbarDropdown",
              targetClassName ?? ""
            ]
              .filter(Boolean)
              .join(" ")}
            onClick={onToggleOpen}
          >
            {dropdownIcon ? (
              <div className="veToolbarIcon">
                <div>{dropdownIcon}</div>
              </div>
            ) : isOpen ? (
              <BlueprintIcon
                data-test={dataTestId}
                iconSize={13}
                icon="caret-up"
              />
            ) : (
              <BlueprintIcon
                data-test={dataTestId}
                iconSize={13}
                icon="caret-down"
              />
            )}
          </div>
        </Tooltip>
      ) : null}
    </div>
  );

  const wrappedTarget = renderTargetWrapper
    ? renderTargetWrapper(buttonTarget)
    : buttonTarget;

  return (
    <Popover
      disabled={popoverDisabled}
      isOpen={Boolean(children) && isOpen}
      onClose={(event: any) => {
        const srcElement = event?.srcElement || event?.target;
        if (
          event &&
          srcElement &&
          dropdownNodeRef.current &&
          (dropdownNodeRef.current.contains(srcElement as Node) ||
            !document.body.contains(srcElement as Node))
        ) {
          return;
        }

        onToggleOpen?.();
      }}
      canEscapeKeyClose
      minimal
      position={Position.BOTTOM}
      target={wrappedTarget}
      content={
        <div
          ref={(node: any) => {
            dropdownNodeRef.current = node;
          }}
          style={dropdownStyle}
          className={dropdownClassName}
        >
          {children}
        </div>
      }
    />
  );
}
