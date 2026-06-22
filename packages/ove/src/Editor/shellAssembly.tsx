import { pick } from "lodash-es";
import { Button, ButtonGroup, Intent } from "@blueprintjs/core";
import * as React from "react";

import SimpleCircularOrLinearView from "../SimpleCircularOrLinearView";
import { tabHeight } from "../constants";
import type { EditorName, SequenceData, SelectionRange } from "../core/types";
import type {
  EditorAnnotationsToSupport,
  EditorUiOverrideProps
} from "./types";

export type PreviewModeSurfaceProps = {
  style?: React.CSSProperties;
  previewModeButtonMenu?: unknown;
  onOpenEditor(): void;
  onOpenMenu?(event: unknown): void;
  sequenceData: SequenceData;
  hoveredId?: unknown;
  selectionLayer?: SelectionRange;
  editorName: EditorName;
};

export type StatusBarChromeProps = {
  beforeReadOnlyChange: unknown;
  disableBpEditing: unknown;
  disableSetReadOnly: unknown;
  editorName: EditorName;
  GCDecimalDigits: number | undefined;
  isProtein: boolean | undefined;
  onSave: unknown;
  onSelectionOrCaretChanged: unknown;
  showAminoAcidUnitAsCodon: unknown;
  showAvailability?: boolean;
  showCircularity?: boolean;
  showGCContentByDefault: unknown;
  showMoleculeType?: boolean;
  showReadOnly?: boolean;
} & EditorUiOverrideProps;

export function PreviewModeSurface({
  style,
  previewModeButtonMenu,
  onOpenEditor,
  onOpenMenu,
  sequenceData,
  hoveredId,
  selectionLayer,
  editorName
}: PreviewModeSurfaceProps) {
  return (
    <div style={{ ...style }} className="preview-mode-container">
      <div style={{ position: "relative" }}>
        <div className="preview-mode-buttons">
          <ButtonGroup className="preview-mode-view-fullscreen">
            <Button
              text="Open Editor"
              intent={Intent.PRIMARY}
              onClick={onOpenEditor}
            />
            {previewModeButtonMenu && (
              <Button
                icon="caret-down"
                intent={Intent.PRIMARY}
                onClick={onOpenMenu as any}
              />
            )}
          </ButtonGroup>
        </div>
        <div
          style={{ padding: 40 }}
          className="preview-mode-simple-sequence-view"
        >
          <SimpleCircularOrLinearView
            sequenceData={sequenceData}
            hoveredId={hoveredId}
            tabHeight={tabHeight}
            selectionLayer={selectionLayer}
            editorName={editorName}
            height={null}
            isProtein={sequenceData.isProtein}
            annotationLabelVisibility={{
              features: false,
              parts: false,
              cutsites: false,
              primers: false
            }}
          />
        </div>
      </div>
    </div>
  );
}

export function buildToolbarChromeProps(args: {
  pickedUserDefinedHandlersAndOpts: Record<string, unknown>;
  openHotkeyDialog(): void;
  showMenuBar?: boolean;
  displayMenuBarAboveTools?: boolean;
  handleFullscreenClose?: () => void;
  togglePreviewFullscreen(): void;
  isProtein: boolean | undefined;
  userDefinedHandlersAndOpts?: string[];
  annotationsToSupport?: EditorAnnotationsToSupport;
  isFullscreen?: boolean;
  previewModeFullscreen?: boolean;
  modifyTools?: (items: React.ReactNode[]) => React.ReactNode[];
  contentLeft?: React.ReactNode;
  editorName: EditorName;
  beforeReadOnlyChange?: unknown;
  toolBarProps?: EditorUiOverrideProps;
}) {
  const {
    pickedUserDefinedHandlersAndOpts,
    openHotkeyDialog,
    showMenuBar,
    displayMenuBarAboveTools,
    handleFullscreenClose,
    togglePreviewFullscreen,
    isProtein,
    userDefinedHandlersAndOpts,
    annotationsToSupport,
    isFullscreen,
    previewModeFullscreen,
    modifyTools,
    contentLeft,
    editorName,
    beforeReadOnlyChange,
    toolBarProps = {}
  } = args;

  return {
    ...pickedUserDefinedHandlersAndOpts,
    openHotkeyDialog,
    key: "toolbar",
    showMenuBar,
    displayMenuBarAboveTools,
    handleFullscreenClose:
      handleFullscreenClose || togglePreviewFullscreen,
    isProtein,
    userDefinedHandlersAndOpts,
    annotationsToSupport,
    closeFullscreen: !!(
      isFullscreen ? handleFullscreenClose : previewModeFullscreen
    ),
    modifyTools,
    contentLeft,
    editorName,
    withDigestTool: true,
    beforeReadOnlyChange,
    ...toolBarProps
  };
}

export function buildHotkeyHandlerProps(args: {
  menuSearchHotkey?: unknown;
  isHotkeyDialogOpen: boolean;
  closeHotkeyDialog(): void;
  pickedUserDefinedHandlersAndOpts: Record<string, unknown>;
  editorName: EditorName;
}) {
  const {
    menuSearchHotkey,
    isHotkeyDialogOpen,
    closeHotkeyDialog,
    pickedUserDefinedHandlersAndOpts,
    editorName
  } = args;

  return {
    menuSearchHotkey,
    hotkeyDialogProps: {
      isOpen: isHotkeyDialogOpen,
      onClose: closeHotkeyDialog
    },
    ...pickedUserDefinedHandlersAndOpts,
    editorName
  };
}

export function buildStatusBarChromeProps(args: {
  pickedUserDefinedHandlersAndOpts: Record<string, unknown>;
  beforeReadOnlyChange: unknown;
  disableBpEditing: unknown;
  disableSetReadOnly: unknown;
  isProtein?: boolean;
  onSave: unknown;
  onSelectionOrCaretChanged: unknown;
  gcDecimalDigits?: number;
  showAvailability?: boolean;
  showCircularity?: boolean;
  showGCContentByDefault: unknown;
  showMoleculeType?: boolean;
  showReadOnly?: boolean;
  sequenceData: SequenceData;
  editorName: EditorName;
  showAminoAcidUnitAsCodon: unknown;
  statusBarProps?: EditorUiOverrideProps;
}): StatusBarChromeProps {
  const {
    pickedUserDefinedHandlersAndOpts,
    beforeReadOnlyChange,
    disableBpEditing,
    disableSetReadOnly,
    isProtein,
    onSave,
    onSelectionOrCaretChanged,
    gcDecimalDigits,
    showAvailability,
    showCircularity,
    showGCContentByDefault,
    showMoleculeType,
    showReadOnly,
    sequenceData,
    editorName,
    showAminoAcidUnitAsCodon,
    statusBarProps = {}
  } = args;

  return {
    ...pickedUserDefinedHandlersAndOpts,
    beforeReadOnlyChange,
    disableBpEditing,
    disableSetReadOnly,
    onSave,
    onSelectionOrCaretChanged,
    GCDecimalDigits: gcDecimalDigits,
    isProtein,
    showAvailability,
    showCircularity: !!(
      showCircularity &&
      !sequenceData.isProtein &&
      !sequenceData.isOligo &&
      !sequenceData.isRna
    ),
    showGCContentByDefault,
    showMoleculeType,
    showReadOnly,
    editorName,
    showAminoAcidUnitAsCodon,
    ...statusBarProps
  } as StatusBarChromeProps;
}

export function buildGlobalDialogProps(args: {
  editorName: EditorName;
  pickedUserDefinedHandlersAndOpts: Record<string, unknown>;
  props: Record<string, unknown>;
}) {
  const { editorName, pickedUserDefinedHandlersAndOpts, props } = args;

  return {
    editorName,
    ...pickedUserDefinedHandlersAndOpts,
    dialogOverrides: pick(props, [
      "AddOrEditFeatureDialogOverride",
      "AddOrEditPartDialogOverride",
      "AddOrEditPrimerDialogOverride"
    ])
  };
}

export function buildDropHandlerChromeStyle(args: {
  editorHeight: number | string | null | undefined;
  minHeight: number;
  previewModeFullscreen: boolean;
  xOffset?: number;
  yOffset?: number;
  windowDimensions: Record<string, unknown>;
  style?: React.CSSProperties;
}) {
  const {
    editorHeight,
    minHeight,
    previewModeFullscreen,
    xOffset,
    yOffset,
    windowDimensions,
    style
  } = args;

  return {
    width: "100%",
    maxWidth: "100%",
    position: "relative",
    height: editorHeight,
    minHeight,
    display: "flex",
    flexDirection: "column",
    ...(previewModeFullscreen && {
      background: "white",
      zIndex: 15000,
      position: "fixed",
      top: yOffset || 0,
      left: xOffset || 0,
      ...windowDimensions
    }),
    ...style
  } as React.CSSProperties;
}
