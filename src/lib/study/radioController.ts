import * as THREE from "three";

import { RADIO_STATIONS } from "@/content/audio";
import type { AudioState } from "./audioManager";

export interface CommentaryRadioController {
  dialTexture: THREE.CanvasTexture;
  registerDial: (mesh: THREE.Mesh) => void;
  registerNeedle: (obj: THREE.Object3D) => void;
  registerKnob: (obj: THREE.Object3D) => void;
  syncAudioState: (state: AudioState) => void;
  update: (isReducedMotion: boolean) => void;
  dispose: () => void;
}

export function createCommentaryRadioController(): CommentaryRadioController {
  const width = 512;
  const height = 96;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  const dialTexture = new THREE.CanvasTexture(canvas);
  dialTexture.flipY = false;
  dialTexture.colorSpace = THREE.SRGBColorSpace;
  dialTexture.anisotropy = 4;

  let dialMesh: THREE.Mesh | null = null;
  let needleObj: THREE.Object3D | null = null;
  let needleBasePos: THREE.Vector3 | null = null;
  let knobObj: THREE.Object3D | null = null;
  let knobBaseRotY = 0;

  let isPlaying = false;
  let activeStationIdx = 0;
  let currentNeedleNorm = RADIO_STATIONS[0].dialNormalized;
  let currentGlow = 0;
  let currentKnobAngle = 0;

  // Radio cabinet has yaw = -18° around Three.js Y axis.
  // Local +X (along dial width 0.214m) points along (cos(-18°), 0, -sin(-18°)) = (0.951, 0, +0.309)
  const yawRad = THREE.MathUtils.degToRad(-18);
  const dialAxisX = Math.cos(yawRad);
  const dialAxisZ = -Math.sin(yawRad);
  const dialTravelHalfSpan = 0.088;

  function redrawDial(): void {
    ctx.fillStyle = isPlaying ? "#331e09" : "#1a140e";
    ctx.fillRect(0, 0, width, height);

    // Warm filament gradient when playing
    if (isPlaying) {
      const grad = ctx.createLinearGradient(0, 0, width, 0);
      grad.addColorStop(0, "rgba(217, 119, 87, 0.28)");
      grad.addColorStop(0.5, "rgba(255, 198, 108, 0.45)");
      grad.addColorStop(1, "rgba(217, 119, 87, 0.28)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }

    // Frequency scale ticks
    ctx.strokeStyle = isPlaying
      ? "rgba(255, 224, 165, 0.72)"
      : "rgba(182, 175, 161, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(28, 52);
    ctx.lineTo(width - 28, 52);
    ctx.stroke();

    for (let i = 0; i <= 24; i++) {
      const tx = 28 + (i / 24) * (width - 56);
      const tall = i % 4 === 0 ? 14 : 7;
      ctx.beginPath();
      ctx.moveTo(tx, 52 - tall);
      ctx.lineTo(tx, 52);
      ctx.stroke();
    }

    // Station markers
    RADIO_STATIONS.forEach((st, idx) => {
      const sx = 28 + st.dialNormalized * (width - 56);
      const active = idx === activeStationIdx && isPlaying;
      ctx.fillStyle = active
        ? "#ffd58a"
        : isPlaying
          ? "#e0a96d"
          : "#8f8576";
      ctx.font = "700 18px ui-monospace, SFMono-Regular, Menlo, monospace";
      const lw = ctx.measureText(st.stationFreq).width;
      ctx.fillText(st.stationFreq, sx - lw / 2, 30);

      ctx.font = "600 12px ui-monospace, SFMono-Regular, Menlo, monospace";
      const sub = st.id.toUpperCase();
      const sw = ctx.measureText(sub).width;
      ctx.fillText(sub, sx - sw / 2, 78);
    });

    dialTexture.needsUpdate = true;
  }

  redrawDial();

  return {
    dialTexture,
    registerDial: (mesh: THREE.Mesh) => {
      dialMesh = mesh;
      mesh.material = new THREE.MeshBasicMaterial({
        map: dialTexture,
        toneMapped: false,
      });
    },
    registerNeedle: (obj: THREE.Object3D) => {
      needleObj = obj;
      needleBasePos = obj.position.clone();
      // Center of dial is 0.055m right of the initial needle position (in Blender we put needle at local -0.055)
      // Re-anchor needleBasePos to dial center (local x = 0)
      needleBasePos.x += 0.055 * dialAxisX;
      needleBasePos.z += 0.055 * dialAxisZ;
    },
    registerKnob: (obj: THREE.Object3D) => {
      knobObj = obj;
      knobBaseRotY = obj.rotation.y;
    },
    syncAudioState: (state: AudioState) => {
      const changed =
        isPlaying !== state.playing || activeStationIdx !== state.stationIndex;
      isPlaying = state.playing;
      activeStationIdx = state.stationIndex;
      if (changed) redrawDial();
    },
    update: (isReducedMotion: boolean) => {
      const lerp = isReducedMotion ? 1 : 0.14;
      const station = RADIO_STATIONS[activeStationIdx] ?? RADIO_STATIONS[0];

      currentNeedleNorm += (station.dialNormalized - currentNeedleNorm) * lerp;
      const signedOffset = (currentNeedleNorm - 0.5) * 2 * dialTravelHalfSpan;

      if (needleObj && needleBasePos) {
        needleObj.position.set(
          needleBasePos.x + signedOffset * dialAxisX,
          needleBasePos.y,
          needleBasePos.z + signedOffset * dialAxisZ,
        );
      }

      if (knobObj) {
        const targetAngle = activeStationIdx * 0.9;
        currentKnobAngle += (targetAngle - currentKnobAngle) * lerp;
        knobObj.rotation.y = knobBaseRotY + currentKnobAngle;
      }

      currentGlow += ((isPlaying ? 1 : 0) - currentGlow) * lerp;
      if (dialMesh && dialMesh.material instanceof THREE.MeshBasicMaterial) {
        const tint = 0.55 + 0.45 * currentGlow;
        dialMesh.material.color.setRGB(tint, tint * 0.94, tint * 0.84);
      }
    },
    dispose: () => {
      dialTexture.dispose();
    },
  };
}
