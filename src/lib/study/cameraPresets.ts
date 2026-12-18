import type { CameraPreset, ZoneId } from "./types";

/**
 * Camera presets in Three.js Y-up right-handed coordinates (meters).
 * MUST remain 1:1 synced with `blender/config.py`.
 *
 * Room bounds: X in [-2.05, 2.05], Y in [0.0, 2.95], Z in [-2.3, 2.3].
 *
 * Asymmetric split (from docs/reference-audit/felix-audit.md):
 * - Desktop: target shifted right in camera space so the 3D subject sits
 *   cleanly in the left ~62% of the viewport, clear of the right-side drawer.
 * - Mobile: target shifted downward so the 3D subject sits cleanly in the
 *   upper ~48% of the viewport, above the bottom-sheet drawer.
 */

export const DESKTOP_OVERVIEW_START: CameraPreset = {
  position: [0.0, 1.34, 0.64],
  target: [0.0, 1.34, -1.55],
  fov: 47.6,
  parallaxScale: 1.0,
};

const JERSEY_PLANE_Z = -2.202;
const DEFAULT_CAM_Z = 0.56;
const TARGET_HALF_WIDTH = 1.95;

export function computeDesktopOverviewFov(aspect: number): number {
  const distToJerseys = DEFAULT_CAM_Z - JERSEY_PLANE_Z;
  const safeAspect = Math.max(aspect, 1.0);
  const halfV = TARGET_HALF_WIDTH / safeAspect;
  const fovDeg = (2 * Math.atan(halfV / distToJerseys) * 180) / Math.PI;
  return Math.min(58, Math.max(34, fovDeg));
}

export const MOBILE_OVERVIEW_START: CameraPreset = {
  position: [0.0, 1.44, 1.36],
  target: [0.0, 1.1, -1.55],
  fov: 64,
  parallaxScale: 1.0,
};

export const DESKTOP_PRESETS: Record<ZoneId, CameraPreset> = {
  overview: {
    position: [0.0, 1.32, 0.56],
    target: [0.0, 1.34, -1.55],
    fov: 47.6,
    parallaxScale: 1.0,
  },
  workstation: {
    position: [0.22, 1.18, 0.12],
    target: [0.34, 1.06, -1.52],
    fov: 40,
    parallaxScale: 0.3,
  },
  career: {
    position: [-0.42, 1.18, -0.58],
    target: [-0.72, 0.94, -1.32],
    fov: 38,
    parallaxScale: 0.3,
  },
  bookshelf: {
    position: [1.28, 1.24, -0.34],
    target: [1.06, 0.88, -1.28],
    fov: 40,
    parallaxScale: 0.3,
  },
  jerseys: {
    position: [0.48, 1.56, 1.28],
    target: [0.38, 1.5, -2.23],
    fov: 50,
    parallaxScale: 0.3,
  },
};

export const MOBILE_PRESETS: Record<ZoneId, CameraPreset> = {
  overview: {
    position: [0.0, 1.4, 1.22],
    target: [0.0, 1.1, -1.55],
    fov: 64,
    parallaxScale: 1.0,
  },
  workstation: {
    position: [0.0, 1.24, 0.72],
    target: [0.0, 0.74, -1.5],
    fov: 56,
    parallaxScale: 0.3,
  },
  career: {
    position: [-0.62, 1.24, -0.45],
    target: [-0.92, 0.72, -1.32],
    fov: 54,
    parallaxScale: 0.3,
  },
  bookshelf: {
    position: [0.88, 1.28, -0.32],
    target: [0.88, 0.68, -1.28],
    fov: 54,
    parallaxScale: 0.3,
  },
  jerseys: {
    position: [0.0, 1.56, 1.55],
    target: [0.0, 1.04, -2.23],
    fov: 62,
    parallaxScale: 0.3,
  },
};

export function getCameraPreset(
  zone: ZoneId,
  isMobileViewport: boolean,
): CameraPreset {
  return isMobileViewport ? MOBILE_PRESETS[zone] : DESKTOP_PRESETS[zone];
}

export function getOverviewStartPreset(isMobileViewport: boolean): CameraPreset {
  return isMobileViewport ? MOBILE_OVERVIEW_START : DESKTOP_OVERVIEW_START;
}
