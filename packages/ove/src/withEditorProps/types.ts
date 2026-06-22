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

export type LegacySelectionChangePayload = {
  start: number;
  end: number;
};

export type LegacySelectionOrCaretChangeHandler = (payload: {
  caretPosition: number;
  selectionLayer: LegacySelectionChangePayload;
}) => void;

export type LegacyActionMap = Record<string, (...args: any[]) => any>;

export type LegacyBehaviorProps = Record<string, any> & {
  editorName: string;
  sequenceData: SequenceData & Record<string, any>;
  sequenceLength: number;
  selectionLayer: SelectionRange & Record<string, any>;
  caretPosition: number;
  readOnly?: boolean | string;
  alwaysAllowSave?: boolean;
  onSave?: (...args: any[]) => any;
  onSaveAs?: (...args: any[]) => any;
  generatePng?: boolean;
  lastSavedIdUpdate(stateTrackingId: unknown): void;
  getAcceptedInsertChars?: unknown;
  _updateCircular?(isCircular: boolean, options?: Record<string, any>): void;
  updateSequenceData(sequenceData: Record<string, any>, options?: Record<string, any>): void;
  onImport?: (
    sequenceData: Record<string, any>,
    file: File,
    props: LegacyBehaviorProps
  ) => Promise<Record<string, any> | void> | Record<string, any> | void;
  dispatch?: (...args: any[]) => any;
  flipActiveTabFromLinearOrCircularIfNecessary?: (circular?: boolean) => void;
  beforeSequenceInsertOrDelete?: (
    sequenceDataToInsert: Record<string, any>,
    existingSequenceData: Record<string, any>,
    caretPositionOrRange: Record<string, any>,
    options?: Record<string, any>
  ) => Promise<Record<string, any> | void> | Record<string, any> | void;
  _upsertTranslation?(translation: Record<string, any>): void;
  caretPositionUpdate(position: number): void;
  selectionLayerUpdate(selection: Record<string, any>): void;
};
