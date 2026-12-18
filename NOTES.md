# NOTES.md — Football Study Portfolio (`Hi-Fi` / `Lo-Fi`)

## 1. Current Phase & Gate Status
- **Active Phase:** Phase 2 — High-Craft Blender Study, Cycles Baking & Dynamic Asset Pipeline (**COMPLETE — awaiting user sign-off before Phase 3**).
- **Reference Audit:** [`docs/reference-audit/felix-audit.md`](docs/reference-audit/felix-audit.md) (with 8 reference screenshots in `docs/reference-audit/`).
- **Phase 1 Deliverables:**
  - Routing & mode persistence (`src/lib/study/types.ts`, `src/lib/study/routing.ts`): `?room=1` + `#about` / `#experience` / `#projects` / `#books` / `#contact`, `?reading=1`, `localStorage`, WebGL2 & `prefers-reduced-motion` fallback.
  - Greybox Blender room (`blender/config.py`, `blender/build_greybox.py`): exported `public/scene/study-desktop.glb` (`182 KB`), `study-mobile.glb` (`182 KB`), `poster-desktop.webp` (`24 KB`), `poster-mobile.webp` (`20 KB`) with all deterministic mesh names from `SPEC.md` Section 4.3.
  - Vanilla Three.js `<StudyCanvas>` (`src/components/study/StudyCanvas.tsx`): self-hosted `/draco/`, `ACESFilmicToneMapping`, `SRGBColorSpace`, capped DPR, raycasting, clamped pointer parallax, cancellable `850ms` quintic tweens, `350ms` poster crossfade + skippable `1.2s` entry settle, `Esc`/click-outside return, `webglcontextlost`, full resource disposal.
  - `.study-hifi-ui` HUD & 4 drawers (`StudyExperience`, `StudyHud`, `ModeToggle`, `StudyDrawer`, `WorkstationDrawer`, `CareerDrawer`, `BooksDrawer`, `JerseyAboutDrawer`) + `src/content/jerseys.ts` + *"Back to Study"* links on `/projects` and `/books`.
- **Contact-Sheet Gates:**
  - Gate A (Room Layout, Framing & Lighting Mood): **APPROVED & REFINED** — **Var 1 (Classic Symmetry · Warm Amber Library, tightened `4.10m` width × `2.95m` height, `FOV 48°` seated desk framing)** with 4 locked layout refinements: **(1) no desk chair**, **(2) 4 framed jerseys flanking the Kai Tak window at `±1.64m` (2×1 left, 2×1 right)**, **(3) Tabletop Magnetic Tactical Board (`Tactical_Board_Root` + `Tactical_Puck_01..11`) on left-front desk**, **(4) 2 horizontal hardcover book stacks (`Book_Item_01..08`) on right-front desk** (replacing the right-wall bookcase).
  - Gate B (Desk Props & Stadium Window Vista): **APPROVED** — Kai Tak Stadium night matchday with crisp unobstructed `啟德` South Stand + Victoria Harbour night skyline + elevated floodlit green pitch + live animated stadium canvas (scrolling touchline LED perimeter ad board, twinkling harbour + gliding ferry, floodlight shimmer, crowd flashes) & GLSL rain-streak window shader + Poly Haven CC0 PBR wood/floor/rug + sculpted curved emerald banker's lamp & walnut turntable with animated `Audio_Tonearm_Pivot` + high-tech quant/IDE/tactical monitors.
  - Gate C (Jersey Wall, Kit Art & Desk Book Stacks): **APPROVED** — **Var 4 (Deep Backlit Shadow-Box)** with **all 4 real football shirts** (Chelsea FC 2012/13 SAMSUNG, Japan Adidas Originals Away, Hong Kong Nike Red Diamond with number/tag removed, SK Sturm Graz Black Chevron PUNTIGAMER — zero kit numbers, mounted in `public/jerseys/*.webp`) and **all 8 real covers** from `public/books/` on `Book_Item_01..08` stacked on the right desk with interactive hover pull-out and click stand-up inspection.
  - **Natural Room Redesign (Approved: Var 2 — Warm Taupe Plaster + Matte Wainscot · Satin American Walnut Desk):**
    - Contact sheet rendered in [`docs/previews/natural-redesign/contact-sheet.png`](docs/previews/natural-redesign/contact-sheet.png) (4 variations comparing plaster, desk wood, curtains, and chiaroscuro lighting).
    - **Production Cycles Lightmap Pipeline (`blender/build_study.py` + `blender/optimize_glb.mjs`):**
      - Static architecture (`Baked_Room_Shell`, 62 meshes) and static desk/props (`Baked_Desk_Furniture`, 56 meshes) baked via Cycles `COMBINED` (`BakeUV`, AgX tonemapping, `exposure=0.14`) at `2048×2048` (`Lamp-ON`, embedded in GLB) and `1024×1024` (`Lamp-OFF`, `room-baked-off.webp` `20 KB` + `desk-baked-off.webp` `22 KB`), smoothly crossfaded in real time in `StudyCanvas.tsx` when toggling the Banker's Lamp.
      - Includes pleated linen curtains (`rough_linen`), matte limewash plaster (`painted_plaster_wall`), calm matte wainscot (`fine_grained_wood`), satin American walnut desk (`american_walnut_veneer`), cast-iron radiator, stoneware mug, cloth-bound books, chalkboard tactical board (`blender/assets/tactical_board_surface.png`), jewel-emerald banker's lamp, and night-graded Kai Tak Stadium plate (zero neon jersey halo strips).
    - **Final Production Build (`npm run scene:build`):**
      - Desktop bundle: **`2.86 MB / 8.00 MB` limit** (`study-desktop.glb` `2.38 MB` + `poster-desktop.webp` `85 KB` + `stadium-poster.webp` `365 KB` + `bakedOff` `42 KB`) — **PASSED**.
      - Mobile bundle: **`2.13 MB / 3.50 MB` limit** (`study-mobile.glb` `1.66 MB` + `poster-mobile.webp` `78 KB` + `stadium-poster.webp` `365 KB` + `bakedOff` `42 KB`) — **PASSED**.
    - Football-centric `CareerDrawer.tsx` updated with Transfermarkt-style **Club History & Match Log**, **Academy & Loan Spell**, and interactive **Tactical Shape** pitch zones synced to the 3D magnetic pucks.
  - Gate D (Hi-Fi HUD, Drawers, Command Palette & Live Monitors): `Pending`

---

## 2. Local Toolchain & Hardware Preflight
- **Node.js:** `v26.7.0`
- **npm:** `11.19.0`
- **Architecture / GPU:** Apple Silicon `arm64`, **Apple M2** (10-core GPU, **Metal 3** — compatible with Blender Cycles Metal GPU acceleration + OpenImageDenoise once Blender is installed)
- **Blender:** `Blender 5.3.1` (`/opt/homebrew/bin/blender` → `/Applications/Blender.app`, built with Metal + macOS `arm64`)
- **`gltf-transform`:** `4.5.1` (installed as devDependency via `@gltf-transform/{cli,core,extensions,functions}`, plus `draco3dgltf@^1.5.9` and `sharp@^0.35.6`)
- **`three`:** `^0.187.0` + `@types/three@^0.187.0` (self-hosted Draco decoders `draco_decoder.js`, `draco_decoder.wasm`, `draco_wasm_wrapper.js` copied into `public/draco/`)
- **`ffmpeg`:** Available at `/opt/homebrew/bin/ffmpeg` (for Phase 2/3 stadium plate video encoding)
- **Python:** `3.14.6` (note: `PIL` / Pillow is not installed in system Python; use Node `sharp` or Blender's built-in image APIs for contact-sheet stitching)

---

## 3. Existing Repository Audit
- **Framework & Core Packages (`package.json`):**
  - `next`: `^16.2.12` (App Router)
  - `react` / `react-dom`: `19.2.4`
  - `tailwindcss`: `^4` (`@tailwindcss/postcss`), `tw-animate-css`: `^1.4.0`
  - `motion`: `^12.43.0`
  - `next-themes`: `^0.4.6`
  - `lucide-react`: `^1.27.0`, `react-icons`: `^5.7.0`, `radix-ui`: `^1.6.7`, `shadcn`: `^4.16.0`, `@vercel/analytics`: `^2.0.1`
- **Routes Preserved:**
  - `src/app/layout.tsx` (`Inter` + `Source_Serif_4`, `ThemeProvider`, `NavBar`, `Footer`, `Analytics`)
  - `src/app/page.tsx` (Hero, Experience, Projects, Skills & Technologies, Education, Books)
  - `src/app/projects/page.tsx` (standalone Projects archive)
  - `src/app/books/page.tsx` (standalone Books archive)
- **Content Data Inventory (`src/content/`):**
  - `profile.ts`: Mervin Yu, Data Science Graduate (CUHK First Class Honours, minor in Risk Management Science), `/mervin.webp`, email/LinkedIn/GitHub/LeetCode.
  - `experience.ts`: 3 entries (Rivermap, Optix Solutions, Securities and Futures Commission of Hong Kong).
  - `education.ts`: 3 entries (CUHK, Graz University of Technology exchange, La Salle College).
  - `skills.ts`: 5 groups (`Languages`, `Data & ML`, `Web Development`, `Databases`, `Tools & Infrastructure`), 22 typed `SkillSlug` items.
  - `projects.ts`: 9 projects (`3` marked `featured: true`: `football-prediction-engine`, `robo-advisor`, `fpl-data-pipeline`). `7` screenshots exist in `public/projects/`; `2` projects have no `image` (`ib-paper-trading-engine`, `home-advantage-investigation`).
  - `books.ts`: 31 books (`3` marked `featured: true`: `孫子兵法`, `Just Keep Buying`, `Atomic Habits`). All `31` cover files exist in `public/books/`.
- **Preserved TypeScript Interfaces (`src/content/types.ts`):**
  - `DateRange`, `TextSegment`, `RichText`, `Image`, `Education`, `Experience`, `Project`, `Book`, `SkillSlug`, `Skill`, `SkillGroup`, `Profile`.

---

## 4. Camera Preset Coordinates (Synced 1:1 Between `blender/config.py` & `src/lib/study/cameraPresets.ts`)
Three.js Y-up right-handed meters (`X_b = X, Y_b = -Z, Z_b = Y` in Blender; `sensor_fit = 'VERTICAL'`):

| Preset | Desktop Position `[x, y, z]` | Desktop Target `[x, y, z]` | Desktop FOV | Mobile Position `[x, y, z]` | Mobile Target `[x, y, z]` | Mobile FOV |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `overview_start` (poster) | `[0.0, 1.34, 0.64]` | `[0.0, 1.34, -1.55]` | `47.6` | `[0.0, 1.44, 1.36]` | `[0.0, 1.10, -1.55]` | `64` |
| `overview` | `[0.0, 1.32, 0.56]` | `[0.0, 1.34, -1.55]` | `computeDesktopOverviewFov(aspect)` (`47.6` @ `1.60`) | `[0.0, 1.40, 1.22]` | `[0.0, 1.10, -1.55]` | `64` |
| `OrbitControls` bounds | Azimuth `±79°`, Polar `52°–104°` | Distance `0.32–2.75 m` | Room clamped (`X ±1.82`, `Z -1.95..1.45`) | — | — | — |
| `workstation` | `[0.22, 1.18, 0.12]` | `[0.34, 1.06, -1.52]` | `40` | `[0.0, 1.24, 0.72]` | `[0.0, 0.74, -1.50]` | `56` |
| `career` (left-desk tactical board) | `[-0.42, 1.18, -0.58]` | `[-0.72, 0.94, -1.32]` | `38` | `[-0.62, 1.24, -0.45]` | `[-0.92, 0.72, -1.32]` | `54` |
| `bookshelf` (right-desk book stacks) | `[1.28, 1.24, -0.34]` | `[1.06, 0.88, -1.28]` | `40` | `[0.88, 1.28, -0.32]` | `[0.88, 0.68, -1.28]` | `54` |
| `jerseys` (front flanks) | `[0.48, 1.56, 1.28]` | `[0.38, 1.50, -2.23]` | `50` | `[0.0, 1.56, 1.55]` | `[0.0, 1.04, -2.23]` | `62` |

---

## 5. Known Quirks, Fallbacks & Notes for Phase 1
1. **Toolchain Ready for Phase 1:** `Blender 5.3.1`, `three@^0.187.0`, `@gltf-transform/*@4.5.1`, `sharp@^0.35.6`, and self-hosted Draco decoders in `public/draco/` are installed and `npx tsc --noEmit` passes. Note: system `python3` (`3.14.6`) does not have Pillow (`PIL`), so use Node `sharp` (or `ffmpeg`) for stitching contact sheets in Phase 2/3.
2. **Featured Books vs. 8 Shelf Slots (`Book_Item_01..08`):** `src/content/books.ts` has 3 books marked `featured: true`, whereas `SPEC.md` Section 4.3 maps 8 clickable shelf volumes (`Book_Item_01..08`). In Phase 1/2, map the 3 `featured: true` books plus 5 curated titles from `books.ts` (e.g., *How to Win the Premier League*, *Beyer On Speed*, *Inside the Black Box*, *Superforecasting*, *Meditations*) without modifying `src/content/books.ts`.
3. **Projects Without Screenshots:** `ib-paper-trading-engine` and `home-advantage-investigation` do not define an `image` in `src/content/projects.ts`; per `SPEC.md` Section 6, `Screen_Center` will stay in Agentic IDE mode showing the project's title, stack, and summary when inspected.
