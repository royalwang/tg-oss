import { omit } from "lodash-es";
import { createReducer } from "redux-act";

import type { EditorEditLayer, EditorEditLayerMap, SelectionRange } from "./sharedState";
import createAction from "./utils/createMetaAction";

type EditLayerPayload = {
  id: string | number;
  range: SelectionRange;
};

type EditLayerDeletePayload = {
  id: string | number;
};

export const replacementLayerClear = createAction("replacementLayerClear");
export const replacementLayerUpdate = createAction("REPLACEMENT_LAYER_UPDATE");
export const replacementLayerDelete = createAction("REPLACEMENT_LAYER_DELETE");

const initialReplacementLayers: EditorEditLayerMap = {};

function toReplacementLayer(payload: EditLayerPayload): EditorEditLayer {
  return {
    color: "darkolivegreen",
    id: payload.id,
    ...payload.range
  };
}

export default createReducer<EditorEditLayerMap>(
  {
    [replacementLayerClear]: () => {
      return initialReplacementLayers;
    },
    [replacementLayerUpdate]: (
      state: EditorEditLayerMap,
      payload: EditLayerPayload
    ) => {
      return {
        ...state,
        [payload.id]: toReplacementLayer(payload)
      };
    },
    [replacementLayerDelete]: (
      state: EditorEditLayerMap,
      payload: EditLayerDeletePayload
    ) => {
      return omit(state, String(payload.id));
    }
  },
  initialReplacementLayers
);
