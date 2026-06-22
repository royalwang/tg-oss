import { Menu } from "@blueprintjs/core";
import * as React from "react";
import { branch } from "recompose";
import { compose } from "redux";
import { withStore } from "@teselagen/ui";

import withEditorProps from "../withEditorProps";

export function ConnectedEditorMenu({
  children = []
}: {
  children?: React.ReactNode | React.ReactNode[];
}) {
  const childArray = Array.isArray(children) ? children : [children];
  return <Menu>{childArray.map((child: any) => React.cloneElement(child))}</Menu>;
}

const ConnectedMenuBase = withEditorProps(ConnectedEditorMenu);

export function createConnectedEditorMenu(
  parentProps: Record<string, any>
): React.ComponentType<Record<string, any>> {
  return function ConnectedMenu(props: Record<string, any>) {
    return <ConnectedMenuBase {...parentProps} {...props} />;
  };
}

export function createWithEditorInteractionsEnhancer(
  VectorInteractionHOC: (Component: any) => any
) {
  return compose(
    withStore,
    withEditorProps,
    branch(
      ({ noInteractions }: Record<string, any>) => !noInteractions,
      VectorInteractionHOC
    )
  );
}
