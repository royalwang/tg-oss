import * as React from "react";
import { Provider } from "react-redux";
import { render, unmountComponentAtNode } from "react-dom";
import sizeMe from "react-sizeme";

import AlignmentView from "../AlignmentView";
import addAlignment from "../addAlignment";
import type { EditorName } from "../core/types";
import Editor from "../Editor";
import updateEditor from "../updateEditor";
import VersionHistoryView from "../VersionHistoryView";
import makeStore from "./makeStore";

type StandaloneStore = {
  getState(): {
    VectorEditor: Record<string, any> & {
      __allEditorsOptions?: {
        alignments?: Record<string, unknown>;
      };
    };
  };
  dispatch(action: unknown): void;
};

type StandaloneEditorProps = Record<string, unknown> & {
  editorName: EditorName;
};

type StandaloneAlignmentProps = Record<string, any> & {
  id?: string;
  size?: {
    width?: number;
  };
};

type StandaloneVersionHistoryProps = Record<string, unknown> & {
  editorName: EditorName;
};

type CreateVectorEditorNode = HTMLElement | "createDomNodeForMe";

type CreateVectorEditorOptions = Record<string, unknown> & {
  editorName?: EditorName;
};

type StandaloneEditorHandle = {
  renderResponse: unknown;
  close(): void;
  updateEditor(values: Record<string, unknown>): void;
  addAlignment(values: Record<string, unknown>): void;
  getState(): unknown;
};

type StandaloneVersionHistoryHandle = {
  renderResponse: unknown;
  updateEditor(values: Record<string, unknown>): void;
  getState(): unknown;
};

type StandaloneAlignmentHandle = {
  renderResponse: unknown;
  updateAlignment(values: Record<string, unknown>): void;
  getState(): unknown;
};

let store: StandaloneStore | undefined;

function ensureStore() {
  if (!store) {
    store = makeStore() as StandaloneStore;
  }
  return store;
}

function StandaloneEditor(props: StandaloneEditorProps) {
  const standaloneStore = ensureStore();
  return (
    <Provider store={standaloneStore}>
      <Editor {...props} />
    </Provider>
  );
}

function StandaloneAlignment(props: StandaloneAlignmentProps) {
  const standaloneStore = ensureStore();
  return (
    <Provider store={standaloneStore}>
      <AlignmentView
        {...{
          ...props,
          dimensions: { width: props.size?.width }
        }}
      />
    </Provider>
  );
}

function StandaloneVersionHistoryView(props: StandaloneVersionHistoryProps) {
  const standaloneStore = ensureStore();
  return (
    <Provider store={standaloneStore}>
      <VersionHistoryView {...props} />
    </Provider>
  );
}

function resolveEditorNode(nodeOrDirective: CreateVectorEditorNode) {
  if (nodeOrDirective === "createDomNodeForMe") {
    const node = document.createElement("div");
    node.className = "ove-created-div";
    document.body.appendChild(node);
    return {
      node,
      nodeWasCreatedByOve: true
    };
  }

  return {
    node: nodeOrDirective,
    nodeWasCreatedByOve: false
  };
}

export default function createVectorEditor(
  nodeOrDirective: CreateVectorEditorNode,
  { editorName = "StandaloneEditor", ...rest }: CreateVectorEditorOptions = {}
): StandaloneEditorHandle {
  const standaloneStore = ensureStore();
  const { node, nodeWasCreatedByOve } = resolveEditorNode(nodeOrDirective);

  const editor: StandaloneEditorHandle = {
    renderResponse: render(
      <StandaloneEditor {...{ editorName, ...rest }} />,
      node
    ),
    close: () => {
      unmountComponentAtNode(node);
      if (nodeWasCreatedByOve && node.parentNode) {
        node.remove();
      }
    },
    updateEditor: values => {
      updateEditor(standaloneStore, editorName, values);
    },
    addAlignment: values => {
      addAlignment(standaloneStore, values);
    },
    getState: () => {
      return standaloneStore.getState().VectorEditor[editorName];
    }
  };

  return editor;
}

export function createVersionHistoryView(
  node: HTMLElement,
  {
    editorName = "StandaloneVersionHistoryView",
    ...rest
  }: CreateVectorEditorOptions = {}
): StandaloneVersionHistoryHandle {
  const standaloneStore = ensureStore();

  return {
    renderResponse: render(
      <StandaloneVersionHistoryView {...{ editorName, ...rest }} />,
      node
    ),
    updateEditor: values => {
      updateEditor(standaloneStore, editorName, values);
    },
    getState: () => {
      return standaloneStore.getState().VectorEditor[
        "StandaloneVersionHistoryView"
      ];
    }
  };
}

const SizedStandaloneAlignment = sizeMe()(StandaloneAlignment);

export function createAlignmentView(
  node: HTMLElement,
  props: StandaloneAlignmentProps = {}
): StandaloneAlignmentHandle {
  const standaloneStore = ensureStore();

  const editor: StandaloneAlignmentHandle = {
    renderResponse: render(<SizedStandaloneAlignment {...props} />, node),
    updateAlignment: values => {
      addAlignment(standaloneStore, values);
    },
    getState: () => {
      if (!props.id) {
        throw new Error(
          'Please pass an id when using createAlignmentView. eg createAlignmentView(myDiv, {id: "someUniqueId"})'
        );
      }

      return standaloneStore.getState().VectorEditor.__allEditorsOptions
        ?.alignments?.[props.id];
    }
  };

  editor.updateAlignment(props);
  return editor;
}

const oveWindow = window as Window &
  typeof globalThis & {
    createVectorEditor?: typeof createVectorEditor;
    createAlignmentView?: typeof createAlignmentView;
    createVersionHistoryView?: typeof createVersionHistoryView;
  };

oveWindow.createVectorEditor = createVectorEditor;
oveWindow.createAlignmentView = createAlignmentView;
oveWindow.createVersionHistoryView = createVersionHistoryView;
