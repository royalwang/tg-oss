import { createReducer } from "redux-act";
import createAction from "./utils/createMetaAction";

export const toggleShowGCContent = createAction("toggleShowGCContent");

function getInitialShowGCContentValue(): boolean | null {
  if (typeof window === "undefined" || !window.localStorage) {
    return null;
  }

  const value = window.localStorage.getItem("showGCContent");
  if (value === null) return null;
  return value === "true";
}

export default createReducer<boolean | null>(
  {
    [toggleShowGCContent]: (_state: boolean | null, value: boolean) => {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.setItem("showGCContent", String(value));
      }
      return value;
    }
  },
  getInitialShowGCContentValue()
);
