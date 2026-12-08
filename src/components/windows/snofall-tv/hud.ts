/** TEKNISK HUD toys and their storyboard day; plain data so lib/opplasinger can read it without React. */
export type GameId =
  "kretslop" | "pakkerobot" | "sentrifuge" | "porten";

// Storyboard day each toy first appears (8 kretskort, 16 pakkerobot, 19 sentrifuge, 21 porten).
export const GAMES: [GameId, string, number][] = [
  ["kretslop", "KRETSLØP", 8],
  ["pakkerobot", "PAKKEROBOT", 16],
  ["sentrifuge", "SENTRIFUGE", 19],
  ["porten", "PORTEN", 21],
];

export const gamesFor = (day: number) => GAMES.filter(([, , d]) => day >= d);
