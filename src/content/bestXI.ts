export interface BestXIPlayer {
  id: string;
  name: string;
  fullName: string;
  number: number;
  position: string;
  x: number;
  y: number;
  clubOrEra: string;
  note: string;
}

export interface BestXIPreset {
  id: "all-time" | "chelsea";
  label: string;
  formation: string;
  players: readonly BestXIPlayer[];
}

export const BEST_XI_PRESETS: readonly BestXIPreset[] = [
  {
    id: "all-time",
    label: "ALL-TIME XI",
    formation: "4-3-3",
    players: [
      { id: "at-1", name: "Cech", fullName: "Petr Cech", number: 1, position: "GK", x: 9, y: 50, clubOrEra: "Chelsea · 2004–15", note: "Record 202 Premier League clean sheets and unmatched box command." },
      { id: "at-2", name: "Cafu", fullName: "Marcos Cafu", number: 2, position: "RB", x: 26, y: 84, clubOrEra: "Brazil / Milan", note: "Relentless overlapping engine on the right flank." },
      { id: "at-3", name: "Terry", fullName: "John Terry", number: 26, position: "RCB", x: 24, y: 63, clubOrEra: "Chelsea · 1998–17", note: "Captain, leader, legend — dominant both boxes and two-footed buildup." },
      { id: "at-4", name: "Maldini", fullName: "Paolo Maldini", number: 3, position: "LCB", x: 24, y: 37, clubOrEra: "AC Milan · 1985–09", note: "Timeless positional intelligence — rarely even needed to tackle." },
      { id: "at-5", name: "Cole", fullName: "Ashley Cole", number: 3, position: "LB", x: 26, y: 16, clubOrEra: "Chelsea · 2006–14", note: "Shut down elite wingers weekly while timing overlapping runs." },
      { id: "at-6", name: "Kante", fullName: "N'Golo Kante", number: 7, position: "CDM", x: 46, y: 50, clubOrEra: "Chelsea · 2016–23", note: "Covered two midfielders' worth of ground in big European nights." },
      { id: "at-7", name: "Lampard", fullName: "Frank Lampard", number: 8, position: "RCM", x: 56, y: 68, clubOrEra: "Chelsea · 2001–14", note: "211 Chelsea goals from midfield through late box arrivals." },
      { id: "at-8", name: "Zidane", fullName: "Zinedine Zidane", number: 5, position: "LCM", x: 56, y: 32, clubOrEra: "Real Madrid / France", note: "First touch and spatial balance in tight central pockets." },
      { id: "at-9", name: "Messi", fullName: "Lionel Messi", number: 10, position: "RW", x: 77, y: 82, clubOrEra: "Barcelona / Argentina", note: "Statistical outlier across xG, shot creation, and line-breaking passes." },
      { id: "at-10", name: "Drogba", fullName: "Didier Drogba", number: 11, position: "ST", x: 84, y: 50, clubOrEra: "Chelsea · 2004–15", note: "Ultimate big-final striker — Munich 2012 header and penalty." },
      { id: "at-11", name: "Hazard", fullName: "Eden Hazard", number: 10, position: "LW", x: 77, y: 18, clubOrEra: "Chelsea · 2012–19", note: "Pure ball-carrying gravity that bent entire low blocks out of shape." },
    ],
  },
  {
    id: "chelsea",
    label: "CHELSEA XI",
    formation: "4-2-3-1",
    players: [
      { id: "ch-1", name: "Cech", fullName: "Petr Cech", number: 1, position: "GK", x: 9, y: 50, clubOrEra: "2004–2015", note: "15 goals conceded in the 2004/05 Premier League title campaign." },
      { id: "ch-2", name: "Azpi", fullName: "Cesar Azpilicueta", number: 28, position: "RB", x: 25, y: 84, clubOrEra: "2012–2023", note: "Won every major trophy at the Bridge across three defensive roles." },
      { id: "ch-3", name: "Carvalho", fullName: "Ricardo Carvalho", number: 6, position: "RCB", x: 23, y: 63, clubOrEra: "2004–2010", note: "Razor-sharp anticipation alongside John Terry." },
      { id: "ch-4", name: "Terry", fullName: "John Terry", number: 26, position: "LCB", x: 23, y: 37, clubOrEra: "1998–2017", note: "Heart of five Premier League titles and 2012 Champions League run." },
      { id: "ch-5", name: "Cole", fullName: "Ashley Cole", number: 3, position: "LB", x: 25, y: 16, clubOrEra: "2006–2014", note: "World-class 1v1 defender and goal-line clearances." },
      { id: "ch-6", name: "Makelele", fullName: "Claude Makelele", number: 4, position: "RDM", x: 43, y: 63, clubOrEra: "2003–2008", note: "Gave his name to the modern single-pivot anchor role." },
      { id: "ch-7", name: "Kante", fullName: "N'Golo Kante", number: 7, position: "LDM", x: 43, y: 37, clubOrEra: "2016–2023", note: "Back-to-back MOTM in Porto 2021 Champions League knockout run." },
      { id: "ch-8", name: "Palmer", fullName: "Cole Palmer", number: 20, position: "RW", x: 66, y: 80, clubOrEra: "2023–Present", note: "Ice-cold half-space playmaker and elite penalty taker." },
      { id: "ch-9", name: "Lampard", fullName: "Frank Lampard", number: 8, position: "CAM", x: 62, y: 50, clubOrEra: "2001–2014", note: "All-time Chelsea top scorer with relentless box timing." },
      { id: "ch-10", name: "Hazard", fullName: "Eden Hazard", number: 10, position: "LW", x: 66, y: 20, clubOrEra: "2012–2019", note: "Unstoppable low-center-of-gravity 1v1 wizard in SW6." },
      { id: "ch-11", name: "Drogba", fullName: "Didier Drogba", number: 11, position: "ST", x: 85, y: 50, clubOrEra: "2004–2015", note: "Ten finals, ten goals — the quintessential Chelsea number 11." },
    ],
  },
] as const;
