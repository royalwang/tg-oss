export type NotifyLevel = "success" | "warning" | "error" | "info";

export type NotifyAdapter = {
  notify(level: NotifyLevel, message: string): void;
};

export type DialogAdapter = {
  confirm(options: {
    title?: string;
    text: string;
    confirmButtonText?: string;
  }): Promise<boolean>;
  show(dialogType: string, props?: Record<string, unknown>): void;
  hide(): void;
};

export type StorageAdapter = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

export type ClipboardAdapter = {
  readText?(): Promise<string>;
  writeText?(value: string): Promise<void>;
};

export type FileAdapter = {
  open?(options?: Record<string, unknown>): Promise<File[]>;
  save?(fileName: string, contents: Blob | string): Promise<void> | void;
};

export type ImageExportAdapter = {
  toPngBlob(element: HTMLElement): Promise<Blob>;
};

export type ContextMenuAdapter = {
  show(items: unknown[], event?: Event): void;
};

export type HostAdapter = {
  notify: NotifyAdapter;
  dialogs: DialogAdapter;
  storage: StorageAdapter;
  clipboard?: ClipboardAdapter;
  files?: FileAdapter;
  imageExport?: ImageExportAdapter;
  contextMenu?: ContextMenuAdapter;
};
