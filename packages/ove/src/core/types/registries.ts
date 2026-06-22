import type { HostAdapter } from "./adapters";
import type { CommandDefinition } from "./commands";
import type {
  EditorId,
  EditorInstanceState,
  EditorName,
  EditorViewModel
} from "./editor";
import type { SequenceMode } from "./sequence";

export type EditorComponentType<TProps> = (props: TProps) => unknown;

export type RegistryDefinition = {
  id: string;
};

export type RegistryCollisionPolicy = "reject" | "override";

export type Registry<TDefinition extends RegistryDefinition> = {
  register(
    definition: TDefinition,
    options?: { collisionPolicy?: RegistryCollisionPolicy }
  ): void;
  unregister(id: string): boolean;
  get(id: string): TDefinition | undefined;
  list(): TDefinition[];
  extend(
    definitions: TDefinition[],
    options?: { collisionPolicy?: RegistryCollisionPolicy }
  ): void;
};

export type PanelRenderContext = {
  editorId: EditorId;
  editorName: EditorName;
  state: EditorInstanceState;
  viewModel: EditorViewModel;
  host: HostAdapter;
  registries: EditorRegistries;
};

export type PanelDefinition = RegistryDefinition & {
  label: string;
  component: EditorComponentType<PanelRenderContext>;
  defaultPlacement?: "primary" | "secondary" | "modal" | "hidden";
  supportedModes?: SequenceMode[];
  requiredCapabilities?: string[];
  panelSpecificProps?: string[];
};

export type ToolDefinition = RegistryDefinition & {
  label: string;
  commandIds?: string[];
  component?: EditorComponentType<Record<string, unknown>>;
};

export type AnnotationRendererDefinition = RegistryDefinition & {
  annotationType: string;
  viewType: "row" | "circular" | "linear" | "alignment";
  component: EditorComponentType<Record<string, unknown>>;
  priority?: number;
};

export type DialogDefinition = RegistryDefinition & {
  component: EditorComponentType<Record<string, unknown>>;
};

export type FileFormatDefinition = RegistryDefinition & {
  label: string;
  extensions: string[];
  import?(file: File): Promise<unknown>;
  export?(value: unknown): string | Blob | Promise<string | Blob>;
};

export type StorageAdapterDefinition = RegistryDefinition & {
  label: string;
};

export type HostAdapterDefinition = RegistryDefinition & {
  adapter: HostAdapter;
};

export type EditorRegistries = {
  commands: Registry<CommandDefinition>;
  panels: Registry<PanelDefinition>;
  tools: Registry<ToolDefinition>;
  annotationRenderers: Registry<AnnotationRendererDefinition>;
  dialogs: Registry<DialogDefinition>;
  fileFormats: Registry<FileFormatDefinition>;
  storage: Registry<StorageAdapterDefinition>;
  hostAdapters: Registry<HostAdapterDefinition>;
};
