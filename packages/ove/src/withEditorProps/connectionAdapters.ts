import { withProps } from "recompose";

import editorReducer from "../redux";
import selectors from "../selectors";

import {
  buildEditorDisplayState,
  buildConnectedEditorState,
  getEditorState,
  resolveAnnotationToAdd,
  type LegacyRootState,
  type LegacyWithEditorPropsOwnProps
} from "./stateAdapters";
import { buildNoReduxEditorProps } from "./mergeAdapters";
import type {
  LegacyConnectedEditorOwnProps,
  LegacyEditorConnectedState,
  LegacyNoReduxEditorProps
} from "./types";

export type LegacyConnectToEditorMapper = (
  editor: LegacyEditorConnectedState,
  ownProps: LegacyConnectedEditorOwnProps,
  ...rest: any[]
) => Record<string, any>;

export function mapEditorStateToProps(
  state: LegacyRootState,
  ownProps: LegacyConnectedEditorOwnProps
): LegacyEditorConnectedState {
  const { editorName, readOnly } = ownProps;
  const editorState = getEditorState(state, editorName);
  const { VectorEditor } = state;
  const { __allEditorsOptions } = VectorEditor;

  if (!editorState) {
    return (editorReducer as any)({}, {}) as LegacyEditorConnectedState;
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
  }) as LegacyEditorConnectedState;
}

export function createConnectedEditorMapper(fn?: LegacyConnectToEditorMapper) {
  return (
    state: LegacyRootState,
    ownProps: LegacyConnectedEditorOwnProps,
    ...rest: any[]
  ) => {
    const editor = buildConnectedEditorState(
      state,
      ownProps.editorName,
      ownProps
    ) as LegacyEditorConnectedState;

    return fn ? fn(editor, ownProps, ...rest, state) : {};
  };
}

export const withEditorPropsNoRedux = withProps((props: LegacyNoReduxEditorProps) => {
  return buildNoReduxEditorProps(props);
});
