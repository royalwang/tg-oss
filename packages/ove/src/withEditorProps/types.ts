import type { SelectionRange, SequenceData } from "../core/types";
import type { LegacyEditorState, LegacyWithEditorPropsOwnProps } from "./stateAdapters";

export type LegacyDispatch = (action: Record<string, any>) => void;

export type LegacyEditorConnectedState = LegacyEditorState & {
  annotationToAdd?: {
    formName: string;
  };
};

export type LegacyNoReduxEditorProps = {
  annotationVisibility?: Record<string, any>;
  annotationVisibilityOverrides?: Record<string, any>;
  sequenceData?: SequenceData | Record<string, any>;
  sequenceDataWithRefSeqCdsFeatures?: SequenceData | Record<string, any>;
};

export type LegacySelectionLayerUpdate = (
  selection: SelectionRange | Record<string, any>
) => void;

export type LegacyEditorDispatchProps = Record<string, any> & {
  dispatch: LegacyDispatch;
  selectionLayerUpdate?: LegacySelectionLayerUpdate;
};

export type LegacyConnectedEditorOwnProps = LegacyWithEditorPropsOwnProps &
  Record<string, any>;
