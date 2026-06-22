import { createEditorRegistries } from "../core/registries";
import { builtinCommandDefinitions } from "./builtinCommands";
import { downloadCommandDefinitions } from "./downloadCommands";
import { builtinPanelDefinitions } from "./builtinPanels";
import { builtinToolDefinitions } from "./builtinTools";
import { visibilityCommandDefinitions } from "./visibilityCommands";

export function createBuiltinEditorRegistries() {
  const registries = createEditorRegistries();

  registries.commands.extend(builtinCommandDefinitions);
  registries.commands.extend(downloadCommandDefinitions);
  registries.commands.extend(visibilityCommandDefinitions);
  registries.panels.extend(builtinPanelDefinitions);
  registries.tools.extend(builtinToolDefinitions);

  return registries;
}
