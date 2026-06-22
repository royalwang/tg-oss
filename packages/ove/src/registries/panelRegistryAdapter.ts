import type { PanelDefinition, Registry } from "../core/types";

export type LegacyPanelMapEntry =
  | PanelDefinition["component"]
  | {
      comp?: PanelDefinition["component"];
      component?: PanelDefinition["component"];
      panelSpecificProps?: string[];
      panelSpecificPropsToSpread?: string[];
    };

export type LegacyPanelMap = Record<string, LegacyPanelMapEntry>;

export type ResolvedLegacyPanel = {
  component?: PanelDefinition["component"];
  panelSpecificProps?: string[];
  panelSpecificPropsToSpread?: string[];
};

export function panelRegistryToLegacyPanelMap(
  registry: Registry<PanelDefinition>
): LegacyPanelMap {
  return registry.list().reduce<LegacyPanelMap>((acc, panel) => {
    acc[panel.id] = {
      comp: panel.component,
      panelSpecificProps: panel.panelSpecificProps
    };
    return acc;
  }, {});
}

export function mergeLegacyPanelMaps(
  builtinPanelMap: LegacyPanelMap,
  overridePanelMap: LegacyPanelMap = {}
): LegacyPanelMap {
  return {
    ...builtinPanelMap,
    ...overridePanelMap
  };
}

export function normalizeLegacyPanelEntry(
  entry?: LegacyPanelMapEntry
): ResolvedLegacyPanel | undefined {
  if (!entry) return undefined;

  if (typeof entry === "function") {
    return {
      component: entry
    };
  }

  return {
    component: entry.comp ?? entry.component,
    panelSpecificProps: entry.panelSpecificProps,
    panelSpecificPropsToSpread: entry.panelSpecificPropsToSpread
  };
}

export function resolveLegacyPanel(
  panelId: string,
  options: {
    builtinPanelMap?: LegacyPanelMap;
    registry?: Registry<PanelDefinition>;
    overridePanelMap?: LegacyPanelMap;
  } = {}
): ResolvedLegacyPanel | undefined {
  const registeredPanelMap = options.registry
    ? panelRegistryToLegacyPanelMap(options.registry)
    : {};

  const mergedPanelMap = mergeLegacyPanelMaps(
    mergeLegacyPanelMaps(options.builtinPanelMap ?? {}, registeredPanelMap),
    options.overridePanelMap
  );

  return normalizeLegacyPanelEntry(mergedPanelMap[panelId]);
}
