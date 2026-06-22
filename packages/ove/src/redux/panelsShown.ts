import { createReducer } from "redux-act";

import type { PanelGroup, PanelTab } from "../core/types";
import createAction from "./utils/createMetaAction";

export type PanelsShownState = PanelGroup[];
export type PanelId = string;
export type PanelType = string;

export type PanelTabState = PanelTab & {
  id: string;
  type?: PanelType;
};

export type AddPanelPayload = PanelTabState;
export type CreateAlignmentPanelPayload = PanelTabState & {
  id: string;
};

export const panelsShownUpdate = createAction("PANELS_SHOWN_UPDATE");
export const addPanelIfItDoesntAlreadyExist = createAction(
  "addPanelIfItDoesntAlreadyExist"
);
export const togglePanelFullScreen = createAction("togglePanelFullScreen");
export const collapsePanel = createAction("collapsePanel");
export const closePanel = createAction("closePanel");
export const _collapseSplitScreen = createAction("_collapseSplitScreen");
export const setPanelAsActive = createAction("SET_PANEL_AS_ACTIVE");
export const flipActiveTabFromLinearOrCircularIfNecessary = createAction(
  "flipActiveTabFromLinearOrCircularIfNecessary"
);
export const expandTabToSplitScreen = createAction("expandTabToSplitScreen");

export const propertiesViewOpen = (_unused: unknown, meta: unknown) => {
  return setPanelAsActive("properties", meta);
};

export const createNewDigest = (_unused: unknown, meta: unknown) => {
  return (dispatch: (action: unknown) => void) => {
    dispatch(
      addPanelIfItDoesntAlreadyExist(
        {
          id: "digestTool",
          name: "New Digest",
          active: true,
          canClose: true
        },
        meta
      )
    );
    dispatch(setPanelAsActive("digestTool", meta));
  };
};

export const createNewPCR = (_unused: unknown, meta: unknown) => {
  return (dispatch: (action: unknown) => void) => {
    dispatch(
      addPanelIfItDoesntAlreadyExist(
        {
          id: "pcrTool",
          name: "New PCR",
          active: true,
          canClose: true
        },
        meta
      )
    );
    dispatch(setPanelAsActive("pcrTool", meta));
  };
};

export const createNewAlignment = (
  payload: CreateAlignmentPanelPayload,
  meta: unknown
) => {
  return (dispatch: (action: unknown) => void) => {
    dispatch(
      addPanelIfItDoesntAlreadyExist(
        {
          type: "alignment",
          name: "New Alignment",
          active: true,
          canClose: true,
          ...payload
        },
        meta
      )
    );
    dispatch(setPanelAsActive(payload.id, meta));
  };
};

export const createNewMismatchesList = (
  payload: CreateAlignmentPanelPayload,
  meta: unknown
) => {
  return (dispatch: (action: unknown) => void) => {
    dispatch(
      addPanelIfItDoesntAlreadyExist(
        {
          type: "mismatches",
          name: "Mismatches",
          active: true,
          canClose: true,
          ...payload
        },
        meta
      )
    );
    dispatch(setPanelAsActive(payload.id, meta));
  };
};

export const collapseSplitScreen = (
  activePanelId: string | undefined,
  meta: unknown
) => {
  return (dispatch: (action: unknown) => void) => {
    dispatch(_collapseSplitScreen(activePanelId, meta));
    if (activePanelId) {
      dispatch(setPanelAsActive(activePanelId, meta));
    }
  };
};

const defaultPanelsShownState: PanelsShownState = [
  [
    {
      id: "circular",
      name: "Circular Map",
      active: true
    },
    {
      id: "rail",
      name: "Linear Map",
      active: false
    }
  ],
  [
    {
      id: "sequence",
      name: "Sequence Map",
      active: true
    },
    {
      id: "properties",
      name: "Properties",
      active: false
    }
  ]
];

function flattenPanels(state: PanelsShownState): PanelTabState[] {
  return state.flatMap(panelGroup => panelGroup);
}

function filterEmptyGroups(state: PanelsShownState): PanelsShownState {
  return state.filter(group => group.length);
}

function stampActivePanels(state: PanelsShownState): PanelsShownState {
  const timestamp = Date.now();
  return state.map(group =>
    group.map(panel =>
      panel.active ? { ...panel, lastActive: timestamp } : panel
    )
  );
}

function withActivatedMostRecentPanel(group: PanelTabState[]): PanelTabState[] {
  if (!group.length) return group;

  let mostRecentIndex = 0;
  group.forEach((panel, index) => {
    if ((panel.lastActive ?? 0) > (group[mostRecentIndex].lastActive ?? 0)) {
      mostRecentIndex = index;
    }
  });

  return group.map((panel, index) => ({
    ...panel,
    active: index === mostRecentIndex
  }));
}

function removeItemAtIndex<T>(items: T[], indexToRemove: number): T[] {
  return items.filter((_, index) => index !== indexToRemove);
}

function flipActiveForGroup(
  group: PanelTabState[],
  setCircActive: boolean
): PanelTabState[] {
  const activeTab = group.find(({ active }) => active);
  if (!activeTab) return group;

  const currentWrongId = setCircActive ? "rail" : "circular";
  const nextId = setCircActive ? "circular" : "rail";
  if (activeTab.id !== currentWrongId) return group;

  const newTabToActivate = group.find(({ id }) => id === nextId);
  if (!newTabToActivate) return group;

  return group.map(panel => {
    if (panel.id === newTabToActivate.id) {
      return { ...panel, active: true };
    }
    if (panel.id === activeTab.id) {
      return { ...panel, active: false };
    }
    return panel;
  });
}

const reducer = createReducer<PanelsShownState>(
  {
    [addPanelIfItDoesntAlreadyExist]: (
      state: PanelsShownState,
      panelToAdd: AddPanelPayload
    ) => {
      const panelExists = state.some(panelGroup =>
        panelGroup.some(({ id }) => id === panelToAdd.id)
      );
      if (panelExists) return state;

      return state.map((panelGroup, index) =>
        index === 0 ? [panelToAdd, ...panelGroup] : panelGroup
      );
    },
    [panelsShownUpdate]: (_state: PanelsShownState, payload: PanelsShownState) =>
      filterEmptyGroups(payload),
    [flipActiveTabFromLinearOrCircularIfNecessary]: (
      state: PanelsShownState,
      setCircActive: boolean
    ) => {
      return state.map(group => flipActiveForGroup(group, setCircActive));
    },
    [closePanel]: (state: PanelsShownState, idToClose: PanelId) => {
      const nextState = state.map(group => {
        const indexToClose = group.findIndex(({ id }) => id === idToClose);
        if (indexToClose === -1) return group;

        const nextGroup = removeItemAtIndex(group, indexToClose);
        return withActivatedMostRecentPanel(nextGroup);
      });

      return filterEmptyGroups(nextState);
    },
    [_collapseSplitScreen]: (state: PanelsShownState) => {
      return [flattenPanels(state)];
    },
    [expandTabToSplitScreen]: (
      state: PanelsShownState,
      activePanelId: PanelId
    ) => {
      let panelToMove: PanelTabState | undefined;
      const primaryGroup = (state[0] ?? [])
        .filter(panel => {
          if (panel.id === activePanelId) {
            panelToMove = panel;
            return false;
          }
          return true;
        })
        .map((panel, index) =>
          index === 0 ? { ...panel, active: true } : panel
        );

      if (!panelToMove) return state;

      return [primaryGroup, [{ ...panelToMove, active: true }]];
    },
    [setPanelAsActive]: (state: PanelsShownState, panelId: PanelId) => {
      return state.map(panelGroup => {
        const isPanelInGroup = panelGroup.some(({ id }) => panelId === id);
        return panelGroup.map(panel => ({
          ...panel,
          active:
            panelId === panel.id
              ? true
              : isPanelInGroup
                ? false
                : panel.active
        }));
      });
    },
    [togglePanelFullScreen]: (state: PanelsShownState, panelId: PanelId) => {
      return state.map(panelGroup => {
        const isPanelInGroup = panelGroup.some(({ id }) => panelId === id);
        return panelGroup.map(panel => ({
          ...panel,
          active:
            panelId === panel.id
              ? true
              : isPanelInGroup
                ? false
                : panel.active,
          fullScreen:
            panelId === panel.id
              ? !panel.fullScreen
              : isPanelInGroup
                ? false
                : panel.fullScreen
        }));
      });
    },
    [collapsePanel]: (state: PanelsShownState, panelToCloseId: PanelId) => {
      return [
        flattenPanels(state).map(panel =>
          panel.id === panelToCloseId ? { ...panel, active: false } : panel
        )
      ];
    }
  },
  defaultPanelsShownState
);

export default function panelsShownReducer(
  state: PanelsShownState | undefined,
  action: unknown
): PanelsShownState {
  return stampActivePanels(reducer(state, action));
}
