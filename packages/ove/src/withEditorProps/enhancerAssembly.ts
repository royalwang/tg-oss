import { connect } from "react-redux";
import { compose, withHandlers } from "recompose";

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
import type { LegacyActionAdapterOwnProps } from "./actionAdapters";
import { mergeConnectedEditorProps } from "./mergeAdapters";
import { mapEditorStateToProps } from "./connectionAdapters";

type LegacyDispatch = (action: Record<string, any>) => void;

export const editorMutationHandlers = {
  wrappedInsertSequenceDataAtPositionOrRange,
  upsertTranslation
};

export const editorBehaviorHandlers = {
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
};

export function createWithEditorPropsEnhancer(
  mapDispatchToActions: (
    dispatch: LegacyDispatch,
    ownProps: LegacyActionAdapterOwnProps
  ) => Record<string, any>
) {
  return compose(
    connect(
      mapEditorStateToProps,
      mapDispatchToActions,
      mergeConnectedEditorProps
    ),
    withHandlers(editorMutationHandlers),
    withHandlers(editorBehaviorHandlers)
  );
}
