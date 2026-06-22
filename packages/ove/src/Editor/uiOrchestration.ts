export type PreviewFullscreenResolution = {
  previewModeFullscreen: boolean;
  shouldRenderPreviewOnly: boolean;
};

export type WindowDimensions = {
  width: number;
  height: number;
};

export type EditorDimensions = {
  height: number;
  dimensions: {
    height: number;
    width?: number;
  };
  width?: number;
};

export function resolvePreviewFullscreenState(options: {
  controlledPreviewModeFullscreen?: boolean;
  uncontrolledPreviewModeFullscreen?: boolean;
  withPreviewMode?: boolean;
}): PreviewFullscreenResolution {
  const previewModeFullscreen = !!(
    options.controlledPreviewModeFullscreen === undefined
      ? options.uncontrolledPreviewModeFullscreen
      : options.controlledPreviewModeFullscreen
  );

  return {
    previewModeFullscreen,
    shouldRenderPreviewOnly: Boolean(
      options.withPreviewMode && !previewModeFullscreen
    )
  };
}

export function buildEditorDimensions(options: {
  explicitHeight?: number;
  minHeight: number;
  measuredParentHeight?: number;
}): EditorDimensions {
  let height = Math.max(options.minHeight, options.measuredParentHeight || 0);

  if (options.explicitHeight !== undefined) {
    height = Math.max(options.minHeight, options.explicitHeight);
  }

  return {
    height,
    dimensions: {
      height
    }
  };
}

export function resolveWindowDimensions(options: {
  minHeight: number;
  previewModeFullscreen: boolean;
  fullScreenOffsets?: {
    xOffset?: number;
    yOffset?: number;
  };
}) {
  let xOffset = 0;
  let yOffset = 0;
  if (options.fullScreenOffsets && options.previewModeFullscreen) {
    xOffset = options.fullScreenOffsets.xOffset || 0;
    yOffset = options.fullScreenOffsets.yOffset || 0;
  }

  const w = window;
  const d = document;
  const e = d.documentElement;
  const g = d.getElementsByTagName("body")[0];
  const x = w.innerWidth || e.clientWidth || g.clientWidth;
  const y = w.innerHeight || e.clientHeight || g.clientHeight;

  return {
    xOffset,
    yOffset,
    windowDimensions: {
      width: x - xOffset,
      height: Math.max(y, options.minHeight) - yOffset
    } as WindowDimensions
  };
}

export function syncPreviewBodyClass(previewModeFullscreen: boolean) {
  try {
    if (previewModeFullscreen) {
      window.document.body.classList.add("tg-no-scroll-body");
    } else {
      window.document.body.classList.remove("tg-no-scroll-body");
    }
  } catch (e) {
    console.warn("Error 3839458:", e);
  }
}

export function expandEditorDimensionsForFullscreen(
  editorDimensions: EditorDimensions,
  windowDimensions: WindowDimensions
): EditorDimensions {
  return {
    ...editorDimensions,
    ...windowDimensions,
    dimensions: windowDimensions
  };
}
