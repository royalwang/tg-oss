import { noop } from "lodash-es";
import { createReducer } from "redux-act";

import createAction from "./utils/createMetaAction";

export type VersionHistoryState = {
  viewVersionHistory: boolean;
};

export const toggleViewVersionHistory = createAction(
  "TOGGLE_VIEW_VERSION_HISTORY",
  noop
);

const initialVersionHistoryState: VersionHistoryState = {
  viewVersionHistory: false
};

export default createReducer<VersionHistoryState>(
  {
    [toggleViewVersionHistory]: (state: VersionHistoryState) => {
      return { viewVersionHistory: !state.viewVersionHistory };
    }
  },
  initialVersionHistoryState
);
