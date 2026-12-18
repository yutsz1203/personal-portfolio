import * as THREE from "three";

export interface LivingStadiumController {
  texture: THREE.CanvasTexture;
  update: (timeSec: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

const CANVAS_W = 1024;
const CANVAS_H = 640;
const TARGET_FPS = 20;

const TICKER_SEGMENTS = [
  "KAI TAK SPORTS PARK · MATCHDAY",
  "MERVIN YU · QUANT & FOOTBALL",
  "LIVE xG MODEL · 1X2 DEVIG",
  "CHELSEA · HONG KONG · JAPAN · STURM GRAZ",
];

// Deterministic crowd flash coordinates inside the South & side stands
const CROWD_FLASHES = Array.from({ length: 28 }, (_, i) => {
  const s1 = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  const s2 = Math.sin(i * 93.989 + 41.123) * 28461.1357;
  const s3 = Math.sin(i * 45.332 + 19.871) * 19384.7219;
  const rx = s1 - Math.floor(s1);
  const ry = s2 - Math.floor(s2);
  const rz = s3 - Math.floor(s3);
  return {
    x: 0.16 + rx * 0.68,
    y: 0.47 + ry * 0.145,
    phase: rz * 100,
    period: 2.8 + (i % 5) * 1.15,
  };
});

// Deterministic harbour skyline twinkle nodes behind the glass curtain wall
const HARBOUR_LIGHTS = Array.from({ length: 34 }, (_, i) => {
  const s1 = Math.sin(i * 31.415 + 11.7) * 15731.743;
  const s2 = Math.sin(i * 67.123 + 53.9) * 29183.412;
  const rx = s1 - Math.floor(s1);
  const ry = s2 - Math.floor(s2);
  return {
    x: 0.22 + rx * 0.56,
    y: 0.30 + ry * 0.115,
    phase: i * 0.73,
    warm: i % 3 !== 0,
  };
});

// Roof floodlight clusters (left, right, and inner trusses)
const FLOODLIGHT_SPOTS = [
  { x: 0.04, y: 0.16, r: 44, phase: 0.0 },
  { x: 0.11, y: 0.195, r: 52, phase: 1.1 },
  { x: 0.16, y: 0.195, r: 46, phase: 2.2 },
  { x: 0.84, y: 0.195, r: 46, phase: 0.7 },
  { x: 0.89, y: 0.195, r: 52, phase: 1.8 },
  { x: 0.96, y: 0.16, r: 44, phase: 2.9 },
];

export function createLivingStadiumController(
  baseTexture: THREE.Texture | null,
): LivingStadiumController {
  const canvas = document.createElement("canvas");
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext("2d");

  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  let fallbackImg: HTMLImageElement | null = null;
  let lastDrawSec = -1;
  let staticRendered = false;

  if (!baseTexture?.image) {
    const img = new Image();
    img.src = "/scene/stadium-poster.webp";
    img.onload = () => {
      fallbackImg = img;
      staticRendered = false;
    };
  }

  function getBaseDrawable(): CanvasImageSource | null {
    const img = baseTexture?.image as CanvasImageSource | undefined;
    if (img) return img;
    if (fallbackImg && fallbackImg.complete && fallbackImg.naturalWidth > 0) {
      return fallbackImg;
    }
    return null;
  }

  function drawFrame(timeSec: number, reducedMotion: boolean): void {
    if (!ctx) return;

    const baseImg = getBaseDrawable();
    if (baseImg) {
      ctx.drawImage(baseImg, 0, 0, CANVAS_W, CANVAS_H);
      // Night-matchday grading matching Cycles stadium_plate (gamma ~1.28, value ~0.76)
      ctx.fillStyle = "rgba(8, 12, 20, 0.24)";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      const nightVig = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
      nightVig.addColorStop(0, "rgba(6, 10, 18, 0.28)");
      nightVig.addColorStop(0.55, "rgba(6, 10, 18, 0.08)");
      nightVig.addColorStop(1, "rgba(4, 14, 10, 0.10)");
      ctx.fillStyle = nightVig;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    } else {
      ctx.fillStyle = "#0b1220";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }

    // 1. Victoria Harbour twinkling skyline + gliding Star Ferry lights
    ctx.save();
    ctx.beginPath();
    ctx.rect(
      CANVAS_W * 0.21,
      CANVAS_H * 0.24,
      CANVAS_W * 0.58,
      CANVAS_H * 0.21,
    );
    ctx.clip();

    for (const light of HARBOUR_LIGHTS) {
      const pulse = reducedMotion
        ? 0.65
        : 0.35 + 0.65 * Math.abs(Math.sin(timeSec * 1.4 + light.phase));
      ctx.fillStyle = light.warm
        ? `rgba(255, 214, 148, ${0.42 * pulse})`
        : `rgba(155, 215, 255, ${0.42 * pulse})`;
      ctx.fillRect(light.x * CANVAS_W, light.y * CANVAS_H, 2.2, 2.2);
    }

    // Gliding ferry across Victoria Harbour water lane (y ~ 0.433)
    const ferryNorm = reducedMotion ? 0.48 : ((timeSec * 0.018) % 1.0);
    const fx = CANVAS_W * (0.215 + ferryNorm * 0.57);
    const fy = CANVAS_H * 0.433;
    const ferryGrad = ctx.createRadialGradient(fx, fy, 0.5, fx, fy, 11);
    ferryGrad.addColorStop(0, "rgba(255, 232, 175, 0.95)");
    ferryGrad.addColorStop(0.35, "rgba(240, 175, 95, 0.45)");
    ferryGrad.addColorStop(1, "rgba(240, 175, 95, 0)");
    ctx.fillStyle = ferryGrad;
    ctx.beginPath();
    ctx.arc(fx, fy, 11, 0, Math.PI * 2);
    ctx.fill();
    // Tiny green/red navigation lights + water shimmer
    ctx.fillStyle = "rgba(120, 240, 175, 0.9)";
    ctx.fillRect(fx - 4, fy - 0.5, 2, 1.5);
    ctx.fillStyle = "rgba(255, 235, 190, 0.55)";
    ctx.fillRect(fx - 9, fy + 2.5, 18, 1);
    ctx.restore();

    // 2. Shining Floodlights (subtle volumetric breathing)
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (const spot of FLOODLIGHT_SPOTS) {
      const shimmer = reducedMotion
        ? 0.55
        : 0.48 + 0.28 * Math.sin(timeSec * 1.9 + spot.phase);
      const sx = spot.x * CANVAS_W;
      const sy = spot.y * CANVAS_H;
      const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, spot.r);
      grad.addColorStop(0, `rgba(225, 242, 255, ${0.42 * shimmer})`);
      grad.addColorStop(0.45, `rgba(145, 200, 255, ${0.18 * shimmer})`);
      grad.addColorStop(1, "rgba(145, 200, 255, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, spot.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 3. Crowd Camera Flashes in the South Stand
    if (!reducedMotion) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (const flash of CROWD_FLASHES) {
        const mod = (timeSec + flash.phase) % flash.period;
        if (mod < 0.14) {
          const alpha = Math.sin((mod / 0.14) * Math.PI);
          const cx = flash.x * CANVAS_W;
          const cy = flash.y * CANVAS_H;
          const fg = ctx.createRadialGradient(cx, cy, 0.5, cx, cy, 8);
          fg.addColorStop(0, `rgba(255, 252, 240, ${0.95 * alpha})`);
          fg.addColorStop(1, "rgba(255, 252, 240, 0)");
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.arc(cx, cy, 8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // 4. Touchline LED Perimeter Ad Board (aligned under 啟德 South Stand)
    const ledX = CANVAS_W * 0.145;
    const ledY = CANVAS_H * 0.626;
    const ledW = CANVAS_W * 0.675;
    const ledH = CANVAS_H * 0.0155;

    ctx.save();
    ctx.beginPath();
    ctx.rect(ledX, ledY, ledW, ledH);
    ctx.clip();

    // Deep dark backing + animated emerald/amber/cyan sweep
    const sweepPos = reducedMotion ? 0.35 : (timeSec * 0.12) % 1.0;
    const ledBg = ctx.createLinearGradient(ledX, ledY, ledX + ledW, ledY);
    ledBg.addColorStop(0, "#122620");
    ledBg.addColorStop(Math.max(0.01, sweepPos - 0.18), "#18332a");
    ledBg.addColorStop(sweepPos, "#2c6d4e");
    ledBg.addColorStop(Math.min(0.99, sweepPos + 0.18), "#5a241c");
    ledBg.addColorStop(1, "#122620");
    ctx.fillStyle = ledBg;
    ctx.fillRect(ledX, ledY, ledW, ledH);

    // Scrolling matchday typography
    const tickerText = `${TICKER_SEGMENTS.join("   ◆   ")}   ◆   `;
    ctx.font = "700 8px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textBaseline = "middle";
    const textWidth = Math.max(ctx.measureText(tickerText).width, 260);
    const scrollPx = reducedMotion ? 0 : (timeSec * 42) % textWidth;

    ctx.fillStyle = "#f4efe4";
    for (let x = ledX - scrollPx; x < ledX + ledW + textWidth; x += textWidth) {
      ctx.fillText(tickerText, x, ledY + ledH * 0.54);
    }

    // Top/bottom crisp LED rim highlight
    ctx.fillStyle = "rgba(255, 224, 165, 0.28)";
    ctx.fillRect(ledX, ledY, ledW, 1);
    ctx.restore();

    // Subtle LED light spill onto the top grass touchline
    const spillGrad = ctx.createLinearGradient(0, ledY + ledH, 0, ledY + ledH + 10);
    spillGrad.addColorStop(0, "rgba(75, 190, 130, 0.20)");
    spillGrad.addColorStop(1, "rgba(75, 190, 130, 0)");
    ctx.fillStyle = spillGrad;
    ctx.fillRect(ledX, ledY + ledH, ledW, 10);

    // 5. Subtle stadium center scoreboard pulse
    const sbX = CANVAS_W * 0.392;
    const sbY = CANVAS_H * 0.072;
    const sbW = CANVAS_W * 0.216;
    const sbH = CANVAS_H * 0.156;
    ctx.save();
    ctx.fillStyle = "rgba(12, 16, 22, 0.72)";
    ctx.fillRect(sbX, sbY, sbW, sbH);
    ctx.strokeStyle = "rgba(140, 185, 220, 0.25)";
    ctx.lineWidth = 1;
    ctx.strokeRect(sbX + 2, sbY + 2, sbW - 4, sbH - 4);
    ctx.fillStyle = "rgba(240, 238, 230, 0.78)";
    ctx.font = "700 10px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.fillText("KAI TAK STADIUM", sbX + sbW / 2, sbY + sbH * 0.36);
    ctx.fillStyle = "rgba(104, 211, 155, 0.85)";
    ctx.font = "600 14px ui-monospace, SFMono-Regular, Menlo, monospace";
    const matchMins = reducedMotion ? 67 : (67 + Math.floor(timeSec / 25)) % 90;
    ctx.fillText(`${String(matchMins).padStart(2, "0")}:00`, sbX + sbW / 2, sbY + sbH * 0.62);
    ctx.fillStyle = "rgba(224, 169, 109, 0.72)";
    ctx.font = "600 8px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText("NIGHT MATCHDAY · HONG KONG", sbX + sbW / 2, sbY + sbH * 0.82);
    ctx.restore();

    texture.needsUpdate = true;
  }

  return {
    texture,
    update(timeSec: number, reducedMotion: boolean) {
      if (reducedMotion) {
        if (!staticRendered) {
          drawFrame(0, true);
          staticRendered = true;
        }
        return;
      }
      if (lastDrawSec >= 0 && timeSec - lastDrawSec < 1 / TARGET_FPS) return;
      lastDrawSec = timeSec;
      drawFrame(timeSec, false);
    },
    dispose() {
      texture.dispose();
    },
  };
}

export function createRainGlassMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uReducedMotion: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uReducedMotion;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float rainLayer(vec2 uv, float scale, float speed, float t) {
        vec2 st = uv * vec2(scale, scale * 0.28);
        st.x += st.y * 0.16; // gentle diagonal wind slant
        st.y += t * speed;
        vec2 id = floor(st);
        vec2 gv = fract(st) - 0.5;
        float n = hash21(id);
        if (n < 0.58) return 0.0;
        float xOff = (fract(n * 34.2) - 0.5) * 0.55;
        float streak = smoothstep(0.06, 0.0, abs(gv.x - xOff));
        float tail = smoothstep(0.45, -0.35, gv.y) * smoothstep(-0.5, -0.25, gv.y);
        return streak * tail * fract(n * 17.3);
      }

      void main() {
        float t = mix(uTime, 0.0, uReducedMotion);
        float r1 = rainLayer(vUv, 34.0, 1.45, t);
        float r2 = rainLayer(vUv + vec2(0.37, 0.19), 52.0, 2.05, t);
        float rain = clamp(r1 * 0.7 + r2 * 0.55, 0.0, 1.0);

        // Subtle cool night glass tint + bright rain-streak catchlights
        vec3 baseTint = vec3(0.48, 0.64, 0.82);
        vec3 dropColor = vec3(0.86, 0.93, 1.0);
        vec3 col = mix(baseTint, dropColor, rain);
        float alpha = 0.038 + rain * 0.22;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}
