import { createReducer } from "redux-act";

import type { CaretPositionState } from "./sharedState";
import createAction from "./utils/createMetaAction";

export const caretPositionClear = createAction("CARET_POSITION_CLEAR");
export const caretPositionUpdate = createAction("CARET_POSITION_UPDATE");

const initialCaretPosition: CaretPositionState = -1;

export default createReducer<CaretPositionState>(
  {
    SELECTION_LAYER_UPDATE: () => {
      return initialCaretPosition;
    },
    [caretPositionClear]: () => {
      return initialCaretPosition;
    },
    [caretPositionUpdate]: (
      _state: CaretPositionState,
      payload: string | number
    ) => {
      return typeof payload === "string" ? parseInt(payload, 10) : payload;
    }
  },
  initialCaretPosition
);
