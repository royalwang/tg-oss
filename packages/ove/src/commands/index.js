import { oveCommandFactory } from "../utils/commandUtils";
import {
  legacyCommandDefinitions as commandDefs,
  legacyCommandRegistryDefinitions
} from "./legacyCommandDefinitions";

export { commandDefs, legacyCommandRegistryDefinitions };
export const legacyCommandDefinitions = commandDefs;

export default instance =>
  oveCommandFactory(instance, legacyCommandRegistryDefinitions);
