import { createLengthsToHideReducer } from "./utils/createLengthsToHideReducer";

const primerLengthsToHide = createLengthsToHideReducer(
  "updatePrimerLengthsToHide",
  "togglePrimerLengthsToHide",
  40
);

export const updatePrimerLengthsToHide = primerLengthsToHide.update;
export const togglePrimerLengthsToHide = primerLengthsToHide.toggle;

export default primerLengthsToHide.reducer;
