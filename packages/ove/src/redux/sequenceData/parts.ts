import { createReducer } from "redux-act";

import type { PartAnnotation } from "../../core/types";
import type { SequenceAnnotationMap } from "../sharedState";
import createAction from "../utils/createMetaAction";
import upsertDeleteActionGenerator from "./upsertDeleteActionGenerator";

export const upsertPart = createAction("UPSERT_PART");
export const deletePart = createAction("DELETE_PART");

export default createReducer<SequenceAnnotationMap<PartAnnotation>>(
  {
    ...upsertDeleteActionGenerator<PartAnnotation>(upsertPart, deletePart)
  },
  {}
);
