import { createReducer } from "redux-act";
import createAction from "./utils/createMetaAction";

export const minimumOrfSizeUpdate = createAction("minimumOrfSizeUpdate");

export default createReducer<number>(
  {
    [minimumOrfSizeUpdate]: (_state: number, payload: number) => {
      return payload;
    }
  },
  300
);

export function getMinimumOrfSize(state: number): number {
  return state;
}
