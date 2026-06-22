import { createReducer } from "redux-act";

import type { SequenceAnnotationMap } from "../sharedState";
import type { TranslationAnnotation } from "../../core/types";
import createAction from "../utils/createMetaAction";
import upsertDeleteActionGenerator from "./upsertDeleteActionGenerator";

export const _upsertTranslation = createAction("UPSERT_TRANSLATION");
export const deleteTranslation = createAction("DELETE_TRANSLATION");

const defaultValue: SequenceAnnotationMap<TranslationAnnotation> = {};

export default createReducer<SequenceAnnotationMap<TranslationAnnotation>>(
  {
    ...upsertDeleteActionGenerator<TranslationAnnotation>(
      _upsertTranslation,
      deleteTranslation
    )
  },
  defaultValue
);
