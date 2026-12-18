export interface JerseyItem {
  id: string;
  clubOrTeam: string;
  kitName: string;
  season?: string;
  note: string;
  texturePath: string;
  accentColor: string;
  aspectRatio?: number;
}

export const jerseys: JerseyItem[] = [
  {
    id: "chelsea-home",
    clubOrTeam: "Chelsea FC",
    kitName: "Home Shirt",
    season: "West London",
    note: "Royal blue from Stamford Bridge — the club that turned weekend matchdays into a lifelong obsession with football tactics and numbers.",
    texturePath: "/jerseys/chelsea-home.webp",
    accentColor: "#034694",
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
    aspectRatio: 0.8,
  },
];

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
