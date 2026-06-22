import type * as React from "react";

import type { EditorName, EditorRegistries, PanelGroup, SelectionRange, SequenceData } from "../core/types";
import type { LegacyPanelMap } from "../registries";

export type EditorAnnotationsToSupport = {
  primers?: boolean;
  parts?: boolean;
  [key: string]: unknown;
};

export type EditorVersionHistoryState = {
  viewVersionHistory?: boolean;
  [key: string]: unknown;
};

export type EditorFullscreenOffsets = {
  xOffset?: number;
  yOffset?: number;
};

export type EditorUiOverrideProps = Record<string, unknown>;

export type EditorCoreProps = {
  editorName: EditorName;
  sequenceData: SequenceData;
  panelsShown: PanelGroup[];
  collapsePanel(id: string): void;
  collapseSplitScreen(panelId: string): void;
  closePanel(id: string): void;
  expandTabToSplitScreen(id: string): void;
  filteredRestrictionEnzymesUpdate(value: unknown): void;
  handleSave(): void;
  panelsShownUpdate(panels: PanelGroup[]): void;
  setPanelAsActive(id: string): void;
  togglePanelFullScreen(id: string): void;
};

export type EditorShellProps = EditorCoreProps & {
  additionalEnzymes?: unknown;
  allowPanelTabDraggable?: boolean;
  annotationsToSupport?: EditorAnnotationsToSupport;
  beforeReadOnlyChange?: unknown;
  disableBpEditing?: unknown;
  disableSetReadOnly?: unknown;
  caretPositionUpdate?: (position: number) => void;
  clickOverrides?: unknown;
  contentLeft?: React.ReactNode;
  displayMenuBarAboveTools?: boolean;
  doubleClickOverrides?: unknown;
  editorRegistries?: EditorRegistries;
  extraRightSidePanel?: React.ReactNode;
  fontHeightMultiplier?: unknown;
  fullScreenOffsets?: EditorFullscreenOffsets;
  getAcceptedInsertChars?: unknown;
  getSequenceAtVersion?: unknown;
  getVersionList?: unknown;
  handleFullscreenClose?: () => void;
  height?: number | string | null;
  hideSingleImport?: boolean;
  hideStatusBar?: boolean;
  hoveredId?: unknown;
  importSequenceFromFile?: (...args: unknown[]) => void;
  initialAnnotationToEdit?: string;
  isFullscreen?: boolean;
  maxAnnotationsToDisplay?: unknown;
  maxInsertSize?: unknown;
  menuSearchHotkey?: unknown;
  minHeight?: number;
  modifyTools?: (items: React.ReactNode[]) => React.ReactNode[];
  nameFontSizeCircularView?: unknown;
  noVersionHistory?: boolean;
  onPanelTabClose?: (id: string) => boolean | void;
  onPreviewModeFullscreenClose?: () => void;
  onSave?: unknown;
  onSelectionOrCaretChanged?: unknown;
  onlyShowLabelsThatDoNotFit?: boolean;
  panelMap?: LegacyPanelMap;
  previewModeButtonMenu?: unknown;
  previewModeFullscreen?: boolean;
  readOnly?: boolean;
  rightClickOverrides?: unknown;
  selectionLayer?: SelectionRange;
  shouldAutosave?: boolean;
  showAminoAcidUnitAsCodon?: boolean;
  showAvailability?: boolean;
  showCircularity?: boolean;
  showGCContentByDefault?: unknown;
  showMenuBar?: boolean;
  showMoleculeType?: boolean;
  showReadOnly?: boolean;
  gcDecimalDigits?: number;
  statusBarProps?: EditorUiOverrideProps;
  style?: React.CSSProperties;
  toolBarProps?: EditorUiOverrideProps;
  togglePreviewFullscreen?: () => void;
  updateSequenceData?: (...args: unknown[]) => void;
  versionHistory?: EditorVersionHistoryState;
  versionHistoryViewProps?: EditorUiOverrideProps;
  withPreviewMode?: boolean;
  withRotateCircularView?: boolean;
  withZoomCircularView?: boolean;
  withZoomLinearView?: boolean;
  [key: string]: unknown;
};
