import { Icon } from "@blueprintjs/core";
import * as React from "react";
import { useMemo } from "react";
import "./style.css";
import {
  ToolbarIconButton,
  ToolbarLayout
} from "../react/components/primitives";
import { resolveEditorRegistries } from "../registries";
import {
  defaultToolList,
  pickToolbarUserDefinedProps,
  resolveToolbarEntries,
  type ToolbarAssemblyProps,
  type ToolbarToolSpec
} from "./toolbarModel";

const isMobile = require("is-mobile");
const MenuBar = require("../MenuBar").default;
const { tabHeight } = require("../constants");

export type ToolBarProps = ToolbarAssemblyProps & {
  additionalTopRightToolbarButtons?: React.ReactNode;
  closeFullscreen?: boolean;
  contentLeft?: React.ReactNode;
  displayMenuBarAboveTools?: boolean;
  isProtein?: boolean;
  openHotkeyDialog?: () => void;
  showMenuBar?: boolean;
  toolList?: ToolbarToolSpec[];
};

export function ToolBar(props: ToolBarProps) {
  const {
    modifyTools,
    contentLeft,
    showMenuBar,
    displayMenuBarAboveTools,
    isProtein,
    openHotkeyDialog,
    onSave,
    editorName,
    editorRegistries,
    annotationsToSupport,
    handleFullscreenClose,
    closeFullscreen,
    additionalTopRightToolbarButtons,
    toolList = defaultToolList,
    ...rest
  } = props;

  const userDefinedProps = pickToolbarUserDefinedProps(props);
  const resolvedEditorRegistries = useMemo(
    () => resolveEditorRegistries(editorRegistries),
    [editorRegistries]
  );

  const toolEntries = useMemo(() => {
    return resolveToolbarEntries(toolList, {
      annotationsToSupport,
      editorName,
      editorRegistries: resolvedEditorRegistries,
      isProtein,
      onSave,
      userDefinedProps
    });
  }, [
    toolList,
    annotationsToSupport,
    editorName,
    resolvedEditorRegistries,
    isProtein,
    onSave,
    userDefinedProps
  ]);

  let items: React.ReactNode[] = toolEntries.map(({ toolName, Tool, toolbarItemProps }: any) => {
    return (
      <Tool
        {...rest}
        {...userDefinedProps}
        toolbarItemProps={toolbarItemProps}
        editorName={editorName}
        key={toolName}
      />
    );
  });

  if (modifyTools) {
    items = modifyTools(items);
  }

  const header =
    showMenuBar ? (
      <MenuBar
        openHotkeyDialog={openHotkeyDialog}
        {...userDefinedProps}
        onSave={onSave}
        style={{ marginLeft: 0 }}
        editorName={editorName}
      />
    ) : null;

  const trailing = (
    <div style={{ height: tabHeight, display: "flex" }}>
      {additionalTopRightToolbarButtons}
      {closeFullscreen && (
        <CloseFullscreenButton onClick={handleFullscreenClose} />
      )}
    </div>
  );

  return (
    <ToolbarLayout
      centerClassName="veToolbar"
      outerClassName="veToolbar-outer"
      leading={contentLeft}
      header={header}
      items={items}
      trailing={trailing}
      stackHeader={Boolean(displayMenuBarAboveTools && showMenuBar)}
      scrollItemsHorizontally={Boolean(displayMenuBarAboveTools && showMenuBar && isMobile())}
    />
  );
}

type CloseFullscreenButtonProps = {
  onClick?: () => void;
};

const CloseFullscreenButton = ({ onClick }: CloseFullscreenButtonProps) => {
  return (
    <ToolbarIconButton
      className="ve-close-fullscreen-button"
      icon={<Icon icon="minimize" />}
      onClick={onClick}
      tooltip="Close Fullscreen Mode"
      style={{
        marginTop: 2,
        marginRight: 2
      } as React.CSSProperties}
    />
  );
};

export { defaultToolList } from "./toolbarModel";
