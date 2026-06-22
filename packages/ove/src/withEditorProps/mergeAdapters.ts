import { buildNoReduxEditorSequenceData } from "./stateAdapters";
import type {
  LegacyEditorConnectedState,
  LegacyEditorDispatchProps,
  LegacyNoReduxEditorProps
} from "./types";

function createReduxFormChangeAction(
  formName: string,
  field: string,
  value: number
) {
  return {
    type: "@@redux-form/CHANGE",
    meta: {
      form: formName,
      field,
      touch: false,
      persistentSubmitErrors: false
    },
    payload: value
  };
}

export function mergeConnectedEditorProps(
  mapProps: LegacyEditorConnectedState,
  dispatchProps: LegacyEditorDispatchProps,
  ownProps: Record<string, any>
) {
  const toSpread: Record<string, any> = {};

  if (mapProps.annotationToAdd) {
    toSpread["original_selectionLayerUpdate"] =
      dispatchProps["selectionLayerUpdate"];
    toSpread["selectionLayerUpdate"] = (selection: Record<string, any>) => {
      dispatchProps.dispatch(
        createReduxFormChangeAction(
          mapProps.annotationToAdd!.formName,
          "start",
          selection["start"] + 1
        )
      );
      dispatchProps.dispatch(
        createReduxFormChangeAction(
          mapProps.annotationToAdd!.formName,
          "end",
          selection["end"] + 1
        )
      );
    };
    toSpread["caretPositionUpdate"] = () => undefined;
  }

  return { ...ownProps, ...mapProps, ...dispatchProps, ...toSpread };
}

export function buildNoReduxEditorProps(props: LegacyNoReduxEditorProps) {
  return {
    sequenceData: buildNoReduxEditorSequenceData(props)
  };
}
