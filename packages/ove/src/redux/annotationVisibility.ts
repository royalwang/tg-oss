import { omit } from "lodash-es";

import createAction from "./utils/createMetaAction";
import createMergedDefaultStateReducer from "./utils/createMergedDefaultStateReducer";

type VisibilityLookup = Record<string, boolean>;

export type AnnotationVisibilityState = {
  featureTypesToHide: VisibilityLookup;
  featureIndividualToHide: VisibilityLookup;
  partIndividualToHide: VisibilityLookup;
  primerIndividualToHide: VisibilityLookup;
  features: boolean;
  warnings: boolean;
  assemblyPieces: boolean;
  chromatogram: boolean;
  lineageAnnotations: boolean;
  translations: boolean;
  parts: boolean;
  orfs: boolean;
  orfTranslations: boolean;
  cdsFeatureTranslations: boolean;
  axis: boolean;
  cutsites: boolean;
  cutsitesInSequence: boolean;
  primers: boolean;
  dnaColors: boolean;
  sequence: boolean;
  reverseSequence: boolean;
  fivePrimeThreePrimeHints: boolean;
  axisNumbers: boolean;
};

type AnnotationVisibilityBooleanKey = Exclude<
  keyof AnnotationVisibilityState,
  | "featureTypesToHide"
  | "featureIndividualToHide"
  | "partIndividualToHide"
  | "primerIndividualToHide"
>;

type VisibilityKeyPayload = string | string[];

export const visibilityDefaultValues: AnnotationVisibilityState = {
  featureTypesToHide: {},
  featureIndividualToHide: {},
  partIndividualToHide: {},
  primerIndividualToHide: {},
  features: true,
  warnings: true,
  assemblyPieces: true,
  chromatogram: true,
  lineageAnnotations: true,
  translations: true,
  parts: true,
  orfs: false,
  orfTranslations: false,
  cdsFeatureTranslations: true,
  axis: true,
  cutsites: true,
  cutsitesInSequence: true,
  primers: true,
  dnaColors: false,
  sequence: true,
  reverseSequence: true,
  fivePrimeThreePrimeHints: true,
  axisNumbers: true
};

export const annotationVisibilityToggle = createAction(
  "annotationVisibilityToggle"
);
export const annotationVisibilityHide = createAction(
  "annotationVisibilityHide"
);
export const annotationVisibilityShow = createAction(
  "annotationVisibilityShow"
);
export const hideFeatureTypes = createAction("hideFeatureTypes");
export const showFeatureTypes = createAction("showFeatureTypes");
export const resetFeatureTypesToHide = createAction("resetFeatureTypesToHide");
export const hideFeatureIndividual = createAction("hideFeatureIndividual");
export const showFeatureIndividual = createAction("showFeatureIndividual");
export const resetFeatureIndividualToHide = createAction(
  "resetFeatureIndividualToHide"
);
export const hidePrimerIndividual = createAction("hidePrimerIndividual");
export const showPrimerIndividual = createAction("showPrimerIndividual");
export const resetPrimerIndividualToHide = createAction(
  "resetPrimerIndividualToHide"
);
export const hidePartIndividual = createAction("hidePartIndividual");
export const showPartIndividual = createAction("showPartIndividual");
export const resetPartIndividualToHide = createAction(
  "resetPartIndividualToHide"
);

function toVisibilityKeys(payload: VisibilityKeyPayload): string[] {
  return Array.isArray(payload) ? payload : [payload];
}

function toVisibilityLookup(payload: VisibilityKeyPayload): VisibilityLookup {
  return toVisibilityKeys(payload).reduce<VisibilityLookup>((acc, key) => {
    acc[key] = true;
    return acc;
  }, {});
}

const annotationVisibility = createMergedDefaultStateReducer<AnnotationVisibilityState>(
  {
    [resetPartIndividualToHide]: state => {
      return {
        ...state,
        partIndividualToHide: {}
      };
    },
    [showPartIndividual]: (state, payload: VisibilityKeyPayload) => {
      return {
        ...state,
        parts: true,
        partIndividualToHide: omit(
          state.partIndividualToHide,
          toVisibilityKeys(payload)
        )
      };
    },
    [hidePartIndividual]: (state, payload: VisibilityKeyPayload) => {
      return {
        ...state,
        partIndividualToHide: {
          ...state.partIndividualToHide,
          ...toVisibilityLookup(payload)
        }
      };
    },
    [resetFeatureIndividualToHide]: state => {
      return {
        ...state,
        featureIndividualToHide: {}
      };
    },
    [showFeatureIndividual]: (state, payload: VisibilityKeyPayload) => {
      return {
        ...state,
        features: true,
        featureIndividualToHide: omit(
          state.featureIndividualToHide,
          toVisibilityKeys(payload)
        )
      };
    },
    [hideFeatureIndividual]: (state, payload: VisibilityKeyPayload) => {
      return {
        ...state,
        featureIndividualToHide: {
          ...state.featureIndividualToHide,
          ...toVisibilityLookup(payload)
        }
      };
    },
    [resetPrimerIndividualToHide]: state => {
      return {
        ...state,
        primerIndividualToHide: {}
      };
    },
    [showPrimerIndividual]: (state, payload: VisibilityKeyPayload) => {
      return {
        ...state,
        primers: true,
        primerIndividualToHide: omit(
          state.primerIndividualToHide,
          toVisibilityKeys(payload)
        )
      };
    },
    [hidePrimerIndividual]: (state, payload: VisibilityKeyPayload) => {
      return {
        ...state,
        primerIndividualToHide: {
          ...state.primerIndividualToHide,
          ...toVisibilityLookup(payload)
        }
      };
    },
    [resetFeatureTypesToHide]: state => {
      return {
        ...state,
        featureTypesToHide: {}
      };
    },
    [showFeatureTypes]: (state, payload: VisibilityKeyPayload) => {
      return {
        ...state,
        featureTypesToHide: omit(
          state.featureTypesToHide,
          toVisibilityKeys(payload)
        )
      };
    },
    [hideFeatureTypes]: (state, payload: VisibilityKeyPayload) => {
      return {
        ...state,
        featureTypesToHide: {
          ...state.featureTypesToHide,
          ...toVisibilityLookup(payload)
        }
      };
    },
    [annotationVisibilityToggle]: (
      state,
      payload: AnnotationVisibilityBooleanKey
    ) => {
      return {
        ...state,
        [payload]: !state[payload],
        ...(payload === "orfs" && state.orfs === state.orfTranslations
          ? { orfTranslations: !state.orfTranslations }
          : null)
      };
    },
    [annotationVisibilityHide]: (
      state,
      payload: AnnotationVisibilityBooleanKey
    ) => {
      return {
        ...state,
        [payload]: false
      };
    },
    [annotationVisibilityShow]: (
      state,
      payload: AnnotationVisibilityBooleanKey
    ) => {
      return {
        ...state,
        [payload]: true
      };
    }
  },
  visibilityDefaultValues
);

export default annotationVisibility;
