import deepEqual from "deep-equal";
import { tidyUpSequenceData } from "@teselagen/sequence-utils";
import uuid from "shortid";
import { createReducer } from "redux-act";

import type {
  FeatureAnnotation,
  PartAnnotation,
  PrimerAnnotation,
  SequenceData,
  TranslationAnnotation
} from "../../core/types";
import combineReducersDontIgnoreKeys from "../../utils/combineReducersDontIgnoreKeys";
import type { SequenceAnnotationMap } from "../sharedState";
import createAction from "../utils/createMetaAction";
import circular from "./circular";
import description from "./description";
import features from "./features";
import materiallyAvailable from "./materiallyAvailable";
import name from "./name";
import parts from "./parts";
import primers from "./primers";
import sequence from "./sequence";
import translations from "./translations";

export * from "./primers";
export * from "./features";
export * from "./parts";
export * from "./name";
export * from "./description";
export * from "./circular";
export * from "./materiallyAvailable";
export * from "./translations";

type SequenceDataUpdateAction = {
  type: string;
  payload?: SequenceData;
};

type SequenceDataState = {
  id?: string;
  sequence: string;
  isProtein?: boolean;
  isRna?: boolean;
  isOligo?: boolean;
  isSingleStrandedDNA?: boolean;
  isDoubleStrandedRNA?: boolean;
  circular?: boolean;
  materiallyAvailable?: boolean;
  name?: string;
  description?: string;
  features?: SequenceAnnotationMap<FeatureAnnotation>;
  parts?: SequenceAnnotationMap<PartAnnotation>;
  primers?: SequenceAnnotationMap<PrimerAnnotation>;
  translations?: SequenceAnnotationMap<TranslationAnnotation>;
  size?: unknown;
  fromFileUpload?: boolean;
  stateTrackingId?: string;
};

const _updateSequenceData = createAction("SEQUENCE_DATA_UPDATE");
export const updateSequenceData = function (
  seqData: SequenceData,
  ...rest: unknown[]
) {
  return _updateSequenceData(
    tidyUpSequenceData(seqData, { annotationsAsObjects: true }),
    ...rest
  );
};

const coreReducer = combineReducersDontIgnoreKeys<SequenceDataState>({
  primers,
  features,
  parts,
  sequence,
  translations,
  size: (state = {}) => state,
  circular,
  materiallyAvailable,
  name,
  description,
  fromFileUpload: createReducer<boolean>({}, false)
});

export default function sequenceDataReducer(
  state: SequenceDataState | undefined,
  action: SequenceDataUpdateAction
) {
  let stateToPass = state;
  if (action.type === "SEQUENCE_DATA_UPDATE") {
    stateToPass = action.payload as SequenceDataState;
  }

  const newState = coreReducer(stateToPass, action);
  if (deepEqual(newState, state)) {
    return state;
  }

  return {
    ...newState,
    stateTrackingId: newState.stateTrackingId ? uuid() : "initialLoadId"
  };
}
