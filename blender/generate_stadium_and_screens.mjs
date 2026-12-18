#!/usr/bin/env node
/**
 * Generates ultra-crisp, high-tech quant/football monitor preview textures
 * (`blender/assets/screens/screen_{left,center,right}.png`, 1280x800) so
 * Gate B v2 renders show Bloomberg / Cursor / Opta-grade screen realism.
 */

import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const SCREENS_DIR = path.resolve("blender/assets/screens");
fs.mkdirSync(SCREENS_DIR, { recursive: true });

function esc(s) {
  return String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function buildHighTechOddsSvg() {
  const W = 1280;
  const H = 800;
  const rows = [
    ["EPL", "CHE vs ARS", "20:00", "2.18", "3.42", "3.28", "44.6%", "28.4%", "27.0%", "+3.4%", "#34d399", 0.45],
    ["UCL", "BAY vs INT", "20:00", "1.76", "3.88", "4.35", "54.9%", "24.9%", "20.2%", "+1.8%", "#34d399", 0.55],
    ["EPL", "LIV vs MCI", "16:30", "2.44", "3.52", "2.82", "39.7%", "27.5%", "32.8%", "-0.6%", "#f87171", 0.40],
    ["HKPL", "KIT vs LEE", "19:30", "1.94", "3.48", "3.65", "49.4%", "27.5%", "23.1%", "+2.9%", "#34d399", 0.49],
    ["AUT", "STU vs RBU", "18:30", "2.28", "3.36", "3.08", "42.3%", "28.7%", "29.0%", "+1.2%", "#34d399", 0.42],
    ["EPL", "NEW vs TOT", "14:00", "2.05", "3.65", "3.35", "46.9%", "26.3%", "26.8%", "-0.3%", "#94a3b8", 0.47],
    ["UCL", "RMA vs PSG", "20:00", "2.12", "3.55", "3.22", "45.5%", "27.1%", "27.4%", "+2.1%", "#34d399", 0.46],
  ];

  const rowMarkup = rows
    .map((r, i) => {
      const y = 166 + i * 62;
      const bg = i === 0 ? "#0f2236" : i % 2 === 0 ? "#0b121b" : "#0e1621";
      const border = i === 0 ? "#2563eb" : "#182433";
      const barW = Math.round(r[11] * 140);
      return `
        <rect x="24" y="${y}" width="840" height="52" rx="5" fill="${bg}" stroke="${border}" stroke-width="1"/>
        <rect x="34" y="${y + 14}" width="46" height="22" rx="3" fill="#172a40"/>
        <text x="57" y="${y + 30}" text-anchor="middle" fill="#60a5fa" font-family="monospace" font-size="13" font-weight="700">${r[0]}</text>
        <text x="96" y="${y + 31}" fill="#f1f5f9" font-family="monospace" font-size="16" font-weight="700">${r[1]}</text>
        <text x="218" y="${y + 31}" fill="#64748b" font-family="monospace" font-size="13">${r[2]}</text>
        <text x="292" y="${y + 31}" fill="#86efac" font-family="monospace" font-size="15" font-weight="700">${r[3]}</text>
        <text x="364" y="${y + 31}" fill="#cbd5e1" font-family="monospace" font-size="15">${r[4]}</text>
        <text x="436" y="${y + 31}" fill="#fdba74" font-family="monospace" font-size="15">${r[5]}</text>
        <rect x="504" y="${y + 19}" width="140" height="12" rx="3" fill="#17212e"/>
        <rect x="504" y="${y + 19}" width="${barW}" height="12" rx="3" fill="#38bdf8"/>
        <text x="660" y="${y + 31}" fill="#e2e8f0" font-family="monospace" font-size="14">${r[6]}</text>
        <text x="734" y="${y + 31}" fill="#94a3b8" font-family="monospace" font-size="13">${r[7]}</text>
        <text x="804" y="${y + 31}" fill="${r[10]}" font-family="monospace" font-size="15" font-weight="700">${r[9]}</text>`;
    })
    .join("");

  return `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.38"/>
        <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.02"/>
      </linearGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="#070c12"/>
    <!-- Top Terminal Bar -->
    <rect width="${W}" height="52" fill="#0d1520"/>
    <line x1="0" y1="52" x2="${W}" y2="52" stroke="#1e2d40" stroke-width="1.5"/>
    <circle cx="28" cy="26" r="6" fill="#22c55e"/>
    <text x="46" y="32" fill="#f8fafc" font-family="monospace" font-size="17" font-weight="700">QUANT-ODDS TERMINAL // CLOSING-LINE &amp; DEVIG ENGINE</text>
    <text x="980" y="32" fill="#38bdf8" font-family="monospace" font-size="14">OVERROUND: 2.14% · SYNC 06:00 UTC</text>

    <!-- KPI Strip -->
    <rect x="24" y="68" width="200" height="58" rx="6" fill="#0d1622" stroke="#1b2b3d"/>
    <text x="38" y="90" fill="#64748b" font-family="monospace" font-size="12">MODEL CLV (30D)</text>
    <text x="38" y="116" fill="#34d399" font-family="monospace" font-size="22" font-weight="700">+2.84%</text>

    <rect x="238" y="68" width="200" height="58" rx="6" fill="#0d1622" stroke="#1b2b3d"/>
    <text x="252" y="90" fill="#64748b" font-family="monospace" font-size="12">SHARP CONSENSUS</text>
    <text x="252" y="116" fill="#38bdf8" font-family="monospace" font-size="22" font-weight="700">PINNACLE</text>

    <rect x="452" y="68" width="200" height="58" rx="6" fill="#0d1622" stroke="#1b2b3d"/>
    <text x="466" y="90" fill="#64748b" font-family="monospace" font-size="12">BRIER SCORE</text>
    <text x="466" y="116" fill="#f8fafc" font-family="monospace" font-size="22" font-weight="700">0.1842</text>

    <rect x="666" y="68" width="198" height="58" rx="6" fill="#0d1622" stroke="#1b2b3d"/>
    <text x="680" y="90" fill="#64748b" font-family="monospace" font-size="12">KELLY FRACTION</text>
    <text x="680" y="116" fill="#fbbf24" font-family="monospace" font-size="22" font-weight="700">0.25x</text>

    <!-- Table Header -->
    <text x="34" y="152" fill="#64748b" font-family="monospace" font-size="12">COMP   FIXTURE       UTC     1      X      2       IMPLIED PROB BAR        P(H)     P(D)    EDGE</text>
    ${rowMarkup}

    <!-- Right Analytics Panel: Implied Probability Movement Chart -->
    <rect x="886" y="68" width="370" height="330" rx="8" fill="#0b131e" stroke="#1b2b3d"/>
    <text x="904" y="96" fill="#e2e8f0" font-family="monospace" font-size="14" font-weight="700">CHE vs ARS · LINE MOVEMENT</text>
    <text x="904" y="116" fill="#38bdf8" font-family="monospace" font-size="12">DEVIGGED HOME WIN PROBABILITY (24H)</text>
    <!-- Gridlines -->
    <line x1="904" y1="160" x2="1236" y2="160" stroke="#172434" stroke-dasharray="4 4"/>
    <line x1="904" y1="220" x2="1236" y2="220" stroke="#172434" stroke-dasharray="4 4"/>
    <line x1="904" y1="280" x2="1236" y2="280" stroke="#172434" stroke-dasharray="4 4"/>
    <line x1="904" y1="340" x2="1236" y2="340" stroke="#172434"/>
    <polygon points="904,285 950,278 996,262 1042,270 1088,236 1134,218 1180,204 1236,184 1236,340 904,340" fill="url(#areaGrad)"/>
    <polyline points="904,285 950,278 996,262 1042,270 1088,236 1134,218 1180,204 1236,184" fill="none" stroke="#38bdf8" stroke-width="3"/>
    <circle cx="1236" cy="184" r="5" fill="#38bdf8"/>
    <text x="1172" y="172" fill="#34d399" font-family="monospace" font-size="13" font-weight="700">44.6% ▲</text>

    <!-- Bottom Right: Poisson Scoreline Matrix -->
    <rect x="886" y="414" width="370" height="356" rx="8" fill="#0b131e" stroke="#1b2b3d"/>
    <text x="904" y="442" fill="#e2e8f0" font-family="monospace" font-size="14" font-weight="700">POISSON SCORELINE MATRIX</text>
    <text x="904" y="464" fill="#64748b" font-family="monospace" font-size="12">λ_H = 1.84 · λ_A = 1.21 · ρ = -0.08</text>
    ${[0, 1, 2, 3]
      .map((r) =>
        [0, 1, 2, 3]
          .map((c) => {
            const vals = [
              ["6.1%", "7.4%", "4.5%", "1.8%"],
              ["11.2%", "13.6%", "8.2%", "3.3%"],
              ["10.3%", "12.5%", "7.6%", "3.1%"],
              ["6.3%", "7.7%", "4.6%", "1.9%"],
            ];
            const hi = (r === 1 && c === 1) || (r === 2 && c === 1) || (r === 1 && c === 0);
            const fill = hi ? "#13344d" : "#0e1926";
            const stroke = hi ? "#38bdf8" : "#19283a";
            return `<rect x="${906 + c * 82}" y="${486 + r * 64}" width="74" height="54" rx="5" fill="${fill}" stroke="${stroke}"/>
              <text x="${943 + c * 82}" y="${508 + r * 64}" text-anchor="middle" fill="#64748b" font-family="monospace" font-size="11">${r}-${c}</text>
              <text x="${943 + c * 82}" y="${528 + r * 64}" text-anchor="middle" fill="${hi ? "#7dd3fc" : "#cbd5e1"}" font-family="monospace" font-size="14" font-weight="700">${vals[r][c]}</text>`;
          })
          .join(""),
      )
      .join("")}

    <!-- Bottom Status Strip -->
    <rect x="24" y="616" width="840" height="154" rx="8" fill="#0b131e" stroke="#1b2b3d"/>
    <text x="42" y="644" fill="#94a3b8" font-family="monospace" font-size="13" font-weight="700">SIGNAL LOG · POWER DEVIG + DIXON-COLES CALIBRATION</text>
    <text x="42" y="676" fill="#34d399" font-family="monospace" font-size="13">[06:00:02] ✓ CHE vs ARS  fair_H=0.446  mkt_H=0.431  edge=+3.4%  stake=0.82u</text>
    <text x="42" y="704" fill="#38bdf8" font-family="monospace" font-size="13">[06:00:04] ✓ KIT vs LEE  fair_H=0.494  mkt_H=0.479  edge=+2.9%  stake=0.64u</text>
    <text x="42" y="732" fill="#e2e8f0" font-family="monospace" font-size="13">[06:00:06] ✓ RMA vs PSG  fair_H=0.455  mkt_H=0.442  edge=+2.1%  stake=0.48u</text>
    <text x="42" y="758" fill="#64748b" font-family="monospace" font-size="12">PIPELINE HEALTH: 99.8% · ZERO STALE LINES · NEXT CRON 06:00 UTC</text>
  </svg>`;
}

function buildHighTechIdeSvg() {
  const W = 1280;
  const H = 800;
  const files = [
    ["src/", "#94a3b8", 0],
    ["  models/", "#94a3b8", 0],
    ["    dixon_coles.py", "#38bdf8", 1],
    ["    devig_power.ts", "#f8fafc", 0],
    ["    xg_calibrator.py", "#94a3b8", 0],
    ["  pipelines/", "#94a3b8", 0],
    ["    fpl_ingest.py", "#94a3b8", 0],
    ["    closing_lines.ts", "#94a3b8", 0],
    ["  portfolio/", "#94a3b8", 0],
    ["    robo_advisor.py", "#94a3b8", 0],
    ["    ib_execution.py", "#94a3b8", 0],
    ["  tests/", "#94a3b8", 0],
    ["    test_pricing.py", "#34d399", 0],
  ];
  const fileMarkup = files
    .map(
      ([name, col, active], i) => `
      ${active ? `<rect x="12" y="${88 + i * 32}" width="212" height="28" rx="4" fill="#1e293b"/>` : ""}
      <text x="24" y="${107 + i * 32}" fill="${col}" font-family="monospace" font-size="14">${esc(name)}</text>`,
    )
    .join("");

  const code = [
    ["#94a3b8", "01  # Bivariate Dixon-Coles Matchday Pricing Engine"],
    ["#c084fc", "02  import numpy as np"],
    ["#c084fc", "03  from scipy.optimize import minimize"],
    ["#64748b", "04"],
    ["#38bdf8", "05  def tau_correction(x: int, y: int, lh: float, la: float, rho: float):"],
    ["#f8fafc", "06      if x == 0 and y == 0: return 1.0 - (lh * la * rho)"],
    ["#f8fafc", "07      if x == 0 and y == 1: return 1.0 + (lh * rho)"],
    ["#f8fafc", "08      if x == 1 and y == 0: return 1.0 + (la * rho)"],
    ["#f8fafc", "09      if x == 1 and y == 1: return 1.0 - rho"],
    ["#34d399", "10      return 1.0"],
    ["#64748b", "11"],
    ["#38bdf8", "12  def price_match(home_att: float, away_def: float, hfa: float = 0.24):"],
    ["#f8fafc", "13      lam_h = np.exp(home_att + away_def + hfa)"],
    ["#f8fafc", "14      lam_a = np.exp(away_att + home_def)"],
    ["#fbbf24", "15      matrix = poisson_grid(lam_h, lam_a, rho=-0.082)"],
    ["#34d399", "16      return { 'H': triu(matrix), 'D': trace(matrix), 'A': tril(matrix) }"],
  ];
  const codeMarkup = code
    .map(
      ([col, txt], i) =>
        `<text x="262" y="${116 + i * 29}" fill="${col}" font-family="monospace" font-size="15">${esc(txt)}</text>`,
    )
    .join("");

  return `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <rect width="${W}" height="${H}" fill="#0d0e11"/>
    <!-- Window Title Bar -->
    <rect width="${W}" height="44" fill="#15171c"/>
    <circle cx="24" cy="22" r="6" fill="#ef4444"/>
    <circle cx="46" cy="22" r="6" fill="#f59e0b"/>
    <circle cx="68" cy="22" r="6" fill="#22c55e"/>
    <text x="104" y="27" fill="#cbd5e1" font-family="monospace" font-size="14">antigravity-studio — football-prediction-engine (main)</text>
    <rect x="980" y="9" width="276" height="26" rx="5" fill="#1e2430" stroke="#334155"/>
    <text x="1002" y="27" fill="#38bdf8" font-family="monospace" font-size="13">⌘K  Search zones &amp; projects</text>

    <!-- Left Explorer Sidebar -->
    <rect x="0" y="44" width="236" height="756" fill="#111318"/>
    <line x1="236" y1="44" x2="236" y2="800" stroke="#222630"/>
    <text x="22" y="72" fill="#64748b" font-family="monospace" font-size="12" font-weight="700">EXPLORER · WORKSPACE</text>
    ${fileMarkup}

    <!-- Open Tabs -->
    <rect x="236" y="44" width="1044" height="36" fill="#12141a"/>
    <rect x="236" y="44" width="210" height="36" fill="#0d0e11"/>
    <rect x="236" y="44" width="210" height="2.5" fill="#d97757"/>
    <text x="256" y="67" fill="#f8fafc" font-family="monospace" font-size="13">dixon_coles.py</text>
    <text x="472" y="67" fill="#64748b" font-family="monospace" font-size="13">devig_power.ts</text>
    <text x="640" y="67" fill="#64748b" font-family="monospace" font-size="13">matchday.json</text>

    <!-- Code Editor -->
    ${codeMarkup}

    <!-- Right Agentic Telemetry Pane -->
    <rect x="978" y="80" width="302" height="492" fill="#101217"/>
    <line x1="978" y1="80" x2="978" y2="572" stroke="#222630"/>
    <text x="998" y="108" fill="#d97757" font-family="monospace" font-size="13" font-weight="700">AGENT TELEMETRY · LIVE</text>
    <rect x="998" y="124" width="262" height="96" rx="6" fill="#161922" stroke="#273042"/>
    <text x="1014" y="148" fill="#94a3b8" font-family="monospace" font-size="12">BACKTEST LOG-LOSS</text>
    <text x="1014" y="182" fill="#34d399" font-family="monospace" font-size="26" font-weight="700">0.9412</text>
    <text x="1014" y="206" fill="#64748b" font-family="monospace" font-size="11">-0.028 vs bookmaker baseline</text>

    <rect x="998" y="236" width="262" height="142" rx="6" fill="#161922" stroke="#273042"/>
    <text x="1014" y="260" fill="#94a3b8" font-family="monospace" font-size="12">CALIBRATION CURVE</text>
    <line x1="1018" y1="358" x2="1240" y2="276" stroke="#334155" stroke-dasharray="4 4"/>
    <polyline points="1018,356 1062,338 1106,322 1150,308 1194,290 1238,274" fill="none" stroke="#d97757" stroke-width="3"/>
    <circle cx="1150" cy="308" r="4" fill="#fbbf24"/>

    <rect x="998" y="394" width="262" height="160" rx="6" fill="#161922" stroke="#273042"/>
    <text x="1014" y="418" fill="#94a3b8" font-family="monospace" font-size="12">FEATURE IMPORTANCE</text>
    <text x="1014" y="446" fill="#e2e8f0" font-family="monospace" font-size="12">npXG_diff_10</text>
    <rect x="1120" y="435" width="120" height="10" rx="3" fill="#38bdf8"/>
    <text x="1014" y="476" fill="#e2e8f0" font-family="monospace" font-size="12">closing_clv</text>
    <rect x="1120" y="465" width="96" height="10" rx="3" fill="#34d399"/>
    <text x="1014" y="506" fill="#e2e8f0" font-family="monospace" font-size="12">rest_days</text>
    <rect x="1120" y="495" width="64" height="10" rx="3" fill="#d97757"/>
    <text x="1014" y="536" fill="#e2e8f0" font-family="monospace" font-size="12">home_adv</text>
    <rect x="1120" y="525" width="52" height="10" rx="3" fill="#fbbf24"/>

    <!-- Bottom Terminal Panel -->
    <rect x="236" y="572" width="1044" height="228" fill="#0a0b0e"/>
    <line x1="236" y1="572" x2="1280" y2="572" stroke="#222630" stroke-width="1.5"/>
    <text x="256" y="598" fill="#94a3b8" font-family="monospace" font-size="13" font-weight="700">TERMINAL · MATCHDAY PIPELINE</text>
    <text x="256" y="632" fill="#34d399" font-family="monospace" font-size="14">$ python3 run_pricing.py --league EPL --devig power --kelly 0.25</text>
    <text x="256" y="662" fill="#cbd5e1" font-family="monospace" font-size="14">✓ Loaded 3,840 historical fixtures (time-decay ξ = 0.0065)</text>
    <text x="256" y="692" fill="#38bdf8" font-family="monospace" font-size="14">✓ Fitted Dixon-Coles MLE in 142ms · converged (nit=28, ρ=-0.082)</text>
    <text x="256" y="722" fill="#fbbf24" font-family="monospace" font-size="14">▶ FEATURED: CHE 1.84 xG vs ARS 1.21 xG · Fair 1X2: 44.6% / 28.4% / 27.0%</text>
    <text x="256" y="756" fill="#64748b" font-family="monospace" font-size="13">feed: synced 06:00 UTC · 7 fixtures · click Workstation to inspect projects</text>
  </svg>`;
}

function buildHighTechTacticalSvg() {
  const W = 1280;
  const H = 800;
  return `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="heat1" cx="72%" cy="46%" r="22%">
        <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="#38bdf8" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="heat2" cx="26%" cy="54%" r="18%">
        <stop offset="0%" stop-color="#d97757" stop-opacity="0.38"/>
        <stop offset="100%" stop-color="#d97757" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="#06110d"/>
    <!-- Header -->
    <rect width="${W}" height="56" fill="#0a1c15"/>
    <line x1="0" y1="56" x2="${W}" y2="56" stroke="#183a2c" stroke-width="1.5"/>
    <text x="28" y="35" fill="#f0eee6" font-family="monospace" font-size="18" font-weight="700">TACTICAL xG &amp; PASS NETWORK // CHELSEA 1.84 — 1.21 ARSENAL</text>
    <text x="1020" y="35" fill="#34d399" font-family="monospace" font-size="15" font-weight="700">PPDA: 8.4 vs 10.2</text>

    <!-- Pitch Surface -->
    <rect x="28" y="78" width="900" height="538" rx="6" fill="#0a2419" stroke="#225740" stroke-width="2.5"/>
    <!-- Subtle tactical zones -->
    <line x1="328" y1="78" x2="328" y2="616" stroke="#15402e" stroke-dasharray="6 6"/>
    <line x1="628" y1="78" x2="628" y2="616" stroke="#15402e" stroke-dasharray="6 6"/>
    <line x1="28" y1="257" x2="928" y2="257" stroke="#15402e" stroke-dasharray="6 6"/>
    <line x1="28" y1="436" x2="928" y2="436" stroke="#15402e" stroke-dasharray="6 6"/>

    <!-- Heat overlays -->
    <rect x="28" y="78" width="900" height="538" fill="url(#heat1)"/>
    <rect x="28" y="78" width="900" height="538" fill="url(#heat2)"/>

    <!-- Pitch Markings -->
    <line x1="478" y1="78" x2="478" y2="616" stroke="#2f6f52" stroke-width="2.5"/>
    <circle cx="478" cy="347" r="74" fill="none" stroke="#2f6f52" stroke-width="2.5"/>
    <circle cx="478" cy="347" r="4" fill="#34d399"/>
    <rect x="28" y="202" width="136" height="290" fill="none" stroke="#2f6f52" stroke-width="2.5"/>
    <rect x="28" y="274" width="52" height="146" fill="none" stroke="#2f6f52" stroke-width="2"/>
    <rect x="792" y="202" width="136" height="290" fill="none" stroke="#2f6f52" stroke-width="2.5"/>
    <rect x="876" y="274" width="52" height="146" fill="none" stroke="#2f6f52" stroke-width="2"/>

    <!-- Pass Network Vectors -->
    <line x1="340" y1="350" x2="530" y2="235" stroke="#38bdf8" stroke-width="3.5" opacity="0.85"/>
    <line x1="530" y1="235" x2="695" y2="260" stroke="#38bdf8" stroke-width="4" opacity="0.9"/>
    <line x1="695" y1="260" x2="838" y2="322" stroke="#7dd3fc" stroke-width="3" stroke-dasharray="7 5"/>
    <line x1="530" y1="235" x2="620" y2="415" stroke="#38bdf8" stroke-width="2.5" opacity="0.7"/>
    <line x1="620" y1="415" x2="812" y2="392" stroke="#7dd3fc" stroke-width="2.5" stroke-dasharray="6 5"/>
    <line x1="430" y1="430" x2="225" y2="370" stroke="#d97757" stroke-width="3" opacity="0.8"/>
    <line x1="225" y1="370" x2="145" y2="318" stroke="#fdba74" stroke-width="2.5" stroke-dasharray="6 5"/>

    <!-- Home Shot xG Nodes (Chelsea Blue) -->
    <circle cx="838" cy="322" r="22" fill="#3b82f6" fill-opacity="0.72" stroke="#bae6fd" stroke-width="3"/>
    <text x="838" y="327" text-anchor="middle" fill="#ffffff" font-family="monospace" font-size="12" font-weight="700">.42</text>
    <circle cx="812" cy="392" r="16" fill="#3b82f6" fill-opacity="0.72" stroke="#bae6fd" stroke-width="2.5"/>
    <circle cx="764" cy="278" r="14" fill="#3b82f6" fill-opacity="0.68" stroke="#93c5fd" stroke-width="2"/>
    <circle cx="722" cy="356" r="11" fill="#3b82f6" fill-opacity="0.62" stroke="#93c5fd" stroke-width="2"/>
    <circle cx="695" cy="260" r="8" fill="#38bdf8"/>
    <circle cx="530" cy="235" r="9" fill="#38bdf8"/>

    <!-- Away Shot xG Nodes (Clay/Amber) -->
    <circle cx="145" cy="318" r="18" fill="#d97757" fill-opacity="0.72" stroke="#fed7aa" stroke-width="2.5"/>
    <text x="145" y="323" text-anchor="middle" fill="#ffffff" font-family="monospace" font-size="12" font-weight="700">.31</text>
    <circle cx="182" cy="402" r="13" fill="#d97757" fill-opacity="0.68" stroke="#fdba74" stroke-width="2"/>
    <circle cx="225" cy="370" r="9" fill="#f97316" fill-opacity="0.68"/>

    <!-- Right Telemetry Column -->
    <rect x="950" y="78" width="302" height="538" rx="8" fill="#091a13" stroke="#183a2c"/>
    <text x="970" y="110" fill="#34d399" font-family="monospace" font-size="14" font-weight="700">MATCH METRICS</text>

    ${[
      ["xG (NON-PEN)", "1.84", "1.21", 0.62],
      ["FIELD TILT", "61%", "39%", 0.61],
      ["BOX ENTRIES", "29", "18", 0.62],
      ["HIGH TURNOVERS", "11", "7", 0.61],
      ["xTHREAT (xT)", "2.42", "1.58", 0.60],
    ]
      .map(
        ([label, hv, av, frac], i) => `
      <text x="970" y="${156 + i * 86}" fill="#94a3b8" font-family="monospace" font-size="12">${label}</text>
      <text x="970" y="${182 + i * 86}" fill="#60a5fa" font-family="monospace" font-size="18" font-weight="700">${hv}</text>
      <text x="1230" y="${182 + i * 86}" text-anchor="end" fill="#fdba74" font-family="monospace" font-size="18" font-weight="700">${av}</text>
      <rect x="970" y="${194 + i * 86}" width="260" height="10" rx="4" fill="#1b2a24"/>
      <rect x="970" y="${194 + i * 86}" width="${Math.round(frac * 260)}" height="10" rx="4" fill="#3b82f6"/>`,
      )
      .join("")}

    <!-- Bottom xG Race Timeline -->
    <rect x="28" y="636" width="1224" height="142" rx="8" fill="#091a13" stroke="#183a2c"/>
    <text x="48" y="664" fill="#94a3b8" font-family="monospace" font-size="13" font-weight="700">CUMULATIVE xG TIMELINE (0' — 90')</text>
    <polyline points="48,754 190,748 310,730 460,722 610,695 790,684 960,668 1220,656" fill="none" stroke="#3b82f6" stroke-width="3.5"/>
    <polyline points="48,754 240,750 410,738 590,732 760,715 980,706 1220,698" fill="none" stroke="#d97757" stroke-width="3"/>
    <text x="1110" y="660" fill="#60a5fa" font-family="monospace" font-size="13" font-weight="700">CHE 1.84</text>
    <text x="1110" y="700" fill="#fdba74" font-family="monospace" font-size="13" font-weight="700">ARS 1.21</text>
  </svg>`;
}

async function main() {
  await sharp(Buffer.from(buildHighTechOddsSvg())).png().toFile(path.join(SCREENS_DIR, "screen_left.png"));
  await sharp(Buffer.from(buildHighTechIdeSvg())).png().toFile(path.join(SCREENS_DIR, "screen_center.png"));
  await sharp(Buffer.from(buildHighTechTacticalSvg())).png().toFile(path.join(SCREENS_DIR, "screen_right.png"));
  console.log("Wrote upgraded high-tech monitor textures (1280x800)");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
