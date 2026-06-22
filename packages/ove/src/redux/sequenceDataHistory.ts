import { createReducer } from "redux-act";

import type { SequenceHistoryEntry, SequenceHistoryState } from "../core/types";
import createAction from "./utils/createMetaAction";

export const addToUndoStack = createAction("ADD_TO_UNDO_STACK");
export const veUndo = createAction("VE_UNDO_META");
export const veRedo = createAction("VE_REDO_META");

const initialState: SequenceHistoryState = {
  past: [],
  future: []
};

export default createReducer<SequenceHistoryState>(
  {
    [addToUndoStack]: (
      state: SequenceHistoryState,
      payload: SequenceHistoryEntry
    ) => {
      return {
        ...state,
        future: [],
        past: [...(state.past || []), payload]
      };
    },
    [veUndo]: (
      state: SequenceHistoryState,
      presentState: SequenceHistoryEntry
    ) => {
      return {
        ...state,
        past: (state.past || []).slice(0, -1),
        future: (state.future || []).concat(presentState)
      };
    },
    [veRedo]: (
      state: SequenceHistoryState,
      presentState: SequenceHistoryEntry
    ) => {
      return {
        ...state,
        future: (state.future || []).slice(0, -1),
        past: (state.past || []).concat(presentState)
      };
    }
  },
  initialState
);
