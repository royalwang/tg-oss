import { createLengthsToHideReducer } from "./utils/createLengthsToHideReducer";

const featureLengthsToHide = createLengthsToHideReducer(
  "updateFeatureLengthsToHide",
  "toggleFeatureLengthsToHide",
  800
);

export const updateFeatureLengthsToHide = featureLengthsToHide.update;
export const toggleFeatureLengthsToHide = featureLengthsToHide.toggle;

export default featureLengthsToHide.reducer;
