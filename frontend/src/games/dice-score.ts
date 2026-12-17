export const UPPER = ["ones", "twos", "threes", "fours", "fives", "sixes"];
export const LOWER = ["three_kind", "four_kind", "full_house", "small_straight", "large_straight", "five_kind", "chance"];
const JOKER_POINTS: Record<string, number> = { full_house: 25, small_straight: 30, large_straight: 40 };

/** Five of a kind while the 5 of a kind box is already filled (same as the server). */
export function isJoker(dice: number[], sheet?: Record<string, number>): boolean {
  return !!sheet && sheet.five_kind !== undefined && dice[0] > 0 && dice.every((d) => d === dice[0]);
}

/** The boxes the dice may go in (same as the server). */
export function allowedBoxes(dice: number[], sheet: Record<string, number>): string[] {
  const open = [...UPPER, ...LOWER].filter((box) => sheet[box] === undefined);
  if (!isJoker(dice, sheet)) return open;
  const upper = UPPER[dice[0] - 1];
  if (sheet[upper] === undefined) return [upper];
  const lower = open.filter((box) => LOWER.includes(box));
  return lower.length ? lower : open;
}

/** What the dice are worth in a box (same as the server); a sheet enables the joker rule. */
export function diceScore(box: string, dice: number[], sheet?: Record<string, number>): number {
  if (JOKER_POINTS[box] !== undefined && isJoker(dice, sheet)) return JOKER_POINTS[box];
  const counts = new Map<number, number>();
  for (const d of dice) counts.set(d, (counts.get(d) ?? 0) + 1);
  const most = Math.max(...counts.values());
  const sum = dice.reduce((a, b) => a + b, 0);
  const has = (run: number[]) => run.every((f) => counts.has(f));
  const upper = UPPER.indexOf(box);
  if (upper >= 0) return (upper + 1) * (counts.get(upper + 1) ?? 0);
  switch (box) {
    case "three_kind":
      return most >= 3 ? sum : 0;
    case "four_kind":
      return most >= 4 ? sum : 0;
    case "full_house":
      return [...counts.values()].sort().join() === "2,3" ? 25 : 0;
    case "small_straight":
      return has([1, 2, 3, 4]) || has([2, 3, 4, 5]) || has([3, 4, 5, 6]) ? 30 : 0;
    case "large_straight":
      return counts.size === 5 && (has([1, 2, 3, 4, 5]) || has([2, 3, 4, 5, 6])) ? 40 : 0;
    case "five_kind":
      return most === 5 ? 50 : 0;
    default:
      return sum;
  }
}
