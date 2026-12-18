export type StudyMode = "hifi" | "lofi";

export type ZoneId =
  | "overview"
  | "workstation"
  | "career"
  | "bookshelf"
  | "jerseys";

export type HashAnchor =
  | "about"
  | "experience"
  | "projects"
  | "books"
  | "contact";

export type WorkstationTab = "projects" | "contact";

export interface CameraPreset {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  parallaxScale: number;
}

export interface StudyRouteState {
  zone: ZoneId;
  workstationTab: WorkstationTab;
}

export interface StudyInspectionTarget {
  jerseyId: string | null;
  bookTitle: string | null;
  projectSlug: string | null;
}
