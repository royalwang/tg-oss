import { createReducer } from "redux-act";

import {
  readLocalStorageValue,
  writeLocalStorageValue
} from "./sharedState";
import type { SequenceSpacingState } from "./sharedState";
import createAction from "./utils/createMetaAction";

export const updateSequenceSpacing = createAction("updateSequenceSpacing");

const storedCharWidth = readLocalStorageValue("charWidth");
const defaultSequenceSpacing: SequenceSpacingState = storedCharWidth || 9;

export default createReducer<SequenceSpacingState>(
  {
    [updateSequenceSpacing]: (
      _state: SequenceSpacingState,
      payload: SequenceSpacingState
    ) => {
      writeLocalStorageValue("charWidth", String(payload));
      return payload;
    }
  },
  defaultSequenceSpacing
);
