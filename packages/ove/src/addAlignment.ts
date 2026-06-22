type AlignmentPayload = Record<string, unknown>;

type AlignmentStore = {
  dispatch(action: {
    type: "UPSERT_ALIGNMENT_RUN";
    payload: AlignmentPayload;
  }): void;
};

export default function addAlignment(
  store: AlignmentStore,
  alignment: AlignmentPayload = {}
) {
  store.dispatch({
    type: "UPSERT_ALIGNMENT_RUN",
    payload: alignment
  });
}
