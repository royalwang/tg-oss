import { createReducer } from "redux-act";

import createAction from "../utils/createMetaAction";

export const sequenceDescriptionUpdate = createAction(
  "sequenceDescriptionUpdate"
);

export default createReducer<string>(
  {
    [sequenceDescriptionUpdate]: (_state: string, payload: string) => {
      return payload;
    }
  },
  ""
);
