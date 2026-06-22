import { showContextMenu } from "@teselagen/ui";
import { createReducer } from "redux-act";

import type {
  SelectedAnnotation,
  SelectedAnnotationsState
} from "./sharedState";
import createAction from "./utils/createMetaAction";

type ContextMenuMeta = unknown;

type ContextMenuEvent = {
  preventDefault: () => void;
  stopPropagation: () => void;
};

export const annotationSelect = createAction("VE_ANNOTATION_SELECT");
export const updateSelectedAnnotation = createAction(
  "VE_ANNOTATION_UPDATE_SELECTED"
);
export const annotationDeselect = createAction("VE_ANNOTATION_DESELECT");
export const annotationDeselectAll = createAction("VE_ANNOTATION_DESELECT_ALL");

export function replacementLayerRightClicked(
  {
    event,
    annotation
  }: {
    event: ContextMenuEvent;
    annotation: SelectedAnnotation;
  },
  meta: ContextMenuMeta
) {
  event.preventDefault();
  event.stopPropagation();
  return function (dispatch: (action: unknown) => void) {
    const items = [
      {
        text: "Remove Edit",
        onClick: function () {
          dispatch({
            type: "REPLACEMENT_LAYER_DELETE",
            meta,
            payload: { ...annotation }
          });
        }
      }
    ];

    showContextMenu(items, undefined, event);
  };
}

const initialSelectedAnnotationsState: SelectedAnnotationsState = {
  idMap: {},
  idStack: []
};

function removeAnnotationId(
  idStack: Array<string | number>,
  idToRemove: string | number
) {
  return idStack.filter(id => id !== idToRemove);
}

export default createReducer<SelectedAnnotationsState>(
  {
    [annotationSelect]: (
      state: SelectedAnnotationsState,
      payload: SelectedAnnotation
    ) => {
      if (!payload.id) {
        throw new Error("Annotation must have an id!");
      }

      return {
        idMap: {
          ...state.idMap,
          [payload.id]: payload
        },
        idStack: [...state.idStack, payload.id]
      };
    },
    [annotationDeselect]: (
      state: SelectedAnnotationsState,
      payload: SelectedAnnotation | string | number
    ) => {
      const id =
        typeof payload === "object" && payload !== null && "id" in payload
          ? payload.id
          : payload;
      const idMap = { ...state.idMap };
      delete idMap[String(id)];

      return {
        idMap,
        idStack: removeAnnotationId(state.idStack, id)
      };
    },
    [updateSelectedAnnotation]: (
      state: SelectedAnnotationsState,
      payload: SelectedAnnotation
    ) => {
      const id = String(payload.id);
      const currentAnnotation = state.idMap[id];
      if (!currentAnnotation) {
        return state;
      }

      return {
        idMap: {
          ...state.idMap,
          [id]: {
            ...currentAnnotation,
            ...payload
          }
        },
        idStack: state.idStack
      };
    },
    [annotationDeselectAll]: () => {
      return initialSelectedAnnotationsState;
    }
  },
  initialSelectedAnnotationsState
);
