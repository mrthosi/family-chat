import { SUITS } from "./french";

const ORDERS = ["A23456789TJQK", "23456789TJQKA"];

export interface Meld {
  /** In the order they lie on the table. */
  cards: string[];
  points: number;
}

function cardPoints(card: string): number {
  if (card[1] === "A") return 11;
  return "TJQK".includes(card[1]) ? 10 : Number(card[1]);
}

/**
 * The meld some cards form, or null: at least three of a suit in sequence, or
 * three or four of a rank in different suits. The server checks it again
 * (`as_meld` in romi.py).
 */
export function asMeld(cards: string[]): Meld | null {
  if (cards.length < 3 || new Set(cards).size !== cards.length) return null;
  const points = cards.reduce((sum, card) => sum + cardPoints(card), 0);
  if (cards.every((card) => card[1] === cards[0][1])) return { cards: sortCards(cards, "suit"), points };
  if (cards.some((card) => card[0] !== cards[0][0])) return null;
  for (const order of ORDERS) {
    const sorted = [...cards].sort((a, b) => order.indexOf(a[1]) - order.indexOf(b[1]));
    if (order.includes(sorted.map((card) => card[1]).join(""))) {
      return { cards: sorted, points: sorted[0][1] === "A" ? points - 10 : points };
    }
  }
  return null;
}

/** Cards sorted by suit then rank, or by rank then suit (ace low). */
export function sortCards(cards: string[], by: "suit" | "rank"): string[] {
  const suit = (card: string): number => (SUITS as readonly string[]).indexOf(card[0]);
  const rank = (card: string): number => ORDERS[0].indexOf(card[1]);
  return [...cards].sort((a, b) =>
    by === "suit" ? suit(a) - suit(b) || rank(a) - rank(b) : rank(a) - rank(b) || suit(a) - suit(b),
  );
}

/** Put the cards of a hand in the order remembered on this device; unknown ones go last. */
export function restoreOrder(hand: string[], saved: string[]): string[] {
  const left = [...hand];
  const kept = saved.filter((card) => {
    const at = left.indexOf(card);
    if (at >= 0) left.splice(at, 1);
    return at >= 0;
  });
  return [...kept, ...left];
}
