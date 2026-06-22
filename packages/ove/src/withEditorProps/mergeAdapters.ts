import { buildNoReduxEditorSequenceData } from "./stateAdapters";

export type LegacyDispatch = (action: Record<string, any>) => void;

export type LegacyMergeProps = Record<string, any> & {
  annotationToAdd?: {
    formName: string;
  };
};

export type LegacyDispatchProps = Record<string, any> & {
  dispatch: LegacyDispatch;
  selectionLayerUpdate?: (selection: Record<string, any>) => void;
};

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
  mapProps: LegacyMergeProps,
  dispatchProps: LegacyDispatchProps,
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

export function buildNoReduxEditorProps(props: Record<string, any>) {
  return {
    sequenceData: buildNoReduxEditorSequenceData(props)
  };
}
