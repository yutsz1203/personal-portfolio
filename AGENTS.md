<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# AGENTS.md — Football Study Portfolio (`Hi-Fi` / `Lo-Fi`)

`SPEC.md` is the architectural source of truth for this repository. Follow every rule below without exception.

## 1. Hard Boundaries (Never Violate)
- **Preserve existing site data & routes:** Never delete or destructively rewrite `src/content/*`, `public/books/*`, `public/projects/*`, or the standalone `/projects` and `/books` routes.
- **Vanilla `three` only:** Never install `@react-three/fiber` or `@react-three/drei`. Keep all WebGL code isolated in client components under `src/components/study/` and `src/lib/study/`.
- **Blender stays local:** Never invoke Blender or `gltf-transform` during `npm run build` (Vercel runs a pure Next.js build using committed `public/scene/` assets).
- **Theme separation:** Keep `Lo-Fi` (`?reading=1`) on the repo's existing `next-themes` light/dark editorial theme. Lock `Hi-Fi` (`?room=1`) HUD, drawers, and Command Palette to `.study-hifi-ui` warm dark-study styling.
- **No blocking intros or autoplay:** Never add a splash screen, progress blocker, or auto-playing audio. Always crossfade from camera-matched `poster-{desktop,mobile}.webp`.
- **Deterministic mesh names:** Blender scripts and Three.js MUST strictly match `SPEC.md` Section 4.3 (`Hitbox_Workstation`, `Hitbox_Career`, `Hitbox_Bookshelf`, `Hitbox_Jerseys`, `Screen_Left/Center/Right`, `Window_Stadium_Plate`, `Window_Glass`, `Lamp_*`, `Audio_*`, `Jersey_Slot_01..06`, `Book_Item_01..08`).

## 2. Visual Verification Rule (Every Build)
Never declare a task, checkpoint, or UI/3D fix complete based on code or terminal output alone:
1. Run `npx tsc --noEmit`, `npm run lint`, and `npm run build` and resolve all errors.
2. Start the app locally and capture + visually inspect screenshots at **both Desktop (`1440×900`) and Mobile (`390×844`)** viewports.
3. Check the browser console for zero runtime errors, zero unhandled promise rejections, and zero missing assets/404s.

## 3. Contact-Sheet Gates (Mandatory Human Sign-Off)
At **Gate A** (Layout & Lighting), **Gate B** (Desk Props & Stadium Vista), **Gate C** (Jersey Wall, Kit Art & Bookshelf), and **Gate D** (Hi-Fi UI Chrome, Command Palette & Live Monitors):
1. Produce **3 to 5 genuinely distinct variations** (`docs/previews/<gate>/var-1.png` ... `var-5.png`) varying composition, lighting mood, proportions, or layout — never trivial tint tweaks.
2. Stitch labeled variations into `docs/previews/<gate>/contact-sheet.png`.
3. Inspect the contact sheet visually and present a concise critique comparing focal hierarchy, contrast, readability, mood, and mobile framing, with a clear recommendation.
4. **HARD STOP:** Pause and wait for explicit user approval (chosen winner or hybrid direction) before running high-res Cycles bakes or advancing to the next gate/phase. Never self-approve a gate.

## 4. Blender, CC0 Props & Asset Budgets
- **Fast iteration vs. final bake:** Use `16–32` Cycles samples + OpenImageDenoise for Gates A–C; use `64–128` samples + OpenImageDenoise (GPU/Apple Silicon Metal when available) for final `2K` desktop / `1K` mobile bakes.
- **Hybrid CC0 props:** Script room architecture, paneling, desk, shelving, monitor bezels, and frames in `bpy`. You may import verified CC0 low-poly `.glb` hero props (banker's lamp, chair, turntable, mug) into `blender/assets/` and bake them into the room; log source + license in `blender/assets/CREDITS.md`.
- **Hard size budgets:** Final committed `public/scene/` bundle MUST stay strictly `< 8.0 MB` (desktop `2K`) and `< 3.5 MB` (mobile `1K`). `npm run scene:build` MUST fail if budgets are exceeded.

## 5. Session Continuity (`NOTES.md`)
Maintain a concise `NOTES.md` in the repo root recording:
- Active phase/gate status and exact approved variations from each Contact-Sheet Gate.
- Local tool versions (Blender, Node, `gltf-transform`) and synced camera preset coordinates.
- Any known quirks, fallbacks, or deferred items for the next phase.
