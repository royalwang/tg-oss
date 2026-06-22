import * as React from "react";

import { showConfirmationDialog } from "@teselagen/ui";

import { showAddOrEditAnnotationDialog } from "../GlobalDialogUtils";

type LegacySelectionLayer = {
  start?: number;
  end?: number;
  forceUpdate?: unknown;
  [key: string]: any;
};

type LegacyAnnotation = {
  id?: string;
  start?: number;
  end?: number;
  name?: string;
  message?: string;
  annotationTypePlural?: string;
  topSnipPosition?: unknown;
  bottomSnipPosition?: unknown;
  [key: string]: any;
};

type LegacyInteractionEvent = {
  altKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  target?: {
    closest?(selector: string): unknown;
  } | null;
  preventDefault?(): void;
  stopPropagation?(): void;
};

type LegacyInteractionProps = {
  selectionLayer?: LegacySelectionLayer;
  ignoreGapsOnHighlight?: boolean;
  caretPosition?: number;
  caretPositionUpdate(position: number): void;
  selectionLayerUpdate(selectionLayer: LegacySelectionLayer): void;
  annotationSelect(annotation: LegacyAnnotation): void;
  annotationDeselectAll(value: unknown): void;
  propertiesViewTabUpdate(tabId: string, annotation: LegacyAnnotation): void;
  doubleClickOverrides?: Record<string, (args: any) => unknown>;
};

type AnnotationClickOptions = {
  event: LegacyInteractionEvent;
  annotation: LegacyAnnotation;
  props: LegacyInteractionProps;
  updateSelectionOrCaret(
    shiftHeld: boolean | undefined,
    newRangeOrCaret: unknown
  ): void;
};

type AnnotationDoubleClickOptions = {
  event: LegacyInteractionEvent;
  annotation: LegacyAnnotation;
};

function focusInteractionWrapper(event: LegacyInteractionEvent) {
  if (event.target) {
    (event.target?.closest?.(".veVectorInteractionWrapper") as
      | { focus?(): void }
      | undefined)?.focus?.();
  }
}

export function updateCaretPositionIfChanged(
  props: LegacyInteractionProps,
  position: number
) {
  const { caretPosition = -1 } = props;
  if (caretPosition === position) {
    return;
  }
  props.caretPositionUpdate(position);
}

export function updateSelectionLayerIfChanged(
  props: LegacyInteractionProps,
  newSelection?: LegacySelectionLayer
) {
  const {
    selectionLayer = { start: -1, end: -1 },
    ignoreGapsOnHighlight
  } = props;

  if (!newSelection) return;

  const { start, end, forceUpdate } = newSelection;
  if (
    selectionLayer.start === start &&
    selectionLayer.end === end &&
    selectionLayer.forceUpdate === forceUpdate
  ) {
    return;
  }

  props.selectionLayerUpdate({
    ...newSelection,
    start,
    end,
    ignoreGaps: ignoreGapsOnHighlight
  });
}

export function handleAnnotationClick({
  event,
  annotation,
  props,
  updateSelectionOrCaret
}: AnnotationClickOptions) {
  focusInteractionWrapper(event);
  event.preventDefault?.();
  event.stopPropagation?.();

  const {
    annotationSelect,
    selectionLayer = {},
    annotationDeselectAll,
    propertiesViewTabUpdate
  } = props;

  let forceUpdate;
  if (annotation.start! > -1 && event.altKey) {
    forceUpdate = selectionLayer.forceUpdate === "end" ? "start" : "end";
  }

  updateSelectionOrCaret(Boolean(event.shiftKey || event.metaKey), {
    ...annotation,
    isFromRowView: !!event?.target?.closest?.(".veRowView"),
    ...(forceUpdate && { forceUpdate })
  });

  if (!event.shiftKey) {
    annotationDeselectAll(undefined);
  }
  if (annotation.id) {
    annotationSelect(annotation);
  }
  if (annotation.annotationTypePlural) {
    propertiesViewTabUpdate(annotation.annotationTypePlural, annotation);
  }
}

export function handleCutsiteClick({
  event,
  annotation,
  props,
  updateSelectionOrCaret
}: AnnotationClickOptions) {
  event.preventDefault?.();
  event.stopPropagation?.();
  const { annotationSelect, annotationDeselectAll } = props;
  updateSelectionOrCaret(
    Boolean(event.shiftKey),
    event.metaKey
      ? annotation
      : event.altKey
        ? annotation.bottomSnipPosition
        : annotation.topSnipPosition
  );
  annotationDeselectAll(undefined);
  annotationSelect(annotation);
}

export function handleWarningDoubleClick({
  event,
  annotation,
  props,
  updateSelectionOrCaret,
  doNotStopPropagation
}: AnnotationClickOptions & { doNotStopPropagation?: boolean }) {
  if (!doNotStopPropagation) {
    event.preventDefault?.();
    event.stopPropagation?.();
  }
  const { annotationSelect, annotationDeselectAll } = props;
  showConfirmationDialog({
    cancelButtonText: null,
    confirmButtonText: "OK",
    canEscapeKeyCancel: true,
    text: (
      <div style={{ wordBreak: "break-word" }}>
        <h3>{annotation.name}:</h3>
        {annotation.message}
      </div>
    )
  });
  updateSelectionOrCaret(Boolean(event.shiftKey), annotation);
  annotationDeselectAll(undefined);
  annotationSelect(annotation);
}

export function handleAnnotationDoubleClick(
  type: "feature" | "part" | "primer",
  props: LegacyInteractionProps,
  { event, annotation }: AnnotationDoubleClickOptions
) {
  const overrideKey = `${type}DoubleClicked`;
  const { doubleClickOverrides = {} } = props;
  let preventDefault;
  if (doubleClickOverrides[overrideKey]) {
    preventDefault = doubleClickOverrides[overrideKey]({
      annotation,
      event
    });
  }
  if (!preventDefault) {
    event.preventDefault?.();
    event.stopPropagation?.();
    showAddOrEditAnnotationDialog({ type, annotation });
  }
}
