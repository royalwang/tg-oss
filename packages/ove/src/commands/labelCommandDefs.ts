import { map } from "lodash-es";

import type { CommandDefinition } from "../core/types";
import type { LegacyCommandDefinitions } from "../registries/legacyCommandAdapter";

type LegacyRuntimeProps = {
  labelLineIntensity?: number;
  labelSize?: number;
  changeLabelLineIntensity?: (value: number) => void;
  changeLabelSize?: (value: number) => void;
};

const labelIntensities = {
  Low: 0.1,
  Medium: 0.4,
  High: 0.9
} as const;

const labelSizes = {
  "33%": 3,
  "50%": 4,
  "75%": 6,
  "100%": 8,
  "125%": 10,
  "150%": 12,
  "200%": 16
} as const;

function asRuntimeProps(props: Record<string, unknown> | unknown): LegacyRuntimeProps {
  return props as LegacyRuntimeProps;
}

export const labelCommandDefs: LegacyCommandDefinitions = {
  adjustLabelLineIntensity: {
    name: "Label Line Intensity",
    submenu: (props: Record<string, unknown>) =>
      map(Object.keys(labelIntensities), (key: string) => ({
        text: key,
        checked:
          asRuntimeProps(props).labelLineIntensity ===
          labelIntensities[key as keyof typeof labelIntensities],
        onClick: () =>
          asRuntimeProps(props).changeLabelLineIntensity?.(
            labelIntensities[key as keyof typeof labelIntensities]
          )
      }))
  },
  adjustLabelSize: {
    name: "Circular Label Size",
    submenu: (props: Record<string, unknown>) =>
      map(Object.keys(labelSizes), (key: string) => ({
        text: key,
        checked:
          asRuntimeProps(props).labelSize ===
          labelSizes[key as keyof typeof labelSizes],
        onClick: () =>
          asRuntimeProps(props).changeLabelSize?.(
            labelSizes[key as keyof typeof labelSizes]
          )
      }))
  }
};

function getLabelCommandProps(ctx: Parameters<CommandDefinition["run"]>[0]) {
  return asRuntimeProps(ctx.legacy?.props ?? {});
}

export const labelCommandRegistryDefinitions: CommandDefinition[] = [
  {
    id: "adjustLabelLineIntensity",
    label: "Label Line Intensity",
    ui: {
      name: "Label Line Intensity",
      submenu: (ctx: Parameters<CommandDefinition["run"]>[0]) => {
        const props = getLabelCommandProps(ctx);
        return map(Object.keys(labelIntensities), (key: string) => ({
          text: key,
          checked:
            props.labelLineIntensity ===
            labelIntensities[key as keyof typeof labelIntensities],
          onClick: () =>
            props.changeLabelLineIntensity?.(
              labelIntensities[key as keyof typeof labelIntensities]
            )
        }));
      }
    },
    run: () => {}
  },
  {
    id: "adjustLabelSize",
    label: "Circular Label Size",
    ui: {
      name: "Circular Label Size",
      submenu: (ctx: Parameters<CommandDefinition["run"]>[0]) => {
        const props = getLabelCommandProps(ctx);
        return map(Object.keys(labelSizes), (key: string) => ({
          text: key,
          checked:
            props.labelSize === labelSizes[key as keyof typeof labelSizes],
          onClick: () =>
            props.changeLabelSize?.(labelSizes[key as keyof typeof labelSizes])
        }));
      }
    },
    run: () => {}
  }
];
