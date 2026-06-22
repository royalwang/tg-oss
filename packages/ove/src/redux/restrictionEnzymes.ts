import { combineReducers } from "redux";
import { createReducer } from "redux-act";

import type {
  RestrictionEnzymeOption,
  RestrictionEnzymesState
} from "./sharedState";
import createAction from "./utils/createMetaAction";

const specialCutsiteFilterOptions = require("../constants/specialCutsiteFilterOptions")
  .default as Record<string, RestrictionEnzymeOption>;

export const filteredRestrictionEnzymesUpdate = createAction(
  "FILTERED_RESTRICTION_ENZYMES_UPDATE"
);
export const isEnzymeFilterAndUpdate = createAction("IS_ENZYME_FILTER_AND");
export const filteredRestrictionEnzymesReset = createAction(
  "FILTERED_RESTRICTION_ENZYMES_RESET"
);
export const filteredRestrictionEnzymesAdd = createAction(
  "FILTERED_RESTRICTION_ENZYMES_ADD"
);

const defaultInitialState: RestrictionEnzymeOption[] = [
  specialCutsiteFilterOptions["single"] as RestrictionEnzymeOption
];

const isEnzymeFilterAnd = createReducer<boolean>(
  {
    [isEnzymeFilterAndUpdate]: (_state: boolean, payload: boolean) => payload
  },
  false
);

const filteredRestrictionEnzymes = createReducer<RestrictionEnzymeOption[]>(
  {
    [filteredRestrictionEnzymesReset]: () => defaultInitialState,
    [filteredRestrictionEnzymesUpdate]: (
      _state: RestrictionEnzymeOption[],
      payload: RestrictionEnzymeOption[]
    ) => payload,
    [filteredRestrictionEnzymesAdd]: (
      state: RestrictionEnzymeOption[],
      payload: RestrictionEnzymeOption
    ) => {
      return [...state, payload];
    }
  },
  defaultInitialState
);

export default combineReducers({
  isEnzymeFilterAnd,
  filteredRestrictionEnzymes
}) as unknown as (state: RestrictionEnzymesState | undefined, action: unknown) => RestrictionEnzymesState;
