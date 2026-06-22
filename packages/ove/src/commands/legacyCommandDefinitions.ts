import type { LegacyCommandDefinitions } from "../registries/legacyCommandAdapter";
import { legacyCommandDefsToRegistryDefinitions } from "../registries/legacyCommandAdapter";
import {
  additionalAnnotationCommandsDefs,
  annotationCommandRegistryDefinitions,
  annotationToggleCommandDefs,
  deleteAnnotationCommandDefs,
  editAnnotationCommandDefs,
  labelToggleCommandDefs,
  viewPropertiesCommandDefs
} from "./annotationCommandDefs";
import {
  cirularityCommandDefs,
  editCommandDefs,
  editCommandRegistryDefinitions
} from "./editCommandDefs";
import {
  fileCommandDefs,
  fileCommandRegistryDefinitions
} from "./fileCommandDefs";
import {
  labelCommandDefs,
  labelCommandRegistryDefinitions
} from "./labelCommandDefs";
import {
  toolCommandDefs,
  toolCommandRegistryDefinitions
} from "./toolCommandDefs";

export const registryNativeCommandDefinitions = [
  ...annotationCommandRegistryDefinitions,
  ...editCommandRegistryDefinitions,
  ...fileCommandRegistryDefinitions,
  ...toolCommandRegistryDefinitions,
  ...labelCommandRegistryDefinitions
];

function omitLegacyDefinitions(
  commandDefinitions: LegacyCommandDefinitions,
  commandIdsToOmit: string[]
): LegacyCommandDefinitions {
  return Object.entries(commandDefinitions).reduce<LegacyCommandDefinitions>(
    (acc, [commandId, commandDef]) => {
      if (!commandIdsToOmit.includes(commandId)) {
        acc[commandId] = commandDef;
      }
      return acc;
    },
    {}
  );
}

const legacyOnlyCommandDefinitionsSource: LegacyCommandDefinitions = {
  ...additionalAnnotationCommandsDefs,
  ...cirularityCommandDefs,
  ...annotationToggleCommandDefs,
  ...editCommandDefs
};

export const legacyOnlyCommandDefinitions = omitLegacyDefinitions(
  legacyOnlyCommandDefinitionsSource,
  registryNativeCommandDefinitions.map(command => command.id)
);

export const legacyCommandDefinitions: LegacyCommandDefinitions = {
  ...legacyOnlyCommandDefinitions,
  ...viewPropertiesCommandDefs,
  ...editAnnotationCommandDefs,
  ...deleteAnnotationCommandDefs,
  ...labelToggleCommandDefs,
  ...fileCommandDefs,
  ...toolCommandDefs,
  ...labelCommandDefs
};

export const legacyCommandRegistryDefinitions = [
  ...legacyCommandDefsToRegistryDefinitions(legacyOnlyCommandDefinitions, {
    idPrefix: "",
    group: "ove"
  }),
  ...registryNativeCommandDefinitions.map(command => ({
    ...command,
    group: command.group ?? "ove"
  }))
];
