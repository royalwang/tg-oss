import { createReducer } from "redux-act";

import createAction from "../utils/createMetaAction";

export const sequenceNameUpdate = createAction("sequenceNameUpdate");

export default createReducer<string>(
  {
    [sequenceNameUpdate]: (_state: string, payload: string) => {
      return payload;
    }
  },
  "Untitled Sequence"
);
