export const READ_ONLY_DISABLED_TOOLTIP =
  "Sorry this function is not allowed in Read-Only Mode";

export const BP_EDITING_DISABLED_TOOLTIP = "Sequence Editing Disabled";

export interface LegacyCommandProps {
  readOnly?: boolean;
  disableBpEditing?: boolean;
  sequenceLength?: number;
  selectionLayer?: {
    start?: number;
    end?: number;
  };
  sequenceData?: {
    circular?: boolean;
    isProtein?: boolean;
    isOligo?: boolean;
    isRna?: boolean;
    sequence?: string;
    proteinSequence?: string;
    [key: string]: unknown;
  };
  sequenceDataHistory?: {
    past?: unknown[];
    future?: unknown[];
  };
}

export const getSequenceData = (props: LegacyCommandProps) =>
  props.sequenceData || {};

export const getSequenceLength = (props: LegacyCommandProps) =>
  props.sequenceLength || 0;

export const getSelectionLayer = (props: LegacyCommandProps) =>
  props.selectionLayer || {};

export const getSelectionStart = (props: LegacyCommandProps) =>
  getSelectionLayer(props).start ?? -1;

export const getSelectionEnd = (props: LegacyCommandProps) =>
  getSelectionLayer(props).end ?? -1;

export const hasSelection = (props: LegacyCommandProps) => {
  return (
    getSelectionStart(props) > -1 &&
    getSelectionEnd(props) > -1
  );
};

export const getNoSelectionDisabledReason = (props: LegacyCommandProps) =>
  hasSelection(props) ? false : "Selection Required";

export const isReadOnlyMode = (props: LegacyCommandProps) => !!props.readOnly;

export const getReadOnlyDisabledReason = (props: LegacyCommandProps) =>
  isReadOnlyMode(props) ? READ_ONLY_DISABLED_TOOLTIP : false;

export const isProteinSequence = (props: LegacyCommandProps) =>
  !!getSequenceData(props).isProtein;

export const isOligoSequence = (props: LegacyCommandProps) =>
  !!getSequenceData(props).isOligo;

export const isRnaSequence = (props: LegacyCommandProps) =>
  !!getSequenceData(props).isRna;

export const isCircularSequence = (props: LegacyCommandProps) =>
  !!getSequenceData(props).circular;

export const isEditingDisabled = (props: LegacyCommandProps) =>
  !!(isReadOnlyMode(props) || props.disableBpEditing);

export const isProteinEditingDisabled = (props: LegacyCommandProps) =>
  !!(isEditingDisabled(props) || isProteinSequence(props));

export const hasSequence = (props: LegacyCommandProps) =>
  !!getSequenceData(props).sequence;

export const hasProteinSequence = (props: LegacyCommandProps) =>
  !!getSequenceData(props).proteinSequence;

export const hasUndoEntries = (props: LegacyCommandProps) =>
  !!props.sequenceDataHistory?.past?.length;

export const hasRedoEntries = (props: LegacyCommandProps) =>
  !!props.sequenceDataHistory?.future?.length;
