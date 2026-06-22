import type { HostAdapter } from "./adapters";
import type { EditorInstanceState, EditorViewModel } from "./editor";
import type { EditorRegistries } from "./registries";

export type CommandPredicate = (ctx: CommandContext) => boolean | string;
export type CommandValue<T = unknown> =
  | T
  | undefined
  | ((ctx: CommandContext) => T | undefined);

export type CommandContext = {
  state: EditorInstanceState;
  viewModel: EditorViewModel;
  host: HostAdapter;
  registries: EditorRegistries;
  dispatch(action: unknown): void;
  legacy?: {
    props: Record<string, unknown>;
    editorState?: unknown;
    contextInfo?: unknown;
  };
};

export type CommandDefinition = {
  id: string;
  label: string;
  group?: string;
  hotkeys?: string[];
  isVisible?: CommandPredicate;
  isEnabled?: CommandPredicate;
  ui?: {
    name?: CommandValue;
    icon?: CommandValue;
    inactiveIcon?: CommandValue;
    shortName?: CommandValue;
    inactiveName?: CommandValue;
    description?: CommandValue;
    tooltip?: CommandValue;
    submenu?: CommandValue;
    component?: CommandValue;
    hotkeyProps?: CommandValue<Record<string, unknown>>;
    isActive?: CommandValue<boolean>;
  };
  run(ctx: CommandContext): void | Promise<void>;
};

export type CommandExecutor = {
  execute(commandId: string, ctx: CommandContext): Promise<void>;
};
