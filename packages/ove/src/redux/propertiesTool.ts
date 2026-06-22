import type { PropertiesToolState } from "./sharedState";
import createAction from "./utils/createMetaAction";
import createMergedDefaultStateReducer from "./utils/createMergedDefaultStateReducer";

export const propertiesViewTabUpdate = createAction("propertiesViewTabUpdate");

type AnnotationSelection = {
  id?: string | number;
} | string | number | undefined;

export default createMergedDefaultStateReducer<PropertiesToolState>(
  {
    [propertiesViewTabUpdate]: (
      state,
      tabId: string,
      selectedAnnotationOrAnnotationId?: AnnotationSelection
    ) => {
      return {
        ...state,
        selectedAnnotationId: selectedAnnotationOrAnnotationId
          ? (selectedAnnotationOrAnnotationId as { id?: string | number }).id ||
            selectedAnnotationOrAnnotationId
          : undefined,
        tabId
      };
    }
  },
  {
    tabId: "general"
  }
);
