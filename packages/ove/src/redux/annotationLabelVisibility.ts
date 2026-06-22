import createAction from "./utils/createMetaAction";
import createMergedDefaultStateReducer from "./utils/createMergedDefaultStateReducer";
import type { AnnotationLabelVisibilityState } from "./sharedState";

const visibilityInitialValues: AnnotationLabelVisibilityState = {
  features: true,
  parts: true,
  primers: true,
  cutsites: true,
  assemblyPieces: true,
  lineageAnnotations: true,
  warnings: true
};

export const annotationLabelVisibilityToggle = createAction(
  "annotationLabelVisibilityToggle"
);
export const annotationLabelVisibilityShow = createAction(
  "annotationLabelVisibilityShow"
);
export const annotationLabelVisibilityHide = createAction(
  "annotationLabelVisibilityHide"
);

type AnnotationLabelVisibilityKey = keyof AnnotationLabelVisibilityState;

export default createMergedDefaultStateReducer<AnnotationLabelVisibilityState>(
  {
    [annotationLabelVisibilityToggle]: (
      state,
      payload: AnnotationLabelVisibilityKey
    ) => {
      return {
        ...state,
        [payload]: !state[payload]
      };
    },
    [annotationLabelVisibilityShow]: (
      state,
      payload: AnnotationLabelVisibilityKey
    ) => {
      return {
        ...state,
        [payload]: true
      };
    },
    [annotationLabelVisibilityHide]: (
      state,
      payload: AnnotationLabelVisibilityKey
    ) => {
      return {
        ...state,
        [payload]: false
      };
    }
  },
  visibilityInitialValues
);
