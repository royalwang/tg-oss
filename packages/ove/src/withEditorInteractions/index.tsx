import {
  getSequenceDataBetweenRange,
  tidyUpSequenceData
} from "@teselagen/sequence-utils";
import {
  getSequenceWithinRange,
  normalizePositionByRangeLength
} from "@teselagen/range-utils";
import { compose } from "redux";
import { noop } from "lodash-es";
import { Menu } from "@blueprintjs/core";
import { branch } from "recompose";
import React from "react";

import Combokeys from "combokeys";
import { withStore } from "@teselagen/ui";
import withEditorProps from "../withEditorProps";
import createSequenceInputPopup from "./createSequenceInputPopup";
import Keyboard from "./Keyboard";
import {
  editorClicked,
  updateSelectionOrCaret
} from "./clickAndDragUtils";
import { fullSequenceTranslationMenu } from "../MenuBar/viewSubmenu";
import {
  getNodeToRefocus,
  getSelFromWrappedAddon
} from "../utils/editorUtils";

import { showDialog } from "../GlobalDialogUtils";
import {
  bindVectorInteractionKeys,
  createVectorInteractionCommandEnhancer
} from "./keyboardBindings";
import {
  buildSelectionMenuOptions,
  createRightClickActionEnhancer,
  getGenbankFromSelection
} from "./contextMenuAssembly";
import {
  handleAnnotationClick,
  handleAnnotationDoubleClick,
  handleCutsiteClick,
  handleWarningDoubleClick,
  updateCaretPositionIfChanged,
  updateSelectionLayerIfChanged
} from "./interactionState";
import {
  buildFeatureRightClickMenu,
  buildOrfRightClickMenu,
  buildPartRightClickMenu,
  buildPrimerRightClickMenu,
  buildTranslationRightClickMenu,
  buildWarningRightClickMenu
} from "./annotationMenus";

type LegacySelectionLayer = {
  start: number;
  end: number;
  forward?: boolean;
  isWrappedAddon?: boolean;
  overlapsSelf?: boolean;
  forceUpdate?: unknown;
  cursorAtEnd?: boolean;
  [key: string]: any;
};

type LegacySequenceData = {
  sequence: string;
  size?: number;
  circular?: boolean;
  isProtein?: boolean;
  proteinSequence?: string;
  [key: string]: any;
};

type SequenceInsertPayload = {
  sequence?: string;
  proteinSequence?: string;
  isProtein?: boolean;
  textToCopy?: string;
  [key: string]: any;
};

type InteractionAnnotation = {
  start?: number;
  end?: number;
  name?: string;
  bottomStrand?: boolean;
  isWrappedAddon?: boolean;
  overlapsSelf?: boolean;
  [key: string]: unknown;
};

type ClipboardLikeEvent = {
  clipboardData: {
    getData(type: string): string;
    setData(type: string, value: string): void;
  };
  preventDefault(): void;
  target: {
    value?: string;
  };
};

type ContextInfo = {
  event?: {
    target?: EventTarget | null;
  };
  [key: string]: any;
};

type LegacyInteractionProps = Record<string, any> & {
  caretPosition?: number;
  selectionLayer?: LegacySelectionLayer;
  sequenceData?: LegacySequenceData;
  dimensions?: {
    width?: number;
    height?: number;
  };
  tabHeight?: number;
};

const defaultSelectionLayer: LegacySelectionLayer = { start: -1, end: -1 };
const defaultSequenceData: LegacySequenceData = { sequence: "" };

const annotationClickHandlers = [
  "orfClicked",
  "primerClicked",
  "lineageAnnotationClicked",
  "assemblyPieceClicked",
  "translationClicked",
  "primaryProteinSequenceClicked",
  "cutsiteClicked",
  "translationDoubleClicked",
  "deletionLayerClicked",
  "replacementLayerClicked",
  "featureClicked",
  "warningClicked",
  "partClicked",
  "searchLayerClicked"
];

// tnr: because this menu is being rendered outside the main render tree (by blueprint)
// we need to make sure it re-renders whenever the redux state changes
const ConnectedMenu = withEditorProps(({ children = [] }: Record<string, any>) => {
  const childArray = Array.isArray(children) ? children : [children];
  return <Menu>{childArray.map((child: any) => React.cloneElement(child))}</Menu>;
});

function VectorInteractionHOC(Component: any) {
  return class VectorInteractionWrapper extends React.Component<LegacyInteractionProps> {
    combokeys?: {
      bind(keys: string | string[], handler: (event: KeyboardEvent) => void): void;
      detach(): void;
    };
    commandEnhancer?: unknown;
    ConnectedMenu: React.ComponentType<Record<string, any>>;
    node?: HTMLDivElement | null;
    clipboardHandles?: Record<string, any>;
    sequenceDataToCopyRef?: { current?: Record<string, any> };
    sequenceDataToCopy?: SequenceInsertPayload;
    isCut?: boolean;

    constructor(props: LegacyInteractionProps) {
      super(props);
      annotationClickHandlers.forEach(handler => {
        (this as any)[handler] = (...args: any[]) => {
          const { clickOverrides = {} } = this.props;
          let preventDefault;
          const defaultHandler = (this as any)[handler + "_localOverride"]
            ? (this as any)[handler + "_localOverride"]
            : this.annotationClicked;
          if (clickOverrides[handler]) {
            preventDefault = clickOverrides[handler](...args);
          }
          !preventDefault && defaultHandler(...args);
        };
      });

      this.ConnectedMenu = (p: Record<string, any>) => {
        return <ConnectedMenu {...props} {...p} />;
      };
    }

    override componentWillUnmount() {
      this.combokeys && this.combokeys.detach();
    }

    override componentDidMount() {
      if (!this.node) return;
      this.combokeys = new (Combokeys as any)(this.node);
      const combokeys = this.combokeys;
      if (!combokeys) return;
      bindVectorInteractionKeys(combokeys, {
        getProps: () => this.props as any,
        handleDnaInsert: () => {
          void this.handleDnaInsert({});
        },
        handleDnaDelete: () => {
          void this.handleDnaDelete();
        }
      });
      this.commandEnhancer = createVectorInteractionCommandEnhancer(this as any);
    }

    updateSelectionOrCaret = (shiftHeld: boolean, newRangeOrCaret: unknown) => {
      const {
        selectionLayer = defaultSelectionLayer,
        caretPosition,
        sequenceData = defaultSequenceData
      } = this.props;
      const sequenceLength = sequenceData.sequence.length;
      updateSelectionOrCaret({
        doNotWrapOrigin: !sequenceData.circular,
        shiftHeld,
        sequenceLength,
        newRangeOrCaret,
        caretPosition,
        selectionLayer,
        selectionLayerUpdate: this.selectionLayerUpdate as any,
        caretPositionUpdate: this.caretPositionUpdate as any
      });
    };

    handlePaste = async (e: ClipboardLikeEvent) => {
      const {
        caretPosition = -1,
        selectionLayer = defaultSelectionLayer,
        readOnly,
        onPaste,
        disableBpEditing,
        sequenceData = defaultSequenceData,
        maxInsertSize,
        getAcceptedInsertChars
      } = this.props;

      if (disableBpEditing) {
        return this.createDisableBpEditingMsg();
      }
      if (readOnly) {
        return this.createReadOnlyMsg();
      }
      if (!(caretPosition > -1 || selectionLayer.start > -1)) {
        return window.toastr.warning("Please place the cursor before pasting");
      }

      let seqDataToInsert: SequenceInsertPayload;
      if (onPaste) {
        seqDataToInsert = onPaste(e, this.props) as any;
      } else {
        const clipboardData = e.clipboardData;
        let jsonData = clipboardData.getData("application/json");
        if (jsonData) {
          jsonData = JSON.parse(jsonData);
        }
        seqDataToInsert = (jsonData || {
          sequence: clipboardData.getData("text/plain") || e.target.value
        }) as SequenceInsertPayload;
      }
      if (sequenceData.isProtein) {
        seqDataToInsert.isProtein = true;
        if (!seqDataToInsert.proteinSequence) {
          seqDataToInsert.proteinSequence = seqDataToInsert.sequence;
        }
      }

      if (
        maxInsertSize &&
        (seqDataToInsert.proteinSequence || seqDataToInsert.sequence || "").length >
          maxInsertSize
      ) {
        return window.toastr.error(
          `Sorry, the pasted sequence exceeds the maximum allowed length of ${maxInsertSize}`
        );
      }

      seqDataToInsert = tidyUpSequenceData(seqDataToInsert, {
        topLevelSeqData: sequenceData,
        provideNewIdsForAnnotations: true,
        annotationsAsObjects: true,
        noCdsTranslations: true,
        getAcceptedInsertChars
      });
      if (!seqDataToInsert.sequence?.length) {
        return window.toastr.warning("Sorry no valid base pairs to paste");
      }

      await insertAndSelectHelper({
        seqDataToInsert,
        props: this.props
      });

      window.toastr.success("Sequence Pasted Successfully");
      e.preventDefault();
    };

    handleCutOrCopy = (_isCut?: boolean) => async (e: ClipboardLikeEvent) => {
      const isCut = _isCut || this.isCut || false;
      e.preventDefault();
      const {
        onCopy = noop,
        sequenceData = defaultSequenceData,
        selectionLayer = defaultSelectionLayer,
        copyOptions = {},
        disableBpEditing,
        readOnly,
        getAcceptedInsertChars
      } = this.props;
      const onCut = this.props["onCut"] || this.props["onCopy"] || noop;
      const seqData = tidyUpSequenceData(
        this.sequenceDataToCopy ||
          getSequenceDataBetweenRange(
            sequenceData,
            getSelFromWrappedAddon(selectionLayer, sequenceData.sequence.length),
            {
              excludePartial: {
                features: !copyOptions["partialFeatures"],
                parts: !copyOptions["partialParts"]
              },
              exclude: {
                features: !copyOptions["features"],
                parts: !copyOptions["parts"]
              }
            }
          ),
        {
          doNotRemoveInvalidChars: true,
          annotationsAsObjects: true,
          includeProteinSequence: true,
          getAcceptedInsertChars
        }
      );

      if (!(this.sequenceDataToCopy || {}).textToCopy && !seqData.sequence.length) {
        return window.toastr.warning(
          `No Sequence Selected To ${
            isCut && !(readOnly || disableBpEditing) ? "Cut" : "Copy"
          }`
        );
      }

      const textToCopy =
        (this.sequenceDataToCopy || {}).textToCopy !== undefined
          ? this.sequenceDataToCopy?.textToCopy
          : seqData.isProtein
            ? seqData.proteinSequence
            : seqData.sequence;

      seqData.textToCopy = textToCopy;
      e.clipboardData.setData("text/plain", textToCopy);
      e.clipboardData.setData("application/json", JSON.stringify(seqData));
      e.preventDefault();

      if (isCut && !(readOnly || disableBpEditing) && !disableBpEditing) {
        this.handleDnaDelete(false);
        onCut(
          e,
          tidyUpSequenceData(seqData, {
            doNotRemoveInvalidChars: true,
            annotationsAsObjects: true,
            getAcceptedInsertChars
          }),
          this.props
        );
      } else {
        onCopy(e, seqData, this.props);
      }
      document.body.removeEventListener(
        "cut",
        this.handleCut as unknown as EventListener
      );
      document.body.removeEventListener(
        "copy",
        this.handleCopy as unknown as EventListener
      );
      window.toastr.success(
        `Selection ${
          isCut && !(readOnly || disableBpEditing) && !disableBpEditing
            ? "Cut"
            : "Copied"
        }`
      );
      this.sequenceDataToCopy = undefined;
    };

    handleCut = this.handleCutOrCopy(true);

    handleCopy = this.handleCutOrCopy();

    getDuplicateAction = () => {
      if (!this.props["onDuplicate"]) {
        return undefined;
      }
      return {
        action: {
          text: "Create a Duplicate?",
          onClick: () => {
            window.__tgClearAllToasts?.();
            this.props["onDuplicate"](this.props.sequenceData, this.props);
          }
        }
      };
    };

    createDisableBpEditingMsg = () => {
      window.toastr.warning(
        typeof this.props["disableBpEditing"] === "string"
          ? this.props["disableBpEditing"]
          : "Sorry the underlying sequence is locked.",
        this.getDuplicateAction()
      );
    };

    createReadOnlyMsg = () => {
      window.toastr.warning(
        typeof this.props["readOnly"] === "string"
          ? this.props["readOnly"]
          : "Sorry the sequence is Read-Only",
        this.getDuplicateAction()
      );
    };

    handleDnaInsert = async ({ useEventPositioning }: Record<string, any> = {}) => {
      const {
        caretPosition = -1,
        selectionLayer = defaultSelectionLayer,
        sequenceData = defaultSequenceData,
        readOnly,
        disableBpEditing,
        maxInsertSize,
        getAcceptedInsertChars,
        showAminoAcidUnitAsCodon
      } = this.props;
      const sequenceLength = sequenceData.sequence.length;
      const isReplace = selectionLayer.start > -1;
      if (disableBpEditing) {
        return this.createDisableBpEditingMsg();
      }
      if (readOnly) {
        return this.createReadOnlyMsg();
      }
      createSequenceInputPopup({
        useEventPositioning,
        isReplace,
        sequenceData,
        isProtein: sequenceData.isProtein,
        selectionLayer,
        sequenceLength,
        caretPosition,
        maxInsertSize,
        getAcceptedInsertChars,
        showAminoAcidUnitAsCodon,
        handleInsert: async (seqDataToInsert: SequenceInsertPayload) => {
          await insertAndSelectHelper({
            props: this.props,
            seqDataToInsert
          });

          window.toastr.success("Sequence Inserted Successfully");
        }
      });
    };

    handleDnaDelete = async (showToast = true) => {
      const {
        caretPosition = -1,
        selectionLayer = defaultSelectionLayer,
        sequenceData = defaultSequenceData,
        readOnly,
        disableBpEditing,
        updateSequenceData,
        wrappedInsertSequenceDataAtPositionOrRange,
        caretPositionUpdate
      } = this.props;
      const sequenceLength = sequenceData.sequence.length;
      if (disableBpEditing) {
        return this.createDisableBpEditingMsg();
      }
      if (readOnly) {
        return this.createReadOnlyMsg();
      }
      if (sequenceLength > 0) {
        let rangeToDelete = selectionLayer;
        let isCaretAtEndOfSeq;
        if (caretPosition > 0) {
          if (caretPosition === sequenceLength) {
            isCaretAtEndOfSeq = true;
          }
          rangeToDelete = {
            start: normalizePositionByRangeLength(
              caretPosition - (sequenceData.isProtein ? 3 : 1),
              sequenceLength
            ),
            end: normalizePositionByRangeLength(caretPosition - 1, sequenceLength)
          };
        } else if (rangeToDelete.end === sequenceLength - 1) {
          isCaretAtEndOfSeq = true;
        }
        const [newSeqData, { abortSeqChange }] =
          await wrappedInsertSequenceDataAtPositionOrRange(
            {},
            sequenceData,
            rangeToDelete
          );
        if (abortSeqChange) return;
        updateSequenceData(newSeqData);
        caretPositionUpdate(
          isCaretAtEndOfSeq
            ? newSeqData.sequence.length
            : rangeToDelete.start > newSeqData.sequence.length
              ? 0
              : normalizePositionByRangeLength(
                  rangeToDelete.start,
                  newSeqData.sequence.length
                )
        );
        if (showToast) window.toastr.success("Sequence Deleted Successfully");
      }
    };

    caretPositionUpdate = (position: number) => {
      updateCaretPositionIfChanged(this.props as any, position);
    };

    selectionLayerUpdate = (newSelection: LegacySelectionLayer) => {
      updateSelectionLayerIfChanged(this.props as any, newSelection);
    };

    annotationClicked = ({
      event,
      annotation
    }: {
      event: Record<string, any>;
      annotation: Record<string, any>;
    }) => {
      handleAnnotationClick({
        event,
        annotation,
        props: this.props as any,
        updateSelectionOrCaret: this.updateSelectionOrCaret
      });
    };

    cutsiteClicked_localOverride = ({
      event,
      annotation
    }: {
      event: Record<string, any>;
      annotation: Record<string, any>;
    }) => {
      handleCutsiteClick({
        event,
        annotation,
        props: this.props as any,
        updateSelectionOrCaret: this.updateSelectionOrCaret
      });
    };

    warningDoubleClicked = ({
      event,
      annotation,
      doNotStopPropagation
    }: {
      event: Record<string, any>;
      annotation: Record<string, any>;
      doNotStopPropagation?: boolean;
    }) => {
      handleWarningDoubleClick({
        event,
        annotation,
        props: this.props as any,
        updateSelectionOrCaret: this.updateSelectionOrCaret,
        doNotStopPropagation
      });
    };

    insertHelper = {
      onClick: (e: unknown, ctxInfo: ContextInfo) => {
        this.handleDnaInsert({
          useEventPositioning: {
            e,
            nodeToReFocus: getNodeToRefocus(ctxInfo.event?.target)
          }
        });
      }
    };

    getSelectionMenuOptions = (annotation: Record<string, any>) => {
      this.clipboardHandles = this.clipboardHandles || {};
      this.sequenceDataToCopyRef = this.sequenceDataToCopyRef || {};
      return buildSelectionMenuOptions(annotation, {
        props: this.props as any,
        handleCopy: this.handleCopy as unknown as EventListener,
        handleCut: this.handleCut as unknown as EventListener,
        insertHelper: this.insertHelper,
        clipboardHandles: this.clipboardHandles,
        sequenceDataToCopyRef: this.sequenceDataToCopyRef,
        setSequenceDataToCopy: (value?: SequenceInsertPayload) => {
          this.sequenceDataToCopy = value;
        },
        setIsCut: (value: boolean) => {
          this.isCut = value;
        },
        getGenbankFromSelection
      });
    };

    normalizeAction = (
      { event, ...rest }: Record<string, any>,
      handler: (args: Record<string, any>, props: LegacyInteractionProps) => unknown
    ) => {
      event.preventDefault();
      event.stopPropagation();
      return handler({ event, ...rest }, this.props);
    };

    enhanceRightClickAction = (action: any, key: string) =>
      createRightClickActionEnhancer({
        props: this.props as any,
        commandEnhancer: this.commandEnhancer,
        ConnectedMenu: this.ConnectedMenu,
        handleCopy: this.handleCopy as unknown as EventListener,
        handleCut: this.handleCut as unknown as EventListener
      })(action, key);

    selectionLayerRightClicked = this.enhanceRightClickAction(
      ({ annotation }: { annotation: InteractionAnnotation }) => {
        return this.getSelectionMenuOptions({
          isWrappedAddon: annotation["isWrappedAddon"],
          overlapsSelf: annotation["overlapsSelf"],
          start: annotation["start"],
          end: annotation["end"]
        });
      },
      "selectionLayerRightClicked"
    );

    digestLaneRightClicked = this.enhanceRightClickAction(() => {
      return ["newFeature", "newPart"];
    }, "digestLaneRightClicked");

    searchLayerRightClicked = this.enhanceRightClickAction(
      ({ annotation }: { annotation: InteractionAnnotation }) => {
        this.props["selectionLayerUpdate"]({
          start: annotation["start"],
          end: annotation["end"],
          forward: !annotation["bottomStrand"]
        });
        return this.getSelectionMenuOptions({
          start: annotation["start"],
          end: annotation["end"],
          forward: !annotation["bottomStrand"]
        });
      },
      "searchLayerRightClicked"
    );

    backgroundRightClicked = this.enhanceRightClickAction(
      ({
        nearestCaretPos,
        shiftHeld,
        event
      }: {
        nearestCaretPos: number;
        shiftHeld: boolean;
        event: Record<string, any>;
      }) => {
        this.updateSelectionOrCaret(shiftHeld, nearestCaretPos);
        const { readOnly, disableBpEditing } = this.props;
        const menu: any = [
          ...(readOnly || disableBpEditing
            ? []
            : [
                {
                  text: "Insert",
                  ...this.insertHelper
                }
              ]),
          "rotateToCaretPosition",
          "createMenuHolder",
          {
            ...fullSequenceTranslationMenu,
            text: "View Full Sequence Translations"
          }
        ];
        menu._event = event;
        return menu;
      },
      "backgroundRightClicked"
    );

    deletionLayerRightClicked = this.enhanceRightClickAction(
      ({ annotation }: { annotation: Record<string, any> }) => {
        const { editorName, dispatch } = this.props;
        return [
          {
            text: "Remove Deletion",
            onClick: function () {
              dispatch({
                type: "DELETION_LAYER_DELETE",
                meta: { editorName },
                payload: { ...annotation }
              });
            }
          }
        ];
      },
      "deletionLayerRightClicked"
    );

    partRightClicked = this.enhanceRightClickAction(
      ({ annotation, event }: { annotation: Record<string, any>; event: any }) => {
        return buildPartRightClickMenu(
          { annotation, event },
          {
            props: this.props as any,
            getSelectionMenuOptions: this.getSelectionMenuOptions,
            annotationClicked: this.annotationClicked,
            warningDoubleClicked: this.warningDoubleClicked,
            showDialog: showDialog as any
          }
        );
      },
      "partRightClicked"
    );

    warningRightClicked = this.enhanceRightClickAction(
      ({ annotation, event }: { annotation: Record<string, any>; event: any }) => {
        return buildWarningRightClickMenu(
          { annotation, event },
          {
            props: this.props as any,
            getSelectionMenuOptions: this.getSelectionMenuOptions,
            annotationClicked: this.annotationClicked,
            warningDoubleClicked: this.warningDoubleClicked,
            showDialog: showDialog as any
          }
        );
      },
      "warningRightClicked"
    );

    featureRightClicked = this.enhanceRightClickAction(
      ({ annotation, event }: { annotation: Record<string, any>; event: any }) => {
        return buildFeatureRightClickMenu(
          { annotation, event },
          {
            props: this.props as any,
            getSelectionMenuOptions: this.getSelectionMenuOptions,
            annotationClicked: this.annotationClicked,
            warningDoubleClicked: this.warningDoubleClicked,
            showDialog: showDialog as any
          }
        );
      },
      "featureRightClicked"
    );

    cutsiteRightClicked = this.enhanceRightClickAction(
      () => ["viewCutsiteProperties"],
      "cutsiteRightClicked"
    );

    primerRightClicked = this.enhanceRightClickAction(
      ({ annotation, event }: { annotation: Record<string, any>; event: any }) => {
        return buildPrimerRightClickMenu(
          { annotation, event },
          {
            props: this.props as any,
            getSelectionMenuOptions: this.getSelectionMenuOptions,
            annotationClicked: this.annotationClicked,
            warningDoubleClicked: this.warningDoubleClicked,
            showDialog: showDialog as any
          }
        );
      },
      "primerRightClicked"
    );

    orfRightClicked = this.enhanceRightClickAction(
      ({ annotation, event }: { annotation: Record<string, any>; event: any }) => {
        return buildOrfRightClickMenu(
          { annotation, event },
          {
            props: this.props as any,
            getSelectionMenuOptions: this.getSelectionMenuOptions,
            annotationClicked: this.annotationClicked,
            warningDoubleClicked: this.warningDoubleClicked,
            showDialog: showDialog as any
          }
        );
      },
      "orfRightClicked"
    );

    translationRightClicked = this.enhanceRightClickAction(
      ({ annotation, event }: { annotation: Record<string, any>; event: any }) => {
        return buildTranslationRightClickMenu(
          { annotation, event },
          {
            props: this.props as any,
            getSelectionMenuOptions: this.getSelectionMenuOptions,
            annotationClicked: this.annotationClicked,
            warningDoubleClicked: this.warningDoubleClicked,
            showDialog: showDialog as any
          }
        );
      },
      "translationRightClicked"
    );

    featureDoubleClicked = (args: Record<string, any>) =>
      handleAnnotationDoubleClick("feature", this.props as any, args as any);

    partDoubleClicked = (args: Record<string, any>) =>
      handleAnnotationDoubleClick("part", this.props as any, args as any);

    primerDoubleClicked = (args: Record<string, any>) =>
      handleAnnotationDoubleClick("primer", this.props as any, args as any);

    cutsiteDoubleClicked = ({ annotation }: { annotation: InteractionAnnotation }) => {
      (showDialog as any)({
        dialogType: "AdditionalCutsiteInfoDialog",
        props: {
          dialogProps: {
            title: annotation["name"]
          },
          cutsiteOrGroupKey: annotation["name"]
        }
      });
    };

    override render() {
      const {
        closePanelButton,
        selectionLayer = defaultSelectionLayer,
        sequenceData = defaultSequenceData,
        tabHeight = 0
      } = this.props;

      let {
        children: _children,
        vectorInteractionWrapperStyle = {},
        disableEditorClickAndDrag = false,
        ...propsToPass
      } = this.props;
      const { width, height = 0 } = this.props.dimensions || {};
      propsToPass = {
        ...propsToPass,
        width,
        height: height - tabHeight
      };

      const selectedBps = getSequenceWithinRange(
        selectionLayer,
        sequenceData.sequence
      );
      if (!disableEditorClickAndDrag) {
        propsToPass = {
          ...propsToPass,
          selectionLayerRightClicked: this.selectionLayerRightClicked,
          digestLaneRightClicked: this.digestLaneRightClicked,
          searchLayerRightClicked: this.searchLayerRightClicked,
          backgroundRightClicked: this.backgroundRightClicked,
          featureRightClicked: this.featureRightClicked,
          partRightClicked: this.partRightClicked,
          primerRightClicked: this.primerRightClicked,
          featureDoubleClicked: this.featureDoubleClicked,
          partDoubleClicked: this.partDoubleClicked,
          primerDoubleClicked: this.primerDoubleClicked,
          warningDoubleClicked: this.warningDoubleClicked,
          warningRightClicked: this.warningRightClicked,
          orfRightClicked: this.orfRightClicked,
          deletionLayerRightClicked: this.deletionLayerRightClicked,
          cutsiteRightClicked: this.cutsiteRightClicked,
          cutsiteDoubleClicked: this.cutsiteDoubleClicked,
          translationRightClicked: this.translationRightClicked,
          ...annotationClickHandlers.reduce((acc, handler) => {
            acc[handler] = (this as any)[handler];
            return acc;
          }, {} as Record<string, any>),
          editorClicked: (p: Record<string, any>) => {
            (editorClicked as any)({
              ...p,
              updateSelectionOrCaret: this.updateSelectionOrCaret
            });
          }
        };
      }

      return (
        <div
          tabIndex={0}
          ref={c => {
            this.node = c;
          }}
          className="veVectorInteractionWrapper"
          style={{ position: "relative", ...vectorInteractionWrapperStyle }}
          onFocus={(this as any).handleWrapperFocus}
        >
          {closePanelButton}
          <Keyboard
            value={selectedBps}
            onCopy={this.handleCopy}
            onPaste={this.handlePaste}
            onCut={this.handleCut}
          />
          <Component {...propsToPass} />
        </div>
      );
    }
  };
}

const withEditorInteractions = compose(
  withStore,
  withEditorProps,
  branch(
    ({ noInteractions }: Record<string, any>) => !noInteractions,
    VectorInteractionHOC
  )
);

export default withEditorInteractions;

async function insertAndSelectHelper({
  seqDataToInsert,
  props
}: {
  seqDataToInsert: SequenceInsertPayload;
  props: LegacyInteractionProps;
}) {
  const {
    updateSequenceData,
    wrappedInsertSequenceDataAtPositionOrRange,
    sequenceData = defaultSequenceData,
    selectionLayerUpdate,
    caretPosition = -1,
    selectionLayer = defaultSelectionLayer,
    bpLimit
  } = props;
  const [newSeqData, { maintainOriginSplit, abortSeqChange }] =
    await wrappedInsertSequenceDataAtPositionOrRange(
      seqDataToInsert,
      sequenceData,
      caretPosition > -1 ? caretPosition : selectionLayer
    );
  if (abortSeqChange) {
    throw new Error("abortSeqChange");
  }
  if (bpLimit && newSeqData.sequence.length > bpLimit) {
    window.toastr.error(
      `Sorry, you cannot go over the limit of ${bpLimit} base pairs`
    );
    throw new Error("bpLimit exceeded");
  }
  updateSequenceData(newSeqData);
  const seqDataInsertLength =
    seqDataToInsert.sequence?.length ??
    (seqDataToInsert.proteinSequence
      ? seqDataToInsert.proteinSequence.length * 3
      : 0);
  const sequenceSize = sequenceData.size ?? sequenceData.sequence.length;
  const selectionStartDistanceFromEnd =
    Math.min(sequenceSize - selectionLayer.start, seqDataInsertLength) ||
    seqDataInsertLength;

  const newSelectionLayerStart =
    caretPosition > -1
      ? caretPosition
      : selectionLayer.start > selectionLayer.end
        ? maintainOriginSplit
          ? newSeqData.size - selectionStartDistanceFromEnd
          : 0
        : selectionLayer.start;
  const newSelectionLayerEnd =
    newSelectionLayerStart +
    (seqDataToInsert.sequence
      ? seqDataToInsert.sequence.length - 1
      : seqDataToInsert.proteinSequence
        ? seqDataToInsert.proteinSequence.length * 3 - 1
        : 0);
  selectionLayerUpdate({
    start: newSelectionLayerStart,
    end: newSelectionLayerEnd % newSeqData.sequence.length
  });
}
