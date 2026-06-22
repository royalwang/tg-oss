import type { ReactNode } from "react";
import * as React from "react";

export type ToolbarLayoutProps = {
  leading?: ReactNode;
  header?: ReactNode;
  items: ReactNode;
  trailing?: ReactNode;
  stackHeader?: boolean;
  scrollItemsHorizontally?: boolean;
  outerClassName?: string;
  centerClassName?: string;
};

export function ToolbarLayout({
  leading,
  header,
  items,
  trailing,
  stackHeader = false,
  scrollItemsHorizontally = false,
  outerClassName,
  centerClassName
}: ToolbarLayoutProps) {
  const shouldRenderStackedHeader = stackHeader && !!header;

  return (
    <div
      className={outerClassName}
      style={{ display: "flex" }}
    >
      {leading}
      <div
        className={centerClassName}
        style={
          shouldRenderStackedHeader
            ? {
                display: "flex",
                width: "100%",
                flexDirection: "column",
                alignItems: "flex-start"
              }
            : {
                display: "flex",
                width: "100%",
                justifyContent: "center",
                flexWrap: "wrap"
              }
        }
      >
        {header}
        {shouldRenderStackedHeader ? (
          <div
            className="veTools-displayMenuBarAboveTools"
            style={{
              display: "flex",
              paddingLeft: 15,
              paddingRight: 15,
              flexWrap: "wrap",
              ...(scrollItemsHorizontally
                ? {
                    overflow: "auto",
                    flexWrap: "nowrap",
                    width: "100%"
                  }
                : {})
            }}
          >
            {items}
          </div>
        ) : (
          items
        )}
      </div>
      {trailing}
    </div>
  );
}
