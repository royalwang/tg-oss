import type {
  CaretPosition,
  SelectionRange,
  SequenceData,
  SequenceHistoryState
} from "../core/types";

type UndoRedoActionType = "VE_UNDO" | "VE_REDO";

type EditorActionMeta = {
  editorName?: string;
  disregardUndo?: boolean;
  batchUndoStart?: boolean;
  batchUndoMiddle?: boolean;
  batchUndoEnd?: boolean;
};

type EditorAction<TPayload = unknown> = {
  type: string;
  payload?: TPayload;
  meta?: EditorActionMeta;
};

type EditorSnapshot = {
  sequenceData?: SequenceData;
  selectionLayer?: SelectionRange;
  caretPosition?: CaretPosition;
  sequenceDataHistory?: SequenceHistoryState;
};

type VectorEditorState = Record<string, EditorSnapshot | unknown>;

type StoreState = {
  VectorEditor: VectorEditorState;
};

type MiddlewareStore = {
  getState(): StoreState;
  dispatch(action: EditorAction): void;
};

type MiddlewareNext = (action: EditorAction) => unknown;

function dispatchUndoRedoMeta(
  store: MiddlewareStore,
  actionType: UndoRedoActionType,
  editorName: string,
  editorState: EditorSnapshot,
  nextState: NonNullable<
    NonNullable<EditorSnapshot["sequenceDataHistory"]>[keyof SequenceHistoryState]
  >[number]
) {
  const disregardUndo = true;

  store.dispatch({
    type: actionType === "VE_UNDO" ? "VE_UNDO_META" : "VE_REDO_META",
    payload: {
      sequenceData: editorState.sequenceData,
      selectionLayer: editorState.selectionLayer,
      caretPosition: editorState.caretPosition
    },
    meta: { editorName, disregardUndo }
  });

  store.dispatch({
    type: "SEQUENCE_DATA_UPDATE",
    payload: nextState.sequenceData,
    meta: { editorName, disregardUndo }
  });

  if ((nextState.caretPosition ?? -1) > -1) {
    store.dispatch({
      type: "CARET_POSITION_UPDATE",
      payload: nextState.caretPosition,
      meta: { editorName, disregardUndo }
    });
  } else {
    store.dispatch({
      type: "SELECTION_LAYER_UPDATE",
      payload: {
        ...nextState.selectionLayer,
        forceUpdate: Math.random()
      },
      meta: { editorName, disregardUndo }
    });
  }

  store.dispatch({
    type: "VE_SEQUENCE_CHANGED",
    payload: {
      sequenceData: nextState.sequenceData,
      editorName
    },
    meta: { editorName, disregardUndo: true }
  });
}

export default function vectorEditorMiddleware(store: MiddlewareStore) {
  return function (next: MiddlewareNext) {
    return function (action: EditorAction) {
      if (action.meta?.disregardUndo) {
        return next(action);
      }

      const disregardUndo = true;

      if (action.type === "VE_UNDO" || action.type === "VE_REDO") {
        const { VectorEditor } = store.getState();
        const editorName = action.meta?.editorName;
        if (!editorName) {
          return next(action);
        }

        const editorState = VectorEditor[editorName] as EditorSnapshot | undefined;
        if (!editorState) {
          return next(action);
        }

        const stackKey = action.type === "VE_UNDO" ? "past" : "future";
        const stack = editorState.sequenceDataHistory?.[stackKey] || [];
        const stateToUse = stack[stack.length - 1];
        if (!stateToUse) {
          return next(action);
        }

        dispatchUndoRedoMeta(
          store,
          action.type,
          editorName,
          editorState,
          stateToUse
        );

        return next(action);
      }

      const { batchUndoEnd, batchUndoStart, batchUndoMiddle } =
        action.meta || {};
      const oldVectorEditor = store.getState().VectorEditor;
      const result = next(action);
      const newVectorEditor = store.getState().VectorEditor;

      Object.keys(newVectorEditor).forEach(editorName => {
        const newEditorState = newVectorEditor[editorName] as
          | EditorSnapshot
          | undefined;
        const oldEditorState = oldVectorEditor[editorName] as
          | EditorSnapshot
          | undefined;

        if (
          oldEditorState &&
          oldEditorState.sequenceData &&
          oldEditorState.sequenceData !== newEditorState?.sequenceData
        ) {
          const { sequenceData, selectionLayer, caretPosition } = oldEditorState;

          if (!batchUndoEnd && !batchUndoMiddle) {
            store.dispatch({
              type: "ADD_TO_UNDO_STACK",
              payload: {
                selectionLayer,
                sequenceData,
                caretPosition
              },
              meta: { editorName, disregardUndo }
            });
          }

          if (!batchUndoStart && !batchUndoMiddle) {
            store.dispatch({
              type: "VE_SEQUENCE_CHANGED",
              payload: {
                sequenceData: newEditorState?.sequenceData,
                editorName
              },
              meta: { editorName, disregardUndo: true }
            });
          }
        }
      });

      return result;
    };
  };
}
