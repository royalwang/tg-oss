import type { CommandDefinition } from "../core/types";
import type { LegacyCommandDefinitions } from "../registries/legacyCommandAdapter";
import { isProteinSequence } from "./legacyCommandProps";

type LegacyRuntimeProps = {
  createNewDigest?: () => void;
  createNewPCR?: () => void;
  enzymeManageOverride?: (props: LegacyRuntimeProps) => void;
  createYourOwnEnzymeReset?: () => void;
  sequenceData?: {
    sequence?: string;
  };
  openToolbarItemUpdate?: (item: string) => void;
  overrideManageEnzymes?: boolean;
};
const { showDialog } = require("../GlobalDialogUtils");

const isProtein = isProteinSequence;

function asRuntimeProps(props: Record<string, unknown> | unknown): LegacyRuntimeProps {
  return props as LegacyRuntimeProps;
}

export const toolCommandDefs: LegacyCommandDefinitions = {
  simulateDigestion: {
    handler: props => asRuntimeProps(props).createNewDigest?.(),
    hotkey: "mod+shift+d",
    hotkeyProps: { preventDefault: true },
    isHidden: props => isProtein(props)
  },
  simulatePCR: {
    handler: props => asRuntimeProps(props).createNewPCR?.(),
    hotkey: "mod+shift+p",
    hotkeyProps: { preventDefault: true },
    isHidden: props => isProtein(props)
  },
  restrictionEnzymesManager: {
    name: "Manage Enzymes",
    handler: props => {
      const runtimeProps = asRuntimeProps(props);
      if (runtimeProps.enzymeManageOverride) {
        runtimeProps.enzymeManageOverride(runtimeProps);
      } else {
        runtimeProps.createYourOwnEnzymeReset?.();
        showDialog({
          dialogType: "EnzymesDialog",
          props: {
            inputSequenceToTestAgainst: runtimeProps.sequenceData
              ? runtimeProps.sequenceData.sequence
              : ""
          }
        });
      }
    },
    isHidden: props => isProtein(props)
  },
  openFilterCutsites: {
    name: "Filter Cut Sites",
    handler: props => {
      asRuntimeProps(props).openToolbarItemUpdate?.("cutsiteTool");
    },
    isHidden: props => isProtein(props)
  },
  openCreateCustomEnzyme: {
    name: "Create Custom Enzyme",
    handler: () => {
      showDialog({
        dialogType: "CreateCustomEnzyme"
      });
    },
    isHidden: props => Boolean(asRuntimeProps(props).overrideManageEnzymes)
  }
};

function getToolCommandProps(ctx: Parameters<CommandDefinition["run"]>[0]) {
  return asRuntimeProps(ctx.legacy?.props ?? {});
}

export const toolCommandRegistryDefinitions: CommandDefinition[] = [
  {
    id: "simulateDigestion",
    label: "simulateDigestion",
    hotkeys: ["mod+shift+d"],
    isVisible: ctx => !isProtein(getToolCommandProps(ctx)),
    ui: {
      hotkeyProps: { preventDefault: true }
    },
    run: ctx => {
      getToolCommandProps(ctx).createNewDigest?.();
    }
  },
  {
    id: "simulatePCR",
    label: "simulatePCR",
    hotkeys: ["mod+shift+p"],
    isVisible: ctx => !isProtein(getToolCommandProps(ctx)),
    ui: {
      hotkeyProps: { preventDefault: true }
    },
    run: ctx => {
      getToolCommandProps(ctx).createNewPCR?.();
    }
  },
  {
    id: "restrictionEnzymesManager",
    label: "Manage Enzymes",
    ui: {
      name: "Manage Enzymes"
    },
    isVisible: ctx => !isProtein(getToolCommandProps(ctx)),
    run: ctx => {
      const props = getToolCommandProps(ctx);
      if (props.enzymeManageOverride) {
        props.enzymeManageOverride(props);
        return;
      }
      props.createYourOwnEnzymeReset?.();
      showDialog({
        dialogType: "EnzymesDialog",
        props: {
          inputSequenceToTestAgainst: props.sequenceData
            ? props.sequenceData.sequence
            : ""
        }
      });
    }
  },
  {
    id: "openFilterCutsites",
    label: "Filter Cut Sites",
    ui: {
      name: "Filter Cut Sites"
    },
    isVisible: ctx => !isProtein(getToolCommandProps(ctx)),
    run: ctx => {
      getToolCommandProps(ctx).openToolbarItemUpdate?.("cutsiteTool");
    }
  },
  {
    id: "openCreateCustomEnzyme",
    label: "Create Custom Enzyme",
    ui: {
      name: "Create Custom Enzyme"
    },
    isVisible: ctx => !Boolean(getToolCommandProps(ctx).overrideManageEnzymes),
    run: () => {
      showDialog({
        dialogType: "CreateCustomEnzyme"
      });
    }
  }
];
