import type { SelectionRange, SequenceData, SequenceMode } from "./sequence";

export type EditorId = string;
export type EditorName = string;
export type AlignmentId = string;

export type EditorInteractionState = {
  selectionLayer: SelectionRange;
  caretPosition: number;
  findTool?: Record<string, unknown>;
  temporaryAnnotations?: Record<string, unknown>;
};

export type SequenceDocumentState = SequenceData;

export type SequenceHistoryEntry = {
  sequenceData: SequenceData;
  selectionLayer: SelectionRange;
  caretPosition: number;
};

export type SequenceHistoryState = {
  past: SequenceHistoryEntry[];
  future: SequenceHistoryEntry[];
};

export type PanelLayoutState = {
  panelsShown: PanelGroup[];
};

export type PanelGroup = PanelTab[];

export type PanelTab = {
  id: string;
  type?: string;
  name?: unknown;
  active?: boolean;
  canClose?: boolean;
  fullScreen?: boolean;
  lastActive?: number;
};

export type SequenceCasePreference =
  | "noPreference"
  | "uppercase"
  | "lowercase";

export type CreateYourOwnEnzymeState = {
  name: string;
  sequence: string;
  chop_top_index: number;
  chop_bottom_index: number;
  isOpen: boolean;
};

export type EditorInstanceState = {
  id: EditorId;
  name: EditorName;
  document: SequenceDocumentState;
  interaction: EditorInteractionState;
  panels: PanelLayoutState;
  history: SequenceHistoryState;
  tools?: Record<string, unknown>;
};

export type SharedEditorState = {
  createYourOwnEnzyme?: CreateYourOwnEnzymeState;
  uppercaseSequenceMapFont?: SequenceCasePreference;
  showGCContent?: boolean | null;
  labelLineIntensity?: number;
  labelSize?: number;
};

export type VectorEditorRootState = {
  editors: Record<EditorId, EditorInstanceState>;
  shared: SharedEditorState;
  alignments: Record<AlignmentId, unknown>;
};

export type EditorViewModel = {
  editorId: EditorId;
  editorName: EditorName;
  mode: SequenceMode;
  sequenceLength: number;
  sequenceDataForDisplay: SequenceData;
  interaction: {
    selectionLayer?: SelectionRange;
    caretPosition?: number;
  };
  document: {
    isProtein?: boolean;
    isOligo?: boolean;
    isRna?: boolean;
    isMixedRnaAndDna?: boolean;
    circular?: boolean;
    materiallyAvailable?: boolean;
    stateTrackingId?: unknown;
  };
  selectedCutsites?: unknown;
  filteredCutsites?: unknown;
  search: {
    findTool?: Record<string, unknown>;
    searchLayers?: unknown;
    matchedSearchLayer?: unknown;
    matchesTotal?: number;
  };
  panels: {
    panelsShown?: unknown;
  };
  visibility: {
    annotationVisibility?: Record<string, unknown>;
    annotationLabelVisibility?: Record<string, unknown>;
    annotationsToSupport?: Record<string, boolean>;
    typesToOmit?: Record<string, boolean>;
  };
  display: {
    uppercaseSequenceMapFont?: SequenceCasePreference;
    showGCContent?: boolean | null;
    readOnly?: boolean;
  };
  persistence: {
    lastSavedId?: unknown;
    hasBeenSaved?: boolean;
    canUndo?: boolean;
    canRedo?: boolean;
  };
};

export type EditorHandle = {
  updateEditor(values: Partial<EditorInstanceState> | Record<string, unknown>): void;
  getState(): unknown;
  close?(): void;
};
