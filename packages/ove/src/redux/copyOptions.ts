import { createReducer } from "redux-act";

import createAction from "./utils/createMetaAction";
import type { CopyOptionsState } from "./sharedState";

export const toggleCopyOption = createAction("TOGGLE_COPY_OPTION");

export const defaultCopyOptions: CopyOptionsState = {
  features: true,
  partialFeatures: false,
  parts: true,
  partialParts: false
};

type CopyOptionKey = keyof CopyOptionsState;

export default createReducer<CopyOptionsState>(
  {
    [toggleCopyOption]: (state: CopyOptionsState, type: CopyOptionKey) => {
      return {
        ...state,
        ...(type === "partialFeatures" && !state[type] && { features: true }),
        ...(type === "partialParts" && !state[type] && { parts: true }),
        ...(type === "features" && { partialFeatures: !state[type] }),
        ...(type === "parts" && { partialParts: !state[type] }),
        [type]: !state[type]
      };
    }
  },
  defaultCopyOptions
);
