declare var require: (path: string) => any;

declare namespace JSX {
  interface IntrinsicElements {
    [elemName: string]: any;
  }
}

interface Window {
  toastr: {
    success(message: string, options?: Record<string, unknown>): void;
    warning(message: string, options?: Record<string, unknown>): void;
    error(message: string, options?: Record<string, unknown>): void;
    info(message: string, options?: Record<string, unknown>): void;
  };
  __REDUX_DEVTOOLS_EXTENSION_COMPOSE__?: (
    options?: Record<string, unknown>
  ) => (...args: any[]) => any;
  Cypress?: {
    textToCopy?: unknown;
    seqDataToCopy?: unknown;
    [key: string]: unknown;
  };
  __tgClearAllToasts?(): void;
}

declare module "*.json" {
  const value: Record<string, any>;
  export default value;
}

declare module "react" {
  namespace React {
    type ReactNode = any;
    class Component<P = any, S = any> {
      constructor(props: P, context?: any);
      props: P;
      state: S;
      context: any;
      refs: any;
      setState(state: Partial<S> | ((prevState: S, props: P) => Partial<S>)): void;
      forceUpdate(callback?: () => void): void;
      componentDidMount?(): void;
      componentWillUnmount?(): void;
      componentDidUpdate?(prevProps: P, prevState: S): void;
      render(): any;
    }
    type ComponentType<P = any> = any;
    type CSSProperties = Record<string, any>;
    type ButtonHTMLAttributes<T = any> = Record<string, any>;
    type MouseEventHandler<T = any> = (event: any) => void;
    function isValidElement(node: any): boolean;
    function useRef<T = any>(initialValue: T): { current: T };
    function useMemo<T>(factory: () => T, deps?: any[]): T;
    function useState<T = any>(initialValue: T): [T, (value: T) => void];
    function createElement(...args: any[]): any;
    function cloneElement(...args: any[]): any;
    const Fragment: any;
  }

  const React: {
    Component: typeof React.Component;
    isValidElement(node: any): boolean;
    useRef<T = any>(initialValue: T): { current: T };
    useMemo<T>(factory: () => T, deps?: any[]): T;
    useState<T = any>(initialValue: T): [T, (value: T) => void];
    createElement(...args: any[]): any;
    cloneElement(...args: any[]): any;
    Fragment: any;
  };

  export = React;
  export as namespace React;
  export type ReactNode = React.ReactNode;
  export type Component<P = any, S = any> = React.Component<P, S>;
  export type ComponentType<P = any> = React.ComponentType<P>;
  export type CSSProperties = React.CSSProperties;
  export type ButtonHTMLAttributes<T = any> = React.ButtonHTMLAttributes<T>;
  export type MouseEventHandler<T = any> = React.MouseEventHandler<T>;
  export const Component: typeof React.Component;
  export const isValidElement: typeof React.isValidElement;
  export const useRef: typeof React.useRef;
  export const useMemo: typeof React.useMemo;
  export const useState: typeof React.useState;
  export const createElement: typeof React.createElement;
  export const cloneElement: typeof React.cloneElement;
  export const Fragment: typeof React.Fragment;
}

declare module "react-redux" {
  export const Provider: any;
  export function connect(...args: any[]): any;
}

declare module "react-dom" {
  export function render(...args: any[]): any;
  export function unmountComponentAtNode(node: any): void;
}

declare module "react-sizeme" {
  export default function sizeMe(...args: any[]): any;
}

declare module "recompose" {
  export function compose(...args: any[]): any;
  export function withHandlers(handlers: Record<string, any>): any;
  export function withProps(factory: (...args: any[]) => any): any;
  export function branch(test: (...args: any[]) => any, left: any, right?: any): any;
}

declare module "redux" {
  export function createStore(...args: any[]): any;
  export function combineReducers(...args: any[]): any;
  export function applyMiddleware(...args: any[]): any;
  export function compose(...args: any[]): any;
  export type Store<TState = any> = any;
}

declare module "redux-thunk" {
  const thunk: any;
  export default thunk;
}

declare module "redux-form" {
  export const reducer: any;
  export function getFormValues(formName: string): any;
}

declare module "redux-act" {
  export function createAction<TPayload = unknown>(
    description: string,
    payloadReducer?: (...args: any[]) => TPayload
  ): any;

  export function createReducer<TState>(
    handlers: Record<PropertyKey, (state: TState, payload: any) => TState>,
    initialState?: TState
  ): (state: TState | undefined, action: any) => TState;
}

declare module "lodash-es" {
  export function debounce<T extends (...args: any[]) => any>(
    fn: T,
    wait?: number
  ): T;
  export function find<T>(collection: any, predicate?: any): T | undefined;
  export function camelCase(value: any): string;
  export function filter<T>(collection: any, predicate?: any): T[];
  export function flatMap<T>(collection: any, iteratee?: any): T[];
  export function forEach<T>(collection: any, iteratee?: any): any;
  export function get(object: any, path: any, defaultValue?: any): any;
  export function isArray(value: any): value is any[];
  export function map<T>(collection: any, iteratee?: any): T[];
  export function noop(...args: any[]): undefined;
  export function pick<T extends object>(
    object: T,
    paths: readonly (keyof T)[] | readonly string[] | string[]
  ): Partial<T>;
  export function reduce<T>(collection: any, iteratee?: any, accumulator?: T): T;
  export function set(object: any, path: any, value: any): any;
  export function some(collection: any, predicate?: any): boolean;
  export function sortBy<T>(collection: any, iteratees?: any): T[];
  export function startCase(value: any): string;
  export function upperFirst(value: any): string;

  export function omit<T extends object, K extends keyof T>(
    object: T,
    paths: readonly K[] | K | string | readonly string[]
  ): Omit<T, K>;
}

declare module "pluralize" {
  function pluralize(value: string): string;
  namespace pluralize {
    function singular(value: string): string;
  }
  export = pluralize;
}

declare module "classnames" {
  export default function classnames(...args: any[]): string;
}

declare module "prop-types" {
  const PropTypes: Record<string, any>;
  export default PropTypes;
}

declare module "is-mobile" {
  export default function isMobile(options?: any): boolean;
}

declare module "@hello-pangea/dnd" {
  export const DragDropContext: any;
  export const Droppable: any;
  export const Draggable: any;
}

declare module "@teselagen/range-utils" {
  export function convertRangeTo0Based(range: any): any;
  export function getSequenceWithinRange(range: any, sequence: string): string;
  export function normalizePositionByRangeLength(
    position: number,
    rangeLength: number
  ): number;
}

declare module "@teselagen/ui" {
  export function showConfirmationDialog(options: any): any;
  export function showContextMenu(...args: any[]): any;
  export function createCommandMenu(
    menuDefinition: any,
    commands: any,
    options?: any
  ): any;
  export function commandMenuEnhancer(commands: any, options?: any): any;
  export function withHotkeys(defs: any, handlers: any): any;
  export function withStore(component: any): any;
  export const HotkeysDialog: any;
  export function pureNoFunc(component: any): any;
}

declare module "combokeys" {
  export default class Combokeys {
    constructor(node: any);
    bind(keys: string | string[], handler: (event: KeyboardEvent) => void): void;
    detach(): void;
  }
}

declare module "@blueprintjs/core" {
  export const Menu: any;
  export const Tooltip: any;
  export const Popover: any;
  export const Spinner: any;
  export const Tag: any;
  export const Slider: any;
  export const NumericInput: any;
  export const FocusStyleManager: {
    onlyShowFocusOnTabs(): void;
  };
  export const HotkeysTarget: any;
  export const Classes: Record<string, string>;
  export const Intent: Record<string, any>;
  export const Position: Record<string, any>;
  export const Icon: any;
  export const AnchorButton: any;
  export const Button: any;
  export const ButtonGroup: any;
  export const ContextMenu: {
    show(menu: any, offset: { left: number; top: number }): void;
  };
}

declare module "../../package.json" {
  const packageJson: Record<string, any>;
  export default packageJson;
}

declare module "@teselagen/sequence-utils" {
  export function adjustBpsToReplaceOrInsert(
    sequence: string,
    insert: string,
    range: any,
    maintainOrigin: boolean
  ): string;
  export const annotationTypes: string[];
  export function tidyUpSequenceData(sequenceData: any, options?: any): any;
  export function getSequenceDataBetweenRange(
    sequenceData: any,
    range: any,
    options?: any
  ): any;
  export function getAminoAcidStringFromSequenceString(sequence: string): string;
  export function getComplementSequenceAndAnnotations(sequenceData: any): any;
  export function getReverseComplementSequenceAndAnnotations(
    sequenceData: any
  ): any;
}

declare module "clipboard" {
  export default class Clipboard {
    constructor(selector: string, options?: any);
    destroy(): void;
  }
}

declare module "@teselagen/bio-parsers" {
  export function jsonToGenbank(sequenceData: any): string;
}

declare module "deep-equal" {
  export default function deepEqual(a: unknown, b: unknown): boolean;
}

declare module "shortid" {
  export default function generate(): string;
}

declare module "../utils/proteinUtils" {
  export function divideBy3(value: number, isProtein?: boolean): number;
}

declare module "../GlobalDialogUtils" {
  export function showDialog(options: any): any;
  export function showAddOrEditAnnotationDialog(options: any): any;
}

declare module "../utils/showFileDialog" {
  export default function showFileDialog(options: any): any;
}

declare module "../helperComponents/partTagSearch" {
  export const PartTagSearch: any;
}

declare module "../MenuBar/viewSubmenu" {
  export const partsSubmenu: (props: any) => any;
  export const translationsSubmenu: any;
  export const orfsSubmenu: any;
  export const cutsitesSubmenu: any;
  export const featuresSubmenu: any;
  export const primersSubmenu: any;
  export const fullSequenceTranslationMenu: any;
  const viewSubmenu: any;
  export default viewSubmenu;
}

declare module "../MenuBar/viewSubmenu.js" {
  export * from "../MenuBar/viewSubmenu";
  export { default } from "../MenuBar/viewSubmenu";
}
