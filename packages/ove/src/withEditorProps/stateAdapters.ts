import { createEditorViewModel } from "../core";
import type { SharedEditorState } from "../core/types";
import type { LegacyEditorState as CoreLegacyEditorState } from "../core/viewModel";
import { MAX_MATCHES_DISPLAYED } from "../constants/findToolConstants";
import selectors from "../selectors";
import { allTypes } from "../utils/annotationTypes";
import { getFormValues } from "redux-form";

const { dialogHolder } = require("../GlobalDialogUtils") as {
  dialogHolder: { editorName?: string };
};
const { getFeatureToColorMap } = require("@teselagen/sequence-utils") as {
  getFeatureToColorMap: (args?: { includeHidden?: boolean }) => Record<string, string>;
};
const { convertRangeTo0Based, normalizeRange } = require("@teselagen/range-utils") as {
  convertRangeTo0Based: (range: Record<string, any>) => Record<string, any>;
  normalizeRange: (
    range: Record<string, any>,
    sequenceLength: number
  ) => Record<string, any>;
};
const { createSelector, defaultMemoize } = require("reselect") as {
  createSelector: (...args: any[]) => any;
  defaultMemoize: <T extends (...args: any[]) => any>(fn: T) => T;
};


export type LegacyEditorState = CoreLegacyEditorState & Record<string, any>;
export type LegacyRootState = {
  VectorEditor: Record<string, any> & {
    __allEditorsOptions: SharedEditorState & Record<string, any>;
  };
};

export type LegacyWithEditorPropsOwnProps = Record<string, any> & {
  additionalEnzymes?: unknown;
  allowMultipleFeatureDirections?: boolean;
  allowSeqDataOverride?: boolean;
  editorName: string;
  enzymeGroupsOverride?: unknown;
  readOnly?: boolean;
  sequenceData?: unknown;
  showGCContentByDefault?: boolean;
};

export const getUpperOrLowerSeq = defaultMemoize(
  (uppercaseSequenceMapFont: string | undefined, sequence = "") =>
    uppercaseSequenceMapFont === "uppercase"
      ? sequence.toUpperCase()
      : uppercaseSequenceMapFont === "lowercase"
        ? sequence.toLowerCase()
        : sequence
);

const getTypesToOmit = (annotationsToSupport: Record<string, boolean> = {}) => {
  const typesToOmit: Record<string, boolean> = {};
  allTypes.forEach((type: string) => {
    if (!annotationsToSupport[type]) typesToOmit[type] = false;
  });
  return typesToOmit;
};

const getVisibilities = createSelector(
  (editorState: LegacyEditorState) => editorState["annotationVisibility"],
  (editorState: LegacyEditorState) => editorState["annotationLabelVisibility"],
  (editorState: LegacyEditorState) => editorState["annotationsToSupport"],
  (
    annotationVisibility: Record<string, unknown>,
    annotationLabelVisibility: Record<string, unknown>,
    annotationsToSupport: Record<string, boolean>
  ) => {
    const typesToOmit = getTypesToOmit(annotationsToSupport);
    return {
      annotationVisibilityToUse: {
        ...annotationVisibility,
        ...typesToOmit
      },
      annotationLabelVisibilityToUse: {
        ...annotationLabelVisibility,
        ...typesToOmit
      },
      typesToOmit
    };
  }
);

export const getEditorState = createSelector(
  (state: LegacyRootState) => state.VectorEditor,
  (_state: LegacyRootState, editorName: string) => editorName,
  (vectorEditor: LegacyRootState["VectorEditor"], editorName: string) => {
    const editorState = vectorEditor[editorName];
    if (!editorState) return editorState;

    return {
      ...editorState,
      editorSize: Object.values(vectorEditor).filter(
        editorItem => editorItem?.sequenceData
      ).length
    };
  }
);

export function getShowGCContent(
  state: LegacyRootState,
  ownProps: LegacyWithEditorPropsOwnProps
) {
  const showGCContent = state.VectorEditor.__allEditorsOptions.showGCContent;
  return showGCContent === null
    ? ownProps.showGCContentByDefault
    : showGCContent;
}

const getSearchLayersAndMatch = createSelector(
  (editorState: LegacyEditorState) => editorState["findTool"],
  selectors.searchLayersSelector,
  (findTool: Record<string, any>, rawSearchLayers: Record<string, any>[]) => {
    let matchedSearchLayer: Record<string, any> = { start: -1, end: -1 };
    let searchLayers = rawSearchLayers.map((item, index) => {
      if (index !== findTool["matchNumber"]) return item;

      const activeItem = {
        ...item,
        className: item["className"] + " veSearchLayerActive"
      };
      matchedSearchLayer = activeItem;
      return activeItem;
    });

    const matchesTotal = searchLayers.length;
    if (
      (!findTool["highlightAll"] && searchLayers[findTool["matchNumber"]]) ||
      searchLayers.length > MAX_MATCHES_DISPLAYED
    ) {
      searchLayers = [searchLayers[findTool["matchNumber"]]];
    }

    return {
      matchesTotal,
      matchedSearchLayer,
      searchLayers
    };
  }
);

const getSequenceDataToUse = createSelector(
  (
    _editorState: LegacyEditorState,
    _cutsites: unknown,
    allEditorsOptions: SharedEditorState & Record<string, any>
  ) => allEditorsOptions.uppercaseSequenceMapFont,
  (editorState: LegacyEditorState) => editorState["sequenceData"],
  (_editorState: LegacyEditorState, cutsites: unknown) => cutsites,
  selectors.translationsSelector,
  selectors.filteredFeaturesSelector,
  selectors.filteredPrimersSelector,
  selectors.filteredPartsSelector,
  selectors.orfsSelector,
  (
    uppercaseSequenceMapFont: string | undefined,
    sequenceData: Record<string, any>,
    cutsites: unknown,
    translations: unknown,
    filteredFeatures: unknown,
    filteredPrimers: unknown,
    filteredParts: unknown,
    orfs: unknown
  ) => {
    return {
      ...sequenceData,
      sequence: getUpperOrLowerSeq(
        uppercaseSequenceMapFont,
        sequenceData["sequence"]
      ),
      filteredParts,
      filteredFeatures,
      filteredPrimers,
      cutsites,
      orfs,
      translations
    };
  }
);

const getFindTool = createSelector(
  (findTool: Record<string, any>) => findTool,
  (_findTool: Record<string, any>, matchesTotal: number) => matchesTotal,
  (findTool: Record<string, any>, matchesTotal: number) => ({
    ...findTool,
    matchesTotal
  })
);

const getAnnToAdd = defaultMemoize(
  (
    values: Record<string, any>,
    formName: string,
    type: string,
    annotationTypePlural: string,
    sequenceLength: number
  ) => {
    const annotationToAdd = normalizeRange(
      {
        color: getFeatureToColorMap({ includeHidden: true })[
          values["type"] || "primer_bind"
        ],
        ...values,
        formName,
        type,
        annotationTypePlural,
        name: values["name"] || "Untitled"
      },
      sequenceLength
    );

    if (!values["useLinkedOligo"]) {
      delete annotationToAdd["bases"];
    }
    return annotationToAdd;
  }
);

const getSeqDataWithAnnToAdd = defaultMemoize(
  (
    sequenceData: Record<string, any>,
    annotationToAdd: Record<string, any> | undefined,
    allowMultipleFeatureDirections: boolean | undefined
  ) => {
    if (!annotationToAdd) return [sequenceData];

    const selectionLayer = convertRangeTo0Based(annotationToAdd);
    delete selectionLayer["color"];

    const annotationId = annotationToAdd["id"] || "tempId123";
    const annotationName = annotationToAdd["name"] || "";
    const annotationsById = Object.fromEntries(
      Object.entries(sequenceData[annotationToAdd["type"]] || {}).map(
        ([key, value]) => [key, value]
      )
    );

    let featureDirectionSpread = {};
    if (
      annotationToAdd["annotationTypePlural"] === "features" &&
      allowMultipleFeatureDirections &&
      annotationToAdd["arrowheadType"] !== undefined
    ) {
      featureDirectionSpread = {
        forward: annotationToAdd["arrowheadType"] !== "BOTTOM",
        arrowheadType: annotationToAdd["arrowheadType"]
      };
    }

    annotationsById[annotationId] = {
      ...annotationToAdd,
      id: annotationId,
      name: annotationName,
      ...selectionLayer,
      ...(annotationToAdd["bases"] && {
        fullSeq: sequenceData["sequence"]
      }),
      ...featureDirectionSpread,
      locations: annotationToAdd["locations"]
        ? annotationToAdd["locations"].map(convertRangeTo0Based)
        : undefined
    };

    return [
      {
        ...sequenceData,
        [annotationToAdd["type"]]: annotationsById
      },
      selectionLayer
    ];
  }
);

export function resolveAnnotationToAdd(
  state: LegacyRootState,
  editorName: string,
  sequenceLength: number
) {
  let annotationToAdd;

  [
    ["AddOrEditFeatureDialog", "filteredFeatures", "features"],
    ["AddOrEditPrimerDialog", "filteredPrimers", "primers"],
    ["AddOrEditPartDialog", "filteredParts", "parts"]
  ].forEach(([formName, type, annotationTypePlural]) => {
    const values = getFormValues(formName)(state);
    if (!values) return;

    annotationToAdd = getAnnToAdd(
      values,
      formName,
      type,
      annotationTypePlural,
      sequenceLength
    );

    if (dialogHolder.editorName) {
      annotationToAdd =
        dialogHolder.editorName === editorName ? annotationToAdd : undefined;
    }
  });

  return annotationToAdd;
}

export function buildEditorDisplayState(args: {
  annotationToAdd?: Record<string, any>;
  editorState: LegacyEditorState;
  ownProps: LegacyWithEditorPropsOwnProps;
  sharedOptions: SharedEditorState & Record<string, any>;
  state: LegacyRootState;
}) {
  const { annotationToAdd, editorState, ownProps, sharedOptions, state } = args;
  const meta = { editorName: ownProps.editorName };
  const sequenceLength = selectors.sequenceLengthSelector(editorState);
  const { findTool, annotationsToSupport = {} } = editorState;
  const visibilities = getVisibilities(editorState);

  const baseDisplayState = {
    ...editorState,
    meta,
    annotationToAdd
  };

  if (ownProps.sequenceData && ownProps.allowSeqDataOverride) {
    return baseDisplayState;
  }

  const filteredCutsites = selectors.filteredCutsitesSelector(
    editorState,
    ownProps.additionalEnzymes,
    ownProps.enzymeGroupsOverride
  );
  const cutsites = filteredCutsites.cutsitesArray;

  const { matchedSearchLayer, searchLayers, matchesTotal } =
    getSearchLayersAndMatch(editorState);

  const annotationSearchMatches =
    selectors.annotationSearchSelector(editorState);
  const selectedCutsites = selectors.selectedCutsitesSelector(editorState);
  const allCutsites = selectors.cutsitesSelector(
    editorState,
    ownProps.additionalEnzymes
  );
  const filteredRestrictionEnzymes =
    selectors.filteredRestrictionEnzymesSelector(editorState);
  const isEnzymeFilterAnd = selectors.isEnzymeFilterAndSelector(editorState);

  const sequenceDataToDisplayBase = getSequenceDataToUse(
    editorState,
    cutsites,
    sharedOptions
  );
  const [sequenceData, newSelection] = getSeqDataWithAnnToAdd(
    sequenceDataToDisplayBase,
    annotationToAdd,
    ownProps.allowMultipleFeatureDirections
  );

  const displayState = {
    ...baseDisplayState,
    ...(newSelection && { selectionLayer: newSelection }),
    allCutsites,
    annotationLabelVisibility: visibilities["annotationLabelVisibilityToUse"],
    annotationSearchMatches,
    annotationVisibility: visibilities["annotationVisibilityToUse"],
    annotationsToSupport,
    filteredCutsites,
    filteredRestrictionEnzymes,
    findTool: getFindTool(findTool, matchesTotal),
    isEnzymeFilterAnd,
    matchedSearchLayer,
    readOnly: ownProps.readOnly || editorState["readOnly"],
    searchLayers,
    selectedCutsites,
    sequenceData,
    sequenceLength,
    showGCContent: getShowGCContent(state, ownProps),
    typesToOmit: visibilities["typesToOmit"],
    uppercaseSequenceMapFont: sharedOptions["uppercaseSequenceMapFont"]
  };

  return {
    ...displayState,
    editorViewModel: createEditorViewModel(
      ownProps.editorName,
      displayState as unknown as LegacyEditorState
    )
  };
}

export function buildConnectedEditorState(
  state: LegacyRootState,
  editorName: string,
  ownProps?: LegacyWithEditorPropsOwnProps
) {
  const editor = state.VectorEditor[editorName] || {};
  const sequenceData = editor.sequenceData || {};
  const connectedShowGCContent =
    ownProps && ownProps.editorName
      ? getShowGCContent(state, ownProps)
      : state.VectorEditor.__allEditorsOptions.showGCContent;

  const connectedEditorState = {
    ...editor,
    showGCContent: connectedShowGCContent,
    uppercaseSequenceMapFont:
      state.VectorEditor.__allEditorsOptions.uppercaseSequenceMapFont,
    sequenceData: {
      ...sequenceData,
      sequence: getUpperOrLowerSeq(
        state.VectorEditor.__allEditorsOptions.uppercaseSequenceMapFont,
        sequenceData.sequence
      )
    }
  };

  return {
    ...connectedEditorState,
    editorViewModel: createEditorViewModel(editorName, connectedEditorState)
  };
}

export function buildNoReduxEditorSequenceData(props: {
  annotationVisibility?: Record<string, any>;
  annotationVisibilityOverrides?: Record<string, any>;
  sequenceData?: Record<string, any>;
  sequenceDataWithRefSeqCdsFeatures?: Record<string, any>;
}) {
  const {
    sequenceData = {},
    sequenceDataWithRefSeqCdsFeatures,
    annotationVisibility = {},
    annotationVisibilityOverrides = {}
  } = props;

  const translations = selectors.translationsSelector({
    sequenceData: sequenceDataWithRefSeqCdsFeatures || sequenceData,
    annotationVisibility: {
      ...annotationVisibility,
      ...annotationVisibilityOverrides
    }
  });

  return {
    ...sequenceData,
    translations
  };
}
