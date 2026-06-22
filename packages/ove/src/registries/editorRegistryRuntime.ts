import { createEditorRegistries } from "../core/registries";
import type { EditorRegistries } from "../core/types";

import { createBuiltinEditorRegistries } from "./createBuiltinEditorRegistries";
import {
  panelRegistryToLegacyPanelMap,
  type LegacyPanelMap
} from "./panelRegistryAdapter";

let builtinEditorRegistriesSingleton: EditorRegistries | undefined;
let builtinLegacyPanelMapSingleton: LegacyPanelMap | undefined;

function extendAllRegistries(target: EditorRegistries, source: EditorRegistries) {
  target.commands.extend(source.commands.list(), {
    collisionPolicy: "override"
  });
  target.panels.extend(source.panels.list(), {
    collisionPolicy: "override"
  });
  target.tools.extend(source.tools.list(), {
    collisionPolicy: "override"
  });
  target.annotationRenderers.extend(source.annotationRenderers.list(), {
    collisionPolicy: "override"
  });
  target.dialogs.extend(source.dialogs.list(), {
    collisionPolicy: "override"
  });
  target.fileFormats.extend(source.fileFormats.list(), {
    collisionPolicy: "override"
  });
  target.storage.extend(source.storage.list(), {
    collisionPolicy: "override"
  });
  target.hostAdapters.extend(source.hostAdapters.list(), {
    collisionPolicy: "override"
  });
}

export function getBuiltinEditorRegistries(): EditorRegistries {
  if (!builtinEditorRegistriesSingleton) {
    builtinEditorRegistriesSingleton = createBuiltinEditorRegistries();
  }

  return builtinEditorRegistriesSingleton;
}

export function getBuiltinLegacyPanelMap(): LegacyPanelMap {
  if (!builtinLegacyPanelMapSingleton) {
    builtinLegacyPanelMapSingleton = panelRegistryToLegacyPanelMap(
      getBuiltinEditorRegistries().panels
    );
  }

  return builtinLegacyPanelMapSingleton;
}

export function cloneEditorRegistries(source: EditorRegistries): EditorRegistries {
  const clone = createEditorRegistries();
  extendAllRegistries(clone, source);

  return clone;
}

export function resolveEditorRegistries(
  registries?: EditorRegistries
): EditorRegistries {
  if (!registries) {
    return getBuiltinEditorRegistries();
  }

  const mergedRegistries = cloneEditorRegistries(getBuiltinEditorRegistries());
  extendAllRegistries(mergedRegistries, registries);

  return mergedRegistries;
}
