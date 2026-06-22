import { createReducer } from "redux-act";

import createAction from "../utils/createMetaAction";

export const updateAvailability = createAction("updateAvailability");

export default createReducer<boolean>(
  {
    [updateAvailability]: (_state: boolean, payload: boolean) => {
      return payload;
    }
  },
  true
);
