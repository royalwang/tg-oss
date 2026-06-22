import { noop } from "lodash-es";
import { createReducer } from "redux-act";
import createAction from "./utils/createMetaAction";

export const useAdditionalOrfStartCodonsToggle = createAction(
  "useAdditionalOrfStartCodonsToggle",
  noop
);

export default createReducer<boolean>(
  {
    [useAdditionalOrfStartCodonsToggle]: (state: boolean) => {
      return !state;
    }
  },
  false
);
