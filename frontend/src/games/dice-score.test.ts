import { describe, expect, it } from "vitest";
import { diceScore } from "./dice-score";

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
