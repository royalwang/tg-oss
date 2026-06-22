import { createReducer } from "redux-act";

import createAction from "./utils/createMetaAction";
import type { SequenceCasePreference } from "./sharedState";
import {
  readLocalStorageValue,
  writeLocalStorageValue
} from "./sharedState";

export const updateSequenceCase = createAction("updateSequenceCase");

function getInitialSequenceCase(): SequenceCasePreference {
  const value = readLocalStorageValue("uppercaseSequenceMapFont");
  if (value === "uppercase" || value === "lowercase") {
    return value;
  }

  return "noPreference";
}

export default createReducer<SequenceCasePreference>(
  {
    [updateSequenceCase]: (
      _state: SequenceCasePreference,
      payload: SequenceCasePreference
    ) => {
      writeLocalStorageValue("uppercaseSequenceMapFont", payload);
      return payload;
    }
  },
  getInitialSequenceCase()
);
