import type { CommandContext, CommandExecutor } from "../types";

export function createCommandExecutor(): CommandExecutor {
  return {
    execute(commandId: string, ctx: CommandContext): Promise<void> {
      const command = ctx.registries.commands.get(commandId);

      if (!command) {
        throw new Error(`Unknown OVE command: ${commandId}`);
      }

      const visible = command.isVisible ? command.isVisible(ctx) : true;
      if (!visible) {
        return Promise.resolve();
      }

      const enabled = command.isEnabled ? command.isEnabled(ctx) : true;
      if (enabled !== true) {
        return Promise.resolve();
      }

      return Promise.resolve(command.run(ctx));
    }
  };
}
