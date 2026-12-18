# NOTES.md — Football Study Portfolio (`Hi-Fi` / `Lo-Fi`)

## 1. Current Phase & Gate Status
- **Active Phase:** Phase 0 — Live Reference Audit & Local Repo/Toolchain Preflight (**COMPLETE — awaiting user approval to begin Phase 1**).
- **Reference Audit:** [`docs/reference-audit/felix-audit.md`](docs/reference-audit/felix-audit.md) (with 8 reference screenshots in `docs/reference-audit/`).
- **Contact-Sheet Gates:**
  - Gate A (Room Layout, Framing & Lighting Mood): `Pending`
  - Gate B (Desk Props & Stadium Window Vista): `Pending`
  - Gate C (Jersey Wall, Kit Art & Bookshelf): `Pending`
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

## 4. Camera Preset Coordinates (To Be Synced in Phase 1)
Placeholder table to populate once `blender/config.py` and `src/lib/study/cameraPresets.ts` are created in Phase 1:

| Preset | Desktop Position `[x, y, z]` | Desktop Target `[x, y, z]` | Desktop FOV | Mobile Position `[x, y, z]` | Mobile Target `[x, y, z]` | Mobile FOV |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `overview` | `TBD (Phase 1)` | `TBD` | `TBD` | `TBD` | `TBD` | `TBD` |
| `workstation` | `TBD (Phase 1)` | `TBD` | `TBD` | `TBD` | `TBD` | `TBD` |
| `career` | `TBD (Phase 1)` | `TBD` | `TBD` | `TBD` | `TBD` | `TBD` |
| `bookshelf` | `TBD (Phase 1)` | `TBD` | `TBD` | `TBD` | `TBD` | `TBD` |
| `jerseys` | `TBD (Phase 1)` | `TBD` | `TBD` | `TBD` | `TBD` | `TBD` |

---

## 5. Known Quirks, Fallbacks & Notes for Phase 1
1. **Toolchain Ready for Phase 1:** `Blender 5.3.1`, `three@^0.187.0`, `@gltf-transform/*@4.5.1`, `sharp@^0.35.6`, and self-hosted Draco decoders in `public/draco/` are installed and `npx tsc --noEmit` passes. Note: system `python3` (`3.14.6`) does not have Pillow (`PIL`), so use Node `sharp` (or `ffmpeg`) for stitching contact sheets in Phase 2/3.
2. **Featured Books vs. 8 Shelf Slots (`Book_Item_01..08`):** `src/content/books.ts` has 3 books marked `featured: true`, whereas `SPEC.md` Section 4.3 maps 8 clickable shelf volumes (`Book_Item_01..08`). In Phase 1/2, map the 3 `featured: true` books plus 5 curated titles from `books.ts` (e.g., *How to Win the Premier League*, *Beyer On Speed*, *Inside the Black Box*, *Superforecasting*, *Meditations*) without modifying `src/content/books.ts`.
3. **Projects Without Screenshots:** `ib-paper-trading-engine` and `home-advantage-investigation` do not define an `image` in `src/content/projects.ts`; per `SPEC.md` Section 6, `Screen_Center` will stay in Agentic IDE mode showing the project's title, stack, and summary when inspected.
