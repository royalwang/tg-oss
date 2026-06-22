import { commandMenuEnhancer } from "@teselagen/ui";

import moveCaret from "./moveCaret";
import { handleCaretMoved } from "./clickAndDragUtils";
import getBpsPerRow from "./getBpsPerRow";
import getCommands from "../commands";
import type {
  LegacyInteractionSelectionLayer,
  LegacyInteractionSequenceData
} from "./types";

type VectorInteractionKeyBinder = {
  bind(keys: string | string[], handler: (event: KeyboardEvent) => void): void;
};

type MoveCaretBindingType =
  | "moveCaretLeftOne"
  | "moveCaretRightOne"
  | "moveCaretUpARow"
  | "moveCaretDownARow"
  | "moveCaretToEndOfRow"
  | "moveCaretToStartOfRow"
  | "moveCaretToStartOfSequence"
  | "moveCaretToEndOfSequence";

type KeyboardInteractionProps = {
  selectionLayer?: LegacyInteractionSelectionLayer;
  caretPosition?: number;
  sequenceLength?: number;
  sequenceData: LegacyInteractionSequenceData;
  circular?: boolean;
  caretPositionUpdate(position: number): void;
  selectionLayerUpdate(selection: LegacyInteractionSelectionLayer): void;
};

type KeyboardInteractionHandlers = {
  getProps(): KeyboardInteractionProps;
  handleDnaInsert(event: KeyboardEvent): void;
  handleDnaDelete(event: KeyboardEvent): void;
};

type CommandEnhancerSource = {
  [key: string]: unknown;
};

const dnaInsertKeySequence =
  "-.*ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz".split("");

const moveCaretBindings: Array<{
  keyCombo: string[];
  type: MoveCaretBindingType;
}> = [
  { keyCombo: ["left", "shift+left"], type: "moveCaretLeftOne" },
  { keyCombo: ["right", "shift+right"], type: "moveCaretRightOne" },
  { keyCombo: ["up", "shift+up"], type: "moveCaretUpARow" },
  { keyCombo: ["down", "shift+down"], type: "moveCaretDownARow" },
  {
    keyCombo: ["alt+right", "alt+shift+right"],
    type: "moveCaretToEndOfRow"
  },
  {
    keyCombo: ["alt+left", "alt+shift+left"],
    type: "moveCaretToStartOfRow"
  },
  {
    keyCombo: ["alt+up", "alt+shift+up"],
    type: "moveCaretToStartOfSequence"
  },
  {
    keyCombo: ["alt+down", "alt+shift+down"],
    type: "moveCaretToEndOfSequence"
  }
];

export function bindVectorInteractionKeys(
  combokeys: VectorInteractionKeyBinder,
  handlers: KeyboardInteractionHandlers
) {
  combokeys.bind(dnaInsertKeySequence, event => {
    handlers.handleDnaInsert(event);
  });

  moveCaretBindings.forEach(({ keyCombo, type }) => {
    combokeys.bind(keyCombo, event => {
      const shiftHeld = event.shiftKey;
      const props = handlers.getProps();
      const bpsPerRow = getBpsPerRow(props);
      const {
        selectionLayer,
        caretPosition,
        sequenceLength,
        sequenceData: { isProtein, circular } = {},
        circular: circular2,
        caretPositionUpdate,
        selectionLayerUpdate
      } = props;

      const moveBy = moveCaret({
        sequenceLength,
        bpsPerRow,
        caretPosition,
        selectionLayer,
        isProtein,
        shiftHeld,
        type
      });

      handleCaretMoved({
        moveBy,
        circular: circular || circular2,
        sequenceLength,
        caretPosition,
        selectionLayer,
        shiftHeld,
        type,
        caretPositionUpdate,
        selectionLayerUpdate
      });

      event.stopPropagation();
    });
  });

  combokeys.bind(["backspace", "del"], event => {
    handlers.handleDnaDelete(event);
  });
}

export function createVectorInteractionCommandEnhancer(
  interactionSource: CommandEnhancerSource
) {
  return commandMenuEnhancer(getCommands(interactionSource), {
    useTicks: true,
    omitIcons: true
  });
}
