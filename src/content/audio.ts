export interface RadioStation {
  id: "lofi" | "night-beats" | "stadium-rain";
  stationFreq: string;
  label: string;
  shortLabel: string;
  dialNormalized: number;
}

export const RADIO_STATIONS: readonly RadioStation[] = [
  {
    id: "lofi",
    stationFreq: "FM 88.5",
    label: "FM 88.5 · LOFI",
    shortLabel: "FM 88.5",
    dialNormalized: 0.18,
  },
  {
    id: "night-beats",
    stationFreq: "FM 94.3",
    label: "FM 94.3 · NIGHT BEATS",
    shortLabel: "FM 94.3",
    dialNormalized: 0.5,
  },
  {
    id: "stadium-rain",
    stationFreq: "AM 1080",
    label: "AM 1080 · STADIUM RAIN",
    shortLabel: "AM 1080",
    dialNormalized: 0.82,
  },
] as const;
