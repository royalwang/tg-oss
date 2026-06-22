import type { TemporaryAnnotationsState } from "./sharedState";
import createAction from "./utils/createMetaAction";
import createMergedDefaultStateReducer from "./utils/createMergedDefaultStateReducer";

type TemporaryAnnotationsUpdatePayload = Partial<TemporaryAnnotationsState>;

type VectorEditorUpdatePayload = {
  temporaryAnnotations?: Partial<TemporaryAnnotationsState>;
};

export const updateTemporaryAnnotations = createAction(
  "TEMPORARY_ANNOTATIONS_UPDATE"
);

const defaultTemporaryAnnotationsState: TemporaryAnnotationsState = {
  features: {},
  primers: {},
  parts: {},
  searchLayers: []
};

export default createMergedDefaultStateReducer<TemporaryAnnotationsState>(
  {
    TEMPORARY_ANNOTATIONS_UPDATE: (
      state: TemporaryAnnotationsState,
      payload: TemporaryAnnotationsUpdatePayload
    ) => {
      return { ...state, ...payload };
    },
    VECTOR_EDITOR_UPDATE: (
      state: TemporaryAnnotationsState,
      payload: VectorEditorUpdatePayload
    ) => {
      return { ...state, ...(payload.temporaryAnnotations || {}) };
    }
  },
  defaultTemporaryAnnotationsState
);
