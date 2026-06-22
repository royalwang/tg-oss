import React from "react";
import { Icon } from "@blueprintjs/core";
import { getBuiltinEditorRegistries, downloadCommandDefinitions } from "../registries";
import { connectToEditor } from "../withEditorProps";
import ToolbarItem from "./ToolbarItem";
import withEditorProps from "../withEditorProps";
import { CommandMenuDropdown } from "../react/components/primitives";

const builtinEditorRegistries = getBuiltinEditorRegistries();

export default connectToEditor()(({ toolbarItemProps }) => {
  return (
    <ToolbarItem
      {...{
        tooltip: "Export",
        Dropdown,
        noDropdownIcon: true,
        onIconClick: "toggleDropdown",
        Icon: <Icon data-test="veDownloadTool" icon="import" />,
        ...toolbarItemProps
      }}
    />
  );
});

const Dropdown = withEditorProps(props => {
  return (
    <CommandMenuDropdown
      {...props}
      commandDefinitions={downloadCommandDefinitions}
      menuDefinition={[
        "download.genbankLike",
        "download.dnaFasta",
        "download.proteinFasta",
        "download.teselagenJson"
      ]}
      registries={builtinEditorRegistries}
    />
  );
});
