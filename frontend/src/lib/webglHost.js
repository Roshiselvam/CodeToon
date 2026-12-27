import * as THREE from "three";

// Matches real software rasterizers only. Hardware GPUs (NVIDIA, AMD, Intel, Apple, Adreno, Mali) always pass.
const SOFTWARE_RENDERER_PATTERN = /swiftshader|llvmpipe|software|microsoft basic render|\bwarp\b/i;
const RELEASE_DELAY_MS = 300;
const QUALITY_KEY_PREFIX = "codetoon-demo-quality-v1-";
const QUALITY_TTL_MS = 10 * 60 * 1000;
const MIN_QUALITY_FRAMES = 60;

export function isSoftwareRenderer(rendererName) {
  if (typeof rendererName !== "string" || !rendererName) return false;
  return SOFTWARE_RENDERER_PATTERN.test(rendererName);
}

export function getWebGLRendererName(gl) {
  if (!gl) return null;
  try {
    const ext = gl.getExtension?.("WEBGL_debug_renderer_info");
    if (ext && typeof ext.UNMASKED_RENDERER_WEBGL === "number") {
      const unmasked = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
      if (typeof unmasked === "string" && unmasked.trim()) return unmasked.trim();
    }
    const fallback = gl.getParameter?.(gl.RENDERER);
    if (typeof fallback === "string" && fallback.trim()) return fallback.trim();
  } catch {
    return null;
  }
  return null;
}

export function qualityStorageKey(slideId) {
  return `${QUALITY_KEY_PREFIX}${slideId}`;
}

export function readRememberedQuality(slideId, { storage = getSessionStorage(), now = Date.now() } = {}) {
  if (!storage || !slideId) return "auto";
  const key = qualityStorageKey(slideId);
  try {
    const raw = storage.getItem(key);
    if (!raw) return "auto";
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== "object" ||
      typeof parsed.level !== "string" ||
      typeof parsed.timestamp !== "number" ||
      now - parsed.timestamp >= QUALITY_TTL_MS
    ) {
      storage.removeItem(key);
      return "auto";
    }
    return parsed.level;
  } catch {
    try { storage.removeItem(key); } catch { /* storage is optional */ }
    return "auto";
  }
}

export function writeRememberedQuality(
  slideId,
  level,
  { frames = 0, fromInitError = false, storage = getSessionStorage(), now = Date.now() } = {}
) {
  if (!storage || !slideId || fromInitError || frames < MIN_QUALITY_FRAMES) return false;
  try {
    storage.setItem(qualityStorageKey(slideId), JSON.stringify({ level, timestamp: now, frames }));
    return true;
  } catch {
    return false;
  }
}

export function clearRememberedQuality(slideId, { storage = getSessionStorage() } = {}) {
  if (!storage) return;
  try {
    if (slideId) {
      storage.removeItem(qualityStorageKey(slideId));
      return;
    }
    const keys = [];
    for (let i = 0; i < storage.length; i += 1) {
      const k = storage.key(i);
      if (k && k.startsWith(QUALITY_KEY_PREFIX)) keys.push(k);
    }
    keys.forEach((k) => storage.removeItem(k));
  } catch {
    // storage is optional
  }
}

export function clearRememberedQualityOnReload({ storage = getSessionStorage(), navType = getNavigationType() } = {}) {
  if (navType === "reload") clearRememberedQuality(undefined, { storage });
}

function getSessionStorage() {
  try {
    return typeof sessionStorage !== "undefined" ? sessionStorage : null;
  } catch {
    return null;
  }
}

function getNavigationType() {
  try {
    const entry = typeof performance !== "undefined" ? performance.getEntriesByType?.("navigation")?.[0] : null;
    if (entry?.type) return entry.type;
    if (typeof performance !== "undefined" && performance.navigation?.type === 1) return "reload";
  } catch {
    return null;
  }
  return null;
}

function defaultCreateRenderer(canvas) {
  // Never pass failIfMajorPerformanceCaveat: true; inspect the unmasked renderer string instead.
  return new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
}

function defaultCreateCanvas() {
  return document.createElement("canvas");
}

function isContextLostError(error) {
  const msg = String(error?.message || error || "");
  return /webgl|context/i.test(msg);
}

export function createWebGLHost({
  createRenderer = defaultCreateRenderer,
  createCanvas = defaultCreateCanvas,
  releaseDelayMs = RELEASE_DELAY_MS,
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (id) => clearTimeout(id),
} = {}) {
  let shared = null; // { renderer, canvas, rendererName, onContextLost }
  let activeLeases = new Set();
  let disposeTimer = null;
  let liveContexts = 0;
  let stickyReason = null; // only "software" or "no-webgl"
  let cachedRendererName = null;
  let nextLeaseId = 1;

  function cancelDisposeTimer() {
    if (disposeTimer !== null) {
      clearTimer(disposeTimer);
      disposeTimer = null;
    }
  }

  function destroyRenderer(target) {
    if (!target) return;
    const { renderer, canvas, onContextLost } = target;
    try {
      if (onContextLost && canvas?.removeEventListener) {
        canvas.removeEventListener("webglcontextlost", onContextLost);
      }
      if (canvas?.parentNode) canvas.parentNode.removeChild(canvas);
    } catch {
      // ignore DOM teardown errors
    }
    try { renderer.dispose?.(); } catch { /* ignore */ }
    try { renderer.forceContextLoss?.(); } catch { /* ignore */ }
    liveContexts = Math.max(0, liveContexts - 1);
  }

  function disposeNow() {
    cancelDisposeTimer();
    activeLeases.clear();
    if (shared) {
      const current = shared;
      shared = null;
      destroyRenderer(current);
    }
  }

  function scheduleDispose() {
    cancelDisposeTimer();
    disposeTimer = setTimer(() => {
      disposeTimer = null;
      if (activeLeases.size === 0 && shared) {
        const current = shared;
        shared = null;
        destroyRenderer(current);
      }
    }, releaseDelayMs);
  }

  function makeLease(entry) {
    const id = nextLeaseId++;
    activeLeases.add(id);
    let released = false;
    return {
      ok: true,
      renderer: entry.renderer,
      canvas: entry.canvas,
      rendererName: entry.rendererName,
      release() {
        if (released) return;
        released = true;
        activeLeases.delete(id);
        if (activeLeases.size === 0 && shared === entry) {
          scheduleDispose();
        }
      },
    };
  }

  function acquire({ force = false } = {}) {
    cancelDisposeTimer();

    if (force) {
      stickyReason = null;
    } else if (stickyReason === "software" || stickyReason === "no-webgl") {
      return { ok: false, reason: stickyReason, rendererName: cachedRendererName };
    }

    if (shared) {
      const gl = shared.renderer.getContext?.();
      if (!gl?.isContextLost?.()) {
        return makeLease(shared);
      }
      const lost = shared;
      shared = null;
      destroyRenderer(lost);
    }

    let canvas = null;
    let renderer = null;
    try {
      canvas = createCanvas();
      renderer = createRenderer(canvas);
      const gl = renderer?.getContext?.() || null;
      if (!gl) {
        try { renderer?.dispose?.(); } catch { /* ignore */ }
        try { renderer?.forceContextLoss?.(); } catch { /* ignore */ }
        stickyReason = "no-webgl";
        cachedRendererName = null;
        return { ok: false, reason: "no-webgl", rendererName: null };
      }

      const rendererName = getWebGLRendererName(gl);
      cachedRendererName = rendererName;

      if (isSoftwareRenderer(rendererName)) {
        try { renderer.dispose?.(); } catch { /* ignore */ }
        try { renderer.forceContextLoss?.(); } catch { /* ignore */ }
        stickyReason = "software";
        return { ok: false, reason: "software", rendererName };
      }

      const onContextLost = (event) => {
        if (event?.preventDefault) event.preventDefault();
        if (shared && shared.renderer === renderer) {
          const lost = shared;
          shared = null;
          activeLeases.clear();
          cancelDisposeTimer();
          destroyRenderer(lost);
        }
      };
      canvas?.addEventListener?.("webglcontextlost", onContextLost);

      liveContexts += 1;
      shared = { renderer, canvas, rendererName, onContextLost };
      return makeLease(shared);
    } catch (error) {
      if (renderer) {
        try { renderer.dispose?.(); } catch { /* ignore */ }
        try { renderer.forceContextLoss?.(); } catch { /* ignore */ }
      }
      if (isContextLostError(error)) {
        stickyReason = "no-webgl";
        return { ok: false, reason: "no-webgl", message: error?.message || String(error), rendererName: cachedRendererName };
      }
      // Transient init errors are NOT sticky: next acquire() retries.
      return { ok: false, reason: "error", message: error?.message || String(error), rendererName: cachedRendererName };
    }
  }

  function retry() {
    stickyReason = null;
    cancelDisposeTimer();
  }

  function getState() {
    return {
      liveContexts,
      activeLeases: activeLeases.size,
      stickyReason,
      rendererName: cachedRendererName,
      pendingDispose: disposeTimer !== null,
      hasShared: Boolean(shared),
    };
  }

  return { acquire, release: disposeNow, retry, disposeNow, getState };
}

const defaultHost = createWebGLHost();

// Clear remembered slow-device entries on browser reload (including Ctrl+Shift+R).
clearRememberedQualityOnReload();

export const acquire = (options) => defaultHost.acquire(options);
export const retryWebGL = () => defaultHost.retry();
export const disposeWebGLNow = () => defaultHost.disposeNow();
export const getWebGLHostState = () => defaultHost.getState();
export const getCachedRendererName = () => defaultHost.getState().rendererName;

export { MIN_QUALITY_FRAMES, QUALITY_TTL_MS, RELEASE_DELAY_MS };

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    defaultHost.disposeNow();
  });
}
