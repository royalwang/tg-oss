import * as React from "react";
import { noop } from "lodash-es";

import { ToolbarPopoverButton } from "../react/components/primitives";
import { connectToEditor } from "../withEditorProps";
import "./style.css";

export type ToolbarItemProps = {
  overrides?: Record<string, unknown>;
  isOpen?: boolean;
  index?: number;
  Icon?: React.ReactNode | React.ComponentType<{ toggleDropdown: () => void }>;
  onIconClick?: "toggleDropdown" | (() => void);
  tooltip?: React.ReactNode;
  tooltipToggled?: React.ReactNode;
  dropdowntooltip?: React.ReactNode;
  Dropdown?: React.ComponentType<Record<string, unknown>>;
  disabled?: boolean;
  isHidden?: boolean;
  renderIconAbove?: boolean;
  noDropdownIcon?: boolean;
  IconWrapper?: React.ComponentType<Record<string, unknown>>;
  editorName?: string;
  popoverDisabled?: boolean;
  IconWrapperProps?: Record<string, unknown>;
  toolName?: string;
  dropdownicon?: React.ReactNode;
  tooltipDisabled?: boolean;
  toggled?: boolean;
  openToolbarItemUpdate?(toolName: string): void;
  [key: string]: unknown;
};

function ToolbarItemComponent(props: ToolbarItemProps) {
  const { overrides = {} } = props;
  const mergedProps = { ...props, ...overrides } as ToolbarItemProps;
  const {
    isOpen,
    index,
    Icon,
    onIconClick = noop,
    tooltip = "",
    tooltipToggled,
    dropdowntooltip = "",
    Dropdown,
    disabled,
    isHidden,
    renderIconAbove,
    noDropdownIcon,
    IconWrapper,
    editorName,
    popoverDisabled,
    IconWrapperProps,
    toolName,
    dropdownicon,
    tooltipDisabled,
    toggled = false,
    openToolbarItemUpdate,
    ...rest
  } = mergedProps;

  const toggleDropdown = ({ forceClose = false }: { forceClose?: boolean } = {}) => {
    if (!toolName || !openToolbarItemUpdate) return;
    openToolbarItemUpdate(isOpen || forceClose ? "" : toolName);
  };

  if (!toolName) console.warn("toolName is required!");
  if (isHidden) return null;

  const tooltipToDisplay = toggled && tooltipToggled ? tooltipToggled : tooltip;

  const resolvedIcon =
    typeof Icon === "function" ? <Icon toggleDropdown={() => toggleDropdown()} /> : Icon;

  const dropdownContent = Dropdown ? (
    <Dropdown
      {...rest}
      editorName={editorName}
      toggleDropdown={toggleDropdown}
    />
  ) : null;

  const renderTargetWrapper = IconWrapper
    ? (target: React.ReactNode) => (
        <IconWrapper {...IconWrapperProps}>
          {({ getRootProps, getInputProps }: any) => (
            <div {...getRootProps()}>
              <input {...getInputProps()} />
              {target}
            </div>
          )}
        </IconWrapper>
      )
    : undefined;

  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      {index !== 0 && <div className="veToolbarSpacer" />}

      <ToolbarPopoverButton
        className={`veToolbarItemOuter ve-tool-container-${toolName}${
          disabled ? " disabled" : ""
        }`}
        targetClassName={dropdownicon ? "" : "veToolbarDropdown"}
        targetWrapperClassName=""
        dropdownClassName="ve-toolbar-dropdown content"
        dropdownStyle={{ padding: 10, minWidth: 250, maxWidth: 350 }}
        dataTestId={toolName + "Dropdown"}
        disabled={disabled}
        dropdownIcon={dropdownicon}
        dropdownTooltip={dropdowntooltip}
        isActive={toggled}
        isOpen={Boolean(isOpen)}
        icon={resolvedIcon}
        label={tooltipToDisplay}
        noDropdownIcon={noDropdownIcon}
        onPrimaryClick={
          onIconClick === "toggleDropdown"
            ? () => toggleDropdown()
            : (onIconClick as () => void)
        }
        onToggleOpen={() => toggleDropdown()}
        popoverDisabled={popoverDisabled}
        renderIconAbove={renderIconAbove}
        renderTargetWrapper={renderTargetWrapper}
        tooltip={tooltipToDisplay}
        tooltipDisabled={tooltipDisabled}
      >
        {dropdownContent}
      </ToolbarPopoverButton>
    </div>
  );
}

export default connectToEditor(({ toolBar = {} }: any, { toolName }: ToolbarItemProps) => ({
  isOpen: toolBar.openItem === toolName
}))(ToolbarItemComponent);
