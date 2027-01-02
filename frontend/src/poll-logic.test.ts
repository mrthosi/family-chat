import { describe, expect, it } from "vitest";
import { missingVotes, ranked, suggested, waitingFor } from "./poll-logic";
import type { Poll } from "./types";

const option = (id: number, text: string) => ({ id, text, by: "a" });
const poll: Poll = {
  mode: "food",
  options: [option(1, "Liver"), option(2, "Soup"), option(3, "Lasagne"), option(4, "Pizza")],
  votes: {
    a: { 1: "good", 2: "ok", 3: "good", 4: "good" },
    b: { 1: "good", 2: "ok", 3: "ok", 4: "good" },
    c: { 1: "no", 2: "ok", 3: "good" },
  },
  created_by: "a",
  closed_at: null,
};

describe("polls", () => {
  it("ranks refused options last, then by the most good votes", () => {
    expect(ranked(poll).map((o) => o.text)).toEqual(["Lasagne", "Pizza", "Soup", "Liver"]);
  });
  it("offers what somebody wants and nobody refused", () => {
    expect(suggested(poll).map((o) => o.text)).toEqual(["Lasagne", "Pizza"]);
  });
  it("waits for people with an ungraded option, or without a pick", () => {
    expect(waitingFor(poll, ["a", "b", "c", "d"])).toEqual(["c", "d"]);
    expect(["a", "c", "d"].map((user) => missingVotes(poll, user))).toEqual([0, 1, 4]);
    const pick: Poll = { ...poll, mode: "multi", votes: { a: { 2: "yes" } } };
    expect(waitingFor(pick, ["a", "b"])).toEqual(["b"]);
  });
});
