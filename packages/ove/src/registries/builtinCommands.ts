import type { CommandDefinition } from "../core/types";

export const builtinCommandDefinitions: CommandDefinition[] = [
  {
    id: "file.save",
    label: "Save",
    group: "file",
    hotkeys: ["mod+s"],
    isVisible: ctx => Boolean(ctx.state.tools?.["handleSave"]),
    isEnabled: ctx => Boolean(ctx.state.document?.sequence),
    run: ctx => {
      const handleSave = ctx.state.tools?.["handleSave"];
      if (typeof handleSave === "function") {
        handleSave();
      }
    }
  },
  {
    id: "edit.undo",
    label: "Undo",
    group: "edit",
    hotkeys: ["mod+z"],
    run: ctx => {
      ctx.dispatch({
        type: "VE_UNDO",
        meta: { editorName: ctx.state.name }
      });
    }
  },
  {
    id: "edit.redo",
    label: "Redo",
    group: "edit",
    hotkeys: ["mod+shift+z"],
    run: ctx => {
      ctx.dispatch({
        type: "VE_REDO",
        meta: { editorName: ctx.state.name }
      });
    }
  }
];
