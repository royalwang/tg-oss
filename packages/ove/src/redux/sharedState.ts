import type {
  CaretPosition,
  CreateYourOwnEnzymeState,
  EditorAnnotation,
  SelectionRange,
  SequenceCasePreference
} from "../core/types";

export type {
  CaretPosition,
  CreateYourOwnEnzymeState,
  EditorAnnotation,
  SelectionRange,
  SequenceCasePreference
};

export type CopyOptionsState = {
  features: boolean;
  partialFeatures: boolean;
  parts: boolean;
  partialParts: boolean;
};

export type ToolbarState = {
  openItem: string;
};

export type AnnotationLabelVisibilityState = {
  features: boolean;
  parts: boolean;
  primers: boolean;
  cutsites: boolean;
  assemblyPieces: boolean;
  lineageAnnotations: boolean;
  warnings: boolean;
};

export type LengthsToHideState = {
  enabled: boolean;
  min: number;
  max: number;
};

export type FindToolMode = "DNA" | "AA";
export type FindToolAmbiguityMode = "LITERAL" | "AMBIGUOUS";

export type FindToolState = {
  isOpen: boolean;
  isInline: boolean;
  searchText: string;
  dnaOrAA: FindToolMode;
  ambiguousOrLiteral: FindToolAmbiguityMode;
  highlightAll: boolean;
  mismatchesAllowed: number;
  matchNumber: number;
};

export type SelectedPartTagsState = {
  parts?: unknown;
};

export type PropertiesToolState = {
  tabId: string;
  selectedAnnotationId?: string | number;
};

export type DigestToolState = {
  selectedFragment?: unknown;
  computePartialDigest: boolean;
};

export type CaretPositionState = CaretPosition;

export type SelectionLayerState = SelectionRange;

export type SequenceSpacingState = number | string;

export type EditorEditLayer = SelectionRange & {
  color: string;
  id: string | number;
  inBetweenBps?: boolean;
};

export type EditorEditLayerMap = Record<string, EditorEditLayer>;

export type FrameTranslation = "1" | "2" | "3" | "-1" | "-2" | "-3";

export type FrameTranslationsState = Record<FrameTranslation, boolean>;

export type SelectedAnnotation = Record<string, unknown> & {
  id: string | number;
};

export type SelectedAnnotationsState = {
  idMap: Record<string, SelectedAnnotation>;
  idStack: Array<string | number>;
};

export type TemporaryAnnotationMap = Record<string, Record<string, unknown>>;

export type TemporaryAnnotationsState = {
  features: TemporaryAnnotationMap;
  primers: TemporaryAnnotationMap;
  parts: TemporaryAnnotationMap;
  searchLayers: unknown[];
};

export type RestrictionEnzymeOption = {
  value: string;
  label: string;
  isSpecialGroup?: boolean;
  cutsThisManyTimes?: number;
};

export type RestrictionEnzymesState = {
  isEnzymeFilterAnd: boolean;
  filteredRestrictionEnzymes: RestrictionEnzymeOption[];
};

export type SequenceAnnotationMap<TAnnotation extends EditorAnnotation = EditorAnnotation> =
  Record<string, TAnnotation>;

export function readLocalStorageValue(key: string): string | null {
  if (typeof window === "undefined" || !window.localStorage) {
    return null;
  }

  return window.localStorage.getItem(key);
}

export function writeLocalStorageValue(key: string, value: string): void {
  if (typeof window === "undefined" || !window.localStorage) {
    return;
  }

  window.localStorage.setItem(key, value);
}
