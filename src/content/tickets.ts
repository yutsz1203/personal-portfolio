export interface MatchTicketItem {
  id: string;
  matchTitle: string;
  competition: string;
  stadium: string;
  location: string;
  dateLabel: string;
  seatLabel: string;
  accentColor: string;
  note: string;
  imageOverride?: string;
}

export const MATCH_TICKETS: readonly MatchTicketItem[] = [
  {
    id: "chelsea-ipswich-2025",
    matchTitle: "Chelsea vs Ipswich Town",
    competition: "Premier League",
    stadium: "Stamford Bridge",
    location: "London, UK",
    dateLabel: "13 APR 2025",
    seatLabel: "MATTHEW HARDING · ROW 14",
    accentColor: "#034694",
    note: "First time watching Chelsea live at Stamford Bridge during my 2025 European semester — loud Matthew Harding Stand under spring sunlight.",
  },
  {
    id: "sturm-graz-2025",
    matchTitle: "SK Sturm Graz vs Rapid Wien",
    competition: "Austrian Bundesliga",
    stadium: "Merkur Arena",
    location: "Graz, Austria",
    dateLabel: "04 APR 2025",
    seatLabel: "NORDKURVE · SEC 11",
    accentColor: "#1f2428",
    note: "Friday night flares and non-stop chanting in the Nordkurve while studying on exchange at TU Graz.",
  },
  {
    id: "hk-kaitak-2025",
    matchTitle: "Hong Kong vs Singapore",
    competition: "AFC Asian Cup Qual.",
    stadium: "Kai Tak Stadium",
    location: "Kowloon, Hong Kong",
    dateLabel: "25 MAR 2025",
    seatLabel: "SOUTH STAND · SEC 118",
    accentColor: "#c8102e",
    note: "50,000 red shirts packed beneath the closed Kai Tak roof — the exact view framed outside this window.",
  },
  {
    id: "chelsea-spurs-2025",
    matchTitle: "Chelsea vs Tottenham",
    competition: "Premier League",
    stadium: "Stamford Bridge",
    location: "London, UK",
    dateLabel: "03 APR 2025",
    seatLabel: "SHED UPPER · GATE 7",
    accentColor: "#1254a0",
    note: "Under the floodlights in SW6 for a fierce London derby — tense second half and three massive points.",
  },
  {
    id: "japan-worldcup-qual",
    matchTitle: "Japan vs Bahrain",
    competition: "WCQ Asia · Round 3",
    stadium: "Saitama Stadium 2002",
    location: "Saitama, Japan",
    dateLabel: "20 MAR 2025",
    seatLabel: "MAIN STAND · SEC 204",
    accentColor: "#1d3b72",
    note: "Samurai Blue clinching early World Cup qualification with clinical half-space rotations and relentless pressing.",
  },
  {
    id: "cuhk-varsity-final",
    matchTitle: "CUHK vs HKU",
    competition: "USFHK Varsity Final",
    stadium: "Mong Kok Stadium",
    location: "Mong Kok, Hong Kong",
    dateLabel: "16 NOV 2024",
    seatLabel: "GRANDSTAND · ROW 08",
    accentColor: "#6e2b62",
    note: "Classic local university derby under the Mong Kok lights — where pre-match notes first turned into Python models.",
  },
] as const;
