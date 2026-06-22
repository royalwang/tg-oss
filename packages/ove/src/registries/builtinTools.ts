import type { ToolDefinition } from "../core/types";
import { builtinToolbarTools } from "../ToolBar/toolbarModel";

export const builtinToolDefinitions: ToolDefinition[] = Object.entries(
  builtinToolbarTools
).map(([id, component]) => ({
  id,
  label: id,
  component
}));
