import type { EditorName, EditorViewModel, SequenceData } from "../types";
import { getSequenceMode } from "../policies";

type LegacySequenceData = SequenceData & {
  isProtein?: boolean;
  isOligo?: boolean;
  isRna?: boolean;
  isMixedRnaAndDna?: boolean;
  circular?: boolean;
  materiallyAvailable?: boolean;
  stateTrackingId?: string;
};

export type LegacyEditorState = {
  sequenceData?: LegacySequenceData;
  editorName?: EditorName;
  findTool?: Record<string, unknown>;
  sequenceDataHistory?: {
    past?: unknown[];
    future?: unknown[];
  };
  selectionLayer?: EditorViewModel["interaction"]["selectionLayer"];
  caretPosition?: number;
  selectedCutsites?: EditorViewModel["selectedCutsites"];
  filteredCutsites?: EditorViewModel["filteredCutsites"];
  searchLayers?: EditorViewModel["search"]["searchLayers"];
  matchedSearchLayer?: EditorViewModel["search"]["matchedSearchLayer"];
  panelsShown?: EditorViewModel["panels"]["panelsShown"];
  temporaryAnnotations?: Record<string, unknown>;
  annotationVisibility?: Record<string, unknown>;
  annotationLabelVisibility?: Record<string, unknown>;
  annotationsToSupport?: Record<string, boolean>;
  typesToOmit?: Record<string, boolean>;
  uppercaseSequenceMapFont?: EditorViewModel["display"]["uppercaseSequenceMapFont"];
  showGCContent?: boolean | null;
  readOnly?: boolean;
  lastSavedId?: string;
};

export type { EditorInstanceState } from "../types";

export function createEditorViewModel(
  editorName: EditorName,
  editorState: LegacyEditorState
): EditorViewModel {
  const sequenceData: LegacySequenceData = editorState.sequenceData ?? { sequence: "" };
  const sequence = sequenceData.sequence ?? "";
  const findTool = editorState.findTool ?? undefined;
  const sequenceDataHistory = editorState.sequenceDataHistory ?? undefined;

  return {
    editorId: editorName,
    editorName,
    mode: getSequenceMode(sequenceData),
    sequenceLength: sequence.length,
    sequenceDataForDisplay: sequenceData,
    interaction: {
      selectionLayer: editorState.selectionLayer,
      caretPosition: editorState.caretPosition
    },
    document: {
      isProtein: sequenceData.isProtein,
      isOligo: sequenceData.isOligo,
      isRna: sequenceData.isRna,
      isMixedRnaAndDna: sequenceData.isMixedRnaAndDna,
      circular: sequenceData.circular,
      materiallyAvailable: sequenceData.materiallyAvailable,
      stateTrackingId: sequenceData.stateTrackingId
    },
    selectedCutsites: editorState.selectedCutsites,
    filteredCutsites: editorState.filteredCutsites,
    search: {
      findTool,
      searchLayers: editorState.searchLayers,
      matchedSearchLayer: editorState.matchedSearchLayer,
      matchesTotal:
        typeof findTool?.["matchesTotal"] === "number"
          ? (findTool["matchesTotal"] as number)
          : undefined
    },
    panels: {
      panelsShown: editorState.panelsShown
    },
    visibility: {
      annotationVisibility: editorState.annotationVisibility,
      annotationLabelVisibility: editorState.annotationLabelVisibility,
      annotationsToSupport: editorState.annotationsToSupport,
      typesToOmit: editorState.typesToOmit
    },
    display: {
      uppercaseSequenceMapFont: editorState.uppercaseSequenceMapFont,
      showGCContent: editorState.showGCContent,
      readOnly: editorState.readOnly
    },
    persistence: {
      lastSavedId: editorState.lastSavedId,
      hasBeenSaved:
        sequenceData.stateTrackingId === "initialLoadId" ||
        sequenceData.stateTrackingId === editorState.lastSavedId,
      canUndo: Boolean(sequenceDataHistory?.past?.length),
      canRedo: Boolean(sequenceDataHistory?.future?.length)
    }
  };
}
