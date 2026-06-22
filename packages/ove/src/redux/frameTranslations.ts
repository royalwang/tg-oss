import { createReducer } from "redux-act";

import type { FrameTranslation, FrameTranslationsState } from "./sharedState";
import createAction from "./utils/createMetaAction";

export const frameTranslationToggle = createAction("FRAME_TRANSLATION_TOGGLE");
export const frameTranslationToggleOn = createAction(
  "FRAME_TRANSLATION_TOGGLE_ON"
);
export const frameTranslationToggleOff = createAction(
  "FRAME_TRANSLATION_TOGGLE_OFF"
);

const initialFrameTranslationsState: FrameTranslationsState = {
  "1": false,
  "2": false,
  "3": false,
  "-1": false,
  "-2": false,
  "-3": false
};

export default createReducer<FrameTranslationsState>(
  {
    [frameTranslationToggle]: (
      state: FrameTranslationsState,
      payload: FrameTranslation
    ) => {
      return {
        ...state,
        [payload]: !state[payload]
      };
    },
    [frameTranslationToggleOn]: (
      state: FrameTranslationsState,
      payload: FrameTranslation
    ) => {
      return {
        ...state,
        [payload]: true
      };
    },
    [frameTranslationToggleOff]: (
      state: FrameTranslationsState,
      payload: FrameTranslation
    ) => {
      return {
        ...state,
        [payload]: false
      };
    }
  },
  initialFrameTranslationsState
);

export function getMinimumOrfSize(state: FrameTranslationsState) {
  return state;
}
