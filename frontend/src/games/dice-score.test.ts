import { describe, expect, it } from "vitest";
import { LOWER, UPPER, allowedBoxes, diceScore, isJoker } from "./dice-score";

describe("diceScore", () => {
  it("matches the server's scoring", () => {
    expect(diceScore("threes", [3, 3, 1, 3, 6])).toBe(9);
    expect(diceScore("three_kind", [3, 3, 1, 3, 6])).toBe(16);
    expect(diceScore("four_kind", [3, 3, 1, 3, 6])).toBe(0);
    expect(diceScore("full_house", [2, 2, 5, 5, 5])).toBe(25);
    expect(diceScore("full_house", [5, 5, 5, 5, 5])).toBe(0);
    expect(diceScore("small_straight", [1, 3, 4, 2, 6])).toBe(30);
    expect(diceScore("large_straight", [2, 3, 4, 5, 6])).toBe(40);
    expect(diceScore("large_straight", [1, 3, 4, 5, 6])).toBe(0);
    expect(diceScore("five_kind", [4, 4, 4, 4, 4])).toBe(50);
    expect(diceScore("chance", [1, 2, 3, 4, 6])).toBe(16);
  });
});

describe("joker rule", () => {
  const fours = [4, 4, 4, 4, 4];
  it("needs a filled 5 of a kind box", () => {
    expect(isJoker(fours, {})).toBe(false);
    expect(diceScore("large_straight", fours, {})).toBe(0);
  });
  it("forces the upper box, then any lower box in full, then an upper box", () => {
    expect(allowedBoxes(fours, { five_kind: 0 })).toEqual(["fours"]);
    const sheet = { five_kind: 50, fours: 12, chance: 20 };
    expect(allowedBoxes(fours, sheet)).toEqual(["three_kind", "four_kind", "full_house", "small_straight", "large_straight"]);
    expect(diceScore("large_straight", fours, sheet)).toBe(40);
    expect(diceScore("full_house", fours, sheet)).toBe(25);
    const full = Object.fromEntries([...UPPER, ...LOWER].filter((b) => b !== "ones").map((b) => [b, 0]));
    expect(allowedBoxes(fours, full)).toEqual(["ones"]);
  });
});
