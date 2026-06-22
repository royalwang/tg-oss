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

export const deletionLayerClear = createAction("deletionLayerClear");
export const deletionLayerUpdate = createAction("DELETION_LAYER_UPDATE");
export const deletionLayerDelete = createAction("DELETION_LAYER_DELETE");

const initialDeletionLayers: EditorEditLayerMap = {};

function toDeletionLayer(payload: EditLayerPayload): EditorEditLayer {
  return {
    color: "firebrick",
    id: payload.id,
    ...payload.range
  };
}

export default createReducer<EditorEditLayerMap>(
  {
    [deletionLayerClear]: () => {
      return initialDeletionLayers;
    },
    [deletionLayerUpdate]: (
      state: EditorEditLayerMap,
      payload: EditLayerPayload
    ) => {
      return {
        ...state,
        [payload.id]: toDeletionLayer(payload)
      };
    },
    [deletionLayerDelete]: (
      state: EditorEditLayerMap,
      payload: EditLayerDeletePayload
    ) => {
      return omit(state, String(payload.id));
    }
  },
  initialDeletionLayers
);
