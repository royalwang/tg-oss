import { createRegistry } from "../core/registries";
import type { CommandDefinition } from "../core/types";
import {
  legacyCommandDefsToRegistryDefinitions,
  type LegacyCommandDefinitions
} from "./legacyCommandAdapter";

export function createLegacyCommandRegistry(
  legacyCommandDefs: LegacyCommandDefinitions,
  options: { idPrefix?: string; group?: string } = {}
) {
  return createRegistry<CommandDefinition>(
    legacyCommandDefsToRegistryDefinitions(legacyCommandDefs, options)
  );
}
