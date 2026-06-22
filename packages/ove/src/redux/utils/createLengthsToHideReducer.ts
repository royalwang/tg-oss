import createAction from "./createMetaAction";
import createMergedDefaultStateReducer from "./createMergedDefaultStateReducer";

export type LengthsToHideState = {
  enabled: boolean;
  min: number;
  max: number;
};

export function createLengthsToHideReducer(
  updateActionType: string,
  toggleActionType: string,
  defaultMax: number
) {
  const update = createAction(updateActionType);
  const toggle = createAction(toggleActionType);

  const reducer = createMergedDefaultStateReducer<LengthsToHideState>(
    {
      [update]: (state, payload: Partial<LengthsToHideState>) => {
        return { ...state, ...payload };
      },
      [toggle]: state => {
        return { ...state, enabled: !state.enabled };
      }
    },
    { enabled: false, min: 0, max: defaultMax }
  );

  return {
    update,
    toggle,
    reducer
  };
}
