import { createReducer } from "redux-act";

import createAction from "../utils/createMetaAction";

export const _updateCircular = createAction("UPDATE_CIRCULAR");

export default createReducer<boolean>(
  {
    [_updateCircular]: (_state: boolean, payload: boolean) => {
      return payload;
    }
  },
  true
);
