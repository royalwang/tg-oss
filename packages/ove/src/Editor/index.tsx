import { debounce, find, get, isArray, flatMap, map, pick } from "lodash-es";
import {
  ContextMenu
} from "@blueprintjs/core";
import PropTypes from "prop-types";
import * as React from "react";
import { compose } from "redux";
import { withHandlers } from "recompose";
import { DragDropContext } from "@hello-pangea/dnd";
import isMobile from "is-mobile";

import selectors from "../selectors";
import VersionHistoryView from "../VersionHistoryView";
import { importSequenceFromFile } from "../withEditorProps";
import { showAddOrEditAnnotationDialog } from "../GlobalDialogUtils";
import { connectToEditor, handleSave } from "../withEditorProps";
import CommandHotkeyHandler from "./CommandHotkeyHandler";
import { ReflexContainer } from "../Reflex";
import { ToolBar } from "../ToolBar";
import StatusBar from "../StatusBar";
import DropHandler from "./DropHandler";
import { userDefinedHandlersAndOpts } from "./userDefinedHandlersAndOpts";
import { GlobalDialog } from "../GlobalDialog";
import { getClientX, getClientY } from "../utils/editorUtils";
import { tabHeight } from "../constants";
import {
  getBuiltinLegacyPanelMap,
  resolveEditorRegistries,
  resolveLegacyPanelMap,
  type LegacyPanelMap
} from "../registries";
import {
  getActivePanelRuntime,
  getHasFullscreenPanel,
  renderEditorPanel
} from "./panelAssembly";
import {
  getFirstActivePanelId,
  movePanelTab,
  projectPanelsToShow,
  type PanelDragResult
} from "./panelLayout";
import {
  appendExtraRightSidePanel,
  renderPanelGroupChrome
} from "./panelChrome";
import {
  buildDropHandlerChromeStyle,
  buildGlobalDialogProps,
  buildHotkeyHandlerProps,
  buildToolbarChromeProps,
  PreviewModeSurface
} from "./shellAssembly";
import {
  buildEditorDimensions,
  expandEditorDimensionsForFullscreen,
  resolvePreviewFullscreenState,
  resolveWindowDimensions,
  syncPreviewBodyClass,
  type EditorDimensions
} from "./uiOrchestration";
import type {
  EditorName,
  EditorRegistries,
  PanelGroup,
  SequenceData,
  SelectionRange
} from "../core/types";

import "../Reflex/reflex-styles.css";
import "./style.css";

const builtinPanelMap = getBuiltinLegacyPanelMap();

type LegacyAnnotationRecord = {
  id?: string;
  [key: string]: unknown;
};

type EditorProps = {
  initialAnnotationToEdit?: string;
  shouldAutosave?: boolean;
  handleSave: () => void;
  collapseSplitScreen: (panelId: string) => void;
  sequenceData: SequenceData;
  filteredRestrictionEnzymesUpdate: (value: unknown) => void;
  panelsShown: PanelGroup[];
  panelsShownUpdate: (panels: PanelGroup[]) => void;
  previewModeButtonMenu?: any;
  togglePreviewFullscreen?: () => void;
  onPreviewModeFullscreenClose?: () => void;
  allowPanelTabDraggable?: boolean;
  annotationsToSupport?: any;
  caretPositionUpdate?: (position: number) => void;
  closePanel: (id: string) => void;
  displayMenuBarAboveTools?: boolean;
  editorName: EditorName;
  fullScreenOffsets?: {
    xOffset?: number;
    yOffset?: number;
  };
  expandTabToSplitScreen: (id: string) => void;
  extraRightSidePanel?: React.ReactNode;
  getSequenceAtVersion?: unknown;
  getVersionList?: unknown;
  handleFullscreenClose?: () => void;
  height?: number | string | null;
  hideSingleImport?: boolean;
  hideStatusBar?: boolean;
  hoveredId?: unknown;
  isFullscreen?: boolean;
  maxInsertSize?: unknown;
  getAcceptedInsertChars?: any;
  showAminoAcidUnitAsCodon?: boolean;
  maxAnnotationsToDisplay?: unknown;
  minHeight?: number;
  onlyShowLabelsThatDoNotFit?: boolean;
  onSave?: unknown;
  previewModeFullscreen?: boolean;
  readOnly?: boolean;
  selectionLayer?: SelectionRange;
  setPanelAsActive: (id: string) => void;
  showCircularity?: boolean;
  showMenuBar?: boolean;
  StatusBarProps?: any;
  style?: React.CSSProperties;
  togglePanelFullScreen: (id: string) => void;
  ToolBarProps?: any;
  updateSequenceData?: (...args: unknown[]) => void;
  VersionHistoryViewProps?: any;
  withRotateCircularView?: boolean;
  withZoomCircularView?: boolean;
  withZoomLinearView?: boolean;
  withPreviewMode?: boolean;
  noVersionHistory?: boolean;
  versionHistory?: {
    viewVersionHistory?: boolean;
    [key: string]: unknown;
  };
  editorRegistries?: EditorRegistries;
  panelMap?: LegacyPanelMap;
  fontHeightMultiplier?: any;
  rightClickOverrides?: any;
  clickOverrides?: any;
  doubleClickOverrides?: any;
  nameFontSizeCircularView?: any;
  onPanelTabClose?: (id: string) => boolean | void;
  importSequenceFromFile?: (...args: unknown[]) => void;
  modifyTools?: any;
  contentLeft?: any;
  beforeReadOnlyChange?: any;
  menuSearchHotkey?: any;
  collapsePanel: (id: string) => void;
  [key: string]: unknown;
};
type EditorState = {
  rotationRadians: number;
  zoomLevel: number;
  isHotkeyDialogOpen: boolean;
  tabDragging: boolean;
  previewModeFullscreen: boolean;
  randomRerenderTrigger?: number;
};

export class Editor extends React.Component<EditorProps, EditorState> {
  override state: EditorState = {
    rotationRadians: 0,
    zoomLevel: 1,
    isHotkeyDialogOpen: false,
    tabDragging: false,
    previewModeFullscreen: false
  };

  hasShownInitialAnnotationToEditDialog?: boolean;
  inPreviewMode?: boolean;
  hasFullscreenPanel?: boolean;

  getExtraPanel = () => {
    return [];
  };

  getChildContext() {
    return { blueprintPortalClassName: "ove-portal" };
  }

  override componentDidUpdate(prevProps: EditorProps) {
    const initialAnnotationToEdit = this.props.initialAnnotationToEdit;
    if (
      initialAnnotationToEdit &&
      !this.hasShownInitialAnnotationToEditDialog &&
      !this.inPreviewMode
    ) {
      ["part", "feature", "primer"].forEach((type: string) => {
        if (initialAnnotationToEdit.startsWith(type)) {
          const annid = initialAnnotationToEdit.replace(
            type + "-",
            ""
          );
          const anns = this.props.sequenceData[
            `${type}s`
          ] as LegacyAnnotationRecord[] | Record<string, LegacyAnnotationRecord> | undefined;
          const annotation = find<LegacyAnnotationRecord>(
            anns,
            (a: LegacyAnnotationRecord) => a.id === annid
          );
          if (annotation) {
            showAddOrEditAnnotationDialog({ type, annotation });
            this.hasShownInitialAnnotationToEditDialog = true;
          }
        }
      });
    }
    if (
      this.props.shouldAutosave &&
      prevProps.sequenceData &&
      prevProps.sequenceData.stateTrackingId &&
      this.props.sequenceData.stateTrackingId !==
        prevProps.sequenceData.stateTrackingId
    ) {
      this.props.handleSave();
    }
  }

  updateDimensions = debounce(() => {
    this.setState({ randomRerenderTrigger: Math.random() });
  }, 100);

  override componentDidMount() {
    if (isMobile()) {
      const firstActivePanelId = getFirstActivePanelId(this.getPanelsToShow());
      if (firstActivePanelId) {
        this.props.collapseSplitScreen(firstActivePanelId);
      }
    }
    if (this.props.sequenceData?.id) {
      let hasSetSpecificFilter;
      try {
        try {
          const cutsiteFilterDefaultForThisSpecificSeq = JSON.parse(
            localStorage.getItem(
              `tgInitialCutsiteFilter-${this.props.sequenceData?.id}`
            ) || "null"
          );
          if (
            cutsiteFilterDefaultForThisSpecificSeq &&
            isArray(cutsiteFilterDefaultForThisSpecificSeq)
          ) {
            hasSetSpecificFilter = true;
            this.props.filteredRestrictionEnzymesUpdate(
              cutsiteFilterDefaultForThisSpecificSeq
            );
          }
        } catch (_e) {}
        const cutsiteFilterDefaultForAllSeqs = JSON.parse(
          localStorage.getItem("tgInitialCutsiteFilter") || "null"
        );

        if (
          !hasSetSpecificFilter &&
          cutsiteFilterDefaultForAllSeqs &&
          isArray(cutsiteFilterDefaultForAllSeqs)
        ) {
          this.props.filteredRestrictionEnzymesUpdate(
            cutsiteFilterDefaultForAllSeqs
          );
        }
      } catch (_e) {}
    }
    window.addEventListener("resize", this.updateDimensions);
    this.forceUpdate();
  }

  override componentWillUnmount() {
    window.removeEventListener("resize", this.updateDimensions);
  }

  onTabDragStart = () => {
    this.setState({ tabDragging: true });
  };

  onTabDragEnd = (result: PanelDragResult) => {
    this.setState({ tabDragging: false });
    const { panelsShownUpdate, panelsShown } = this.props;
    const newPanelsShown = movePanelTab(panelsShown, result);
    panelsShownUpdate(newPanelsShown);
  };

  getPanelsToShow = () => {
    const { panelsShown } = this.props;
    return projectPanelsToShow(panelsShown, isMobile());
  };

  onPreviewModeButtonContextMenu = (event: any) => {
    const { previewModeButtonMenu } = this.props;
    event.preventDefault();
    if (previewModeButtonMenu) {
      ContextMenu.show(previewModeButtonMenu, {
        left: getClientX(event),
        top: getClientY(event)
      });
    }
  };

  closeHotkeyDialog = () => {
    this.setState({ isHotkeyDialogOpen: false });
  };

  openHotkeyDialog = () => {
    this.setState({ isHotkeyDialogOpen: true });
  };

  togglePreviewFullscreen = () => {
    const {
      togglePreviewFullscreen,
      onPreviewModeFullscreenClose,
      previewModeFullscreen: controlledPreviewModeFullscreen
    } = this.props;
    if (togglePreviewFullscreen) togglePreviewFullscreen();
    const previewModeFullscreen = this.state.previewModeFullscreen;
    if (
      controlledPreviewModeFullscreen === undefined
        ? previewModeFullscreen
        : controlledPreviewModeFullscreen
    ) {
      onPreviewModeFullscreenClose && onPreviewModeFullscreenClose();
    }
    this.setState({
      previewModeFullscreen: !previewModeFullscreen
    });
  };

  override render() {
    const { previewModeFullscreen: uncontrolledPreviewModeFullscreen } = this.state;
    const {
      allowPanelTabDraggable = true,
      annotationsToSupport,
      caretPositionUpdate,
      closePanel,
      collapseSplitScreen,
      displayMenuBarAboveTools = true,
      editorName,
      fullScreenOffsets,
      expandTabToSplitScreen,
      extraRightSidePanel,
      getSequenceAtVersion,
      getVersionList,
      handleFullscreenClose,
      height: explicitHeightProp,
      hideSingleImport,
      hideStatusBar,
      hoveredId,
      isFullscreen,
      maxInsertSize,
      getAcceptedInsertChars,
      showAminoAcidUnitAsCodon,
      maxAnnotationsToDisplay,
      minHeight = 400,
      onlyShowLabelsThatDoNotFit = true,
      onSave,
      previewModeButtonMenu,
      previewModeFullscreen: controlledPreviewModeFullscreen,
      readOnly,
      selectionLayer,
      sequenceData: sequenceDataProp,
      setPanelAsActive,
      showCircularity,
      showMenuBar,
      StatusBarProps = {},
      style = {},
      togglePanelFullScreen,
      ToolBarProps = {},
      updateSequenceData,
      VersionHistoryViewProps,
      withRotateCircularView = true,
      withZoomCircularView = true,
      withZoomLinearView = true,
      withPreviewMode
    } = this.props;
    const explicitHeight =
      typeof explicitHeightProp === "number" ? explicitHeightProp : undefined;
    const sequenceData = sequenceDataProp || ({ sequence: "" } as SequenceData);

    if (
      !this.props.noVersionHistory &&
      this.props.versionHistory &&
      this.props.versionHistory.viewVersionHistory
    ) {
      return (
        <VersionHistoryView
          {...{
            onSave,
            updateSequenceData,
            caretPositionUpdate,
            editorName,
            sequenceData,
            getVersionList,
            getSequenceAtVersion,
            ...VersionHistoryViewProps
          }}
        />
      );
    }

    const {
      previewModeFullscreen: previewModeFullscreenFromControl,
      shouldRenderPreviewOnly
    } = resolvePreviewFullscreenState({
      controlledPreviewModeFullscreen,
      uncontrolledPreviewModeFullscreen,
      withPreviewMode
    });
    const previewModeFullscreen = !!(
      previewModeFullscreenFromControl || isFullscreen
    );
    const editorNode =
      document.querySelector(".veEditor") ||
      document.querySelector(".preview-mode-container");

    let editorDimensions: EditorDimensions = buildEditorDimensions({
      explicitHeight,
      minHeight,
        measuredParentHeight:
          ((editorNode as any)?.parentNode &&
            (editorNode as any).parentNode.clientHeight) ||
          0
    });
    syncPreviewBodyClass(previewModeFullscreen);

    if (shouldRenderPreviewOnly) {
      this.inPreviewMode = true;
      return (
        <PreviewModeSurface
          style={style}
          previewModeButtonMenu={previewModeButtonMenu}
          onOpenEditor={this.togglePreviewFullscreen}
          onOpenMenu={this.onPreviewModeButtonContextMenu}
          sequenceData={sequenceData}
          hoveredId={hoveredId}
          selectionLayer={selectionLayer}
          editorName={editorName}
        />
      );
    } else {
      this.inPreviewMode = false;
    }

    const tabDraggable = allowPanelTabDraggable && !isMobile();
    const { tabDragging } = this.state;
    const { xOffset, yOffset, windowDimensions } = resolveWindowDimensions({
      minHeight,
      previewModeFullscreen,
      fullScreenOffsets
    });
    const pickedUserDefinedHandlersAndOpts = pick(
      this.props,
      userDefinedHandlersAndOpts
    );
    const toolbarProps = buildToolbarChromeProps({
      pickedUserDefinedHandlersAndOpts,
      openHotkeyDialog: this.openHotkeyDialog,
      showMenuBar,
      displayMenuBarAboveTools,
      handleFullscreenClose,
      togglePreviewFullscreen: this.togglePreviewFullscreen,
      isProtein: sequenceData.isProtein,
      userDefinedHandlersAndOpts,
      annotationsToSupport,
      isFullscreen,
      previewModeFullscreen,
      modifyTools: this.props.modifyTools,
      contentLeft: this.props.contentLeft,
      editorName,
      beforeReadOnlyChange: this.props.beforeReadOnlyChange,
      toolBarProps: ToolBarProps
    });
    const hotkeyHandlerProps = buildHotkeyHandlerProps({
      menuSearchHotkey: this.props.menuSearchHotkey,
      isHotkeyDialogOpen: this.state.isHotkeyDialogOpen,
      closeHotkeyDialog: this.closeHotkeyDialog,
      pickedUserDefinedHandlersAndOpts,
      editorName
    });
    const globalDialogProps = buildGlobalDialogProps({
      editorName,
      pickedUserDefinedHandlersAndOpts,
      props: this.props
    });
    const reflexElementProps = {
      propagateDimensions: true,
      renderOnResizeRate: 50,
      renderOnResize: true,
      className: "ve-panel"
    };
    const resolvedEditorRegistries = resolveEditorRegistries(
      this.props.editorRegistries
    );
    const resolvedPanelMap = resolveLegacyPanelMap({
      builtinPanelMap,
      registry: resolvedEditorRegistries.panels,
      overridePanelMap: this.props.panelMap
    });

    const panelsToShow = this.getPanelsToShow();
    this.hasFullscreenPanel = getHasFullscreenPanel(panelsToShow);
    let panels: React.ReactNode[] = flatMap(
      panelsToShow,
      (panelGroup: PanelGroup, index: number) => {
      const { activePanelId, isFullScreen } = getActivePanelRuntime(panelGroup);
      if (this.hasFullscreenPanel && !isFullScreen) {
        return;
      }

      if (isFullScreen) {
        editorDimensions = expandEditorDimensionsForFullscreen(
          editorDimensions,
          windowDimensions
        );
      }
      const panel = renderEditorPanel({
        panelGroup,
        resolvedPanelMap,
        hostProps: this.props,
        userDefinedHandlersAndOpts,
        editorName,
        editorDimensions,
        panelState: {
          rotationRadians: this.state.rotationRadians,
          setRotationRadians: val => {
            this.setState({ rotationRadians: val });
          },
          zoomLevel: this.state.zoomLevel,
          setZoomLevel: val => {
            this.setState({ zoomLevel: val });
          }
        },
        panelRenderProps: {
          withZoomLinearView,
          withRotateCircularView,
          withZoomCircularView,
          maxAnnotationsToDisplay,
          fontHeightMultiplier: this.props.fontHeightMultiplier,
          rightClickOverrides: this.props.rightClickOverrides,
          clickOverrides: this.props.clickOverrides,
          doubleClickOverrides: this.props.doubleClickOverrides,
          maxInsertSize,
          getAcceptedInsertChars,
          showAminoAcidUnitAsCodon,
          isProtein: sequenceData.isProtein,
          onlyShowLabelsThatDoNotFit,
          tabHeight,
          nameFontSizeCircularView: this.props.nameFontSizeCircularView
        }
      });

      return renderPanelGroupChrome({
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
        isMobileLayout: isMobile(),
        closePanel,
        setPanelAsActive,
        collapseSplitScreen,
        expandTabToSplitScreen,
        togglePanelFullScreen,
        onPanelTabClose: this.props.onPanelTabClose
      });
      }
    ) as React.ReactNode[];

    panels = appendExtraRightSidePanel(panels, {
      extraRightSidePanel,
      reflexElementProps
    });

    return (
      <React.Fragment>
        <DropHandler
          key="dropHandler"
          importSequenceFromFile={this.props.importSequenceFromFile}
          disabled={readOnly || hideSingleImport}
          style={buildDropHandlerChromeStyle({
            editorHeight: editorDimensions.height,
            minHeight,
            previewModeFullscreen,
            xOffset,
            yOffset,
            windowDimensions,
            style
          })}
          className={`veEditor ${editorName} ${
            previewModeFullscreen ? "previewModeFullscreen" : ""
          }`}
        >
          <ToolBar {...toolbarProps} />

          <CommandHotkeyHandler {...hotkeyHandlerProps} />

          <div
            style={{
              position: "relative",
              flexGrow: "1",
              minHeight: 0,
              display: "flex"
            }}
            className="tg-editor-container"
            id="section-to-print"
          >
            <DragDropContext
              onDragStart={this.onTabDragStart}
              onDragEnd={this.onTabDragEnd}
            >
              <ReflexContainer
                onPanelCollapse={({ activePanelId }: { activePanelId: string }) => {
                  this.props.collapsePanel(activePanelId);
                }}
                orientation="vertical"
              >
                {panels}
              </ReflexContainer>
            </DragDropContext>
          </div>
          {!hideStatusBar && (
            <StatusBar
              {...pickedUserDefinedHandlersAndOpts}
              isProtein={sequenceData.isProtein}
              showCircularity={
                !!(
                  showCircularity &&
                  !sequenceData.isProtein &&
                  !sequenceData.isOligo &&
                  !sequenceData.isRna
                )
              }
              editorName={editorName}
              showAminoAcidUnitAsCodon={showAminoAcidUnitAsCodon}
              {...StatusBarProps}
            />
          )}
        </DropHandler>
        <GlobalDialog {...globalDialogProps} />
      </React.Fragment>
    );
  }
}

(Editor as any).childContextTypes = {
  blueprintPortalClassName: PropTypes["string"]
};

export default compose(
  connectToEditor(
    (
      {
        panelsShown,
        annotationsToSupport,
        versionHistory,
        sequenceData = {},
        selectionLayer
      }: Record<string, any>,
      { additionalEnzymes }: Record<string, any>
    ) => {
      return {
        additionalEnzymes: selectors.getAdditionalEnzymesSelector(
          null,
          additionalEnzymes
        ),
        annotationsToSupport,
        selectionLayer,
        panelsShown,
        versionHistory,
        sequenceData
      };
    }
  ),
  withHandlers({ handleSave, importSequenceFromFile })
)(Editor);
