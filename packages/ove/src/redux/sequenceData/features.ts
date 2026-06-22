import { createReducer } from "redux-act";

import type { FeatureAnnotation } from "../../core/types";
import type { SequenceAnnotationMap } from "../sharedState";
import createAction from "../utils/createMetaAction";
import upsertDeleteActionGenerator from "./upsertDeleteActionGenerator";

export const upsertFeature = createAction("UPSERT_FEATURE");
export const deleteFeature = createAction("DELETE_FEATURE");

export default createReducer<SequenceAnnotationMap<FeatureAnnotation>>(
  {
    ...upsertDeleteActionGenerator<FeatureAnnotation>(
      upsertFeature,
      deleteFeature
    )
  },
  {}
);
