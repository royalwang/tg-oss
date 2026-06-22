import { createReducer } from "redux-act";

import createAction from "./utils/createMetaAction";
import {
  readLocalStorageValue,
  writeLocalStorageValue
} from "./sharedState";

export const changeLabelLineIntensity = createAction(
  "changeLabelLineIntensity"
);

function getInitialLabelLineIntensity(): number {
  const value = readLocalStorageValue("labelLineIntensity");
  if (!value) return 0.1;

  const parsed = parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0.1;
}

export default createReducer<number>(
  {
    [changeLabelLineIntensity]: (_state: number, payload: number) => {
      writeLocalStorageValue("labelLineIntensity", String(payload));
      return payload;
    }
  },
  getInitialLabelLineIntensity()
);
