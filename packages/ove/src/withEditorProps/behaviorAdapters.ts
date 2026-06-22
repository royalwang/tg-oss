const {
  anyToJson,
  jsonToFasta,
  jsonToGenbank,
  cleanUpTeselagenJsonForExport
} = require("@teselagen/bio-parsers");
const { showConfirmationDialog } = require("@teselagen/ui");
const { Intent } = require("@blueprintjs/core");
const FileSaver = require("file-saver");
const domtoimage = require("dom-to-image");
const {
  getComplementSequenceAndAnnotations,
  insertSequenceDataAtPositionOrRange,
  rotateSequenceDataToPosition,
  tidyUpSequenceData,
  getReverseComplementSequenceAndAnnotations
} = require("@teselagen/sequence-utils");
const { getRangeLength, invertRange, normalizeRange } = require("@teselagen/range-utils");
const shortid = require("shortid");

const {
  hideDialog,
  showAddOrEditAnnotationDialog,
  showDialog
} = require("../GlobalDialogUtils");
const updateEditor = require("../updateEditor").default;
import type { LegacyBehaviorProps } from "./types";

async function getSaveDialogEl() {
  return new Promise(resolve => {
    showDialog({
      dialogType: "PrintDialog",
      props: {
        dialogProps: {
          title: "Generating Image to Save...",
          isCloseButtonShown: false
        },
        addPaddingBottom: true,
        hideLinearCircularToggle: true,
        hidePrintButton: true
      }
    });

    const id = setInterval(() => {
      const componentToPrint = document.querySelector(".bp3-dialog");
      if (componentToPrint) {
        clearInterval(id);
        resolve(componentToPrint);
      }
    }, 1000);
  });
}

async function generatePngFromPrintDialog(props: LegacyBehaviorProps) {
  const saveDialog: any = await getSaveDialogEl();
  const printArea = saveDialog.querySelector(".bp3-dialog-body");

  const result = await domtoimage
    .toBlob(printArea)
    .then((blob: Blob) => blob)
    .catch((error: unknown) => {
      console.error(error);
      return error;
    });

  hideDialog();
  return result;
}

function truncateOriginSpanners(
  annotations: Record<string, any>[],
  sequenceLength: number
) {
  return annotations.map(annotation => {
    const { start = 0, end = 0 } = annotation;
    if (start > end) {
      return {
        ...annotation,
        end: sequenceLength - 1
      };
    }
    return annotation;
  });
}

function normalizeAnnotationCollection(
  annotations: Record<string, any>[] | Record<string, any> | undefined
) {
  if (!annotations) return [];
  return Array.isArray(annotations) ? annotations : Object.values(annotations);
}

function truncateOriginSpanningAnnotations(seqData: Record<string, any>) {
  const {
    features = [],
    parts = [],
    translations = [],
    primers = [],
    sequence
  } = seqData;
  return {
    ...seqData,
    features: truncateOriginSpanners(
      normalizeAnnotationCollection(features),
      sequence.length
    ),
    parts: truncateOriginSpanners(
      normalizeAnnotationCollection(parts),
      sequence.length
    ),
    translations: truncateOriginSpanners(
      normalizeAnnotationCollection(translations),
      sequence.length
    ),
    primers: truncateOriginSpanners(
      normalizeAnnotationCollection(primers),
      sequence.length
    )
  };
}

function hasAnnotationThatSpansOrigin({
  features = [],
  parts = [],
  translations = [],
  primers = []
}: Record<string, any>) {
  return (
    doAnySpanOrigin(normalizeAnnotationCollection(features)) ||
    doAnySpanOrigin(normalizeAnnotationCollection(parts)) ||
    doAnySpanOrigin(normalizeAnnotationCollection(translations)) ||
    doAnySpanOrigin(normalizeAnnotationCollection(primers))
  );
}

function doAnySpanOrigin(annotations: Record<string, any>[]) {
  return annotations.some(({ start = 0, end = 0 }) => {
    if (start > end) return true;
    return false;
  });
}

function jsonToJson(incomingJson: Record<string, any>, options?: Record<string, any>) {
  const { getAcceptedInsertChars } = options || {};
  return JSON.stringify(
    require("lodash-es").omit(
      cleanUpTeselagenJsonForExport(
        tidyUpSequenceData(incomingJson, {
          doNotRemoveInvalidChars: true,
          annotationsAsObjects: false,
          getAcceptedInsertChars
        })
      ),
      [
        "sequenceFragments",
        "sequenceFeatures",
        "cutsites",
        "orfs",
        "filteredParts",
        "filteredFeatures",
        "filteredPrimers"
      ]
    )
  );
}

export const handleSave =
  (props: LegacyBehaviorProps) =>
  async (opts: Record<string, any> = {}) => {
    const {
      onSave,
      onSaveAs,
      generatePng,
      readOnly,
      alwaysAllowSave,
      sequenceData,
      lastSavedIdUpdate,
      getAcceptedInsertChars
    } = props;
    const saveHandler = opts["isSaveAs"] ? onSaveAs || onSave : onSave;

    const updateLastSavedIdToCurrent = () => {
      lastSavedIdUpdate(sequenceData["stateTrackingId"]);
    };

    if (generatePng) {
      opts["pngFile"] = await generatePngFromPrintDialog(props);
    }

    const promiseOrValue =
      (!readOnly || alwaysAllowSave || opts["isSaveAs"]) &&
      saveHandler &&
      saveHandler(
        opts,
        tidyUpSequenceData(sequenceData, {
          doNotRemoveInvalidChars: true,
          annotationsAsObjects: true,
          getAcceptedInsertChars
        }),
        props,
        updateLastSavedIdToCurrent
      );

    if (promiseOrValue && promiseOrValue.then) {
      return promiseOrValue.then(updateLastSavedIdToCurrent);
    }
    return promiseOrValue;
  };

export const handleInverse = (props: LegacyBehaviorProps) => () => {
  const {
    sequenceLength,
    selectionLayer,
    caretPosition,
    selectionLayerUpdate,
    caretPositionUpdate
  } = props;

  if (sequenceLength <= 0) return false;

  if (selectionLayer.start > -1) {
    if (getRangeLength(selectionLayer, sequenceLength) === sequenceLength) {
      caretPositionUpdate(selectionLayer.start);
    } else {
      selectionLayerUpdate(invertRange(selectionLayer, sequenceLength));
    }
  } else if (caretPosition > -1) {
    selectionLayerUpdate(
      normalizeRange(
        {
          start: caretPosition,
          end: caretPosition - 1
        },
        sequenceLength
      )
    );
  } else {
    selectionLayerUpdate({
      start: 0,
      end: sequenceLength - 1
    });
  }
  return undefined;
};

export const updateCircular =
  (props: LegacyBehaviorProps) => async (isCircular: boolean) => {
    const { _updateCircular, updateSequenceData, sequenceData } = props;

    if (!isCircular && hasAnnotationThatSpansOrigin(sequenceData)) {
      const doAction = await showConfirmationDialog({
        intent: Intent.DANGER,
        confirmButtonText: "Truncate Annotations",
        canEscapeKeyCancel: true,
        text: "Careful! Origin spanning annotations will be truncated. Are you sure you want to make the sequence linear?"
      });
      if (!doAction) return;

      updateSequenceData(truncateOriginSpanningAnnotations(sequenceData), {
        batchUndoStart: true
      });
    }

    _updateCircular?.(isCircular, { batchUndoEnd: true });
  };

export const importSequenceFromFile =
  (props: LegacyBehaviorProps) =>
  async (file: File, opts: Record<string, any> = {}) => {
    const { onImport } = props;
    const result = await anyToJson(file, { acceptParts: true, ...opts });
    const failed = !result[0].success;
    const messages = result[0].messages;

    if (Array.isArray(messages)) {
      messages.forEach((msg: string) => {
        const type = msg.substr(0, 20).toLowerCase().includes("error")
          ? failed
            ? "error"
            : "warning"
          : "info";
        window.toastr[type](msg);
      });
    }

    if (failed) {
      window.toastr.error(
        "Error importing sequence(s). See console for more errors"
      );
      console.error("Seq import results:", result);
      return;
    }

    if (result.length > 1) {
      showDialog({
        dialogType: "MultipleSeqsDetectedOnImportDialog",
        props: {
          finishDisplayingSeq,
          results: result
        }
      });
      return;
    }

    return finishDisplayingSeq(result[0].parsedSequence);

    async function finishDisplayingSeq(seqData: Record<string, any>) {
      let sequenceData = seqData;
      if (onImport) {
        const importedSequenceData = await onImport(sequenceData, file, props);
        if (!importedSequenceData) return;
        sequenceData = importedSequenceData;
      }

      if (!sequenceData) return;

      sequenceData["stateTrackingId"] = shortid();
      updateEditor(
        {
          getState: () => ({ VectorEditor: { [props["editorName"]]: props } }),
          dispatch: props["dispatch"]
        },
        props["editorName"],
        { sequenceData }
      );
      props["flipActiveTabFromLinearOrCircularIfNecessary"]?.(
        sequenceData["circular"]
      );
      window.toastr.success("Sequence Imported");
    }
  };

export const exportSequenceToFile =
  (props: LegacyBehaviorProps) =>
  (format: string, options?: Record<string, any>) => {
    const { sequenceData } = props;
    let convert;
    let fileExt;

    if (format === "genbank") {
      convert = jsonToGenbank;
      fileExt = "gb";
    } else if (format === "genpept") {
      convert = jsonToGenbank;
      fileExt = "gp";
    } else if (format === "teselagenJson") {
      convert = jsonToJson;
      fileExt = "json";
    } else if (format === "fasta") {
      convert = jsonToFasta;
      fileExt = "fasta";
    } else {
      console.error(`Invalid export format: '${format}'`);
      return;
    }

    const blob = new Blob([convert(sequenceData, options)], {
      type: "text/plain"
    });
    const filename = `${sequenceData.name || "Untitled_Sequence"}.${fileExt}`;
    FileSaver.saveAs(blob, filename);
    window.toastr.success("File Downloaded Successfully");
  };

export const wrappedInsertSequenceDataAtPositionOrRange =
  (props: LegacyBehaviorProps) =>
  async (
    sequenceDataToInsertArg: Record<string, any>,
    existingSequenceDataArg: Record<string, any>,
    caretPositionOrRangeArg: Record<string, any>,
    optionsArg?: Record<string, any>
  ) => {
    const {
      sequenceDataToInsert,
      existingSequenceData,
      caretPositionOrRange,
      options
    } = props["beforeSequenceInsertOrDelete"]
      ? (await props["beforeSequenceInsertOrDelete"](
          tidyUpSequenceData(sequenceDataToInsertArg, {
            getAcceptedInsertChars: props["getAcceptedInsertChars"]
          }),
          tidyUpSequenceData(existingSequenceDataArg, {
            getAcceptedInsertChars: props["getAcceptedInsertChars"]
          }),
          caretPositionOrRangeArg,
          optionsArg
        )) || {}
      : {};

    return [
      insertSequenceDataAtPositionOrRange(
        sequenceDataToInsert || sequenceDataToInsertArg,
        existingSequenceData || existingSequenceDataArg,
        caretPositionOrRange || caretPositionOrRangeArg,
        options || optionsArg
      ),
      options || optionsArg || {}
    ];
  };

export const upsertTranslation =
  (props: LegacyBehaviorProps) => async (translationToUpsert: Record<string, any>) => {
    if (!translationToUpsert) return;

    const { _upsertTranslation, sequenceData } = props;
    if (
      !translationToUpsert["id"] &&
      normalizeAnnotationCollection(sequenceData["translations"]).some(
        (existingTranslation: Record<string, any>) => {
          return (
            existingTranslation["translationType"] === "User Created" &&
            existingTranslation["start"] === translationToUpsert["start"] &&
            existingTranslation["end"] === translationToUpsert["end"] &&
            !!translationToUpsert["forward"] ===
              !!existingTranslation["forward"]
          );
        }
      )
    ) {
      const doAction = await showConfirmationDialog({
        confirmButtonText: "Create Translation",
        canEscapeKeyCancel: true,
        text: "This region has already been translated. Are you sure you want to make another translation for it?"
      });
      if (!doAction) return;
    }

    _upsertTranslation?.(translationToUpsert);
  };

export const selectAll = (props: LegacyBehaviorProps) => () => {
  const { sequenceLength, selectionLayerUpdate } = props;
  if (sequenceLength > 0) {
    selectionLayerUpdate({
      start: 0,
      end: sequenceLength - 1
    });
  }
};

export function buildNewAnnotationHandlerFactories() {
  return ["Part", "Feature", "Primer"].reduce<Record<string, any>>(
    (acc, key) => {
      acc[`handleNew${key}`] = (props: LegacyBehaviorProps) => () => {
        const { readOnly, selectionLayer, caretPosition, sequenceData } = props;

        if (readOnly) {
          window.toastr.warning(
            `Sorry, Can't Create New ${key}s in Read-Only Mode`
          );
          return;
        }

        const rangeToUse =
          selectionLayer.start > -1
            ? { ...selectionLayer, id: undefined }
            : caretPosition > -1
              ? {
                  start: caretPosition,
                  end: sequenceData.isProtein ? caretPosition + 2 : caretPosition
                }
              : {
                  start: 0,
                  end: sequenceData.isProtein ? 2 : 0
                };

        showAddOrEditAnnotationDialog({
          type: key.toLowerCase(),
          annotation: {
            ...rangeToUse,
            forward: !(selectionLayer.forward === false)
          }
        });
      };
      return acc;
    },
    {}
  );
}

export const handleRotateToCaretPosition =
  (props: LegacyBehaviorProps) => () => {
    const {
      caretPosition,
      readOnly,
      sequenceData,
      updateSequenceData,
      caretPositionUpdate
    } = props;

    if (readOnly || caretPosition < 0) return;
    updateSequenceData(rotateSequenceDataToPosition(sequenceData, caretPosition));
    caretPositionUpdate(0);
  };

export const handleReverseComplementSelection =
  (props: LegacyBehaviorProps) => async () => {
    const {
      sequenceData,
      updateSequenceData,
      wrappedInsertSequenceDataAtPositionOrRange,
      selectionLayer
    } = props;

    if (!(selectionLayer.start > -1)) return;

    const reversedSeqData = getReverseComplementSequenceAndAnnotations(
      sequenceData,
      {
        range: selectionLayer
      }
    );
    const [newSeqData] = await wrappedInsertSequenceDataAtPositionOrRange(
      reversedSeqData,
      sequenceData,
      selectionLayer,
      {
        maintainOriginSplit: true
      }
    );
    updateSequenceData(newSeqData);
  };

export const handleComplementSelection =
  (props: LegacyBehaviorProps) => async () => {
    const {
      sequenceData,
      updateSequenceData,
      selectionLayer,
      wrappedInsertSequenceDataAtPositionOrRange
    } = props;

    if (!(selectionLayer.start > -1)) return;

    const comp = getComplementSequenceAndAnnotations(sequenceData, {
      range: selectionLayer
    });
    const [newSeqData] = await wrappedInsertSequenceDataAtPositionOrRange(
      comp,
      sequenceData,
      selectionLayer,
      {
        maintainOriginSplit: true
      }
    );
    updateSequenceData(newSeqData);
  };

export const handleReverseComplementSequence =
  (props: LegacyBehaviorProps) => () => {
    const { sequenceData, updateSequenceData } = props;
    updateSequenceData(getReverseComplementSequenceAndAnnotations(sequenceData));
    window.toastr.success("Reverse Complemented Sequence Successfully");
  };

export const handleComplementSequence =
  (props: LegacyBehaviorProps) => () => {
    const { sequenceData, updateSequenceData } = props;
    updateSequenceData(getComplementSequenceAndAnnotations(sequenceData));
    window.toastr.success("Complemented Sequence Successfully");
  };
