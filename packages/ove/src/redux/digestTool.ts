import type { DigestToolState } from "./sharedState";
import createAction from "./utils/createMetaAction";
import createMergedDefaultStateReducer from "./utils/createMergedDefaultStateReducer";

export const updateSelectedFragment = createAction("updateSelectedFragment");
export const updateComputePartialDigest = createAction(
  "updateComputePartialDigest"
);

export default createMergedDefaultStateReducer<DigestToolState>(
  {
    [updateSelectedFragment]: (state, payload: unknown) => {
      return {
        ...state,
        selectedFragment: payload
      };
    },
    [updateComputePartialDigest]: (state, payload: boolean) => {
      return {
        ...state,
        computePartialDigest: payload
      };
    }
  },
  {
    selectedFragment: undefined,
    computePartialDigest: false
  }
);
