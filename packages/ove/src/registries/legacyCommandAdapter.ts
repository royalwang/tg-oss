import type { CommandContext, CommandDefinition } from "../core/types";

export type LegacyCommandDefinition = {
  name?: string | ((props: Record<string, unknown>) => unknown);
  hotkey?: string | string[];
  hotkeyProps?: Record<string, unknown>;
  toggle?: string[];
  isHidden?: LegacyCommandPredicate;
  isDisabled?: LegacyCommandPredicate;
  isActive?: LegacyCommandPredicate;
  icon?: unknown;
  inactiveIcon?: unknown;
  shortName?: string | ((props: Record<string, unknown>) => unknown);
  description?: string | ((props: Record<string, unknown>) => unknown);
  tooltip?: string | ((props: Record<string, unknown>) => unknown);
  inactiveName?: string | ((props: Record<string, unknown>) => unknown);
  submenu?: unknown;
  component?: unknown;
  handler?: LegacyCommandHandler;
};

export type LegacyCommandPredicate = (
  props: Record<string, unknown>,
  editorState?: unknown,
  contextInfo?: unknown
) => boolean | string;

export type LegacyCommandHandler = (
  props: Record<string, unknown>,
  editorState?: unknown,
  contextInfo?: unknown
) => void | Promise<void>;

export type LegacyCommandDefinitions = Record<string, LegacyCommandDefinition>;

export function legacyCommandDefsToRegistryDefinitions(
  legacyCommandDefs: LegacyCommandDefinitions,
  options: { idPrefix?: string; group?: string } = {}
): CommandDefinition[] {
  const { idPrefix = "legacy", group = "legacy" } = options;

  return Object.entries(legacyCommandDefs).map(([legacyId, legacyCommand]) => {
    const commandId = idPrefix ? `${idPrefix}.${legacyId}` : legacyId;

    return {
      id: commandId,
      label: getLegacyCommandLabel(legacyId, legacyCommand),
      group,
      hotkeys: normalizeLegacyHotkeys(legacyCommand.hotkey),
      isVisible: ctx => {
        const legacyInvocation = getLegacyCommandInvocation(ctx);
        if (!legacyCommand.isHidden) return true;
        return !legacyCommand.isHidden(...legacyInvocation);
      },
      isEnabled: ctx => {
        const legacyInvocation = getLegacyCommandInvocation(ctx);
        if (!legacyCommand.isDisabled) return true;
        const disabled = legacyCommand.isDisabled(...legacyInvocation);
        return disabled ? false : true;
      },
      ui: {
        name: mapLegacyUiValue(legacyCommand.name),
        icon: mapLegacyUiValue(legacyCommand.icon),
        inactiveIcon: mapLegacyUiValue(legacyCommand.inactiveIcon),
        shortName: mapLegacyUiValue(legacyCommand.shortName),
        description: mapLegacyUiValue(legacyCommand.description),
        tooltip: mapLegacyUiValue(legacyCommand.tooltip),
        inactiveName: mapLegacyUiValue(legacyCommand.inactiveName),
        submenu: mapLegacyUiValue(legacyCommand.submenu),
        component: mapLegacyUiValue(legacyCommand.component),
        hotkeyProps: mapLegacyUiValue(legacyCommand.hotkeyProps),
        isActive: ctx => {
          const legacyInvocation = getLegacyCommandInvocation(ctx);
          return legacyCommand.isActive
            ? Boolean(legacyCommand.isActive(...legacyInvocation))
            : undefined;
        }
      },
      run: async ctx => {
        await legacyCommand.handler?.(...getLegacyCommandInvocation(ctx));
      }
    };
  });
}

function getLegacyCommandInvocation(
  ctx: CommandContext
): [Record<string, unknown>, unknown, unknown] {
  return [
    ctx.legacy?.props ?? {},
    ctx.legacy?.editorState,
    ctx.legacy?.contextInfo
  ];
}

function normalizeLegacyHotkeys(hotkey?: string | string[]): string[] | undefined {
  if (!hotkey) return undefined;
  return Array.isArray(hotkey) ? hotkey : [hotkey];
}

function getLegacyCommandLabel(
  legacyId: string,
  legacyCommand: LegacyCommandDefinition
): string {
  if (typeof legacyCommand.name === "string") return legacyCommand.name;
  return legacyId;
}

function mapLegacyUiValue<T = unknown>(
  value: unknown
): T | undefined | ((ctx: CommandContext) => T | undefined) {
  if (typeof value !== "function") return value as T | undefined;

  return (ctx: CommandContext) => value(...getLegacyCommandInvocation(ctx));
}
