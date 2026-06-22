import { createReducer } from "redux-act";

import createAction from "./utils/createMetaAction";

export const lastSavedIdUpdate = createAction("lastSavedIdUpdate");

export default createReducer<string | null>(
  {
    [lastSavedIdUpdate]: (_state: string | null, payload: string | null) => {
      return payload;
    }
  },
  null
);
