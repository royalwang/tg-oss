import { createReducer } from "redux-act";
import { noop } from "lodash-es";

import createAction from "./utils/createMetaAction";

export const toggleReadOnlyMode = createAction("TOGGLE_READ_ONLY_MODE", noop);
export const updateReadOnlyMode = createAction("UPDATE_READ_ONLY_MODE");

export default createReducer<boolean>(
  {
    [updateReadOnlyMode]: (_state: boolean, payload: boolean) => {
      return payload;
    },
    [toggleReadOnlyMode]: (state: boolean) => {
      return !state;
    }
  },
  true
);
