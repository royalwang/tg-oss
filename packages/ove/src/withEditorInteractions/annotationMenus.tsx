import * as React from "react";

import { some } from "lodash-es";
import { showConfirmationDialog } from "@teselagen/ui";

type AnnotationMenuEvent = {
  preventDefault?(): void;
  stopPropagation?(): void;
  target?: {
    closest?(selector: string): unknown;
  } | null;
  persist?(): void;
};

type MenuAnnotation = {
  start?: number;
  end?: number;
  type?: string;
  forward?: boolean;
  name?: string;
  isOrf?: boolean;
  isEditLocked?: boolean | string;
  isWrappedAddon?: boolean;
  overlapsSelf?: boolean;
  [key: string]: unknown;
};

type AnnotationMenuArgs = {
  annotation: MenuAnnotation;
  event?: AnnotationMenuEvent;
};

type AnnotationMenuDependencies = {
  props: {
    readOnly?: boolean;
    annotationsToSupport?: {
      parts?: boolean;
    };
    sequenceData?: {
      parts?: MenuAnnotation[] | Record<string, MenuAnnotation>;
    };
    selectionLayerUpdate(selection: Record<string, unknown>): void;
    upsertPart?(part: Record<string, unknown>): void;
    annotationVisibilityToggle?(type: string): void;
  };
  getSelectionMenuOptions(annotation: MenuAnnotation): any[];
  annotationClicked(args: {
    annotation: MenuAnnotation;
    event: Record<string, any>;
  }): void;
  warningDoubleClicked(args: {
    event: unknown;
    annotation: MenuAnnotation;
    doNotStopPropagation?: boolean;
  }): void;
  showDialog(options: Record<string, any>): void;
};

function getIsFromRowView(event?: AnnotationMenuEvent) {
  return !!event?.target?.closest?.(".veRowView");
}

function createSelectionUpdate(
  props: AnnotationMenuDependencies["props"],
  annotation: MenuAnnotation,
  event?: AnnotationMenuEvent,
  extra: Record<string, unknown> = {}
) {
  props["selectionLayerUpdate"]({
    isFromRowView: getIsFromRowView(event),
    start: annotation["start"],
    end: annotation["end"],
    ...extra
  });
}

export function getEditDeleteHandlers(
  type: string,
  annotation: MenuAnnotation
) {
  return [
    ...(annotation["isEditLocked"]
      ? [
          {
            shouldDismissPopover: false,
            text: (
              <div
                style={{
                  fontSize: 11,
                  fontStyle: "italic",
                  color: "rgba(0,0,0,.5)"
                }}
              >
                {typeof annotation["isEditLocked"] === "string"
                  ? annotation["isEditLocked"]
                  : "Note: This Annotation is Locked"}
              </div>
            )
          }
        ]
      : []),
    `edit${type}`,
    ...(annotation["isEditLocked"] ? [] : [`delete${type}`])
  ];
}

export function buildPartRightClickMenu(
  { annotation, event }: AnnotationMenuArgs,
  deps: AnnotationMenuDependencies
) {
  createSelectionUpdate(deps.props, annotation, event, {
    isWrappedAddon: annotation["isWrappedAddon"],
    overlapsSelf: annotation["overlapsSelf"]
  });
  return [
    ...getEditDeleteHandlers("Part", annotation),
    "--",
    ...deps.getSelectionMenuOptions(annotation),
    "--",
    "showRemoveDuplicatesDialogParts",
    "viewPartProperties"
  ];
}

export function buildWarningRightClickMenu(
  { annotation, event }: AnnotationMenuArgs,
  deps: AnnotationMenuDependencies
) {
  createSelectionUpdate(deps.props, annotation, event);
  return [
    {
      text: "View Warning Details",
      onClick: (warningEvent: unknown) => {
        deps.warningDoubleClicked({
          event: warningEvent,
          annotation,
          doNotStopPropagation: true
        });
      }
    },
    "--",
    ...deps.getSelectionMenuOptions(annotation)
  ];
}

export function buildFeatureRightClickMenu(
  { annotation, event }: AnnotationMenuArgs,
  deps: AnnotationMenuDependencies
) {
  createSelectionUpdate(deps.props, annotation, event);
  event?.persist?.();
  const {
    readOnly,
    annotationsToSupport: { parts } = {}
  } = deps.props;

  return [
    ...getEditDeleteHandlers("Feature", annotation),
    ...deps.getSelectionMenuOptions(annotation),
    ...(readOnly
      ? []
      : [
          ...(parts
            ? [
                "--",
                {
                  text: "Make a Part from Feature",
                  onClick: async () => {
                    const { sequenceData, upsertPart } = deps.props;
                    if (
                      some(sequenceData?.["parts"], (part: MenuAnnotation) => {
                        return (
                          part["start"] === annotation["start"] &&
                          part["end"] === annotation["end"]
                        );
                      })
                    ) {
                      const doAction = await showConfirmationDialog({
                        text: "A part already exists that matches this feature's range. Do you want to make one anyways?",
                        confirmButtonText: "Create Part",
                        canEscapeKeyCancel: true
                      });
                      if (!doAction) return;
                    }
                    upsertPart?.({
                      start: annotation["start"],
                      end: annotation["end"],
                      type: annotation["type"],
                      forward: annotation["forward"],
                      name: annotation["name"]
                    });
                  }
                }
              ]
            : []),
          {
            text: "Merge With Another Feature",
            onClick: () => {
              deps.annotationClicked({
                annotation,
                event: { ...event, shiftHeld: true }
              });
              deps.showDialog({
                dialogType: "MergeFeaturesDialog"
              });
            }
          },
          "showRemoveDuplicatesDialogFeatures",
          "--"
        ]),
    "toggleCdsFeatureTranslations",
    "--",
    "viewFeatureProperties"
  ];
}

export function buildPrimerRightClickMenu(
  { annotation, event }: AnnotationMenuArgs,
  deps: AnnotationMenuDependencies
) {
  createSelectionUpdate(deps.props, annotation, event);
  return [
    ...getEditDeleteHandlers("Primer", annotation),
    ...deps.getSelectionMenuOptions(annotation),
    "showRemoveDuplicatesDialogPrimers",
    "viewPrimerProperties"
  ];
}

export function buildOrfRightClickMenu(
  { annotation, event }: AnnotationMenuArgs,
  deps: AnnotationMenuDependencies
) {
  createSelectionUpdate(deps.props, annotation, event);
  return [
    "toggleOrfTranslations",
    ...deps.getSelectionMenuOptions(annotation),
    "viewOrfProperties"
  ];
}

export function buildTranslationRightClickMenu(
  { annotation, event }: AnnotationMenuArgs,
  deps: AnnotationMenuDependencies
) {
  event?.preventDefault?.();
  event?.stopPropagation?.();
  const { annotationVisibilityToggle } = deps.props;
  createSelectionUpdate(deps.props, annotation, event);
  if (annotation["isOrf"]) {
    return [
      {
        text: "Hide ORF Translations",
        onClick: () => {
          annotationVisibilityToggle?.("orfTranslations");
        }
      },
      "viewOrfProperties"
    ];
  }
  return [
    "deleteTranslation",
    ...deps.getSelectionMenuOptions(annotation),
    "viewTranslationProperties"
  ];
}
