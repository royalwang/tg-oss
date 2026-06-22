import { set } from "lodash-es";
import {
  annotationTypes,
  tidyUpSequenceData
} from "@teselagen/sequence-utils";

import { getSequenceModePolicy } from "./core/policies";
import type { SequenceData } from "./core/types";
import type {
  FindToolState,
  TemporaryAnnotationsState
} from "./redux/sharedState";

type EditorUpdateMeta = {
  mergeStateDeep?: boolean;
  editorName?: string;
  disregardUndo?: boolean;
  [key: string]: unknown;
};

type VectorEditorUpdatePayload = Record<string, unknown> & {
  sequenceData?: Record<string, unknown>;
  annotationVisibility?: Record<string, unknown>;
  annotationsToSupport?: Record<string, unknown>;
  findTool?: Record<string, unknown>;
  temporaryAnnotations?: Record<string, unknown>;
};

type EditorUpdateAction = {
  type: "VECTOR_EDITOR_UPDATE";
  payload: VectorEditorUpdatePayload;
  meta: EditorUpdateMeta;
};

type UpdateEditorStore = {
  getState(): {
    VectorEditor: Record<string, Record<string, any>>;
  };
  dispatch(action: EditorUpdateAction): void;
};

type UpdateEditorSequenceData = Partial<SequenceData> & Record<string, unknown>;

type UpdateEditorInitialValues = Record<string, unknown> & {
  sequenceData?: UpdateEditorSequenceData;
  annotationVisibility?: Record<string, unknown>;
  annotationsToSupport?: Record<string, unknown>;
  findTool?: Partial<FindToolState> & Record<string, unknown>;
  justPassingPartialSeqData?: boolean;
  temporaryAnnotations?: Partial<TemporaryAnnotationsState> &
    Record<string, unknown>;
};

type UpdateEditorOptions = {
  convertAnnotationsFromAAIndices?: boolean;
};

function getAnnotationCollectionSize(
  sequenceData: UpdateEditorSequenceData | undefined,
  annotationType: string
) {
  const annotations = sequenceData?.[annotationType];
  if (!annotations) return 0;
  return Array.isArray(annotations)
    ? annotations.length
    : Object.keys(annotations as Record<string, unknown>).length;
}

function getPolicyDrivenDefaults(
  currentEditor: Record<string, any>,
  sequenceData: UpdateEditorSequenceData,
  overrides: Pick<
    UpdateEditorInitialValues,
    "annotationVisibility" | "annotationsToSupport" | "findTool"
  >
) {
  const currentSequenceData =
    (currentEditor["sequenceData"] as UpdateEditorSequenceData | undefined) || {};
  const isAlreadyProteinEditor = Boolean(currentSequenceData["isProtein"]);
  const isAlreadyRnaEditor = Boolean(currentSequenceData["isRna"]);
  const isAlreadyOligoEditor = Boolean(currentSequenceData["isOligo"]);
  const reverseSequenceShouldBeUpdate =
    currentSequenceData["isSingleStrandedDNA"] !==
      sequenceData?.["isSingleStrandedDNA"] ||
    currentSequenceData["isDoubleStrandedRNA"] !==
      sequenceData?.["isDoubleStrandedRNA"];

  const isAlreadySpecialEditor =
    isAlreadyProteinEditor ||
    isAlreadyRnaEditor ||
    isAlreadyOligoEditor ||
    reverseSequenceShouldBeUpdate;

  const isDna =
    !sequenceData.isOligo && !sequenceData.isRna && !sequenceData.isProtein;

  if (sequenceData.isProtein && !isAlreadyProteinEditor) {
    const policy = getSequenceModePolicy(sequenceData);
    return {
      sequenceData,
      defaults: {
        findTool: {
          ...policy.findTool,
          ...overrides.findTool
        },
        annotationVisibility: {
          ...policy.annotationVisibility,
          ...overrides.annotationVisibility
        },
        annotationsToSupport: {
          ...policy.annotationsToSupport,
          ...overrides.annotationsToSupport
        }
      }
    };
  }

  if (sequenceData.isOligo && !isAlreadyOligoEditor) {
    const policy = getSequenceModePolicy(sequenceData);
    return {
      sequenceData,
      defaults: {
        findTool: {
          ...policy.findTool,
          ...overrides.findTool
        },
        annotationVisibility: {
          ...policy.annotationVisibility,
          ...overrides.annotationVisibility
        },
        annotationsToSupport: {
          ...policy.annotationsToSupport,
          ...overrides.annotationsToSupport
        }
      }
    };
  }

  if (sequenceData.isRna && !isAlreadyRnaEditor) {
    const policy = getSequenceModePolicy(sequenceData);
    return {
      sequenceData,
      defaults: {
        findTool: {
          ...policy.findTool,
          ...overrides.findTool
        },
        annotationVisibility: {
          ...policy.annotationVisibility,
          ...overrides.annotationVisibility
        },
        annotationsToSupport: {
          ...policy.annotationsToSupport,
          ...overrides.annotationsToSupport
        }
      }
    };
  }

  if (isAlreadySpecialEditor && isDna) {
    const dnaSequenceData = {
      ...sequenceData,
      isProtein: false
    };
    const policy = getSequenceModePolicy(dnaSequenceData);
    return {
      sequenceData: dnaSequenceData,
      defaults: {
        findTool: {
          ...policy.findTool,
          ...overrides.findTool
        },
        annotationVisibility: {
          ...policy.annotationVisibility,
          ...overrides.annotationVisibility
        },
        annotationsToSupport: {
          ...policy.annotationsToSupport,
          ...overrides.annotationsToSupport
        }
      }
    };
  }

  return {
    sequenceData,
    defaults: {}
  };
}

export default function updateEditor(
  store: UpdateEditorStore,
  editorName: string,
  initialValues: UpdateEditorInitialValues = {},
  extraMeta: Record<string, unknown> = {},
  { convertAnnotationsFromAAIndices }: UpdateEditorOptions = {}
) {
  const {
    sequenceData,
    annotationVisibility,
    annotationsToSupport,
    findTool,
    justPassingPartialSeqData,
    temporaryAnnotations
  } = initialValues;
  const currentEditor = store.getState().VectorEditor[editorName] || {};

  let payload: VectorEditorUpdatePayload;

  if (justPassingPartialSeqData) {
    payload = {
      sequenceData: tidyUpSequenceData(
        {
          ...((currentEditor["sequenceData"] as Record<string, unknown> | undefined) ||
            {}),
          ...sequenceData
        },
        {
          convertAnnotationsFromAAIndices,
          annotationsAsObjects: true
        }
      ) as Record<string, unknown>
    };
  } else {
    const policyDrivenUpdate = sequenceData
      ? getPolicyDrivenDefaults(currentEditor, sequenceData, {
          annotationVisibility,
          annotationsToSupport,
          findTool
        })
      : { sequenceData, defaults: {} };

    payload = {
      ...initialValues,
      ...policyDrivenUpdate.defaults,
      ...(policyDrivenUpdate.sequenceData && {
        sequenceData: tidyUpSequenceData(policyDrivenUpdate.sequenceData, {
          convertAnnotationsFromAAIndices,
          annotationsAsObjects: true
        }) as Record<string, unknown>
      }),
      ...(temporaryAnnotations && {
        temporaryAnnotations
      })
    };
  }

  annotationTypes.forEach((annotationType: string) => {
    if (getAnnotationCollectionSize(sequenceData, annotationType) > 100) {
      set(payload, `annotationLabelVisibility.${annotationType}`, false);
    }
  });

  if (typeof sequenceData?.["size"] === "number" && sequenceData["size"] > 20000) {
    set(payload, "annotationVisibility.translations", false);
    set(payload, "annotationVisibility.cutsites", false);
  }

  store.dispatch({
    type: "VECTOR_EDITOR_UPDATE",
    payload,
    meta: {
      mergeStateDeep: true,
      editorName,
      disregardUndo: true,
      ...extraMeta
    }
  });
}
