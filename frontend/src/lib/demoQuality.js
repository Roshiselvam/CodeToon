const QUALITY_KEY_PREFIX = "codetoon-demo-quality-v1-";
const QUALITY_TTL_MS = 10 * 60 * 1000;
const MIN_QUALITY_FRAMES = 60;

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

// The lazy 3D module registers its host when a demo needs the renderer.
let host;
export function registerWebGLHost(value) { host = value; }
export const retryWebGL = () => host?.retry();
export const getCachedRendererName = () => host?.getState().rendererName;
export { MIN_QUALITY_FRAMES, QUALITY_TTL_MS };

clearRememberedQualityOnReload();
