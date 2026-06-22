type Reducer<TState> = (state: TState | undefined, action: unknown) => TState;

export default function combineReducersDontIgnoreKeys<
  TState extends Record<string, unknown>
>(reducers: {
  [K in keyof TState]: Reducer<TState[K]>;
}) {
  return function (
    state = {} as Partial<TState>,
    action: unknown
  ): TState & Partial<TState> {
    const newState = Object.keys(reducers).reduce((acc, key) => {
      const typedKey = key as keyof TState;
      acc[typedKey] = reducers[typedKey](state[typedKey], action);
      return acc;
    }, {} as TState);

    return {
      ...state,
      ...newState
    };
  };
}
