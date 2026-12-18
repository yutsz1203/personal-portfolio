"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import { FEATURED_SHELF_BOOK_TITLES, jerseys } from "@/content/jerseys";
import {
  computeDesktopOverviewFov,
  getCameraPreset,
  getOverviewStartPreset,
} from "@/lib/study/cameraPresets";
import {
  createLivingStadiumController,
  createRainGlassMaterial,
  type LivingStadiumController,
} from "@/lib/study/stadiumWindow";
import {
  createTacticalBoardController,
  type TacticalFormationId,
} from "@/lib/study/tacticalBoard";
import type { ZoneId } from "@/lib/study/types";

interface StudyCanvasProps {
  activeZone: ZoneId;
  reducedMotion: boolean;
  lampOn: boolean;
  selectedJerseyId: string | null;
  selectedBookTitle: string | null;
  tacticalFormation: TacticalFormationId;
  onSelectZone: (zone: ZoneId) => void;
  onHoverChange: (label: string | null) => void;
  onToggleLamp: () => void;
  onSelectJersey: (id: string) => void;
  onSelectBook: (title: string) => void;
  onContextLost: () => void;
}

const HITBOX_TO_ZONE: Record<string, { zone: ZoneId; label: string }> = {
  Hitbox_Workstation: {
    zone: "workstation",
    label: "Workstation · Projects & Contact",
  },
  Hitbox_Career: {
    zone: "career",
    label: "Tactical Board · Experience & Skills",
  },
  Hitbox_Bookshelf: { zone: "bookshelf", label: "Desk Books · Reading List" },
  Hitbox_Jerseys: { zone: "jerseys", label: "Jersey Wall · About Me" },
};

const TWEEN_DURATION_MS = 850;
const SETTLE_DURATION_MS = 1200;
const MAX_YAW_RAD = THREE.MathUtils.degToRad(1.2);
const MAX_PITCH_RAD = THREE.MathUtils.degToRad(0.6);
const MOBILE_YAW_RAD = THREE.MathUtils.degToRad(1.2);
const MOBILE_PITCH_RAD = THREE.MathUtils.degToRad(0.6);

function easeOutQuint(t: number): number {
  return 1 - Math.pow(1 - t, 5);
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    obj.geometry?.dispose();
    const materials = Array.isArray(obj.material)
      ? obj.material
      : [obj.material];
    for (const mat of materials) {
      if (!mat) continue;
      for (const value of Object.values(mat)) {
        if (value instanceof THREE.Texture) {
          value.dispose();
        }
      }
      mat.dispose();
    }
  });
}

export function StudyCanvas({
  activeZone,
  reducedMotion,
  lampOn,
  selectedJerseyId,
  selectedBookTitle,
  tacticalFormation,
  onSelectZone,
  onHoverChange,
  onToggleLamp,
  onSelectJersey,
  onSelectBook,
  onContextLost,
}: StudyCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  // Keep latest props in refs so the Three.js RAF loop never remounts on state changes
  const activeZoneRef = useRef<ZoneId>(activeZone);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  const lampOnRef = useRef<boolean>(lampOn);
  const selectedJerseyRef = useRef<string | null>(selectedJerseyId);
  const selectedBookRef = useRef<string | null>(selectedBookTitle);
  const tacticalFormationRef = useRef<TacticalFormationId>(tacticalFormation);

  const callbacksRef = useRef({
    onSelectZone,
    onHoverChange,
    onToggleLamp,
    onSelectJersey,
    onSelectBook,
    onContextLost,
  });

  useEffect(() => {
    callbacksRef.current = {
      onSelectZone,
      onHoverChange,
      onToggleLamp,
      onSelectJersey,
      onSelectBook,
      onContextLost,
    };
  }, [
    onSelectZone,
    onHoverChange,
    onToggleLamp,
    onSelectJersey,
    onSelectBook,
    onContextLost,
  ]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    lampOnRef.current = lampOn;
  }, [lampOn]);

  useEffect(() => {
    selectedJerseyRef.current = selectedJerseyId;
  }, [selectedJerseyId]);

  useEffect(() => {
    selectedBookRef.current = selectedBookTitle;
  }, [selectedBookTitle]);

  useEffect(() => {
    tacticalFormationRef.current = tacticalFormation;
  }, [tacticalFormation]);

  // Ref to trigger camera tween from activeZone changes
  const startZoneTweenRef = useRef<((zone: ZoneId) => void) | null>(null);

  useEffect(() => {
    const prevZone = activeZoneRef.current;
    activeZoneRef.current = activeZone;
    if (prevZone !== activeZone && startZoneTweenRef.current) {
      startZoneTweenRef.current(activeZone);
    }
  }, [activeZone]);

  // Detect desktop vs mobile viewport aspect
  useEffect(() => {
    const updateViewport = () => {
      setIsMobileViewport(window.innerWidth < window.innerHeight);
    };
    updateViewport();
    window.addEventListener("resize", updateViewport);
    return () => window.removeEventListener("resize", updateViewport);
  }, []);

  // Main vanilla Three.js lifecycle (mounts once per Hi-Fi session)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;

    const getIsMobile = () =>
      container.clientWidth < container.clientHeight ||
      window.innerWidth < 768;

    let prevMobile = getIsMobile();
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, prevMobile ? 1.5 : 2),
    );
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "none";
    renderer.domElement.dataset.engine = "three.js";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#100e0c");

    // Camera starts at overview start pose (matching poster) unless deep-linked
    const initialZone = activeZoneRef.current;
    const startPreset =
      initialZone === "overview" && !reducedMotionRef.current
        ? getOverviewStartPreset(prevMobile)
        : getCameraPreset(initialZone, prevMobile);

    const initialAspect = width / height;
    const initialFov =
      initialZone === "overview" && !prevMobile
        ? computeDesktopOverviewFov(initialAspect)
        : startPreset.fov;

    const camera = new THREE.PerspectiveCamera(
      initialFov,
      initialAspect,
      0.05,
      50,
    );

    const currentPos = new THREE.Vector3(...startPreset.position);
    const currentTarget = new THREE.Vector3(...startPreset.target);
    let currentFov = initialFov;
    let currentParallaxScale = startPreset.parallaxScale;

    camera.position.copy(currentPos);
    camera.lookAt(currentTarget);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(currentTarget);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.enableRotate = true;
    controls.rotateSpeed = 0.65;
    controls.enableZoom = true;
    controls.zoomSpeed = 0.95;
    controls.enablePan = false;
    controls.minAzimuthAngle = -Math.PI * 0.44;
    controls.maxAzimuthAngle = Math.PI * 0.44;
    controls.minPolarAngle = THREE.MathUtils.degToRad(52);
    controls.maxPolarAngle = THREE.MathUtils.degToRad(104);
    controls.minDistance = 0.32;
    controls.maxDistance = 2.75;
    controls.update();

    let isOrbitDragging = false;
    const handleControlsStart = () => {
      isOrbitDragging = true;
      skipSettleIfActive();
    };
    const handleControlsEnd = () => {
      isOrbitDragging = false;
    };
    controls.addEventListener("start", handleControlsStart);
    controls.addEventListener("end", handleControlsEnd);

    // Restrained fill lights for non-baked dynamic props (books, jerseys, plant, clock, turntable)
    const hemiLight = new THREE.HemisphereLight(0xdcc7ab, 0x261d17, 0.35);
    scene.add(hemiLight);

    const overheadLight = new THREE.PointLight(0xffcfa0, 1.2, 9.5, 1.5);
    overheadLight.position.set(0.0, 2.65, -0.35);
    scene.add(overheadLight);

    const lampLight = new THREE.PointLight(0xffb85c, 1.8, 3.6, 1.8);
    lampLight.position.set(-0.88, 1.08, -1.58);
    scene.add(lampLight);

    const windowLight = new THREE.DirectionalLight(0x8db6ff, 0.65);
    windowLight.position.set(0.0, 2.1, -3.5);
    windowLight.target.position.set(0.0, 0.8, 0.5);
    scene.add(windowLight);
    scene.add(windowLight.target);

    const jerseyFill = new THREE.PointLight(0xffd6a5, 1.0, 5.0, 1.7);
    jerseyFill.position.set(-1.6, 2.25, -0.6);
    scene.add(jerseyFill);

    const bookFill = new THREE.PointLight(0xffd2a0, 1.0, 5.0, 1.7);
    bookFill.position.set(1.5, 2.25, -0.85);
    scene.add(bookFill);

    // Baked Cycles lightmap crossfade (Lamp-ON <-> Lamp-OFF)
    const texLoader = new THREE.TextureLoader();
    let hasRoomOff = false;
    let hasDeskOff = false;
    let lampMixCurrent = lampOnRef.current ? 1.0 : 0.0;

    const roomOffTex = texLoader.load("/scene/room-baked-off.webp", (tex) => {
      tex.flipY = false;
      tex.colorSpace = THREE.SRGBColorSpace;
      hasRoomOff = true;
      if (bakedRoomMat) {
        bakedRoomMat.uniforms.uMapOff.value = tex;
        bakedRoomMat.uniforms.uHasOff.value = 1.0;
      }
    });
    roomOffTex.flipY = false;
    roomOffTex.colorSpace = THREE.SRGBColorSpace;

    const deskOffTex = texLoader.load("/scene/desk-baked-off.webp", (tex) => {
      tex.flipY = false;
      tex.colorSpace = THREE.SRGBColorSpace;
      hasDeskOff = true;
      if (bakedDeskMat) {
        bakedDeskMat.uniforms.uMapOff.value = tex;
        bakedDeskMat.uniforms.uHasOff.value = 1.0;
      }
    });
    deskOffTex.flipY = false;
    deskOffTex.colorSpace = THREE.SRGBColorSpace;

    let bakedRoomMat: THREE.ShaderMaterial | null = null;
    let bakedDeskMat: THREE.ShaderMaterial | null = null;

    function createBakedLightmapMaterial(
      mapOn: THREE.Texture | null,
      mapOff: THREE.Texture,
      hasOff: boolean,
    ): THREE.ShaderMaterial {
      return new THREE.ShaderMaterial({
        toneMapped: false,
        uniforms: {
          uMapOn: { value: mapOn },
          uMapOff: { value: mapOff },
          uHasOff: { value: hasOff ? 1.0 : 0.0 },
          uLampMix: { value: lampMixCurrent },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform sampler2D uMapOn;
          uniform sampler2D uMapOff;
          uniform float uHasOff;
          uniform float uLampMix;
          varying vec2 vUv;

          void main() {
            vec3 onCol = texture2D(uMapOn, vUv).rgb;
            vec3 offCol = mix(onCol * 0.45, texture2D(uMapOff, vUv).rgb, uHasOff);
            vec3 col = mix(offCol, onCol, uLampMix);
            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
          }
        `,
      });
    }

    // Named scene references
    let loadedModel: THREE.Object3D | null = null;
    const zoneHitboxes: THREE.Object3D[] = [];
    const jerseyHitMeshes: { mesh: THREE.Object3D; jerseyId: string }[] = [];
    interface BookEntry {
      obj: THREE.Object3D;
      title: string;
      basePos: THREE.Vector3;
      baseQuat: THREE.Quaternion;
      hoverOffset: number;
      selectProgress: number;
    }
    const bookEntries: BookEntry[] = [];
    const bookHitMeshes: { mesh: THREE.Object3D; entry: BookEntry }[] = [];
    let hoveredBookEntry: BookEntry | null = null;

    let lampHitbox: THREE.Object3D | null = null;
    let lampShadeMesh: THREE.Mesh | null = null;
    let lampGlowPool: THREE.Object3D | null = null;
    let audioHitbox: THREE.Object3D | null = null;
    let audioPlatter: THREE.Object3D | null = null;
    let audioTonearmPivot: THREE.Object3D | null = null;
    let audioLedMesh: THREE.Mesh | null = null;
    let audioPlayingDemo = false;
    let platterSpinSpeed = 0;

    // Living Kai Tak Stadium + Rain Glass + Tactical Board controllers
    let stadiumCtrl: LivingStadiumController | null = null;
    let rainGlassMat: THREE.ShaderMaterial | null = null;
    const tacticalBoardCtrl = createTacticalBoardController();
    let lastFormationApplied: TacticalFormationId | null = null;
    const tacticalPucks: {
      obj: THREE.Object3D;
      baseZ: number;
    }[] = [];

    const bookDisplayPos = new THREE.Vector3(0.64, 0.94, -1.04);
    const bookDisplayQuat = new THREE.Quaternion().multiplyQuaternions(
      new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(0, 1, 0),
        0.22,
      ),
      new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(1, 0, 0),
        1.22,
      ),
    );

    // Hover highlight tracking
    const highlightedMeshes = new Map<
      THREE.Mesh,
      { emissive: THREE.Color; intensity: number }
    >();
    let hoveredMesh: THREE.Mesh | null = null;

    function clearHoverHighlight(): void {
      if (!hoveredMesh) return;
      const saved = highlightedMeshes.get(hoveredMesh);
      const mat = hoveredMesh.material;
      if (saved && mat instanceof THREE.MeshStandardMaterial) {
        mat.emissive.copy(saved.emissive);
        mat.emissiveIntensity = saved.intensity;
      }
      hoveredMesh = null;
    }

    function applyHoverHighlight(mesh: THREE.Mesh | null): void {
      if (hoveredMesh === mesh) return;
      clearHoverHighlight();
      if (!mesh) return;
      const mat = mesh.material;
      if (mat instanceof THREE.MeshStandardMaterial) {
        if (!highlightedMeshes.has(mesh)) {
          highlightedMeshes.set(mesh, {
            emissive: mat.emissive.clone(),
            intensity: mat.emissiveIntensity,
          });
        }
        mat.emissive.set("#d97757");
        mat.emissiveIntensity = 0.28;
        hoveredMesh = mesh;
      }
    }

    // Camera tween state (cancellable mid-flight)
    interface TweenState {
      active: boolean;
      isSettle: boolean;
      startTime: number;
      duration: number;
      fromPos: THREE.Vector3;
      toPos: THREE.Vector3;
      fromTarget: THREE.Vector3;
      toTarget: THREE.Vector3;
      fromFov: number;
      toFov: number;
      fromParallax: number;
      toParallax: number;
    }

    const tween: TweenState = {
      active: false,
      isSettle: false,
      startTime: 0,
      duration: TWEEN_DURATION_MS,
      fromPos: currentPos.clone(),
      toPos: currentPos.clone(),
      fromTarget: currentTarget.clone(),
      toTarget: currentTarget.clone(),
      fromFov: currentFov,
      toFov: currentFov,
      fromParallax: currentParallaxScale,
      toParallax: currentParallaxScale,
    };

    function startTweenToZone(zone: ZoneId, isSettle = false): void {
      const mob = getIsMobile();
      const targetPreset = getCameraPreset(zone, mob);
      const targetFov =
        zone === "overview" && !mob
          ? computeDesktopOverviewFov(camera.aspect)
          : targetPreset.fov;

      if (reducedMotionRef.current) {
        tween.active = false;
        controls.enabled = true;
        currentPos.set(...targetPreset.position);
        currentTarget.set(...targetPreset.target);
        currentFov = targetFov;
        currentParallaxScale = targetPreset.parallaxScale;
        camera.position.copy(currentPos);
        controls.target.copy(currentTarget);
        camera.fov = currentFov;
        camera.updateProjectionMatrix();
        controls.update();
        return;
      }

      tween.active = true;
      tween.isSettle = isSettle;
      tween.startTime = performance.now();
      tween.duration = isSettle ? SETTLE_DURATION_MS : TWEEN_DURATION_MS;
      tween.fromPos.copy(camera.position);
      tween.toPos.set(...targetPreset.position);
      tween.fromTarget.copy(controls.target);
      tween.toTarget.set(...targetPreset.target);
      tween.fromFov = camera.fov;
      tween.toFov = targetFov;
      tween.fromParallax = currentParallaxScale;
      tween.toParallax = targetPreset.parallaxScale;
      controls.enabled = isSettle;
    }

    startZoneTweenRef.current = (zone: ZoneId) => startTweenToZone(zone, false);

    function skipSettleIfActive(): void {
      if (tween.active && tween.isSettle) {
        tween.active = false;
        controls.enabled = true;
      }
    }

    // Load GLB with self-hosted Draco decoder
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath("/draco/");
    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(dracoLoader);

    const glbPath = prevMobile
      ? "/scene/study-mobile.glb"
      : "/scene/study-desktop.glb";

    gltfLoader.load(
      glbPath,
      (gltf) => {
        if (disposed) {
          disposeObject3D(gltf.scene);
          return;
        }
        loadedModel = gltf.scene;
        scene.add(loadedModel);

        // Hide unused jersey slots beyond jerseys.length (Jersey_Slot_05..06)
        for (let i = jerseys.length + 1; i <= 6; i++) {
          const unusedSlot = loadedModel.getObjectByName(
            `Jersey_Slot_${String(i).padStart(2, "0")}`,
          );
          if (unusedSlot) unusedSlot.visible = false;
        }

        // Collect deterministic interactive meshes
        loadedModel.traverse((obj) => {
          const name = obj.name;

          if (name in HITBOX_TO_ZONE) {
            if (obj instanceof THREE.Mesh) {
              obj.material = new THREE.MeshBasicMaterial({
                transparent: true,
                opacity: 0,
                depthWrite: false,
              });
            }
            zoneHitboxes.push(obj);
          }

          if (name === "Lamp_Hitbox") {
            if (obj instanceof THREE.Mesh) {
              obj.material = new THREE.MeshBasicMaterial({
                transparent: true,
                opacity: 0,
                depthWrite: false,
              });
            }
            lampHitbox = obj;
          } else if (name === "Window_Glass" && obj instanceof THREE.Mesh) {
            rainGlassMat = createRainGlassMaterial();
            obj.material = rainGlassMat;
          } else if (name === "Window_Stadium_Plate" && obj instanceof THREE.Mesh) {
            const prevMat = obj.material as THREE.MeshStandardMaterial | undefined;
            stadiumCtrl = createLivingStadiumController(prevMat?.map ?? null);
            stadiumCtrl.update(0, reducedMotionRef.current);
            obj.material = new THREE.MeshBasicMaterial({
              map: stadiumCtrl.texture,
              toneMapped: false,
            });
          } else if (name === "Tactical_Board_Surface" && obj instanceof THREE.Mesh) {
            if (!obj.geometry.attributes.uv && obj.geometry.attributes.position) {
              const posAttr = obj.geometry.attributes.position;
              const uvs = new Float32Array(posAttr.count * 2);
              for (let i = 0; i < posAttr.count; i++) {
                const vx = posAttr.getX(i);
                const vz = posAttr.getZ(i);
                uvs[i * 2] = THREE.MathUtils.clamp((vx + 0.17) / 0.34, 0, 1);
                uvs[i * 2 + 1] = THREE.MathUtils.clamp((vz + 0.115) / 0.23, 0, 1);
              }
              obj.geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
            }
            tacticalBoardCtrl.setFormation(tacticalFormationRef.current, 0);
            tacticalBoardCtrl.update(0, true);
            lastFormationApplied = tacticalFormationRef.current;
            obj.material = new THREE.MeshBasicMaterial({
              map: tacticalBoardCtrl.texture,
              toneMapped: false,
            });
          } else if (name.startsWith("Tactical_Puck_")) {
            const puckNum = Number.parseInt(name.slice(-2), 10);
            if (!Number.isNaN(puckNum) && puckNum >= 1 && puckNum <= 11) {
              tacticalPucks[puckNum - 1] = {
                obj,
                baseZ: obj.position.z,
              };
            }
          } else if (name === "Baked_Room_Shell" && obj instanceof THREE.Mesh) {
            const prevMat = obj.material as THREE.MeshStandardMaterial | undefined;
            const mapOn = prevMat?.emissiveMap ?? prevMat?.map ?? null;
            bakedRoomMat = createBakedLightmapMaterial(mapOn, roomOffTex, hasRoomOff);
            obj.material = bakedRoomMat;
          } else if (name === "Baked_Desk_Furniture" && obj instanceof THREE.Mesh) {
            const prevMat = obj.material as THREE.MeshStandardMaterial | undefined;
            const mapOn = prevMat?.emissiveMap ?? prevMat?.map ?? null;
            bakedDeskMat = createBakedLightmapMaterial(mapOn, deskOffTex, hasDeskOff);
            obj.material = bakedDeskMat;
          } else if (name === "Lamp_Shade" && obj instanceof THREE.Mesh) {
            lampShadeMesh = obj;
          } else if (name === "Lamp_Glow_Pool") {
            obj.visible = false;
            lampGlowPool = obj;
          } else if (name === "Audio_Speaker_Hitbox") {
            if (obj instanceof THREE.Mesh) {
              obj.material = new THREE.MeshBasicMaterial({
                transparent: true,
                opacity: 0,
                depthWrite: false,
              });
            }
            audioHitbox = obj;
          } else if (name === "Audio_Turntable_Platter") {
            audioPlatter = obj;
          } else if (name === "Audio_Tonearm_Pivot") {
            audioTonearmPivot = obj;
          } else if (name === "Audio_Speaker_LED" && obj instanceof THREE.Mesh) {
            audioLedMesh = obj;
          } else if (name.startsWith("Jersey_Canvas_")) {
            const slotNum = Number.parseInt(name.slice(-2), 10);
            const item = jerseys[slotNum - 1];
            if (item) {
              jerseyHitMeshes.push({ mesh: obj, jerseyId: item.id });
            }
          } else if (name.startsWith("Book_Item_")) {
            const bookNum = Number.parseInt(name.slice(-2), 10);
            const title = FEATURED_SHELF_BOOK_TITLES[bookNum - 1];
            if (title) {
              const entry: BookEntry = {
                obj,
                title,
                basePos: obj.position.clone(),
                baseQuat: obj.quaternion.clone(),
                hoverOffset: 0,
                selectProgress: 0,
              };
              bookEntries.push(entry);
              bookHitMeshes.push({ mesh: obj, entry });
              obj.traverse((child) => {
                if (child !== obj && child instanceof THREE.Mesh) {
                  bookHitMeshes.push({ mesh: child, entry });
                }
              });
            }
          }
        });

        // First rendered frame triggers 350ms poster crossfade + 1.2s entry settle
        renderer.render(scene, camera);
        requestAnimationFrame(() => {
          if (disposed) return;
          setSceneReady(true);
          if (activeZoneRef.current === "overview" && !reducedMotionRef.current) {
            startTweenToZone("overview", true);
          }
        });
      },
      undefined,
      (error) => {
        console.error("[StudyCanvas] Failed to load greybox GLB:", error);
      },
    );

    // Pointer parallax & raycasting
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(0, 0);
    let targetParallaxX = 0;
    let targetParallaxY = 0;
    let dampedParallaxX = 0;
    let dampedParallaxY = 0;
    let pointerDownPos: { x: number; y: number } | null = null;
    let lastTouchPos: { x: number; y: number } | null = null;

    function updatePointerNdc(clientX: number, clientY: number): void {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -(((clientY - rect.top) / rect.height) * 2 - 1);
    }

    function getRaycastTargets(): THREE.Object3D[] {
      const targets: THREE.Object3D[] = [];
      const zone = activeZoneRef.current;

      if (zone === "jerseys") {
        for (const j of jerseyHitMeshes) targets.push(j.mesh);
      }
      if (zone === "bookshelf" || zone === "overview") {
        for (const b of bookHitMeshes) targets.push(b.mesh);
      }

      if (lampHitbox) targets.push(lampHitbox);
      if (audioHitbox) targets.push(audioHitbox);
      for (const hb of zoneHitboxes) targets.push(hb);
      return targets;
    }

    function pickHit(clientX: number, clientY: number): {
      kind: "zone" | "lamp" | "audio" | "jersey" | "book" | "none";
      zone?: ZoneId;
      label?: string;
      jerseyId?: string;
      bookTitle?: string;
      bookEntry?: BookEntry;
      mesh?: THREE.Mesh;
    } {
      updatePointerNdc(clientX, clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(getRaycastTargets(), false);
      if (hits.length === 0) return { kind: "none" };

      // Prefer specific interactive props (lamp, turntable, jersey, book) over outer zone hitboxes
      for (const hit of hits) {
        const obj = hit.object;
        if (obj === lampHitbox) {
          return { kind: "lamp", label: "Banker's Lamp · Toggle Light" };
        }
        if (obj === audioHitbox) {
          return { kind: "audio", label: "Turntable · Toggle Vinyl Spin" };
        }
        const jerseyMatch = jerseyHitMeshes.find((j) => j.mesh === obj);
        if (jerseyMatch) {
          const jersey = jerseys.find((j) => j.id === jerseyMatch.jerseyId);
          return {
            kind: "jersey",
            jerseyId: jerseyMatch.jerseyId,
            label: jersey ? `${jersey.clubOrTeam} · ${jersey.kitName}` : "Jersey",
            mesh: obj instanceof THREE.Mesh ? obj : undefined,
          };
        }
        const bookMatch = bookHitMeshes.find((b) => b.mesh === obj);
        if (bookMatch) {
          return {
            kind: "book",
            bookTitle: bookMatch.entry.title,
            bookEntry: bookMatch.entry,
            label: `Book · ${bookMatch.entry.title}`,
            mesh:
              bookMatch.entry.obj instanceof THREE.Mesh
                ? bookMatch.entry.obj
                : undefined,
          };
        }
      }

      for (const hit of hits) {
        const zoneInfo = HITBOX_TO_ZONE[hit.object.name];
        if (zoneInfo) {
          return { kind: "zone", zone: zoneInfo.zone, label: zoneInfo.label };
        }
      }

      return { kind: "none" };
    }

    function handlePointerMove(e: PointerEvent): void {
      if (e.pointerType === "touch") {
        if (lastTouchPos && !reducedMotionRef.current) {
          const dx = (e.clientX - lastTouchPos.x) / Math.max(window.innerWidth, 1);
          const dy = (e.clientY - lastTouchPos.y) / Math.max(window.innerHeight, 1);
          targetParallaxX = THREE.MathUtils.clamp(targetParallaxX + dx * 2.2, -1, 1);
          targetParallaxY = THREE.MathUtils.clamp(targetParallaxY + dy * 2.2, -1, 1);
          lastTouchPos = { x: e.clientX, y: e.clientY };
        }
        return;
      }

      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0 && !reducedMotionRef.current) {
        targetParallaxX = THREE.MathUtils.clamp(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -1,
          1,
        );
        targetParallaxY = THREE.MathUtils.clamp(
          ((e.clientY - rect.top) / rect.height) * 2 - 1,
          -1,
          1,
        );
      }

      if (pointerDownPos && isOrbitDragging) {
        renderer.domElement.style.cursor = "grabbing";
        return;
      }

      const hit = pickHit(e.clientX, e.clientY);
      if (hit.kind === "none") {
        renderer.domElement.style.cursor = "grab";
        callbacksRef.current.onHoverChange(null);
        applyHoverHighlight(null);
        hoveredBookEntry = null;
      } else {
        renderer.domElement.style.cursor = "pointer";
        callbacksRef.current.onHoverChange(hit.label ?? null);
        applyHoverHighlight(hit.mesh ?? null);
        hoveredBookEntry = hit.bookEntry ?? null;
      }
    }

    function handlePointerDown(e: PointerEvent): void {
      skipSettleIfActive();
      pointerDownPos = { x: e.clientX, y: e.clientY };
      if (e.pointerType === "touch") {
        lastTouchPos = { x: e.clientX, y: e.clientY };
      }
    }

    function handlePointerUp(e: PointerEvent): void {
      lastTouchPos = null;
      if (!pointerDownPos) return;
      const dist = Math.hypot(
        e.clientX - pointerDownPos.x,
        e.clientY - pointerDownPos.y,
      );
      pointerDownPos = null;
      if (dist > 8) return; // Dragged rather than clicked

      const hit = pickHit(e.clientX, e.clientY);
      if (hit.kind === "lamp") {
        callbacksRef.current.onToggleLamp();
        return;
      }
      if (hit.kind === "audio") {
        audioPlayingDemo = !audioPlayingDemo;
        return;
      }
      if (hit.kind === "jersey" && hit.jerseyId) {
        callbacksRef.current.onSelectJersey(hit.jerseyId);
        return;
      }
      if (hit.kind === "book" && hit.bookTitle) {
        callbacksRef.current.onSelectBook(hit.bookTitle);
        return;
      }
      if (hit.kind === "zone" && hit.zone) {
        callbacksRef.current.onSelectZone(hit.zone);
        return;
      }

      // Click outside active zone returns to overview
      if (activeZoneRef.current !== "overview") {
        callbacksRef.current.onSelectZone("overview");
      }
    }

    function handleWheel(): void {
      skipSettleIfActive();
    }

    function handleKeyDown(e: KeyboardEvent): void {
      skipSettleIfActive();
      if (e.key === "Escape") {
        e.preventDefault();
        if (activeZoneRef.current !== "overview") {
          callbacksRef.current.onSelectZone("overview");
        } else {
          startTweenToZone("overview", false);
        }
      }
    }

    function handleContextLostEvent(e: Event): void {
      e.preventDefault();
      setContextLost(true);
      callbacksRef.current.onContextLost();
    }

    // Debounced resize handler
    let resizeTimer: number | null = null;
    function handleResize(): void {
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (disposed || !container) return;
        const w = Math.max(container.clientWidth, 1);
        const h = Math.max(container.clientHeight, 1);
        const mob = getIsMobile();
        renderer.setPixelRatio(
          Math.min(window.devicePixelRatio || 1, mob ? 1.5 : 2),
        );
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        if (mob !== prevMobile) {
          prevMobile = mob;
          startTweenToZone(activeZoneRef.current, false);
        } else if (
          activeZoneRef.current === "overview" &&
          !mob &&
          !tween.active
        ) {
          camera.fov = computeDesktopOverviewFov(camera.aspect);
          camera.updateProjectionMatrix();
        } else {
          camera.updateProjectionMatrix();
        }
      }, 120);
    }

    renderer.domElement.addEventListener("pointermove", handlePointerMove);
    renderer.domElement.addEventListener("pointerdown", handlePointerDown);
    renderer.domElement.addEventListener("pointerup", handlePointerUp);
    renderer.domElement.addEventListener("wheel", handleWheel, { passive: true });
    renderer.domElement.addEventListener(
      "webglcontextlost",
      handleContextLostEvent,
    );
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);

    // Animation loop (paused when tab is hidden)
    const offsetVec = new THREE.Vector3();
    const rightVec = new THREE.Vector3();
    const upVec = new THREE.Vector3();
    const worldUp = new THREE.Vector3(0, 1, 0);
    const parallaxTarget = new THREE.Vector3();

    function animate(now: number): void {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      if (document.hidden) return;

      const isMob = getIsMobile();
      const isReduced = reducedMotionRef.current;

      // Update camera tween OR OrbitControls
      if (tween.active) {
        const elapsed = now - tween.startTime;
        const rawT = Math.min(elapsed / tween.duration, 1);
        const eased = tween.isSettle
          ? easeOutCubic(rawT)
          : easeOutQuint(rawT);

        currentPos.lerpVectors(tween.fromPos, tween.toPos, eased);
        currentTarget.lerpVectors(tween.fromTarget, tween.toTarget, eased);
        currentFov = THREE.MathUtils.lerp(tween.fromFov, tween.toFov, eased);
        currentParallaxScale = THREE.MathUtils.lerp(
          tween.fromParallax,
          tween.toParallax,
          eased,
        );

        camera.position.copy(currentPos);
        controls.target.copy(currentTarget);
        camera.fov = currentFov;
        camera.updateProjectionMatrix();
        camera.lookAt(currentTarget);

        if (rawT >= 1) {
          tween.active = false;
          controls.enabled = true;
          controls.update();
        }
      } else {
        controls.update();

        // Room-interior collision clamping (never clip walls, ceiling, floor, or desk)
        camera.position.x = THREE.MathUtils.clamp(camera.position.x, -1.82, 1.82);
        camera.position.z = THREE.MathUtils.clamp(camera.position.z, -1.95, 1.45);
        const minY =
          camera.position.z < -0.9 && Math.abs(camera.position.x) < 1.32
            ? 0.86
            : 0.55;
        camera.position.y = THREE.MathUtils.clamp(camera.position.y, minY, 2.55);

        // Non-fighting subtle pointer parallax when not actively dragging OrbitControls
        if (isReduced) {
          dampedParallaxX = 0;
          dampedParallaxY = 0;
        } else {
          dampedParallaxX += (targetParallaxX - dampedParallaxX) * 0.07;
          dampedParallaxY += (targetParallaxY - dampedParallaxY) * 0.07;
        }

        if (!isOrbitDragging && !isReduced) {
          const maxYaw =
            (isMob ? MOBILE_YAW_RAD : MAX_YAW_RAD) * currentParallaxScale;
          const maxPitch =
            (isMob ? MOBILE_PITCH_RAD : MAX_PITCH_RAD) * currentParallaxScale;

          offsetVec.subVectors(controls.target, camera.position);
          const dist = offsetVec.length();
          if (dist > 0.001) {
            const forward = offsetVec.clone().normalize();
            rightVec.crossVectors(forward, worldUp).normalize();
            upVec.crossVectors(rightVec, forward).normalize();

            parallaxTarget.copy(controls.target);
            parallaxTarget.addScaledVector(
              rightVec,
              Math.tan(dampedParallaxX * maxYaw) * dist,
            );
            parallaxTarget.addScaledVector(
              upVec,
              Math.tan(-dampedParallaxY * maxPitch) * dist,
            );
            camera.lookAt(parallaxTarget);
          } else {
            camera.lookAt(controls.target);
          }
        } else {
          camera.lookAt(controls.target);
        }
      }

      // Lamp state sync (smoothly crossfades Cycles baked Lamp-ON / Lamp-OFF shadows)
      const lampMixTarget = lampOnRef.current ? 1.0 : 0.0;
      lampMixCurrent += (lampMixTarget - lampMixCurrent) * 0.14;
      if (bakedRoomMat) bakedRoomMat.uniforms.uLampMix.value = lampMixCurrent;
      if (bakedDeskMat) bakedDeskMat.uniforms.uLampMix.value = lampMixCurrent;
      lampLight.intensity = 1.8 * lampMixCurrent;
      if (lampGlowPool) lampGlowPool.visible = false;
      if (lampShadeMesh && lampShadeMesh.material instanceof THREE.MeshStandardMaterial) {
        lampShadeMesh.material.emissiveIntensity = lampOnRef.current ? 0.25 : 0.04;
      }

      const nowSec = now * 0.001;

      // Living Kai Tak Stadium plate + Rain Glass shader
      if (stadiumCtrl) {
        stadiumCtrl.update(nowSec, isReduced);
      }
      if (rainGlassMat) {
        rainGlassMat.uniforms.uTime.value = nowSec;
        rainGlassMat.uniforms.uReducedMotion.value = isReduced ? 1 : 0;
      }

      // Tabletop Tactical Board formation + magnetic puck glide
      const desiredFormation = tacticalFormationRef.current;
      if (desiredFormation !== lastFormationApplied) {
        tacticalBoardCtrl.setFormation(desiredFormation, nowSec);
        lastFormationApplied = desiredFormation;
      }
      tacticalBoardCtrl.update(nowSec, isReduced);
      const puckTargets = tacticalBoardCtrl.getPuckTargets(desiredFormation);
      const puckLerp = isReduced ? 1 : 0.14;
      for (let i = 0; i < tacticalPucks.length; i++) {
        const puck = tacticalPucks[i];
        const target = puckTargets[i];
        if (!puck || !target) continue;
        puck.obj.position.x += (target.x - puck.obj.position.x) * puckLerp;
        puck.obj.position.y += (target.y - puck.obj.position.y) * puckLerp;
        const targetZ = target.active ? puck.baseZ + 0.003 : puck.baseZ;
        puck.obj.position.z += (targetZ - puck.obj.position.z) * puckLerp;
      }

      // Desk Book Stacks: hover slide-out + selected book stand-up pose
      const activeBookTitle = selectedBookRef.current;
      const bookLerp = isReduced ? 1 : 0.14;
      for (const entry of bookEntries) {
        const isSelected = activeBookTitle === entry.title;
        const isHovered = hoveredBookEntry === entry && !isSelected;

        const targetHover = isHovered ? 1 : 0;
        const targetSelect = isSelected ? 1 : 0;
        entry.hoverOffset += (targetHover - entry.hoverOffset) * bookLerp;
        entry.selectProgress += (targetSelect - entry.selectProgress) * bookLerp;

        const hoverX = entry.basePos.x + entry.hoverOffset * 0.012;
        const hoverY = entry.basePos.y + entry.hoverOffset * 0.008;
        const hoverZ = entry.basePos.z + entry.hoverOffset * 0.048;

        entry.obj.position.set(
          THREE.MathUtils.lerp(hoverX, bookDisplayPos.x, entry.selectProgress),
          THREE.MathUtils.lerp(hoverY, bookDisplayPos.y, entry.selectProgress),
          THREE.MathUtils.lerp(hoverZ, bookDisplayPos.z, entry.selectProgress),
        );
        entry.obj.quaternion.slerpQuaternions(
          entry.baseQuat,
          bookDisplayQuat,
          entry.selectProgress,
        );
      }

      // Turntable tonearm drop + eased platter inertia
      const targetSpeed = audioPlayingDemo && !isReduced ? 0.018 : 0.0;
      platterSpinSpeed += (targetSpeed - platterSpinSpeed) * 0.08;
      if (audioPlatter && platterSpinSpeed > 0.0002) {
        audioPlatter.rotation.y += platterSpinSpeed;
      }
      if (audioTonearmPivot) {
        const targetArmAngle = audioPlayingDemo ? -0.30 : 0.0;
        const armLerp = isReduced ? 1 : 0.12;
        audioTonearmPivot.rotation.y +=
          (targetArmAngle - audioTonearmPivot.rotation.y) * armLerp;
      }
      if (audioLedMesh && audioLedMesh.material instanceof THREE.MeshStandardMaterial) {
        audioLedMesh.material.emissiveIntensity = audioPlayingDemo
          ? 1.8 + Math.sin(now * 0.006) * 0.6
          : 0.4;
      }

      renderer.render(scene, camera);
    }

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      startZoneTweenRef.current = null;

      renderer.domElement.removeEventListener("pointermove", handlePointerMove);
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      renderer.domElement.removeEventListener("pointerup", handlePointerUp);
      renderer.domElement.removeEventListener("wheel", handleWheel);
      renderer.domElement.removeEventListener(
        "webglcontextlost",
        handleContextLostEvent,
      );
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);

      clearHoverHighlight();
      controls.removeEventListener("start", handleControlsStart);
      controls.removeEventListener("end", handleControlsEnd);
      controls.dispose();
      stadiumCtrl?.dispose();
      tacticalBoardCtrl.dispose();
      rainGlassMat?.dispose();
      roomOffTex.dispose();
      deskOffTex.dispose();
      bakedRoomMat?.dispose();
      bakedDeskMat?.dispose();
      if (loadedModel) {
        scene.remove(loadedModel);
        disposeObject3D(loadedModel);
      }
      dracoLoader.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const posterSrc = isMobileViewport
    ? "/scene/poster-mobile.webp"
    : "/scene/poster-desktop.webp";

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#100e0c]">
      {/* Live WebGL Container */}
      <div ref={containerRef} className="absolute inset-0 h-full w-full" />

      {/* Camera-matched instant poster with 350ms crossfade (no blocking splash screen) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={posterSrc}
        alt=""
        aria-hidden
        className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-350 ${
          sceneReady && !contextLost ? "opacity-0" : "opacity-100"
        }`}
      />
    </div>
  );
}
