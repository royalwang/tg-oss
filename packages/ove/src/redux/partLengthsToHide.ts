import { createLengthsToHideReducer } from "./utils/createLengthsToHideReducer";

const partLengthsToHide = createLengthsToHideReducer(
  "updatePartLengthsToHide",
  "togglePartLengthsToHide",
  800
);

export const updatePartLengthsToHide = partLengthsToHide.update;
export const togglePartLengthsToHide = partLengthsToHide.toggle;

export default partLengthsToHide.reducer;
