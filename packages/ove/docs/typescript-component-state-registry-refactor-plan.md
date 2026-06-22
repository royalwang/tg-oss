# OVE TypeScript, Component, State, and Registry Refactor Plan

## Goals

This plan moves OVE from a historically grown React/Redux editor package into a typed, extensible editor platform.

The target shape is:

- TypeScript-first public APIs and internal core modules.
- Reusable editor primitives, domain components, and composed panels.
- State management with explicit domain boundaries, pure reducers/selectors, and typed command effects.
- Unified registries for panels, commands, tools, annotation renderers, dialogs, storage adapters, and host integrations.
- Separate React component entrypoints from standalone UMD/global embedding side effects.

The migration should be incremental. Existing React consumers, standalone `createVectorEditor`, demo pages, and Cypress coverage must continue to work during the transition.

## Current Progress

As of June 21, 2026, the refactor has moved beyond planning and into compatibility-first implementation.

Landed work:

- Added typed core contracts under `src/core/` for editor state, sequence types, commands, registries, policies, and view-model building.
- Introduced registry infrastructure for built-in commands and panels, plus compatibility adapters that let legacy menu, toolbar, hotkey, and panel code consume registry definitions.
- Routed hotkey and menu command resolution through the new command registry bridge instead of relying only on legacy command arrays.
- Replaced the hard-coded editor panel resolution path with a registry-aware panel resolver that merges built-ins, host registries, and legacy overrides in one place.
- Fixed several state-safety issues in the legacy reducer layer, including non-mutating merge behavior, selector-side mutation removal, and undo/redo guards.
- Started the Redux TypeScript migration with shared preference slices and stable editor slices:
  - `showGCContent`
  - `useAdditionalOrfStartCodons`
  - `minimumOrfSize`
  - `createYourOwnEnzyme`
  - `copyOptions`
  - `labelLineIntensity`
  - `labelSize`
  - `toolBar`
  - `uppercaseSequenceMapFont`
  - `annotationVisibility`
- Migrated panel layout state to typed `panelsShown` reducers and aligned panel tab shape with the new core state contracts.
- Added lightweight transition declarations so TypeScript files can coexist with the current JS-heavy runtime during staged migration.
- Introduced initial primitive components under `src/react/components/primitives/`, including a reusable toolbar popover button primitive that now backs the legacy `ToolbarItem` adapter.
- Expanded the primitive toolbar layer with a reusable typed `ToolbarIconButton`, so the toolbar action shell and fullscreen action now share the same atomic button boundary instead of each view composing its own Blueprint button + tooltip wiring.
- Added a reusable typed `CommandMenuDropdown` primitive so command-definition-driven toolbar dropdowns share one registry-backed menu assembly path instead of each tool rebuilding `createUiCommandsFromCommandDefinitions` + `createCommandMenu` inline.
- Extracted a typed toolbar assembly model so built-in tool resolution, override merging, and user-defined prop selection are no longer embedded directly inside the toolbar view component.
- Extracted a typed `withEditorProps` state adapter so editor display-state assembly, annotation-to-add resolution, and derived search/visibility/sequence presentation logic are no longer all inlined inside `mapStateToProps`.
- Expanded the typed editor view-model contract so search, panels, visibility, and display-preference fields now have an explicit shared shape, and `withEditorProps/stateAdapters` now emits an `editorViewModel` snapshot instead of leaving those derived concerns as an unstructured prop bag only.
- `connectToEditor`-backed toolbar entrypoints have started consuming that shared `editorViewModel` directly for high-frequency visibility/search reads, which begins moving legacy UI wiring away from scattered reducer-shaped props and toward the shared editor-state surface.
- The shared view-model now also carries document/persistence metadata such as protein/oligo flags and save-state information, and the first toolbar actions now read those fields from `editorViewModel` instead of stitching together `sequenceData`, `readOnly`, and `lastSavedId` ad hoc.
- Undo/redo availability, sequence length, and displayed molecule type have also started moving onto the shared view-model path, so more toolbar/status-bar UI can render from the same typed editor snapshot rather than reaching directly into reducer-shaped state.
- Read-only, circularity, and availability controls now follow that same path in toolbar/status-bar entrypoints, which means more of the editor shell is consuming the shared view-model instead of stitching together local reducer reads.
- Selection/caret display and GC-aware status messaging now also read from the shared view-model path, including connected-editor defaults for display preferences, so the status bar is no longer a special case that must manually reconstruct those interaction fields.
- Extracted a typed `withEditorProps` action adapter so editor-scoped dispatch wiring, selection/caret bridging, and legacy action-hook wrapping are no longer all embedded inside `mapDispatchToProps`.
- Extracted a typed `withEditorProps` behavior adapter so save/import/export, circularity mutation, translation upsert, selection helpers, and sequence-complement handlers are no longer implemented inline inside the connect shell.
- Collapsed legacy entry helpers by routing `connectToEditor` and `withEditorPropsNoRedux` through shared state adapters instead of mutating editor slices or recomputing translation display data inline.
- Introduced a shared legacy editor context builder so command execution, hotkey dispatch, and legacy-props-to-view-model translation no longer maintain separate ad hoc context assembly paths.
- Started normalizing legacy command props from shared editor instance state so command execution paths rely less on raw prop bags and more on a consistent editor-context surface.
- Consolidated legacy command invocation unpacking inside the registry adapter so legacy predicates, active-state checks, UI mappers, and handlers all resolve props/editorState/contextInfo through one shared path.
- Added `src/commands/legacyCommandProps.ts` as a typed compatibility helper so command-level checks for read-only mode, selection presence, sequence presence, sequence length, circularity, and undo/redo availability can be migrated out of inline raw-props access incrementally.
- Rewired the first cluster of legacy command definitions to consume those shared helpers, including FASTA export visibility, copy/cut/select/find/go-to guards, undo/redo availability, circular toggles, and several sequence-edit/create command disabled states.
- Extended the command compatibility helper from simple value reads into reusable command guards, including shared read-only disabled reasons, selection start checks, editability predicates, and protein-editing visibility rules that now back another batch of legacy command definitions.
- Split the first large legacy command family out of `src/commands/index.js` into a dedicated typed TSX module, `src/commands/editCommandDefs.tsx`, so edit/circularity commands are now maintained as a separate compatibility module instead of one monolithic command table.
- `src/commands/index.js` now acts more clearly as a command-composition shell: file/annotation/tool/label groups remain there for now, while edit/circularity command groups are imported and composed back into the legacy command registry surface.
- Split the second large legacy command family out of `src/commands/index.js` into `src/commands/fileCommandDefs.tsx`, moving file/import/export/filter/remove-duplicate/auto-annotate command logic and its filter helpers into a dedicated TSX compatibility module.
- Reconnected `newTranslation` and `newReverseTranslation` into `src/commands/editCommandDefs.tsx` so the create-menu command surface remains functionally complete after the family split.
- `src/commands/index.js` is now materially closer to a registry/composition entrypoint than an implementation file: edit/circularity and file/filter command families are both imported modules, while annotation/tool/label groups remain to be peeled out next.
- Split the annotation-heavy command surface out of `src/commands/index.js` into `src/commands/annotationCommandDefs.tsx`, including:
  - annotation visibility toggles
  - annotation label toggles
  - edit/delete annotation commands
  - view-properties commands
  - bulk show/hide annotation commands
- Split the remaining command families out of `src/commands/index.js` into:
  - `src/commands/toolCommandDefs.ts`
  - `src/commands/labelCommandDefs.ts`
- At this point, the legacy command entrypoint is primarily a composition file that wires together extracted command-family modules rather than owning large command implementations inline.
- `src/commands/index.js` now composes three extracted command families:
  - `editCommandDefs.tsx`
  - `fileCommandDefs.tsx`
  - `annotationCommandDefs.tsx`
- It now also composes:
  - `toolCommandDefs.ts`
  - `labelCommandDefs.ts`
- This pushes the legacy command entrypoint substantially closer to a thin composition shell, which is the prerequisite for replacing legacy command objects with native registry-first typed definitions.
- Migrated another set of editor-state reducers from JavaScript to TypeScript:
  - `lastSavedId`
  - `readOnly`
  - `sequenceDataHistory`
  - `annotationsToSupport`
- Migrated the annotation/file visibility support reducers that now back the registry-first command path:
  - `annotationLabelVisibility`
  - `featureLengthsToHide`
  - `partLengthsToHide`
  - `primerLengthsToHide`
- Migrated another cluster of toolbar/panel-adjacent editor reducers to TypeScript:
  - `findTool`
  - `selectedPartTags`
  - `propertiesTool`
  - `digestTool`
- Migrated another batch of interaction and editing-support reducers to TypeScript:
  - `caretPosition`
  - `charWidth`
  - `deletionLayers`
  - `frameTranslations`
  - `middleware`
  - `replacementLayers`
  - `restrictionEnzymes`
  - `selectionLayer`
  - `selectedAnnotations`
  - `temporaryAnnotations`
  - `versionHistory`
- Migrated a large portion of the `sequenceData` reducer tree to TypeScript:
  - `sequenceData/index`
  - `sequenceData/sequence`
  - `sequenceData/circular`
  - `sequenceData/name`
  - `sequenceData/description`
  - `sequenceData/materiallyAvailable`
  - `sequenceData/features`
  - `sequenceData/lineageLines`
  - `sequenceData/parts`
  - `sequenceData/primers`
  - `sequenceData/translations`
  - `sequenceData/upsertDeleteActionGenerator`
- Converted `src/utils/combineReducersDontIgnoreKeys` to TypeScript so the map-preserving reducer composition path used by `sequenceData` now has an explicit typed helper instead of another untyped utility seam.
- Converted `src/updateEditor` to TypeScript and rewired it to reuse `core/policies/sequenceModePolicy` instead of carrying another fully separate mode-defaulting branch. This makes the main editor-update bridge a typed boundary between incoming/document-style sequence payloads and the Redux editor state's map-based internal shape.
- Converted the standalone bridge layer around `src/createVectorEditor` to TypeScript/TSX and migrated `src/addAlignment` to TypeScript, so the public embedded-editor entrypoints now share the same typed host/update/alignment boundary as `updateEditor` instead of remaining a separate untyped wrapper layer.
- Converted `src/createVectorEditor/makeStore` to TypeScript and added a local `src/redux/index.d.ts` compatibility declaration so the standalone host bridge now reaches the Redux store through a typed entry surface instead of another anonymous JS seam.
- Tightened the staged ambient runtime declarations under `src/types/legacy-runtime-modules.d.ts` so the current standalone bridge, primitive toolbar components, and typed toolbar assembly model can be validated together under targeted strict TypeScript runs instead of failing on missing React/Blueprint/runtime module shims.
- Extracted `src/Editor/panelAssembly.tsx` as a typed panel-composition helper so active-tab resolution, fullscreen detection, registry-backed panel lookup, panel-specific prop spreading, and panel render assembly are no longer embedded directly inside the main `Editor` render method.
- `src/Editor/index.tsx` now consumes that helper for the registry-backed panel instantiation path, which makes the editor shell more clearly a layout/orchestration layer instead of also owning panel resolution and panel-prop composition inline.
- Extracted `src/Editor/panelLayout.ts` as a typed panel-layout helper so tab drag reordering, split-screen group transfer, mobile panel projection, and first-active-panel resolution are no longer embedded directly inside the `Editor` class body.
- `src/Editor/index.tsx` now consumes that helper for panel layout state transitions, which makes the editor shell more clearly responsible for event wiring and rendering while the tab/split-screen state math lives in a reusable pure helper.
- Extracted `src/Editor/uiOrchestration.ts` as a typed UI-orchestration helper so preview/fullscreen mode resolution, base editor-dimension derivation, fullscreen window-dimension calculation, and preview body-class synchronization are no longer embedded directly inside the `Editor` render flow.
- `src/Editor/index.tsx` now consumes that helper for preview/fullscreen derived state, which leaves the class shell more focused on composing views while the window/preview derivation logic lives in a reusable typed helper.
- Extracted `src/withEditorProps/mergeAdapters.ts` as a typed merge bridge so the annotation-to-add form sync override, redux-form `CHANGE` dispatch shaping, and no-Redux sequenceData decoration are no longer embedded directly inside the `withEditorProps` connection shell.
- `src/withEditorProps/index.js` now consumes that helper for both the connected mergeProps path and the `withEditorPropsNoRedux` convenience wrapper, which makes the legacy connect shell more clearly a composition entrypoint instead of also owning ad hoc merge-time mutation logic inline.
- Converted `src/withEditorProps/index.js` into `src/withEditorProps/index.ts`, so one of the main editor orchestration entrypoints is now TypeScript-native rather than only consuming typed helpers from JavaScript.
- That migration keeps the existing runtime composition shape, but it proves that the connection shell around editor state selection, dispatch binding, merge-time annotation preview coordination, and no-Redux sequence decoration can now compile as a TypeScript entrypoint.
- Extracted `src/withEditorInteractions/keyboardBindings.ts` as a typed interaction helper so keyboard-driven DNA insertion, caret-navigation binding, delete binding, and command-enhancer initialization are no longer assembled inline inside `withEditorInteractions` component mount logic.
- `src/withEditorInteractions/index.tsx` now consumes that helper for keyboard binding setup, which starts moving the interaction shell toward a thinner composition layer instead of also owning low-level hotkey wiring directly.
- Extracted `src/withEditorInteractions/contextMenuAssembly.ts` as a typed interaction helper so selection-copy menu construction, clipboard binding setup, shared selection submenu assembly, and common right-click context-menu display flow are no longer all embedded directly inside `withEditorInteractions`.
- `src/withEditorInteractions/index.tsx` now consumes that helper for the shared clipboard/context-menu assembly path, which begins separating generic interaction-menu orchestration from annotation-specific menu-item decisions that still live in the compatibility shell.
- Extracted `src/withEditorInteractions/interactionState.tsx` as a typed interaction-state helper so guarded caret/selection updates, annotation click selection flow, cutsite click behavior, warning detail double-click flow, and common annotation double-click editing flow are no longer repeated inline inside the legacy interaction shell.
- `src/withEditorInteractions/index.tsx` now consumes that helper for the shared annotation-interaction and selection/caret transition path, which further narrows the interaction shell toward composition and leaves fewer ad hoc state-transition branches embedded directly in the class body.
- Extracted `src/withEditorInteractions/annotationMenus.tsx` as a typed annotation-menu helper so part/feature/primer/orf/translation/warning right-click menu construction, shared edit/delete menu decoration, and mutation-heavy feature-to-part / merge-feature menu actions are no longer embedded directly in the legacy interaction shell.
- `src/withEditorInteractions/index.tsx` now consumes that helper for annotation-specific menu construction, which leaves the class shell responsible for wiring menu entrypoints rather than also owning the bulk of annotation-menu business logic.
- Extracted `src/redux/utils/createLengthsToHideReducer.ts` so the per-annotation length-filter state slices share one typed reducer pattern instead of carrying three copy-pasted JavaScript implementations.
- Expanded `src/redux/sharedState.ts` with explicit selection/edit-layer/frame-translation state contracts, plus temporary-annotation and restriction-enzyme filter state shapes, so these reducer slices now share reusable typed boundaries instead of each file inventing local state shapes.
- The `sequenceData` migration also surfaced and documented an important boundary: Redux editor state still stores feature/part/primer/translation collections as id-keyed maps, while the broader exported `SequenceData` contract remains closer to an external/document model. The typed reducer now reflects that distinction explicitly instead of silently assuming the shapes are identical.
- `src/withEditorProps/behaviorAdapters.ts` has started to consume that same boundary explicitly: origin-spanning annotation helpers and duplicate-translation guards now normalize either arrays or id-keyed annotation maps instead of assuming one collection shape, which reduces friction between the legacy behavior layer and the newly typed Redux editor state.
- `src/ToolBar/downloadTool.js` and `src/ToolBar/visibilityTool.js` now consume that shared command-menu primitive and module-scoped built-in registries, which reduces shell duplication and keeps command-dropdown wiring aligned with the registry-first command path.
- `src/MenuBar/index.js` now also reuses a module-scoped built-in registry instance for command enhancement, which keeps top-level menu wiring aligned with the same registry-first command surface used by toolbar command dropdowns.
- The undo/redo middleware has also moved to TypeScript, which gives the editor-state history boundary a typed home for snapshot payloads, editor action meta, and sequence-changed side effects instead of leaving that lifecycle in an untyped JavaScript bridge.
- This gives the command layer a more strongly typed backing state for save gating, undo/redo availability, read-only mode, and annotation-capability visibility.
- Added `src/commands/legacyCommandDefinitions.ts` as a dedicated aggregation layer so legacy command-family composition and registry-definition composition are no longer both embedded inside `src/commands/index.js`.
- `src/commands/index.js` now behaves as a true compatibility entrypoint:
  - default export remains the legacy `oveCommandFactory` shell for existing consumers
  - named exports surface `legacyCommandDefinitions` and `legacyCommandRegistryDefinitions` for menu/toolbar/hotkey consumers
- Started the first registry-first migration inside the legacy command surface:
  - `src/commands/annotationCommandDefs.tsx` now exports native `CommandDefinition[]` slices for context-sensitive annotation actions such as edit, delete, view-properties, batch label visibility commands, per-annotation label toggle commands, sequence display visibility toggles, legacy-id visibility commands that still power the main View menu, and submenu-backed visibility entries such as `togglePartsWithSubmenu`
  - the annotation command module now also generates the label-toggle, edit, delete, and view-properties command families from shared typed builders so the legacy command surface and the registry-first command surface no longer drift independently for those families
  - the same module now routes visibility/display toggle families through shared builders as well, including the submenu-backed parts toggle and the amino-acid-number variants, which reduces the remaining hand-maintained divergence inside the annotation command surface
  - `src/commands/editCommandDefs.tsx` now exports native `CommandDefinition[]` slices for sequence-case display mode commands, circular/linear mode toggles, menu-structure command shells such as change-case, change-circularity, hotkey dialog, version info, about, and create-menu holders, plus ORF/frame/spacing display-control commands such as `useGtgAndCtgAsStartCodons`, `minOrfSizeCmd`, `setRowViewSequenceSpacing`, the `sequenceAA_*` toggles, and edit-family action ids such as clipboard actions, selection/find/go-to actions, complement/reverse-complement flows, `toggleCircular`, `toggleLinear`, `toggleShowGCContent`, `newFeature`, `newPart`, `newPrimer`, `rotateToCaretPosition`, and `sequenceAAReverse_allFrames`
  - `src/commands/fileCommandDefs.tsx` now exports native `CommandDefinition[]` coverage for the file family, including file-level actions such as new, rename, save, duplicate, delete, read-only toggle, import, export/download actions, print, properties/revision-history actions, feature-type filters, the tools-menu/auto-annotate container entries, and the remaining generated file-menu commands for per-type length filters, per-annotation individual filters, duplicate-removal dialogs, and auto-annotate actions
  - `src/commands/annotationCommandDefs.tsx` also now carries the limits-menu container entry on the native registry side
  - `src/commands/toolCommandDefs.ts` now exports native `CommandDefinition[]`
  - `src/commands/labelCommandDefs.ts` now exports native `CommandDefinition[]`
  - `legacyCommandRegistryDefinitions` now mixes adapter-generated legacy definitions with these native typed definitions, and the aggregation layer now omits native command ids from `legacyOnly` composition so registry consumers do not carry duplicate command definitions
- `src/utils/commandUtils.js` now lets `oveCommandFactory` consume `legacyCommandRegistryDefinitions` directly, and the generic registry-to-legacy facade now lives under `src/registries/registryCommandAdapter.ts`. The remaining legacy command object shape is now an explicit compatibility adapter for `genericCommandFactory` and `massageCmds`, instead of being the command system's source of truth.
- `src/commands/getOveHotkeyDefs.js` now reads from the dedicated aggregation layer directly, reducing coupling to the legacy command factory entrypoint.
- The runtime-prop seam cleanup has now expanded across the remaining smaller command/view-model hotspots as well:
  - `src/commands/fileCommandDefs.tsx` now uses an explicit file-command runtime contract for save/import/export, length filters, feature-type filters, duplicate-removal dialogs, and auto-annotate actions on both the legacy-command and native-registry sides.
  - `src/commands/labelCommandDefs.ts` now uses a typed label-settings runtime contract instead of another `Record<string, any>` prop bag.
  - `src/commands/toolCommandDefs.ts` now uses a typed tool-command runtime contract for digestion/PCR/enzyme-manager flows instead of another `Record<string, any>` prop bag.
  - `src/core/viewModel/createEditorViewModel.ts` now consumes an explicit legacy editor-state shape for search, interaction, display, visibility, and persistence projection instead of reading those fields only through an index-signature bag.
  - `src/core/commands/createCommandExecutor.ts` no longer relies on `async`/`await` helper emission for the command-execution shell, which removes one more `tslib`-style migration edge from the typed command core.
- The editor shell and legacy execution-context seam have also moved forward:
  - `src/core/viewModel/createLegacyEditorContext.ts` now aligns with the expanded typed legacy editor-state shape, including temporary-annotation interaction state.
  - `src/Editor/index.tsx` now has an explicit editor-props contract instead of relying on a bare `Record<string, any>` shell, which removes another large cluster of panel/runtime/read-only/save-flow `TS4111` noise from the main editor orchestration surface.
  - `packages/ove/tsconfig.json` now overrides `importHelpers` to `false`, which localizes the OVE migration and removes the package-level `tslib` helper requirement while the package is still in staged TypeScript conversion.
- As of the current package-wide hotspot scan on June 21, 2026, `fileCommandDefs`, `labelCommandDefs`, `toolCommandDefs`, `createEditorViewModel`, and `createCommandExecutor` have dropped out of the active `TS4111` / `TS2354` hotspot list. The next pressure is back in deeper nullability/predicate cleanup across `annotationCommandDefs.tsx` and `editCommandDefs.tsx`, not in the smaller command-family modules that were previously dominated by raw index-signature access.
- After the latest shell/context pass, the first-line hotspot list has shifted again: `createLegacyEditorContext`, `Editor/index.tsx`, and the package-level `tslib` helper errors are no longer the dominant blockers. The current migration pressure is now concentrated in:
  - registry helper modules such as `src/registries/visibilityCommands.ts`, `src/registries/builtinCommands.ts`, and `src/registries/downloadCommands.ts`
  - interaction/menu assembly helpers such as `src/withEditorInteractions/annotationMenus.tsx` and `src/withEditorInteractions/contextMenuAssembly.ts`
  - a small number of shared state/update seams such as `src/redux/restrictionEnzymes.ts`, `src/updateEditor.ts`, and one `ToolBar` return-type mismatch
- That hotspot wave has now been cleared as well. As of 2026-06-21 21:07 CST, a full `./node_modules/.bin/tsc -p packages/ove/tsconfig.json --pretty false --noEmit` run completes without package-local TypeScript errors.
- The practical migration bottleneck has therefore moved away from package-level TS compatibility and into design consolidation work:
  - continue replacing broad editor prop bags with narrower typed adapter contracts
  - promote more toolbar/menu/panel wiring onto shared atom/primitives and registry-backed composition helpers
  - keep shrinking `withEditorProps` and `withEditorInteractions` toward orchestration shells over reusable state/behavior adapters
  - formalize the next layer of editor-state selectors and host integration seams now that reducer, command, registry, and interaction bridges all compile together
- The registry layer now also has an explicit runtime-composition seam:
  - `src/registries/editorRegistryRuntime.ts` provides a shared builtin-registry singleton, a clone helper, and a merge helper for host-provided registries.
  - `src/react/components/primitives/CommandMenuDropdown.tsx` now resolves registries through that shared runtime helper instead of instantiating a fresh builtin registry per render path.
  - `src/Editor/index.tsx` now resolves host `editorRegistries` against builtin registries before panel rendering, which makes panel extension follow the same merge semantics as command/menu surfaces.
  - `src/MenuBar/index.js`, `src/ToolBar/downloadTool.js`, and `src/ToolBar/visibilityTool.js` now reuse the shared builtin-registry singleton rather than creating separate builtin registry instances ad hoc.
- The toolbar layer has also started using that same registry system instead of only a local hard-coded tool map:
  - `src/registries/builtinTools.ts` now registers builtin toolbar tool components into the `tools` registry.
  - `src/ToolBar/index.tsx` now resolves `editorRegistries` once and passes the merged registry set into toolbar assembly.
  - `src/ToolBar/toolbarModel.ts` now prefers tool components from `editorRegistries.tools` and only falls back to the legacy builtin tool map when no registry override is present.
  - This gives host environments a typed extension seam for toolbar composition that matches the newer command and panel registry surfaces.
- The panel registry runtime has now been tightened in the same direction:
  - `src/registries/editorRegistryRuntime.ts` now exposes `getBuiltinLegacyPanelMap()` so the builtin panel fallback map is created once alongside the builtin registry singleton instead of being recomputed ad hoc in the editor shell.
  - `src/registries/panelRegistryAdapter.ts` now exposes `resolveLegacyPanelMap(...)`, which makes the merged runtime panel surface explicit instead of repeating builtin-registry-override map composition inside each call site.
  - `src/Editor/index.tsx` now resolves host registries and the merged legacy panel map once per render pass, then hands that resolved panel runtime into `src/Editor/panelAssembly.tsx` instead of asking each active panel render path to recompute the same registry/panel-map merge independently.
- The editor chrome shell has now started sharing typed contracts instead of re-declaring them inline:
  - `src/Editor/types.ts` now provides shared shell-level contracts for editor core props, UI override bags, version-history state, fullscreen offsets, and annotation-support flags.
  - `src/Editor/index.tsx` now consumes that shared `EditorShellProps` contract instead of carrying one large inline prop type definition, and its `connectToEditor` bridge now defaults the legacy sequence payload to `{ sequence: "" }` instead of an untyped empty object.
  - `src/Editor/shellAssembly.tsx` now owns the shared `StatusBarChromeProps` contract and the `buildStatusBarChromeProps(...)` assembly path, and `src/Editor/index.tsx` now routes status-bar composition through that shared helper instead of hand-building a second status-bar prop object inline.
- The editor-shell and withEditorProps bridge contracts have now tightened a little further:
  - `src/withEditorProps/types.ts` now provides shared compatibility contracts for connected editor state, no-Redux props, dispatch props, and selection-layer update bridging instead of having those shapes re-declared independently inside each adapter file.
  - `src/withEditorProps/connectionAdapters.ts` and `mergeAdapters.ts` now consume those shared contracts, which makes the state-selection, merge-time annotation preview override, and no-Redux sequence-data bridge more explicit and less dependent on anonymous `Record<string, any>` bags.
  - `src/Editor/panelAssembly.tsx` now consumes the shared `EditorShellProps` host contract instead of another generic host prop bag, which helps keep panel render assembly aligned with the top-level editor-shell contract rather than drifting as a separate compatibility surface.
- The action/behavior side of `withEditorProps` has now started following the same pattern:
  - `src/withEditorProps/types.ts` now also carries shared contracts for action maps, selection/caret callback payloads, and the broader behavior-adapter prop shell used by save/import/export/edit handlers.
  - `src/withEditorProps/actionAdapters.ts` now consumes those shared contracts for dispatch binding, selection/caret bridge callbacks, and action-map shaping instead of maintaining another local set of overlapping action/selection types.
  - `src/withEditorProps/behaviorAdapters.ts` now consumes the shared behavior prop contract as well, including explicit optionality around delegated callbacks such as `_updateCircular`, `_upsertTranslation`, and `onImport`, which makes the bridge layer's runtime assumptions more visible to TypeScript instead of leaving them buried in implicit JS truthiness checks.
- The top-level editor shell has now started splitting chrome composition from panel/container rendering:
  - `src/react/components/primitives/ToolbarLayout.tsx` now owns the generic toolbar left/header/items/right layout shell, while `src/ToolBar/index.tsx` focuses on resolving registry-backed tool entries and menu/header composition.
  - `src/Editor/shellAssembly.tsx` now owns the preview-mode surface and the assembly helpers for toolbar/hotkey/dialog/drop-handler chrome props, reducing how much top-level render-time object wiring still lives inline in `src/Editor/index.tsx`.
  - `src/Editor/index.tsx` therefore moves a little closer to a true orchestration shell over panel layout, panel rendering, and fullscreen/preview state, instead of also owning every preview/toolbar/hotkey/status prop assembly detail inline.
- The panel/tab chrome surface is now narrowing in the same way:
  - `src/Editor/panelChrome.tsx` now owns the draggable tab-strip shell, fullscreen-tab chrome, split-screen drop zone, and optional extra-right-panel append path.
  - `src/Editor/index.tsx` now delegates panel-group chrome rendering to that helper instead of embedding the full drag-and-drop tab JSX and tab-context-menu wiring inline.
  - This leaves the top-level editor shell more clearly focused on panel runtime resolution, fullscreen/preview state, and container-level orchestration rather than hand-building every tab-strip detail.
- The `withEditorProps` connection shell is also starting to separate composition from implementation details:
  - `src/withEditorProps/connectionAdapters.ts` now owns connected state projection, connected editor mapper creation, and the no-Redux sequence-data compatibility wrapper.
  - `src/withEditorProps/index.ts` now leans on that helper instead of embedding the full `mapStateToProps`, connected editor snapshot mapper, and no-Redux wrapper inline.
  - This moves the legacy connection entrypoint a little closer to a composition shell over state adapters, action adapters, behavior adapters, and merge adapters rather than a monolithic connect file.
- That shell has now narrowed one step further:
  - `src/withEditorProps/enhancerAssembly.ts` now owns the `connect(...) + withHandlers(...)` enhancer composition, including the shared mutation-handler and behavior-handler assembly for the editor shell.
  - `src/withEditorProps/index.ts` is now primarily the typed compatibility entrypoint that wires `mapDispatchToActions`, `connectToEditor`, and public re-exports together, instead of also carrying the full recompose assembly chain inline.
  - This gives the remaining `withEditorProps` migration a cleaner next seam: continue tightening the broad legacy prop contracts without needing to keep rearranging enhancer assembly inside the public entry file.

Still transitional:

- `withEditorProps/index.ts`, `withEditorInteractions/index.tsx`, and `Editor/index.tsx` now all compile as typed compatibility shells, but they still carry broad legacy orchestration surfaces that need tighter prop contracts and further adapter extraction.
- Most view components and selectors are still JavaScript.
- Full strict validation for some TSX bridge layers still runs into existing workspace-wide declaration gaps around React/Blueprint/runtime module shims; those files can still be migrated structurally before the broader ambient-typing cleanup is finished.
- The standalone host bridge and first typed React primitive/toolbar surface now pass targeted strict TypeScript validation together:
  - `src/updateEditor.ts`
  - `src/addAlignment.ts`
  - `src/createVectorEditor/index.tsx`
  - `src/createVectorEditor/makeStore.ts`
  - `src/react/components/primitives/*`
  - `src/ToolBar/toolbarModel.ts`
  - `src/ToolBar/ToolbarItem.tsx`
  - `src/ToolBar/index.tsx`
- The first typed editor-panel assembly helper also now passes targeted strict validation:
  - `src/Editor/panelAssembly.tsx`
- The first typed editor panel-layout state helper also now passes targeted strict validation:
  - `src/Editor/panelLayout.ts`
- The first typed editor preview/fullscreen orchestration helper also now passes targeted strict validation:
  - `src/Editor/uiOrchestration.ts`
- The first typed withEditorProps merge bridge also now passes targeted strict validation:
  - `src/withEditorProps/mergeAdapters.ts`
- The `withEditorProps` main entrypoint now also passes targeted strict validation as TypeScript:
  - `src/withEditorProps/index.ts`
- The first typed interaction-keyboard assembly helper also now passes targeted strict validation:
  - `src/withEditorInteractions/keyboardBindings.ts`
- The first typed interaction context-menu/clipboard assembly helper also now passes targeted strict validation:
  - `src/withEditorInteractions/contextMenuAssembly.ts`
- The first typed interaction state-transition helper also now passes targeted strict validation:
  - `src/withEditorInteractions/interactionState.tsx`
- The first typed annotation-specific menu helper also now passes targeted strict validation:
  - `src/withEditorInteractions/annotationMenus.tsx`
- The main interaction shell entrypoint now also passes targeted migration-chain validation as TypeScript:
  - `src/withEditorInteractions/index.tsx`
- The main editor shell entrypoint now also passes targeted migration-chain validation as TypeScript:
  - `src/Editor/index.tsx`
- The next remaining migration pressure is no longer basic ambient typing for those files, but expanding the same validation and abstraction discipline into the broader command, editor orchestration, and interaction shells.
- The command/registry migration also now has a stronger typed runtime-props seam: `src/commands/annotationCommandDefs.tsx` and `src/commands/editCommandDefs.tsx` both use explicit legacy runtime-prop contracts for visibility, annotation-support, selection, command callbacks, and hotkey-context handling instead of leaning only on `Record<string, any>` command props.
- That contract work materially reduced package-level command noise in the two heaviest command hot spots: the annotation and edit command-family modules no longer appear in the current package-wide `TS4111` / `TS2352` hotspot scan, which means the next cleanup wave can move to the remaining command families and behavior adapters instead of staying stuck in these two largest files.
- One explicit transitional boundary remains in the panel system: registry `PanelDefinition.component` is typed around an idealized panel render context, while legacy built-in panels still consume broad editor-style prop bags. The new panel assembly helper now makes that compatibility cast explicit in one place so the eventual move to stricter panel contracts has a single migration seam.
- The panel system now also has a clearer state seam: panel rendering and panel layout transitions live in separate typed helpers, while the remaining work in `Editor/index.tsx` is mostly shell-level rendering, toolbar/status-bar composition, and a few fullscreen/preview side effects.
- The editor shell now also has a clearer UI seam: preview/fullscreen derived state lives in a dedicated helper alongside panel render/layout helpers, which means the remaining `Editor/index.tsx` complexity is increasingly concentrated in top-level composition rather than mixed derivation + side-effect code.
- That seam is now reflected in the entrypoint itself: `src/Editor/index.tsx` is TypeScript-native and delegates panel assembly, panel layout, and preview/fullscreen derivation into dedicated helpers, while still carrying a small number of explicit compatibility casts around legacy panel props and runtime-only component contracts.
- A similar merge boundary now exists in `withEditorProps`: the typed merge adapter isolates the legacy redux-form coordination and annotation-preview override behavior in one place, while the surrounding connect shell still depends on broad legacy prop bags and recompose-style enhancers that can be peeled away later.
- With `src/withEditorProps/index.ts`, `src/Editor/index.tsx`, and `src/withEditorInteractions/index.tsx` in place, the main editor orchestration surface is no longer only helper-deep: the remaining migration pressure is less about whether the top-level shells can compile as TypeScript and more about tightening their prop contracts and continuing to peel broad legacy prop bags into explicit adapters.
- A similar transitional boundary now exists in the interaction layer: the typed `withEditorInteractions` HOC now compiles as a TypeScript compatibility shell, while it still carries a much broader prop bag for clipboard, context-menu, and annotation-click flows than the extracted helpers actually need.
- The interaction shell has now narrowed one layer further as well:
  - `src/withEditorInteractions/enhancerAssembly.tsx` now owns the outer enhancer composition for `withStore`, `withEditorProps`, the `noInteractions` branch gate, and the redux-aware `ConnectedMenu` shell used by Blueprint-rendered context menus.
  - `src/withEditorInteractions/index.tsx` now focuses more clearly on interaction behavior and event wiring instead of also carrying the top-level HOC composition and menu-wrapper assembly inline.
  - This mirrors the newer `withEditorProps` entrypoint shape and sets up a cleaner next step for both shells: replace the remaining broad legacy interaction prop bag with narrower typed adapter contracts.
- That interaction-contract tightening has now started landing explicitly:
  - `src/withEditorInteractions/types.ts` now provides shared compatibility contracts for interaction events, annotations, selection layers, sequence data, clipboard events, and the top-level interaction prop shell.
  - `src/withEditorInteractions/index.tsx`, `interactionState.tsx`, `annotationMenus.tsx`, `contextMenuAssembly.ts`, and `keyboardBindings.ts` now consume those shared contracts instead of each file redefining its own local annotation/event/selection aliases.
  - This gives the interaction layer a single typed compatibility boundary for the remaining reducer-shaped prop bag, which is a prerequisite for the next state-management cleanup pass and for continuing to peel behavior-specific props away from the top-level editor interaction shell.
- The interaction runtime shell has now started separating optional compatibility props from required runtime contracts:
  - `src/withEditorInteractions/types.ts` now distinguishes the broader compatibility prop bag from a narrower `LegacyInteractionRuntimeProps` contract for the interaction paths that truly require `editorName`, `store`, `selectionLayer`, `sequenceData`, `updateSequenceData`, and `wrappedInsertSequenceDataAtPositionOrRange`.
  - `src/withEditorInteractions/contextMenuAssembly.ts` now consumes that runtime contract for copy/cut/context-menu flows instead of assuming those fields exist on every generic interaction prop bag.
  - `src/withEditorInteractions/index.tsx` now uses an explicit runtime narrowing helper for insertion/deletion/menu flows, which makes the instance shell's required runtime assumptions visible to TypeScript instead of leaving them implicit across clipboard helpers and sequence-edit callbacks.
- The next layer of interaction helpers is now also converging on shared contracts:
  - `src/withEditorInteractions/types.ts` now provides shared helper-level contracts for annotation action args, interaction-state props, annotation-menu dependencies, and the custom `shiftHeld` compatibility flag that legacy menu flows synthesize on pseudo-events.
  - `src/withEditorInteractions/interactionState.tsx` now consumes the shared interaction-state contract instead of maintaining another local prop interface for caret/selection/annotation selection handlers.
  - `src/withEditorInteractions/annotationMenus.tsx` now consumes the shared annotation-menu dependency contract instead of redefining the read-only/parts/selection-update/menu-callback surface inline.
- The `withEditorInteractions` instance shell itself has now started consuming those shared contracts instead of repeatedly punching through with `this.props as any`:
  - `src/withEditorInteractions/index.tsx` now narrows props through shared runtime/state helpers before calling caret/selection and annotation-state helpers, instead of re-casting the full prop bag at each call site.
  - The annotation/right-click wiring now reuses a shared `getAnnotationMenuDependencies()` helper, so part/feature/primer/orf/translation/warning context-menu builders all consume the same typed dependency bundle instead of each call site assembling a slightly different inline object.
  - The interaction shell now also routes its dialog handoff through a small typed wrapper, keeping the legacy `showDialog(...)` boundary localized instead of leaking another `as any` call into each menu-wiring branch.
- That interaction boundary is now a little narrower: keyboard wiring and generic clipboard/context-menu assembly have explicit typed homes, but annotation-specific right-click items, double-click behavior, and deeper interaction state transitions still remain inside the legacy shell and are the next natural candidates for extraction.
- That interaction boundary is now narrower again: shared selection/caret transitions and common annotation click/double-click flows have explicit typed homes, while the remaining annotation-specific right-click menu contents and a few mutation-heavy feature/part commands still live inside `withEditorInteractions` and remain the next natural extraction target.
- That interaction boundary is now narrower once more: annotation-specific right-click menu construction and the heaviest feature/part mutation flows also have explicit typed homes, while the main remaining work inside `withEditorInteractions` is to keep peeling away the last shell-level orchestration, plus any remaining one-off interaction branches that still talk directly to legacy prop bags.
- The package still depends on compatibility facades for `VectorEditor[editorName]` and `__allEditorsOptions`.
- Full package validation is limited until the workspace has installable package dependencies and a runnable app/test environment.
- `src/commands/index.js` is now a compatibility shell over a registry-first command composition path; the next high-value move is to finish the same stronger audit for annotation-family generated commands and continue moving shared legacy bridges out of runtime helpers and into explicit typed adapters.

## Current Constraints

OVE currently mixes several concerns in the same modules:

- `src/index.js` exports library APIs but also imports standalone setup and writes to `window`.
- `src/createVectorEditor/index.js` uses a module-level store singleton for standalone editors.
- `src/withEditorProps/index.js` combines state selection, action binding, file import/export, dialogs, saving, annotation creation, and view model construction.
- `src/withEditorInteractions/index.tsx` is now typed, but it still owns keyboard shortcuts, mouse behavior, clipboard behavior, context menus, and command-menu wiring through a broad compatibility prop surface.
- `src/Editor/index.tsx` is now typed, but it still carries a broad legacy orchestration surface with fullscreen/toolbar/status-bar composition and compatibility glue for older panel/runtime contracts.
- Redux selectors and helpers include mutation risks, including selector-side writes and deep merge against existing state.
- TypeScript coverage is minimal. The package compiles JS and TS together, which enables a staged migration.

## Target Package Shape

Proposed package boundaries:

```text
src/
  core/
    sequence/
    editor-state/
    commands/
    registries/
    history/
    policies/
    types/
  adapters/
    host/
    storage/
    dialogs/
    files/
    clipboard/
  react/
    components/
      primitives/
      annotation/
      sequence/
      layout/
      dialogs/
      panels/
    hooks/
    providers/
    views/
  registries/
    builtinCommands.ts
    builtinPanels.ts
    builtinRenderers.ts
    builtinDialogs.ts
  standalone/
    createVectorEditor.tsx
    createAlignmentView.tsx
    globals.ts
  legacy/
    withEditorProps.tsx
    withEditorInteractions.tsx
```

During migration, existing paths can re-export from new modules to avoid breaking consumers.

## TypeScript Migration

### Public Types First

Create stable exported contracts before converting implementation files:

- `EditorName`
- `EditorId`
- `SequenceData`
- `Annotation`
- `Feature`
- `Primer`
- `Part`
- `Translation`
- `Cutsite`
- `SelectionRange`
- `CaretPosition`
- `EditorState`
- `EditorViewModel`
- `EditorProps`
- `EditorHandle`
- `CommandDefinition`
- `PanelDefinition`
- `Registry`
- `HostAdapter`

Initial files:

```text
src/core/types/sequence.ts
src/core/types/editor.ts
src/core/types/annotations.ts
src/core/types/commands.ts
src/core/types/registries.ts
src/core/types/adapters.ts
src/core/types/index.ts
```

### Migration Order

1. Convert pure utility modules first.
   - Range helpers, protein helpers, tick calculation, label positioning, sequence mode policy.
   - Low risk because these have little React/Redux coupling.

2. Convert reducers and actions.
   - Introduce typed action creators and reducer state interfaces.
   - Keep Redux runtime unchanged initially.

3. Convert selectors.
   - Selectors must be pure and must not mutate state or derived inputs.
   - Derived fields such as editor count, computed cutsites, search layers, and visible annotations belong in `EditorViewModel`.

4. Convert command system.
   - Create typed command context and registry.
   - Move hotkeys and menu visibility into command definitions.

5. Convert React components from leaf to root.
   - Primitives first, then annotation/domain components, then panels, then `Editor`.

6. Convert standalone entrypoints last.
   - Keep the global UMD surface stable while moving side effects out of the default library entry.

### TypeScript Rules

- Avoid `any` in new core modules.
- Use `unknown` at host/plugin boundaries, then validate or normalize.
- Do not type legacy state by broad index signatures unless the module is still under migration.
- Prefer discriminated unions for command ids, panel ids, sequence modes, annotation types, and dialog types.
- Public type exports must be intentionally curated from a single barrel.

## Component Abstraction

### Component Layers

OVE should use a layered component model:

1. Primitives
   - No OVE domain knowledge.
   - Examples: `IconButton`, `ToolbarButton`, `SegmentedControl`, `PopoverMenu`, `SplitPane`, `TabStrip`, `NumericField`, `ColorSwatch`, `VirtualList`, `ResizeObserverBox`.

2. Editor atoms
   - Small OVE-aware building blocks.
   - Examples: `BaseGlyph`, `BaseLetter`, `AxisTick`, `SelectionBlock`, `CaretMarker`, `AnnotationLabel`, `AnnotationChip`, `CutsiteMarker`.

3. Domain components
   - Render a single domain object or row-level concept.
   - Examples: `FeatureAnnotation`, `PrimerAnnotation`, `PartAnnotation`, `TranslationTrack`, `OrfTrack`, `CutsiteTrack`, `SearchMatchLayer`.

4. View components
   - Compose domain components into a coordinate system.
   - Examples: `CircularSequenceView`, `LinearOverviewView`, `RowSequenceView`, `AlignmentView`.

5. Panels
   - Registerable editor surfaces.
   - Examples: `SequencePanel`, `CircularPanel`, `RailPanel`, `AlignmentPanel`, `DigestPanel`, `PcrPanel`, `PropertiesPanel`, `VersionHistoryPanel`.

6. Shell
   - Layout, split panes, tab orchestration, active panel management, global dialogs.

### Component Contracts

Primitives should receive only visual and interaction props. Domain components should receive normalized domain data and renderer callbacks. Panels should receive:

```ts
type PanelRenderContext = {
  editorId: EditorId;
  editorName: EditorName;
  state: EditorState;
  viewModel: EditorViewModel;
  commands: CommandExecutor;
  host: HostAdapter;
  registries: EditorRegistries;
};
```

Panels should not import global dialogs, global store, or `window` directly.

## State Management Design

### State Layers

Split state into four layers:

1. Document state
   - Sequence data, annotations, circular flag, name, description, material availability, translations.
   - This is undoable.

2. Editor interaction state
   - Selection, caret, active panels, zoom, rotation, find state, temporary annotations.
   - Some of this is undoable only when attached to document changes.

3. Shared editor preferences
   - Uppercase/lowercase display, GC content visibility, label size, label intensity, custom enzymes.
   - This may be persisted via a storage adapter.

4. Runtime state
   - DOM dimensions, drag state, generated image progress, mounted instance metadata.
   - This should stay out of Redux unless a view needs it across components.

### Store Shape

Target shape:

```ts
type VectorEditorRootState = {
  editors: Record<EditorId, EditorInstanceState>;
  shared: SharedEditorState;
  alignments: Record<AlignmentId, AlignmentState>;
};

type EditorInstanceState = {
  id: EditorId;
  name: EditorName;
  document: SequenceDocumentState;
  interaction: EditorInteractionState;
  panels: PanelLayoutState;
  tools: EditorToolState;
  history: SequenceHistoryState;
};
```

Compatibility adapter:

```ts
VectorEditor[editorName]
VectorEditor.__allEditorsOptions
```

can remain as a legacy selector facade until consumers migrate.

### Reducer Rules

- Reducers must never mutate existing state.
- Selectors must never mutate existing state.
- Deep merge behavior must be explicit and scoped by domain.
- Undo/redo should be document-aware and command-aware, not based only on `sequenceData` reference inequality.
- Runtime-only fields should not be mixed into sequence data.
- Derived data such as filtered annotations, cutsites, ORFs, search layers, editor count, and transformed display sequence belongs in selectors/view models.

### View Model

Create a typed view model builder:

```ts
type EditorViewModel = {
  sequenceLength: number;
  sequenceDataForDisplay: SequenceData;
  visibleAnnotations: VisibleAnnotationSets;
  cutsites: CutsiteViewModel;
  search: SearchViewModel;
  selection: SelectionViewModel;
  panels: PanelViewModel;
  mode: SequenceMode;
};
```

All React connected components should gradually consume `EditorViewModel` instead of recomputing state through `withEditorProps`.

## Unified Registry Design

### Registry Types

Create a single registry root:

```ts
type EditorRegistries = {
  commands: CommandRegistry;
  panels: PanelRegistry;
  tools: ToolRegistry;
  annotationRenderers: AnnotationRendererRegistry;
  dialogs: DialogRegistry;
  fileFormats: FileFormatRegistry;
  storage: StorageAdapterRegistry;
  hostAdapters: HostAdapterRegistry;
};
```

Each registry should support:

- `register(definition)`
- `unregister(id)`
- `get(id)`
- `list()`
- `extend(definitions)`
- collision policy: reject by default, allow explicit override.

### Command Registry

Command definitions should own command metadata:

```ts
type CommandDefinition = {
  id: string;
  label: string;
  group?: string;
  hotkeys?: string[];
  icon?: string;
  isVisible?: CommandPredicate;
  isEnabled?: CommandPredicate;
  run: (ctx: CommandContext) => void | Promise<void>;
};
```

Menus, toolbar buttons, hotkeys, and context menus should all consume command definitions. This removes duplicated visibility/enabled logic.

### Panel Registry

Panel definitions should replace the hard-coded panel map:

```ts
type PanelDefinition = {
  id: string;
  label: string;
  component: React.ComponentType<PanelRenderContext>;
  defaultPlacement?: "primary" | "secondary" | "modal" | "hidden";
  supportedModes?: SequenceMode[];
  requiredCapabilities?: string[];
  panelSpecificProps?: string[];
};
```

Built-ins should be registered in `builtinPanels.ts`, and host applications should be able to add or override panels without editing `Editor`.

### Annotation Renderer Registry

Annotation rendering should be type-driven:

```ts
type AnnotationRendererDefinition = {
  annotationType: AnnotationType;
  viewType: "row" | "circular" | "linear" | "alignment";
  component: React.ComponentType<AnnotationRendererProps>;
  priority?: number;
};
```

This allows custom feature/primer/part renderers without changing row or circular view internals.

### Host Adapter

Host integrations should be injectable:

```ts
type HostAdapter = {
  notify: NotifyAdapter;
  dialogs: DialogAdapter;
  storage: StorageAdapter;
  clipboard: ClipboardAdapter;
  files: FileAdapter;
  imageExport: ImageExportAdapter;
  contextMenu: ContextMenuAdapter;
};
```

Default browser adapter may use `window`, `document`, `localStorage`, Blueprint dialogs, and toastr. Core modules should depend only on this interface.

## Entry Point Design

Target entrypoints:

```text
@teselagen/ove
@teselagen/ove/react
@teselagen/ove/core
@teselagen/ove/standalone
@teselagen/ove/styles
```

Default package entry should avoid global side effects. Standalone should explicitly attach globals:

```ts
import { installOveGlobals } from "@teselagen/ove/standalone";

installOveGlobals(window);
```

For backward compatibility, the existing UMD bundle can continue to call this installer internally.

## Implementation Phases

### Phase 0: Safety Fixes

Deliverables:

- Remove selector-side state writes.
- Replace mutating deep merge with non-mutating merge.
- Guard undo/redo empty stacks.
- Make standalone `close()` only remove nodes created by OVE.
- Add focused unit tests for these fixes.

Acceptance:

- Existing Cypress suite still passes or known unrelated failures are documented.
- New unit tests cover state purity and standalone lifecycle behavior.

### Phase 1: Public Type Foundation

Deliverables:

- Add `src/core/types/*`.
- Export public types.
- Add typed facades for `EditorProps`, `EditorHandle`, `SequenceData`, `Annotation`, `CommandDefinition`, `PanelDefinition`.
- Add type tests or compile-only examples.

Acceptance:

- Existing JS consumers still compile.
- TypeScript consumers can import public types without reaching into internal files.

### Phase 2: Pure Core Extraction

Deliverables:

- Extract sequence mode policy from `updateEditor`.
- Extract editor initialization payload builder.
- Extract save/import/export service functions behind adapters.
- Extract pure selector/view model builder.

Acceptance:

- `withEditorProps` shrinks and delegates to typed core modules.
- Pure modules have unit coverage.

### Phase 3: Command Registry

Deliverables:

- Add command registry implementation.
- Register built-in commands.
- Route toolbar, menu, hotkeys, and context menus through command ids.
- Migrate caret movement, save, import/export, create annotation, reverse/complement commands.

Acceptance:

- Commands can be listed, overridden, hidden, disabled, and executed through one API.
- Hotkey behavior and menu behavior stay consistent.

### Phase 4: Panel Registry

Deliverables:

- Add panel registry implementation.
- Move `_panelMap` into `builtinPanels`.
- Allow host-level panel registration and override.
- Define typed `PanelRenderContext`.

Acceptance:

- Built-in editor layout behaves as before.
- A test/demo can register a custom panel without modifying `Editor`.

### Phase 5: Component System

Deliverables:

- Introduce primitive components under `react/components/primitives`.
- Move toolbar controls, tabs, split panes, labels, selection blocks, caret markers, and annotation chips to reusable components.
- Move row/circular annotation rendering toward renderer registry.

Acceptance:

- Repeated low-level UI logic is replaced by shared primitives.
- Existing visual behavior is preserved in Cypress snapshots/interactions.

### Phase 6: Store Reshape and Compatibility Facade

Deliverables:

- Introduce `editors/shared/alignments` state shape internally.
- Provide legacy selectors for `VectorEditor[editorName]` and `__allEditorsOptions`.
- Make undo/redo command-aware.

Acceptance:

- Existing external state access still works through compatibility layer.
- New APIs use typed `EditorId` and `EditorInstanceState`.

### Phase 7: Standalone Runtime Isolation

Deliverables:

- Replace module-level standalone store singleton with `EditorRuntime`.
- Each standalone instance owns or is explicitly passed a runtime.
- Add `installOveGlobals`.
- Split default library entry from standalone global side effects.

Acceptance:

- Multiple standalone editors can mount, update, and close independently.
- Existing `window.createVectorEditor` still works in UMD build.

### Phase 8: Full TypeScript Conversion

Deliverables:

- Convert remaining implementation files from `.js` to `.ts` or `.tsx`.
- Remove broad JS includes from `packages/ove/tsconfig.json` once conversion is complete.
- Tighten compiler flags in stages.

Acceptance:

- Package builds with TypeScript implementation files.
- Public API emits stable declarations.
- No new `any` is introduced outside legacy shims or explicitly documented adapter boundaries.

## Suggested First Work Slice

Start with Phase 0 because it reduces risk for every later phase.

Recommended first PR:

- Add `src/core/types` skeleton for future compile targets.
- Fix `getEditorState` selector mutation.
- Fix `customDeepMerge` mutation.
- Add undo/redo empty-stack guards.
- Add a focused unit test for state immutability.
- Document the compatibility promise in this plan.

This gives the refactor a clean baseline without forcing consumers through an immediate API migration.

## Current Branch Progress

The `codex/ove-typescript-component-registry-refactor` branch has started the migration with compatibility-first changes:

- Added `src/core/types` as the public TypeScript contract foundation.
- Added `src/core/registries` with a generic registry implementation.
- Added `src/core/commands` with a typed command executor.
- Added `src/core/policies` for sequence mode policy extraction.
- Added `src/core/viewModel` for typed editor view model construction.
- Added `src/registries` for built-in panel and command definitions.
- Added a legacy command adapter so existing OVE command definitions can be exported as typed `CommandDefinition` entries.
- Added native `downloadCommandDefinitions` as the first registry-first toolbar command set.
- Added native `visibilityCommandDefinitions` as the next typed command set for view/visibility controls, covering foundational toggles such as visibility on/off, GC content, amino-acid numbers, chromatogram visibility, ORF/CDS translation visibility, and additional ORF start codons.
- Added a registry-to-legacy-panel-map adapter so `Editor` can consume panel registries without a full rewrite.
- Added initial React primitive components under `src/react/components/primitives`.
- Updated `Editor` to resolve panels from built-in registries, optional external `editorRegistries.panels`, and legacy `panelMap` overrides.
- Updated `src/commands/index.js` to expose `legacyCommandRegistryDefinitions` for staged toolbar/menu/hotkey migration.
- Updated `src/commands/getOveHotkeyDefs.js` to derive hotkey definitions from `legacyCommandRegistryDefinitions`.
- Updated `src/Editor/CommandHotkeyHandler.js` so the hotkey dialog/definitions and hotkey execution now route through `CommandExecutor` and `CommandRegistry`, with the legacy command adapter preserving existing command handlers.
- Updated `src/utils/commandUtils.js` so `getCommands(...)` now returns registry-backed command objects: legacy menu metadata is preserved, while command execution routes through `CommandExecutor` and `CommandRegistry`.
- Updated `src/ToolBar/downloadTool.js` to consume native registry-first command definitions through `createUiCommandsFromCommandDefinitions(...)`, without depending on legacy export command ids.
- Updated `src/ToolBar/visibilityTool.js` to consume registry-derived UI commands through `createUiCommandsFromCommandDefinitions(...)`, with native `visibilityCommandDefinitions` taking priority and legacy registry definitions filling the remaining commands.
- Updated `src/MenuBar/index.js` to consume registry-derived UI commands through `createUiCommandsFromCommandDefinitions(...)`, replacing the direct `getCommands(this)` dependency for the main menu surface.
- Removed several Phase 0 risks: selector-side state writes, mutating deep merge, undo/redo empty-stack access, and standalone close removing host-owned DOM nodes.

Remaining migration work:

- Move remaining toolbar, menu, and command-construction paths from legacy command definitions to native registry-first definitions, reducing dependence on the legacy adapter layer.
- Move annotation renderers to `AnnotationRendererRegistry`.
- Split standalone global installation from default React/library entry.
- Convert implementation files from JS to TS/TSX by module boundary.
- Replace legacy `withEditorProps` and `withEditorInteractions` with typed hooks/adapters.
- Tighten `packages/ove/tsconfig.json` after the JS migration is far enough along.
