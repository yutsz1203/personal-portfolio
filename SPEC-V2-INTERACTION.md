# SPEC-V2-INTERACTION.md — Diegetic Trading-Desk Layout, Props & Navigation Revamp

## 1. Purpose, Branding & Preservation Guardrails

This delta spec upgrades the interactive layer, desk/wall layout, and HUD chrome of the **Hi-Fi 3D Room (`?room=1`)** from generic slide-over drawers into **diegetic, keyboard- and click-driven football props** inspired by Felix Rieseberg's interactive room.

### Strict Branding & Copy Rule
- **Zero "Study" copy anywhere:** Remove all occurrences of the word `Study` from visible UI text, page titles, HUD labels, buttons, tooltips, Command Palette labels, and mobile sheets.
- **Top-left brand mark:** Strictly `MERVIN YU` (never `MERVIN YU · STUDY`).
- **Return & Mode Labels:** Use `Hi-Fi` and `Lo-Fi` everywhere — return controls read **`BACK TO HI-FI · ESC`** (desktop) and **`← HI-FI`** (mobile); standalone `/projects` and `/books` return links read **`← Back to Hi-Fi`**.

### Preserve Unchanged (Do NOT Regress)
- **Visual Craft:** Keep existing dark-oak wood textures, warm night-room lighting, Cycles/WebGL color grading, camera easing/zooming, and pointer/touch tilting feel intact.
- **Window & Hero Jersey Symmetry:** Keep the **Kai Tak Stadium** night-matchday vista centered behind the desk and the **4 hero framed jerseys** flanking the window in the exact Overview composition (**Chelsea FC Home** & **Hong Kong Home** on left; **Japan Away** & **SK Sturm Graz Home** on right).
- **Existing Books Desk Stack:** Keep the current far-right desk book stacks and reading behavior; only add keyboard arrow-key (`↑↓` / `←→`) cycling on top of it.
- **Core Infrastructure:** Preserve `?room=1` / `?reading=1` routing, `Lo-Fi` editorial mode (`next-themes`), standalone `/projects` and `/books` routes, `public/data/matchday.json` feed pipeline, `Cmd+K` Command Palette, and self-hosted `audioManager.ts` (muted by default).
- **Layout Cleanups:** Replace the desk turntable with the **Vintage Commentary Radio** in the far-right rear desk slot. Do **NOT** restore the bookshelf.

---

## 2. Top-Level Navigation & 1-to-1 Spatial Map

The **Hi-Fi** room uses **5 top-level tabs**, each mapping cleanly to one primary zone and URL hash:

| # | Nav Tab | Hash Anchor | Primary 3D Zone | Diegetic Prop & Role |
| :- | :--- | :--- | :--- | :--- |
| 1 | **`ABOUT`** | `#about` | **Desk Mid-Left** | **MacBook** — Interactive Football Scouting Profile (`PROFILE` · `CAREER & EDU` · `ONLINE` + CLI prompt) |
| 2 | **`PROJECTS`** | `#projects` | **Desk Center + Right** | **Ultrawide Monitor + Vertical Monitor + Matchday Programme Rack** |
| 3 | **`SKILLS`** | `#skills` | **Desk Far-Left** | **Matchday Squad Sheet** (brass-clipped leather clipboard with 5 real skill categories) |
| 4 | **`BOOKS`** | `#books` | **Desk Far-Right** | **Stacked Books** (existing desk stacks + newly added arrow-key cycling) |
| 5 | **`COLLECTIONS`** | `#collections` | **Window Flank + Left & Right Side Walls** | **4 Hero Jerseys + Extended Jersey/Scarf Wall** (left), **Match Ticket Pinboard** (right), **"My Best XI" Tactical Board** (right) |
| *(Ambient)* | — | — | **Desk Left / Far-Right Rear** | **Green Banker's Lamp** (warm desk lighting toggle) & **Vintage Commentary Radio** (physical audio/station tuner synced to HUD + `Cmd+K`) |

*Backward-compatibility hash redirects:* `#contact` → `#about` (opens `ONLINE` tab on MacBook); `#experience` → `#about` (opens `CAREER & EDU` tab on MacBook); `#jerseys` → `#collections` (`jerseys` sub-view).

---

## 3. Room Spatial Layout (Desk + Both Side Walls)

```text
                       [   KAI TAK STADIUM WINDOW   ]
  ┌────────────────────┬────────────────────────────┬────────────────────┐
  │ LEFT WINDOW FLANK  │                            │ RIGHT WINDOW FLANK │
  │  Chelsea Home      │                            │  Japan Away        │
  │  Hong Kong Home    │                            │  Sturm Graz Home   │
  ├────────────────────┴────────────────────────────┴────────────────────┤
  │ LEFT SIDE WALL              TRADING DESK              RIGHT SIDE WALL│
  │                                                                      │
  │ • Extended Jersey    [Far-Left]   Matchday Squad      • Match Ticket │
  │   & Scarf Gallery                 Sheet Clipboard       Pinboard     │
  │   Rail               [Mid-Left]   MacBook + Green       (real stubs) │
  │                                   Banker's Lamp                      │
  │                      [Center]     Ultrawide Monitor   • Wall-Mounted │
  │                                   + Programme Rack      "My Best XI" │
  │                                   (lower-right edge)    Tactical     │
  │                      [Mid-Right]  Vertical Monitor      Board        │
  │                                   (aligned w/ right                  │
  │                                    window mullion)                   │
  │                      [Far-Right]  Stacked Books (front)              │
  │                                   + Vintage Commentary               │
  │                                     Radio (rear corner)              │
  └──────────────────────────────────────────────────────────────────────┘
```

### Critical Framing Rule (Overview Camera)
- The **Ultrawide Monitor** sits low and centered on the desk so the Kai Tak Stadium pitch and illuminated stands remain clearly visible above it.
- The **Vertical Monitor** aligns cleanly with the **right window mullion** so it never slices across the middle of the pitch.
- The **MacBook** sits slightly lower and angled inward on the mid-left, lit warmly by the **Green Banker's Lamp** behind it.
- The **Vintage Commentary Radio** sits in the far-right rear corner behind the book stacks (angled slightly inward), visually balancing the banker's lamp on the opposite side with a subtle warm amber dial glow when active.
- Moving the **Tactical Board** off the desk onto the **Right Side Wall** gives the far-left **Matchday Squad Sheet** clipboard clean visual breathing room.

---

## 4. Prop-by-Prop Diegetic Interaction Specs

### 4.1 `ABOUT` — MacBook Interactive Scouting Profile (`#about`)
- **3D Surface:** High-DPI interactive `CanvasTexture` rendered directly on `Screen_MacBook` (no heavy side drawer on desktop).
- **Content Structure (3 Switchable Tabs via Click, `Tab`, or `1`/`2`/`3`):**
  1. **`PROFILE` (Scouting Report):** Analyst dossier header (Name, Location, Role Focus, Availability badge), scrollable bio prose (`↑↓` or mouse wheel), and concise analytical strength tags (no gamified numeric stat bars).
  2. **`CAREER & EDU`:** Scrollable Education & Experience timeline pulled directly from existing `src/content/*` data (degree, exchange, scholarships, roles).
  3. **`ONLINE`:** Navigable external/contact links (GitHub, LinkedIn, Email with click-to-copy feedback, Resume/CV). Pressing `L` jumps directly to `ONLINE` links; `↑↓` selects and `Enter` opens/copies.
- **Interactive Mini-Prompt (`>`):** Anchored along the bottom bar of the MacBook screen. Accepts direct keyboard typing when zoomed into `ABOUT` (without interfering with `Esc` or `Cmd+K`):
  - Supported commands: `help`, `profile`, `career`, `online`, `projects`, `skills`, `books`, `collections`, `bestxi`, `lamp`, `radio`, `sound`, `clear`.
  - Mouse users never need the CLI—every tab, scroll region, and link is directly clickable on the screen via UV-mapped raycast hit testing.

### 4.2 `PROJECTS` — Trading Desk Monitors + Matchday Programme Rack (`#projects`)
- **Physical "Cassette + TV" Loop:**
  - **Matchday Programme Rack (`Programme_Rack`)** sits tucked beside the lower-right edge of the Ultrawide Monitor holding vertical numbered project dossiers (`Programme_Item_01` ... `Programme_Item_0N`, e.g., `NO. 01 BET-LENS`, `NO. 02 HKFPL`, `NO. 03 UCL-OPT`, `NO. 04 ROBO-ADVISOR`) generated from existing `src/content/*` projects.
  - **Hover:** Smoothly nudges the hovered programme upward (`+0.025m`) out of its wooden slot with a subtle rim highlight.
  - **Select (Click programme OR press `↑↓` while in `PROJECTS`):** Smoothly pulls the selected dossier forward/angled out of the rack and immediately updates **both** trading monitors:
    - **`Screen_Ultrawide`:** Switches from idle matchday/xG overview to the selected project's real screenshot/media from `public/projects/` (or rich rendered showcase if no image). Pressing `←→` cycles media/overview slides; `Enter` opens the live link / GitHub repo or full project page (`/projects`).
    - **`Screen_Vertical`:** Switches from idle live **1X2 & Asian Handicap Odds / Devig Ladder** (fed by `public/data/matchday.json`) to that project's scrollable **Scouting Sheet** (tech stack, architecture highlights, quantitative metrics, and links).
  - **Idle / Deselect (`0` or clicking active programme again):** Returns the dossier to its slot and restores the live trading dashboard (`Screen_Ultrawide` xG/match overview + `Screen_Vertical` live odds/devig ladder).

### 4.3 `SKILLS` — Matchday Squad Sheet Clipboard (`#skills`)
- **3D Prop (`SquadSheet_Clipboard`):** Brass-clipped dark-leather clipboard resting angled on the far-left desk surface, holding a cream technical squad sheet with subtle pitch-watermark header and crisp high-DPI `CanvasTexture` (`SquadSheet_Paper`).
- **Data Source:** Reads directly from the existing `src/content/*` skills data using the exact 5 categories:
  1. **Languages** (Python, TypeScript, R)
  2. **Data & ML** (pandas, NumPy, scikit-learn, Apache Airflow, dbt, Metabase)
  3. **Web Development** (React, Tailwind CSS, Next.js)
  4. **Databases** (PostgreSQL, MySQL, Redis)
  5. **Tools & Infrastructure** (Git, GitHub, Claude Code, Linux, Vercel, Docker, Postman)
- **Interactions (Click + Keyboard):**
  - Top index tabs (`ALL` + 5 category tabs) selectable by click or keys `1`–`6` (or `Tab`), filtering/highlighting rows right on the paper texture.
  - Selecting a skill row (`↑↓` or click) updates a crisp footer stamp on the clipboard listing which project(s) use that skill; pressing `Enter` (or clicking the linked project pill) pans straight to `PROJECTS` and pulls that project's programme out of the rack.

### 4.4 `BOOKS` — Far-Right Desk Stacks (`#books`)
- **Preserved Behavior:** Retain the existing far-right desk book stacks, real cover textures from `public/books/`, slide-out/inspection animation, and `/books` link.
- **Delta Enhancement:** Add full keyboard navigation while zoomed into `BOOKS`:
  - `↑↓` or `←→` cycles through the featured books in the stacks (sliding/highlighting the active book smoothly and syncing the compact bookplate card).
  - `Enter` toggles expanded notes / opens `/books` archive link; `Esc` returns to Hi-Fi overview.

### 4.5 `COLLECTIONS` — Jerseys & Scarves, Match Tickets & "My Best XI" (`#collections`)
Clicking **`COLLECTIONS`** (or clicking any collection prop directly from Overview) supports **3 dedicated camera sub-views**, switchable via direct 3D clicks, `Tab`, or slim sub-view pills (`JERSEYS & SCARVES` | `MATCH TICKETS` | `MY BEST XI`):

1. **Sub-view 1: Jerseys & Scarves (`collections-jerseys`)**
   - Frames the **4 hero jerseys flanking the window** plus the **Left Side Wall** extended jersey & scarf gallery rail.
   - Clicking or pressing `←→` highlights individual framed shirts or hanging scarves with a warm picture-light accent and updates a slim, non-blocking museum plaque card with the item's story.
   - Driven by `src/content/jerseys.ts` (extended with optional `scarves` array and `wallLocation: "window" | "left-wall"`).

2. **Sub-view 2: Match Ticket Pinboard (`collections-tickets`) — Right Side Wall**
   - Oak-framed deep-green felt pinboard mounted on the right side wall displaying authentic **real matchday ticket stubs** (e.g., Stamford Bridge, SK Sturm Graz 2025, Hong Kong / Kai Tak matches) pinned with brass tacks and a stadium lanyard/pins.
   - Clicking or pressing `←→` gently lifts/tilts the active ticket stub forward off the felt and updates a slim caption card (match, stadium, date, personal memory).
   - Driven by `src/content/tickets.ts` (SVG/`CanvasTexture` ticket generator with optional image override so adding new matches requires zero Blender rebuild).

3. **Sub-view 3: "My Best XI" Tactical Board (`collections-bestxi`) — Right Side Wall**
   - The existing dark-oak magnetic **Tactical Board** mounted on the right side wall beside the Match Ticket Pinboard.
   - Displays 11 terracotta/tan player magnets (`BestXI_Magnet_01..11`) positioned in the active formation with crisp surname + kit number labels and dashed tactical lines on `BestXI_Pitch_Canvas`.
   - Clicking top formation/preset tabs (e.g., `ALL-TIME XI` | `CHELSEA XI`) or pressing `1` / `2` glides the magnets smoothly to the new lineup.
   - Clicking or pressing `←→` selects an individual player magnet, highlighting it in 3D and updating a slim caption card with the player's position, club/era, and personal note.
   - Driven by `src/content/bestXI.ts` (read-only showcase; updating lineups requires editing only TypeScript data).

### 4.6 Ambient Interactive Prop — Vintage Commentary Radio (Far-Right Desk Rear)
- **Visual Design:** Compact 1970s walnut-and-brass football commentary table radio with a woven speaker grille (subtle round football crest badge), two knurled brass knobs, telescopic brass antenna, and a warm amber glass frequency dial (`Audio_Radio_Dial`) with a red tuner needle (`Audio_Radio_Needle`).
- **Diegetic Audio Control (Muted by Default):**
  - Clicking the radio body or power/volume knob (`Audio_Radio_Hitbox`) toggles playback on/off, smoothly illuminating the warm amber dial backlight when playing and dimming it when off.
  - Clicking the tuning dial/knob cycles audio stations (`FM 88.5 · LOFI`, `FM 94.3 · NIGHT BEATS`, `AM 1080 · STADIUM RAIN`), sliding `Audio_Radio_Needle` physically along the frequency scale and syncing bidirectionally with `audioManager.ts`, the HUD `SOUND` control, and `Cmd+K`.
  - Audio strictly initializes/starts inside direct user click/tap handlers (never auto-plays on load).

---

## 5. HUD Chrome & Responsive Overlay Contract

### 5.1 Desktop (`>= 768px`) — Felix-Style Restraint
- **Remove the bottom-center 5-pill navigation dock.**
- **Top-Left:** `MERVIN YU` (clicking resets smoothly to `overview`).
- **Top-Right:** Crisp uppercase monospace tabs: `ABOUT` · `PROJECTS` · `SKILLS` · `BOOKS` · `COLLECTIONS`, with an inverted high-contrast active pill on the current tab.
- **Bottom-Right:**
  - Row 1 (above utilities): Dynamic single-line contextual hotkey hint matching the active zone (e.g., Overview: `Click any object · ⌘K search · 1–5 navigate`; Projects: `↑↓ pick dossier · ←→ slides · Enter opens · Esc back`; About: `Tab switch · ↑↓ scroll · L links · Type command · Esc back`).
  - Row 2: Compact utility pills: **`BACK TO HI-FI · ESC`** (shown only when zoomed in) · `⌘K` · `LAMP` · `SOUND` (shows active radio station when playing) · `LO-FI`.
- **Zero Heavy Side Drawers on Desktop:**
  - `ABOUT`, `PROJECTS`, and `SKILLS` are read and operated **directly on their 3D prop canvases**.
  - `BOOKS` and `COLLECTIONS` use only a slim, non-blocking floating caption/bookplate card anchored cleanly away from the focused prop.

### 5.2 Mobile (`< 768px`) — Felix-Style Top Bar
- **Top Bar (Safe-Area Aware, Single Clean Header):**
  - Left/Center: Compact uppercase monospace nav tabs (`ABOUT` · `PROJECTS` · `SKILLS` · `BOOKS` · `COLLECTIONS`) sized cleanly for `390px` viewports (tight tracking + subtle horizontal overflow scroll if viewport `< 360px` so labels never wrap onto two lines).
  - Right: Two circular translucent icon buttons matching Felix's mobile header — **Sound toggle** (speaker icon synced to the Commentary Radio) and **Lo-Fi toggle** (reader/page icon).
- **No Bottom Nav Dock:** Keeps the lower viewport clear above iOS Safari / Android Chrome browser toolbars.
- **Subtle Bottom-Left Controls:** Low-contrast **`← HI-FI`** pill when zoomed in, or compact `LAMP` / `⌘K` icon pill in Overview.
- **Readable Mobile Inspection Sheets:** When zoomed into any zone on `< 768px`, present a clean, swipeable/collapsible warm-dark bottom sheet synced bidirectionally with the focused 3D prop so visitors on phones can read every detail effortlessly without pinching tiny 3D screens.

---

## 6. Data Schemas & Deterministic 3D Mesh Contract

### 6.1 New & Extended Content Files
```ts
// src/content/tickets.ts
export interface MatchTicketItem {
  id: string;
  matchTitle: string;       // e.g. "Chelsea vs Ipswich Town"
  competition: string;      // e.g. "Premier League"
  stadium: string;          // e.g. "Stamford Bridge"
  location: string;         // e.g. "London, UK"
  dateLabel: string;        // e.g. "13 APR 2025"
  accentColor: string;      // Ticket header stripe color
  note: string;             // Personal matchday memory
  imageOverride?: string;   // Optional real photo/scan in public/tickets/
}

// src/content/bestXI.ts
export interface BestXIPlayer {
  id: string;
  name: string;             // Display surname on board, e.g. "Hazard"
  fullName: string;
  number: number;
  position: string;         // e.g. "LW", "CDM", "GK"
  x: number;                // 0..100 pitch coordinate
  y: number;                // 0..100 pitch coordinate
  clubOrEra: string;
  note: string;
}

export interface BestXIPreset {
  id: string;               // e.g. "all-time" | "chelsea"
  label: string;            // e.g. "ALL-TIME XI"
  formation: string;        // e.g. "4-3-3"
  players: BestXIPlayer[];  // Exactly 11 players
}
```
- Extend `src/content/jerseys.ts` with `wallLocation: "window" | "left-wall"` and an optional `SCARVES` export (`id`, `label`, `clubOrTeam`, `colors`, `note`, `texturePath`).
- Extend `src/content/audio.ts` with `stationFreq` labels (e.g. `FM 88.5`, `FM 94.3`, `AM 1080`) mapped to the Commentary Radio dial positions.

### 6.2 Updated Deterministic Mesh Names (Blender ↔ Three.js)
- **Trading Desk Screens:** `Screen_MacBook`, `Screen_Ultrawide`, `Screen_Vertical` (replacing `Screen_Left`, `Screen_Center`, `Screen_Right`).
- **Desk Interactive Props:**
  - `Hitbox_About_MacBook`
  - `Hitbox_Projects_Desk`, `Programme_Rack`, `Programme_Item_01` ... `Programme_Item_06`
  - `Hitbox_Skills_Clipboard`, `SquadSheet_Paper`
  - `Hitbox_Books_Stack`, `Book_Item_01` ... `Book_Item_08` (preserved)
  - `Lamp_Hitbox`, `Lamp_Shade`, `Lamp_Glow_Pool` (preserved)
  - `Audio_Radio_Hitbox`, `Audio_Radio_Dial`, `Audio_Radio_Needle`, `Audio_Radio_Knob` (replaces any `Audio_Turntable_*` / `Audio_Speaker_*` meshes)
- **Walls & Collections:**
  - Window Flank (preserved): `Jersey_Slot_01` ... `Jersey_Slot_04`
  - Left Side Wall: `Hitbox_Collections_LeftWall`, `Jersey_Slot_05` ... `Jersey_Slot_08`, `Scarf_Slot_01` ... `Scarf_Slot_04`
  - Right Side Wall:
    - `Hitbox_Collections_Tickets`, `Pinboard_Frame`, `Ticket_Stub_01` ... `Ticket_Stub_06`
    - `Hitbox_Collections_BestXI`, `BestXI_Board_Frame`, `BestXI_Pitch_Canvas`, `BestXI_Magnet_01` ... `BestXI_Magnet_11`

---

## 7. Implementation Sequence & Verification Checklist

### Step 1 — Geometry & Camera Rig Update (Preserve Existing Lighting/Mood)
1. Replace the 3 equal desk monitors with **MacBook (mid-left)** + **Ultrawide Monitor (center)** + **Vertical Monitor (mid-right aligned to right window mullion)**.
2. Replace the turntable with the **Vintage Commentary Radio** tucked into the far-right rear desk corner behind the book stacks; replace the far-left desk tactical board with the angled **Matchday Squad Sheet** leather clipboard; add the walnut **Matchday Programme Rack** beside the Ultrawide Monitor.
3. Populate the **Left Side Wall** with the extended jersey/scarf rail and mount the **Match Ticket Pinboard** + **"My Best XI" Tactical Board** cleanly on the **Right Side Wall**.
4. Update `DESKTOP_PRESETS` and `MOBILE_PRESETS` in the existing `cameraPresets.ts` for: `overview`, `about`, `projects`, `skills`, `books`, `collections-jerseys`, `collections-tickets`, and `collections-bestxi`.
5. Rebuild `.glb` + camera-matched `poster-{desktop,mobile}.webp` verifying `< 8.0 MB` (desktop) and `< 3.5 MB` (mobile) budgets.

### Step 2 — Diegetic Canvases & Content Wiring
1. Create `src/content/tickets.ts`, `src/content/bestXI.ts`, and extend `src/content/jerseys.ts` and `src/content/audio.ts` (keeping existing `src/content/*` bio, experience, education, skills, projects, and books intact).
2. Implement interactive UV-mapped canvas and prop controllers:
   - `MacBookScoutingCanvas` (`PROFILE` / `CAREER & EDU` / `ONLINE` + CLI prompt + direct click/scroll/key support).
   - `TradingMonitorsController` (idle xG + live `matchday.json` odds/devig ladder ↔ active project screenshot + scouting sheet triggered by Programme Rack lift animation).
   - `SquadSheetCanvas` (5 exact skill categories, `ALL` + `1–6` filters, project jump links).
   - `CommentaryRadioController` (power/station dial toggle, backlit amber filament glow, smooth red tuner needle slide synced bidirectionally with `audioManager.ts`).
   - `TicketPinboardController` & `BestXIBoardController` (clickable/arrow-keyable stubs and gliding player magnets).
3. Layer `↑↓` / `←→` arrow-key cycling onto the existing `BOOKS` desk-stack controller.

### Step 3 — Desktop & Mobile HUD Overhaul, Copy Scrub & QA
1. Scrub all visible copy, titles, buttons, ARIA labels, Command Palette entries, and `/projects` / `/books` return links so **zero instances of `Study`** remain; brand strictly as `MERVIN YU` and `Hi-Fi` / `Lo-Fi` (`BACK TO HI-FI · ESC`, `← HI-FI`, `← Back to Hi-Fi`).
2. Replace desktop HUD with top-left `MERVIN YU`, 5 top-right tabs (`ABOUT · PROJECTS · SKILLS · BOOKS · COLLECTIONS`), bottom-right contextual hotkey hints + utility pills, and remove desktop heavy side drawers.
3. Implement mobile (`< 768px`) top navigation bar (`ABOUT · PROJECTS · SKILLS · BOOKS · COLLECTIONS` + circular `Sound` and `Lo-Fi` icon buttons on top-right, zero bottom nav dock) + swipeable warm-dark inspection sheets.
4. Sync `Cmd+K` Command Palette with the new 5 tabs, projects, skills, books, jerseys, match tickets, Best XI presets, and radio station controls.

### Acceptance Criteria (Visual + Functional Gate)
- [ ] Zero visible occurrences of the word `Study` anywhere in the UI, page titles, buttons, tooltips, Command Palette, or `/projects` & `/books` return links; top-left brand reads `MERVIN YU` and return controls read `BACK TO HI-FI · ESC` (desktop) / `← HI-FI` (mobile).
- [ ] Overview desktop (`1440×900`) preserves the exact warm lighting, dark-oak look, 4 hero window jerseys, and unobstructed center Kai Tak Stadium pitch (Vertical Monitor cleanly aligned to right mullion).
- [ ] All 5 top-nav tabs (`ABOUT`, `PROJECTS`, `SKILLS`, `BOOKS`, `COLLECTIONS`) plus `COLLECTIONS` sub-views glide smoothly and update URL hashes cleanly without remounting WebGL.
- [ ] `ABOUT` MacBook supports clicking tabs/links, scrolling, `L` shortcut, and typing CLI commands directly on screen.
- [ ] `PROJECTS` Programme Rack physically lifts dossiers on hover/select (`↑↓` or click), updating both Ultrawide and Vertical monitors simultaneously.
- [ ] `SKILLS` Matchday Squad Sheet renders all 5 existing skill categories with interactive filtering (`1–6`) and skill-to-project jumps.
- [ ] `BOOKS` retains existing desk-stack interactions plus working `↑↓` / `←→` keyboard cycling.
- [ ] `COLLECTIONS` smoothly switches between Jerseys/Scarves (window + left wall), Match Ticket Pinboard (right wall), and Best XI Tactical Board (right wall) with clickable/arrow-keyable items.
- [ ] **Vintage Commentary Radio** sits cleanly in the far-right rear desk corner, starts muted/dimmed, lights up its amber dial and slides its red needle across stations on click, and stays fully synced with the HUD `SOUND` control and `Cmd+K`.
- [ ] Mobile (`390×844`) renders the clean top nav bar + circular `Sound` & `Lo-Fi` icon toggles with zero bottom-dock clutter and readable inspection sheets.
- [ ] `npx tsc --noEmit`, `npm run lint`, and `npm run build` pass with zero errors and zero runtime console errors; `public/scene/` stays strictly under `8.0 MB` desktop / `3.5 MB` mobile.
