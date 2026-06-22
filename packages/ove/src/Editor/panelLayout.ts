import type { PanelGroup, PanelTab } from "../core/types";

import { insertItem, removeItem } from "../utils/arrayUtils";

type DragLocation = {
  droppableId: string;
  index: number;
};

export type PanelDragResult = {
  source: DragLocation;
  destination?: DragLocation | null;
};

function reorderTabs(
  list: PanelTab[],
  startIndex: number,
  endIndex: number
): PanelTab[] {
  const result = Array.from(list);
  const [removed] = result.splice(startIndex, 1);
  result.splice(endIndex, 0, removed);
  return result;
}

function getGroupIndex(droppableId: string): number {
  return Number(droppableId.replace("droppable-id-", ""));
}

export function projectPanelsToShow(
  panelsShown: PanelGroup[],
  isMobileLayout: boolean
): PanelGroup[] {
  if (isMobileLayout) {
    return [panelsShown.flatMap(panelGroup => panelGroup)];
  }
  return panelsShown.map(panelGroup => [...panelGroup]);
}

export function getFirstActivePanelId(panelsToShow: PanelGroup[]): string | undefined {
  for (const panel of panelsToShow[0] || []) {
    if (panel.active) {
      return panel.id;
    }
  }
  return undefined;
}

export function movePanelTab(
  panelsShown: PanelGroup[],
  result: PanelDragResult
): PanelGroup[] {
  if (!result.destination) {
    return panelsShown;
  }
  const destination = result.destination;

  const sourceGroupIndex = getGroupIndex(result.source.droppableId);
  const destinationGroupIndex = getGroupIndex(destination.droppableId);

  if (destinationGroupIndex !== sourceGroupIndex) {
    const secondPanel = panelsShown.length === 1 ? [[]] : [];
    const panelsToMapOver = [...panelsShown, ...secondPanel];
    const panelToMove = panelsShown[sourceGroupIndex][result.source.index];

    return panelsToMapOver.map((panelGroup, groupIndex) => {
      if (groupIndex === destinationGroupIndex) {
        return insertItem(
          panelGroup.map(tabPanel => ({ ...tabPanel, active: false })),
          { ...panelToMove, active: true },
          destination.index
        );
      }

      if (groupIndex === sourceGroupIndex) {
        return removeItem(panelGroup, result.source.index).map(
          (tabPanel: PanelTab, index: number) => ({
            ...tabPanel,
            ...(panelToMove.active && index === 0 && { active: true })
          })
        );
      }

      return panelGroup;
    });
  }

  return panelsShown.map((panelGroup, groupIndex) => {
    if (groupIndex !== destinationGroupIndex) {
      return panelGroup;
    }

    return reorderTabs(
      panelGroup.map((tabPanel, index) => ({
        ...tabPanel,
        active: result.source.index === index
      })),
      result.source.index,
      destination.index
    );
  });
}
