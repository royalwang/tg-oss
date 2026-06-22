import React from "react";
import { Icon } from "@blueprintjs/core";
import ToolbarItem from "./ToolbarItem";
import { connectToEditor } from "../withEditorProps";

export default connectToEditor(({ editorViewModel }) => {
  return {
    disabled: !editorViewModel?.persistence?.canUndo
  };
})(({ toolbarItemProps, undo, disabled }) => {
  return (
    <ToolbarItem
      {...{
        Icon: <Icon data-test="veUndoTool" icon="undo" />,
        disabled,
        onIconClick: undo,
        tooltip: (
          <span>
            Undo <span style={{ fontSize: 10 }}>(Cmd/Ctrl+Z)</span>
          </span>
        ),
        ...toolbarItemProps
      }}
    />
  );
});
