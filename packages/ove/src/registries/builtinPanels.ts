import type { PanelDefinition } from "../core/types";
import AlignmentView from "../AlignmentView";
import CircularView from "../CircularView";
import DigestTool from "../DigestTool/DigestTool";
import LinearView from "../LinearView";
import Mismatches from "../AlignmentView/Mismatches";
import PCRTool from "../PCRTool/PCRTool";
import PropertiesDialog from "../helperComponents/PropertiesDialog";
import RowView from "../RowView";

export const builtinPanelDefinitions: PanelDefinition[] = [
  {
    id: "circular",
    label: "Circular",
    component: CircularView,
    defaultPlacement: "primary",
    panelSpecificProps: ["extraAnnotationProps"]
  },
  {
    id: "sequence",
    label: "Sequence",
    component: RowView,
    defaultPlacement: "primary",
    panelSpecificProps: ["extraAnnotationProps"]
  },
  {
    id: "rail",
    label: "Linear Map",
    component: LinearView,
    defaultPlacement: "primary",
    panelSpecificProps: ["extraAnnotationProps"]
  },
  {
    id: "alignment",
    label: "Alignment",
    component: AlignmentView,
    defaultPlacement: "secondary"
  },
  {
    id: "digestTool",
    label: "Digest",
    component: DigestTool,
    defaultPlacement: "secondary"
  },
  {
    id: "pcrTool",
    label: "PCR",
    component: PCRTool,
    defaultPlacement: "secondary"
  },
  {
    id: "properties",
    label: "Properties",
    component: PropertiesDialog,
    defaultPlacement: "secondary",
    panelSpecificProps: ["PropertiesProps"]
  },
  {
    id: "mismatches",
    label: "Mismatches",
    component: Mismatches,
    defaultPlacement: "secondary"
  }
];
