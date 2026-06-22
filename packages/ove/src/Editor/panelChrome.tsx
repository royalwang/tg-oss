import { Button, Icon, Tooltip } from "@blueprintjs/core";
import { showContextMenu } from "@teselagen/ui";
import classNames from "classnames";
import { camelCase } from "lodash-es";
import { Draggable, Droppable } from "@hello-pangea/dnd";
import * as React from "react";

import { ReflexElement, ReflexSplitter } from "../Reflex";
import type { PanelGroup } from "../core/types";

export function getSplitScreenListStyle(
  isDraggingOver: boolean,
  isDragging: boolean
): Record<string, unknown> {
  return {
    position: "absolute",
    height: "100%",
    width: "50%",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    wordWrap: "normal",
    opacity: 0,
    ...(isDragging && { opacity: 0.7, zIndex: 10000, background: "lightgrey" }),
    ...(isDraggingOver && { background: "lightblue" }),
    left: "50%"
  };
}

type PanelGroupChromeArgs = {
  index: number;
  panelGroup: PanelGroup;
  activePanelId?: string;
  isFullScreen: boolean;
  panel: React.ReactNode;
  panelsToShow: PanelGroup[];
  tabDraggable: boolean;
  tabDragging: boolean;
  tabHeight: number;
  windowDimensions: Record<string, unknown>;
  reflexElementProps: Record<string, unknown>;
  isMobileLayout: boolean;
  closePanel(id: string): void;
  setPanelAsActive(id: string): void;
  collapseSplitScreen(id: string): void;
  expandTabToSplitScreen(id: string): void;
  togglePanelFullScreen(id: string): void;
  onPanelTabClose?(id: string): boolean | void;
};

export function renderPanelGroupChrome({
  index,
  panelGroup,
  activePanelId,
  isFullScreen,
  panel,
  panelsToShow,
  tabDraggable,
  tabDragging,
  tabHeight,
  windowDimensions,
  reflexElementProps,
  isMobileLayout,
  closePanel,
  setPanelAsActive,
  collapseSplitScreen,
  expandTabToSplitScreen,
  togglePanelFullScreen,
  onPanelTabClose
}: PanelGroupChromeArgs) {
  const showTabRightClickContextMenu = (event: any, id?: string) => {
    const tabIdToUse = id || activePanelId;
    if (!tabIdToUse) return;
    showContextMenu(
      [
        {
          onClick: () => {
            panelsToShow.length > 1
              ? collapseSplitScreen(tabIdToUse)
              : expandTabToSplitScreen(tabIdToUse);
          },
          text:
            panelsToShow.length > 1
              ? "Collapse Split Screen"
              : "View in Split Screen"
        },
        {
          onClick: () => {
            togglePanelFullScreen(tabIdToUse);
          },
          text: "View in Fullscreen"
        }
      ],
      undefined,
      event
    );
    event.preventDefault();
    event.stopPropagation();
  };

  const toReturn: React.ReactNode[] = [];
  if (index > 0) {
    toReturn.push(
      <ReflexSplitter
        key={String(activePanelId) + "splitter"}
        style={{ zIndex: 1 }}
        propagate
      />
    );
  }

  toReturn.push(
    <ReflexElement
      key={activePanelId}
      activePanelId={activePanelId}
      minSize="200"
      {...reflexElementProps}
    >
      {[
        <Droppable
          key={"droppable-id-" + index.toString()}
          direction="horizontal"
          droppableId={"droppable-id-" + index.toString()}
        >
          {(dropProvided: any, dropSnapshot: any) => (
            <div
              className={classNames("ve-draggable-tabs", {
                "is-dragging-over": dropSnapshot.isDraggingOver
              })}
              data-test={"ve-draggable-tabs" + index}
              ref={dropProvided.innerRef}
              style={{
                height: tabHeight,
                paddingLeft: 3
              }}
            >
              {panelGroup.map(({ id, name, canClose }, panelIndex: number) => {
                let nameToShow: React.ReactNode =
                  typeof name === "string" || typeof name === "number"
                    ? name
                    : id;
                if (isMobileLayout && typeof nameToShow === "string") {
                  nameToShow = nameToShow.replace("Map", "");
                }
                return (
                  <Draggable
                    isDragDisabled={!tabDraggable}
                    key={id}
                    index={panelIndex}
                    draggableId={id}
                  >
                    {(provided: any) => (
                      <div
                        style={{
                          wordWrap: "normal",
                          flex: "0 0 auto",
                          maxWidth: "100%",
                          fontSize: "14px"
                        }}
                        onClick={() => {
                          setPanelAsActive(id);
                        }}
                      >
                        <div
                          onContextMenu={event => {
                            showTabRightClickContextMenu(event, id);
                          }}
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                          style={{
                            userSelect: "none",
                            cursor: tabDraggable ? "move" : "pointer",
                            flex: "0 0 auto",
                            ...provided.draggableProps.style
                          }}
                        >
                          <div
                            style={{
                              padding: 3,
                              borderBottom:
                                id === activePanelId
                                  ? "2px solid #106ba3"
                                  : "none",
                              color:
                                id === activePanelId
                                  ? "#106ba3"
                                  : "undefined",
                              marginLeft: 13,
                              marginRight: 13
                            }}
                            className={
                              (id === activePanelId ? "veTabActive " : "") +
                              camelCase("veTab-" + nameToShow)
                            }
                          >
                            {isFullScreen && (
                              <div
                                style={{
                                  zIndex: 15002,
                                  position: "fixed",
                                  top: 3,
                                  right: 25
                                }}
                              >
                                <Tooltip position="left" content="Minimize Tab">
                                  <Button
                                    minimal
                                    icon="minimize"
                                    onClick={(event: any) => {
                                      event.stopPropagation();
                                      if (activePanelId) {
                                        togglePanelFullScreen(activePanelId);
                                      }
                                    }}
                                  />
                                </Tooltip>
                              </div>
                            )}
                            {nameToShow}
                            {canClose && (
                              <Icon
                                icon="small-cross"
                                onClick={() => {
                                  if (
                                    onPanelTabClose &&
                                    !onPanelTabClose(id)
                                  ) {
                                    return;
                                  }
                                  closePanel(id);
                                }}
                                style={{ paddingLeft: 5 }}
                                className="ve-clickable"
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </Draggable>
                );
              })}
              {dropProvided.placeholder}
            </div>
          )}
        </Droppable>,
        ...(panelsToShow.length === 1
          ? [
              <Droppable
                key="extra-drop-box"
                direction="horizontal"
                droppableId={"droppable-id-" + (index + 1).toString()}
              >
                {(dropProvided: any, dropSnapshot: any) => (
                  <div
                    ref={dropProvided.innerRef}
                    style={getSplitScreenListStyle(
                      dropSnapshot.isDraggingOver,
                      tabDragging
                    )}
                  >
                    <div
                      style={{
                        position: "absolute",
                        left: "45%",
                        top: "45%",
                        fontSize: 26
                      }}
                    >
                      {" "}
                      + Add Tab
                    </div>
                    {dropProvided.placeholder}
                  </div>
                )}
              </Droppable>
            ]
          : []),
        isFullScreen ? (
          <div
            key="veWhiteBackground"
            className="veWhiteBackground"
            style={{
              zIndex: 15000,
              position: "fixed",
              top: 0,
              left: 0,
              ...windowDimensions
            }}
          >
            {panel}
          </div>
        ) : (
          panel
        )
      ]}
    </ReflexElement>
  );

  return toReturn;
}

export function appendExtraRightSidePanel(
  panels: React.ReactNode[],
  options: {
    extraRightSidePanel?: React.ReactNode;
    reflexElementProps: Record<string, unknown>;
  }
) {
  const { extraRightSidePanel, reflexElementProps } = options;
  if (!extraRightSidePanel) return panels;

  return [
    ...panels,
    <ReflexSplitter
      key="extraRightSidePanelSplitter"
      style={{ zIndex: 1 }}
      propagate
    />,
    <ReflexElement
      key="extraRightSidePanel"
      minSize="350"
      maxSize="350"
      {...reflexElementProps}
    >
      {extraRightSidePanel}
    </ReflexElement>
  ];
}
