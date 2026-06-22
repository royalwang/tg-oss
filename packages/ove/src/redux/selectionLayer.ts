import { createReducer } from "redux-act";

import type { SelectionLayerState } from "./sharedState";
import createAction from "./utils/createMetaAction";

export const selectionLayerClear = createAction("SELECTION_LAYER_CLEAR");
export const selectionLayerUpdate = createAction("SELECTION_LAYER_UPDATE");

const initialSelectionLayer: SelectionLayerState = {
  start: -1,
  end: -1
};

export default createReducer<SelectionLayerState>(
  {
    CARET_POSITION_UPDATE: () => {
      return initialSelectionLayer;
    },
    [selectionLayerClear]: () => {
      return initialSelectionLayer;
    },
    [selectionLayerUpdate]: (
      state: SelectionLayerState,
      newSelectionLayer?: SelectionLayerState
    ) => {
      if (
        !newSelectionLayer ||
        !(newSelectionLayer.start >= 0 && newSelectionLayer.end >= 0)
      ) {
        console.error(
          "we should never be here! selectionLayerUpdate must always be called with a valid selection layer"
        );
        return state;
      }
      return newSelectionLayer;
    }
  },
  initialSelectionLayer
);
