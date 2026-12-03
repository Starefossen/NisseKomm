// Kiosk in an iframe has no cookies: /tv/landsby hands over signed `kt` values.
const signaturer = new Map<string, string>();
/** Adds signatures; one already set is kept, so a URL never changes mid-page. */
export function settMediaSignaturer(s: Record<string, string>): void {
  // Server renders share this module across requests: browser only.
  if (typeof window === "undefined") return;
  for (const [k, v] of Object.entries(s))
    if (!signaturer.has(k)) signaturer.set(k, v);
}

/** URL for a media file served from MEDIA_DIR by /media/[...path]. */
export function mediaUrl(path: string): string {
  const kt = signaturer.get(path);
  return (
    "/media/" +
    path.split("/").map(encodeURIComponent).join("/") +
    (kt ? `?kt=${kt}` : "")
  );
}

import { SPILLDAGER } from "./date-utils";

const pad = (n: number) => String(n).padStart(2, "0");

export interface MediaManifestEntry {
  path: string;
  title?: string;
  subtitle?: string;
  defaultDuration?: string;
}

export type ManifestEntry = string | MediaManifestEntry;

export function mediaPath(entry: ManifestEntry): string {
  return typeof entry === "string" ? entry : entry.path;
}

const MUSIC: readonly MediaManifestEntry[] = [
  {
    path: "music/Jingle Bells (8-Bit Version).mp3",
    title: "Bjelleklang (8-Bit Chiptune)",
    subtitle: "Jingle Bells — Snøfall Radio 90.0 MHz",
    defaultDuration: "1:57",
  },
  {
    path: "music/Rudolph the Red Nosed Reindeer (8-Bit Version).mp3",
    title: "Rudolf er Rød på Nesen (8-Bit)",
    subtitle: "Rudolph the Red-Nosed Reindeer",
    defaultDuration: "1:57",
  },
  {
    path: "music/Deck the Halls (8-Bit Version).mp3",
    title: "Kranser og Kristtorn (8-Bit)",
    subtitle: "Deck the Halls — Verksted-Mix",
    defaultDuration: "1:08",
  },
  {
    path: "music/Winter Wonderland (8-Bit Version).mp3",
    title: "Vinter-Eventyrland (8-Bit)",
    subtitle: "Winter Wonderland — Krystallhagen",
    defaultDuration: "1:43",
  },
  {
    path: "music/Let It Snow, Let It Snow, Let It Snow (8-Bit Version).mp3",
    title: "La Det Snø, La Det Snø (8-Bit)",
    subtitle: "Let It Snow! — Brevfugl-Tårnet",
    defaultDuration: "2:03",
  },
  {
    path: "music/Sleigh Ride (8-Bit Version).mp3",
    title: "Kanefart gjennom Snøfall (8-Bit)",
    subtitle: "Sleigh Ride — Slede-Ekspert",
    defaultDuration: "2:04",
  },
  {
    path: "music/Rockin' Around the Christmas Tree (8-Bit Version).mp3",
    title: "Dans rundt Juletreet (8-Bit)",
    subtitle: "Rockin' Around the Christmas Tree",
    defaultDuration: "1:58",
  },
  {
    path: "music/Feliz Navidad (8-Bit Version).mp3",
    title: "Feliz Navidad (8-Bit)",
    subtitle: "Globale Nisse-Frekvenser",
    defaultDuration: "2:08",
  },
  {
    path: "music/I Saw Mommy Kissing Santa Claus (8-Bit Version).mp3",
    title: "Jeg Så Mamma Kysse Nissen (8-Bit)",
    subtitle: "I Saw Mommy Kissing Santa Claus",
    defaultDuration: "2:24",
  },
  {
    path: "music/All I Want for Christmas Is You (8-Bit Version).mp3",
    title: "Alt Jeg Ønsker til Jul (8-Bit)",
    subtitle: "All I Want for Christmas Is You",
    defaultDuration: "4:14",
  },
  {
    path: "music/Last Christmas (8-Bit Version).mp3",
    title: "Siste Jul (8-Bit Synth)",
    subtitle: "Last Christmas — Nordlys-Utgave",
    defaultDuration: "3:46",
  },
  {
    path: "music/Have Yourself a Merry Little Christmas (8-Bit Version).mp3",
    title: "Ha en Riktig God og Glitrende Jul (8-Bit)",
    subtitle: "Have Yourself a Merry Little Christmas",
    defaultDuration: "3:50",
  },
];

/** Every media file the app expects. Uploads are only accepted for these paths. */
export const MEDIA_MANIFEST: readonly ManifestEntry[] = [
  ...SPILLDAGER.map((d) => `video/julius/dag-${pad(d)}.mp4`),
  ...SPILLDAGER.map((d) => `audio/rampenissen/dag-${pad(d)}.mp3`),
  "video/tv/landsby-rolig.mp4",
  "video/tv/landsby-nordlys.mp4",
  "video/tv/landsby-storm.mp4",
  "video/tv/landsby-dag24.mp4",
  "video/tv/landsby-marked.mp4",
  "video/tv/landsby-hverdag.mp4",
  "video/tv/landsby-aking.mp4",
  "video/tv/landsby-stjerneskudd.mp4",
  "video/tv/landsby-winter.mp4",
  "video/tv/verksted-iq-inne.mp4",
  "video/tv/verksted-tom.mp4",
  "video/tv/kontor-julius.mp4",
  "video/tv/kontor-tom.mp4",
  "video/tv/kontor-dag14.mp4",
  "video/tv/antenne-rolig.mp4",
  "video/tv/antenne-dag11.mp4",
  "video/tv/grotte-rolig.mp4",
  "video/tv/grotte-dag12.mp4",
  "video/tv/grotte-dag15.mp4",
  "video/tv/grotte-dag21.mp4",
  "video/tv/grotte-dag23.mp4",
  "video/tv/grotte-dag24.mp4",
  "video/tv/port-julius.mp4",
  "video/tv/port-hjerterud.mp4",
  "video/tv/port-iq.mp4",
  "video/tv/port-winter.mp4",
  "feed/antenne-tarn.png",
  "feed/kulde-grotte.png",
  "feed/snøfall-storm.png",
  "feed/snøfall-day.png",
  "feed/iq-verksted.png",
  "feed/julius-kontor.jpg",
  "feed/landsby-rolig.jpg",
  // NISSESPILL (Ugleposten): stills and pixel portraits, assets/bin/portrett.sh + piksel.sh
  "spill/torget.jpg",
  "spill/port-aapen.jpg",
  ...["rampenissen", "iq", "winter", "julius", "hjerterud"].map(
    (n) => `spill/portrett-${n}.png`,
  ),
  // Painted horizons for IQs sledesimulator (assets/prompts/slede, medier.json)
  "feed/slede-tundra.jpg",
  "feed/slede-nordtoppen.jpg",
  "feed/slede-muren.jpg",
  "feed/slede-julenatt.jpg",
  ...MUSIC,
  "music/christmas-dreams-jingle-bells-268299.mp3",
  // Hidden NisseMusikk track (tidbits.json)
  "music/rampenissen-synger.mp3",
];

/** Groups for the parent media page, in display order; first matching prefix wins. */
export const MEDIA_GROUPS = [
  { id: "julius", title: "Julius-videoer", prefix: "video/julius/" },
  {
    id: "rampenissen",
    title: "Rampenissen-radio",
    prefix: "audio/rampenissen/",
  },
  { id: "tv", title: "TV-looper", prefix: "video/tv/" },
  // Before stills: feed/slede-* are game art, not camera stills.
  { id: "slede", title: "Sledesimulator", prefix: "feed/slede-" },
  { id: "stills", title: "Kamerabilder", prefix: "feed/" },
  { id: "spill", title: "Nissespill", prefix: "spill/" },
  { id: "music", title: "Musikk", prefix: "music/" },
] as const;

export type MediaGroupId = (typeof MEDIA_GROUPS)[number]["id"];

export function mediaGroup(path: string): MediaGroupId | undefined {
  return MEDIA_GROUPS.find((g) => path.startsWith(g.prefix))?.id;
}

export interface MediaStatus {
  path: string;
  size: number | null;
  /** The -vN this file was promoted from (its sidecar's fra_versjon). */
  fraVersjon?: number;
}
