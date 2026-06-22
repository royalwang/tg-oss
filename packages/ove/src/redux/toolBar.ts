import createAction from "./utils/createMetaAction";
import createMergedDefaultStateReducer from "./utils/createMergedDefaultStateReducer";
import type { ToolbarState } from "./sharedState";

export const openToolbarItemUpdate = createAction("openToolbarItemUpdate");

const defaultToolbarState: ToolbarState = {
  openItem: ""
};

export default createMergedDefaultStateReducer<ToolbarState>(
  {
    [openToolbarItemUpdate]: (state: ToolbarState, payload: string) => {
      return {
        ...state,
        openItem: payload
      };
    }
  },
  defaultToolbarState
);
