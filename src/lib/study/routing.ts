import type {
  HashAnchor,
  StudyMode,
  StudyRouteState,
  WorkstationTab,
  ZoneId,
} from "./types";

export const STUDY_MODE_STORAGE_KEY = "study_mode";

export const VALID_HASH_ANCHORS: readonly HashAnchor[] = [
  "about",
  "projects",
  "skills",
  "books",
  "collections",
  "collections-tickets",
  "collections-bestxi",
] as const;

export function isWebGL2Supported(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", {
      failIfMajorPerformanceCaveat: false,
    });
    if (!gl) return false;
    const loseExt = gl.getExtension("WEBGL_lose_context");
    if (loseExt) loseExt.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function readStoredStudyMode(): StudyMode | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(STUDY_MODE_STORAGE_KEY);
    if (value === "hifi" || value === "lofi") return value;
    return null;
  } catch {
    return null;
  }
}

export function writeStoredStudyMode(mode: StudyMode): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STUDY_MODE_STORAGE_KEY, mode);
  } catch {
    // Ignore storage quota / private-mode errors
  }
}

export interface ResolvedModeResult {
  mode: StudyMode;
  fallbackReason: "no-webgl2" | "reduced-motion" | null;
  webgl2Available: boolean;
  reducedMotion: boolean;
}

/**
 * Precedence per SPEC.md Section 3.1:
 * 1. Explicit query parameter (?room=1 forces Hi-Fi unless WebGL2 is unavailable; ?reading=1 forces Lo-Fi).
 * 2. Saved localStorage preference (study_mode = "hifi" | "lofi").
 * 3. Capability & motion check: WebGL2 missing or prefers-reduced-motion: reduce -> Lo-Fi, else Hi-Fi.
 */
export function resolveInitialStudyMode(search: string): ResolvedModeResult {
  const params = new URLSearchParams(search);
  const webgl2Available = isWebGL2Supported();
  const reducedMotion = prefersReducedMotion();

  if (params.get("reading") === "1") {
    return {
      mode: "lofi",
      fallbackReason: null,
      webgl2Available,
      reducedMotion,
    };
  }

  if (params.get("room") === "1") {
    if (!webgl2Available) {
      return {
        mode: "lofi",
        fallbackReason: "no-webgl2",
        webgl2Available,
        reducedMotion,
      };
    }
    return {
      mode: "hifi",
      fallbackReason: null,
      webgl2Available,
      reducedMotion,
    };
  }

  const stored = readStoredStudyMode();
  if (stored === "lofi") {
    return {
      mode: "lofi",
      fallbackReason: null,
      webgl2Available,
      reducedMotion,
    };
  }
  if (stored === "hifi") {
    if (!webgl2Available) {
      return {
        mode: "lofi",
        fallbackReason: "no-webgl2",
        webgl2Available,
        reducedMotion,
      };
    }
    return {
      mode: "hifi",
      fallbackReason: null,
      webgl2Available,
      reducedMotion,
    };
  }

  if (!webgl2Available) {
    return {
      mode: "lofi",
      fallbackReason: "no-webgl2",
      webgl2Available,
      reducedMotion,
    };
  }

  if (reducedMotion) {
    return {
      mode: "lofi",
      fallbackReason: "reduced-motion",
      webgl2Available,
      reducedMotion,
    };
  }

  return {
    mode: "hifi",
    fallbackReason: null,
    webgl2Available,
    reducedMotion,
  };
}

export function parseHashToRouteState(hash: string): StudyRouteState {
  const cleaned = hash.replace(/^#/, "").toLowerCase();
  switch (cleaned) {
    case "about":
      return { zone: "about", workstationTab: "projects", aboutTab: "profile" };
    case "experience":
      return { zone: "about", workstationTab: "projects", aboutTab: "career" };
    case "contact":
      return { zone: "about", workstationTab: "contact", aboutTab: "online" };
    case "projects":
      return {
        zone: "projects",
        workstationTab: "projects",
        aboutTab: "profile",
      };
    case "skills":
      return { zone: "skills", workstationTab: "projects", aboutTab: "profile" };
    case "books":
      return { zone: "books", workstationTab: "projects", aboutTab: "profile" };
    case "collections":
    case "jerseys":
      return {
        zone: "collections-jerseys",
        workstationTab: "projects",
        aboutTab: "profile",
      };
    case "collections-tickets":
      return {
        zone: "collections-tickets",
        workstationTab: "projects",
        aboutTab: "profile",
      };
    case "collections-bestxi":
      return {
        zone: "collections-bestxi",
        workstationTab: "projects",
        aboutTab: "profile",
      };
    default:
      return {
        zone: "overview",
        workstationTab: "projects",
        aboutTab: "profile",
      };
  }
}

export function routeStateToHash(zone: ZoneId): HashAnchor | "" {
  switch (zone) {
    case "about":
      return "about";
    case "projects":
      return "projects";
    case "skills":
      return "skills";
    case "books":
      return "books";
    case "collections-jerseys":
      return "collections";
    case "collections-tickets":
      return "collections-tickets";
    case "collections-bestxi":
      return "collections-bestxi";
    case "overview":
    default:
      return "";
  }
}

export function buildStudyUrl(
  mode: StudyMode,
  zone: ZoneId = "overview",
  _workstationTab: WorkstationTab = "projects",
  includeModeQuery = true,
): string {
  const query = includeModeQuery
    ? mode === "hifi"
      ? "?room=1"
      : "?reading=1"
    : "";
  const anchor = routeStateToHash(zone);
  void _workstationTab;
  return anchor ? `/${query}#${anchor}` : `/${query}`;
}
