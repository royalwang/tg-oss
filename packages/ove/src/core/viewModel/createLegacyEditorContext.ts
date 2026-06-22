import type {
  EditorInstanceState,
  LegacyEditorState
} from "./createEditorViewModel";
import { createEditorViewModel } from "./createEditorViewModel";
import type {
  EditorRegistries,
  EditorName,
  SequenceData,
  SequenceHistoryEntry
} from "../types";

export type LegacyEditorContextProps = Record<string, unknown> & {
  caretPosition?: number;
  dispatch?: unknown;
  editorName?: string;
  handleSave?: unknown;
  panelsShown?: unknown[];
  selectionLayer?: Record<string, unknown>;
  sequenceData?: Record<string, unknown>;
  sequenceDataHistory?: {
    past?: unknown[];
    future?: unknown[];
  };
  store?: {
    getState(): {
      VectorEditor?: Record<string, LegacyEditorState>;
    };
  };
};

export function getLegacyEditorStateFromProps(
  props: LegacyEditorContextProps
): LegacyEditorState {
  const { store, editorName } = props;
  if (store && editorName) {
    return store.getState().VectorEditor?.[editorName] || (props as LegacyEditorState);
  }

  return props as LegacyEditorState;
}

export function createLegacyEditorInstanceState(
  props: LegacyEditorContextProps,
  editorState: LegacyEditorState = getLegacyEditorStateFromProps(props)
): EditorInstanceState {
  const editorName = (props.editorName || "unknownEditor") as EditorName;

  return {
    id: editorName,
    name: editorName,
    document: (props.sequenceData || { sequence: "" }) as SequenceData,
    interaction: {
      selectionLayer: (props.selectionLayer || {
        start: -1,
        end: -1
      }) as EditorInstanceState["interaction"]["selectionLayer"],
      caretPosition: typeof props.caretPosition === "number" ? props.caretPosition : -1,
      findTool: editorState.findTool as Record<string, unknown> | undefined,
      temporaryAnnotations: editorState.temporaryAnnotations as
        | Record<string, unknown>
        | undefined
    },
    panels: {
      panelsShown: (props.panelsShown || []) as EditorInstanceState["panels"]["panelsShown"]
    },
    history: {
      past: (props.sequenceDataHistory?.past || []) as SequenceHistoryEntry[],
      future: (props.sequenceDataHistory?.future || []) as SequenceHistoryEntry[]
    },
    tools: {
      handleSave: props.handleSave
    }
  };
}

export function createLegacyCommandProps(
  props: LegacyEditorContextProps,
  editorState: LegacyEditorState = getLegacyEditorStateFromProps(props),
  instanceState: EditorInstanceState = createLegacyEditorInstanceState(
    props,
    editorState
  )
) {
  return {
    ...props,
    caretPosition: instanceState.interaction.caretPosition,
    editorName: instanceState.name,
    panelsShown: instanceState.panels.panelsShown,
    selectionLayer: instanceState.interaction.selectionLayer,
    sequenceData: instanceState.document,
    sequenceDataHistory: instanceState.history,
    findTool: editorState.findTool,
    matchedSearchLayer: editorState.matchedSearchLayer,
    searchLayers: editorState.searchLayers
  };
}

export function createLegacyEditorExecutionContext(
  props: LegacyEditorContextProps,
  registries: EditorRegistries,
  contextInfo?: unknown
) {
  const editorName = (props.editorName || "unknownEditor") as EditorName;
  const editorState = getLegacyEditorStateFromProps(props);
  const state = createLegacyEditorInstanceState(props, editorState);

  return {
    state,
    viewModel: createEditorViewModel(editorName, editorState),
    host: {},
    registries,
    dispatch: props.dispatch,
    legacy: {
      props: createLegacyCommandProps(props, editorState, state),
      editorState,
      contextInfo
    }
  };
}
