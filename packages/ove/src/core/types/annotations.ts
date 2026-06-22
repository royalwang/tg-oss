export type AnnotationType =
  | "features"
  | "parts"
  | "primers"
  | "translations"
  | "orfs"
  | "cutsites";

export type AnnotationDirection = "forward" | "reverse" | "bidirectional";

export type AnnotationRange = {
  start: number;
  end: number;
  forward?: boolean;
};

export type BaseAnnotation = AnnotationRange & {
  id: string;
  name?: string;
  type?: string;
  color?: string;
  notes?: string;
  locations?: AnnotationRange[];
};

export type FeatureAnnotation = BaseAnnotation & {
  annotationType: "feature";
};

export type PartAnnotation = BaseAnnotation & {
  annotationType: "part";
  tags?: string[];
};

export type PrimerAnnotation = BaseAnnotation & {
  annotationType: "primer";
  bases?: string;
};

export type TranslationAnnotation = BaseAnnotation & {
  annotationType: "translation";
  translationType?: string;
};

export type EditorAnnotation =
  | FeatureAnnotation
  | PartAnnotation
  | PrimerAnnotation
  | TranslationAnnotation
  | BaseAnnotation;
