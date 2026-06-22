import type { CommandContext, CommandDefinition } from "../core/types";
import type { LegacyCommandDefinitions } from "./legacyCommandAdapter";

function getUiValue(value: unknown, ctx: CommandContext) {
  return typeof value === "function" ? value(ctx) : value;
}

export function bindRegistryLegacyFacade(
  commandDefinitions: CommandDefinition[],
  getCtx: (contextInfo?: unknown) => CommandContext,
  executeCommand: (commandId: string, contextInfo?: unknown) => void | Promise<void>
): LegacyCommandDefinitions {
  return commandDefinitions.reduce<LegacyCommandDefinitions>((acc, commandDefinition) => {
    const { id: cmdId } = commandDefinition;
    const facadeCommand: any = {
      handler: (_props: unknown, _editorState: unknown, contextInfo: unknown) =>
        executeCommand(cmdId, contextInfo),
      name:
        commandDefinition.ui?.name !== undefined
          ? (_props: unknown, _editorState: unknown, contextInfo: unknown) =>
              getUiValue(commandDefinition.ui?.name, getCtx(contextInfo))
          : commandDefinition.label,
      hotkey:
        commandDefinition.hotkeys?.length === 1
          ? commandDefinition.hotkeys[0]
          : commandDefinition.hotkeys,
      hotkeyProps:
        commandDefinition.ui?.hotkeyProps === undefined
          ? undefined
          : (_props: unknown, _editorState: unknown, contextInfo: unknown) =>
              getUiValue(commandDefinition.ui?.hotkeyProps, getCtx(contextInfo)),
      isDisabled: (_props: unknown, _editorState: unknown, contextInfo: unknown) => {
        const enabled = commandDefinition.isEnabled
          ? commandDefinition.isEnabled(getCtx(contextInfo))
          : true;
        return enabled !== true;
      },
      isHidden: (_props: unknown, _editorState: unknown, contextInfo: unknown) => {
        const visible = commandDefinition.isVisible
          ? commandDefinition.isVisible(getCtx(contextInfo))
          : true;
        return visible !== true;
      },
      isActive:
        commandDefinition.ui?.isActive === undefined
          ? undefined
          : (_props: unknown, _editorState: unknown, contextInfo: unknown) =>
              Boolean(getUiValue(commandDefinition.ui?.isActive, getCtx(contextInfo))),
      icon:
        commandDefinition.ui?.icon === undefined
          ? undefined
          : (_props: unknown, _editorState: unknown, contextInfo: unknown) =>
              getUiValue(commandDefinition.ui?.icon, getCtx(contextInfo)),
      inactiveIcon:
        commandDefinition.ui?.inactiveIcon === undefined
          ? undefined
          : (_props: unknown, _editorState: unknown, contextInfo: unknown) =>
              getUiValue(commandDefinition.ui?.inactiveIcon, getCtx(contextInfo)),
      shortName:
        commandDefinition.ui?.shortName === undefined
          ? undefined
          : (_props: unknown, _editorState: unknown, contextInfo: unknown) =>
              getUiValue(commandDefinition.ui?.shortName, getCtx(contextInfo)),
      inactiveName:
        commandDefinition.ui?.inactiveName === undefined
          ? undefined
          : (_props: unknown, _editorState: unknown, contextInfo: unknown) =>
              getUiValue(commandDefinition.ui?.inactiveName, getCtx(contextInfo)),
      description:
        commandDefinition.ui?.description === undefined
          ? undefined
          : (_props: unknown, _editorState: unknown, contextInfo: unknown) =>
              getUiValue(commandDefinition.ui?.description, getCtx(contextInfo)),
      tooltip:
        commandDefinition.ui?.tooltip === undefined
          ? undefined
          : (_props: unknown, _editorState: unknown, contextInfo: unknown) =>
              getUiValue(commandDefinition.ui?.tooltip, getCtx(contextInfo)),
      submenu:
        commandDefinition.ui?.submenu === undefined
          ? undefined
          : (_props: unknown, _editorState: unknown, contextInfo: unknown) =>
              getUiValue(commandDefinition.ui?.submenu, getCtx(contextInfo)),
      component:
        commandDefinition.ui?.component === undefined
          ? undefined
          : (_props: unknown, _editorState: unknown, contextInfo: unknown) =>
              getUiValue(commandDefinition.ui?.component, getCtx(contextInfo))
    };
    acc[cmdId] = facadeCommand;
    return acc;
  }, {});
}
