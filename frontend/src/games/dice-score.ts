export const UPPER = ["ones", "twos", "threes", "fours", "fives", "sixes"];

/** What the dice are worth in a box (same as the server). */
export function diceScore(box: string, dice: number[]): number {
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
