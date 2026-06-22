import { connect } from "react-redux";
import { compose, withHandlers } from "recompose";

import {
  createConnectedEditorMapper,
  mapEditorStateToProps,
  type LegacyConnectToEditorMapper
} from "./connectionAdapters";
import {
  fakeActionOverrides,
  getCombinedActions,
  mapDispatchToEditorActions,
  type LegacyActionAdapterOwnProps
} from "./actionAdapters";
import {
  buildNewAnnotationHandlerFactories,
  exportSequenceToFile,
  handleComplementSelection,
  handleComplementSequence,
  handleInverse,
  handleReverseComplementSelection,
  handleReverseComplementSequence,
  handleRotateToCaretPosition,
  handleSave,
  importSequenceFromFile,
  selectAll,
  updateCircular,
  upsertTranslation,
  wrappedInsertSequenceDataAtPositionOrRange
} from "./behaviorAdapters";
import { mergeConnectedEditorProps } from "./mergeAdapters";
import { withEditorPropsNoRedux } from "./connectionAdapters";

export { fakeActionOverrides, getCombinedActions } from "./actionAdapters";
export {
  exportSequenceToFile,
  handleInverse,
  handleSave,
  importSequenceFromFile,
  updateCircular
} from "./behaviorAdapters";
export { withEditorPropsNoRedux } from "./connectionAdapters";

type LegacyDispatch = (action: Record<string, any>) => void;

const withEditorProps = compose(
  connect(mapEditorStateToProps, mapDispatchToActions, mergeConnectedEditorProps),
  withHandlers({
    wrappedInsertSequenceDataAtPositionOrRange,
    upsertTranslation
  }),
  withHandlers({
    handleSave,
    importSequenceFromFile,
    exportSequenceToFile,
    updateCircular,
    selectAll,
    ...buildNewAnnotationHandlerFactories(),
    handleRotateToCaretPosition,
    handleReverseComplementSelection,
    handleComplementSelection,
    handleReverseComplementSequence,
    handleComplementSequence,
    handleInverse
  })
);

export default withEditorProps;

export function mapDispatchToActions(
  dispatch: LegacyDispatch,
  ownProps: LegacyActionAdapterOwnProps
) {
  return mapDispatchToEditorActions(dispatch, ownProps);
}

export const connectToEditor = (fn?: LegacyConnectToEditorMapper) => {
  return connect(createConnectedEditorMapper(fn), mapDispatchToActions);
};
