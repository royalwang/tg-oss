import type { ReactNode } from "react";
import type { EditorRegistries } from "../core/types";

const alignmentTool = require("./alignmentTool").default;
const cutsiteTool = require("./cutsiteTool").default;
const downloadTool = require("./downloadTool").default;
const editTool = require("./editTool").default;
const featureTool = require("./featureTool").default;
const findTool = require("./findTool").default;
const importTool = require("./importTool").default;
const inlineFindTool = require("./inlineFindTool").default;
const oligoTool = require("./oligoTool").default;
const orfTool = require("./orfTool").default;
const partTool = require("./partTool").default;
const redoTool = require("./redoTool").default;
const saveTool = require("./saveTool").default;
const undoTool = require("./undoTool").default;
const versionHistoryTool = require("./versionHistoryTool").default;
const visibilityTool = require("./visibilityTool").default;

export const builtinToolbarTools = {
  downloadTool,
  importTool,
  cutsiteTool,
  alignmentTool,
  featureTool,
  partTool,
  oligoTool,
  orfTool,
  editTool,
  findTool,
  inlineFindTool,
  versionHistoryTool,
  saveTool,
  visibilityTool,
  undoTool,
  redoTool
};

export type ToolbarToolName = keyof typeof builtinToolbarTools;

export type ToolbarToolOverride = {
  name: ToolbarToolName;
  [key: string]: unknown;
};

export type ToolbarToolSpec = ToolbarToolName | ToolbarToolOverride;

export type ToolbarAnnotationsToSupport = {
  primers?: boolean;
  [key: string]: unknown;
};

export type ToolbarAssemblyProps = Record<string, unknown> & {
  annotationsToSupport?: ToolbarAnnotationsToSupport;
  editorName?: string;
  editorRegistries?: EditorRegistries;
  handleFullscreenClose?: () => void;
  modifyTools?: (items: ReactNode[]) => ReactNode[];
  onSave?: unknown;
  userDefinedHandlersAndOpts?: string[];
};

export type ToolbarUserDefinedProps = Record<string, unknown>;

export type ToolbarResolvedEntry = {
  Tool: any;
  toolName: ToolbarToolName;
  toolOverride?: ToolbarToolOverride;
  toolbarItemProps: Record<string, unknown>;
};

export const defaultToolList: ToolbarToolSpec[] = [
  "saveTool",
  "downloadTool",
  "importTool",
  "undoTool",
  "redoTool",
  "cutsiteTool",
  "featureTool",
  "partTool",
  "oligoTool",
  "orfTool",
  "alignmentTool",
  "editTool",
  "findTool",
  "visibilityTool"
];

export function pickToolbarUserDefinedProps(
  props: ToolbarAssemblyProps
): ToolbarUserDefinedProps {
  const keys = props.userDefinedHandlersAndOpts || [];
  return {
    ...keys.reduce<Record<string, unknown>>((acc, key) => {
      if (key in props) {
        acc[key] = props[key];
      }
      return acc;
    }, {})
  };
}

function shouldHideToolbarTool(
  toolName: ToolbarToolName,
  options: {
    annotationsToSupport?: ToolbarAnnotationsToSupport;
    isProtein?: boolean;
    onSave?: unknown;
  }
): boolean {
  if (
    toolName === "oligoTool" &&
    options.annotationsToSupport &&
    options.annotationsToSupport.primers === false
  ) {
    return true;
  }

  if (
    options.isProtein &&
    (toolName === "cutsiteTool" ||
      toolName === "orfTool" ||
      toolName === "alignmentTool")
  ) {
    return true;
  }

  if (toolName === "saveTool" && !options.onSave) {
    return true;
  }

  return false;
}

function resolveToolbarTool(
  spec: ToolbarToolSpec
): {
  toolName: ToolbarToolName;
  toolOverride?: ToolbarToolOverride;
} | null {
  if (typeof spec === "string") {
    return {
      toolName: spec
    };
  }

  return {
    toolName: spec.name,
    toolOverride: spec
  };
}

export function resolveToolbarEntries(
  toolList: ToolbarToolSpec[],
  options: {
    annotationsToSupport?: ToolbarAnnotationsToSupport;
    editorName?: string;
    editorRegistries?: EditorRegistries;
    isProtein?: boolean;
    onSave?: unknown;
    userDefinedProps?: ToolbarUserDefinedProps;
  }
): ToolbarResolvedEntry[] {
  return toolList.flatMap((toolSpec, index) => {
    const resolvedTool = resolveToolbarTool(toolSpec);
    if (!resolvedTool) return [];

    const { toolName, toolOverride } = resolvedTool;
    if (
      shouldHideToolbarTool(toolName, {
        annotationsToSupport: options.annotationsToSupport,
        isProtein: options.isProtein,
        onSave: options.onSave
      })
    ) {
      return [];
    }

    const resolvedToolDefinition = options.editorRegistries?.tools.get(
      toolOverride ? toolOverride.name : toolName
    );
    const Tool =
      resolvedToolDefinition?.component ||
      (toolOverride
        ? builtinToolbarTools[toolOverride.name]
        : builtinToolbarTools[toolName]);

    if (!Tool) {
      console.error(
        "You're trying to load a tool that doesn't appear to exist: " +
          toolName
      );
      return [];
    }

    return [
      {
        Tool,
        toolName,
        toolOverride,
        toolbarItemProps: {
          ...(options.userDefinedProps || {}),
          index,
          toolName,
          editorName: options.editorName,
          ...(toolOverride || {})
        }
      }
    ];
  });
}
