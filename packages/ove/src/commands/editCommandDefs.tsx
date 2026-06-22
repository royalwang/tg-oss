import * as React from "react";
import { Classes, Slider } from "@blueprintjs/core";
import {
  convertRangeTo0Based,
  getSequenceWithinRange
} from "@teselagen/range-utils";
import classnames from "classnames";
import { showConfirmationDialog } from "@teselagen/ui";
import {
  adjustBpsToReplaceOrInsert,
  getSequenceDataBetweenRange
} from "@teselagen/sequence-utils";
import { get, startCase, upperFirst } from "lodash-es";

import { defaultCopyOptions } from "../redux/copyOptions";
import packageJson from "../../package.json";
import type { CommandDefinition } from "../core/types";
import {
  BP_EDITING_DISABLED_TOOLTIP,
  READ_ONLY_DISABLED_TOOLTIP,
  type LegacyCommandProps,
  getNoSelectionDisabledReason,
  getReadOnlyDisabledReason,
  getSelectionStart,
  getSequenceLength,
  hasRedoEntries,
  hasUndoEntries,
  isCircularSequence,
  isEditingDisabled,
  isOligoSequence,
  isProteinEditingDisabled,
  isProteinSequence,
  isReadOnlyMode,
  isRnaSequence
} from "./legacyCommandProps";
import type { LegacyCommandDefinitions } from "../registries/legacyCommandAdapter";

type LegacyCommandHandler = (...args: any[]) => any;
type LegacySequenceData = NonNullable<LegacyCommandProps["sequenceData"]> & {
  warnings?: Array<Record<string, any>> | Record<string, any>;
};
type LegacyRuntimeProps = LegacyCommandProps & {
  editorName?: string;
  sequenceData: LegacySequenceData;
  selectionLayer: {
    start?: number;
    end?: number;
    [key: string]: any;
  };
  annotationsToSupport?: Record<string, any> & {
    translations?: boolean;
    features?: boolean;
    parts?: boolean;
    primers?: boolean;
  };
  annotationVisibility?: Record<string, boolean>;
  copyOptions?: Record<string, boolean>;
  findTool?: {
    isOpen?: boolean;
    [key: string]: any;
  };
  frameTranslations?: Record<string, boolean>;
  uppercaseSequenceMapFont?: string;
  showGCContent?: boolean;
  charWidth?: number | string;
  minimumOrfSize?: number;
  useAdditionalOrfStartCodons?: boolean;
  caretPosition?: number;
  disableBpEditing?: boolean | string;
  readOnly?: boolean;
  onCreateNewFromSubsequence?: LegacyCommandHandler;
  getAdditionalCreateOpts?: LegacyCommandHandler;
  upsertTranslation(annotation: Record<string, any>): void;
  annotationVisibilityShow(type: string): void;
  toggleCopyOption(type: string): void;
  undo(): void;
  redo(): void;
  toggleFindTool(): void;
  caretPositionUpdate(position: number): void;
  selectionLayerUpdate(selection: Record<string, any>): void;
  selectAll(): void;
  handleInverse(): void;
  handleComplementSelection(): void;
  handleComplementSequence(): void;
  handleReverseComplementSelection(): void;
  handleReverseComplementSequence(): void;
  updateCircular(value: boolean): void;
  updateSequenceCase(value: string): void;
  updateSequenceData(sequenceData: Record<string, any>): void;
  toggleShowGCContent(value: boolean): void;
  updateSequenceSpacing(value: number): void;
  frameTranslationToggle(type: string): void;
  frameTranslationToggleOn(type: string): void;
  frameTranslationToggleOff(type: string): void;
  handleNewFeature(): void;
  handleNewPart(): void;
  handleNewPrimer(): void;
  useAdditionalOrfStartCodonsToggle(): void;
  minimumOrfSizeUpdate(value: number): void;
  openHotkeyDialog(): void;
  handleRotateToCaretPosition(): void;
};
type LegacyHotkeyContext = {
  event?: {
    stopPropagation(): void;
    preventDefault(): void;
  };
  viaHotkey?: boolean;
  [key: string]: any;
};
type FrameTranslationsState = Record<string, boolean>;
const { divideBy3 } = require("../utils/proteinUtils");
const { showDialog } = require("../GlobalDialogUtils");

const isProtein = isProteinSequence;
const isOligo = isOligoSequence;
const isRna = isRnaSequence;
const readOnlyDisabledTooltip = READ_ONLY_DISABLED_TOOLTIP;
const bpEditingDisabledTooltip = BP_EDITING_DISABLED_TOOLTIP;
const noSelection = getNoSelectionDisabledReason;

function getEditCommandProps(ctx: Parameters<CommandDefinition["run"]>[0]) {
  return (ctx.legacy?.props ?? {}) as unknown as LegacyRuntimeProps;
}

function asRuntimeProps(props: unknown) {
  return props as unknown as LegacyRuntimeProps;
}

function getHotkeyContextInfo(ctx: Parameters<CommandDefinition["run"]>[0]) {
  return (ctx.legacy?.contextInfo ?? {}) as LegacyHotkeyContext;
}

function getFindToolState(props: LegacyRuntimeProps) {
  return props.findTool ?? {};
}

function getFrameTranslationsState(props: LegacyRuntimeProps): FrameTranslationsState {
  return props.frameTranslations ?? {};
}

function getCaretPositionValue(props: LegacyRuntimeProps) {
  return props.caretPosition ?? -1;
}

const triggerClipboardCommand = (type: string, props: LegacyRuntimeProps) => {
  const wrapper = document.querySelector(
    `.${props.editorName} .veVectorInteractionWrapper`
  );
  if (!wrapper) {
    return window.toastr.info(`Cannot trigger a ${type} in the current view`);
  }
  const hiddenInput = wrapper.querySelector("input.clipboard") as
    | HTMLInputElement
    | null;
  hiddenInput?.focus();
  const worked = document.execCommand(type);
  (wrapper as HTMLElement).focus();
  if (!worked) {
    const keys = { paste: "Cmd/Ctrl+V", cut: "Cmd/Ctrl+X", copy: "Cmd/Ctrl+C" };
    if (keys[type as keyof typeof keys]) {
      window.toastr.info(`Press ${keys[type as keyof typeof keys]} to ${type}`);
    } else {
      console.warn(
        `The ${type} command did not work. document.execCommand(${type}) didn't work`
      );
    }
  }
};

const invertString = function (str: string) {
  let s = "";
  let i = 0;
  while (i < str.length) {
    let n = str.charAt(i);
    if (n === n.toUpperCase()) {
      n = n.toLowerCase();
    } else {
      n = n.toUpperCase();
    }
    s += n;
    i++;
  }
  return s;
};

const getNewTranslationHandler = (isReverse?: boolean) => ({
  handler: (props: Record<string, unknown>, _state: unknown, ctxInfo?: unknown) => {
    const runtimeProps = asRuntimeProps(props);
    const annotation =
      get(ctxInfo as LegacyRuntimeProps, "context.annotation") ||
      runtimeProps.selectionLayer;
    if (!(annotation.start > -1)) {
      return window.toastr.warning("No region found to translate");
    }
    runtimeProps.upsertTranslation({
      start: annotation.start,
      end: annotation.end,
      forward: !isReverse
    });
    runtimeProps.annotationVisibilityShow("translations");
  },
  isHidden: (props: Record<string, unknown>) => {
    const runtimeProps = asRuntimeProps(props);
    return Boolean(
      isProtein(runtimeProps) ||
      !runtimeProps.annotationsToSupport ||
      runtimeProps.readOnly ||
      !runtimeProps.annotationsToSupport.translations
    );
  },
  isDisabled: (props: Record<string, unknown>) => {
    const runtimeProps = asRuntimeProps(props);
    return getSequenceLength(runtimeProps) === 0 || noSelection(runtimeProps);
  }
});

const toggleCopyOptionCommandDefs: LegacyCommandDefinitions = {};
Object.keys(defaultCopyOptions).forEach(type => {
  const cmdId = `toggleCopy${upperFirst(type)}`;
  toggleCopyOptionCommandDefs[cmdId] = {
    name: `Include ${startCase(type)}`,
    handler: (props: Record<string, unknown>) => asRuntimeProps(props).toggleCopyOption(type),
    isActive: (props: Record<string, unknown>) => {
      const runtimeProps = asRuntimeProps(props);
      return Boolean(runtimeProps.copyOptions && runtimeProps.copyOptions[type]);
    }
  };
});

export const editCommandDefs: LegacyCommandDefinitions = {
  changeCaseCmd: {
    isHidden: isProtein,
    handler: () => undefined
  },
  changeCircularityCmd: {
    isHidden: p => isReadOnlyMode(p) || isProtein(p) || isOligo(p) || isRna(p),
    handler: () => undefined
  },
  cut: {
    isDisabled: props => {
      const runtimeProps = asRuntimeProps(props);
      return (
        (runtimeProps.disableBpEditing && bpEditingDisabledTooltip) ||
        getReadOnlyDisabledReason(props) ||
        getSequenceLength(props) === 0
      );
    },
    isHidden: isEditingDisabled,
    handler: props => {
      triggerClipboardCommand("cut", asRuntimeProps(props));
    },
    hotkey: "mod+x"
  },
  createNewFromSubsequence: {
    name: props =>
      isProtein(props)
        ? "Create New AA Sequence From Selection"
        : isOligo(props)
          ? "Create New Oligo From Selection"
          : "Create New DNA Sequence From Selection",
    isDisabled: props =>
      getSequenceLength(props) === 0 || getSelectionStart(props) === -1,
    isHidden: props =>
      !asRuntimeProps(props).onCreateNewFromSubsequence,
    handler: props => {
      const runtimeProps = asRuntimeProps(props);
      runtimeProps.onCreateNewFromSubsequence?.(
        getSequenceDataBetweenRange(
          runtimeProps.sequenceData,
          runtimeProps.selectionLayer
        ),
        runtimeProps
      );
    }
  },
  copy: {
    isDisabled: props => getSequenceLength(props) === 0,
    handler: props => triggerClipboardCommand("copy", asRuntimeProps(props)),
    hotkey: "mod+c"
  },
  paste: {
    isDisabled: getReadOnlyDisabledReason,
    isHidden: isEditingDisabled,
    handler: props => triggerClipboardCommand("paste", asRuntimeProps(props)),
    hotkey: "mod+v"
  },
  undo: {
    isHidden: props => Boolean(asRuntimeProps(props).readOnly),
    isDisabled: props => isReadOnlyMode(props) || !hasUndoEntries(props),
    handler: props => asRuntimeProps(props).undo(),
    hotkey: "mod+z"
  },
  redo: {
    isHidden: props => Boolean(asRuntimeProps(props).readOnly),
    isDisabled: props => isReadOnlyMode(props) || !hasRedoEntries(props),
    handler: props => asRuntimeProps(props).redo(),
    hotkey: "mod+shift+z"
  },
  find: {
    isDisabled: props => getSequenceLength(props) === 0,
    name: "Find...",
    handler: props => {
      const runtimeProps = asRuntimeProps(props);
      if (getFindToolState(runtimeProps).isOpen) {
        const inputEl =
          document.querySelector("textarea.tg-find-tool-input") ||
          document.querySelector(".tg-find-tool-input input");
        if (!inputEl) return;
        (inputEl as HTMLInputElement).focus?.();
        (inputEl as HTMLInputElement).select?.();
      } else {
        runtimeProps.toggleFindTool();
      }
    },
    hotkey: "mod+f",
    hotkeyProps: { preventDefault: true }
  },
  about: {
    isDisabled: props => getSequenceLength(props) === 0,
    name: "About",
    handler: () =>
      showConfirmationDialog({
        text: (
          <div>
            <h5>Open Vector Editor Version: {packageJson.version}</h5>
            This editor is made by Teselagen.
            <br />
            <br />
            Issues can be logged here:{" "}
            <a href="https://github.com/TeselaGen/openVectorEditor/issues">
              Open Vector Editor
            </a>
          </div>
        ),
        confirmButtonText: "Back",
        cancelButtonText: null,
        canEscapeKeyCancel: true
      })
  },
  versionNumber: {
    name: `OVE Version:  ${packageJson.version}`,
    handler: () => {
      const win = window.open(
        "https://github.com/TeselaGen/openVectorEditor/commits/master",
        "_blank"
      );
      win?.focus();
    }
  },
  goTo: {
    isDisabled: props => getSequenceLength(props) === 0,
    name: "Go To...",
    handler: props => {
      const runtimeProps = asRuntimeProps(props);
      showDialog({
        dialogType: "GoToDialog",
        props: {
          extraProps: {
            sequencePosition: {
              min: 0,
              max: divideBy3(runtimeProps.sequenceLength, isProtein(runtimeProps))
            }
          },
          initialValues: {
            sequencePosition: divideBy3(
              getCaretPositionValue(runtimeProps) >= 0
                ? getCaretPositionValue(runtimeProps)
                : 0,
              isProtein(runtimeProps)
            )
          },
          onSubmit: (values: { sequencePosition: number }) =>
            runtimeProps.caretPositionUpdate(
              values.sequencePosition * (isProtein(runtimeProps) ? 3 : 1)
            )
        }
      });
    },
    hotkey: "mod+g",
    hotkeyProps: { preventDefault: true }
  },
  select: {
    isDisabled: props => getSequenceLength(props) === 0,
    name: "Select...",
    handler: props => {
      const runtimeProps = asRuntimeProps(props);
      let { start, end } = runtimeProps.selectionLayer;
      if (!((start ?? -1) > -1)) {
        start = getCaretPositionValue(runtimeProps);
        end = getCaretPositionValue(runtimeProps);
      }
      const safeStart = start ?? 0;
      const safeEnd = end ?? 0;
      showDialog({
        dialogType: "SelectDialog",
        props: {
          extraProps: {
            circular: isCircularSequence(runtimeProps),
            from: {
              min: 1,
              max: divideBy3(runtimeProps.sequenceLength || 1, isProtein(runtimeProps))
            },
            to: {
              min: 1,
              max: divideBy3(runtimeProps.sequenceLength || 1, isProtein(runtimeProps))
            }
          },
          selectionLayerUpdate: runtimeProps.selectionLayerUpdate,
          caretPositionUpdate: runtimeProps.caretPositionUpdate,
          initialCaretPosition: runtimeProps.caretPosition,
          initialValues: {
            from: Math.max(
              1,
              1 + divideBy3(safeStart >= 0 ? safeStart : 0, isProtein(runtimeProps))
            ),
            to: Math.max(
              1,
              1 + divideBy3(safeEnd >= 0 ? safeEnd : 0, isProtein(runtimeProps))
            )
          },
          isProtein: isProtein(runtimeProps),
          sequenceLength: divideBy3(
            runtimeProps.sequenceLength || 1,
            isProtein(runtimeProps)
          ),
          onSubmit: (values: { from: number; to: number }) => {
            const newRange = convertRangeTo0Based({
              start: isProtein(runtimeProps) ? values.from * 3 : values.from,
              end: isProtein(runtimeProps) ? values.to * 3 : values.to
            });

            return runtimeProps.selectionLayerUpdate({
              start: isProtein(runtimeProps) ? newRange.start - 2 : newRange.start,
              end: newRange.end
            });
          }
        }
      });
    }
  },
  selectAll: {
    handler: (props, obj) => {
      const runtimeProps = asRuntimeProps(props);
      const { event, viaHotkey } =
        ((obj as unknown as LegacyHotkeyContext) || {}) as LegacyHotkeyContext;
      if (viaHotkey) {
        event?.stopPropagation();
        event?.preventDefault();
      }
      runtimeProps.selectAll();
    },
    isDisabled: props => getSequenceLength(props) === 0,
    hotkey: "mod+a"
  },
  selectInverse: {
    isDisabled: props => noSelection(props),
    handler: props => asRuntimeProps(props).handleInverse(),
    hotkey: "mod+i"
  },
  complementSelection: {
    isHidden: props => isProteinEditingDisabled(props),
    isDisabled: props => getReadOnlyDisabledReason(props) || noSelection(props),
    handler: props => asRuntimeProps(props).handleComplementSelection()
  },
  complementEntireSequence: {
    isHidden: props => isProteinEditingDisabled(props),
    isDisabled: props =>
      getReadOnlyDisabledReason(props) || getSequenceLength(props) === 0,
    handler: props => asRuntimeProps(props).handleComplementSequence()
  },
  sequenceCase: {
    isHidden: isProtein
  },
  toggleCircular: {
    name: "Circular",
    isActive: props => isCircularSequence(props),
    handler: props => asRuntimeProps(props).updateCircular(true)
  },
  toggleLinear: {
    name: "Linear",
    isActive: props => !isCircularSequence(props),
    handler: props => asRuntimeProps(props).updateCircular(false)
  },
  ...[
    { hotkey: "option + =", type: "flipCaseSequence" },
    { hotkey: "option + plus", type: "upperCaseSequence" },
    { hotkey: "option + -", type: "lowerCaseSequence" },
    { type: "upperCaseSelection" },
    { type: "lowerCaseSelection" }
  ].reduce<LegacyCommandDefinitions>((acc, { type, hotkey }) => {
    const isSelection = type.includes("Selection");

    acc[type] = {
      isHidden: isProtein,
      isDisabled: props => {
        const runtimeProps = asRuntimeProps(props);
        if (runtimeProps.readOnly) {
          return "The sequence is read only. Try changing 'View > Sequence > Case'";
        }
        if (isSelection && getSelectionStart(runtimeProps) === -1) {
          return "No Selection to Replace";
        }
        return false;
      },
      name: startCase(type),
      hotkey,
      handler: props => {
        const runtimeProps = asRuntimeProps(props);
        const sequence = runtimeProps.sequenceData.sequence ?? "";
        const { selectionLayer } = runtimeProps;
        let toastFired;
        if (runtimeProps.uppercaseSequenceMapFont !== "noPreference") {
          toastFired = true;
          runtimeProps.updateSequenceCase("noPreference");
          window.toastr.success(
            "Sequence Case Edited Successfully. To avoid confusion we set: 'View > Sequence Case' to 'No Preference'",
            {
              timeout: 10000
            }
          );
        }
        const func = type.includes("lower") ? "toLowerCase" : "toUpperCase";
        const orginalSeq = isSelection
          ? getSequenceWithinRange(selectionLayer, sequence)
          : sequence;
        const newSeq = type.includes("flip")
          ? invertString(orginalSeq || "")
          : orginalSeq[func]();
        if (newSeq !== orginalSeq) {
          if (!toastFired) {
            window.toastr.success("Sequence Case Edited Successfully");
          }
          runtimeProps.updateSequenceData({
            ...runtimeProps.sequenceData,
            sequence: isSelection
              ? adjustBpsToReplaceOrInsert(
                  sequence,
                  newSeq,
                  selectionLayer,
                  false
                )
              : newSeq
          });
        }
      }
    };
    return acc;
  }, {}),
  toggleShowGCContent: {
    isActive: props => Boolean(asRuntimeProps(props).showGCContent),
    handler: props => {
      const runtimeProps = asRuntimeProps(props);
      runtimeProps.toggleShowGCContent(!runtimeProps.showGCContent);
    }
  },
  toggleSequenceMapFontUpper: {
    isActive: props => asRuntimeProps(props).uppercaseSequenceMapFont === "uppercase",
    handler: props => {
      asRuntimeProps(props).updateSequenceCase("uppercase");
      window.toastr.success("Sequence Case View Changed");
    },
    hotkey: "ctrl+option+plus"
  },
  toggleSequenceMapFontRaw: {
    isActive: props => asRuntimeProps(props).uppercaseSequenceMapFont === "noPreference",
    handler: props => {
      asRuntimeProps(props).updateSequenceCase("noPreference");
      window.toastr.success("Sequence Case View Changed");
    },
    hotkey: "ctrl+option+="
  },
  toggleSequenceMapFontLower: {
    isActive: props => asRuntimeProps(props).uppercaseSequenceMapFont === "lowercase",
    handler: props => {
      asRuntimeProps(props).updateSequenceCase("lowercase");
      window.toastr.success("Sequence Case View Changed");
    },
    hotkey: "ctrl+option+-"
  },
  setRowViewSequenceSpacing: {
    handler: () => undefined,
    name: props => {
      const runtimeProps = asRuntimeProps(props);
      return (
        <div data-test="setRowViewSequenceSpacing">
          Spacing (in Sequence Map)
          <div style={{ paddingLeft: 11, paddingRight: 11, paddingTop: 3 }}>
            <Slider
              stepSize={1}
              onChange={(v: number) => {
                runtimeProps.updateSequenceSpacing(v);
              }}
              value={Number(runtimeProps.charWidth)}
              max={16}
              min={8}
              labelStepSize={1}
            ></Slider>
          </div>
        </div>
      );
    }
  },
  createMenuHolder: {
    name: "Create",
    isHidden: props => Boolean(isProtein(props) && asRuntimeProps(props).readOnly),
    handler: () => undefined,
    submenu: (props: Record<string, unknown>) => {
      const runtimeProps = asRuntimeProps(props);
      return [
        "newFeature",
        "newPart",
        "newTranslation",
        "newReverseTranslation",
        "newPrimer",
        "createNewFromSubsequence",
        ...(runtimeProps.getAdditionalCreateOpts
          ? runtimeProps.getAdditionalCreateOpts(runtimeProps) || []
          : [])
      ];
    }
  },
  reverseComplementSelection: {
    isDisabled: props =>
      getReadOnlyDisabledReason(props) ||
      noSelection(props) ||
      asRuntimeProps(props).disableBpEditing ||
      false,
    isHidden: props => Boolean(asRuntimeProps(props).readOnly || isProtein(props)),
    handler: props => asRuntimeProps(props).handleReverseComplementSelection(),
    hotkey: "mod+e"
  },
  reverseComplementEntireSequence: {
    isHidden: props => isProteinEditingDisabled(props),
    isDisabled: props =>
      getReadOnlyDisabledReason(props) || getSequenceLength(props) === 0,
    handler: props => asRuntimeProps(props).handleReverseComplementSequence()
  },
  fullSequenceTranslations: {
    isHidden: isProtein,
    handler: () => undefined
  },
  newTranslation: getNewTranslationHandler(),
  newReverseTranslation: getNewTranslationHandler(true),
  sequenceAA_allFrames: {
    isActive: props => {
      const frameTranslations = getFrameTranslationsState(asRuntimeProps(props));
      return frameTranslations["1"] && frameTranslations["2"] && frameTranslations["3"];
    },
    handler: props => {
      const runtimeProps = asRuntimeProps(props);
      const frameTranslations = getFrameTranslationsState(runtimeProps);
      if (
        frameTranslations["1"] &&
        frameTranslations["2"] &&
        frameTranslations["3"]
      ) {
        runtimeProps.frameTranslationToggleOff("1");
        runtimeProps.frameTranslationToggleOff("2");
        runtimeProps.frameTranslationToggleOff("3");
      } else {
        runtimeProps.annotationVisibilityShow("translations");
        runtimeProps.frameTranslationToggleOn("1");
        runtimeProps.frameTranslationToggleOn("2");
        runtimeProps.frameTranslationToggleOn("3");
      }
    }
  },
  sequenceAAReverse_allFrames: {
    isHidden: isProtein,
    isActive: props => {
      const frameTranslations = getFrameTranslationsState(asRuntimeProps(props));
      return frameTranslations["-1"] && frameTranslations["-2"] && frameTranslations["-3"];
    },
    handler: props => {
      const runtimeProps = asRuntimeProps(props);
      const frameTranslations = getFrameTranslationsState(runtimeProps);
      if (
        frameTranslations["-1"] &&
        frameTranslations["-2"] &&
        frameTranslations["-3"]
      ) {
        runtimeProps.frameTranslationToggleOff("-1");
        runtimeProps.frameTranslationToggleOff("-2");
        runtimeProps.frameTranslationToggleOff("-3");
      } else {
        runtimeProps.annotationVisibilityShow("translations");
        runtimeProps.frameTranslationToggleOn("-1");
        runtimeProps.frameTranslationToggleOn("-2");
        runtimeProps.frameTranslationToggleOn("-3");
      }
    }
  },
  sequenceAA_frame1: {
    isActive: props => Boolean(getFrameTranslationsState(asRuntimeProps(props))["1"]),
    handler: props => {
      const runtimeProps = asRuntimeProps(props);
      if (!getFrameTranslationsState(runtimeProps)["1"]) {
        runtimeProps.annotationVisibilityShow("translations");
      }
      runtimeProps.frameTranslationToggle("1");
    }
  },
  sequenceAA_frame2: {
    isActive: props => Boolean(getFrameTranslationsState(asRuntimeProps(props))["2"]),
    handler: props => {
      const runtimeProps = asRuntimeProps(props);
      if (!getFrameTranslationsState(runtimeProps)["2"]) {
        runtimeProps.annotationVisibilityShow("translations");
      }
      runtimeProps.frameTranslationToggle("2");
    }
  },
  sequenceAA_frame3: {
    isActive: props => Boolean(getFrameTranslationsState(asRuntimeProps(props))["3"]),
    handler: props => {
      const runtimeProps = asRuntimeProps(props);
      if (!getFrameTranslationsState(runtimeProps)["3"]) {
        runtimeProps.annotationVisibilityShow("translations");
      }
      runtimeProps.frameTranslationToggle("3");
    }
  },
  sequenceAAReverse_frame1: {
    isActive: props => Boolean(getFrameTranslationsState(asRuntimeProps(props))["-1"]),
    handler: props => {
      const runtimeProps = asRuntimeProps(props);
      if (!getFrameTranslationsState(runtimeProps)["-1"]) {
        runtimeProps.annotationVisibilityShow("translations");
      }
      runtimeProps.frameTranslationToggle("-1");
    }
  },
  sequenceAAReverse_frame2: {
    isActive: props => Boolean(getFrameTranslationsState(asRuntimeProps(props))["-2"]),
    handler: props => {
      const runtimeProps = asRuntimeProps(props);
      if (!getFrameTranslationsState(runtimeProps)["-2"]) {
        runtimeProps.annotationVisibilityShow("translations");
      }
      runtimeProps.frameTranslationToggle("-2");
    }
  },
  sequenceAAReverse_frame3: {
    isActive: props => Boolean(getFrameTranslationsState(asRuntimeProps(props))["-3"]),
    handler: props => {
      const runtimeProps = asRuntimeProps(props);
      if (!getFrameTranslationsState(runtimeProps)["-3"]) {
        runtimeProps.annotationVisibilityShow("translations");
      }
      runtimeProps.frameTranslationToggle("-3");
    }
  },
  newFeature: {
    handler: props => {
      asRuntimeProps(props).handleNewFeature();
    },
    isHidden: props => {
      const runtimeProps = asRuntimeProps(props);
      return (
        runtimeProps.readOnly ||
        !runtimeProps.annotationsToSupport ||
        !runtimeProps.annotationsToSupport.features
      );
    },
    isDisabled: props =>
      getReadOnlyDisabledReason(props) || getSequenceLength(props) === 0,
    hotkey: "mod+k",
    hotkeyProps: { preventDefault: true }
  },
  useGtgAndCtgAsStartCodons: {
    isHidden: isProtein,
    name: props =>
      isRna(props)
        ? "Use GUG And CUG As Start Codons"
        : "Use GTG And CTG As Start Codons",
    isActive: props => Boolean(asRuntimeProps(props).useAdditionalOrfStartCodons),
    handler: props => asRuntimeProps(props).useAdditionalOrfStartCodonsToggle()
  },
  minOrfSizeCmd: {
    name: props => {
      const runtimeProps = asRuntimeProps(props);
      return (
        <div data-test="min-orf-size" style={{ display: "flex" }}>
          Minimum ORF Size:
          <input
            type="number"
            className={classnames(Classes.INPUT, "minOrfSizeInput")}
            onChange={function (event: { target: { value: string } }) {
              let minimumOrfSize = parseInt(
                (event.target as HTMLInputElement).value,
                10
              );
              if (!minimumOrfSize) {
                minimumOrfSize = 0;
              }
              if (!(minimumOrfSize > -1)) minimumOrfSize = -minimumOrfSize;
              runtimeProps.annotationVisibilityShow("orfs");
              runtimeProps.minimumOrfSizeUpdate(minimumOrfSize);
            }}
            value={runtimeProps.minimumOrfSize}
          />
        </div>
      );
    },
    handler: () => undefined
  },
  hotkeyDialog: {
    name: "View Editor Hotkeys",
    handler: props => asRuntimeProps(props).openHotkeyDialog()
  },
  newPart: {
    handler: props => asRuntimeProps(props).handleNewPart(),
    isHidden: props => {
      const runtimeProps = asRuntimeProps(props);
      return (
        runtimeProps.readOnly ||
        !runtimeProps.annotationsToSupport ||
        !runtimeProps.annotationsToSupport.parts
      );
    },
    isDisabled: props =>
      getReadOnlyDisabledReason(props) || getSequenceLength(props) === 0,
    hotkey: "mod+l",
    hotkeyProps: { preventDefault: true }
  },
  newPrimer: {
    handler: props => asRuntimeProps(props).handleNewPrimer(),
    isHidden: props => {
      const runtimeProps = asRuntimeProps(props);
      return (
        runtimeProps.readOnly ||
        !runtimeProps.annotationsToSupport ||
        !runtimeProps.annotationsToSupport.primers
      );
    },
    isDisabled: props =>
      getReadOnlyDisabledReason(props) || getSequenceLength(props) === 0
  },
  rotateToCaretPosition: {
    isHidden: isProteinEditingDisabled,
    isDisabled: props => {
      const runtimeProps = asRuntimeProps(props);
      return (
        getReadOnlyDisabledReason(props) ||
        (runtimeProps.caretPosition === -1 && "You must first place cursor") ||
        (!isCircularSequence(props) && "Disabled for Linear Sequences") ||
        getSequenceLength(props) === 0
      );
    },
    handler: props => asRuntimeProps(props).handleRotateToCaretPosition(),
    hotkey: "mod+b"
  },
  ...toggleCopyOptionCommandDefs
};

export const editCommandRegistryDefinitions: CommandDefinition[] = [
  {
    id: "changeCaseCmd",
    label: "Change Case",
    ui: {
      name: "Change Case"
    },
    isVisible: ctx => !isProtein(getEditCommandProps(ctx)),
    run: () => undefined
  },
  {
    id: "changeCircularityCmd",
    label: "Change Circular/Linear",
    ui: {
      name: "Change Circular/Linear"
    },
    isVisible: ctx => {
      const props = getEditCommandProps(ctx);
      return !(
        isReadOnlyMode(props) ||
        isProtein(props) ||
        isOligo(props) ||
        isRna(props)
      );
    },
    run: () => undefined
  },
  {
    id: "cut",
    label: "cut",
    hotkeys: ["mod+x"],
    isVisible: ctx => !isEditingDisabled(getEditCommandProps(ctx)),
    isEnabled: ctx => {
      const runtimeProps = getEditCommandProps(ctx);
      if (runtimeProps.disableBpEditing) return bpEditingDisabledTooltip;
      if (getReadOnlyDisabledReason(runtimeProps)) {
        return getReadOnlyDisabledReason(runtimeProps);
      }
      return getSequenceLength(runtimeProps) > 0;
    },
    run: ctx => {
      triggerClipboardCommand("cut", getEditCommandProps(ctx));
    }
  },
  {
    id: "createNewFromSubsequence",
    label: "Create New Sequence From Selection",
    ui: {
      name: (ctx: Parameters<CommandDefinition["run"]>[0]) => {
        const props = getEditCommandProps(ctx);
        return isProtein(props)
          ? "Create New AA Sequence From Selection"
          : isOligo(props)
            ? "Create New Oligo From Selection"
            : "Create New DNA Sequence From Selection";
      }
    },
    isVisible: ctx => Boolean(getEditCommandProps(ctx).onCreateNewFromSubsequence),
    isEnabled: ctx => {
      const props = getEditCommandProps(ctx);
      return getSequenceLength(props) > 0 && getSelectionStart(props) > -1;
    },
    run: ctx => {
      const runtimeProps = getEditCommandProps(ctx);
      runtimeProps.onCreateNewFromSubsequence?.(
        getSequenceDataBetweenRange(
          runtimeProps.sequenceData,
          runtimeProps.selectionLayer
        ),
        runtimeProps
      );
    }
  },
  {
    id: "copy",
    label: "copy",
    hotkeys: ["mod+c"],
    isEnabled: ctx => getSequenceLength(getEditCommandProps(ctx)) > 0,
    run: ctx => {
      triggerClipboardCommand("copy", getEditCommandProps(ctx));
    }
  },
  {
    id: "paste",
    label: "paste",
    hotkeys: ["mod+v"],
    isVisible: ctx => !isEditingDisabled(getEditCommandProps(ctx)),
    isEnabled: ctx => !getReadOnlyDisabledReason(getEditCommandProps(ctx)),
    run: ctx => {
      triggerClipboardCommand("paste", getEditCommandProps(ctx));
    }
  },
  {
    id: "undo",
    label: "undo",
    hotkeys: ["mod+z"],
    isVisible: ctx => !Boolean(getEditCommandProps(ctx).readOnly),
    isEnabled: ctx =>
      !isReadOnlyMode(getEditCommandProps(ctx)) &&
      hasUndoEntries(getEditCommandProps(ctx)),
    run: ctx => {
      getEditCommandProps(ctx).undo?.();
    }
  },
  {
    id: "redo",
    label: "redo",
    hotkeys: ["mod+shift+z"],
    isVisible: ctx => !Boolean(getEditCommandProps(ctx).readOnly),
    isEnabled: ctx =>
      !isReadOnlyMode(getEditCommandProps(ctx)) &&
      hasRedoEntries(getEditCommandProps(ctx)),
    run: ctx => {
      getEditCommandProps(ctx).redo?.();
    }
  },
  {
    id: "find",
    label: "Find...",
    hotkeys: ["mod+f"],
    ui: {
      name: "Find...",
      hotkeyProps: { preventDefault: true }
    },
    isEnabled: ctx => getSequenceLength(getEditCommandProps(ctx)) > 0,
    run: ctx => {
      const runtimeProps = getEditCommandProps(ctx);
      if (getFindToolState(runtimeProps).isOpen) {
        const inputEl =
          document.querySelector("textarea.tg-find-tool-input") ||
          document.querySelector(".tg-find-tool-input input");
        if (!inputEl) return;
        (inputEl as HTMLInputElement).focus?.();
        (inputEl as HTMLInputElement).select?.();
      } else {
        runtimeProps.toggleFindTool?.();
      }
    }
  },
  {
    id: "about",
    label: "About",
    ui: {
      name: "About"
    },
    isEnabled: ctx => getSequenceLength(getEditCommandProps(ctx)) > 0,
    run: () =>
      showConfirmationDialog({
        text: (
          <div>
            <h5>Open Vector Editor Version: {packageJson.version}</h5>
            This editor is made by Teselagen.
            <br />
            <br />
            Issues can be logged here:{" "}
            <a href="https://github.com/TeselaGen/openVectorEditor/issues">
              Open Vector Editor
            </a>
          </div>
        ),
        confirmButtonText: "Back",
        cancelButtonText: null,
        canEscapeKeyCancel: true
      })
  },
  {
    id: "versionNumber",
    label: `OVE Version: ${packageJson.version}`,
    ui: {
      name: `OVE Version:  ${packageJson.version}`
    },
    run: () => {
      const win = window.open(
        "https://github.com/TeselaGen/openVectorEditor/commits/master",
        "_blank"
      );
      win?.focus();
    }
  },
  {
    id: "goTo",
    label: "Go To...",
    hotkeys: ["mod+g"],
    ui: {
      name: "Go To...",
      hotkeyProps: { preventDefault: true }
    },
    isEnabled: ctx => getSequenceLength(getEditCommandProps(ctx)) > 0,
    run: ctx => {
      const runtimeProps = getEditCommandProps(ctx);
      showDialog({
        dialogType: "GoToDialog",
        props: {
          extraProps: {
            sequencePosition: {
              min: 0,
              max: divideBy3(runtimeProps.sequenceLength, isProtein(runtimeProps))
            }
          },
          initialValues: {
            sequencePosition: divideBy3(
              getCaretPositionValue(runtimeProps) >= 0
                ? getCaretPositionValue(runtimeProps)
                : 0,
              isProtein(runtimeProps)
            )
          },
          onSubmit: (values: { sequencePosition: number }) =>
            runtimeProps.caretPositionUpdate?.(
              values.sequencePosition * (isProtein(runtimeProps) ? 3 : 1)
            )
        }
      });
    }
  },
  {
    id: "select",
    label: "Select...",
    ui: {
      name: "Select..."
    },
    isEnabled: ctx => getSequenceLength(getEditCommandProps(ctx)) > 0,
    run: ctx => {
      const runtimeProps = getEditCommandProps(ctx);
      let { start, end } = runtimeProps.selectionLayer;
      if (!((start ?? -1) > -1)) {
        start = getCaretPositionValue(runtimeProps);
        end = getCaretPositionValue(runtimeProps);
      }
      const safeStart = start ?? 0;
      const safeEnd = end ?? 0;
      showDialog({
        dialogType: "SelectDialog",
        props: {
          extraProps: {
            circular: isCircularSequence(runtimeProps),
            from: {
              min: 1,
              max: divideBy3(runtimeProps.sequenceLength || 1, isProtein(runtimeProps))
            },
            to: {
              min: 1,
              max: divideBy3(runtimeProps.sequenceLength || 1, isProtein(runtimeProps))
            }
          },
          selectionLayerUpdate: runtimeProps.selectionLayerUpdate,
          caretPositionUpdate: runtimeProps.caretPositionUpdate,
          initialCaretPosition: runtimeProps.caretPosition,
          initialValues: {
            from: Math.max(
              1,
              1 + divideBy3(safeStart >= 0 ? safeStart : 0, isProtein(runtimeProps))
            ),
            to: Math.max(
              1,
              1 + divideBy3(safeEnd >= 0 ? safeEnd : 0, isProtein(runtimeProps))
            )
          },
          isProtein: isProtein(runtimeProps),
          sequenceLength: divideBy3(
            runtimeProps.sequenceLength || 1,
            isProtein(runtimeProps)
          ),
          onSubmit: (values: { from: number; to: number }) => {
            const newRange = convertRangeTo0Based({
              start: isProtein(runtimeProps) ? values.from * 3 : values.from,
              end: isProtein(runtimeProps) ? values.to * 3 : values.to
            });
            return runtimeProps.selectionLayerUpdate?.({
              start: isProtein(runtimeProps) ? newRange.start - 2 : newRange.start,
              end: newRange.end
            });
          }
        }
      });
    }
  },
  {
    id: "selectAll",
    label: "selectAll",
    hotkeys: ["mod+a"],
    isEnabled: ctx => getSequenceLength(getEditCommandProps(ctx)) > 0,
    run: ctx => {
      const runtimeProps = getEditCommandProps(ctx);
      const { event, viaHotkey } = getHotkeyContextInfo(ctx);
      if (viaHotkey) {
        event?.stopPropagation();
        event?.preventDefault();
      }
      runtimeProps.selectAll?.();
    }
  },
  {
    id: "selectInverse",
    label: "selectInverse",
    hotkeys: ["mod+i"],
    isEnabled: ctx => !noSelection(getEditCommandProps(ctx)),
    run: ctx => {
      getEditCommandProps(ctx).handleInverse?.();
    }
  },
  {
    id: "complementSelection",
    label: "complementSelection",
    isVisible: ctx => !isProteinEditingDisabled(getEditCommandProps(ctx)),
    isEnabled: ctx => {
      const props = getEditCommandProps(ctx);
      return !getReadOnlyDisabledReason(props) && !noSelection(props);
    },
    run: ctx => {
      getEditCommandProps(ctx).handleComplementSelection?.();
    }
  },
  {
    id: "complementEntireSequence",
    label: "complementEntireSequence",
    isVisible: ctx => !isProteinEditingDisabled(getEditCommandProps(ctx)),
    isEnabled: ctx => {
      const props = getEditCommandProps(ctx);
      return !getReadOnlyDisabledReason(props) && getSequenceLength(props) > 0;
    },
    run: ctx => {
      getEditCommandProps(ctx).handleComplementSequence?.();
    }
  },
  {
    id: "reverseComplementSelection",
    label: "reverseComplementSelection",
    hotkeys: ["mod+e"],
    isVisible: ctx => {
      const props = getEditCommandProps(ctx);
      return !(props.readOnly || isProtein(props));
    },
    isEnabled: ctx => {
      const props = getEditCommandProps(ctx);
      return (
        !getReadOnlyDisabledReason(props) &&
        !noSelection(props) &&
        !props.disableBpEditing
      );
    },
    run: ctx => {
      getEditCommandProps(ctx).handleReverseComplementSelection?.();
    }
  },
  {
    id: "reverseComplementEntireSequence",
    label: "reverseComplementEntireSequence",
    isVisible: ctx => !isProteinEditingDisabled(getEditCommandProps(ctx)),
    isEnabled: ctx => {
      const props = getEditCommandProps(ctx);
      return !getReadOnlyDisabledReason(props) && getSequenceLength(props) > 0;
    },
    run: ctx => {
      getEditCommandProps(ctx).handleReverseComplementSequence?.();
    }
  },
  {
    id: "sequenceCase",
    label: "Case",
    ui: {
      name: "Case"
    },
    isVisible: ctx => !isProtein(getEditCommandProps(ctx)),
    run: () => undefined
  },
  {
    id: "hotkeyDialog",
    label: "View Editor Hotkeys",
    ui: {
      name: "View Editor Hotkeys"
    },
    run: ctx => {
      getEditCommandProps(ctx).openHotkeyDialog?.();
    }
  },
  {
    id: "createMenuHolder",
    label: "Create",
    ui: {
      name: "Create",
      submenu: (ctx: Parameters<CommandDefinition["run"]>[0]) => {
        const runtimeProps = getEditCommandProps(ctx);
        return [
          "newFeature",
          "newPart",
          "newTranslation",
          "newReverseTranslation",
          "newPrimer",
          "createNewFromSubsequence",
          ...(runtimeProps.getAdditionalCreateOpts
            ? runtimeProps.getAdditionalCreateOpts(runtimeProps) || []
            : [])
        ];
      }
    },
    isVisible: ctx => {
      const props = getEditCommandProps(ctx);
      return !(isProtein(props) && props.readOnly);
    },
    run: () => undefined
  },
  {
    id: "setRowViewSequenceSpacing",
    label: "Spacing (in Sequence Map)",
    ui: {
      name: (ctx: Parameters<CommandDefinition["run"]>[0]) => {
        const runtimeProps = getEditCommandProps(ctx);
        return (
          <div data-test="setRowViewSequenceSpacing">
            Spacing (in Sequence Map)
            <div style={{ paddingLeft: 11, paddingRight: 11, paddingTop: 3 }}>
              <Slider
                stepSize={1}
                onChange={(v: number) => {
                  runtimeProps.updateSequenceSpacing?.(v);
                }}
                value={Number(runtimeProps.charWidth)}
                max={16}
                min={8}
                labelStepSize={1}
              ></Slider>
            </div>
          </div>
        );
      }
    },
    run: () => undefined
  },
  {
    id: "fullSequenceTranslations",
    label: "Full Sequence Translation",
    isVisible: ctx => !isProtein(getEditCommandProps(ctx)),
    run: () => undefined
  },
  {
    id: "useGtgAndCtgAsStartCodons",
    label: "Use GTG And CTG As Start Codons",
    ui: {
      name: (ctx: Parameters<CommandDefinition["run"]>[0]) =>
        isRna(getEditCommandProps(ctx))
          ? "Use GUG And CUG As Start Codons"
          : "Use GTG And CTG As Start Codons",
      isActive: ctx => Boolean(getEditCommandProps(ctx).useAdditionalOrfStartCodons)
    },
    isVisible: ctx => !isProtein(getEditCommandProps(ctx)),
    run: ctx => {
      getEditCommandProps(ctx).useAdditionalOrfStartCodonsToggle?.();
    }
  },
  {
    id: "minOrfSizeCmd",
    label: "Minimum ORF Size",
    ui: {
      name: (ctx: Parameters<CommandDefinition["run"]>[0]) => {
        const runtimeProps = getEditCommandProps(ctx);
        return (
          <div data-test="min-orf-size" style={{ display: "flex" }}>
            Minimum ORF Size:
            <input
              type="number"
              className={classnames(Classes.INPUT, "minOrfSizeInput")}
              onChange={function (event: { target: { value: string } }) {
                let minimumOrfSize = parseInt(
                  (event.target as HTMLInputElement).value,
                  10
                );
                if (!minimumOrfSize) {
                  minimumOrfSize = 0;
                }
                if (!(minimumOrfSize > -1)) minimumOrfSize = -minimumOrfSize;
                runtimeProps.annotationVisibilityShow?.("orfs");
                runtimeProps.minimumOrfSizeUpdate?.(minimumOrfSize);
              }}
              value={runtimeProps.minimumOrfSize}
            />
          </div>
        );
      }
    },
    run: () => undefined
  },
  {
    id: "sequenceAA_allFrames",
    label: "All Frames",
    ui: {
      name: "All Frames",
      isActive: ctx => {
        const frameTranslations = getEditCommandProps(ctx).frameTranslations || {};
        return frameTranslations["1"] && frameTranslations["2"] && frameTranslations["3"];
      }
    },
    run: ctx => {
      const runtimeProps = getEditCommandProps(ctx);
      const frameTranslations = getFrameTranslationsState(runtimeProps);
      if (
        frameTranslations["1"] &&
        frameTranslations["2"] &&
        frameTranslations["3"]
      ) {
        runtimeProps.frameTranslationToggleOff?.("1");
        runtimeProps.frameTranslationToggleOff?.("2");
        runtimeProps.frameTranslationToggleOff?.("3");
      } else {
        runtimeProps.annotationVisibilityShow?.("translations");
        runtimeProps.frameTranslationToggleOn?.("1");
        runtimeProps.frameTranslationToggleOn?.("2");
        runtimeProps.frameTranslationToggleOn?.("3");
      }
    }
  },
  {
    id: "sequenceAAReverse_allFrames",
    label: "All Reverse Frames",
    ui: {
      name: "All Reverse Frames",
      isActive: ctx => {
        const frameTranslations = getEditCommandProps(ctx).frameTranslations || {};
        return (
          frameTranslations["-1"] &&
          frameTranslations["-2"] &&
          frameTranslations["-3"]
        );
      }
    },
    isVisible: ctx => !isProtein(getEditCommandProps(ctx)),
    run: ctx => {
      const runtimeProps = getEditCommandProps(ctx);
      const frameTranslations = getFrameTranslationsState(runtimeProps);
      if (
        frameTranslations["-1"] &&
        frameTranslations["-2"] &&
        frameTranslations["-3"]
      ) {
        runtimeProps.frameTranslationToggleOff?.("-1");
        runtimeProps.frameTranslationToggleOff?.("-2");
        runtimeProps.frameTranslationToggleOff?.("-3");
      } else {
        runtimeProps.annotationVisibilityShow?.("translations");
        runtimeProps.frameTranslationToggleOn?.("-1");
        runtimeProps.frameTranslationToggleOn?.("-2");
        runtimeProps.frameTranslationToggleOn?.("-3");
      }
    }
  },
  ...[
    { id: "sequenceAA_frame1", frame: "1", label: "Frame 1" },
    { id: "sequenceAA_frame2", frame: "2", label: "Frame 2" },
    { id: "sequenceAA_frame3", frame: "3", label: "Frame 3" },
    { id: "sequenceAAReverse_frame1", frame: "-1", label: "Frame -1" },
    { id: "sequenceAAReverse_frame2", frame: "-2", label: "Frame -2" },
    { id: "sequenceAAReverse_frame3", frame: "-3", label: "Frame -3" }
  ].map<CommandDefinition>(({ id, frame, label }) => ({
    id,
    label,
    ui: {
      name: label,
      isActive: ctx => Boolean(getEditCommandProps(ctx).frameTranslations?.[frame])
    },
    run: ctx => {
      const runtimeProps = getEditCommandProps(ctx);
      if (!runtimeProps.frameTranslations?.[frame]) {
        runtimeProps.annotationVisibilityShow?.("translations");
      }
      runtimeProps.frameTranslationToggle?.(frame);
    }
  })),
  {
    id: "newFeature",
    label: "newFeature",
    hotkeys: ["mod+k"],
    ui: {
      hotkeyProps: { preventDefault: true }
    },
    isVisible: ctx => {
      const runtimeProps = getEditCommandProps(ctx);
      return !(
        runtimeProps.readOnly ||
        !runtimeProps.annotationsToSupport ||
        !runtimeProps.annotationsToSupport.features
      );
    },
    isEnabled: ctx =>
      !getReadOnlyDisabledReason(getEditCommandProps(ctx)) &&
      getSequenceLength(getEditCommandProps(ctx)) > 0,
    run: ctx => {
      getEditCommandProps(ctx).handleNewFeature?.();
    }
  },
  {
    id: "newPart",
    label: "newPart",
    hotkeys: ["mod+l"],
    ui: {
      hotkeyProps: { preventDefault: true }
    },
    isVisible: ctx => {
      const runtimeProps = getEditCommandProps(ctx);
      return !(
        runtimeProps.readOnly ||
        !runtimeProps.annotationsToSupport ||
        !runtimeProps.annotationsToSupport.parts
      );
    },
    isEnabled: ctx =>
      !getReadOnlyDisabledReason(getEditCommandProps(ctx)) &&
      getSequenceLength(getEditCommandProps(ctx)) > 0,
    run: ctx => {
      getEditCommandProps(ctx).handleNewPart?.();
    }
  },
  {
    id: "newPrimer",
    label: "newPrimer",
    isVisible: ctx => {
      const runtimeProps = getEditCommandProps(ctx);
      return !(
        runtimeProps.readOnly ||
        !runtimeProps.annotationsToSupport ||
        !runtimeProps.annotationsToSupport.primers
      );
    },
    isEnabled: ctx =>
      !getReadOnlyDisabledReason(getEditCommandProps(ctx)) &&
      getSequenceLength(getEditCommandProps(ctx)) > 0,
    run: ctx => {
      getEditCommandProps(ctx).handleNewPrimer?.();
    }
  },
  {
    id: "toggleShowGCContent",
    label: "Percent GC Content of Selection",
    ui: {
      name: "Percent GC Content of Selection",
      isActive: ctx => Boolean(getEditCommandProps(ctx).showGCContent)
    },
    run: ctx => {
      const runtimeProps = getEditCommandProps(ctx);
      runtimeProps.toggleShowGCContent?.(!runtimeProps.showGCContent);
    }
  },
  {
    id: "toggleSequenceMapFontUpper",
    label: "Upper Case",
    hotkeys: ["ctrl+option+plus"],
    ui: {
      name: "Upper Case",
      isActive: ctx =>
        getEditCommandProps(ctx).uppercaseSequenceMapFont === "uppercase"
    },
    run: ctx => {
      getEditCommandProps(ctx).updateSequenceCase?.("uppercase");
      window.toastr.success("Sequence Case View Changed");
    }
  },
  {
    id: "toggleSequenceMapFontRaw",
    label: "No Preference",
    hotkeys: ["ctrl+option+="],
    ui: {
      name: "No Preference",
      isActive: ctx =>
        getEditCommandProps(ctx).uppercaseSequenceMapFont === "noPreference"
    },
    run: ctx => {
      getEditCommandProps(ctx).updateSequenceCase?.("noPreference");
      window.toastr.success("Sequence Case View Changed");
    }
  },
  {
    id: "toggleSequenceMapFontLower",
    label: "Lower Case",
    hotkeys: ["ctrl+option+-"],
    ui: {
      name: "Lower Case",
      isActive: ctx =>
        getEditCommandProps(ctx).uppercaseSequenceMapFont === "lowercase"
    },
    run: ctx => {
      getEditCommandProps(ctx).updateSequenceCase?.("lowercase");
      window.toastr.success("Sequence Case View Changed");
    }
  },
  {
    id: "circular",
    label: "Circular",
    ui: {
      name: "Circular",
      isActive: ctx => isCircularSequence(getEditCommandProps(ctx))
    },
    isVisible: ctx => !isProteinEditingDisabled(getEditCommandProps(ctx)),
    isEnabled: ctx => !getReadOnlyDisabledReason(getEditCommandProps(ctx)),
    run: ctx => {
      getEditCommandProps(ctx).updateCircular?.(true);
    }
  },
  {
    id: "toggleCircular",
    label: "Circular",
    ui: {
      name: "Circular",
      isActive: ctx => isCircularSequence(getEditCommandProps(ctx))
    },
    run: ctx => {
      getEditCommandProps(ctx).updateCircular?.(true);
    }
  },
  {
    id: "linear",
    label: "Linear",
    ui: {
      name: "Linear",
      isActive: ctx => !isCircularSequence(getEditCommandProps(ctx))
    },
    isVisible: ctx => !isEditingDisabled(getEditCommandProps(ctx)),
    isEnabled: ctx => !getReadOnlyDisabledReason(getEditCommandProps(ctx)),
    run: ctx => {
      getEditCommandProps(ctx).updateCircular?.(false);
    }
  },
  {
    id: "toggleLinear",
    label: "Linear",
    ui: {
      name: "Linear",
      isActive: ctx => !isCircularSequence(getEditCommandProps(ctx))
    },
    run: ctx => {
      getEditCommandProps(ctx).updateCircular?.(false);
    }
  },
  {
    id: "rotateToCaretPosition",
    label: "rotateToCaretPosition",
    hotkeys: ["mod+b"],
    isVisible: ctx => !isProteinEditingDisabled(getEditCommandProps(ctx)),
    isEnabled: ctx => {
      const runtimeProps = getEditCommandProps(ctx);
      return (
        !getReadOnlyDisabledReason(runtimeProps) &&
        (runtimeProps.caretPosition !== -1 || "You must first place cursor") &&
        (isCircularSequence(runtimeProps) || "Disabled for Linear Sequences") &&
        getSequenceLength(runtimeProps) > 0
      );
    },
    run: ctx => {
      getEditCommandProps(ctx).handleRotateToCaretPosition?.();
    }
  }
];

export const cirularityCommandDefs: LegacyCommandDefinitions = {
  circular: {
    isHidden: isProteinEditingDisabled,
    isDisabled: getReadOnlyDisabledReason,
    handler: props => asRuntimeProps(props).updateCircular(true),
    isActive: props => isCircularSequence(props)
  },
  linear: {
    isHidden: isEditingDisabled,
    isDisabled: getReadOnlyDisabledReason,
    handler: props => asRuntimeProps(props).updateCircular(false),
    isActive: props => !isCircularSequence(props)
  }
};
