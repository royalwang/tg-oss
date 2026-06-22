import { genericCommandFactory } from "@teselagen/ui";
import { noop } from "lodash-es";
import {
  createCommandExecutor,
  createLegacyCommandProps,
  createEditorRegistries,
  createLegacyEditorExecutionContext,
  createLegacyEditorInstanceState,
  getLegacyEditorStateFromProps
} from "../core";
import { bindRegistryLegacyFacade } from "../registries";

export function buildCommandExecutionContextFromProps(
  props,
  registries,
  contextInfo
) {
  return createLegacyEditorExecutionContext(props, registries, contextInfo);
}

export function createUiCommandsFromCommandDefinitions(
  commandDefinitions,
  propsOrGetter,
  {
    registries = createEditorRegistries(),
    contextInfoFactory = () => undefined
  } = {}
) {
  const getProps =
    typeof propsOrGetter === "function" ? propsOrGetter : () => propsOrGetter;
  registries.commands.extend(commandDefinitions, {
    collisionPolicy: "override"
  });
  const commandExecutor = createCommandExecutor();

  return commandDefinitions.reduce((acc, commandDefinition) => {
    const getCtx = contextInfo =>
      buildCommandExecutionContextFromProps(
        getProps(),
        registries,
        contextInfo ?? contextInfoFactory()
      );
    const command = {
      id: commandDefinition.id,
      execute: contextInfo =>
        commandExecutor.execute(commandDefinition.id, getCtx(contextInfo))
    };

    Object.defineProperty(command, "name", {
      get: () =>
        commandDefinition.ui?.name !== undefined
          ? getUiValue(commandDefinition.ui.name, getCtx())
          : commandDefinition.label
    });

    if (commandDefinition.hotkeys?.length) {
      Object.defineProperty(command, "hotkey", {
        get: () =>
          commandDefinition.hotkeys.length === 1
          ? commandDefinition.hotkeys[0]
          : commandDefinition.hotkeys
      });
    }

    if (commandDefinition.ui?.hotkeyProps !== undefined) {
      Object.defineProperty(command, "hotkeyProps", {
        get: () => getUiValue(commandDefinition.ui.hotkeyProps, getCtx())
      });
    }

    Object.defineProperty(command, "isDisabled", {
      get: () => {
        const enabled = commandDefinition.isEnabled
          ? commandDefinition.isEnabled(getCtx())
          : true;
        return enabled !== true;
      }
    });

    Object.defineProperty(command, "isHidden", {
      get: () => {
        const visible = commandDefinition.isVisible
          ? commandDefinition.isVisible(getCtx())
          : true;
        return visible !== true;
      }
    });

    if (commandDefinition.ui?.isActive !== undefined) {
      Object.defineProperty(command, "isActive", {
        get: () => Boolean(getUiValue(commandDefinition.ui.isActive, getCtx()))
      });
    }

    [
      ["icon", commandDefinition.ui?.icon],
      ["inactiveIcon", commandDefinition.ui?.inactiveIcon],
      ["shortName", commandDefinition.ui?.shortName],
      ["inactiveName", commandDefinition.ui?.inactiveName],
      ["description", commandDefinition.ui?.description],
      ["tooltip", commandDefinition.ui?.tooltip],
      ["submenu", commandDefinition.ui?.submenu],
      ["component", commandDefinition.ui?.component]
    ].forEach(([key, value]) => {
      if (value !== undefined) {
        Object.defineProperty(command, key, {
          get: () => getUiValue(value, getCtx())
        });
      }
    });

    acc[commandDefinition.id] = command;
    return acc;
  }, {});
}

function getUiValue(value, ctx) {
  return typeof value === "function" ? value(ctx) : value;
}

export function oveCommandFactory(instance, commandDefinitions) {
  const registries = createEditorRegistries();
  registries.commands.extend(commandDefinitions, {
    collisionPolicy: "override"
  });
  const commandExecutor = createCommandExecutor();
  const getCtx = contextInfo =>
    buildCommandExecutionContextFromProps(instance.props, registries, contextInfo);
  const registryBackedCommandDefs = bindRegistryLegacyFacade(
    commandDefinitions,
    getCtx,
    (commandId, contextInfo) => commandExecutor.execute(commandId, getCtx(contextInfo))
  );

  return genericCommandFactory({
    getArguments(cmdId, [ctxInfo]) {
      const editorState = getLegacyEditorStateFromProps(instance.props);
      const editorInstanceState = createLegacyEditorInstanceState(
        instance.props,
        editorState
      );
      const args = [
        createLegacyCommandProps(instance.props, editorState, editorInstanceState),
        editorState
      ];
      args.push(ctxInfo);
      return args;
    },
    handleReturn: noop,
    commandDefs: instance.props.massageCmds
      ? instance.props.massageCmds(registryBackedCommandDefs)
      : registryBackedCommandDefs
  });
}
