// The twelve visit scores of the concept sheet (category "scores"), worked out from a visit's own records the way the BCM data entry manual
// (Bushland Condition Monitoring Data Entry Manual, 10 Nov 2022, "Score process", pages 85 to 95) works them out. Each function names the
// manual's indicator and its table, so a number on screen can be checked against the page it came from.
//
// What this does not do: compare a score with a community's benchmark to give a condition rating (Excellent to Very Poor). The benchmarks
// are per community and per region and are not in the concept sheet, so no rating is shown (CONTRACTS 0.3). The manual's Regeneration
// indicator (page 90) is not one of the sheet's twelve scores, although the sheet marks juveniles and seedlings as feeding a score; the
// lab does not add it.
//
// Shared (CONTRACTS 5.4): the product page /pages/bcm-site and the lab /proto/bcm-project both read this file; it imports nothing from app/proto.

export interface PlantEntry {
  species: string;
  native: boolean;
  /** The weed's threat rating in the BCM region (1 to 5), from the weed list. */
  threat?: number;
  /** One of the five most abundant weeds, which the weed score is worked out from. */
  topFive?: boolean;
  /** Fewer than ten plants. */
  fewerThanTen?: boolean;
  /** Weed cover, %. */
  coverPct?: number;
  /** Individuals of the species that show grazing: total, heavy and severe. */
  grazing?: { total: number; heavy: number; severe: number };
}

export interface TreeEntry {
  species: string;
  /** T tree, M mallee, S shrub, O other. */
  type: "T" | "M" | "S" | "O";
  /** A non-mallee eucalypt is sized on its own table; a mallee and every other tree on the other (manual page 94). */
  eucalypt: boolean;
  dead: boolean;
  /** Circumference at 1.35 m, cm. */
  gbh: number;
  diebackPct: number;
  mistletoeClumps: number;
  canopyPct: number;
  leafDamagePct: number;
  hollows: boolean;
}

export interface CoverEntry {
  type: string;
  pct: number;
}

export interface FeralEntry {
  species: string;
  sign: string;
  count: number;
}

export interface VisitScores {
  speciesDiversity: number;
  weedAbundanceAndThreat: number;
  groundCover: number;
  lifeForms: number;
  dieback: number;
  leafDamage: number;
  mistletoe: number;
  treeHabitat: number;
  hollows: number;
  fallenLogs: number;
  feralAbundance: number;
  grazing: number;
}

const avg = (xs: number[]) =>
  xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Indicator 1: the number of native species recorded at the site. */
export const speciesDiversity = (plants: PlantEntry[]) =>
  plants.filter((p) => p.native).length;

/** Page 88: the cover rating of a weed. Fewer than 10 plants and under 5% is 1; plentiful but under 5% is 2; then 5 to 25%, 26 to 50%, 51 to 75% and over 75%. */
export function weedCoverRating(
  p: Pick<PlantEntry, "fewerThanTen" | "coverPct">,
): number {
  const c = p.coverPct ?? 0;
  if (p.fewerThanTen && c < 5) return 1;
  if (c < 5) return 2;
  if (c <= 25) return 3;
  if (c <= 50) return 4;
  if (c <= 75) return 5;
  return 6;
}

/** Indicator 2: the sum of threat x cover rating over the five most abundant weeds. */
export const weedAbundanceAndThreat = (plants: PlantEntry[]) =>
  plants
    .filter((p) => !p.native && p.topFive)
    .reduce((sum, p) => sum + (p.threat ?? 0) * weedCoverRating(p), 0);

/** Page 89, indicator 3 (A): total ground cover rating (1 to 5) plus the bare ground rating (-1 to -5). Litter, rock, crust and plants are summed; bare ground is its own entry. */
export function groundCoverScore(covers: CoverEntry[]): number {
  const rate = (pct: number) =>
    pct < 5 ? 1 : pct <= 25 ? 2 : pct <= 50 ? 3 : pct <= 75 ? 4 : 5;
  const bare = covers.find((c) => c.type === "Bare ground")?.pct ?? 0;
  const total = covers
    .filter((c) => c.type !== "Bare ground")
    .reduce((s, c) => s + c.pct, 0);
  return rate(Math.min(total, 100)) - rate(bare);
}

/** Page 89 to 90, indicator 3 (B): each life form's canopy cover as a rating of 1 to 5, summed. */
export function lifeFormScore(covers: CoverEntry[]): number {
  return covers.reduce(
    (s, c) =>
      s +
      (c.pct < 5 ? 1 : c.pct <= 25 ? 2 : c.pct <= 50 ? 3 : c.pct <= 75 ? 4 : 5),
    0,
  );
}

const diebackRating = (p: number) =>
  p < 10 ? 2 : p <= 25 ? 0 : p <= 50 ? -2 : p <= 75 ? -4 : p < 100 ? -6 : -8;
const leafRating = (p: number) =>
  p < 5 ? 4 : p <= 25 ? 2 : p <= 50 ? 0 : p <= 75 ? -2 : -4;
const mistletoeRating = (n: number) =>
  n <= 1 ? 1 : n === 2 ? 0 : n >= 8 ? -6 : 2 - n;

/** Page 91: the average dieback rating of the ten trees. */
export const diebackScore = (trees: TreeEntry[]) =>
  round2(avg(trees.map((t) => diebackRating(t.diebackPct))));
/** Page 92: the average leaf damage rating of the ten trees. */
export const leafDamageScore = (trees: TreeEntry[]) =>
  round2(avg(trees.map((t) => leafRating(t.leafDamagePct))));
/** Page 92 to 93: the average mistletoe rating of the ten trees. */
export const mistletoeScore = (trees: TreeEntry[]) =>
  round2(avg(trees.map((t) => mistletoeRating(t.mistletoeClumps))));

/** Page 93 to 94, sub-indicator 47: a tree's habitat value is its size rating (1 to 3), its hollow rating (1 or 2) and its canopy rating (1 to 4); the score is the number of trees over 5. */
export function treeHabitatScore(trees: TreeEntry[]): number {
  const size = (t: TreeEntry) => {
    const [large, medium] = t.eucalypt ? [190, 125] : [150, 80];
    return t.gbh > large ? 3 : t.gbh >= medium ? 2 : 1;
  };
  const canopy = (p: number) => (p > 75 ? 4 : p >= 50 ? 3 : p >= 25 ? 2 : 1);
  return trees.filter(
    (t) => size(t) + (t.hollows ? 2 : 1) + canopy(t.canopyPct) > 5,
  ).length;
}

/** Page 94: the number of trees with hollows. */
export const hollowScore = (trees: TreeEntry[]) =>
  trees.filter((t) => t.hollows).length;

/** Page 94, sub-indicator 40: the active signs of every feral animal divided by the search area in hectares. */
export function feralAbundanceScore(
  ferals: FeralEntry[],
  searchAreaHa: number,
): number {
  return searchAreaHa > 0
    ? round2(ferals.reduce((s, f) => s + f.count, 0) / searchAreaHa)
    : 0;
}

/** The search area of the Ferals tab: a circle of the search radius, in hectares (manual page 42, default radius 50 m). */
export const searchAreaHa = (radiusM: number) =>
  round2((Math.PI * radiusM * radiusM) / 10000);

/** Page 95: for each species, the share of individuals heavily grazed and severely grazed gives a rating; the score is their sum over every species. */
export function grazingScore(plants: PlantEntry[]): number {
  const band = (pct: number) => (pct < 5 ? 0 : pct < 20 ? 1 : pct < 50 ? 2 : 3);
  const heavy = [0, -1, -2, -4];
  const severe = [-1, -2, -4, -8];
  return plants.reduce((s, p) => {
    if (!p.grazing || p.grazing.total <= 0) return s;
    // A column of the table is for individuals that show the grazing, "scattered" ones included; none showing it rates 0 (the manual does not give a rating for none).
    const rate = (count: number, table: number[]) =>
      count > 0 ? table[band((count / p.grazing!.total) * 100)] : 0;
    return s + rate(p.grazing.heavy, heavy) + rate(p.grazing.severe, severe);
  }, 0);
}

export function visitScores(input: {
  plants: PlantEntry[];
  groundCover: CoverEntry[];
  lifeForms: CoverEntry[];
  trees: TreeEntry[];
  fallenLogs: number;
  ferals: FeralEntry[];
  searchRadiusM: number;
}): VisitScores {
  return {
    speciesDiversity: speciesDiversity(input.plants),
    weedAbundanceAndThreat: weedAbundanceAndThreat(input.plants),
    groundCover: groundCoverScore(input.groundCover),
    lifeForms: lifeFormScore(input.lifeForms),
    dieback: diebackScore(input.trees),
    leafDamage: leafDamageScore(input.trees),
    mistletoe: mistletoeScore(input.trees),
    treeHabitat: treeHabitatScore(input.trees),
    hollows: hollowScore(input.trees),
    fallenLogs: input.fallenLogs,
    feralAbundance: feralAbundanceScore(
      input.ferals,
      searchAreaHa(input.searchRadiusM),
    ),
    grazing: grazingScore(input.plants),
  };
}
