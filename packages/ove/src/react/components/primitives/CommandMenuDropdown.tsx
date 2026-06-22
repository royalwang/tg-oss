import { Menu } from "@blueprintjs/core";
import { createCommandMenu } from "@teselagen/ui";
import * as React from "react";

import { resolveEditorRegistries } from "../../../registries";
import type { CommandDefinition, EditorRegistries } from "../../../core/types";
import { createUiCommandsFromCommandDefinitions } from "../../../utils/commandUtils";

export type CommandMenuDropdownProps = Record<string, unknown> & {
  commandDefinitions: CommandDefinition[];
  menuDefinition: unknown;
  registries?: EditorRegistries;
  useTicks?: boolean;
  omitIcons?: boolean;
  transformMenuDefinition?(menuDefinition: unknown): unknown;
};

export function CommandMenuDropdown({
  commandDefinitions,
  menuDefinition,
  registries,
  useTicks,
  omitIcons,
  transformMenuDefinition,
  ...editorProps
}: CommandMenuDropdownProps) {
  const commands = createUiCommandsFromCommandDefinitions(
    commandDefinitions,
    editorProps,
    {
      registries: resolveEditorRegistries(registries)
    }
  );

  return (
    <Menu>
      {createCommandMenu(
        transformMenuDefinition
          ? transformMenuDefinition(menuDefinition)
          : menuDefinition,
        commands,
        {
          useTicks,
          omitIcons
        }
      )}
    </Menu>
  );
}
