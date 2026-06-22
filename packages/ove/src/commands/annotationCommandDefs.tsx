import * as React from "react";
import { Tag } from "@blueprintjs/core";
import { annotationTypes } from "@teselagen/sequence-utils";
import {
  filter,
  forEach,
  get,
  map,
  reduce,
  startCase,
  upperFirst
} from "lodash-es";
import { partsSubmenu } from "../MenuBar/viewSubmenu";
import type { CommandDefinition } from "../core/types";
import type { LegacyCommandDefinitions } from "../registries/legacyCommandAdapter";
import type { LegacyCommandProps } from "./legacyCommandProps";
import { isProteinSequence } from "./legacyCommandProps";

type AnnotationVisibilityMap = Record<string, boolean> & {
  sequence?: boolean;
  reverseSequence?: boolean;
  orfs?: boolean;
  translations?: boolean;
  features?: boolean;
};
type AnnotationCollection = Record<string, any> | Array<Record<string, any>>;
type LegacyCommandHandler = (...args: any[]) => any;
type LegacySequenceData = NonNullable<LegacyCommandProps["sequenceData"]> & {
  warnings?: AnnotationCollection;
  assemblyPieces?: AnnotationCollection;
  lineageAnnotations?: AnnotationCollection;
  chromatogramData?: {
    baseTraces?: unknown;
    [key: string]: unknown;
  };
  features?: AnnotationCollection;
  orfs?: AnnotationCollection;
};

type LegacyRuntimeProps = LegacyCommandProps & {
  sequenceData: LegacySequenceData;
  annotationVisibility: AnnotationVisibilityMap;
  annotationLabelVisibility: AnnotationVisibilityMap;
  annotationsToSupport?: Record<string, any>;
  features?: AnnotationCollection;
  orfs?: AnnotationCollection;
  typesToOmit?: Record<string, boolean> & {
    parts?: boolean;
  };
  maxAnnotationsToDisplay?: unknown;
  readOnly?: boolean;
  propertiesViewOpen(): void;
  propertiesViewTabUpdate(tab: string, annotation?: unknown): void;
  annotationVisibilityToggle(type: string): void;
  annotationVisibilityShow(type: string): void;
  annotationVisibilityHide(type: string): void;
  annotationLabelVisibilityToggle(type: string): void;
  annotationLabelVisibilityShow(type: string): void;
  annotationLabelVisibilityHide(type: string): void;
  toggleAminoAcidNumbers(): void;
  [key: `delete${string}`]: LegacyCommandHandler;
  [key: string]: unknown;
};
const pluralize = require("pluralize");
const { showAddOrEditAnnotationDialog } = require("../GlobalDialogUtils");

const isProtein = isProteinSequence;

function getAnnotationCommandProps(ctx: Parameters<CommandDefinition["run"]>[0]) {
  return (ctx.legacy?.props ?? {}) as unknown as LegacyRuntimeProps;
}

function getContextAnnotation(ctx: Parameters<CommandDefinition["run"]>[0]) {
  return get(ctx.legacy?.contextInfo as LegacyRuntimeProps, "context.annotation");
}

function asRuntimeProps(props: Record<string, unknown>) {
  return props as unknown as LegacyRuntimeProps;
}

function getDynamicAnnotationValue(
  props: LegacyRuntimeProps,
  type: string
): unknown {
  return props[type] ?? props.sequenceData?.[type];
}

const nicheAnnotations = [
  {
    type: "warnings",
    isHidden: (p: LegacyRuntimeProps) => {
      return !map(p.sequenceData.warnings).length;
    }
  },
  {
    type: "assemblyPieces",
    isHidden: (p: LegacyRuntimeProps) => {
      return !map(p.sequenceData.assemblyPieces).length;
    }
  },
  {
    type: "lineageAnnotations",
    isHidden: (p: LegacyRuntimeProps) => {
      return !map(p.sequenceData.lineageAnnotations).length;
    }
  }
] as const;

type LabelToggleConfig = {
  commandType: string;
  plural: string;
  hidden?(props: LegacyRuntimeProps): boolean;
  label?: string;
};

type DisplayToggleConfig = {
  type: string;
  label: string | ((props: LegacyRuntimeProps) => string);
  hidden?(props: LegacyRuntimeProps): boolean;
  enabled?(props: LegacyRuntimeProps): boolean | string;
};

type VisibilityToggleConfig = {
  type: string;
  text?: string;
  name?: string | ((props: LegacyRuntimeProps) => string);
  noCount?: boolean;
  isHidden?(props: LegacyRuntimeProps): boolean;
  isDisabled?(props: LegacyRuntimeProps): boolean | string;
};

const labelToggleConfigs: LabelToggleConfig[] = [
  { commandType: "feature", plural: "features" },
  { commandType: "part", plural: "parts" },
  { commandType: "cutsite", plural: "cutsites", label: "Cut Site Labels" },
  { commandType: "primer", plural: "primers" },
  {
    commandType: "assemblyPiece",
    plural: "assemblyPieces",
    label: "Assembly Piece Labels",
    hidden: (props: LegacyRuntimeProps) => !map(props.sequenceData.assemblyPieces).length
  },
  {
    commandType: "lineageAnnotation",
    plural: "lineageAnnotations",
    label: "Lineage Annotation Labels",
    hidden: (props: LegacyRuntimeProps) =>
      !map(props.sequenceData.lineageAnnotations).length
  },
  {
    commandType: "warning",
    plural: "warnings",
    label: "Warning Labels",
    hidden: (props: LegacyRuntimeProps) => !map(props.sequenceData.warnings).length
  }
];

const editableAnnotationTypes = ["feature", "part", "primer"] as const;
const deletableAnnotationTypes = [
  "feature",
  "part",
  "primer",
  "translation"
] as const;
const propertyViewTabs = [
  "general",
  "genbank",
  "features",
  "parts",
  "orfs",
  "cutsites",
  "primers",
  "translations"
] as const;

const displayToggleConfigs: DisplayToggleConfig[] = [
  {
    type: "sequence",
    label: "DNA Sequence",
    hidden: (props: LegacyRuntimeProps) => !isProtein(props)
  },
  {
    type: "reverseSequence",
    label: (props: LegacyRuntimeProps) =>
      isProtein(props) ? "DNA Reverse Sequence" : "Reverse Sequence"
  },
  {
    type: "fivePrimeThreePrimeHints",
    label: "5' 3' Hints"
  },
  {
    type: "dnaColors",
    label: "DNA Colors",
    enabled: (props: LegacyRuntimeProps) =>
      (!props.annotationVisibility.sequence &&
        !props.annotationVisibility.reverseSequence &&
        "The DNA sequence must be visible in order to color it") ||
      true
  }
];

const annotationToggleConfigs: VisibilityToggleConfig[] = [
  { type: "features" },
  { type: "parts" },
  ...nicheAnnotations,
  { type: "cutsites", isHidden: isProtein },
  { type: "axis" },
  { type: "orfs", text: "ORFs", isHidden: isProtein },
  { type: "primers", isHidden: isProtein },
  {
    type: "chromatogram",
    isHidden: (p: LegacyRuntimeProps) => !p.sequenceData.chromatogramData
  },
  { type: "translations" },
  {
    type: "orfTranslations",
    text: "ORF Translations",
    isHidden: isProtein,
    isDisabled: (props: LegacyRuntimeProps) => {
      return (
        (!props.annotationVisibility.orfs &&
          "ORFs must be visible to view their translations") ||
        (!props.annotationVisibility.translations &&
          "Translations must be visible to view ORF translations")
      );
    }
  },
  {
    type: "cdsFeatureTranslations",
    text: "CDS Feature Translations",
    isHidden: isProtein,
    isDisabled: (props: LegacyRuntimeProps) => {
      return (
        (!props.annotationVisibility.features &&
          "Features must be visible to view their translations") ||
        (!props.annotationVisibility.translations &&
          "Translations must be visible to view CDS feature translations")
      );
    }
  },
  { type: "aminoAcidNumbers" },
  { type: "axisNumbers" },
  {
    type: "sequence",
    name: "DNA Sequence",
    noCount: true,
    isHidden: (props: LegacyRuntimeProps) => !isProtein(props)
  },
  {
    type: "reverseSequence",
    name: (props: LegacyRuntimeProps) =>
      isProtein(props) ? "DNA Reverse Sequence" : "Reverse Sequence"
  },
  {
    type: "fivePrimeThreePrimeHints",
    name: () => "5' 3' Hints"
  },
  {
    type: "dnaColors",
    name: () => "DNA Colors",
    isDisabled: (props: LegacyRuntimeProps) =>
      (!props.annotationVisibility.sequence &&
        !props.annotationVisibility.reverseSequence &&
        "The DNA sequence must be visible in order to color it") || false
  }
];

export const labelToggleCommandDefs: LegacyCommandDefinitions = {};
labelToggleConfigs.forEach(config => {
  const cmdId = `toggle${upperFirst(config.commandType)}Labels`;
  labelToggleCommandDefs[cmdId] = createLegacyLabelToggleCommandDefinition(config);
});

export const editAnnotationCommandDefs = editableAnnotationTypes.reduce<
  LegacyCommandDefinitions
>((acc, key) => {
  acc[`edit${upperFirst(key)}`] = createLegacyEditAnnotationCommandDefinition(key);
  return acc;
}, {});

export const deleteAnnotationCommandDefs = deletableAnnotationTypes.reduce<
  LegacyCommandDefinitions
>((acc, key) => {
  acc[`delete${upperFirst(key)}`] =
    createLegacyDeleteAnnotationCommandDefinition(key);
  return acc;
}, {});

export const viewPropertiesCommandDefs = propertyViewTabs.reduce<
  LegacyCommandDefinitions
>((acc, key) => {
  acc[`view${upperFirst(pluralize.singular(key))}Properties`] =
    createLegacyViewPropertiesCommandDefinition(key);
  return acc;
}, {});

export const annotationToggleCommandDefs: LegacyCommandDefinitions = {};
annotationToggleConfigs.forEach(config => {
  annotationToggleCommandDefs[`toggle${upperFirst(config.type)}`] =
    createLegacyVisibilityToggleCommandDefinition(config);
});

export const additionalAnnotationCommandsDefs: LegacyCommandDefinitions = {
  limitsMenu: {
    isHidden: props => Boolean(asRuntimeProps(props).maxAnnotationsToDisplay)
  },
  showAll: {
    handler: props => {
      const runtimeProps = asRuntimeProps(props);
      annotationTypes.forEach(type => {
        if (isProtein(runtimeProps)) {
          if (type === "translations" || type === "cutsites") {
            return runtimeProps.annotationVisibilityHide(type);
          }
        }
        runtimeProps.annotationVisibilityShow(type);
      });
    }
  },
  hideAll: {
    handler: props => {
      const runtimeProps = asRuntimeProps(props);
      annotationTypes.forEach(type => {
        runtimeProps.annotationVisibilityHide(type);
      });
    }
  },
  showAllLabels: {
    handler: props => {
      const runtimeProps = asRuntimeProps(props);
      annotationTypes.forEach(type => {
        runtimeProps.annotationLabelVisibilityShow(type);
      });
    }
  },
  hideAllLabels: {
    handler: props => {
      const runtimeProps = asRuntimeProps(props);
      annotationTypes.forEach(type => {
        runtimeProps.annotationLabelVisibilityHide(type);
      });
    }
  },
  toggleAminoAcidNumbers_dna: {
    ...annotationToggleCommandDefs["toggleAminoAcidNumbers"],
    isHidden: props => isProtein(asRuntimeProps(props))
  },
  toggleAminoAcidNumbers_protein: {
    ...annotationToggleCommandDefs["toggleAminoAcidNumbers"],
    isHidden: props => isProtein(asRuntimeProps(props))
  }
};

function getVisibilityToggleName(
  props: LegacyRuntimeProps,
  type: string,
  config: VisibilityToggleConfig
) {
  const sequenceData = props.sequenceData || {};
  let count;
  let hasCount = false;
  const annotations = getDynamicAnnotationValue(props, type);
  if (annotations && !config.noCount) {
    hasCount = true;
    count = Array.isArray(annotations)
      ? annotations.length
      : Object.keys(annotations as Record<string, unknown>).length || 0;
  }
  if (type === "cdsFeatureTranslations") {
    hasCount = true;
    count = filter(
      props.features || sequenceData.features || [],
      ({ type }: { type: string }) => type === "CDS"
    ).length;
  }
  if (type === "orfTranslations") {
    hasCount = true;
    count = filter(
      props.orfs || sequenceData.orfs || [],
      ({ isOrf }: { isOrf: boolean }) => isOrf
    ).length;
  }
  return (
    <span>
      {config.text || startCase(type === "cutsites" ? "Cut Sites" : type)}
      &nbsp;
      {hasCount && (
        <Tag className="tg-smallTag" round style={{ marginLeft: 4 }}>
          {count}
        </Tag>
      )}
    </span>
  );
}

function createLegacyVisibilityToggleCommandDefinition(
  config: VisibilityToggleConfig
) {
  const { type } = config;
  return {
    toggle: ["show", "hide"] as [string, string],
    name: (props: Record<string, unknown>) =>
      getVisibilityToggleName(asRuntimeProps(props), type, config),
    handler: (props: Record<string, unknown>) =>
      asRuntimeProps(props).annotationVisibilityToggle(type),
    isActive: (props: Record<string, unknown>) =>
      Boolean(asRuntimeProps(props).annotationVisibility?.[type]),
    ...(config.name
      ? {
          name: (props: Record<string, unknown>) => {
            const runtimeProps = asRuntimeProps(props);
            return typeof config.name === "function"
              ? config.name(runtimeProps)
              : config.name;
          }
        }
      : {}),
    isHidden: (props: Record<string, unknown>) => {
      const runtimeProps = asRuntimeProps(props);
      return Boolean(
        (runtimeProps.typesToOmit && runtimeProps.typesToOmit[type] === false) ||
          (config.isHidden && config.isHidden(runtimeProps))
      );
    },
    ...(config.isDisabled
      ? {
          isDisabled: (props: Record<string, unknown>) =>
            config.isDisabled?.(asRuntimeProps(props)) ?? false
        }
      : {})
  };
}

function getPropertiesCommandName(key: (typeof propertyViewTabs)[number]) {
  const singularKey = pluralize.singular(key);
  if (singularKey === "cutsite") {
    return "View Cut Site Properties";
  }
  if (singularKey === "orf") {
    return "View ORF Properties";
  }
  return `View ${upperFirst(singularKey)} Properties`;
}

function createLegacyLabelToggleCommandDefinition(
  config: LabelToggleConfig
) {
  return {
    toggle: ["show", "hide"] as [string, string],
    name: config.label ?? `${startCase(config.commandType)} Labels`,
    handler: (props: Record<string, unknown>) =>
      asRuntimeProps(props).annotationLabelVisibilityToggle(config.plural),
    isHidden: (props: Record<string, unknown>) => {
      const runtimeProps = asRuntimeProps(props);
      if (
        runtimeProps.typesToOmit &&
        runtimeProps.typesToOmit[config.plural] === false
      ) {
        return true;
      }
      return config.hidden ? config.hidden(runtimeProps) : false;
    },
    isActive: (props: Record<string, unknown>) =>
      Boolean(asRuntimeProps(props).annotationLabelVisibility?.[config.plural])
  };
}

function createLegacyEditAnnotationCommandDefinition(
  key: (typeof editableAnnotationTypes)[number]
) {
  return {
    name: (props: Record<string, unknown>) =>
      asRuntimeProps(props).readOnly
        ? `View ${upperFirst(key)} Details`
        : `Edit ${upperFirst(key)}`,
    handler: (
      _props: Record<string, unknown>,
      _state: unknown,
      ctxInfo?: unknown
    ) => {
      const annotation = get(ctxInfo as LegacyRuntimeProps, "context.annotation");
      showAddOrEditAnnotationDialog({ annotation, type: key });
    }
  };
}

function createLegacyDeleteAnnotationCommandDefinition(
  key: (typeof deletableAnnotationTypes)[number]
) {
  return {
    name: `Delete ${upperFirst(key)}`,
    handler: (
      props: Record<string, unknown>,
      _state: unknown,
      ctxInfo?: unknown
    ) => {
      const runtimeProps = asRuntimeProps(props);
      const annotation = get(ctxInfo as LegacyRuntimeProps, "context.annotation");
      runtimeProps[`delete${upperFirst(key)}`](annotation);
    },
    isHidden: (props: Record<string, unknown>) => Boolean(asRuntimeProps(props).readOnly)
  };
}

function createLegacyViewPropertiesCommandDefinition(
  key: (typeof propertyViewTabs)[number]
) {
  const name = getPropertiesCommandName(key);
  return {
    name,
    handler: (
      props: Record<string, unknown>,
      _state: unknown,
      ctxInfo?: unknown
    ) => {
      const runtimeProps = asRuntimeProps(props);
      const annotation = get(ctxInfo as LegacyRuntimeProps, "context.annotation");
      runtimeProps.propertiesViewOpen();
      runtimeProps.propertiesViewTabUpdate(key, undefined);
      setTimeout(() => {
        runtimeProps.propertiesViewTabUpdate(key, annotation);
      }, 0);
    }
  };
}

function createRegistryLabelToggleCommandDefinition(
  config: LabelToggleConfig
): CommandDefinition {
  return {
    id: `toggle${upperFirst(config.commandType)}Labels`,
    label: config.label ?? `${startCase(config.commandType)} Labels`,
    ui: {
      name: config.label ?? `${startCase(config.commandType)} Labels`,
      isActive: ctx =>
        Boolean(getAnnotationCommandProps(ctx).annotationLabelVisibility?.[config.plural])
    },
    isVisible: ctx => {
      const props = getAnnotationCommandProps(ctx);
      if (props.typesToOmit && props.typesToOmit[config.plural] === false) {
        return false;
      }
      return config.hidden ? !config.hidden(props) : true;
    },
    run: ctx => {
      getAnnotationCommandProps(ctx).annotationLabelVisibilityToggle?.(config.plural);
    }
  };
}

function createRegistryEditAnnotationCommandDefinition(
  key: (typeof editableAnnotationTypes)[number]
): CommandDefinition {
  return {
    id: `edit${upperFirst(key)}`,
    label: `edit${upperFirst(key)}`,
    ui: {
      name: (ctx: Parameters<CommandDefinition["run"]>[0]) =>
        getAnnotationCommandProps(ctx).readOnly
          ? `View ${upperFirst(key)} Details`
          : `Edit ${upperFirst(key)}`
    },
    run: ctx => {
      const annotation = getContextAnnotation(ctx);
      showAddOrEditAnnotationDialog({ annotation, type: key });
    }
  };
}

function createRegistryDeleteAnnotationCommandDefinition(
  key: (typeof deletableAnnotationTypes)[number]
): CommandDefinition {
  return {
    id: `delete${upperFirst(key)}`,
    label: `Delete ${upperFirst(key)}`,
    ui: {
      name: `Delete ${upperFirst(key)}`
    },
    isVisible: ctx => !Boolean(getAnnotationCommandProps(ctx).readOnly),
    run: ctx => {
      const props = getAnnotationCommandProps(ctx);
      const annotation = getContextAnnotation(ctx);
      props[`delete${upperFirst(key)}`]?.(annotation);
    }
  };
}

function createRegistryViewPropertiesCommandDefinition(
  key: (typeof propertyViewTabs)[number]
): CommandDefinition {
  const singularKey = pluralize.singular(key);
  const upperKey = upperFirst(singularKey);
  const name = getPropertiesCommandName(key);
  return {
    id: `view${upperKey}Properties`,
    label: name,
    ui: {
      name
    },
    run: ctx => {
      const props = getAnnotationCommandProps(ctx);
      const annotation = getContextAnnotation(ctx);
      props.propertiesViewOpen?.();
      props.propertiesViewTabUpdate?.(key, undefined);
      setTimeout(() => {
        props.propertiesViewTabUpdate?.(key, annotation);
      }, 0);
    }
  };
}

function createRegistryVisibilityToggleCommandDefinition(
  config: VisibilityToggleConfig,
  options: {
    id?: string;
    label?: string;
    name?: CommandDefinition["ui"] extends infer U
      ? U extends { name?: infer T }
        ? T
        : never
      : never;
    isVisible?: (ctx: Parameters<CommandDefinition["run"]>[0]) => boolean;
  } = {}
): CommandDefinition {
  const { type } = config;
  return {
    id: options.id ?? `toggle${upperFirst(type)}`,
    label: options.label ?? config.text ?? startCase(type === "cutsites" ? "Cut Sites" : type),
    ui: {
      name:
        options.name ??
        ((ctx: Parameters<CommandDefinition["run"]>[0]) =>
          getVisibilityToggleName(getAnnotationCommandProps(ctx), type, config)),
      isActive: ctx =>
        Boolean(getAnnotationCommandProps(ctx).annotationVisibility?.[type])
    },
    isVisible:
      options.isVisible ??
      (ctx => {
        const props = getAnnotationCommandProps(ctx);
        return !(
          (props.typesToOmit && props.typesToOmit[type] === false) ||
          (config.isHidden && config.isHidden(props))
        );
      }),
    isEnabled: ctx => {
      const props = getAnnotationCommandProps(ctx);
      return config.isDisabled ? config.isDisabled(props) : true;
    },
    run: ctx => {
      getAnnotationCommandProps(ctx).annotationVisibilityToggle?.(type);
    }
  };
}

function createRegistryDisplayToggleCommandDefinition(
  config: DisplayToggleConfig
): CommandDefinition {
  const { type, label, hidden, enabled } = config;
  return {
    id: `toggle${upperFirst(type)}`,
    label: typeof label === "string" ? label : `toggle${upperFirst(type)}`,
    ui: {
      name: (ctx: Parameters<CommandDefinition["run"]>[0]) => {
        const props = getAnnotationCommandProps(ctx);
        return typeof label === "function" ? label(props) : label;
      },
      isActive: ctx =>
        Boolean(getAnnotationCommandProps(ctx).annotationVisibility?.[type])
    },
    isVisible: ctx => {
      const props = getAnnotationCommandProps(ctx);
      if (props.typesToOmit && props.typesToOmit[type] === false) {
        return false;
      }
      return hidden ? !hidden(props) : true;
    },
    isEnabled: ctx => {
      const props = getAnnotationCommandProps(ctx);
      return enabled ? enabled(props) : true;
    },
    run: ctx => {
      getAnnotationCommandProps(ctx).annotationVisibilityToggle?.(type);
    }
  };
}

function createRegistryPartsWithSubmenuCommandDefinition(): CommandDefinition {
  const base = createRegistryVisibilityToggleCommandDefinition({ type: "parts" }, {
    id: "togglePartsWithSubmenu",
    label: "Parts",
    name: (ctx: Parameters<CommandDefinition["run"]>[0]) =>
      getVisibilityToggleName(getAnnotationCommandProps(ctx), "parts", {
        type: "parts"
      }),
    isVisible: ctx => {
      const props = getAnnotationCommandProps(ctx);
      return !(props.typesToOmit && props.typesToOmit["parts"] === false);
    }
  });

  return {
    ...base,
    ui: {
      ...base.ui,
      submenu: (ctx: Parameters<CommandDefinition["run"]>[0]) =>
        partsSubmenu(getAnnotationCommandProps(ctx))
    }
  };
}

export const annotationCommandRegistryDefinitions: CommandDefinition[] = [
  {
    id: "showChromQualScoresMenu",
    label: "showChromQualScoresMenu",
    isVisible: ctx => {
      const props = getAnnotationCommandProps(ctx);
      return Boolean(
        props.sequenceData?.chromatogramData &&
          props.sequenceData?.chromatogramData?.baseTraces
      );
    },
    run: () => undefined
  },
  {
    id: "limitsMenu",
    label: "Limits",
    ui: {
      name: "Limits"
    },
    isVisible: ctx => !Boolean(getAnnotationCommandProps(ctx).maxAnnotationsToDisplay),
    run: () => undefined
  },
  {
    id: "showAll",
    label: "Show All",
    ui: {
      name: "Show All"
    },
    run: ctx => {
      const props = getAnnotationCommandProps(ctx);
      annotationTypes.forEach(type => {
        if (isProtein(props) && (type === "translations" || type === "cutsites")) {
          props.annotationVisibilityHide?.(type);
          return;
        }
        props.annotationVisibilityShow?.(type);
      });
    }
  },
  {
    id: "hideAll",
    label: "Hide All",
    ui: {
      name: "Hide All"
    },
    run: ctx => {
      const props = getAnnotationCommandProps(ctx);
      annotationTypes.forEach(type => {
        props.annotationVisibilityHide?.(type);
      });
    }
  },
  ...annotationToggleConfigs
    .filter(config =>
      ![
        "sequence",
        "reverseSequence",
        "fivePrimeThreePrimeHints",
        "dnaColors"
      ].includes(config.type)
    )
    .map(config => createRegistryVisibilityToggleCommandDefinition(config)),
  createRegistryPartsWithSubmenuCommandDefinition(),
  {
    ...createRegistryVisibilityToggleCommandDefinition({ type: "aminoAcidNumbers" }, {
      id: "toggleAminoAcidNumbers_dna",
      label: "Amino Acid Numbers",
      name: "Amino Acid Numbers",
      isVisible: ctx => !isProtein(getAnnotationCommandProps(ctx))
    })
  },
  {
    ...createRegistryVisibilityToggleCommandDefinition({ type: "aminoAcidNumbers" }, {
      id: "toggleAminoAcidNumbers_protein",
      label: "Amino Acid Numbers",
      name: "Amino Acid Numbers",
      isVisible: ctx => isProtein(getAnnotationCommandProps(ctx))
    })
  },
  ...displayToggleConfigs.map(createRegistryDisplayToggleCommandDefinition),
  ...labelToggleConfigs.map(createRegistryLabelToggleCommandDefinition),
  ...editableAnnotationTypes.map(createRegistryEditAnnotationCommandDefinition),
  ...deletableAnnotationTypes.map(createRegistryDeleteAnnotationCommandDefinition),
  ...propertyViewTabs.map(createRegistryViewPropertiesCommandDefinition),
  {
    id: "showAllLabels",
    label: "showAllLabels",
    run: ctx => {
      const props = getAnnotationCommandProps(ctx);
      annotationTypes.forEach(type => {
        props.annotationLabelVisibilityShow?.(type);
      });
    }
  },
  {
    id: "hideAllLabels",
    label: "hideAllLabels",
    run: ctx => {
      const props = getAnnotationCommandProps(ctx);
      annotationTypes.forEach(type => {
        props.annotationLabelVisibilityHide?.(type);
      });
    }
  }
];
