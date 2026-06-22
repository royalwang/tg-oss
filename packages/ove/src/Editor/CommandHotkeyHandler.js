import React from "react";
import { compose } from "redux";
import withEditorProps from "../withEditorProps";
import { withHotkeys } from "@teselagen/ui";
import { HotkeysDialog } from "@teselagen/ui";
import {
  commandDefinitionsToHotkeyDefs,
  commandDefinitionsToHotkeyHandlers
} from "../registries/commandHotkeyAdapter";
import { legacyCommandRegistryDefinitions } from "../commands";
import {
  createCommandExecutor,
  createEditorRegistries,
  createLegacyEditorExecutionContext
} from "../core";

const hotkeyCommandDefinitions = legacyCommandRegistryDefinitions.filter(
  command => !["cut", "copy", "paste"].includes(command.id)
);

class CommandHotkeyHandler extends React.Component {
  constructor(props) {
    super(props);
    this.registries = createEditorRegistries();
    this.registries.commands.extend(hotkeyCommandDefinitions);
    this.commandExecutor = createCommandExecutor();
    this.hotkeyDefs = commandDefinitionsToHotkeyDefs(hotkeyCommandDefinitions);
    this.handlers = commandDefinitionsToHotkeyHandlers(
      hotkeyCommandDefinitions,
      (commandId, contextInfo) => this.executeHotkeyCommand(commandId, contextInfo)
    );

    this.Handler = withHotkeys(this.hotkeyDefs, this.handlers);
  }

  executeHotkeyCommand = (commandId, contextInfo) => {
    return this.commandExecutor.execute(
      commandId,
      createLegacyEditorExecutionContext(
        this.props,
        this.registries,
        contextInfo
      )
    );
  };

  render() {
    return (
      <React.Fragment>
        <this.Handler key="handla" />
        <HotkeysDialog
          dialogTitle="Editor Hotkeys"
          key="hotkeyDialog"
          hotkeySets={{
            Editor: {
              "Search File Menu": this.props.menuSearchHotkey || "cmd+/",
              ...this.hotkeyDefs
            }
          }}
          {...this.props.hotkeyDialogProps}
        />
      </React.Fragment>
    );
  }
}

export default compose(withEditorProps)(CommandHotkeyHandler);
