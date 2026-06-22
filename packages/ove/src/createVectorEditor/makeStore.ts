import { applyMiddleware, combineReducers, compose, createStore, type Store } from "redux";
import thunk from "redux-thunk";
import { reducer as form } from "redux-form";

import VectorEditor, { vectorEditorMiddleware } from "../redux";

type VectorEditorStandaloneState = {
  form: ReturnType<typeof form>;
  VectorEditor: ReturnType<ReturnType<typeof VectorEditor>>;
};

const makeStore = (): Store<VectorEditorStandaloneState> => {
  const devtoolsWindow = window as Window &
    typeof globalThis & {
      __REDUX_DEVTOOLS_EXTENSION_COMPOSE__?: (
        options?: Record<string, unknown>
      ) => typeof compose;
    };

  const composeEnhancer =
    devtoolsWindow.__REDUX_DEVTOOLS_EXTENSION_COMPOSE__?.({
      name: "createVectorEditor",
      latency: 1000,
      actionsDenylist: []
    }) || compose;

  return createStore(
    combineReducers({
      form,
      VectorEditor: VectorEditor()
    }),
    undefined,
    composeEnhancer(
      applyMiddleware(thunk, vectorEditorMiddleware)
    )
  );
};

export default makeStore;
