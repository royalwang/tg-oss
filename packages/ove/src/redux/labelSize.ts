import { createReducer } from "redux-act";

import createAction from "./utils/createMetaAction";
import {
  readLocalStorageValue,
  writeLocalStorageValue
} from "./sharedState";

export const changeLabelSize = createAction("changeLabelSize");

function getInitialLabelSize(): number {
  const value = readLocalStorageValue("labelSize");
  if (!value) return 8;

  const parsed = parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : 8;
}

export default createReducer<number>(
  {
    [changeLabelSize]: (_state: number, payload: number) => {
      writeLocalStorageValue("labelSize", String(payload));
      return payload;
    }
  },
  getInitialLabelSize()
);
