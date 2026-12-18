export interface JerseyItem {
  id: string;
  clubOrTeam: string;
  kitName: string;
  season?: string;
  note: string;
  texturePath: string;
  accentColor: string;
  wallLocation: "window" | "left-wall";
  kitColors?: [string, string, string];
  aspectRatio?: number;
}

export interface ScarfItem {
  id: string;
  label: string;
  clubOrTeam: string;
  colors: [string, string, string];
  note: string;
}

export const jerseys: JerseyItem[] = [
  {
    id: "chelsea-home",
    clubOrTeam: "Chelsea FC",
    kitName: "Home Shirt",
    season: "West London · 2012/13",
    note: "Royal blue from Stamford Bridge — the club that turned weekend matchdays into a lifelong obsession with football tactics and numbers.",
    texturePath: "/jerseys/chelsea-home.webp",
    accentColor: "#034694",
    wallLocation: "window",
    aspectRatio: 0.8,
  },
  {
    id: "japan-away",
    clubOrTeam: "Japan National Team",
    kitName: "Away Shirt",
    season: "Samurai Blue",
    note: "Crisp white and indigo — a nod to technical discipline, sharp passing triangles, and unforgettable tournament upsets.",
    texturePath: "/jerseys/japan-away.webp",
    accentColor: "#1d3b72",
    wallLocation: "window",
    aspectRatio: 0.8,
  },
  {
    id: "hong-kong-home",
    clubOrTeam: "Hong Kong Representative Team",
    kitName: "Home Shirt",
    season: "Home Ground",
    note: "Hong Kong red under the floodlights — representing home, local football culture, and electric nights at the stadium.",
    texturePath: "/jerseys/hong-kong-home.webp",
    accentColor: "#c8102e",
    wallLocation: "window",
    aspectRatio: 0.8,
  },
  {
    id: "sturm-graz-home",
    clubOrTeam: "SK Sturm Graz",
    kitName: "Home Shirt",
    season: "Graz Exchange · 2025",
    note: "Black and white from my 2025 exchange semester at TU Graz in Austria — matchdays in Styria and Austrian Bundesliga atmosphere.",
    texturePath: "/jerseys/sturm-graz-home.webp",
    accentColor: "#d6d3cd",
    wallLocation: "window",
    aspectRatio: 0.8,
  },
  {
    id: "chelsea-2005-centenary",
    clubOrTeam: "Chelsea FC",
    kitName: "Centenary Away",
    season: "2005/06 · Retro",
    note: "Navy and electric sky stripe from the Mourinho back-to-back title era — Cech, Terry, Makelele, Lampard, and Drogba at full tilt.",
    texturePath: "/jerseys/chelsea-home.webp",
    accentColor: "#1a3c78",
    wallLocation: "left-wall",
    kitColors: ["#0d2042", "#5ba4e5", "#d8b467"],
    aspectRatio: 0.8,
  },
  {
    id: "cuhk-varsity-kit",
    clubOrTeam: "CUHK Varsity",
    kitName: "Purple & Gold Home",
    season: "Shatin · 2022–26",
    note: "Four years at CUHK reading Computational Data Science & Risk Management Science — where football passion met probability.",
    texturePath: "/jerseys/hong-kong-home.webp",
    accentColor: "#6e2b62",
    wallLocation: "left-wall",
    kitColors: ["#4d1f49", "#d4a64a", "#f2ece1"],
    aspectRatio: 0.8,
  },
  {
    id: "austria-vienna-away",
    clubOrTeam: "Austria National Team",
    kitName: "Alpine Away",
    season: "Euro 2024 · Ralfball",
    note: "High-pressing chaos and brave midfield traps admired up close during my semester across Austria.",
    texturePath: "/jerseys/sturm-graz-home.webp",
    accentColor: "#1c5b48",
    wallLocation: "left-wall",
    kitColors: ["#17302a", "#47a88a", "#f0eee6"],
    aspectRatio: 0.8,
  },
  {
    id: "kaitak-inaugural",
    clubOrTeam: "Kai Tak Matchday",
    kitName: "Inaugural Edition",
    season: "Kowloon · 2025",
    note: "Commemorating the opening nights of Kai Tak Sports Park — 50,000 fans cheering under the harbour skyline.",
    texturePath: "/jerseys/hong-kong-home.webp",
    accentColor: "#9c2b2e",
    wallLocation: "left-wall",
    kitColors: ["#1d2128", "#c8102e", "#e0a96d"],
    aspectRatio: 0.8,
  },
];

export const SCARVES: readonly ScarfItem[] = [
  {
    id: "scarf-chelsea",
    label: "CAREFREE · SW6",
    clubOrTeam: "Chelsea FC",
    colors: ["#034694", "#f0eee6", "#d4a64a"],
    note: "Bought outside Fulham Broadway before Chelsea vs Ipswich Town in April 2025.",
  },
  {
    id: "scarf-hong-kong",
    label: "WE ARE HONG KONG",
    clubOrTeam: "Hong Kong Team",
    colors: ["#a81228", "#f0eee6", "#1d1a18"],
    note: "Red matchday scarf carried into the South Stand at Kai Tak Stadium.",
  },
  {
    id: "scarf-sturm-graz",
    label: "SK STURM · 1909",
    clubOrTeam: "SK Sturm Graz",
    colors: ["#171717", "#f0eee6", "#6a645a"],
    note: "Black-and-white Nordkurve scarf from Merkur Arena in Graz.",
  },
  {
    id: "scarf-japan",
    label: "SAMURAI BLUE",
    clubOrTeam: "Japan National Team",
    colors: ["#142e61", "#e6e8ec", "#c8102e"],
    note: "Indigo and crimson trim celebrating technical football across Asia.",
  },
] as const;

/**
 * Curated 8 books mapped 1:1 to 3D bookshelf slots Book_Item_01..08.
 * Preserves src/content/books.ts untouched while pairing the 3 featured books
 * with 5 signature analytics/strategy titles from the shelf.
 */
export const FEATURED_SHELF_BOOK_TITLES: readonly string[] = [
  "孫子兵法",
  "Just Keep Buying",
  "Atomic Habits",
  "How to Win the Premier League",
  "Beyer On Speed: New Strategies for Racetrack Betting",
  "Inside the Black Box",
  "Superforecasting",
  "Meditations",
] as const;
