import { createReducer } from "redux-act";

import type { SelectedPartTagsState } from "./sharedState";
import createAction from "./utils/createMetaAction";

export const updateSelectedPartTags = createAction("UPDATE_SELECTED_PART_TAGS");

export default createReducer<SelectedPartTagsState>(
  {
    [updateSelectedPartTags]: (state, payload: unknown) => {
      return { ...state, parts: payload };
    }
  },
  {}
);
