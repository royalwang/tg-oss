import { withProps } from "recompose";

import editorReducer from "../redux";
import selectors from "../selectors";

import {
  buildEditorDisplayState,
  buildConnectedEditorState,
  buildNoReduxEditorSequenceData,
  getEditorState,
  resolveAnnotationToAdd,
  type LegacyRootState,
  type LegacyWithEditorPropsOwnProps
} from "./stateAdapters";

type LegacyOwnProps = LegacyWithEditorPropsOwnProps & Record<string, any>;
type LegacyEditorDisplayState = Record<string, any>;

export type LegacyConnectToEditorMapper = (
  editor: Record<string, any>,
  ownProps: LegacyOwnProps,
  ...rest: any[]
) => Record<string, any>;

export function mapEditorStateToProps(
  state: LegacyRootState,
  ownProps: LegacyOwnProps
): LegacyEditorDisplayState {
  const { editorName, readOnly } = ownProps;
  const editorState = getEditorState(state, editorName);
  const { VectorEditor } = state;
  const { __allEditorsOptions } = VectorEditor;

  if (!editorState) {
    return (editorReducer as any)({}, {}) as LegacyEditorDisplayState;
  }

  const sequenceLength = selectors.sequenceLengthSelector(editorState);
  const annotationToAdd = resolveAnnotationToAdd(
    state,
    editorName,
    sequenceLength
  );

  return buildEditorDisplayState({
    annotationToAdd,
    editorState,
    ownProps: {
      ...ownProps,
      editorName,
      readOnly
    },
    sharedOptions: __allEditorsOptions,
    state
  });
}

export function createConnectedEditorMapper(fn?: LegacyConnectToEditorMapper) {
  return (
    state: LegacyRootState,
    ownProps: LegacyOwnProps,
    ...rest: any[]
  ) => {
    const editor = buildConnectedEditorState(
      state,
      ownProps.editorName,
      ownProps
    );

    return fn ? fn(editor, ownProps, ...rest, state) : {};
  };
}

export const withEditorPropsNoRedux = withProps((props: Record<string, any>) => {
  return {
    sequenceData: buildNoReduxEditorSequenceData(props)
  };
});
