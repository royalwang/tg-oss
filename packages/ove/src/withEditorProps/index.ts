import {
  createConnectedEditorMapper,
  type LegacyConnectToEditorMapper
} from "./connectionAdapters";
import {
  fakeActionOverrides,
  getCombinedActions,
  mapDispatchToEditorActions,
  type LegacyActionAdapterOwnProps
} from "./actionAdapters";
import { connect } from "react-redux";
import { withEditorPropsNoRedux } from "./connectionAdapters";
import { createWithEditorPropsEnhancer } from "./enhancerAssembly";

export { fakeActionOverrides, getCombinedActions } from "./actionAdapters";
export { exportSequenceToFile, handleInverse, handleSave, importSequenceFromFile, updateCircular } from "./behaviorAdapters";
export { withEditorPropsNoRedux } from "./connectionAdapters";

type LegacyDispatch = (action: Record<string, any>) => void;

const withEditorProps = createWithEditorPropsEnhancer(mapDispatchToActions);

export default withEditorProps;

export function mapDispatchToActions(
  dispatch: LegacyDispatch,
  ownProps: LegacyActionAdapterOwnProps
) {
  return mapDispatchToEditorActions(dispatch, ownProps);
}

export const connectToEditor = (fn?: LegacyConnectToEditorMapper) => {
  return connect(createConnectedEditorMapper(fn), mapDispatchToActions);
};
