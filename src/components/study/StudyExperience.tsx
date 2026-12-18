"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { studyAudioManager, type AudioState } from "@/lib/study/audioManager";
import {
  buildStudyUrl,
  parseHashToRouteState,
  resolveInitialStudyMode,
  writeStoredStudyMode,
} from "@/lib/study/routing";
import type {
  MacBookTab,
  StudyCanvasApi,
  StudyCaptionState,
  StudyMode,
  WorkstationTab,
  ZoneId,
} from "@/lib/study/types";
import { CommandPalette } from "./CommandPalette";
import { MobileInspectionSheet } from "./MobileInspectionSheet";
import { ModeToggle } from "./ModeToggle";
import { StudyCanvas } from "./StudyCanvas";
import { StudyHud } from "./StudyHud";

interface StudyExperienceProps {
  children: ReactNode;
}

const emptySubscribe = () => () => {};

function useIsClient(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

export function StudyExperience({ children }: StudyExperienceProps) {
  const isClient = useIsClient();

  const initialResolved = useMemo(() => {
    if (!isClient) return null;
    return {
      modeInfo: resolveInitialStudyMode(window.location.search),
      route: parseHashToRouteState(window.location.hash),
    };
  }, [isClient]);

  const [modeOverride, setModeOverride] = useState<StudyMode | null>(null);
  const [zoneOverride, setZoneOverride] = useState<ZoneId | null>(null);
  const [aboutTabOverride, setAboutTabOverride] = useState<MacBookTab | null>(
    null,
  );
  const [contextLost, setContextLost] = useState(false);

  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [lampOn, setLampOn] = useState(true);
  const [selectedJerseyId, setSelectedJerseyId] = useState<string | null>(null);
  const [selectedBookTitle, setSelectedBookTitle] = useState<string | null>(
    null,
  );
  const [selectedProjectSlug, setSelectedProjectSlug] = useState<string | null>(
    null,
  );
  const [bestXIPresetIdx, setBestXIPresetIdx] = useState(0);
  const [caption, setCaption] = useState<StudyCaptionState | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [audioState, setAudioState] = useState<AudioState>(() =>
    studyAudioManager.getState(),
  );

  const canvasApiRef = useRef<StudyCanvasApi | null>(null);

  useEffect(() => {
    return studyAudioManager.subscribe(setAudioState);
  }, []);

  const mode: StudyMode | null =
    modeOverride ?? initialResolved?.modeInfo.mode ?? null;
  const activeZone: ZoneId =
    zoneOverride ?? initialResolved?.route.zone ?? "overview";
  const aboutTab: MacBookTab =
    aboutTabOverride ?? initialResolved?.route.aboutTab ?? "profile";
  const workstationTab: WorkstationTab =
    initialResolved?.route.workstationTab ?? "projects";
  const webgl2Available = initialResolved?.modeInfo.webgl2Available ?? true;
  const reducedMotion = initialResolved?.modeInfo.reducedMotion ?? false;
  const fallbackReason = contextLost
    ? "context-lost"
    : modeOverride
      ? null
      : (initialResolved?.modeInfo.fallbackReason ?? null);

  // Listen for hash/history navigation without rewriting bare `/`
  useEffect(() => {
    if (!initialResolved) return;

    const handleHashOrPop = () => {
      const nextResolved = resolveInitialStudyMode(window.location.search);
      const nextRoute = parseHashToRouteState(window.location.hash);
      setModeOverride(nextResolved.mode);
      setZoneOverride(nextRoute.zone);
      setAboutTabOverride(nextRoute.aboutTab);
    };

    window.addEventListener("hashchange", handleHashOrPop);
    window.addEventListener("popstate", handleHashOrPop);
    return () => {
      window.removeEventListener("hashchange", handleHashOrPop);
      window.removeEventListener("popstate", handleHashOrPop);
    };
  }, [initialResolved]);

  // Global Cmd+K / Ctrl+K shortcut in Hi-Fi mode
  useEffect(() => {
    if (mode !== "hifi") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode]);

  // Lock body scroll while in Hi-Fi 3D mode
  useEffect(() => {
    if (mode !== "hifi") return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [mode]);

  const syncUrl = useCallback(
    (
      nextMode: StudyMode,
      nextZone: ZoneId,
      nextTab: WorkstationTab,
      forceModeQuery = false,
    ) => {
      const params = new URLSearchParams(window.location.search);
      const includeModeQuery =
        forceModeQuery || params.has("room") || params.has("reading");
      const url = buildStudyUrl(nextMode, nextZone, nextTab, includeModeQuery);
      window.history.replaceState(null, "", url);
    },
    [],
  );

  const handleChangeMode = useCallback(
    (nextMode: StudyMode) => {
      if (nextMode === "hifi" && !webgl2Available) return;
      writeStoredStudyMode(nextMode);
      setContextLost(false);
      setPaletteOpen(false);
      setModeOverride(nextMode);
      syncUrl(nextMode, activeZone, workstationTab, true);
    },
    [activeZone, syncUrl, webgl2Available, workstationTab],
  );

  const handleSelectZone = useCallback(
    (nextZone: ZoneId) => {
      setZoneOverride(nextZone);
      setHoveredLabel(null);
      if (nextZone === "overview") {
        setSelectedJerseyId(null);
        setSelectedBookTitle(null);
        setCaption(null);
      }
      if (mode) {
        syncUrl(mode, nextZone, workstationTab);
      }
    },
    [mode, syncUrl, workstationTab],
  );

  const handleSelectJersey = useCallback(
    (jerseyId: string | null) => {
      setSelectedJerseyId(jerseyId);
      if (jerseyId && activeZone !== "collections-jerseys") {
        setZoneOverride("collections-jerseys");
        if (mode) syncUrl(mode, "collections-jerseys", workstationTab);
      }
    },
    [activeZone, mode, syncUrl, workstationTab],
  );

  const handleSelectBook = useCallback(
    (title: string | null) => {
      setSelectedBookTitle(title);
      if (title && activeZone !== "books") {
        setZoneOverride("books");
        if (mode) syncUrl(mode, "books", workstationTab);
      }
    },
    [activeZone, mode, syncUrl, workstationTab],
  );

  const handleContextLost = useCallback(() => {
    setContextLost(true);
  }, []);

  const handleRegisterApi = useCallback((api: StudyCanvasApi | null) => {
    canvasApiRef.current = api;
  }, []);

  const isCollectionsZone =
    activeZone === "collections-jerseys" ||
    activeZone === "collections-tickets" ||
    activeZone === "collections-bestxi";

  if (mode === "hifi") {
    return (
      <div className="study-hifi-ui fixed inset-0 z-50 h-dvh w-screen overflow-hidden select-none">
        <StudyCanvas
          activeZone={activeZone}
          reducedMotion={reducedMotion}
          lampOn={lampOn}
          aboutTab={aboutTab}
          selectedJerseyId={selectedJerseyId}
          selectedBookTitle={selectedBookTitle}
          onSelectZone={handleSelectZone}
          onHoverChange={setHoveredLabel}
          onToggleLamp={() => setLampOn((prev) => !prev)}
          onSelectJersey={handleSelectJersey}
          onSelectBook={handleSelectBook}
          onAboutTabChange={setAboutTabOverride}
          onProjectChange={setSelectedProjectSlug}
          onBestXIPresetChange={setBestXIPresetIdx}
          onCaptionChange={setCaption}
          onRegisterApi={handleRegisterApi}
          onContextLost={handleContextLost}
        />

        <StudyHud
          activeZone={activeZone}
          hoveredLabel={hoveredLabel}
          onSelectZone={handleSelectZone}
          onChangeMode={handleChangeMode}
          lampOn={lampOn}
          onToggleLamp={() => setLampOn((prev) => !prev)}
          audioPlaying={audioState.playing}
          audioStationLabel={audioState.station.shortLabel}
          onToggleAudio={() => studyAudioManager.toggle()}
          onOpenCommandPalette={() => setPaletteOpen(true)}
        />

        {/* Slim Desktop Collections Sub-View Pills */}
        {isCollectionsZone && (
          <div className="study-hifi-glass fixed top-16 left-1/2 z-30 hidden -translate-x-1/2 items-center gap-1 rounded-full p-1 shadow-lg md:flex">
            {(
              [
                { id: "collections-jerseys", label: "JERSEYS & SCARVES" },
                { id: "collections-tickets", label: "MATCH TICKETS" },
                { id: "collections-bestxi", label: "MY BEST XI" },
              ] as const
            ).map((sub) => {
              const active = activeZone === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => handleSelectZone(sub.id)}
                  className={`rounded-full px-3 py-1 font-mono text-[11px] font-semibold tracking-wider uppercase transition-colors ${
                    active
                      ? "bg-[#f0eee6] text-[#161412]"
                      : "text-[#f0eee6]/80 hover:bg-[#f0eee6]/10"
                  }`}
                >
                  {sub.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Slim Non-Blocking Desktop Caption / Bookplate Card (BOOKS & COLLECTIONS only) */}
        {caption && (activeZone === "books" || isCollectionsZone) && (
          <aside className="study-hifi-glass pointer-events-auto fixed bottom-6 left-6 z-30 hidden max-w-sm rounded-2xl p-4 text-[#f0eee6] shadow-2xl md:block">
            <p className="font-mono text-[10px] tracking-[0.14em] text-[#e0a96d] uppercase">
              {caption.eyebrow}
            </p>
            <h3 className="mt-1 font-heading text-base font-semibold text-[#f0eee6]">
              {caption.title}
            </h3>
            {caption.subtitle && (
              <p className="mt-0.5 font-mono text-[11px] text-[#b6afa1]">
                {caption.subtitle}
              </p>
            )}
            <p className="mt-2 text-xs leading-relaxed text-[#dcd6c9]">
              {caption.body}
            </p>
            {caption.linkHref && caption.linkLabel && (
              <Link
                href={caption.linkHref}
                className="mt-3 inline-flex items-center font-mono text-[11px] font-semibold tracking-wider text-[#d97757] uppercase hover:text-[#e0a96d]"
              >
                {caption.linkLabel}
              </Link>
            )}
          </aside>
        )}

        {/* Mobile Collapsible Bottom Inspection Sheet (< 768px) */}
        <MobileInspectionSheet
          activeZone={activeZone}
          caption={caption}
          aboutTab={aboutTab}
          selectedProjectSlug={selectedProjectSlug}
          bestXIPresetIdx={bestXIPresetIdx}
          onSelectZone={handleSelectZone}
          onSelectAboutTab={(tab) => {
            setAboutTabOverride(tab);
            canvasApiRef.current?.setAboutTab(tab);
          }}
          onSelectProject={(slug) => {
            setSelectedProjectSlug(slug);
            canvasApiRef.current?.selectProject(slug);
          }}
          onSelectSkillCategory={(idx) =>
            canvasApiRef.current?.setSkillCategory(idx)
          }
          onCycleBook={(dir) => canvasApiRef.current?.cycleBook(dir)}
          onCycleCollection={(dir) => {
            if (activeZone === "collections-jerseys") {
              canvasApiRef.current?.cycleJerseyGallery(dir);
            } else if (activeZone === "collections-tickets") {
              canvasApiRef.current?.cycleTicket(dir);
            } else if (activeZone === "collections-bestxi") {
              canvasApiRef.current?.cycleBestXIPlayer(dir);
            }
          }}
          onSelectBestXIPreset={(idx) => {
            setBestXIPresetIdx(idx);
            canvasApiRef.current?.setBestXIPreset(idx);
          }}
        />

        {paletteOpen && (
          <CommandPalette
            open={paletteOpen}
            onClose={() => setPaletteOpen(false)}
            onSelectZone={handleSelectZone}
            onSelectProject={(slug) => canvasApiRef.current?.selectProject(slug)}
            onSelectBook={(title) => canvasApiRef.current?.selectBook(title)}
            onSelectJersey={(id) => canvasApiRef.current?.selectJersey(id)}
            onSelectTicket={(idx) => canvasApiRef.current?.selectTicket(idx)}
            onSelectBestXIPreset={(idx) =>
              canvasApiRef.current?.setBestXIPreset(idx)
            }
            onToggleLamp={() => setLampOn((prev) => !prev)}
            onToggleAudio={() => studyAudioManager.toggle()}
            onSelectStation={(idx) => studyAudioManager.selectStation(idx, true)}
            onSwitchToLofi={() => handleChangeMode("lofi")}
          />
        )}

        {fallbackReason === "context-lost" && (
          <div className="study-hifi-glass fixed top-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full px-4 py-2 text-xs text-[#f0eee6]">
            <span>WebGL context paused.</span>
            <button
              type="button"
              onClick={() => handleChangeMode("lofi")}
              className="rounded-full bg-[#d97757] px-3 py-1 font-medium text-[#161412]"
            >
              Switch to Lo-Fi
            </button>
          </div>
        )}
      </div>
    );
  }

  // Lo-Fi editorial mode (and static SSR initial HTML with poster cover to prevent flash)
  return (
    <>
      {mode === null && (
        <div
          aria-hidden
          className="fixed inset-0 z-50 h-dvh w-screen overflow-hidden bg-[#100e0c]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/scene/poster-desktop.webp"
            alt=""
            className="hidden h-full w-full object-cover md:block"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/scene/poster-mobile.webp"
            alt=""
            className="block h-full w-full object-cover md:hidden"
          />
        </div>
      )}
      {mode === "lofi" && (
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-6 pt-3">
          <div className="text-xs text-muted-foreground">
            {fallbackReason === "no-webgl2" && (
              <span>
                Showing Lo-Fi reading view (WebGL2 unavailable on this browser).
              </span>
            )}
            {fallbackReason === "reduced-motion" && (
              <span>
                Showing Lo-Fi reading view (reduced motion preference active).
              </span>
            )}
          </div>
          <ModeToggle
            mode="lofi"
            onChange={handleChangeMode}
            variant="lofi"
            webgl2Available={webgl2Available}
          />
        </div>
      )}
      {children}
    </>
  );
}
