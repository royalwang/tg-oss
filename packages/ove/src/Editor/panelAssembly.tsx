import * as React from "react";
import { get, pick } from "lodash-es";

import type { PanelTab } from "../core/types";
import type { EditorRegistries } from "../core/types";
import {
  resolveLegacyPanel,
  type LegacyPanelMap
} from "../registries/panelRegistryAdapter";

export type LegacyEditorPanelTab = PanelTab & Record<string, unknown>;
export type LegacyEditorPanelGroup = LegacyEditorPanelTab[];

export type ActivePanelRuntime = {
  activePanelId?: string;
  activePanelType?: string;
  isFullScreen: boolean;
  panelPropsToSpread: Record<string, unknown>;
};

export type PanelStateBindings = {
  rotationRadians: number;
  setRotationRadians(value: number): void;
  zoomLevel: number;
  setZoomLevel(value: number): void;
};

export type EditorPanelRenderOptions = {
  panelGroup: LegacyEditorPanelGroup;
  builtinPanelMap: LegacyPanelMap;
  editorRegistries?: EditorRegistries;
  overridePanelMap?: LegacyPanelMap;
  hostProps: Record<string, unknown>;
  userDefinedHandlersAndOpts?: string[];
  editorName: string;
  editorDimensions: Record<string, unknown>;
  panelState: PanelStateBindings;
  panelRenderProps: {
    withZoomLinearView: unknown;
    withRotateCircularView: unknown;
    withZoomCircularView: unknown;
    maxAnnotationsToDisplay?: unknown;
    fontHeightMultiplier?: unknown;
    rightClickOverrides?: unknown;
    clickOverrides?: unknown;
    doubleClickOverrides?: unknown;
    maxInsertSize?: unknown;
    getAcceptedInsertChars?: unknown;
    showAminoAcidUnitAsCodon?: unknown;
    isProtein?: unknown;
    onlyShowLabelsThatDoNotFit?: unknown;
    tabHeight: number;
    nameFontSizeCircularView?: unknown;
  };
};

export function getHasFullscreenPanel(
  panelsToShow: LegacyEditorPanelGroup[]
): boolean {
  return panelsToShow.some(panelGroup =>
    panelGroup.some(({ fullScreen }) => Boolean(fullScreen))
  );
}

export function getActivePanelRuntime(
  panelGroup: LegacyEditorPanelGroup
): ActivePanelRuntime {
  return panelGroup.reduce<ActivePanelRuntime>(
    (acc, panelProps) => {
      const { type, id, active, fullScreen } = panelProps;
      if (fullScreen) acc.isFullScreen = true;
      if (active) {
        acc.activePanelId = id;
        acc.activePanelType = (type || id) as string;
        acc.panelPropsToSpread = panelProps;
      }
      return acc;
    },
    {
      isFullScreen: false,
      panelPropsToSpread: {}
    }
  );
}

function getPanelSpecificSpreadProps(
  hostProps: Record<string, unknown>,
  panelSpecificPropsToSpread?: string[]
): Record<string, unknown> {
  if (!panelSpecificPropsToSpread?.length) return {};

  return panelSpecificPropsToSpread.reduce<Record<string, unknown>>(
    (acc, key) => {
      const valueToSpread = get(hostProps, key);
      if (valueToSpread && typeof valueToSpread === "object") {
        return {
          ...acc,
          ...(valueToSpread as Record<string, unknown>)
        };
      }
      return acc;
    },
    {}
  );
}

export function renderEditorPanel(
  options: EditorPanelRenderOptions
): React.ReactNode {
  const {
    panelGroup,
    builtinPanelMap,
    editorRegistries,
    overridePanelMap,
    hostProps,
    userDefinedHandlersAndOpts = [],
    editorName,
    editorDimensions,
    panelState,
    panelRenderProps
  } = options;

  const { activePanelId, activePanelType, panelPropsToSpread } =
    getActivePanelRuntime(panelGroup);

  const resolvedPanel = activePanelType
    ? resolveLegacyPanel(activePanelType, {
        builtinPanelMap,
        registry: editorRegistries?.panels,
        overridePanelMap
      })
    : undefined;

  const Panel = resolvedPanel?.component as React.ComponentType<any> | undefined;

  if (!Panel) {
    return <div>No Panel Found!</div>;
  }

  const pickedUserDefinedHandlersAndOpts = pick(
    hostProps,
    userDefinedHandlersAndOpts
  );

  return (
    <Panel
      withZoomLinearView={panelRenderProps.withZoomLinearView}
      withRotateCircularView={panelRenderProps.withRotateCircularView}
      withZoomCircularView={panelRenderProps.withZoomCircularView}
      {...pickedUserDefinedHandlersAndOpts}
      {...(resolvedPanel?.panelSpecificProps &&
        pick(hostProps, resolvedPanel.panelSpecificProps))}
      {...getPanelSpecificSpreadProps(
        hostProps,
        resolvedPanel?.panelSpecificPropsToSpread
      )}
      circ_rotationRadians={panelState.rotationRadians}
      circ_setRotationRadians={panelState.setRotationRadians}
      circ_zoomLevel={panelState.zoomLevel}
      circ_setZoomLevel={panelState.setZoomLevel}
      maxAnnotationsToDisplay={panelRenderProps.maxAnnotationsToDisplay}
      key={activePanelId}
      fontHeightMultiplier={panelRenderProps.fontHeightMultiplier}
      rightClickOverrides={panelRenderProps.rightClickOverrides}
      clickOverrides={panelRenderProps.clickOverrides}
      doubleClickOverrides={panelRenderProps.doubleClickOverrides}
      {...panelPropsToSpread}
      editorName={editorName}
      maxInsertSize={panelRenderProps.maxInsertSize}
      getAcceptedInsertChars={panelRenderProps.getAcceptedInsertChars}
      showAminoAcidUnitAsCodon={panelRenderProps.showAminoAcidUnitAsCodon}
      isProtein={panelRenderProps.isProtein}
      onlyShowLabelsThatDoNotFit={
        panelRenderProps.onlyShowLabelsThatDoNotFit
      }
      tabHeight={panelRenderProps.tabHeight}
      nameFontSizeCircularView={panelRenderProps.nameFontSizeCircularView}
      {...editorDimensions}
      isInsideEditor
    />
  );
}
