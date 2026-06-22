import { Icon } from "@blueprintjs/core";
import React from "react";
import viewSubmenu from "../MenuBar/viewSubmenu";
import { getBuiltinEditorRegistries, visibilityCommandDefinitions } from "../registries";
import { legacyCommandRegistryDefinitions } from "../commands";
import ToolbarItem from "./ToolbarItem";
import { connectToEditor } from "../withEditorProps";
import withEditorProps from "../withEditorProps";
import { CommandMenuDropdown } from "../react/components/primitives";

const builtinEditorRegistries = getBuiltinEditorRegistries();
const nativeVisibilityCommandIds = new Set(
  visibilityCommandDefinitions.map(command => command.id)
);

const visibilityCommandIdMap = {
  showAll: "visibility.showAll",
  hideAll: "visibility.hideAll",
  toggleWarnings: "visibility.warnings",
  toggleAssemblyPieces: "visibility.assemblyPieces",
  toggleLineageAnnotations: "visibility.lineageAnnotations",
  toggleFeatures: "visibility.features",
  toggleTranslations: "visibility.translations",
  togglePrimers: "visibility.primers",
  toggleCutsites: "visibility.cutsites",
  toggleOrfs: "visibility.orfs",
  toggleChromatogram: "visibility.chromatogram",
  toggleOrfTranslations: "visibility.orfTranslations",
  toggleCdsFeatureTranslations: "visibility.cdsFeatureTranslations",
  useGtgAndCtgAsStartCodons: "visibility.additionalOrfStartCodons",
  toggleShowGCContent: "visibility.showGCContent",
  toggleAxis: "visibility.axis",
  toggleAxisNumbers: "visibility.axisNumbers",
  toggleAminoAcidNumbers_dna: "visibility.aminoAcidNumbers.dna",
  toggleAminoAcidNumbers_protein: "visibility.aminoAcidNumbers.protein"
};

function remapVisibilityMenu(def) {
  if (Array.isArray(def)) {
    return def.map(remapVisibilityMenu);
  }
  if (!def || typeof def === "string") {
    return visibilityCommandIdMap[def] || def;
  }

  const next = { ...def };
  if (next.cmd && visibilityCommandIdMap[next.cmd]) {
    next.cmd = visibilityCommandIdMap[next.cmd];
  }
  if (next.submenu) {
    next.submenu = remapVisibilityMenu(next.submenu);
  }
  return next;
}

export default connectToEditor(({ toolBar = {} }) => {
  return {
    isOpen: toolBar.openItem === "visibilityTool"
  };
})(({ toolbarItemProps, isOpen }) => {
  return (
    <ToolbarItem
      {...{
        Icon: <Icon icon="eye-open" />,
        onIconClick: "toggleDropdown",
        Dropdown: VisibilityOptions,
        noDropdownIcon: true,
        toggled: isOpen,
        tooltip: isOpen ? "Hide Visibility Options" : "Show Visibility Options",
        ...toolbarItemProps
      }}
    />
  );
});

const VisibilityOptions = withEditorProps(function (props) {
  return (
    <CommandMenuDropdown
      {...props}
      commandDefinitions={[
        ...visibilityCommandDefinitions,
        ...legacyCommandRegistryDefinitions.filter(
          command => !nativeVisibilityCommandIds.has(command.id)
        )
      ]}
      menuDefinition={viewSubmenu}
      omitIcons
      registries={builtinEditorRegistries}
      transformMenuDefinition={remapVisibilityMenu}
      useTicks
    />
  );
});
