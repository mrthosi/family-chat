import { describe, expect, it } from "vitest";
import { asMeld, restoreOrder, sortCards } from "./romi-meld";

const cards = (text: string): string[] => text.split(" ");

describe("asMeld", () => {
  it.each([
    ["h5 h7 h6", 18],
    ["hA h2 h3", 6],
    ["hQ hA hK", 31],
    ["sA hA dA", 33],
    ["sT hT dT cT", 40],
  ])("%s is worth %i", (text, points) => {
    expect(asMeld(cards(text))?.points).toBe(points);
  });

  it.each(["hK hA h2", "h5 h6", "h5 h6 h8", "h5 h6 s7", "h9 h9 s9", "h9 s9 d9 c9 c9"])("%s is not a meld", (text) => {
    expect(asMeld(cards(text))).toBeNull();
  });

  it("orders a sequence", () => {
    expect(asMeld(cards("hA hQ hK"))?.cards).toEqual(cards("hQ hK hA"));
  });
});

it("sorts by suit and by rank", () => {
  expect(sortCards(cards("cA h5 s9 h2"), "suit")).toEqual(cards("s9 h2 h5 cA"));
  expect(sortCards(cards("cA h5 s9 h2"), "rank")).toEqual(cards("cA h2 h5 s9"));
});

it("restores the order of a hand", () => {
  expect(restoreOrder(cards("s2 s2 h4 cK"), cards("cK s2 d9"))).toEqual(cards("cK s2 s2 h4"));
});
