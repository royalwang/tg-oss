import type { CommandContext, CommandDefinition } from "../core/types";

type VisibilityLegacyProps = {
  annotationVisibility?: Record<string, boolean>;
  showGCContent?: boolean | null;
  sequenceData?: {
    isProtein?: boolean;
    chromatogramData?: unknown;
  };
  typesToOmit?: Record<string, boolean>;
  annotationTypes?: string[];
  useAdditionalOrfStartCodons?: boolean;
  annotationVisibilityToggle?: (type: string) => void;
  annotationVisibilityShow?: (type: string) => void;
  annotationVisibilityHide?: (type: string) => void;
  toggleShowGCContent?: (value: boolean) => void;
  useAdditionalOrfStartCodonsToggle?: () => void;
};

function getVisibilityProps(ctx: CommandContext): VisibilityLegacyProps {
  return (ctx.legacy?.props ?? {}) as VisibilityLegacyProps;
}

function isProtein(ctx: CommandContext) {
  return Boolean(getVisibilityProps(ctx).sequenceData?.isProtein);
}

function isTypeSupported(ctx: CommandContext, type: string) {
  const props = getVisibilityProps(ctx);
  return !(props.typesToOmit && props.typesToOmit[type] === false);
}

function toggleVisibility(type: string): CommandDefinition {
  const label =
    type === "cutsites"
      ? "Cut Sites"
      : type === "orfs"
        ? "ORFs"
        : type === "axisNumbers"
          ? "Axis Numbers"
          : type === "aminoAcidNumbers"
            ? "Amino Acid Numbers"
            : type === "assemblyPieces"
              ? "Assembly Pieces"
              : type === "lineageAnnotations"
                ? "Lineage Annotations"
                : type.charAt(0).toUpperCase() + type.slice(1);

  return {
    id: `visibility.${type}`,
    label,
    ui: {
      isActive: ctx => Boolean(getVisibilityProps(ctx).annotationVisibility?.[type])
    },
    isVisible: ctx => {
      if (!isTypeSupported(ctx, type)) return false;
      if (["cutsites", "orfs", "primers"].includes(type) && isProtein(ctx)) {
        return false;
      }
      if (type === "chromatogram") {
        return Boolean(getVisibilityProps(ctx).sequenceData?.chromatogramData);
      }
      if (type === "warnings") return !isProtein(ctx);
      return true;
    },
    run: ctx => {
      getVisibilityProps(ctx).annotationVisibilityToggle?.(type);
    }
  };
}

export const visibilityCommandDefinitions: CommandDefinition[] = [
  {
    id: "visibility.showAll",
    label: "Show All",
    run: ctx => {
      const props = getVisibilityProps(ctx);
      const annotationTypes = props.annotationTypes ?? [];
      annotationTypes.forEach(type => {
        if (isProtein(ctx) && (type === "translations" || type === "cutsites")) {
          props.annotationVisibilityHide?.(type);
          return;
        }
        props.annotationVisibilityShow?.(type);
      });
    }
  },
  {
    id: "visibility.hideAll",
    label: "Hide All",
    run: ctx => {
      const props = getVisibilityProps(ctx);
      const annotationTypes = props.annotationTypes ?? [];
      annotationTypes.forEach(type => {
        props.annotationVisibilityHide?.(type);
      });
    }
  },
  {
    id: "visibility.showGCContent",
    label: "Percent GC Content of Selection",
    ui: {
      isActive: ctx => Boolean(getVisibilityProps(ctx).showGCContent)
    },
    run: ctx => {
      const props = getVisibilityProps(ctx);
      props.toggleShowGCContent?.(!props.showGCContent);
    }
  },
  {
    id: "visibility.aminoAcidNumbers.dna",
    label: "Amino Acid Numbers",
    ui: {
      isActive: ctx =>
        Boolean(getVisibilityProps(ctx).annotationVisibility?.["aminoAcidNumbers"])
    },
    isVisible: ctx => !isProtein(ctx),
    run: ctx => {
      getVisibilityProps(ctx).annotationVisibilityToggle?.("aminoAcidNumbers");
    }
  },
  {
    id: "visibility.aminoAcidNumbers.protein",
    label: "Amino Acid Numbers",
    ui: {
      isActive: ctx =>
        Boolean(getVisibilityProps(ctx).annotationVisibility?.["aminoAcidNumbers"])
    },
    isVisible: ctx => isProtein(ctx),
    run: ctx => {
      getVisibilityProps(ctx).annotationVisibilityToggle?.("aminoAcidNumbers");
    }
  },
  {
    id: "visibility.orfTranslations",
    label: "ORF Translations",
    ui: {
      isActive: ctx =>
        Boolean(getVisibilityProps(ctx).annotationVisibility?.["orfTranslations"])
    },
    isVisible: ctx => !isProtein(ctx),
    isEnabled: ctx => {
      const visibility = getVisibilityProps(ctx).annotationVisibility ?? {};
      return (
        (visibility["orfs"] &&
          visibility["translations"] &&
          true) ||
        "ORFs and translations must be visible to show ORF translations"
      );
    },
    run: ctx => {
      getVisibilityProps(ctx).annotationVisibilityToggle?.("orfTranslations");
    }
  },
  {
    id: "visibility.cdsFeatureTranslations",
    label: "CDS Feature Translations",
    ui: {
      isActive: ctx =>
        Boolean(
          getVisibilityProps(ctx).annotationVisibility?.["cdsFeatureTranslations"]
        )
    },
    isVisible: ctx => !isProtein(ctx),
    isEnabled: ctx => {
      const visibility = getVisibilityProps(ctx).annotationVisibility ?? {};
      return (
        (visibility["features"] &&
          visibility["translations"] &&
          true) ||
        "Features and translations must be visible to show CDS feature translations"
      );
    },
    run: ctx => {
      getVisibilityProps(ctx).annotationVisibilityToggle?.(
        "cdsFeatureTranslations"
      );
    }
  },
  {
    id: "visibility.additionalOrfStartCodons",
    label: "Use GTG and CTG as Start Codons",
    ui: {
      isActive: ctx => Boolean(getVisibilityProps(ctx).useAdditionalOrfStartCodons)
    },
    isVisible: ctx => !isProtein(ctx),
    run: ctx => {
      getVisibilityProps(ctx).useAdditionalOrfStartCodonsToggle?.();
    }
  },
  toggleVisibility("features"),
  toggleVisibility("translations"),
  toggleVisibility("primers"),
  toggleVisibility("cutsites"),
  toggleVisibility("orfs"),
  toggleVisibility("chromatogram"),
  toggleVisibility("axis"),
  toggleVisibility("axisNumbers"),
  toggleVisibility("warnings"),
  toggleVisibility("assemblyPieces"),
  toggleVisibility("lineageAnnotations")
];
