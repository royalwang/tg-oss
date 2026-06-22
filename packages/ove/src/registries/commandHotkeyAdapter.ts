import type { CommandDefinition } from "../core/types";

export type LegacyHotkeyDefinition = {
  combo: string | string[];
  label: string;
};

export type LegacyHotkeyDefinitions = Record<string, LegacyHotkeyDefinition>;

export type LegacyHotkeyHandlers = Record<string, (event: KeyboardEvent) => void>;

export function commandDefinitionsToHotkeyDefs(
  commandDefinitions: CommandDefinition[]
): LegacyHotkeyDefinitions {
  return commandDefinitions.reduce<LegacyHotkeyDefinitions>((acc, command) => {
    if (command.hotkeys?.length) {
      acc[command.id] = {
        combo: command.hotkeys.length === 1 ? command.hotkeys[0] : command.hotkeys,
        label: command.label
      };
    }
    return acc;
  }, {});
}

export function commandDefinitionsToHotkeyHandlers(
  commandDefinitions: CommandDefinition[],
  executeCommand: (
    commandId: string,
    contextInfo: { event: KeyboardEvent; viaHotkey: true }
  ) => void | Promise<void>
): LegacyHotkeyHandlers {
  return commandDefinitions.reduce<LegacyHotkeyHandlers>((acc, command) => {
    if (command.hotkeys?.length) {
      acc[command.id] = event => {
        void executeCommand(command.id, { event, viaHotkey: true });
      };
    }
    return acc;
  }, {});
}
