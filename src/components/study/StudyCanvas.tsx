"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import { books } from "@/content/books";
import { FEATURED_SHELF_BOOK_TITLES, jerseys, SCARVES } from "@/content/jerseys";
import { studyAudioManager } from "@/lib/study/audioManager";
import {
  computeDesktopOverviewFov,
  getCameraPreset,
  getOverviewStartPreset,
} from "@/lib/study/cameraPresets";
import {
  createBestXIBoardController,
  createLeftWallTextures,
  createTicketPinboardController,
} from "@/lib/study/collectionsProps";
import {
  createMacBookScoutingController,
} from "@/lib/study/macbookCanvas";
import { createCommentaryRadioController } from "@/lib/study/radioController";
import { createSquadSheetController } from "@/lib/study/squadSheetCanvas";
import {
  createLivingStadiumController,
  createRainGlassMaterial,
  type LivingStadiumController,
} from "@/lib/study/stadiumWindow";
import { createTradingMonitorsController } from "@/lib/study/tradingMonitors";
import type {
  MacBookTab,
  StudyCanvasApi,
  StudyCaptionState,
  ZoneId,
} from "@/lib/study/types";

interface StudyCanvasProps {
  activeZone: ZoneId;
  reducedMotion: boolean;
  lampOn: boolean;
  aboutTab: MacBookTab;
  selectedJerseyId: string | null;
  selectedBookTitle: string | null;
  onSelectZone: (zone: ZoneId) => void;
  onHoverChange: (label: string | null) => void;
  onToggleLamp: () => void;
  onSelectJersey: (id: string) => void;
  onSelectBook: (title: string) => void;
  onAboutTabChange: (tab: MacBookTab) => void;
  onProjectChange: (slug: string | null) => void;
  onBestXIPresetChange: (index: number) => void;
  onCaptionChange: (caption: StudyCaptionState | null) => void;
  onRegisterApi: (api: StudyCanvasApi | null) => void;
  onContextLost: () => void;
}

const HITBOX_TO_ZONE: Record<string, { zone: ZoneId; label: string }> = {
  Hitbox_About_MacBook: {
    zone: "about",
    label: "MacBook · Scouting Profile",
  },
  Hitbox_Projects_Desk: {
    zone: "projects",
    label: "Trading Desk · Projects & Odds",
  },
  Hitbox_Skills_Clipboard: {
    zone: "skills",
    label: "Squad Sheet · Skills",
  },
  Hitbox_Books_Stack: {
    zone: "books",
    label: "Desk Books · Reading List",
  },
  Hitbox_Collections_LeftWall: {
    zone: "collections-jerseys",
    label: "Jerseys & Scarves",
  },
  Hitbox_Collections_Tickets: {
    zone: "collections-tickets",
    label: "Match Ticket Pinboard",
  },
  Hitbox_Collections_BestXI: {
    zone: "collections-bestxi",
    label: "My Best XI · Tactical Board",
  },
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

function ensurePlanarUVs(
  geometry: THREE.BufferGeometry,
  mode: "xz-plane" | "xy-box" | "zy-box",
): void {
  const posAttr = geometry.attributes.position;
  if (!posAttr) return;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  const spanX = Math.max(maxX - minX, 1e-5);
  const spanY = Math.max(maxY - minY, 1e-5);
  const spanZ = Math.max(maxZ - minZ, 1e-5);
  const uvs = new Float32Array(posAttr.count * 2);

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    if (mode === "xz-plane") {
      uvs[i * 2] = (x - minX) / spanX;
      uvs[i * 2 + 1] = (z - minZ) / spanZ;
    } else if (mode === "xy-box") {
      uvs[i * 2] = (x - minX) / spanX;
      uvs[i * 2 + 1] = (maxY - y) / spanY;
    } else {
      // zy-box: Scarf facing +X on Left Wall (left = +Z, right = -Z)
      uvs[i * 2] = (maxZ - z) / spanZ;
      uvs[i * 2 + 1] = (maxY - y) / spanY;
    }
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
}

function buildBookCaption(title: string): StudyCaptionState {
  const found = books.find((b) => b.title === title);
  return {
    eyebrow: "READING STACK",
    title,
    subtitle: found
      ? `${found.author} · ${found.genres.slice(0, 2).join(" / ")}`
      : undefined,
    body: found?.note || "Curated volume from the desk reading stack.",
    linkLabel: "ALL BOOKS (/books) ↗",
    linkHref: "/books",
  };
}

export function StudyCanvas({
  activeZone,
  reducedMotion,
  lampOn,
  aboutTab,
  selectedJerseyId,
  selectedBookTitle,
  onSelectZone,
  onHoverChange,
  onToggleLamp,
  onSelectJersey,
  onSelectBook,
  onAboutTabChange,
  onProjectChange,
  onBestXIPresetChange,
  onCaptionChange,
  onRegisterApi,
  onContextLost,
}: StudyCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const activeZoneRef = useRef<ZoneId>(activeZone);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  const lampOnRef = useRef<boolean>(lampOn);
  const aboutTabRef = useRef<MacBookTab>(aboutTab);
  const selectedJerseyRef = useRef<string | null>(selectedJerseyId);
  const selectedBookRef = useRef<string | null>(selectedBookTitle);
  const macbookTabSyncRef = useRef<((tab: MacBookTab) => void) | null>(null);

  const callbacksRef = useRef({
    onSelectZone,
    onHoverChange,
    onToggleLamp,
    onSelectJersey,
    onSelectBook,
    onAboutTabChange,
    onProjectChange,
    onBestXIPresetChange,
    onCaptionChange,
    onRegisterApi,
    onContextLost,
  });

  useEffect(() => {
    callbacksRef.current = {
      onSelectZone,
      onHoverChange,
      onToggleLamp,
      onSelectJersey,
      onSelectBook,
      onAboutTabChange,
      onProjectChange,
      onBestXIPresetChange,
      onCaptionChange,
      onRegisterApi,
      onContextLost,
    };
  }, [
    onSelectZone,
    onHoverChange,
    onToggleLamp,
    onSelectJersey,
    onSelectBook,
    onAboutTabChange,
    onProjectChange,
    onBestXIPresetChange,
    onCaptionChange,
    onRegisterApi,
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
    aboutTabRef.current = aboutTab;
    if (macbookTabSyncRef.current) {
      macbookTabSyncRef.current(aboutTab);
    }
  }, [aboutTab]);

  const startZoneTweenRef = useRef<((zone: ZoneId) => void) | null>(null);

  useEffect(() => {
    const prevZone = activeZoneRef.current;
    activeZoneRef.current = activeZone;
    if (prevZone !== activeZone && startZoneTweenRef.current) {
      startZoneTweenRef.current(activeZone);
    }
  }, [activeZone]);

  useEffect(() => {
    const updateViewport = () => {
      setIsMobileViewport(window.innerWidth < window.innerHeight);
    };
    updateViewport();
    window.addEventListener("resize", updateViewport);
    return () => window.removeEventListener("resize", updateViewport);
  }, []);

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
      powerPreference: "high-performance",
      alpha: false,
    });
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, prevMobile ? 1.5 : 2),
    );
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.touchAction = "none";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c0b0a);

    const startPreset = getOverviewStartPreset(prevMobile);
    const startFov =
      !prevMobile && activeZoneRef.current === "overview"
        ? computeDesktopOverviewFov(width / height)
        : startPreset.fov;

    const camera = new THREE.PerspectiveCamera(
      startFov,
      width / height,
      0.08,
      40,
    );
    const currentPos = new THREE.Vector3(...startPreset.position);
    const currentTarget = new THREE.Vector3(...startPreset.target);
    let currentFov = startFov;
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
    controls.minAzimuthAngle = -Math.PI * 0.65;
    controls.maxAzimuthAngle = Math.PI * 0.65;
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

    // Restrained fill lights for non-baked dynamic props
    const hemiLight = new THREE.HemisphereLight(0xdcc7ab, 0x261d17, 0.38);
    scene.add(hemiLight);

    const overheadLight = new THREE.PointLight(0xffcfa0, 1.2, 9.5, 1.5);
    overheadLight.position.set(0.0, 2.65, -0.35);
    scene.add(overheadLight);

    const lampLight = new THREE.PointLight(0xffb85c, 1.8, 3.6, 1.8);
    lampLight.position.set(-0.88, 1.08, -1.62);
    scene.add(lampLight);

    const windowLight = new THREE.DirectionalLight(0x8db6ff, 0.65);
    windowLight.position.set(0.0, 2.1, -3.5);
    windowLight.target.position.set(0.0, 0.8, 0.5);
    scene.add(windowLight);
    scene.add(windowLight.target);

    const jerseyFill = new THREE.PointLight(0xffd6a5, 1.0, 5.5, 1.6);
    jerseyFill.position.set(-1.3, 2.15, -0.5);
    scene.add(jerseyFill);

    const rightWallFill = new THREE.PointLight(0xffd2a0, 1.05, 5.5, 1.6);
    rightWallFill.position.set(1.25, 2.15, -0.55);
    scene.add(rightWallFill);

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

    // Diegetic V2 Controllers
    const macbookCtrl = createMacBookScoutingController({
      onNavigateZone: (z) => callbacksRef.current.onSelectZone(z),
      onToggleLamp: () => callbacksRef.current.onToggleLamp(),
      onToggleRadio: () => studyAudioManager.toggle(),
      onCycleStation: () => studyAudioManager.cycleStation(),
    });
    macbookCtrl.setTab(aboutTabRef.current);
    macbookTabSyncRef.current = (t) => macbookCtrl.setTab(t);

    const tradingCtrl = createTradingMonitorsController();
    const squadCtrl = createSquadSheetController((slug) => {
      tradingCtrl.selectByProjectSlug(slug);
      callbacksRef.current.onProjectChange(slug);
      callbacksRef.current.onSelectZone("projects");
    });
    const ticketCtrl = createTicketPinboardController();
    const bestXICtrl = createBestXIBoardController();
    const leftWallTextures = createLeftWallTextures();
    const radioCtrl = createCommentaryRadioController();

    function syncSelectedProject(): void {
      const idx = tradingCtrl.getSelectedIndex();
      callbacksRef.current.onProjectChange(
        idx !== null ? (tradingCtrl.programmeProjects[idx]?.slug ?? null) : null,
      );
    }

    const unsubAudio = studyAudioManager.subscribe((st) => {
      radioCtrl.syncAudioState(st);
    });

    // Named scene references
    let loadedModel: THREE.Object3D | null = null;
    const zoneHitboxes: THREE.Object3D[] = [];
    const jerseyHitMeshes: { mesh: THREE.Object3D; jerseyId: string }[] = [];
    const scarfHitMeshes: { mesh: THREE.Object3D; scarfIdx: number }[] = [];
    const ticketHitMeshes: { mesh: THREE.Object3D; ticketIdx: number }[] = [];
    const magnetHitMeshes: { mesh: THREE.Object3D; playerIdx: number }[] = [];
    const programmeHitMeshes: { mesh: THREE.Object3D; idx: number }[] = [];

    let screenMacBookMesh: THREE.Mesh | null = null;
    let screenUltrawideMesh: THREE.Mesh | null = null;
    let screenVerticalMesh: THREE.Mesh | null = null;
    let squadPaperMesh: THREE.Mesh | null = null;
    let bestXIPitchMesh: THREE.Mesh | null = null;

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
    let audioDialMesh: THREE.Mesh | null = null;
    let audioKnobObj: THREE.Object3D | null = null;

    let stadiumCtrl: LivingStadiumController | null = null;
    let rainGlassMat: THREE.ShaderMaterial | null = null;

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

    // Track active collection selection for keyboard cycling
    let collectionGalleryIdx = 0;

    function emitJerseyCaption(id: string): void {
      const j = jerseys.find((item) => item.id === id);
      if (!j) return;
      callbacksRef.current.onCaptionChange({
        eyebrow:
          j.wallLocation === "window"
            ? "WINDOW FLANK KIT"
            : "LEFT GALLERY KIT",
        title: `${j.clubOrTeam} — ${j.kitName}`,
        subtitle: j.season,
        body: j.note,
      });
    }

    function emitScarfCaption(idx: number): void {
      const s = SCARVES[idx];
      if (!s) return;
      callbacksRef.current.onCaptionChange({
        eyebrow: "MATCHDAY SCARF",
        title: `${s.clubOrTeam} — ${s.label}`,
        body: s.note,
      });
    }

    function emitTicketCaption(idx: number): void {
      ticketCtrl.selectTicket(idx);
      const t = ticketCtrl.getSelectedTicket();
      if (!t) return;
      callbacksRef.current.onCaptionChange({
        eyebrow: `${t.competition.toUpperCase()} · ${t.dateLabel}`,
        title: t.matchTitle,
        subtitle: `${t.stadium} (${t.location}) · ${t.seatLabel}`,
        body: t.note,
      });
    }

    function emitBestXICaption(): void {
      const preset = bestXICtrl.getPreset();
      const pIdx = bestXICtrl.getSelectedPlayerIndex() ?? 0;
      const pl = preset.players[pIdx] ?? preset.players[0];
      callbacksRef.current.onCaptionChange({
        eyebrow: `${preset.label} · ${preset.formation}`,
        title: `#${pl.number} ${pl.fullName} (${pl.position})`,
        subtitle: pl.clubOrEra,
        body: pl.note,
      });
    }

    function cycleBooksBy(dir: -1 | 1): void {
      const curIdx = selectedBookRef.current
        ? FEATURED_SHELF_BOOK_TITLES.indexOf(selectedBookRef.current)
        : -1;
      const nextIdx =
        (curIdx + dir + FEATURED_SHELF_BOOK_TITLES.length) %
        FEATURED_SHELF_BOOK_TITLES.length;
      const nextTitle = FEATURED_SHELF_BOOK_TITLES[nextIdx];
      callbacksRef.current.onSelectBook(nextTitle);
      callbacksRef.current.onCaptionChange(buildBookCaption(nextTitle));
    }

    function cycleGalleryBy(dir: -1 | 1): void {
      const total = jerseys.length + SCARVES.length;
      collectionGalleryIdx =
        (collectionGalleryIdx + dir + total) % total;
      if (collectionGalleryIdx < jerseys.length) {
        const j = jerseys[collectionGalleryIdx];
        callbacksRef.current.onSelectJersey(j.id);
        emitJerseyCaption(j.id);
      } else {
        emitScarfCaption(collectionGalleryIdx - jerseys.length);
      }
    }

    callbacksRef.current.onRegisterApi({
      setAboutTab: (tab) => {
        macbookCtrl.setTab(tab);
        callbacksRef.current.onAboutTabChange(tab);
      },
      selectProject: (slug) => {
        if (slug === null) {
          tradingCtrl.selectProgramme(null);
        } else {
          tradingCtrl.selectByProjectSlug(slug);
        }
        syncSelectedProject();
      },
      setSkillCategory: (index) => {
        squadCtrl.setCategoryFilter(index);
      },
      selectBook: (title) => {
        callbacksRef.current.onSelectBook(title);
        callbacksRef.current.onCaptionChange(buildBookCaption(title));
      },
      cycleBook: cycleBooksBy,
      selectJersey: (id) => {
        callbacksRef.current.onSelectJersey(id);
        emitJerseyCaption(id);
      },
      cycleJerseyGallery: cycleGalleryBy,
      selectTicket: (index) => {
        emitTicketCaption(index);
      },
      cycleTicket: (dir) => {
        ticketCtrl.cycleTicket(dir);
        const tk = ticketCtrl.getSelectedTicket();
        if (tk) {
          callbacksRef.current.onCaptionChange({
            eyebrow: `${tk.competition.toUpperCase()} · ${tk.dateLabel}`,
            title: tk.matchTitle,
            subtitle: `${tk.stadium} (${tk.location}) · ${tk.seatLabel}`,
            body: tk.note,
          });
        }
      },
      setBestXIPreset: (index) => {
        bestXICtrl.setPresetIndex(index);
        callbacksRef.current.onBestXIPresetChange(index);
        emitBestXICaption();
      },
      selectBestXIPlayer: (index) => {
        bestXICtrl.selectPlayer(index);
        emitBestXICaption();
      },
      cycleBestXIPlayer: (dir) => {
        bestXICtrl.cyclePlayer(dir);
        emitBestXICaption();
      },
    });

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

      if (zone === "overview" || zone === "about" || zone === "projects" || zone === "skills") {
        callbacksRef.current.onCaptionChange(null);
      } else if (zone === "books") {
        const cur = selectedBookRef.current ?? FEATURED_SHELF_BOOK_TITLES[0];
        if (!selectedBookRef.current) callbacksRef.current.onSelectBook(cur);
        callbacksRef.current.onCaptionChange(buildBookCaption(cur));
      } else if (zone === "collections-jerseys") {
        const cur = selectedJerseyRef.current ?? jerseys[0].id;
        emitJerseyCaption(cur);
      } else if (zone === "collections-tickets") {
        emitTicketCaption(0);
      } else if (zone === "collections-bestxi") {
        if (bestXICtrl.getSelectedPlayerIndex() === null) {
          bestXICtrl.selectPlayer(0);
        }
        emitBestXICaption();
      }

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
          } else if (name === "Screen_MacBook" && obj instanceof THREE.Mesh) {
            screenMacBookMesh = obj;
            obj.material = new THREE.MeshBasicMaterial({
              map: macbookCtrl.texture,
              toneMapped: false,
            });
          } else if (name === "Screen_Ultrawide" && obj instanceof THREE.Mesh) {
            screenUltrawideMesh = obj;
            obj.material = new THREE.MeshBasicMaterial({
              map: tradingCtrl.ultrawideTexture,
              toneMapped: false,
            });
          } else if (name === "Screen_Vertical" && obj instanceof THREE.Mesh) {
            screenVerticalMesh = obj;
            obj.material = new THREE.MeshBasicMaterial({
              map: tradingCtrl.verticalTexture,
              toneMapped: false,
            });
          } else if (name.startsWith("Programme_Item_")) {
            const idx = Number.parseInt(name.slice(-2), 10) - 1;
            if (!Number.isNaN(idx) && idx >= 0 && idx < 6) {
              if (obj instanceof THREE.Mesh) {
                ensurePlanarUVs(obj.geometry, "xy-box");
              }
              tradingCtrl.registerProgrammeMesh(idx, obj);
              programmeHitMeshes.push({ mesh: obj, idx });
            }
          } else if (name === "SquadSheet_Paper" && obj instanceof THREE.Mesh) {
            ensurePlanarUVs(obj.geometry, "xz-plane");
            squadPaperMesh = obj;
            obj.material = new THREE.MeshBasicMaterial({
              map: squadCtrl.texture,
              toneMapped: false,
            });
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
          } else if (name === "Audio_Radio_Hitbox") {
            if (obj instanceof THREE.Mesh) {
              obj.material = new THREE.MeshBasicMaterial({
                transparent: true,
                opacity: 0,
                depthWrite: false,
              });
            }
            audioHitbox = obj;
          } else if (name === "Audio_Radio_Dial" && obj instanceof THREE.Mesh) {
            ensurePlanarUVs(obj.geometry, "xz-plane");
            audioDialMesh = obj;
            radioCtrl.registerDial(obj);
          } else if (name === "Audio_Radio_Needle") {
            radioCtrl.registerNeedle(obj);
          } else if (name === "Audio_Radio_Knob") {
            audioKnobObj = obj;
            radioCtrl.registerKnob(obj);
          } else if (name.startsWith("Jersey_Canvas_") && obj instanceof THREE.Mesh) {
            const slotNum = Number.parseInt(name.slice(-2), 10);
            const item = jerseys[slotNum - 1];
            if (item) {
              if (item.wallLocation === "left-wall") {
                const tex = leftWallTextures.jerseyTextures.get(item.id);
                if (tex) {
                  obj.material = new THREE.MeshStandardMaterial({
                    map: tex,
                    roughness: 0.56,
                  });
                }
              }
              jerseyHitMeshes.push({ mesh: obj, jerseyId: item.id });
            }
          } else if (name.startsWith("Scarf_Slot_") && obj instanceof THREE.Mesh) {
            const scarfIdx = Number.parseInt(name.slice(-2), 10) - 1;
            const scarf = SCARVES[scarfIdx];
            if (scarf) {
              ensurePlanarUVs(obj.geometry, "zy-box");
              const tex = leftWallTextures.scarfTextures.get(scarf.id);
              if (tex) {
                obj.material = new THREE.MeshStandardMaterial({
                  map: tex,
                  roughness: 0.85,
                });
              }
              scarfHitMeshes.push({ mesh: obj, scarfIdx });
            }
          } else if (name.startsWith("Ticket_Stub_")) {
            const tIdx = Number.parseInt(name.slice(-2), 10) - 1;
            if (!Number.isNaN(tIdx) && tIdx >= 0 && tIdx < 6) {
              if (obj instanceof THREE.Mesh) {
                ensurePlanarUVs(obj.geometry, "xz-plane");
              }
              ticketCtrl.registerStub(tIdx, obj);
              ticketHitMeshes.push({ mesh: obj, ticketIdx: tIdx });
            }
          } else if (name === "BestXI_Pitch_Canvas" && obj instanceof THREE.Mesh) {
            bestXIPitchMesh = obj;
            obj.material = new THREE.MeshBasicMaterial({
              map: bestXICtrl.texture,
              toneMapped: false,
            });
          } else if (name.startsWith("BestXI_Magnet_")) {
            const pIdx = Number.parseInt(name.slice(-2), 10) - 1;
            if (!Number.isNaN(pIdx) && pIdx >= 0 && pIdx < 11) {
              bestXICtrl.registerMagnet(pIdx, obj);
              magnetHitMeshes.push({ mesh: obj, playerIdx: pIdx });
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

        renderer.render(scene, camera);
        requestAnimationFrame(() => {
          if (disposed) return;
          setSceneReady(true);
          if (activeZoneRef.current === "overview" && !reducedMotionRef.current) {
            startTweenToZone("overview", true);
          } else if (activeZoneRef.current !== "overview") {
            startTweenToZone(activeZoneRef.current, false);
          }
        });
      },
      undefined,
      (error) => {
        console.error("[StudyCanvas] Failed to load GLB:", error);
      },
    );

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

      if (zone === "about" && screenMacBookMesh) {
        targets.push(screenMacBookMesh);
      }
      if (zone === "projects") {
        for (const p of programmeHitMeshes) targets.push(p.mesh);
        if (screenUltrawideMesh) targets.push(screenUltrawideMesh);
        if (screenVerticalMesh) targets.push(screenVerticalMesh);
      }
      if (zone === "skills" && squadPaperMesh) {
        targets.push(squadPaperMesh);
      }
      if (zone === "collections-jerseys") {
        for (const j of jerseyHitMeshes) targets.push(j.mesh);
        for (const s of scarfHitMeshes) targets.push(s.mesh);
      }
      if (zone === "collections-tickets") {
        for (const t of ticketHitMeshes) targets.push(t.mesh);
      }
      if (zone === "collections-bestxi") {
        for (const m of magnetHitMeshes) targets.push(m.mesh);
        if (bestXIPitchMesh) targets.push(bestXIPitchMesh);
      }
      if (zone === "books" || zone === "overview") {
        for (const b of bookHitMeshes) targets.push(b.mesh);
      }

      if (lampHitbox) targets.push(lampHitbox);
      if (audioDialMesh) targets.push(audioDialMesh);
      if (audioKnobObj) targets.push(audioKnobObj);
      if (audioHitbox) targets.push(audioHitbox);
      for (const hb of zoneHitboxes) targets.push(hb);
      return targets;
    }

    interface PickResult {
      kind:
        | "zone"
        | "lamp"
        | "radio-toggle"
        | "radio-tune"
        | "macbook-screen"
        | "ultrawide-screen"
        | "vertical-screen"
        | "programme"
        | "squad-sheet"
        | "jersey"
        | "scarf"
        | "ticket"
        | "bestxi-magnet"
        | "bestxi-pitch"
        | "book"
        | "none";
      zone?: ZoneId;
      label?: string;
      uv?: THREE.Vector2;
      idx?: number;
      jerseyId?: string;
      bookTitle?: string;
      bookEntry?: BookEntry;
      mesh?: THREE.Mesh;
    }

    function pickHit(clientX: number, clientY: number): PickResult {
      updatePointerNdc(clientX, clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(getRaycastTargets(), false);
      if (hits.length === 0) return { kind: "none" };

      for (const hit of hits) {
        const obj = hit.object;
        if (obj === lampHitbox) {
          return { kind: "lamp", label: "Banker's Lamp · Toggle Light" };
        }
        if (obj === audioDialMesh || obj === audioKnobObj) {
          const st = studyAudioManager.getState();
          return {
            kind: "radio-tune",
            label: `Commentary Radio · ${st.station.label} (Click to Tune)`,
          };
        }
        if (obj === audioHitbox) {
          const st = studyAudioManager.getState();
          return {
            kind: "radio-toggle",
            label: st.playing
              ? `Commentary Radio · ${st.station.stationFreq} (Click to Mute)`
              : "Commentary Radio · Click to Play",
          };
        }
        if (obj === screenMacBookMesh) {
          return {
            kind: "macbook-screen",
            uv: hit.uv,
            label: "MacBook · Click Tabs, Links or Type Command",
          };
        }
        const progMatch = programmeHitMeshes.find((p) => p.mesh === obj);
        if (progMatch) {
          const proj = tradingCtrl.programmeProjects[progMatch.idx];
          return {
            kind: "programme",
            idx: progMatch.idx,
            label: proj ? `Dossier NO. 0${progMatch.idx + 1} · ${proj.name}` : "Programme",
            mesh: obj instanceof THREE.Mesh ? obj : undefined,
          };
        }
        if (obj === screenUltrawideMesh) {
          return { kind: "ultrawide-screen", uv: hit.uv, label: "Ultrawide Monitor" };
        }
        if (obj === screenVerticalMesh) {
          return { kind: "vertical-screen", uv: hit.uv, label: "Vertical Scouting Monitor" };
        }
        if (obj === squadPaperMesh) {
          return {
            kind: "squad-sheet",
            uv: hit.uv,
            label: "Matchday Squad Sheet · Click Category or Skill",
          };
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
        const scarfMatch = scarfHitMeshes.find((s) => s.mesh === obj);
        if (scarfMatch) {
          const sc = SCARVES[scarfMatch.scarfIdx];
          return {
            kind: "scarf",
            idx: scarfMatch.scarfIdx,
            label: sc ? `${sc.clubOrTeam} · ${sc.label}` : "Matchday Scarf",
            mesh: obj instanceof THREE.Mesh ? obj : undefined,
          };
        }
        const ticketMatch = ticketHitMeshes.find((t) => t.mesh === obj);
        if (ticketMatch) {
          const tk = ticketCtrl.getSelectedTicket();
          void tk;
          return {
            kind: "ticket",
            idx: ticketMatch.ticketIdx,
            label: "Match Ticket Stub · Click to Inspect",
            mesh: obj instanceof THREE.Mesh ? obj : undefined,
          };
        }
        const magMatch = magnetHitMeshes.find((m) => m.mesh === obj);
        if (magMatch) {
          const pl = bestXICtrl.getPreset().players[magMatch.playerIdx];
          return {
            kind: "bestxi-magnet",
            idx: magMatch.playerIdx,
            label: pl ? `#${pl.number} ${pl.fullName} · ${pl.position}` : "Player Magnet",
            mesh: obj instanceof THREE.Mesh ? obj : undefined,
          };
        }
        if (obj === bestXIPitchMesh) {
          return {
            kind: "bestxi-pitch",
            uv: hit.uv,
            label: "My Best XI · Click Preset Tab",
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
        tradingCtrl.setHoveredProgramme(null);
      } else {
        renderer.domElement.style.cursor = "pointer";
        callbacksRef.current.onHoverChange(hit.label ?? null);
        applyHoverHighlight(hit.mesh ?? null);
        hoveredBookEntry = hit.bookEntry ?? null;
        tradingCtrl.setHoveredProgramme(
          hit.kind === "programme" && hit.idx !== undefined ? hit.idx : null,
        );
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
      if (dist > 8) return;

      const hit = pickHit(e.clientX, e.clientY);
      switch (hit.kind) {
        case "lamp":
          callbacksRef.current.onToggleLamp();
          return;
        case "radio-tune":
          studyAudioManager.cycleStation();
          return;
        case "radio-toggle":
          studyAudioManager.toggle();
          return;
        case "macbook-screen":
          if (hit.uv) {
            macbookCtrl.handleUvClick(hit.uv.x, hit.uv.y);
            callbacksRef.current.onAboutTabChange(macbookCtrl.getTab());
          }
          return;
        case "programme":
          if (hit.idx !== undefined) {
            const cur = tradingCtrl.getSelectedIndex();
            tradingCtrl.selectProgramme(cur === hit.idx ? null : hit.idx);
            syncSelectedProject();
          }
          return;
        case "ultrawide-screen":
          if (hit.uv) {
            tradingCtrl.handleUltrawideUvClick(hit.uv.x, hit.uv.y);
            syncSelectedProject();
          }
          return;
        case "vertical-screen":
          if (hit.uv) {
            tradingCtrl.handleVerticalUvClick(hit.uv.x, hit.uv.y);
            syncSelectedProject();
          }
          return;
        case "squad-sheet":
          if (hit.uv) squadCtrl.handleUvClick(hit.uv.x, hit.uv.y);
          return;
        case "jersey":
          if (hit.jerseyId) {
            callbacksRef.current.onSelectJersey(hit.jerseyId);
            emitJerseyCaption(hit.jerseyId);
          }
          return;
        case "scarf":
          if (hit.idx !== undefined) {
            emitScarfCaption(hit.idx);
          }
          return;
        case "ticket":
          if (hit.idx !== undefined) {
            emitTicketCaption(hit.idx);
          }
          return;
        case "bestxi-magnet":
          if (hit.idx !== undefined) {
            bestXICtrl.selectPlayer(hit.idx);
            emitBestXICaption();
          }
          return;
        case "bestxi-pitch":
          if (hit.uv && bestXICtrl.handlePitchUvClick(hit.uv.x, hit.uv.y)) {
            const nextPresetId = bestXICtrl.getPreset().id;
            callbacksRef.current.onBestXIPresetChange(
              nextPresetId === "chelsea" ? 1 : 0,
            );
            emitBestXICaption();
          }
          return;
        case "book":
          if (hit.bookTitle) {
            callbacksRef.current.onSelectBook(hit.bookTitle);
            callbacksRef.current.onCaptionChange(buildBookCaption(hit.bookTitle));
          }
          return;
        case "zone":
          if (hit.zone) callbacksRef.current.onSelectZone(hit.zone);
          return;
        default:
          if (activeZoneRef.current !== "overview") {
            callbacksRef.current.onSelectZone("overview");
          }
      }
    }

    function handleWheel(e: WheelEvent): void {
      skipSettleIfActive();
      if (activeZoneRef.current === "about") {
        const hit = pickHit(e.clientX, e.clientY);
        if (hit.kind === "macbook-screen") {
          macbookCtrl.scrollBy(e.deltaY * 0.6);
        }
      }
    }

    function handleKeyDown(e: KeyboardEvent): void {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      skipSettleIfActive();
      if (e.key === "Escape") {
        e.preventDefault();
        if (activeZoneRef.current !== "overview") {
          callbacksRef.current.onSelectZone("overview");
        } else {
          startTweenToZone("overview", false);
        }
        return;
      }

      const zone = activeZoneRef.current;

      if (zone === "about") {
        if (macbookCtrl.handleKeyInput(e.key)) {
          e.preventDefault();
          callbacksRef.current.onAboutTabChange(macbookCtrl.getTab());
        }
        return;
      }

      if (zone === "projects") {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          tradingCtrl.cycleProgramme(e.key === "ArrowDown" ? 1 : -1);
          syncSelectedProject();
        } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          tradingCtrl.cycleSlide(e.key === "ArrowRight" ? 1 : -1);
        } else if (e.key === "0") {
          e.preventDefault();
          tradingCtrl.selectProgramme(null);
          syncSelectedProject();
        } else if (e.key === "Enter") {
          e.preventDefault();
          tradingCtrl.activatePrimaryLink();
        }
        return;
      }

      if (zone === "skills") {
        if (e.key >= "1" && e.key <= "6") {
          e.preventDefault();
          squadCtrl.setCategoryFilter(Number.parseInt(e.key, 10) - 1);
        } else if (e.key === "Tab") {
          e.preventDefault();
          squadCtrl.cycleCategory(1);
        } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
          e.preventDefault();
          squadCtrl.moveSkillSelection(e.key === "ArrowDown" ? 1 : -1);
        } else if (e.key === "Enter") {
          e.preventDefault();
          squadCtrl.jumpToSelectedProject();
        }
        return;
      }

      if (zone === "books") {
        if (
          e.key === "ArrowUp" ||
          e.key === "ArrowDown" ||
          e.key === "ArrowLeft" ||
          e.key === "ArrowRight"
        ) {
          e.preventDefault();
          const dir =
            e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1;
          cycleBooksBy(dir);
        } else if (e.key === "Enter") {
          e.preventDefault();
          window.open("/books", "_self");
        }
        return;
      }

      if (zone === "collections-jerseys") {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          cycleGalleryBy(e.key === "ArrowRight" ? 1 : -1);
        } else if (e.key === "Tab") {
          e.preventDefault();
          callbacksRef.current.onSelectZone("collections-tickets");
        }
        return;
      }

      if (zone === "collections-tickets") {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          ticketCtrl.cycleTicket(e.key === "ArrowRight" ? 1 : -1);
          const tk = ticketCtrl.getSelectedTicket();
          if (tk) {
            callbacksRef.current.onCaptionChange({
              eyebrow: `${tk.competition.toUpperCase()} · ${tk.dateLabel}`,
              title: tk.matchTitle,
              subtitle: `${tk.stadium} (${tk.location}) · ${tk.seatLabel}`,
              body: tk.note,
            });
          }
        } else if (e.key === "Tab") {
          e.preventDefault();
          callbacksRef.current.onSelectZone("collections-bestxi");
        }
        return;
      }

      if (zone === "collections-bestxi") {
        if (e.key === "1" || e.key === "2") {
          e.preventDefault();
          const idx = Number.parseInt(e.key, 10) - 1;
          bestXICtrl.setPresetIndex(idx);
          callbacksRef.current.onBestXIPresetChange(idx);
          emitBestXICaption();
        } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          bestXICtrl.cyclePlayer(e.key === "ArrowRight" ? 1 : -1);
          emitBestXICaption();
        } else if (e.key === "Tab") {
          e.preventDefault();
          callbacksRef.current.onSelectZone("collections-jerseys");
        }
        return;
      }

      // Overview quick-jump keys 1-5
      if (zone === "overview") {
        const quickMap: Record<string, ZoneId> = {
          "1": "about",
          "2": "projects",
          "3": "skills",
          "4": "books",
          "5": "collections-jerseys",
        };
        if (quickMap[e.key]) {
          e.preventDefault();
          callbacksRef.current.onSelectZone(quickMap[e.key]);
        }
      }
    }

    function handleContextLostEvent(e: Event): void {
      e.preventDefault();
      setContextLost(true);
      callbacksRef.current.onContextLost();
    }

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

        camera.position.x = THREE.MathUtils.clamp(camera.position.x, -1.82, 1.82);
        camera.position.z = THREE.MathUtils.clamp(camera.position.z, -1.95, 1.45);
        const minY =
          camera.position.z < -0.9 && Math.abs(camera.position.x) < 1.32
            ? 0.86
            : 0.55;
        camera.position.y = THREE.MathUtils.clamp(camera.position.y, minY, 2.55);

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

      // Lamp crossfade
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

      if (stadiumCtrl) stadiumCtrl.update(nowSec, isReduced);
      if (rainGlassMat) {
        rainGlassMat.uniforms.uTime.value = nowSec;
        rainGlassMat.uniforms.uReducedMotion.value = isReduced ? 1 : 0;
      }

      // Programme rack lift, ticket stub lift, Best XI magnet glides, Radio needle/dial
      tradingCtrl.update(isReduced);
      ticketCtrl.update(isReduced);
      bestXICtrl.update(isReduced);
      radioCtrl.update(isReduced);

      // Desk Book Stacks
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

      renderer.render(scene, camera);
    }

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      startZoneTweenRef.current = null;
      macbookTabSyncRef.current = null;
      callbacksRef.current.onRegisterApi(null);
      unsubAudio();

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
      macbookCtrl.dispose();
      tradingCtrl.dispose();
      squadCtrl.dispose();
      ticketCtrl.dispose();
      bestXICtrl.dispose();
      leftWallTextures.dispose();
      radioCtrl.dispose();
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
      <div ref={containerRef} className="absolute inset-0 h-full w-full" />

      {/* Camera-matched instant poster with 350ms crossfade */}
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
