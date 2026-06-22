import type { SelectionRange, SequenceData } from "../core/types";

export type LegacyInteractionEvent = {
  altKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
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
  caretPosition?: number;
  selectionLayer?: LegacyInteractionSelectionLayer;
  sequenceData?: LegacyInteractionSequenceData;
  dimensions?: {
    width?: number;
    height?: number;
  };
  tabHeight?: number;
};
