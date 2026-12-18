# SPEC.md — Interactive 3D "Football Study" Portfolio (`Hi-Fi` / `Lo-Fi`)

## 1. Goal and Scope

### Goal
Revamp the existing Next.js 16 / React 19 / Tailwind CSS 4 personal portfolio repository in place to introduce an ambitious, high-craft **interactive 3D Study (`Hi-Fi`)** alongside the existing flat editorial portfolio (**`Lo-Fi`**). Inspired by Felix Rieseberg's interactive study portfolio, visitors arrive in a warm, dark-oak analyst's study at night overlooking a floodlit night-matchday football stadium (mimicking **Stamford Bridge** or **Kai Tak Stadium**). Clicking architectural objects in the room smoothly glides the camera to curated close-ups and opens crisp, readable HTML drawers wired directly to the repository's existing content data, complemented by live matchday monitor feeds and a keyboard-first Command Palette.

### In Scope
- **In-place Next.js revamp** preserving `src/content/*`, `public/books/*`, `public/projects/*`, and standalone `/projects` and `/books` archive routes.
- **Dual-mode architecture & URL scheme** matching Felix Rieseberg's exact convention:
  - `?room=1` (with `#about`, `#experience`, `#projects`, `#books`, `#contact` anchors) for **`Hi-Fi`** (default on `/`).
  - `?reading=1` for **`Lo-Fi`** (traditional editorial site, automatic fallback when WebGL2 is unsupported or `prefers-reduced-motion: reduce` is active).
- **Vanilla `three` WebGL renderer** inside a single `"use client"` `<StudyCanvas>` component (no React Three Fiber).
- **Headless Blender 4.x+ (`bpy`) + `gltf-transform` asset pipeline** in `blender/` (with optional CC0 hero props in `blender/assets/` for organic silhouettes), outputting Cycles-baked, Draco + WebP compressed `.glb` assets into `public/scene/` with strict **`< 8.0 MB` desktop (`2K`)** and **`< 3.5 MB` mobile (`1K`)** budgets.
- **4 Interactive Room Zones**:
  1. **Multi-Monitor Workstation** → Unified tabbed OS drawer for **Projects (`#projects`)** and **Contact & Links (`#contact`)**, featuring 3 live procedural `<canvas>` monitor screens driven by a daily GitHub Actions static matchday feed (`public/data/matchday.json`) plus real project screenshot swaps.
  2. **Framed Wall Credentials / Career Board** → **Experience, Education & Skills (`#experience`)**.
  3. **Bookshelf** → **Books & Reading (`#books`)**, textured with real covers from `public/books/`, plus individual featured-book click inspection.
  4. **Jersey Wall** → **About Me (`#about`)**, displaying 4 real framed football shirts (**Chelsea FC** home, **Japan** away, **Hong Kong** home, **SK Sturm Graz** home) driven by a typed `src/content/jerseys.ts` config with dynamic expandable slots and drop-in `public/jerseys/` texture overrides, plus per-jersey click inspection.
- **Live Matchday Data Feed:** Daily scheduled GitHub Actions workflow refreshing `public/data/matchday.json` (`< 25 KB`) from a pluggable closing-line/fixture feed (with `football-data.org` free-tier fallback and committed seed fallback) powering the left Odds Board and right Tactical Pitch monitors.
- **Interactive Command Palette (`Cmd+K` / `Ctrl+K` / `/`):** Zero-dependency React 19 dialog styled in the warm dark-study palette for fuzzy-jumping to zones, individual projects/books/jerseys, and toggling room/audio controls.
- **Dedicated mobile-first `Hi-Fi` experience**: Portrait camera rig, `1K` texture atlases, and one-tap bottom quick-jump pills.
- **Instant non-blocking entry**: Camera-matched `public/scene/poster-{desktop,mobile}.webp` crossfading seamlessly into the live WebGL canvas, followed by a subtle skippable ~1.2s camera settle.
- **Tactile micro-interactions & self-hosted audio**:
  - Clickable **green banker's lamp** toggling warm desk lighting.
  - Clickable **vintage desk speaker / turntable** prop synced to a muted-by-default HUD audio player with swappable self-hosted **lofi tracks** (`public/audio/lofi/`) and an independent **rain + distant stadium hum** ambient loop (`public/audio/ambience/`).
- **Mandatory Visual Iteration & Human-Review Workflow**: Continuous visual inspection of every build plus **3–5 distinct visual variations** presented as contact sheets at every creative milestone for user sign-off.

### Explicitly Out of Scope
- Free-roaming `OrbitControls` / 360° camera dragging or FPS walking controls.
- Full 3D exterior stadium geometry (exterior stadium is strictly a pre-rendered looping video/shader plate behind the window glass).
- React Three Fiber (`@react-three/fiber`, `@react-three/drei`) or server-side/Vercel Blender execution.
- Client-side sports API keys, live WebSocket odds streams, or rate-limited browser API fetches.
- Third-party music embeds (Spotify/YouTube iframes) or auto-playing audio.
- Blocking splash screens, loading bars that hide the room, or unskippable door-opening cutscenes.
- Destructive rewrites of existing `src/content/*` data files or removal of `/projects` and `/books` routes.

---

## 2. Mandatory Agent Operating Protocol (Build, Inspect, Vary, Pause)

Antigravity MUST follow these rules throughout all phases:

1. **Inspect Existing Repo First (Zero Guessing):** Before writing any code, read `package.json`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/projects/*`, `src/app/books/*`, `src/content/*`, and list `public/books/` and `public/projects/`. Preserve existing TypeScript types, content data, and `next-themes` Lo-Fi styling.
2. **Look at Every Build Visually:** After every meaningful build or Blender pass, capture and visually inspect rendered PNGs (for Blender) and live headless-browser screenshots at both desktop (`1440×900`) and mobile (`390×844`) viewports. Never ship visual changes without inspecting the pixels.
3. **Contact-Sheet Gate (3–5 Variations per Creative Milestone):** At every creative milestone below, Antigravity MUST:
   - Generate **3 to 5 genuinely distinct variations** (varying composition, lighting balance, proportions, materials, or UI aesthetics — not trivial color tweaks) saved in `docs/previews/<milestone>/var-1.png` ... `var-5.png` plus an assembled `docs/previews/<milestone>/contact-sheet.png`.
   - Perform a structured visual self-critique comparing all variations on focal hierarchy, contrast, readability, mood, and mobile framing.
   - **STOP and present the contact sheet + critique to the user for selection** (winner or hybrid combination) BEFORE running expensive full-resolution Cycles bakes or advancing past the gate.

### Required Contact-Sheet Gates
| Gate | Milestone | Output Format | What Varies Across 3–5 Options |
| :--- | :--- | :--- | :--- |
| **Gate A** | Room Layout, Framing & Lighting Mood | Fast denoised Cycles/Eevee renders (16–32 samples + OIDN; desktop + mobile aspect) | Desk/window angle, dark-oak paneling rhythm, banker's lamp vs. stadium floodlight warmth/coolness ratio, ceiling height & framing |
| **Gate B** | Desk Props & Stadium Window Vista | Fast denoised Blender renders + stadium plate concepts | Monitor array angle, banker's lamp & turntable silhouettes, Stamford Bridge vs. Kai Tak Stadium floodlight/stand silhouettes & rain streak density |
| **Gate C** | Jersey Wall, Kit Art & Bookshelf Composition | High-res 2D kit texture previews + shelf/wall renders | Frame styles, lighting accents, 4-shirt gallery grid vs. staggered layout, book spine density & prop accents |
| **Gate D** | Hi-Fi HUD, Drawers, Command Palette & Live Monitors | Live browser screenshots (desktop + mobile) | Warm dark-study glass opacity, typography hierarchy, quick-jump pill dock, `Cmd+K` palette styling, and live `<canvas>` aesthetic for odds board / IDE / tactical pitch |

---

## 3. Architecture and Settled Decisions

### 3.1 Routing, Mode Persistence & Theme Strategy
- **URL Contract:**
  - `/?room=1` → Hi-Fi Study (`overview` camera).
  - `/?room=1#projects` → Hi-Fi Study zoomed to **Workstation**, **Projects** tab active.
  - `/?room=1#contact` → Hi-Fi Study zoomed to **Workstation**, **Contact & Links** tab active.
  - `/?room=1#experience` → Hi-Fi Study zoomed to **Career Board**.
  - `/?room=1#books` → Hi-Fi Study zoomed to **Bookshelf**.
  - `/?room=1#about` → Hi-Fi Study zoomed to **Jersey Wall** (About Me + Jerseys).
  - `/?reading=1` → Lo-Fi flat editorial home page (respects `#about`, `#experience`, `#projects`, `#books`, `#contact` anchors where present).
  - `/projects` and `/books` → Kept intact as standalone Lo-Fi full archive pages, linked from the Hi-Fi drawers (*"Open full archive ↗"* / *"Open full shelf ↗"*), each with a clear top link back to the Study (`/?room=1#projects` / `/?room=1#books`).
- **Resolution Precedence on `/`:**
  1. Explicit query parameter (`?room=1` forces Hi-Fi unless WebGL2 is completely unavailable; `?reading=1` forces Lo-Fi).
  2. Saved user preference in `localStorage` (`study_mode = "hifi" | "lofi"`).
  3. Automatic capability & motion check: if WebGL2 context creation fails OR `window.matchMedia("(prefers-reduced-motion: reduce)").matches` is `true`, default to Lo-Fi (`?reading=1`); otherwise default to Hi-Fi (`?room=1`).
- **Persistent Shell:** On `/`, toggling between `Hi-Fi` and `Lo-Fi` updates the URL (`history.replaceState` / `router.replace` with `{ scroll: false }`) and `localStorage`. In `Hi-Fi`, navigating between `#about`, `#experience`, `#projects`, `#books`, `#contact`, and overview updates `window.location.hash` without remounting `<StudyCanvas>` or reloading WebGL textures.
- **Visual Themes:**
  - **`Lo-Fi`**: Keeps the repo's existing `next-themes` light/dark editorial theme untouched (adding only the `Hi-Fi / Lo-Fi` toggle and optional jersey/about data alignment).
  - **`Hi-Fi`**: Scoped dark-study theme (`.study-hifi-ui`) locked to warm dark charcoal/espresso glass (`#161412` / `#1f1b18` with translucent backdrop blur), muted parchment text (`#f0eee6`), warm clay/amber accents (`#d97757` / `#e0a96d`), and subtle banker's-lamp emerald highlights (`#2f6f52`). Never flashes bright white over the night room regardless of system/Lo-Fi theme.

### 3.2 3D Engine & Baked-Lighting Rendering Strategy
- **Engine:** Vanilla `three` (`THREE.WebGLRenderer`, `ACESFilmicToneMapping`, `SRGBColorSpace`, capped `devicePixelRatio` at `min(dpr, 2)` on desktop and `min(dpr, 1.5)` on mobile) mounted inside `src/components/study/StudyCanvas.tsx`.
- **Pre-Baked Lighting ("Bake What Is Static, Animate What Moves"):**
  - All room architecture, dark-oak wood paneling, desk, chair, bookshelf, picture frames, and ambient shadows are light-baked in headless **Blender Cycles** into UV-packed texture atlases (`MeshBasicMaterial` or lightweight unlit/minimal-specular setup in Three.js for near-zero fragment shader cost and photoreal warm shadows).
  - **Optional Hybrid CC0 Hero Props:** Room architecture, paneling, window mullions, desk, shelving, monitor bezels, and shadow-box jersey frames are scripted procedurally in `bpy`. For curved/organic silhouettes (green banker's lamp, desk chair, vintage turntable/speaker, coffee mug), Antigravity is permitted to import clean CC0 `.glb` props into `blender/assets/` (e.g., from Poly Haven, verified license + low polycount) and bake them seamlessly into the unified Cycles lighting pass rather than wasting iterations on blocky hand-coded Python curves.
  - **Dynamic Elements (Not Baked):**
    1. **Three Monitor Screens** (`Screen_Left`, `Screen_Center`, `Screen_Right`): `THREE.CanvasTexture` updated on a throttled cadence (~10–15 FPS when idle, paused when tab hidden or in Lo-Fi mode), powered by `public/data/matchday.json` plus direct screenshot swaps on `Screen_Center`.
    2. **Window Stadium Vista** (`Window_Stadium_Plate`): Looping pre-rendered night-matchday video texture (`THREE.VideoTexture` from compressed `.mp4`/`.webm`, falling back to animated shader/static `.webp` if video autoplay is blocked) layered behind a subtle translucent rain-streak glass plane (`Window_Glass`).
    3. **Banker's Lamp Toggle** (`Lamp_Shade`, `Lamp_Glow_Pool`): Toggles between lit emissive + warm additive/blended light-pool overlay and dimmed unlit state.
    4. **Desk Speaker / Turntable Indicator** (`Audio_Speaker_LED`, optional slowly spinning platter mesh): Subtle warm pulse & platter rotation when lofi music is actively playing.
    5. **Hover & Selection Outlines/Highlights**: Subtle warm rim/emissive highlight on hoverable zone meshes (and individual featured books / framed jerseys while zoomed in).

### 3.3 Camera System & Navigation
- **Curated Camera Presets + Clamped Parallax:**
  - Two explicit preset tables in `src/lib/study/cameraPresets.ts`: **`DESKTOP_PRESETS`** (`aspect >= 1`) and **`MOBILE_PRESETS`** (`aspect < 1`, wider/tailored vertical FOV and reframed positions so every zone fills portrait screens cleanly).
  - Presets: `overview`, `workstation`, `career`, `bookshelf`, `jerseys`.
  - **Transitions:** Smooth damped/quintic easing (~0.85s) interpolating both `camera.position` and `lookAt` target (plus `fov` if needed), cancellable mid-flight if another zone is selected.
  - **Parallax:** Subtle damped pointer offset on desktop (`±2.5°` yaw / `±1.2°` pitch in overview; attenuated `0.3×` in close-ups) and gentle touch-drag nudge on mobile, strictly clamped so the camera never clips walls or reveals backfaces.
  - **Initial Settle:** Instant poster (`public/scene/poster-{desktop,mobile}.webp`) rendered from the exact Blender `overview` start pose; crossfades over `350ms` once `.glb` + initial textures upload; executes a subtle, skippable `~1.2s` settle tween into resting `overview`.
  - **Navigation Controls:**
    - Clicking a 3D zone hitbox zooms in and opens its slide-over drawer.
    - Clicking outside the active zone, pressing `Esc`, or tapping **"← Back to Study"** closes the drawer and returns to `overview`.
    - Persistent minimal **bottom quick-jump dock** (`Study`, `Workstation`, `Career`, `Books`, `Jerseys`) provides one-tap mobile navigation and full keyboard/screen-reader accessibility.
    - **Global Command Palette (`Cmd+K` / `Ctrl+K` / `/` + HUD pill)** provides instant fuzzy navigation to any zone, project, book, jersey, or room control.

### 3.4 Interactive Zones & Content Details
1. **Workstation (`Workstation_Hitbox` → `#projects` / `#contact`)**
   - Unified **Workstation OS Drawer** with top tabs: **`Projects`** and **`Contact & Links`**, plus a compact OS-style taskbar featuring a `⌘K` Command Palette button and live feed status.
   - **Live Monitor 1 (`Screen_Left` — Live Odds & Implied Probability Board):** Procedural `<canvas>` reading from `/data/matchday.json` to cycle through real upcoming fixtures (`competition`, `homeCode vs awayCode`, kickoff time, decimal 1X2 odds, devigged fair probabilities, and overround %), with subtle blinking updates.
   - **Live Monitor 2 (`Screen_Center` — Agentic IDE + Project Preview Swap):** Procedural `<canvas>` displaying an agentic code/terminal session including the live matchday feed sync timestamp (`feed: synced 06:00 UTC · N fixtures`) when idle; when a user selects or hovers a project in the `Projects` tab (or jumps via Command Palette), crossfades cleanly to that project's real screenshot from `public/projects/`.
   - **Live Monitor 3 (`Screen_Right` — Football Tactical Pitch & xG Map):** Procedural `<canvas>` drawing a dark-slate tactical pitch for `matchday.featuredMatch` with team accents, expected goals (`xG`) summary bar, animated pass vectors, and shot-xG markers driven by `tacticalPlot`.
2. **Career Board (`Career_Hitbox` → `#experience`)**
   - Framed wall credentials / timeline board next to the desk.
   - Opens the **Experience, Education & Skills** drawer reading directly from the repo's existing experience/education/skills content files.
3. **Bookshelf (`Bookshelf_Hitbox` → `#books`)**
   - Built-in dark-oak shelving populated with 3D book volumes whose front/spine textures are generated from real cover images in `public/books/`.
   - Opens the **Books & Reading** drawer (with link *"Open full shelf ↗"* to `/books`).
   - **Per-Book Inspection:** While in the `bookshelf` camera preset, clicking any featured book mesh (`Book_Item_<NN>`) highlights that book in 3D and scrolls to/expands its corresponding entry in the drawer.
4. **Jersey Wall (`Jerseys_Hitbox` → `#about`)**
   - Dark-oak gallery wall with slim dark-wood shadow-box frames mounted in a dynamic slot system.
   - Initial 4 shirts driven by `src/content/jerseys.ts`:
     1. **Chelsea FC** — Home Shirt
     2. **Japan National Team** — Away Shirt
     3. **Hong Kong Representative Team** — Home Shirt
     4. **SK Sturm Graz** — Home Shirt
   - **Expandable Slot Architecture:** Blender exports reusable framed jersey slots (`Jersey_Slot_01` through `Jersey_Slot_06`), with unused slots hidden cleanly and textures bound dynamically at runtime from `jerseys[i].texturePath` (`public/jerseys/*.webp` or `.png`). Adding a 5th or 6th shirt—or swapping procedural kit art for real closet flat-lay photos—requires **only** editing `src/content/jerseys.ts` and dropping an image in `public/jerseys/` (zero Blender rebuild required).
   - **Per-Jersey Inspection:** While in the `jerseys` camera preset, clicking an individual framed shirt highlights it in 3D and focuses its card/story in the About & Jerseys drawer.

### 3.5 Live Matchday Data Feed Pipeline
- **Static-First, Zero Client Secrets:**
  - A daily GitHub Actions workflow (`.github/workflows/update-matchday.yml`, scheduled `0 6 * * *` UTC + `workflow_dispatch`) executes `scripts/fetch-matchday.mjs` to write `public/data/matchday.json` (`< 25 KB`) and commits only when fixture data changes.
  - **Pluggable Data Sources (Precedence Order):**
    1. `MATCHDAY_FEED_URL` (repository secret/variable): Fetches a pre-computed JSON feed of upcoming fixtures, market/closing-line odds, and devigged implied probabilities, normalizing it into the `MatchdaySnapshot` schema.
    2. `FOOTBALL_DATA_API_KEY` (optional free-tier fallback): Fetches upcoming Premier League / Champions League fixtures and standings from `football-data.org` v4 and computes clean baseline 1X2 implied probabilities + synthetic tactical pitch vectors in `scripts/fetch-matchday.mjs`.
    3. **Committed Seed Fallback:** If neither secret is configured or an upstream request fails, the script exits cleanly without overwriting the committed `public/data/matchday.json` seed so the Study always displays realistic matchday data.

### 3.6 Interactive Command Palette (`Cmd+K` / `Ctrl+K`)
- **Component:** `src/components/study/CommandPalette.tsx` — zero-dependency, accessible React 19 dialog styled in the `.study-hifi-ui` warm dark-study glass theme (dark charcoal surface, parchment text, warm clay focus ring, monospace shortcut hints).
- **Triggers:**
  - Global keyboard shortcut: `Cmd+K` (macOS) / `Ctrl+K` (Windows/Linux), plus `/` when focus is not inside an `<input>`, `<textarea>`, or `[contenteditable]`.
  - Clickable **`⌘K` pill** in both `<StudyHud>` and the `<WorkstationDrawer>` taskbar for mouse and mobile discoverability.
- **Command Groups & Actions:**
  1. **Navigate Study:** `Study Overview`, `Workstation — Projects`, `Workstation — Contact & Links`, `Career Board`, `Bookshelf`, `Jersey Wall`.
  2. **Jump to Item (Dynamic from `src/content/*`):** Fuzzy-search every project (zooms to Workstation, opens Projects tab, swaps `Screen_Center` to its screenshot), every framed jersey (zooms to Jersey Wall and highlights/opens that shirt), and every featured book (zooms to Bookshelf and focuses that book).
  3. **Room & Audio Controls:** `Toggle Banker's Lamp`, `Play / Stop Lofi Music`, `Next Lofi Track`, `Toggle Rain & Stadium Ambience`, `Switch to Lo-Fi Reading Mode` (`?reading=1`).
- **Keyboard & Focus Hygiene:** Arrow Up/Down cycles filtered results; `Enter` executes and closes; `Esc` closes the palette first without dismissing an open drawer underneath; traps focus while open and restores focus cleanly on close.

### 3.7 Audio System (Lofi + Rain/Stadium Ambience)
- **Muted by default** on every page load; audio contexts and `HTMLAudioElement` instances initialize/start strictly inside direct user click/tap handlers.
- **Two independent channels** controlled via `src/lib/study/audioManager.ts`:
  1. **Lofi Music Channel:** Loops through tracks defined in `src/content/audio.ts` (initially 1–2 lightweight royalty-free CC0/synthesized `.mp3`/`.opus` tracks stored in `public/audio/lofi/`, each `< 1.5 MB`, streamed on demand — NOT counted against initial `.glb` budgets). Supports Play/Stop and Next Track.
  2. **Ambience Channel:** Seamless looping rain-on-glass + subtle distant floodlit stadium hum (`public/audio/ambience/rain-stadium.mp3`, with Web Audio procedural rain + filtered stadium-bed fallback if the audio file is absent or fails to load).
- **Physical + HUD Sync:** Clicking the **vintage desk speaker / turntable (`Audio_Speaker_Hitbox`)** toggles Lofi playback and syncs immediately with the HUD audio widget and Command Palette state.

### 3.8 Asset Pipeline, Bake Settings & Size Budgets
- **Local Build Command:** `npm run scene:build` executes:
  1. Verifies Blender 4.x+ CLI (`blender --version`) and `gltf-transform` CLI.
  2. Runs headless Blender Python scripts in `blender/` to construct the room, integrate any `blender/assets/` CC0 hero props, apply `public/books/` covers, bake Cycles lighting using GPU/Apple Silicon Metal when available with **OpenImageDenoise**:
     - **Contact-Sheet Gates A–C:** Fast `16–32 samples` + OpenImageDenoise.
     - **Final Production Bakes:** `64–128 samples` + OpenImageDenoise at `2K` (desktop) and `1K` (mobile).
  3. Renders camera-matched `poster-desktop.webp` and `poster-mobile.webp` and exports raw `.glb` files.
  4. Runs `gltf-transform` optimization (dedup, prune, Draco mesh compression, WebP texture encoding) into `public/scene/`.
  5. Runs a budget-check script failing the build if limits are exceeded.
- **Hard Size Budgets (Committed to `public/scene/`):**
  - Desktop asset bundle (`study-desktop.glb` + `poster-desktop.webp` + stadium plate): **`< 8.0 MB` total**.
  - Mobile asset bundle (`study-mobile.glb` + `poster-mobile.webp` + mobile stadium plate): **`< 3.5 MB` total**.
  - Vercel production build (`npm run build`) MUST NOT invoke Blender or `gltf-transform`.

---

## 4. Target Files and Interfaces

### 4.1 Directory & File Map
```text
.github/
└── workflows/
    └── update-matchday.yml       # Daily static JSON refresh (never breaks deploy on API failure)

scripts/
└── fetch-matchday.mjs            # Pluggable matchday feed fetcher + devig/model normalizer

blender/
├── assets/                       # Optional verified CC0 hero props (.glb) baked into the room
├── config.py                     # Shared room dimensions, camera presets, material tokens, mesh names
├── build_greybox.py              # Phase 1 fast greybox room exporter
├── build_study.py                # Phase 2 full dark-oak Study geometry, lighting & Cycles bake pipeline
├── render_variations.py          # Headless Contact-Sheet variation renderer (Gates A, B, C)
├── make_contact_sheet.py         # Stitches 3-5 variations with labels into docs/previews/<gate>/contact-sheet.png
├── generate_stadium_plate.py     # Generates looping night-matchday stadium plate (Stamford Bridge / Kai Tak)
└── optimize_glb.mjs              # gltf-transform (Draco + WebP) optimizer & budget verifier

docs/
└── previews/
    ├── gate-a-layout-lighting/
    ├── gate-b-desk-stadium/
    ├── gate-c-jerseys-books/
    └── gate-d-ui-monitors/

public/
├── draco/                        # Self-hosted Draco decoder binaries (offline/CDN-free decoding)
├── data/
│   └── matchday.json             # Committed seed & daily auto-updated static matchday feed (< 25 KB)
├── scene/
│   ├── study-desktop.glb         # 2K baked + Draco/WebP (< 8.0 MB total desktop budget)
│   ├── study-mobile.glb          # 1K baked + Draco/WebP (< 3.5 MB total mobile budget)
│   ├── poster-desktop.webp       # Exact initial desktop camera render
│   ├── poster-mobile.webp        # Exact initial mobile camera render
│   ├── stadium-loop.mp4          # Compressed looping night-matchday stadium plate
│   └── stadium-poster.webp       # Instant static fallback for stadium window
├── jerseys/
│   ├── chelsea-home.webp         # Procedural/SVG-generated initially; user can drop in real photo anytime
│   ├── japan-away.webp
│   ├── hong-kong-home.webp
│   └── sturm-graz-home.webp
├── audio/
│   ├── lofi/
│   │   ├── midnight-study.mp3    # Self-hosted royalty-free lofi track(s), swappable via src/content/audio.ts
│   │   └── rain-on-oak.mp3
│   └── ambience/
│       └── rain-stadium.mp3      # Rain + distant stadium hum loop (with Web Audio fallback)
├── books/                        # Existing real book covers (PRESERVED)
└── projects/                     # Existing real project screenshots (PRESERVED)

src/
├── content/
│   ├── jerseys.ts                # NEW: Typed jersey wall catalog (initial 4 shirts + expandable slots)
│   ├── audio.ts                  # NEW: Typed lofi playlist & ambience track config
│   └── ...                       # Existing content modules (PRESERVED & consumed by drawers)
├── lib/
│   └── study/
│       ├── types.ts              # ZoneId, StudyMode, CameraPreset, InspectionTarget interfaces
│       ├── matchdayTypes.ts      # MatchdaySnapshot, MatchdayFixture, TacticalEventNode interfaces
│       ├── matchdayFallback.ts   # Bundled TypeScript seed fallback if /data/matchday.json is unreachable
│       ├── routing.ts            # ?room=1 / ?reading=1 + hash anchor parsing, WebGL2 & reduced-motion detection
│       ├── cameraPresets.ts      # DESKTOP_PRESETS & MOBILE_PRESETS synced with blender/config.py
│       ├── monitorCanvases.ts    # Live <canvas> renderers (Odds Board, Agentic IDE + Project Swap, Tactical Pitch)
│       └── audioManager.ts       # Muted-by-default dual-channel audio controller (Lofi + Rain/Stadium)
├── components/
│   └── study/
│       ├── StudyExperience.tsx   # Top-level Hi-Fi / Lo-Fi orchestrator for `/`
│       ├── StudyCanvas.tsx       # Vanilla Three.js lifecycle, GLTFLoader/DRACOLoader, raycasting, tweens
│       ├── StudyHud.tsx          # Hi-Fi top bar (Hi-Fi/Lo-Fi toggle, Audio widget, ⌘K trigger, Back to Study) + bottom dock
│       ├── CommandPalette.tsx    # Zero-dep React 19 Cmd+K / Ctrl+K study command palette
│       ├── StudyDrawer.tsx       # Warm dark-study accessible slide-over drawer container
│       ├── WorkstationDrawer.tsx # Tabbed OS drawer (Projects + Contact & Links) triggering Center Monitor swap
│       ├── CareerDrawer.tsx      # Experience, Education & Skills drawer
│       ├── BooksDrawer.tsx       # Bookshelf drawer + featured-book selection sync + link to /books
│       ├── JerseyAboutDrawer.tsx # About Me + interactive Jersey Wall showcase + per-jersey sync
│       └── ModeToggle.tsx        # Shared Hi-Fi / Lo-Fi switch used in both modes
└── app/
    ├── page.tsx                  # Updated to mount <StudyExperience> wrapping existing Lo-Fi home content
    ├── projects/page.tsx         # Preserved standalone Lo-Fi archive + "Back to Study" link
    └── books/page.tsx            # Preserved standalone Lo-Fi archive + "Back to Study" link
```

### 4.2 Core TypeScript Contracts

```ts
// src/lib/study/types.ts
export type StudyMode = "hifi" | "lofi";

export type ZoneId = "overview" | "workstation" | "career" | "bookshelf" | "jerseys";

export type HashAnchor = "about" | "experience" | "projects" | "books" | "contact";

export type WorkstationTab = "projects" | "contact";

export interface CameraPreset {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  parallaxScale: number;
}

// src/content/jerseys.ts
export interface JerseyItem {
  id: string;
  clubOrTeam: string;
  kitName: string;        // e.g. "Home Shirt", "Away Shirt"
  season?: string;
  note: string;           // Personal story / connection shown on inspect
  texturePath: string;    // e.g. "/jerseys/chelsea-home.webp" (drop-in photo override)
  accentColor: string;    // Hex accent for drawer badge/highlight
  aspectRatio?: number;   // Default 0.8 (portrait frame)
}

// src/content/audio.ts
export interface LofiTrack {
  id: string;
  title: string;
  artist: string;
  src: string;            // e.g. "/audio/lofi/midnight-study.mp3"
}

export interface StudyAudioConfig {
  lofiTracks: LofiTrack[];
  ambienceSrc: string;
}

// src/lib/study/matchdayTypes.ts
export interface MatchdayFixture {
  id: string;
  competition: string;    // e.g. "EPL", "UCL", "HKPL"
  kickoffIso: string;
  homeCode: string;       // e.g. "CHE"
  awayCode: string;       // e.g. "ARS"
  homeOdds: number;
  drawOdds: number;
  awayOdds: number;
  fairProbs: { home: number; draw: number; away: number }; // Devigged, sum = 1.0
  overroundPct: number;   // e.g. 2.4
  featured?: boolean;
}

export interface TacticalEventNode {
  x: number;              // 0..100 pitch length
  y: number;              // 0..100 pitch width
  toX?: number;
  toY?: number;
  xg?: number;            // Present for shot nodes
  team: "home" | "away";
}

export interface MatchdaySnapshot {
  updatedAtIso: string;
  sourceLabel: string;    // e.g. "Closing-Line Feed" | "Model Baseline"
  fixtures: MatchdayFixture[];
  featuredMatch: {
    fixtureId: string;
    homeXg: number;
    awayXg: number;
    tacticalPlot: TacticalEventNode[];
  };
}
```

### 4.3 Deterministic 3D Mesh Naming Contract (Blender ↔ Three.js)
Antigravity MUST enforce exact mesh/node names between `blender/build_study.py` and `StudyCanvas.tsx`:
- Zone hitboxes (invisible or low-poly raycast colliders with generous padding): `Hitbox_Workstation`, `Hitbox_Career`, `Hitbox_Bookshelf`, `Hitbox_Jerseys`.
- Dynamic monitor screen planes: `Screen_Left`, `Screen_Center`, `Screen_Right`.
- Exterior window layers: `Window_Stadium_Plate`, `Window_Glass`.
- Interactive micro-props: `Lamp_Hitbox`, `Lamp_Shade`, `Lamp_Glow_Pool`, `Audio_Speaker_Hitbox`, `Audio_Speaker_LED`, `Audio_Turntable_Platter`.
- Dynamic jersey wall slots: `Jersey_Slot_01` ... `Jersey_Slot_06` (each containing `Jersey_Canvas_0N` for runtime texture binding and `Jersey_Frame_0N`).
- Featured clickable books: `Book_Item_01` ... `Book_Item_08` mapped cleanly to featured book slugs from `src/content/*`.

---

## 5. Phased Implementation Plan

### Phase 0 — Live Reference Audit (`felixrieseberg.com`) & Repo Preflight
1. **Live Browser Exploration:** Open `https://felixrieseberg.com/?room=1` and `https://felixrieseberg.com/?reading=1` in Antigravity's browser tool at both **Desktop (`1440×900`)** and **Mobile (`390×844`)** viewports. Interact with the room directly (hover targets, click objects, inspect deep links such as `?room=1#posts`, test `Esc`/back exits, and toggle between `Hi-Fi` and `Lo-Fi`).
2. **Technical & UX Teardown:** Inspect the Network panel and DevTools (asset types, approximate transfer weights, poster-to-WebGL handoff, DOM/canvas layering, drawer positioning relative to zoomed 3D subjects, mobile ergonomics, and reduced-motion/fallback behavior).
3. **Synthesis Without Cloning:** Write `docs/reference-audit/felix-audit.md` (with annotated screenshots in `docs/reference-audit/`) translating concrete interaction mechanics and engineering patterns into actionable design targets for our **Football Study** — strictly adopting UX craft and technical architecture, never copying Felix's visual identity, room layout, copy, or assets.
4. **Repo & Toolchain Preflight:** Audit the existing repository (`src/content/*`, `src/app/*`, `public/books/`, `public/projects/`) and verify local `blender --version` (4.x+) and Node/npm versions, logging findings in `NOTES.md`.
5. **Phase 0 Checkpoint (HARD STOP):** Present `docs/reference-audit/felix-audit.md` and key screenshots to the user for review before writing any application or Blender code in Phase 1.

### Phase 1 — Repo Audit, App Shell, Routing & Greybox 3D Room
1. **Preflight:** Inspect existing repo files and verify local `blender --version` (4.x+) and Node/npm environment. Install `three`, `@types/three`, and dev-only `@gltf-transform/cli` / `@gltf-transform/core` / `@gltf-transform/extensions` (copying Draco decoder binaries into `public/draco/` so decoding requires zero external CDN).
2. **Routing & Shell:** Implement `src/lib/study/routing.ts`, `<StudyExperience>`, `<ModeToggle>`, and `<StudyHud>` supporting `?room=1` + `#about` / `#experience` / `#projects` / `#books` / `#contact` and `?reading=1` (preserving existing Lo-Fi site and `/projects`, `/books` routes).
3. **Greybox Blender Scene:** Write `blender/config.py` and `blender/build_greybox.py` exporting a lightweight greybox room `.glb` with all deterministic mesh names and camera presets synced to `src/lib/study/cameraPresets.ts` (desktop + mobile).
4. **Canvas & Drawers:** Build `<StudyCanvas>` (vanilla `three`, raycasting, hover cursors, clamped parallax, smooth camera tweens, clean WebGL disposal) and all 4 warm dark-study slide-over drawers wired to real existing `src/content/*` data (including tabbed `WorkstationDrawer` for Projects + Contact & Links, plus initial `src/content/jerseys.ts`).
5. **Phase 1 Checkpoint (Visual Audit + User Sign-Off):** Capture desktop (`1440×900`) and mobile (`390×844`) screenshots of overview + all 4 zoomed zones + Lo-Fi toggle, verify `npm run build` passes cleanly, and **STOP for user review** before Phase 2.

### Phase 2 — High-Craft Blender Study, Cycles Baking & Dynamic Asset Pipeline
1. **Gate A (Room Layout, Framing & Lighting Mood):** Render 3–5 distinct dark-oak Study variations (fast 16–32 sample denoised Cycles renders at desktop + mobile aspect), assemble `docs/previews/gate-a-layout-lighting/contact-sheet.png`, self-critique, and **STOP for user selection**.
2. **Gate B (Desk Props & Stadium Window Vista):** Render 3–5 variations of the workstation layout, green banker's lamp, vintage desk speaker/turntable (using procedural `bpy` or verified CC0 hero props in `blender/assets/`), and night-matchday stadium vista (mimicking Stamford Bridge / Kai Tak Stadium floodlights & stands), assemble `contact-sheet.png`, and **STOP for user selection**.
3. **Gate C (Jersey Wall, Kit Art & Bookshelf):** Generate crisp high-res procedural/SVG kit textures for Chelsea FC Home, Japan Away, Hong Kong Home, and SK Sturm Graz Home (`public/jerseys/*.webp`), bind real book covers from `public/books/`, render 3–5 wall/shelf variations, assemble `contact-sheet.png`, and **STOP for user selection**.
4. **Final Cycles Bake & Optimization:** Execute `npm run scene:build` using 64–128 denoised Cycles samples (GPU/Metal where available) to bake final `2K` desktop and `1K` mobile atlases, render camera-matched `poster-desktop.webp` and `poster-mobile.webp`, optimize via `gltf-transform` (Draco + WebP), and verify strict `< 8.0 MB` desktop / `< 3.5 MB` mobile budgets.
5. **Phase 2 Checkpoint (Visual Audit + User Sign-Off):** Inspect live browser renders on desktop & mobile, confirm poster-to-canvas alignment has zero visible jump, and **STOP for user review** before Phase 3.

### Phase 3 — Live Matchday Feed, Command Palette, Micro-Interactions, Audio & QA
1. **Gate D (Hi-Fi UI Chrome, Command Palette & Live Monitors):** Produce 3–5 browser screenshot variations refining the warm dark-study HUD/drawers, `<CommandPalette>` styling, and the 3 live procedural `<canvas>` monitor graphics (Odds Board, Agentic IDE + Project Swap, Tactical Pitch), assemble `contact-sheet.png`, and **STOP for user selection**.
2. **Live Matchday Data Feed & Monitor Wiring:**
   - Implement `scripts/fetch-matchday.mjs`, `.github/workflows/update-matchday.yml`, `src/lib/study/matchdayTypes.ts`, `src/lib/study/matchdayFallback.ts`, and initial committed `public/data/matchday.json`.
   - Implement `src/lib/study/monitorCanvases.ts` with throttled rendering, visibility-API pause, live `/data/matchday.json` rendering on `Screen_Left` and `Screen_Right`, sync status on `Screen_Center`, and smooth `Screen_Center` swap to each project's real screenshot (`public/projects/*`) when inspecting projects.
3. **Interactive Command Palette (`Cmd+K` / `Ctrl+K`):** Build `src/components/study/CommandPalette.tsx` wired to all zones, dynamic items (projects, jerseys, books), and room/audio toggles, reachable via keyboard shortcut (`Cmd+K` / `Ctrl+K` / `/`) and HUD/Workstation taskbar buttons.
4. **Stadium Window Loop & Entry Settle:** Wire `Window_Stadium_Plate` looping night-matchday video/shader plate + subtle rain streaks, and tune the instant poster crossfade + skippable ~1.2s camera settle.
5. **Micro-Interactions & Audio Engine:**
   - Clickable **green banker's lamp** toggling warm desk illumination.
   - Clickable **individual framed jerseys** (while zoomed into Jersey Wall) and **featured books** (while zoomed into Bookshelf) synced bidirectionally with their drawers.
   - Muted-by-default **Lofi + Rain/Stadium audio engine** (`src/lib/study/audioManager.ts`) synced between the HUD widget, Command Palette, and clickable **vintage desk speaker / turntable** prop (with subtle glow/platter animation while playing).
6. **Final QA & Polish:** Run full TypeScript/ESLint/Next.js production build checks, Lighthouse/performance checks, keyboard & screen-reader accessibility pass, and desktop/mobile visual audit before final handoff.

---

## 6. Edge Cases and Error Handling

- **WebGL2 Unavailable or Context Lost:** Detect WebGL2 support before initializing `THREE.WebGLRenderer`; if unavailable, seamlessly redirect/render `Lo-Fi` (`?reading=1`) with a subtle non-intrusive badge explaining why. Attach a `webglcontextlost` listener to fall back cleanly to `poster-*.webp` or offer one-click switch to `Lo-Fi` without crashing the page.
- **`prefers-reduced-motion: reduce`:** Defaults bare `/` to `Lo-Fi`. If a user explicitly opts into `?room=1` with reduced motion enabled, disable pointer parallax, skip the 1.2s camera settle, snap camera presets instantaneously (or via quick opacity crossfade), and pause ambient video/monitor animations.
- **Mobile Safari / iOS Audio & Video Restrictions:** Never call `audio.play()` outside a direct click/tap event handler; catch and swallow autoplay rejections on `Window_Stadium_Plate` video (`muted`, `playsInline`, `loop`) and fall back immediately to `stadium-poster.webp` + subtle shader rain so the window never renders black.
- **Missing, Stale, or User-Swapped Assets:**
  - If `/data/matchday.json` is unreachable, corrupted, or missing fields, fall back silently to `src/lib/study/matchdayFallback.ts` so `Screen_Left` and `Screen_Right` never render `NaN` or blank rows.
  - If a jersey image in `public/jerseys/` fails to load, render a clean fallback kit placeholder canvas texture with the club name and `accentColor` rather than leaving a broken black frame.
  - If a project lacks a screenshot in `public/projects/`, keep the Agentic IDE canvas active on `Screen_Center` showing that project's title, stack, and summary.
  - If `public/audio/ambience/rain-stadium.mp3` or a lofi track fails to load, gracefully degrade to synthesized Web Audio rain/pink-noise ambience and display a subtle unavailable state without throwing unhandled promise rejections.
- **Command Palette & Shortcut Collisions:** `Cmd+K` / `Ctrl+K` calls `event.preventDefault()` cleanly, `/` never triggers while typing inside form inputs, pressing `Esc` closes the palette before any underlying drawer, and switching to `Lo-Fi` mode cleanly closes the palette. Mobile tap targets inside `<CommandPalette>` MUST be at least `44px` tall with full-width scroll containment.
- **Resize, Orientation Flip & Memory Hygiene:** Re-evaluate desktop vs. mobile preset table on viewport resize/orientation change, debounce canvas resize, pause `requestAnimationFrame` when `document.hidden` is `true` or when in `Lo-Fi` mode, and dispose all Three.js geometries, materials, `CanvasTexture`s, and `DRACOLoader` workers on unmount.
- **Drawer & Deep-Link Edge Cases:** Unknown hash anchors (e.g., `?room=1#foo`) resolve safely to `overview`. Rapidly clicking multiple zones cancels the active tween cleanly without overshooting or desyncing the URL hash from the open drawer.

---

## 7. Acceptance Criteria

### Functional & Routing
- [ ] Bare `/` opens in **`Hi-Fi`** (`?room=1`) on WebGL2-capable desktop and mobile browsers, and automatically falls back to **`Lo-Fi`** (`?reading=1`) when WebGL2 is unavailable or `prefers-reduced-motion: reduce` is set.
- [ ] `?room=1#about`, `?room=1#experience`, `?room=1#projects`, `?room=1#books`, and `?room=1#contact` each deep-link directly to the matching camera preset and open drawer (with `#projects` and `#contact` opening their respective tabs inside the unified Workstation drawer).
- [ ] Toggling `Hi-Fi` ↔ `Lo-Fi` persists preference, updates `?room=1` ↔ `?reading=1`, keeps `Lo-Fi` on its existing `next-themes` light/dark editorial theme, and keeps `Hi-Fi` on its warm dark-study UI palette.
- [ ] Existing standalone `/projects` and `/books` routes remain fully functional and linked from their drawers with a working return link to the Study.

### 3D Craft, Interactivity & Mobile
- [ ] All 4 Contact-Sheet Gates (**A, B, C, D**) were executed with **3–5 distinct visual variations**, documented in `docs/previews/`, and approved by the user prior to final baking/polish.
- [ ] Desktop (`1440×900`) and Mobile (`390×844`) each use tailored camera presets with smooth transitions, clamped parallax, zero wall/backface clipping, and working one-tap bottom quick-jump pills.
- [ ] `scripts/fetch-matchday.mjs` runs locally with zero secrets (producing valid fallback/seed JSON) and supports `MATCHDAY_FEED_URL` / `FOOTBALL_DATA_API_KEY` when configured in GitHub Actions; `Screen_Left` (Odds Board) and `Screen_Right` (Tactical Pitch) render live fixtures and xG/tactical plots from `public/data/matchday.json`.
- [ ] Selecting or hovering a project in the Workstation drawer (or via Command Palette) swaps `Screen_Center` cleanly to that project's real screenshot from `public/projects/`.
- [ ] `Cmd+K` / `Ctrl+K`, `/`, and HUD/Workstation triggers open `<CommandPalette>` cleanly on desktop and mobile; fuzzy-searching any zone, project, jersey, book, or room/audio toggle executes and syncs the 3D scene, camera, and URL hash.
- [ ] Bookshelf displays real covers from `public/books/` and supports clicking individual featured books while zoomed in.
- [ ] Jersey Wall renders **Chelsea FC** (home), **Japan** (away), **Hong Kong** (home), and **SK Sturm Graz** (home) from `src/content/jerseys.ts` + `public/jerseys/`, supports clicking individual framed shirts while zoomed in, and allows adding a new shirt or replacing a texture file without editing Blender scripts.
- [ ] Banker's lamp clicks toggle desk lighting; desk speaker/turntable clicks toggle self-hosted lofi music synced with the muted-by-default HUD player and Command Palette; rain + stadium ambience toggles independently.
- [ ] Exterior window renders the looping Stamford Bridge / Kai Tak Stadium night-matchday vista behind rain-streaked glass with zero black-frame flicker.

### Performance, Assets & Accessibility
- [ ] `npm run scene:build` runs end-to-end locally with Blender 4.x+ and `gltf-transform`, producing committed `public/scene/` assets strictly **`< 8.0 MB` (desktop)** and **`< 3.5 MB` (mobile)**.
- [ ] `poster-desktop.webp` and `poster-mobile.webp` match the initial WebGL camera angle and crossfade smoothly with zero blocking splash screen.
- [ ] Full keyboard navigation (`Tab`, `Enter`/`Space`, `Esc`, `Cmd+K`/`Ctrl+K`), ARIA labels/roles on drawers, palette, and HUD controls, and focus trapping/restoration work cleanly without touching a mouse.
- [ ] `npm run lint`, TypeScript typecheck (`npx tsc --noEmit`), and `npm run build` succeed with zero errors and zero runtime console errors on Vercel-compatible static/Next.js output.
