import { createReducer } from "redux-act";

type ReducerHandlerMap<TState> = Record<string, (...args: any[]) => TState>;

type ReducerWithMergedState<TState> = ((
  newState: TState | undefined,
  action: {
    type?: string;
    meta?: {
      mergeStateDeep?: boolean;
    };
  }
) => TState) & {
  __shouldUseMergedState: true;
};

export default function createMergedDefaultStateReducer<TState>(
  handlers: ReducerHandlerMap<TState>,
  defaultState: TState
): ReducerWithMergedState<TState> {
  const reducer = createReducer<TState>(handlers);

  const enhancedReducer = function (
    newState = defaultState,
    action: {
      type?: string;
      meta?: {
        mergeStateDeep?: boolean;
      };
    } = {}
  ) {
    const stateToUse =
      action.type === "VECTOR_EDITOR_UPDATE" || action.meta?.mergeStateDeep
        ? {
            ...defaultState,
            ...newState
          }
        : newState;

    return reducer(stateToUse, action);
  } as ReducerWithMergedState<TState>;

  enhancedReducer.__shouldUseMergedState = true;
  return enhancedReducer;
}
