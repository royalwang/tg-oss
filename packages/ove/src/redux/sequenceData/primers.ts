import { createReducer } from "redux-act";

import type { PrimerAnnotation } from "../../core/types";
import type { SequenceAnnotationMap } from "../sharedState";
import createAction from "../utils/createMetaAction";
import upsertDeleteActionGenerator from "./upsertDeleteActionGenerator";

export const upsertPrimer = createAction("UPSERT_PRIMER");
export const deletePrimer = createAction("DELETE_PRIMER");

export default createReducer<SequenceAnnotationMap<PrimerAnnotation>>(
  {
    ...upsertDeleteActionGenerator<PrimerAnnotation>(upsertPrimer, deletePrimer)
  },
  {}
);
