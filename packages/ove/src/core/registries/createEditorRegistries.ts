import type {
  AnnotationRendererDefinition,
  CommandDefinition,
  DialogDefinition,
  EditorRegistries,
  FileFormatDefinition,
  HostAdapterDefinition,
  PanelDefinition,
  StorageAdapterDefinition,
  ToolDefinition
} from "../types";
import { createRegistry } from "./createRegistry";

export function createEditorRegistries(): EditorRegistries {
  return {
    commands: createRegistry<CommandDefinition>(),
    panels: createRegistry<PanelDefinition>(),
    tools: createRegistry<ToolDefinition>(),
    annotationRenderers: createRegistry<AnnotationRendererDefinition>(),
    dialogs: createRegistry<DialogDefinition>(),
    fileFormats: createRegistry<FileFormatDefinition>(),
    storage: createRegistry<StorageAdapterDefinition>(),
    hostAdapters: createRegistry<HostAdapterDefinition>()
  };
}
