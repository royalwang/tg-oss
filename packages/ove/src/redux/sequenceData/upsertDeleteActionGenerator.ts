import { omit } from "lodash-es";
import uuid from "shortid";

import type { EditorAnnotation } from "../../core/types";
import type { SequenceAnnotationMap } from "../sharedState";

type UpsertDeletePayload<TAnnotation extends EditorAnnotation> =
  | TAnnotation
  | string
  | Array<TAnnotation | string>;

type ReducerHandler<TState, TPayload> = (
  state: TState,
  payload: TPayload
) => TState;

type ActionToken = string | { toString(): string };

export default function upsertDeleteActionGenerator<
  TAnnotation extends EditorAnnotation
>(upsertAction: ActionToken, deleteAction: ActionToken) {
  return {
    [upsertAction.toString()]: (
      state: SequenceAnnotationMap<TAnnotation>,
      payload: TAnnotation
    ) => {
      const idToUse = payload.id || uuid();
      return {
        ...state,
        [idToUse]: { ...(state[idToUse] || {}), ...payload, id: idToUse }
      };
    },
    [deleteAction.toString()]: (
      state: SequenceAnnotationMap<TAnnotation>,
      payload: UpsertDeletePayload<TAnnotation>
    ) => {
      const ids = Array.isArray(payload)
        ? payload.map(val => {
            return typeof val === "string" ? val : val.id || val;
          })
        : [typeof payload === "string" ? payload : payload.id || payload];

      return omit(state, ids.map(String));
    }
  } as Record<string, ReducerHandler<SequenceAnnotationMap<TAnnotation>, any>>;
}
