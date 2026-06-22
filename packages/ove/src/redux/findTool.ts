import { noop } from "lodash-es";

import type { FindToolAmbiguityMode, FindToolMode, FindToolState } from "./sharedState";
import {
  readLocalStorageValue,
  writeLocalStorageValue
} from "./sharedState";
import createAction from "./utils/createMetaAction";
import createMergedDefaultStateReducer from "./utils/createMergedDefaultStateReducer";

export const toggleFindTool = createAction("TOGGLE_FIND_TOOL", noop);
export const toggleHighlightAll = createAction("toggleHighlightAll", noop);
export const toggleIsInline = createAction("toggleIsInline", noop);
export const updateSearchText = createAction("updateSearchText");
export const updateAmbiguousOrLiteral = createAction(
  "updateAmbiguousOrLiteral"
);
export const updateDnaOrAA = createAction("updateDnaOrAA");
export const updateMismatchesAllowed = createAction("updateMismatchesAllowed");
export const updateMatchNumber = createAction("updateMatchNumber");

const defaultFindToolState: FindToolState = {
  isOpen: false,
  isInline: !readLocalStorageValue("veFindBarIsExpanded"),
  searchText: "",
  dnaOrAA: "DNA",
  ambiguousOrLiteral: "LITERAL",
  highlightAll: false,
  mismatchesAllowed: 0,
  matchNumber: 0
};

export default createMergedDefaultStateReducer<FindToolState>(
  {
    [toggleFindTool]: state => {
      return {
        ...state,
        isOpen: !state.isOpen
      };
    },
    [toggleHighlightAll]: state => {
      return {
        ...state,
        highlightAll: !state.highlightAll
      };
    },
    [toggleIsInline]: state => {
      writeLocalStorageValue("veFindBarIsExpanded", String(state.isInline));
      return {
        ...state,
        isInline: !state.isInline
      };
    },
    [updateAmbiguousOrLiteral]: (
      state,
      payload: FindToolAmbiguityMode
    ) => {
      return {
        ...state,
        matchNumber: 0,
        ambiguousOrLiteral: payload
      };
    },
    [updateDnaOrAA]: (state, payload: FindToolMode) => {
      return {
        ...state,
        matchNumber: 0,
        dnaOrAA: payload
      };
    },
    [updateMismatchesAllowed]: (state, payload: number) => {
      return {
        ...state,
        matchNumber: 0,
        mismatchesAllowed: payload
      };
    },
    [updateSearchText]: (state, payload: string) => {
      return {
        ...state,
        matchNumber: 0,
        searchText: payload
      };
    },
    [updateMatchNumber]: (state, payload: number) => {
      return {
        ...state,
        matchNumber: payload
      };
    }
  },
  defaultFindToolState
);
