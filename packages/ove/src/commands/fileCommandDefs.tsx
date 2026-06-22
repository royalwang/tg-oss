import * as React from "react";
import { Tag, NumericInput } from "@blueprintjs/core";
import { getSequenceDataBetweenRange } from "@teselagen/sequence-utils";
import {
  camelCase,
  forEach,
  map,
  noop,
  reduce,
  some,
  sortBy,
  startCase,
  upperFirst
} from "lodash-es";
import packageJson from "../../package.json";
import type { CommandDefinition } from "../core/types";
import type { LegacyCommandDefinitions } from "../registries/legacyCommandAdapter";
import {
  BP_EDITING_DISABLED_TOOLTIP,
  READ_ONLY_DISABLED_TOOLTIP,
  type LegacyCommandProps,
  getSequenceLength,
  hasProteinSequence,
  hasSequence,
  isProteinSequence,
  isReadOnlyMode
} from "./legacyCommandProps";

type AnnotationType = "feature" | "part" | "primer";
type AnnotationPluralType = "features" | "parts" | "primers";
type LegacyAnnotation = {
  id?: string;
  name?: string;
  start?: number;
  end?: number;
  type?: string;
};
type AnnotationCollection =
  | LegacyAnnotation[]
  | Record<string, LegacyAnnotation>
  | undefined;
type LengthFilterState = {
  enabled?: boolean;
  min?: number;
  max?: number;
};
type SequenceExportFormat =
  | "genpept"
  | "genbank"
  | "fasta"
  | "teselagenJson";

type FileSequenceData = NonNullable<LegacyCommandProps["sequenceData"]> & {
  name?: string;
  size?: number;
  proteinSize?: number;
  stateTrackingId?: string;
  features?: AnnotationCollection;
  parts?: AnnotationCollection;
  primers?: AnnotationCollection;
};

type FeatureTypeMenuEntry = {
  count: number;
  checked: boolean;
  shouldDismissPopover: boolean;
  onClick: () => void;
  text?: React.ReactNode;
};

type IndividualAnnotationMenuEntry = {
  checked: boolean;
  shouldDismissPopover: boolean;
  onClick: () => void;
  text?: React.ReactNode;
};

type RenameHandler = (newName: string, props: LegacyRuntimeProps) => void;
type DuplicateHandler = (
  sequenceData: FileSequenceData,
  props: LegacyRuntimeProps,
  editorState?: unknown,
  contextInfo?: unknown
) => void;
type AutoAnnotateHandler = (
  props: LegacyRuntimeProps
) => Promise<Record<string, unknown>> | Record<string, unknown>;

type LegacyRuntimeProps = LegacyCommandProps & {
  sequenceLength: number;
  readOnly?: boolean;
  disableBpEditing?: boolean;
  disableSetReadOnly?: boolean;
  hideSingleImport?: boolean;
  alwaysAllowSave?: boolean;
  lastSavedId?: string;
  editorName?: string;
  allPartTags?: unknown;
  onSave?: unknown;
  onNew?: (
    props: LegacyRuntimeProps,
    editorState?: unknown,
    contextInfo?: unknown
  ) => void;
  onRename?: RenameHandler;
  onSaveAs?: boolean;
  onDelete?: (sequenceData: FileSequenceData) => void;
  onDuplicate?: DuplicateHandler;
  toggleReadOnlyMode?: boolean;
  handleSave?: (options?: { isSaveAs?: boolean }) => void;
  importSequenceFromFile: (file: File | undefined) => void;
  exportSequenceToFile: (
    format: SequenceExportFormat,
    options?: Record<string, unknown>
  ) => void;
  sequenceNameUpdate: (nextName: string) => void;
  updateSequenceData: (nextSequenceData: FileSequenceData) => void;
  propertiesViewOpen: () => void;
  toggleViewVersionHistory: () => void;
  getVersionList?: unknown;
  getSequenceAtVersion?: unknown;
  getAcceptedInsertChars?: unknown;
  onConfigureFeatureTypesClick?: () => void;
  hideFeatureTypes: (types: string[]) => void;
  showFeatureTypes: (types: string[]) => void;
  resetFeatureTypesToHide: () => void;
  hideFeatureIndividual: (ids: string[]) => void;
  showFeatureIndividual: (ids: string[]) => void;
  resetFeatureIndividualToHide: () => void;
  hidePartIndividual: (ids: string[]) => void;
  showPartIndividual: (ids: string[]) => void;
  resetPartIndividualToHide: () => void;
  hidePrimerIndividual: (ids: string[]) => void;
  showPrimerIndividual: (ids: string[]) => void;
  resetPrimerIndividualToHide: () => void;
  updateFeatureLengthsToHide: (nextState: LengthFilterState) => void;
  updatePartLengthsToHide: (nextState: LengthFilterState) => void;
  updatePrimerLengthsToHide: (nextState: LengthFilterState) => void;
  toggleFeatureLengthsToHide: () => void;
  togglePartLengthsToHide: () => void;
  togglePrimerLengthsToHide: () => void;
  autoAnnotateParts?: AutoAnnotateHandler;
  autoAnnotateFeatures?: AutoAnnotateHandler;
  autoAnnotatePrimers?: AutoAnnotateHandler;
  sequenceData: FileSequenceData;
  annotationVisibility: {
    featureTypesToHide: Record<string, boolean>;
    featureIndividualToHide: Record<string, boolean>;
    partIndividualToHide: Record<string, boolean>;
    primerIndividualToHide: Record<string, boolean>;
  };
  featureLengthsToHide: LengthFilterState;
  partLengthsToHide: LengthFilterState;
  primerLengthsToHide: LengthFilterState;
};

const { showDialog } = require("../GlobalDialogUtils");
const { handleReadOnlyChange } = require("../ToolBar/editTool");
const pluralize = require("pluralize");
const showFileDialog = require("../utils/showFileDialog").default;
const { PartTagSearch } = require("../helperComponents/partTagSearch");

const isProtein = isProteinSequence;
const readOnlyDisabledTooltip = READ_ONLY_DISABLED_TOOLTIP;
const bpEditingDisabledTooltip = BP_EDITING_DISABLED_TOOLTIP;
const partsPrimersFeatures = ["Parts", "Features", "Primers"];
const annotationPluralByType: Record<AnnotationType, AnnotationPluralType> = {
  feature: "features",
  part: "parts",
  primer: "primers"
};

function asRuntimeProps(props: Record<string, unknown> | unknown): LegacyRuntimeProps {
  return props as unknown as LegacyRuntimeProps;
}

function getFileCommandProps(ctx: Parameters<CommandDefinition["run"]>[0]) {
  return asRuntimeProps(ctx.legacy?.props ?? {});
}

function getLengthFilterState(
  props: LegacyRuntimeProps,
  type: AnnotationType
): LengthFilterState {
  if (type === "feature") return props.featureLengthsToHide;
  if (type === "part") return props.partLengthsToHide;
  return props.primerLengthsToHide;
}

function updateLengthFilterState(
  props: LegacyRuntimeProps,
  type: AnnotationType,
  nextState: LengthFilterState
) {
  if (type === "feature") return props.updateFeatureLengthsToHide(nextState);
  if (type === "part") return props.updatePartLengthsToHide(nextState);
  return props.updatePrimerLengthsToHide(nextState);
}

function toggleLengthFilterState(props: LegacyRuntimeProps, type: AnnotationType) {
  if (type === "feature") return props.toggleFeatureLengthsToHide();
  if (type === "part") return props.togglePartLengthsToHide();
  return props.togglePrimerLengthsToHide();
}

function getAnnotationCollection(
  props: LegacyRuntimeProps,
  type: AnnotationType
): AnnotationCollection {
  return props.sequenceData[annotationPluralByType[type]];
}

function getIndividualToHideMap(
  props: LegacyRuntimeProps,
  type: AnnotationType
): Record<string, boolean> {
  if (type === "feature") return props.annotationVisibility.featureIndividualToHide;
  if (type === "part") return props.annotationVisibility.partIndividualToHide;
  return props.annotationVisibility.primerIndividualToHide;
}

function hideAnnotationIndividuals(
  props: LegacyRuntimeProps,
  type: AnnotationType,
  ids: string[]
) {
  if (type === "feature") return props.hideFeatureIndividual(ids);
  if (type === "part") return props.hidePartIndividual(ids);
  return props.hidePrimerIndividual(ids);
}

function showAnnotationIndividuals(
  props: LegacyRuntimeProps,
  type: AnnotationType,
  ids: string[]
) {
  if (type === "feature") return props.showFeatureIndividual(ids);
  if (type === "part") return props.showPartIndividual(ids);
  return props.showPrimerIndividual(ids);
}

function resetAnnotationIndividuals(props: LegacyRuntimeProps, type: AnnotationType) {
  if (type === "feature") return props.resetFeatureIndividualToHide();
  if (type === "part") return props.resetPartIndividualToHide();
  return props.resetPrimerIndividualToHide();
}

function getAutoAnnotateHandler(
  props: LegacyRuntimeProps,
  type: string
): AutoAnnotateHandler | undefined {
  if (type === "Parts") return props.autoAnnotateParts;
  if (type === "Features") return props.autoAnnotateFeatures;
  return props.autoAnnotatePrimers;
}

function getFeatureTypeAnnotations(props: LegacyRuntimeProps) {
  return props.sequenceData.features;
}

function getFeatureTypeMenuLabel(props: unknown) {
  const runtimeProps = asRuntimeProps(props);
  const total = Object.keys(
    reduce(
      getFeatureTypeAnnotations(runtimeProps),
      (acc: Record<string, boolean>, feat: LegacyAnnotation) => {
        if (feat.type) acc[feat.type] = true;
        return acc;
      },
      {}
    )
  ).length;
  const toHideCount = Object.keys(runtimeProps.annotationVisibility.featureTypesToHide)
    .length;

  return (
    <span>
      Filter By Type &nbsp;
      <Tag className="tg-smallTag" round style={{ marginLeft: 4 }}>
        {total - toHideCount}/{total}
      </Tag>
    </span>
  );
}

function getFeatureTypeMenuItems(props: unknown) {
  const runtimeProps = asRuntimeProps(props);
  const types: Record<string, FeatureTypeMenuEntry> = {};
  forEach(getFeatureTypeAnnotations(runtimeProps), (feat: LegacyAnnotation) => {
    if (!feat.type) return;
    const checked = !runtimeProps.annotationVisibility.featureTypesToHide[feat.type];
    if (types[feat.type]) {
      types[feat.type].count++;
    } else {
      types[feat.type] = {
        count: 1,
        shouldDismissPopover: false,
        onClick: () =>
          checked
            ? runtimeProps.hideFeatureTypes([feat.type!])
            : runtimeProps.showFeatureTypes([feat.type!]),
        checked
      };
    }
    types[feat.type].text = (
      <span>
        {feat.type} &nbsp;
        <Tag className="tg-smallTag" round style={{ marginLeft: 4 }}>
          {types[feat.type].count}
        </Tag>
      </span>
    );
  });

  const typeMenu = map(types);
  return [
    {
      text: "Uncheck All",
      onClick: () => runtimeProps.hideFeatureTypes(Object.keys(types)),
      shouldDismissPopover: false
    },
    {
      text: "Check All",
      onClick: () => runtimeProps.resetFeatureTypesToHide(),
      shouldDismissPopover: false
    },
    "--",
    ...(typeMenu.length
      ? typeMenu
      : [{ text: "No Features To Filter", disabled: true }])
  ];
}

function getAutoAnnotatedSequenceData(
  props: LegacyRuntimeProps,
  type: string,
  toAdd: Record<string, unknown>
): FileSequenceData {
  const lowerType = type.toLowerCase() as keyof FileSequenceData;
  const currentValue = props.sequenceData[lowerType];
  const nextValue =
    currentValue && typeof currentValue === "object"
      ? { ...(currentValue as Record<string, unknown>), ...toAdd }
      : toAdd;

  return {
    ...props.sequenceData,
    [lowerType]: nextValue
  } as FileSequenceData;
}

function getFilterByLengthCmd(type: string): LegacyCommandDefinitions[string] {
  const annotationType = type as AnnotationType;
  return {
    name: props => {
      const runtimeProps = asRuntimeProps(props);
      const lengthFilterState = getLengthFilterState(runtimeProps, annotationType);
      return (
        <div data-test={`filter-${type}-length`}>
          <div style={{ paddingBottom: 5 }}>
            Filter {upperFirst(type)}s by Length
          </div>
          <div style={{ display: "flex" }}>
            <NumericInput
              onValueChange={function (valueAsNumber: number) {
                const minimumFilterLength = parseInt(String(valueAsNumber), 10);
                if (!(minimumFilterLength > -1)) return;
                if (minimumFilterLength > runtimeProps.sequenceLength) return;
                updateLengthFilterState(runtimeProps, annotationType, {
                  enabled: true,
                  min: minimumFilterLength
                });
              }}
              value={lengthFilterState.min}
              min={0}
              fill={true}
              clampValueOnBlur={true}
              data-test={`min-${type}-length`}
            />
            <NumericInput
              onValueChange={function (valueAsNumber: number) {
                const maximumFilterLength = parseInt(String(valueAsNumber), 10);
                if (!(maximumFilterLength > -1)) return;
                updateLengthFilterState(runtimeProps, annotationType, {
                  enabled: true,
                  max: maximumFilterLength
                });
              }}
              value={lengthFilterState.max}
              min={0}
              fill={true}
              clampValueOnBlur={true}
              data-test={`max-${type}-length`}
            />
          </div>
        </div>
      );
    },
    isActive: props =>
      Boolean(getLengthFilterState(asRuntimeProps(props), annotationType).enabled),
    handler: props => {
      toggleLengthFilterState(asRuntimeProps(props), annotationType);
    }
  };
}

function getFilterIndividualCmd(type: string): LegacyCommandDefinitions[string] {
  const upperType = startCase(type);
  const annotationType = type as AnnotationType;
  return {
    isHidden: props => {
      const runtimeProps = asRuntimeProps(props);
      const total = Object.keys(
        reduce(
          getAnnotationCollection(runtimeProps, annotationType),
          (acc: Record<string, boolean>, feat: LegacyAnnotation) => {
            if (feat.id) acc[feat.id] = true;
            return acc;
          },
          {}
        )
      ).length;
      return total > 500;
    },
    name: props => {
      const runtimeProps = asRuntimeProps(props);
      const total = Object.keys(
        reduce(
          getAnnotationCollection(runtimeProps, annotationType),
          (acc: Record<string, boolean>, feat: LegacyAnnotation) => {
            if (feat.id) acc[feat.id] = true;
            return acc;
          },
          {}
        )
      ).length;
      const toHideCount = Object.keys(
        getIndividualToHideMap(runtimeProps, annotationType)
      ).length;
      return (
        <span>
          Filter Individually &nbsp;
          <Tag className="tg-smallTag" round style={{ marginLeft: 4 }}>
            {total - toHideCount}/{total}
          </Tag>
        </span>
      );
    },
    submenu: (props: Record<string, unknown>) => {
      const runtimeProps = asRuntimeProps(props);
      const individualAnns: Record<string, IndividualAnnotationMenuEntry> = {};
      forEach(
        sortBy(
          getAnnotationCollection(runtimeProps, annotationType),
          ({ start }: LegacyAnnotation) => (start ?? 0) + 1
        ),
        (ann: LegacyAnnotation) => {
          if (!ann.id) return;
          const checked = !getIndividualToHideMap(runtimeProps, annotationType)[ann.id];
          if (individualAnns[ann.id]) {
            console.error("ann.id:", ann.id);
            console.error("we should not be here!");
          } else {
            individualAnns[ann.id] = {
              shouldDismissPopover: false,
              onClick: () =>
                checked
                  ? hideAnnotationIndividuals(runtimeProps, annotationType, [ann.id!])
                  : showAnnotationIndividuals(runtimeProps, annotationType, [ann.id!]),
              checked
            };
          }
          individualAnns[ann.id].text = (
            <span style={{ display: "flex", justifyContent: "space-between" }}>
              {ann.name} &nbsp;{" "}
              <span style={{ fontSize: 10 }}>
                ({(ann.start ?? 0) + 1}-{(ann.end ?? 0) + 1})
              </span>
            </span>
          );
        }
      );
      const menu = map(individualAnns);
      return [
        {
          text: "Uncheck All",
          onClick: () =>
            hideAnnotationIndividuals(runtimeProps, annotationType, Object.keys(individualAnns)),
          shouldDismissPopover: false
        },
        {
          text: "Check All",
          onClick: () => resetAnnotationIndividuals(runtimeProps, annotationType),
          shouldDismissPopover: false
        },
        "--",
        ...(menu.length
          ? menu
          : [
              {
                text: `No ${upperType}s To Filter`,
                disabled: true
              }
            ])
      ];
    }
  };
}

function getFilterByLengthCommandDefinition(type: string): CommandDefinition {
  const legacyCommand = getFilterByLengthCmd(type);
  return {
    id: `filter${upperFirst(type)}LengthsCmd`,
    label: `Filter ${upperFirst(type)}s by Length`,
    ui: {
      name: (ctx: Parameters<CommandDefinition["run"]>[0]) =>
        typeof legacyCommand.name === "function"
          ? legacyCommand.name(getFileCommandProps(ctx) as unknown as Record<string, unknown>)
          : legacyCommand.name,
      isActive: ctx =>
        Boolean(getLengthFilterState(getFileCommandProps(ctx), type as AnnotationType).enabled)
    },
    run: ctx => {
      toggleLengthFilterState(getFileCommandProps(ctx), type as AnnotationType);
    }
  };
}

function getFilterIndividualCommandDefinition(type: string): CommandDefinition {
  const legacyCommand = getFilterIndividualCmd(type);
  return {
    id:
      type === "feature"
        ? "featureFilterIndividualCmd"
        : type === "part"
          ? "partFilterIndividualCmd"
          : "primerFilterIndividualCmd",
    label: `Filter ${startCase(type)}s Individually`,
    ui: {
      name: (ctx: Parameters<CommandDefinition["run"]>[0]) =>
        typeof legacyCommand.name === "function"
          ? legacyCommand.name(getFileCommandProps(ctx) as unknown as Record<string, unknown>)
          : legacyCommand.name,
      submenu: (ctx: Parameters<CommandDefinition["run"]>[0]) =>
        typeof legacyCommand.submenu === "function"
          ? legacyCommand.submenu(
              getFileCommandProps(ctx) as unknown as Record<string, unknown>
            )
          : legacyCommand.submenu
    },
    isVisible: ctx =>
      !Boolean(
        typeof legacyCommand.isHidden === "function" &&
          legacyCommand.isHidden(
            getFileCommandProps(ctx) as unknown as Record<string, unknown>
          )
      ),
    run: () => undefined
  };
}

function getRemoveDuplicatesCommandDefinition(type: string): CommandDefinition {
  return {
    id: `showRemoveDuplicatesDialog${type}`,
    label: `Remove Duplicate ${startCase(type)}`,
    ui: {
      name: `Remove Duplicate ${startCase(type)}`
    },
    isEnabled: ctx => !Boolean(getFileCommandProps(ctx).readOnly),
    run: ctx => {
      const props = getFileCommandProps(ctx);
      showDialog({
        dialogType: "RemoveDuplicates",
        props: {
          type: camelCase(type),
          editorName: props.editorName,
          dialogProps: {
            title: `Remove Duplicate ${type}`
          }
        }
      });
    }
  };
}

function getAutoAnnotateCommandDefinition(type: string): CommandDefinition {
  return {
    id: `autoAnnotate${type}`,
    label: `Auto Annotate ${type}`,
    ui: {
      name: `Auto Annotate ${type}`
    },
    isVisible: ctx => Boolean(getAutoAnnotateHandler(getFileCommandProps(ctx), type)),
    isEnabled: ctx => !Boolean(getFileCommandProps(ctx).readOnly),
    run: ctx => {
      const props = getFileCommandProps(ctx);
      const handler = getAutoAnnotateHandler(props, type);
      if (!handler) {
        console.warn("we shouldn't be here..");
        return;
      }

      return Promise.resolve(handler(props)).then(toAdd => {
        props.updateSequenceData(getAutoAnnotatedSequenceData(props, type, toAdd));
      });
    }
  };
}

export const fileCommandDefs: LegacyCommandDefinitions = {
  newSequence: {
    isHidden: props => !asRuntimeProps(props).onNew,
    handler: (props, ...rest) => asRuntimeProps(props).onNew?.(asRuntimeProps(props), ...rest)
  },
  renameSequence: {
    isHidden: props => Boolean(asRuntimeProps(props).readOnly),
    isDisabled: props => isReadOnlyMode(props) && readOnlyDisabledTooltip,
    handler: props => {
      const runtimeProps = asRuntimeProps(props);
      showDialog({
        dialogType: "RenameSequenceDialog",
        props: {
          initialValues: { newName: runtimeProps.sequenceData.name },
          onSubmit: (values: { newName: string }) => {
            runtimeProps.sequenceNameUpdate(values.newName);
            runtimeProps.onRename &&
              runtimeProps.onRename(values.newName, runtimeProps);
          }
        }
      });
    }
  },
  saveSequence: {
    name: "Save",
    isDisabled: props => {
      const runtimeProps = asRuntimeProps(props);
      return runtimeProps.alwaysAllowSave
        ? false
        : (isReadOnlyMode(props) && readOnlyDisabledTooltip) ||
            !runtimeProps.sequenceData ||
            runtimeProps.sequenceData.stateTrackingId === "initialLoadId" ||
            runtimeProps.sequenceData.stateTrackingId === runtimeProps.lastSavedId;
    },
    isHidden: props => {
      const runtimeProps = asRuntimeProps(props);
      return runtimeProps.readOnly || !runtimeProps.handleSave;
    },
    handler: props => asRuntimeProps(props).handleSave?.(),
    hotkey: "mod+s"
  },
  saveSequenceAs: {
    name: "Save As",
    isHidden: props => !asRuntimeProps(props).onSaveAs,
    handler: props => asRuntimeProps(props).handleSave?.({ isSaveAs: true }),
    hotkey: "mod+shift+s"
  },
  toolsCmd: {
    handler: noop,
    isHidden: isProtein
  },
  deleteSequence: {
    isDisabled: props => {
      const runtimeProps = asRuntimeProps(props);
      return (
        (runtimeProps.disableBpEditing && bpEditingDisabledTooltip) ||
        (isReadOnlyMode(props) && readOnlyDisabledTooltip) ||
        !runtimeProps.onDelete
      );
    },
    isHidden: props => !asRuntimeProps(props).onDelete,
    handler: props => {
      const runtimeProps = asRuntimeProps(props);
      runtimeProps.onDelete?.(runtimeProps.sequenceData);
    }
  },
  duplicateSequence: {
    isDisabled: props => !asRuntimeProps(props).onDuplicate,
    isHidden: props => !asRuntimeProps(props).onDuplicate,
    handler: (props, ...rest) => {
      const runtimeProps = asRuntimeProps(props);
      runtimeProps.onDuplicate?.(runtimeProps.sequenceData, runtimeProps, ...rest);
    },
    hotkey: "alt+shift+d"
  },
  toggleReadOnlyMode: {
    toggle: [],
    isDisabled: props => {
      const runtimeProps = asRuntimeProps(props);
      return runtimeProps.disableSetReadOnly || !runtimeProps.onSave;
    },
    isHidden: props => !asRuntimeProps(props).toggleReadOnlyMode,
    isActive: props => Boolean(asRuntimeProps(props).readOnly),
    handler: props => handleReadOnlyChange(!asRuntimeProps(props).readOnly, props)
  },
  importSequence: {
    isHidden: props => Boolean(asRuntimeProps(props).hideSingleImport),
    isDisabled: props => Boolean(asRuntimeProps(props).readOnly),
    handler: props => {
      const runtimeProps = asRuntimeProps(props);
      showFileDialog({
        multiple: false,
        onSelect: (files: File[]) => {
          runtimeProps.importSequenceFromFile(files[0]);
        }
      });
    }
  },
  filterPartsByTagCmd: {
    isHidden: props => !asRuntimeProps(props).allPartTags,
    name: "Search Parts By Tag",
    component: (props: Record<string, unknown>) => () => {
      const runtimeProps = asRuntimeProps(props);
      return (
        <div
          className="bp3-menu-item"
          style={{
            padding: 3,
            paddingLeft: 30
          }}
          data-test="filter-parts-by-tag"
        >
          <PartTagSearch dontAutoOpen {...runtimeProps}></PartTagSearch>
        </div>
      );
    },
    handler: noop
  },
  filterFeatureLengthsCmd: getFilterByLengthCmd("feature"),
  filterPartLengthsCmd: getFilterByLengthCmd("part"),
  filterPrimerLengthsCmd: getFilterByLengthCmd("primer"),
  featureTypesCmd: {
    name: getFeatureTypeMenuLabel,
    submenu: getFeatureTypeMenuItems
  },
  featureFilterIndividualCmd: getFilterIndividualCmd("feature"),
  partFilterIndividualCmd: getFilterIndividualCmd("part"),
  primerFilterIndividualCmd: getFilterIndividualCmd("primer"),
  exportSequenceAsGenbank: {
    name: props =>
      isProtein(props) ? "Download GenPept File" : "Download Genbank File",
    handler: props =>
      asRuntimeProps(props).exportSequenceToFile(
        isProtein(props) ? "genpept" : "genbank"
      )
  },
  exportDNASequenceAsFasta: {
    name: props => `Download ${isProtein(props) ? "DNA " : ""}FASTA File`,
    isHidden: props => !hasSequence(props),
    handler: props => {
      const runtimeProps = asRuntimeProps(props);
      runtimeProps.exportSequenceToFile("fasta", {
        sequence: runtimeProps.sequenceData.sequence,
        size: runtimeProps.sequenceData.size
      });
    }
  },
  exportProteinSequenceAsFasta: {
    name: "Download AA FASTA File",
    isHidden: props => !hasProteinSequence(props),
    handler: props => {
      const runtimeProps = asRuntimeProps(props);
      runtimeProps.exportSequenceToFile("fasta", {
        sequence: runtimeProps.sequenceData.proteinSequence,
        size: runtimeProps.sequenceData.proteinSize
      });
    }
  },
  exportSequenceAsTeselagenJson: {
    name: "Download Teselagen JSON File",
    handler: props => {
      const runtimeProps = asRuntimeProps(props);
      runtimeProps.exportSequenceToFile("teselagenJson", {
        getAcceptedInsertChars: runtimeProps.getAcceptedInsertChars
      });
    }
  },
  viewProperties: {
    handler: props => asRuntimeProps(props).propertiesViewOpen()
  },
  viewRevisionHistory: {
    handler: props => asRuntimeProps(props).toggleViewVersionHistory(),
    isHidden: props => {
      const runtimeProps = asRuntimeProps(props);
      return !runtimeProps.getVersionList || !runtimeProps.getSequenceAtVersion;
    }
  },
  print: {
    hotkeyProps: { preventDefault: true },
    handler: props =>
      showDialog({
        dialogType: "PrintDialog",
        props
      }),
    hotkey: "mod+p"
  },
  ...partsPrimersFeatures.reduce<LegacyCommandDefinitions>((acc, type) => {
    acc[`showRemoveDuplicatesDialog${type}`] = {
      name: `Remove Duplicate ${startCase(type)}`,
      isDisabled: props => Boolean(asRuntimeProps(props).readOnly),
      handler: props =>
        showDialog({
          dialogType: "RemoveDuplicates",
          props: {
            type: camelCase(type),
            editorName: asRuntimeProps(props).editorName,
            dialogProps: {
              title: `Remove Duplicate ${type}`
            }
          }
        })
    };
    return acc;
  }, {}),
  autoAnnotateHolder: {
    isHidden: props =>
      !some(
        partsPrimersFeatures,
        (type: string) => getAutoAnnotateHandler(asRuntimeProps(props), type)
      )
  },
  onConfigureFeatureTypesClick: {
    name: "Configure Feature Types",
    handler: p => asRuntimeProps(p).onConfigureFeatureTypesClick?.(),
    isHidden: props => !asRuntimeProps(props).onConfigureFeatureTypesClick
  },
  ...partsPrimersFeatures.reduce<LegacyCommandDefinitions>((acc, type) => {
    const handlerName = `autoAnnotate${type}`;
    acc[handlerName] = {
      name: `Auto Annotate ${type}`,
      isDisabled: props => Boolean(asRuntimeProps(props).readOnly),
      isHidden: props => !getAutoAnnotateHandler(asRuntimeProps(props), type),
      handler: props => {
        const runtimeProps = asRuntimeProps(props);
        const handler = getAutoAnnotateHandler(runtimeProps, type);
        if (!handler) {
          console.warn("we shouldn't be here..");
          return;
        }

        return Promise.resolve(handler(runtimeProps)).then(toAdd => {
          runtimeProps.updateSequenceData(
            getAutoAnnotatedSequenceData(runtimeProps, type, toAdd)
          );
        });
      }
    };
    return acc;
  }, {})
};

export const fileCommandRegistryDefinitions: CommandDefinition[] = [
  {
    id: "toolsCmd",
    label: "Tools",
    ui: {
      name: "Tools"
    },
    isVisible: ctx => !isProtein(getFileCommandProps(ctx)),
    run: () => {}
  },
  {
    id: "filterPartsByTagCmd",
    label: "Search Parts By Tag",
    ui: {
      name: "Search Parts By Tag",
      component: (ctx: Parameters<CommandDefinition["run"]>[0]) => {
        const props = getFileCommandProps(ctx);
        return () => (
          <div
            className="bp3-menu-item"
            style={{
              padding: 3,
              paddingLeft: 30
            }}
            data-test="filter-parts-by-tag"
          >
            <PartTagSearch dontAutoOpen {...props}></PartTagSearch>
          </div>
        );
      }
    },
    isVisible: ctx => Boolean(getFileCommandProps(ctx).allPartTags),
    run: () => undefined
  },
  {
    id: "featureTypesCmd",
    label: "Filter By Type",
    ui: {
      name: (ctx: Parameters<CommandDefinition["run"]>[0]) =>
        getFeatureTypeMenuLabel(getFileCommandProps(ctx)),
      submenu: (ctx: Parameters<CommandDefinition["run"]>[0]) =>
        getFeatureTypeMenuItems(getFileCommandProps(ctx))
    },
    run: () => undefined
  },
  {
    id: "exportSequenceAsGenbank",
    label: "Download Genbank File",
    ui: {
      name: (ctx: Parameters<CommandDefinition["run"]>[0]) =>
        isProtein(getFileCommandProps(ctx))
          ? "Download GenPept File"
          : "Download Genbank File"
    },
    run: ctx => {
      const props = getFileCommandProps(ctx);
      props.exportSequenceToFile?.(isProtein(props) ? "genpept" : "genbank");
    }
  },
  {
    id: "exportDNASequenceAsFasta",
    label: "Download FASTA File",
    ui: {
      name: (ctx: Parameters<CommandDefinition["run"]>[0]) =>
        `Download ${isProtein(getFileCommandProps(ctx)) ? "DNA " : ""}FASTA File`
    },
    isVisible: ctx => hasSequence(getFileCommandProps(ctx)),
    run: ctx => {
      const runtimeProps = getFileCommandProps(ctx);
      runtimeProps.exportSequenceToFile?.("fasta", {
        sequence: runtimeProps.sequenceData.sequence,
        size: runtimeProps.sequenceData.size
      });
    }
  },
  {
    id: "exportProteinSequenceAsFasta",
    label: "Download AA FASTA File",
    ui: {
      name: "Download AA FASTA File"
    },
    isVisible: ctx => hasProteinSequence(getFileCommandProps(ctx)),
    run: ctx => {
      const runtimeProps = getFileCommandProps(ctx);
      runtimeProps.exportSequenceToFile?.("fasta", {
        sequence: runtimeProps.sequenceData.proteinSequence,
        size: runtimeProps.sequenceData.proteinSize
      });
    }
  },
  {
    id: "exportSequenceAsTeselagenJson",
    label: "Download Teselagen JSON File",
    ui: {
      name: "Download Teselagen JSON File"
    },
    run: ctx => {
      const props = getFileCommandProps(ctx);
      props.exportSequenceToFile?.("teselagenJson", {
        getAcceptedInsertChars: props.getAcceptedInsertChars
      });
    }
  },
  {
    id: "viewProperties",
    label: "viewProperties",
    run: ctx => {
      getFileCommandProps(ctx).propertiesViewOpen?.();
    }
  },
  {
    id: "viewRevisionHistory",
    label: "viewRevisionHistory",
    isVisible: ctx => {
      const props = getFileCommandProps(ctx);
      return Boolean(props.getVersionList && props.getSequenceAtVersion);
    },
    run: ctx => {
      getFileCommandProps(ctx).toggleViewVersionHistory?.();
    }
  },
  {
    id: "print",
    label: "print",
    hotkeys: ["mod+p"],
    ui: {
      hotkeyProps: { preventDefault: true }
    },
    run: ctx =>
      showDialog({
        dialogType: "PrintDialog",
        props: getFileCommandProps(ctx)
      })
  },
  {
    id: "autoAnnotateHolder",
    label: "Auto Annotate",
    isVisible: ctx => {
      const props = getFileCommandProps(ctx);
      return some(partsPrimersFeatures, (type: string) =>
        getAutoAnnotateHandler(props, type)
      );
    },
    run: () => undefined
  },
  {
    id: "onConfigureFeatureTypesClick",
    label: "Configure Feature Types",
    ui: {
      name: "Configure Feature Types"
    },
    isVisible: ctx => Boolean(getFileCommandProps(ctx).onConfigureFeatureTypesClick),
    run: ctx => {
      getFileCommandProps(ctx).onConfigureFeatureTypesClick?.();
    }
  },
  {
    id: "newSequence",
    label: "newSequence",
    isVisible: ctx => Boolean(getFileCommandProps(ctx).onNew),
    run: ctx => {
      const props = getFileCommandProps(ctx);
      props.onNew?.(props, ctx.legacy?.editorState, ctx.legacy?.contextInfo);
    }
  },
  {
    id: "renameSequence",
    label: "renameSequence",
    isVisible: ctx => !Boolean(getFileCommandProps(ctx).readOnly),
    isEnabled: ctx => !isReadOnlyMode(getFileCommandProps(ctx)) || readOnlyDisabledTooltip,
    run: ctx => {
      const runtimeProps = getFileCommandProps(ctx);
      showDialog({
        dialogType: "RenameSequenceDialog",
        props: {
          initialValues: { newName: runtimeProps.sequenceData.name },
          onSubmit: (values: { newName: string }) => {
            runtimeProps.sequenceNameUpdate(values.newName);
            runtimeProps.onRename?.(values.newName, runtimeProps);
          }
        }
      });
    }
  },
  {
    id: "saveSequence",
    label: "Save",
    hotkeys: ["mod+s"],
    ui: {
      name: "Save"
    },
    isVisible: ctx => {
      const runtimeProps = getFileCommandProps(ctx);
      return !runtimeProps.readOnly && Boolean(runtimeProps.handleSave);
    },
    isEnabled: ctx => {
      const runtimeProps = getFileCommandProps(ctx);
      if (runtimeProps.alwaysAllowSave) return true;
      if (isReadOnlyMode(runtimeProps)) return readOnlyDisabledTooltip;
      if (!runtimeProps.sequenceData) return false;
      if (runtimeProps.sequenceData.stateTrackingId === "initialLoadId") {
        return false;
      }
      if (runtimeProps.sequenceData.stateTrackingId === runtimeProps.lastSavedId) {
        return false;
      }
      return true;
    },
    run: ctx => {
      getFileCommandProps(ctx).handleSave?.();
    }
  },
  {
    id: "saveSequenceAs",
    label: "Save As",
    hotkeys: ["mod+shift+s"],
    ui: {
      name: "Save As"
    },
    isVisible: ctx => Boolean(getFileCommandProps(ctx).onSaveAs),
    run: ctx => {
      getFileCommandProps(ctx).handleSave?.({ isSaveAs: true });
    }
  },
  {
    id: "deleteSequence",
    label: "deleteSequence",
    isVisible: ctx => Boolean(getFileCommandProps(ctx).onDelete),
    isEnabled: ctx => {
      const runtimeProps = getFileCommandProps(ctx);
      if (runtimeProps.disableBpEditing) return bpEditingDisabledTooltip;
      if (isReadOnlyMode(runtimeProps)) return readOnlyDisabledTooltip;
      return Boolean(runtimeProps.onDelete);
    },
    run: ctx => {
      const props = getFileCommandProps(ctx);
      props.onDelete?.(props.sequenceData);
    }
  },
  {
    id: "duplicateSequence",
    label: "duplicateSequence",
    hotkeys: ["alt+shift+d"],
    isVisible: ctx => Boolean(getFileCommandProps(ctx).onDuplicate),
    isEnabled: ctx => Boolean(getFileCommandProps(ctx).onDuplicate),
    run: ctx => {
      const props = getFileCommandProps(ctx);
      props.onDuplicate?.(
        props.sequenceData,
        props,
        ctx.legacy?.editorState,
        ctx.legacy?.contextInfo
      );
    }
  },
  {
    id: "toggleReadOnlyMode",
    label: "toggleReadOnlyMode",
    isVisible: ctx => Boolean(getFileCommandProps(ctx).toggleReadOnlyMode),
    isEnabled: ctx => {
      const runtimeProps = getFileCommandProps(ctx);
      return !(runtimeProps.disableSetReadOnly || !runtimeProps.onSave);
    },
    ui: {
      isActive: ctx => Boolean(getFileCommandProps(ctx).readOnly)
    },
    run: ctx => {
      const props = getFileCommandProps(ctx);
      handleReadOnlyChange(!props.readOnly, props);
    }
  },
  {
    id: "importSequence",
    label: "importSequence",
    isVisible: ctx => !Boolean(getFileCommandProps(ctx).hideSingleImport),
    isEnabled: ctx => !Boolean(getFileCommandProps(ctx).readOnly),
    run: ctx => {
      const runtimeProps = getFileCommandProps(ctx);
      showFileDialog({
        multiple: false,
        onSelect: (files: File[]) => {
          runtimeProps.importSequenceFromFile(files[0]);
        }
      });
    }
  },
  ...["feature", "part", "primer"].map(getFilterByLengthCommandDefinition),
  ...["feature", "part", "primer"].map(getFilterIndividualCommandDefinition),
  ...partsPrimersFeatures.map(getRemoveDuplicatesCommandDefinition),
  ...partsPrimersFeatures.map(getAutoAnnotateCommandDefinition)
];
