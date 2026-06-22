import { commandDefinitionsToHotkeyDefs } from "../registries/commandHotkeyAdapter";
import { legacyCommandRegistryDefinitions } from "./legacyCommandDefinitions";

export default function getOveHotkeyDefs() {
  return commandDefinitionsToHotkeyDefs(legacyCommandRegistryDefinitions);
}
