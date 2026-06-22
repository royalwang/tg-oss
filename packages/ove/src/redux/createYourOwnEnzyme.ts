import { createAction, createReducer } from "redux-act";

import type { CreateYourOwnEnzymeState } from "./sharedState";

export const createYourOwnEnzymeUpdate = createAction(
  "CREATE_YOUR_OWN_ENZYME_UPDATE"
);
export const createYourOwnEnzymeReset = createAction(
  "CREATE_YOUR_OWN_ENZYME_RESET"
);
export const createYourOwnEnzymeClose = createAction(
  "CREATE_YOUR_OWN_ENZYME_CLOSE"
);

export const initialCreateYourOwnEnzymeState: CreateYourOwnEnzymeState = {
  name: "Example Enzyme",
  sequence: "ggatcc",
  chop_top_index: 1,
  chop_bottom_index: 5,
  isOpen: false
};

export default createReducer<CreateYourOwnEnzymeState>(
  {
    [createYourOwnEnzymeClose]: () => {
      return { ...initialCreateYourOwnEnzymeState, isOpen: false };
    },
    [createYourOwnEnzymeReset]: (
      _state: CreateYourOwnEnzymeState,
      payload: Partial<CreateYourOwnEnzymeState> = {}
    ) => {
      return { ...initialCreateYourOwnEnzymeState, ...payload };
    },
    [createYourOwnEnzymeUpdate]: (
      _state: CreateYourOwnEnzymeState,
      payload: CreateYourOwnEnzymeState
    ) => {
      return payload;
    }
  },
  initialCreateYourOwnEnzymeState
);
