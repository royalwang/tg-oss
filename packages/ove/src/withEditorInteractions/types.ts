import type * as React from "react";
import type { SelectionRange, SequenceData } from "../core/types";

export type LegacyInteractionEvent = {
  altKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  shiftHeld?: boolean;
  preventDefault?(): void;
  stopPropagation?(): void;
  persist?(): void;
  target?: {
    value?: string;
    closest?(selector: string): unknown;
  } | null;
};

export type LegacyInteractionSelectionLayer = SelectionRange & {
  isWrappedAddon?: boolean;
  overlapsSelf?: boolean;
  forceUpdate?: unknown;
  cursorAtEnd?: boolean;
  ignoreGaps?: boolean;
  [key: string]: any;
};

export type LegacyInteractionSequenceData = SequenceData & {
  size?: number;
  proteinSequence?: string;
  [key: string]: any;
};

export type LegacyInteractionAnnotation = {
  id?: string;
  start?: number;
  end?: number;
  type?: string;
  forward?: boolean;
  name?: string;
  message?: string;
  annotationTypePlural?: string;
  topSnipPosition?: unknown;
  bottomSnipPosition?: unknown;
  bottomStrand?: boolean;
  isOrf?: boolean;
  isEditLocked?: boolean | string;
  isWrappedAddon?: boolean;
  overlapsSelf?: boolean;
  [key: string]: any;
};

export type LegacyClipboardLikeEvent = {
  clipboardData: {
    getData(type: string): string;
    setData(type: string, value: string): void;
  };
  preventDefault(): void;
  target: {
    value?: string;
  };
};

export type LegacyInteractionContextInfo = {
  event?: {
    target?: EventTarget | null;
  };
  [key: string]: any;
};

export type LegacyInteractionProps = Record<string, any> & {
  bpLimit?: number;
  caretPosition?: number;
  clickOverrides?: Record<string, (...args: any[]) => unknown>;
  copyOptions?: Record<string, unknown>;
  disableBpEditing?: boolean | string;
  selectionLayer?: LegacyInteractionSelectionLayer;
  sequenceData?: LegacyInteractionSequenceData;
  readOnly?: boolean | string;
  rightClickOverrides?: Record<string, (...args: any[]) => unknown>;
  showAminoAcidUnitAsCodon?: unknown;
  updateSequenceData?: (sequenceData: Record<string, any>) => void;
  wrappedInsertSequenceDataAtPositionOrRange?: (
    sequenceDataToInsert: Record<string, any>,
    existingSequenceData: Record<string, any>,
    caretPositionOrRange: number | LegacyInteractionSelectionLayer,
    options?: Record<string, any>
  ) => Promise<[LegacyInteractionSequenceData, Record<string, any>]>;
  dimensions?: {
    width?: number;
    height?: number;
  };
  tabHeight?: number;
};

export type LegacyInteractionRuntimeProps = LegacyInteractionProps & {
  editorName: string;
  selectionLayer: LegacyInteractionSelectionLayer;
  sequenceData: LegacyInteractionSequenceData;
  store: {
    getState(): {
      VectorEditor: Record<
        string,
        {
          sequenceData: LegacyInteractionSequenceData;
          copyOptions: Record<string, unknown>;
          selectionLayer: LegacyInteractionSelectionLayer;
        }
      >;
    };
  };
  updateSequenceData(sequenceData: Record<string, any>): void;
  wrappedInsertSequenceDataAtPositionOrRange: (
    sequenceDataToInsert: Record<string, any>,
    existingSequenceData: Record<string, any>,
    caretPositionOrRange: number | LegacyInteractionSelectionLayer,
    options?: Record<string, any>
  ) => Promise<[LegacyInteractionSequenceData, Record<string, any>]>;
};

export type SequenceInsertPayload = {
  sequence?: string;
  proteinSequence?: string;
  isProtein?: boolean;
  textToCopy?: string;
  [key: string]: any;
};

export type LegacyClipboardHandles = Record<
  string,
  { destroy(): void } | undefined
>;

export type LegacySequenceDataRef = {
  current?: SequenceInsertPayload;
};

export type LegacyInteractionMenuDependencies = {
  ConnectedMenu: React.ComponentType<Record<string, any>>;
  clipboardHandles: LegacyClipboardHandles;
  commandEnhancer?: unknown;
  handleCopy: EventListener;
  handleCut: EventListener;
  insertHelper: {
    onClick: (e: unknown, ctxInfo: LegacyInteractionContextInfo) => void;
  };
  props: LegacyInteractionRuntimeProps;
  sequenceDataToCopyRef: LegacySequenceDataRef;
  setIsCut(value: boolean): void;
  setSequenceDataToCopy(value?: SequenceInsertPayload): void;
};

export type LegacyInteractionStateProps = {
  selectionLayer?: LegacyInteractionSelectionLayer;
  ignoreGapsOnHighlight?: boolean;
  caretPosition?: number;
  caretPositionUpdate(position: number): void;
  selectionLayerUpdate(selectionLayer: LegacyInteractionSelectionLayer): void;
  annotationSelect(annotation: LegacyInteractionAnnotation): void;
  annotationDeselectAll(value: unknown): void;
  propertiesViewTabUpdate(
    tabId: string,
    annotation: LegacyInteractionAnnotation
  ): void;
  doubleClickOverrides?: Record<string, (args: any) => unknown>;
};

export type LegacyInteractionAnnotationActionArgs = {
  event: LegacyInteractionEvent;
  annotation: LegacyInteractionAnnotation;
};

export type LegacyInteractionMenuDialog = (options: {
  ModalComponent?: any;
  dialogType?: any;
  props?: any;
  overrideName?: any;
}) => void;

export type LegacyAnnotationMenuDependencies = {
  props: {
    readOnly?: boolean;
    annotationsToSupport?: {
      parts?: boolean;
    };
    sequenceData?: {
      parts?:
        | LegacyInteractionAnnotation[]
        | Record<string, LegacyInteractionAnnotation>;
    };
    selectionLayerUpdate(selection: Record<string, unknown>): void;
    upsertPart?(part: Record<string, unknown>): void;
    annotationVisibilityToggle?(type: string): void;
  };
  getSelectionMenuOptions(annotation: LegacyInteractionAnnotation): any[];
  annotationClicked(args: LegacyInteractionAnnotationActionArgs): void;
  warningDoubleClicked(args: {
    event: unknown;
    annotation: LegacyInteractionAnnotation;
    doNotStopPropagation?: boolean;
  }): void;
  showDialog: LegacyInteractionMenuDialog;
};
