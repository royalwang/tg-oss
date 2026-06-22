import createAction from "./utils/createMetaAction";
import createMergedDefaultStateReducer from "./utils/createMergedDefaultStateReducer";

export type AnnotationSupportKey =
  | "parts"
  | "features"
  | "translations"
  | "primers"
  | "cutsites"
  | "orfs"
  | "warnings"
  | "assemblyPieces"
  | "lineageAnnotations";

export type AnnotationsToSupportState = Record<AnnotationSupportKey, boolean>;

const initialSupportedTypes: AnnotationsToSupportState = {
  parts: true,
  features: true,
  translations: true,
  primers: true,
  cutsites: true,
  orfs: true,
  warnings: true,
  assemblyPieces: true,
  lineageAnnotations: true
};

export const annotationSupportToggle = createAction("annotationSupportToggle");
export const annotationSupportOn = createAction("annotationSupportOn");
export const annotationSupportOff = createAction("annotationSupportOff");

export default createMergedDefaultStateReducer<AnnotationsToSupportState>(
  {
    [annotationSupportToggle]: (
      state: AnnotationsToSupportState,
      payload: AnnotationSupportKey
    ) => {
      return {
        ...state,
        [payload]: !state[payload]
      };
    },
    [annotationSupportOn]: (
      state: AnnotationsToSupportState,
      payload: AnnotationSupportKey
    ) => {
      return {
        ...state,
        [payload]: false
      };
    },
    [annotationSupportOff]: (
      state: AnnotationsToSupportState,
      payload: AnnotationSupportKey
    ) => {
      return {
        ...state,
        [payload]: true
      };
    }
  },
  initialSupportedTypes
);
