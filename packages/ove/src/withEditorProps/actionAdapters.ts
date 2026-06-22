import { actions } from "../redux";
import addMetaToActionCreators from "../redux/utils/addMetaToActionCreators";
import type {
  LegacyActionMap,
  LegacyConnectedEditorOwnProps,
  LegacyDispatch,
  LegacySelectionChangePayload,
  LegacySelectionOrCaretChangeHandler
} from "./types";

const { bindActionCreators } = require("redux") as {
  bindActionCreators: (
    actionCreators: LegacyActionMap,
    dispatch: LegacyDispatch
  ) => LegacyActionMap;
};

export type LegacyActionAdapterOwnProps = LegacyConnectedEditorOwnProps & {
  actionOverrides?: () => Record<string, unknown>;
  caretPositionUpdate?: (caretPosition: number) => void;
  onSelectionOrCaretChanged?: LegacySelectionOrCaretChangeHandler;
  selectionLayerUpdate?: (selectionLayer: LegacySelectionChangePayload) => void;
};

const defaultOverrides: Record<string, unknown> = {};

export function fakeActionOverrides() {
  return defaultOverrides;
}

export function getCombinedActions(
  editorName: string,
  dispatch: LegacyDispatch,
  ownProps: LegacyActionAdapterOwnProps,
  actionsMap: LegacyActionMap = actions
) {
  const meta = { editorName };

  let metaActions = addMetaToActionCreators(actionsMap, meta) as LegacyActionMap;
  const overrides: LegacyActionMap = {};

  metaActions = {
    undo: () => {
      window.toastr.success("Undo Successful");
      return {
        type: "VE_UNDO",
        meta: {
          editorName
        }
      };
    },
    redo: () => {
      window.toastr.success("Redo Successful");
      return {
        type: "VE_REDO",
        meta: {
          editorName
        }
      };
    },
    ...metaActions,
    ...overrides
  };

  const actionsToPass: LegacyActionMap = {
    ...metaActions
  };

  function addGenericHook(hookName: string) {
    const oldHook = actionsToPass[hookName];
    actionsToPass[hookName] = (...args: any[]) => {
      const result = oldHook(...args);
      const newHookName = `on_${hookName}`;
      if (ownProps[newHookName]) {
        setTimeout(() => {
          ownProps[newHookName](...args);
        }, 0);
      }
      return result;
    };
  }

  ["setPanelAsActive", "propertiesViewTabUpdate"].forEach(addGenericHook);

  return bindActionCreators(actionsToPass, dispatch);
}

export function mapDispatchToEditorActions(
  dispatch: LegacyDispatch,
  ownProps: LegacyActionAdapterOwnProps
) {
  const { editorName } = ownProps;
  const actionsToPass = getCombinedActions(editorName, dispatch, ownProps);
  const updateSelection =
    ownProps.selectionLayerUpdate || actionsToPass["selectionLayerUpdate"];
  const updateCaret =
    ownProps.caretPositionUpdate || actionsToPass["caretPositionUpdate"];

  return {
    ...actionsToPass,
    selectionLayerUpdate: ownProps.onSelectionOrCaretChanged
      ? (selectionLayer: { start: number; end: number }) => {
          ownProps.onSelectionOrCaretChanged?.({
            selectionLayer,
            caretPosition: -1
          });
          updateSelection(selectionLayer);
        }
      : updateSelection,
    caretPositionUpdate: ownProps.onSelectionOrCaretChanged
      ? (caretPosition: number) => {
          ownProps.onSelectionOrCaretChanged?.({
            caretPosition,
            selectionLayer: { start: -1, end: -1 }
          });
          updateCaret(caretPosition);
        }
      : updateCaret,
    dispatch
  };
}
