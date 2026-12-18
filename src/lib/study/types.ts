export type StudyMode = "hifi" | "lofi";

export type ZoneId =
  | "overview"
  | "about"
  | "projects"
  | "skills"
  | "books"
  | "collections-jerseys"
  | "collections-tickets"
  | "collections-bestxi";

export type HashAnchor =
  | "about"
  | "projects"
  | "skills"
  | "books"
  | "collections"
  | "collections-tickets"
  | "collections-bestxi";

export type WorkstationTab = "projects" | "contact";

export type MacBookTab = "profile" | "career" | "online";

export interface CameraPreset {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  parallaxScale: number;
}

export interface StudyRouteState {
  zone: ZoneId;
  workstationTab: WorkstationTab;
  aboutTab: MacBookTab;
}

export interface StudyInspectionTarget {
  jerseyId: string | null;
  bookTitle: string | null;
  projectSlug: string | null;
}

export interface StudyCaptionState {
  eyebrow: string;
  title: string;
  subtitle?: string;
  body: string;
  linkLabel?: string;
  linkHref?: string;
}

export interface StudyCanvasApi {
  setAboutTab: (tab: MacBookTab) => void;
  selectProject: (slug: string | null) => void;
  setSkillCategory: (index: number) => void;
  selectBook: (title: string) => void;
  cycleBook: (dir: -1 | 1) => void;
  selectJersey: (id: string) => void;
  cycleJerseyGallery: (dir: -1 | 1) => void;
  selectTicket: (index: number) => void;
  cycleTicket: (dir: -1 | 1) => void;
  setBestXIPreset: (index: number) => void;
  selectBestXIPlayer: (index: number) => void;
  cycleBestXIPlayer: (dir: -1 | 1) => void;
}
