"use client";

import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";

import {
  buildStudyUrl,
  parseHashToRouteState,
  resolveInitialStudyMode,
  writeStoredStudyMode,
} from "@/lib/study/routing";
import type { TacticalFormationId } from "@/lib/study/tacticalBoard";
import type { StudyMode, WorkstationTab, ZoneId } from "@/lib/study/types";
import { BooksDrawer } from "./BooksDrawer";
import { CareerDrawer } from "./CareerDrawer";
import { JerseyAboutDrawer } from "./JerseyAboutDrawer";
import { ModeToggle } from "./ModeToggle";
import { StudyCanvas } from "./StudyCanvas";
import { StudyHud } from "./StudyHud";
import { WorkstationDrawer } from "./WorkstationDrawer";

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
  const [tabOverride, setTabOverride] = useState<WorkstationTab | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [lampOn, setLampOn] = useState(true);
  const [selectedProjectSlug, setSelectedProjectSlug] = useState<string | null>(
    null,
  );
  const [selectedJerseyId, setSelectedJerseyId] = useState<string | null>(null);
  const [selectedBookTitle, setSelectedBookTitle] = useState<string | null>(
    null,
  );
  const [tacticalFormation, setTacticalFormation] =
    useState<TacticalFormationId>("overview");

  const mode: StudyMode | null =
    modeOverride ?? initialResolved?.modeInfo.mode ?? null;
  const activeZone: ZoneId =
    zoneOverride ?? initialResolved?.route.zone ?? "overview";
  const workstationTab: WorkstationTab =
    tabOverride ?? initialResolved?.route.workstationTab ?? "projects";
  const webgl2Available = initialResolved?.modeInfo.webgl2Available ?? true;
  const reducedMotion = initialResolved?.modeInfo.reducedMotion ?? false;
  const fallbackReason = contextLost
    ? "context-lost"
    : modeOverride
      ? null
      : (initialResolved?.modeInfo.fallbackReason ?? null);

  // Sync URL on bare `/` and listen for hash/history navigation
  useEffect(() => {
    if (!initialResolved) return;

    const params = new URLSearchParams(window.location.search);
    if (!params.has("room") && !params.has("reading")) {
      const targetUrl = buildStudyUrl(
        initialResolved.modeInfo.mode,
        initialResolved.route.zone,
        initialResolved.route.workstationTab,
      );
      window.history.replaceState(null, "", targetUrl);
    }

    const handleHashOrPop = () => {
      const nextResolved = resolveInitialStudyMode(window.location.search);
      const nextRoute = parseHashToRouteState(window.location.hash);
      setModeOverride(nextResolved.mode);
      setZoneOverride(nextRoute.zone);
      setTabOverride(nextRoute.workstationTab);
    };

    window.addEventListener("hashchange", handleHashOrPop);
    window.addEventListener("popstate", handleHashOrPop);
    return () => {
      window.removeEventListener("hashchange", handleHashOrPop);
      window.removeEventListener("popstate", handleHashOrPop);
    };
  }, [initialResolved]);

  // Lock body scroll while in Hi-Fi 3D Study mode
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
    (nextMode: StudyMode, nextZone: ZoneId, nextTab: WorkstationTab) => {
      const url = buildStudyUrl(nextMode, nextZone, nextTab);
      window.history.replaceState(null, "", url);
    },
    [],
  );

  const handleChangeMode = useCallback(
    (nextMode: StudyMode) => {
      if (nextMode === "hifi" && !webgl2Available) return;
      writeStoredStudyMode(nextMode);
      setContextLost(false);
      setModeOverride(nextMode);
      syncUrl(nextMode, activeZone, workstationTab);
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
        setTacticalFormation("overview");
      } else if (nextZone === "career") {
        setTacticalFormation("experience");
      }
      if (mode) {
        syncUrl(mode, nextZone, workstationTab);
      }
    },
    [mode, syncUrl, workstationTab],
  );

  const handleChangeWorkstationTab = useCallback(
    (nextTab: WorkstationTab) => {
      setTabOverride(nextTab);
      if (mode) {
        syncUrl(mode, "workstation", nextTab);
      }
    },
    [mode, syncUrl],
  );

  const handleSelectJersey = useCallback(
    (jerseyId: string | null) => {
      setSelectedJerseyId(jerseyId);
      if (jerseyId && activeZone !== "jerseys") {
        setZoneOverride("jerseys");
        if (mode) syncUrl(mode, "jerseys", workstationTab);
      }
    },
    [activeZone, mode, syncUrl, workstationTab],
  );

  const handleSelectBook = useCallback(
    (title: string | null) => {
      setSelectedBookTitle(title);
      if (title && activeZone !== "bookshelf") {
        setZoneOverride("bookshelf");
        if (mode) syncUrl(mode, "bookshelf", workstationTab);
      }
    },
    [activeZone, mode, syncUrl, workstationTab],
  );

  const handleContextLost = useCallback(() => {
    setContextLost(true);
  }, []);

  if (mode === "hifi") {
    return (
      <div className="study-hifi-ui fixed inset-0 z-50 h-dvh w-screen overflow-hidden select-none">
        <StudyCanvas
          activeZone={activeZone}
          reducedMotion={reducedMotion}
          lampOn={lampOn}
          selectedJerseyId={selectedJerseyId}
          selectedBookTitle={selectedBookTitle}
          tacticalFormation={tacticalFormation}
          onSelectZone={handleSelectZone}
          onHoverChange={setHoveredLabel}
          onToggleLamp={() => setLampOn((prev) => !prev)}
          onSelectJersey={handleSelectJersey}
          onSelectBook={handleSelectBook}
          onContextLost={handleContextLost}
        />

        <StudyHud
          mode={mode}
          activeZone={activeZone}
          hoveredLabel={hoveredLabel}
          onSelectZone={handleSelectZone}
          onChangeMode={handleChangeMode}
          lampOn={lampOn}
          onToggleLamp={() => setLampOn((prev) => !prev)}
        />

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

        <WorkstationDrawer
          open={activeZone === "workstation"}
          activeTab={workstationTab}
          selectedProjectSlug={selectedProjectSlug}
          onChangeTab={handleChangeWorkstationTab}
          onSelectProject={setSelectedProjectSlug}
          onClose={() => handleSelectZone("overview")}
        />

        <CareerDrawer
          open={activeZone === "career"}
          activeFormation={tacticalFormation}
          onFormationChange={setTacticalFormation}
          onClose={() => handleSelectZone("overview")}
        />

        <BooksDrawer
          open={activeZone === "bookshelf"}
          selectedBookTitle={selectedBookTitle}
          onSelectBook={handleSelectBook}
          onClose={() => handleSelectZone("overview")}
        />

        <JerseyAboutDrawer
          open={activeZone === "jerseys"}
          selectedJerseyId={selectedJerseyId}
          onSelectJersey={handleSelectJersey}
          onClose={() => handleSelectZone("overview")}
        />
      </div>
    );
  }

  // Lo-Fi editorial mode (and static SSR initial HTML)
  return (
    <>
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
