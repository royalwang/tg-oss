declare namespace React {
  type ReactNode = any;
  type CSSProperties = Record<string, string | number>;
  type ComponentType<P = any> = (props: P) => any;
  type FC<P = any> = (props: P) => any;
  type ButtonHTMLAttributes<T = any> = Record<string, any>;
}

declare namespace JSX {
  interface IntrinsicElements {
    [elemName: string]: any;
  }
}

declare const require: any;
declare interface Window {
  toastr: any;
}

declare module "react" {
  export = React;
  export as namespace React;

  export type ReactNode = React.ReactNode;
  export type CSSProperties = React.CSSProperties;
  export type ComponentType<P = any> = React.ComponentType<P>;
  export type FC<P = any> = React.FC<P>;
  export type ButtonHTMLAttributes<T = any> = React.ButtonHTMLAttributes<T>;

  const ReactDefault: {
    Component: any;
    createElement: (...args: any[]) => any;
    isValidElement: (...args: any[]) => boolean;
    useMemo: (...args: any[]) => any;
    useRef: (...args: any[]) => any;
  };

  export const Component: any;
  export const createElement: (...args: any[]) => any;
  export const isValidElement: (...args: any[]) => boolean;
  export const useMemo: (...args: any[]) => any;
  export const useRef: (...args: any[]) => any;

  export default ReactDefault;
}

declare module "@blueprintjs/core" {
  export const AnchorButton: any;
  export const Button: any;
  export const Classes: any;
  export const Icon: any;
  export const Intent: any;
  export const NumericInput: any;
  export const Popover: any;
  export const Position: any;
  export const Slider: any;
  export const Tag: any;
  export const Tooltip: any;
}

declare module "*.css" {
  const stylesheet: Record<string, string>;
  export default stylesheet;
}

declare module "*.json" {
  const value: any;
  export default value;
}
