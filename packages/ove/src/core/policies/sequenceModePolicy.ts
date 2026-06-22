import type { SequenceData, SequenceMode } from "../types";

export type SequenceModePolicy = {
  mode: SequenceMode;
  findTool: {
    dnaOrAA: "DNA" | "AA";
  };
  annotationVisibility: Record<string, boolean>;
  annotationsToSupport: Record<string, boolean>;
};

const dnaPolicy: SequenceModePolicy = {
  mode: "dna",
  findTool: { dnaOrAA: "DNA" },
  annotationVisibility: {
    caret: true,
    sequence: true,
    reverseSequence: true,
    cutsites: true,
    translations: false,
    aminoAcidNumbers: false,
    primaryProteinSequence: false
  },
  annotationsToSupport: {
    features: true,
    translations: true,
    primaryProteinSequence: false,
    parts: true,
    orfs: true,
    cutsites: true,
    primers: true
  }
};

const rnaPolicy: SequenceModePolicy = {
  ...dnaPolicy,
  mode: "rna",
  annotationVisibility: {
    ...dnaPolicy.annotationVisibility,
    cutsites: false
  }
};

const proteinPolicy: SequenceModePolicy = {
  mode: "protein",
  findTool: { dnaOrAA: "AA" },
  annotationVisibility: {
    caret: true,
    sequence: false,
    reverseSequence: false,
    cutsites: false,
    translations: false,
    aminoAcidNumbers: false,
    primaryProteinSequence: true
  },
  annotationsToSupport: {
    features: true,
    translations: false,
    primaryProteinSequence: true,
    parts: true,
    orfs: false,
    cutsites: false,
    primers: false
  }
};

const oligoPolicy: SequenceModePolicy = {
  ...dnaPolicy,
  mode: "oligo",
  annotationVisibility: {
    ...dnaPolicy.annotationVisibility,
    cutsites: false,
    reverseSequence: false
  },
  annotationsToSupport: {
    ...dnaPolicy.annotationsToSupport,
    orfs: false,
    primers: false
  }
};

export function getSequenceMode(sequenceData: Partial<SequenceData>): SequenceMode {
  if (sequenceData.isProtein) return "protein";
  if (sequenceData.isOligo) return "oligo";
  if (sequenceData.isRna) return "rna";
  return "dna";
}

export function getSequenceModePolicy(
  sequenceData: Partial<SequenceData>
): SequenceModePolicy {
  switch (getSequenceMode(sequenceData)) {
    case "protein":
      return proteinPolicy;
    case "oligo":
      return oligoPolicy;
    case "rna":
      return {
        ...rnaPolicy,
        annotationVisibility: {
          ...rnaPolicy.annotationVisibility,
          reverseSequence: Boolean(sequenceData.isDoubleStrandedRNA)
        }
      };
    case "dna":
    default:
      return {
        ...dnaPolicy,
        annotationVisibility: {
          ...dnaPolicy.annotationVisibility,
          reverseSequence: !sequenceData.isSingleStrandedDNA
        }
      };
  }
}
