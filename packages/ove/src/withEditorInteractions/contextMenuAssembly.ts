import Clipboard from "clipboard";
import { jsonToGenbank } from "@teselagen/bio-parsers";
import { map } from "lodash-es";
import {
  getAminoAcidStringFromSequenceString,
  getComplementSequenceAndAnnotations,
  getReverseComplementSequenceAndAnnotations,
  getSequenceDataBetweenRange
} from "@teselagen/sequence-utils";
import { showContextMenu } from "@teselagen/ui";

import {
  copyOptionsMenu,
  createNewAnnotationMenu
} from "../MenuBar/defaultConfig";
import { getSelFromWrappedAddon } from "../utils/editorUtils";

type ClipboardInstance = {
  destroy(): void;
};

type ClipboardHandles = Record<string, ClipboardInstance | undefined>;

type InteractionSequenceData = {
  sequence: string;
  proteinSequence?: string;
  circular?: boolean;
  features?: Record<string, unknown> | unknown[];
  parts?: Record<string, unknown> | unknown[];
  [key: string]: unknown;
};

type InteractionCopyOptions = {
  partialFeatures?: boolean;
  partialParts?: boolean;
  features?: boolean;
  parts?: boolean;
  [key: string]: unknown;
};

type InteractionSelectionLayer = {
  overlapsSelf?: boolean;
  [key: string]: unknown;
};

type InteractionAnnotation = {
  overlapsSelf?: boolean;
  [key: string]: unknown;
};

type InteractionProps = Record<string, any> & {
  editorName: string;
  sequenceData: InteractionSequenceData;
  selectionLayer: InteractionSelectionLayer;
  annotation?: InteractionAnnotation;
  store: {
    getState(): {
      VectorEditor: Record<
        string,
        {
          sequenceData: InteractionSequenceData;
          copyOptions: InteractionCopyOptions;
          selectionLayer: InteractionSelectionLayer;
        }
      >;
    };
  };
};

type CopyMenuBuilderOptions = {
  props: InteractionProps;
  handleCopy: EventListener;
  handleCut: EventListener;
  insertHelper: Record<string, unknown>;
  clipboardHandles: ClipboardHandles;
  sequenceDataToCopyRef: { current?: Record<string, any> };
  setSequenceDataToCopy(value?: Record<string, any>): void;
  setIsCut(value: boolean): void;
  getGenbankFromSelection(
    selectedSeqData: Record<string, any>,
    sequenceData: Record<string, any>
  ): Record<string, any>;
};

type RightClickEnhancerOptions = {
  props: Record<string, any>;
  commandEnhancer: unknown;
  ConnectedMenu: unknown;
  handleCopy: EventListener;
  handleCut: EventListener;
};

function registerClipboardListener(
  clipboardHandles: ClipboardHandles,
  handleKey: string,
  className: string,
  builder: () => ClipboardInstance
) {
  clipboardHandles[handleKey] = builder();
  return {
    className,
    willUnmount: () => {
      clipboardHandles[handleKey]?.destroy();
    }
  };
}

function createMakeTextCopyable({
  props,
  clipboardHandles,
  sequenceDataToCopyRef,
  setSequenceDataToCopy,
  setIsCut
}: CopyMenuBuilderOptions) {
  return function makeTextCopyable(
    handleKey: string,
    transformFunc: (
      selectedSeqData: Record<string, any>,
      sequenceData: Record<string, any>
    ) => Record<string, any>,
    className: string,
    action = "copy"
  ) {
    return registerClipboardListener(
      clipboardHandles,
      handleKey,
      className,
      () =>
        new Clipboard(`.${className}`, {
          action: () => action,
          text: () => {
            setIsCut(action === "cut");
            const { editorName, store } = props;
            const { sequenceData, copyOptions, selectionLayer } =
              store.getState().VectorEditor[editorName];

            const selectedSeqData = getSequenceDataBetweenRange(
              sequenceData,
              getSelFromWrappedAddon(
                selectionLayer,
                sequenceData["sequence"].length
              ),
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
            );
            const sequenceDataToCopy = transformFunc(
              selectedSeqData,
              sequenceData
            );
            sequenceDataToCopyRef.current = sequenceDataToCopy;
            setSequenceDataToCopy(sequenceDataToCopy);

            if (window.Cypress) {
              window.Cypress.textToCopy = sequenceDataToCopy["textToCopy"];
              window.Cypress.seqDataToCopy = sequenceDataToCopy;
            }
            return (
              String(sequenceDataToCopy["textToCopy"] || "") ||
              String(sequenceDataToCopy["sequence"] || "")
            );
          }
        })
    );
  };
}

export function buildCopyOptions({
  props,
  handleCopy,
  handleCut,
  insertHelper,
  clipboardHandles,
  sequenceDataToCopyRef,
  setSequenceDataToCopy,
  setIsCut,
  getGenbankFromSelection
}: CopyMenuBuilderOptions) {
  const { sequenceData, readOnly, disableBpEditing, selectionLayer } = props;
  const { isProtein } = sequenceData;

  document.body.addEventListener("copy", handleCopy, { once: true });
  document.body.addEventListener("cut", handleCut, { once: true });

  const makeTextCopyable = createMakeTextCopyable({
    props,
    handleCopy,
    handleCut,
    insertHelper,
    clipboardHandles,
    sequenceDataToCopyRef,
    setSequenceDataToCopy,
    setIsCut,
    getGenbankFromSelection
  });

  const aaCopy = {
    text: "Copy AA Sequence",
    ...makeTextCopyable(
      "openVeCopyAA",
      selectedSeqData => {
        const textToCopy = isProtein
          ? String(selectedSeqData["proteinSequence"] || "").toUpperCase()
          : getAminoAcidStringFromSequenceString(
              String(selectedSeqData["sequence"] || "")
            );
        return {
          ...selectedSeqData,
          textToCopy
        };
      },
      "openVeCopyAA"
    )
  };

  return [
    ...(readOnly || disableBpEditing
      ? []
      : [
          {
            text: "Replace",
            ...insertHelper
          },
          {
            text: "Cut",
            ...makeTextCopyable(
              "openVeCut",
              s => ({
                ...s,
                textToCopy: isProtein ? s["proteinSequence"] : s["sequence"]
              }),
              "openVeCut",
              "cut"
            )
          }
        ]),
    {
      text:
        props.annotation?.["overlapsSelf"] || selectionLayer["overlapsSelf"]
          ? "Copy Wrapped Range"
          : "Copy",
      submenu: [
        ...(isProtein ? [aaCopy] : []),
        {
          text: isProtein ? "Copy DNA Bps" : "Copy",
          ...makeTextCopyable(
            "openVeCopy2",
            s => ({ ...s, textToCopy: s["sequence"] }),
            "openVeCopy2"
          )
        },
        {
          text: "Copy Genbank For Selection",
          ...makeTextCopyable(
            "openVeCopyGenbankForSelection",
            getGenbankFromSelection,
            "openVeCopyGenbankForSelection"
          )
        },
        {
          text: isProtein
            ? "Copy Reverse Complement DNA Bps"
            : "Copy Reverse Complement",
          ...makeTextCopyable(
            "openVeCopyReverse",
            getReverseComplementSequenceAndAnnotations,
            "openVeCopyReverse"
          )
        },
        ...(isProtein ? [] : [aaCopy]),
        {
          text: "Copy Reverse Complement AA Sequence",
          ...makeTextCopyable(
            "openVeCopyAAReverse",
            selectedSeqData => {
              const revSeqData =
                getReverseComplementSequenceAndAnnotations(selectedSeqData);
              const textToCopy = isProtein
                ? String(revSeqData["proteinSequence"] || "").toUpperCase()
                : getAminoAcidStringFromSequenceString(
                    String(revSeqData["sequence"] || "")
                  );
              return {
                ...revSeqData,
                textToCopy
              };
            },
            "openVeCopyAAReverse"
          )
        },
        {
          text: isProtein ? "Copy Complement DNA Bps" : "Copy Complement",
          ...makeTextCopyable(
            "openVeCopyComplement",
            getComplementSequenceAndAnnotations,
            "openVeCopyComplement"
          )
        },
        copyOptionsMenu
      ]
    }
  ];
}

export function buildSelectionMenuOptions(
  annotation: Record<string, any>,
  options: CopyMenuBuilderOptions
) {
  return [
    ...buildCopyOptions({
      ...options,
      props: {
        ...options.props,
        annotation
      }
    }),
    createNewAnnotationMenu,
    "--",
    "selectInverse",
    "--",
    "reverseComplementSelection",
    "complementSelection",
    {
      cmd: "changeCaseCmd",
      text: "Change Case",
      submenu: ["upperCaseSelection", "lowerCaseSelection"]
    }
  ];
}

export function createRightClickActionEnhancer({
  props,
  commandEnhancer,
  ConnectedMenu,
  handleCopy,
  handleCut
}: RightClickEnhancerOptions) {
  return function enhanceRightClickAction(action: any, key: string) {
    return (opts: Record<string, any>) => {
      const { rightClickOverrides = {} } = props;
      const items = action(opts);
      const e = (items && items["_event"]) || opts["event"] || opts;
      if (e.target) {
        e.target?.closest(".veVectorInteractionWrapper")?.focus();
      }
      const lastFocusedEl = document.activeElement;

      e.preventDefault && e.preventDefault();
      e.stopPropagation && e.stopPropagation();
      const override = rightClickOverrides[key];
      showContextMenu(
        override ? override(items, opts, props) : items,
        [commandEnhancer],
        e,
        () => {
          document.body.removeEventListener("cut", handleCut);
          document.body.removeEventListener("copy", handleCopy);
          if (lastFocusedEl) {
            (lastFocusedEl as HTMLElement).focus();
          }
        },
        opts,
        ConnectedMenu
      );
    };
  };
}

export function getGenbankFromSelection(
  selectedSeqData: Record<string, any>,
  sequenceData: Record<string, any>
) {
  const spansEntireSeq =
    String(sequenceData["sequence"] || "").length ===
    String(selectedSeqData["sequence"] || "").length;
  const feats = map<Record<string, any>>(selectedSeqData["features"]);
  const just1Feat = feats.length === 1;

  return {
    ...selectedSeqData,
    textToCopy: jsonToGenbank({
      ...selectedSeqData,
      name: spansEntireSeq
        ? selectedSeqData["name"]
        : just1Feat
          ? feats[0]["name"]
          : `${selectedSeqData["name"]}_partial`,
      circular: spansEntireSeq ? selectedSeqData["circular"] : false
    })
  };
}
