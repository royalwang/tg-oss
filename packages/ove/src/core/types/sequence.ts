import type {
  FeatureAnnotation,
  PartAnnotation,
  PrimerAnnotation,
  TranslationAnnotation
} from "./annotations";

export type SequenceMode = "dna" | "rna" | "protein" | "oligo";

export type SequenceData = {
  id?: string;
  name?: string;
  description?: string;
  sequence: string;
  circular?: boolean;
  isProtein?: boolean;
  isRna?: boolean;
  isOligo?: boolean;
  isSingleStrandedDNA?: boolean;
  isDoubleStrandedRNA?: boolean;
  materiallyAvailable?: boolean;
  stateTrackingId?: string;
  features?: FeatureAnnotation[];
  parts?: PartAnnotation[];
  primers?: PrimerAnnotation[];
  translations?: TranslationAnnotation[];
  [key: string]: unknown;
};

export type SelectionRange = {
  start: number;
  end: number;
  forward?: boolean;
  forceUpdate?: string | number;
};

export type CaretPosition = number;
