import { html, svg, type SVGTemplateResult, type TemplateResult } from "lit";
import type { GameStringKey, GameTranslate } from "./strings";

/**
 * The French pack, drawn for this app (no scanned artwork).
 * A card is suit + rank, as on the server: s spades, h hearts, d diamonds,
 * c clubs; A 2-9 T J Q K. The jokers are XR (red) and XB (black).
 */
export const SUITS = ["s", "h", "d", "c"] as const;

const INK = "#1d2330";
const RED = "#cf2030";
const PAPER = "#fffefa";
const SKIN = "#f6d3b0";
const GOLD = "#f0b429";

export function isJoker(card: string): boolean {
  return card[0] === "X";
}

export function isRed(card: string): boolean {
  return card[0] === "h" || card[0] === "d" || card === "XR";
}

const SHAPES: Record<string, string> = {
  s: "M0,-10C3,-5.5 9.5,-2 9.5,3C9.5,6.4 7,8 4.8,8C3,8 1.6,7 0.9,5.6C1.1,7.8 1.9,9.4 3.2,10.4H-3.2C-1.9,9.4 -1.1,7.8 -0.9,5.6C-1.6,7 -3,8 -4.8,8C-7,8 -9.5,6.4 -9.5,3C-9.5,-2 -3,-5.5 0,-10Z",
  h: "M0,10C-4,5 -10,1 -10,-4.2C-10,-7.8 -7.2,-9.6 -4.8,-9.6C-2.5,-9.6 -0.7,-8.2 0,-6.2C0.7,-8.2 2.5,-9.6 4.8,-9.6C7.2,-9.6 10,-7.8 10,-4.2C10,1 4,5 0,10Z",
  d: "M0,-10.5C2,-6.5 4.8,-3 8,0C4.8,3 2,6.5 0,10.5C-2,6.5 -4.8,3 -8,0C-4.8,-3 -2,-6.5 0,-10.5Z",
  c: "M0,-10A4.7,4.7 0 0 1 3.6,-2.3A4.8,4.8 0 1 1 0.9,4.6C1.1,7.4 1.9,9.3 3.2,10.4H-3.2C-1.9,9.3 -1.1,7.4 -0.9,4.6A4.8,4.8 0 1 1 -3.6,-2.3A4.7,4.7 0 0 1 0,-10Z",
};

const ink = (suit: string): string => (suit === "h" || suit === "d" ? RED : INK);

/** A suit sign around (0, 0), about 20 units high. */
function pip(suit: string, x: number, y: number, scale = 1, turn = 0): SVGTemplateResult {
  return svg`<path d=${SHAPES[suit]} fill=${ink(suit)} transform="translate(${x} ${y}) rotate(${turn}) scale(${scale})"/>`;
}

/** Where the pips of the number cards stand; those below the middle are upside down. */
const L = 37;
const M = 50;
const R = 63;
const SPOTS: Record<string, [number, number][]> = {
  "2": [[M, 30], [M, 110]],
  "3": [[M, 30], [M, 70], [M, 110]],
  "4": [[L, 30], [R, 30], [L, 110], [R, 110]],
  "5": [[L, 30], [R, 30], [M, 70], [L, 110], [R, 110]],
  "6": [[L, 30], [R, 30], [L, 70], [R, 70], [L, 110], [R, 110]],
  "7": [[L, 30], [R, 30], [M, 50], [L, 70], [R, 70], [L, 110], [R, 110]],
  "8": [[L, 30], [R, 30], [M, 50], [L, 70], [R, 70], [M, 90], [L, 110], [R, 110]],
  "9": [[L, 28], [R, 28], [L, 56], [R, 56], [M, 70], [L, 84], [R, 84], [L, 112], [R, 112]],
  T: [[L, 28], [R, 28], [M, 42], [L, 56], [R, 56], [L, 84], [R, 84], [M, 98], [L, 112], [R, 112]],
};

/** The upper half of a double-headed court card (0..100 x 0..70). */
function court(suit: string, rank: string): SVGTemplateResult {
  const red = suit === "h" || suit === "d";
  const coat = red ? "#c22a35" : "#27447c";
  const trim = red ? "#27447c" : "#c22a35";
  const hair = rank === "K" ? "#8b7f74" : rank === "Q" ? "#8a4b22" : "#d59a3d";
  const face = svg`
    <path d="M41,28V38C41,45 45.5,49 50,49C54.5,49 59,45 59,38V28Z" fill=${SKIN} stroke=${INK} stroke-width="1"/>
    <circle cx="46" cy="36" r="1.2" fill=${INK}/><circle cx="54" cy="36" r="1.2" fill=${INK}/>
    <path d="M43.8,33.4C44.8,32.6 46.6,32.6 47.6,33.3M52.4,33.3C53.4,32.6 55.2,32.6 56.2,33.4M50,36.6L49,40H51" fill="none" stroke=${INK} stroke-width="0.9" stroke-linecap="round"/>`;
  const body = svg`
    <path d="M23,70C23,58 32,53 43,51L50,57L57,51C68,53 77,58 77,70Z" fill=${coat} stroke=${INK} stroke-width="1.1"/>
    <path d="M43,51L50,57L57,51L60,55L50,65L40,55Z" fill=${GOLD} stroke=${INK} stroke-width="0.9"/>
    <path d="M29,70C30,64 33,60 37,58M71,70C70,64 67,60 63,58" fill="none" stroke=${GOLD} stroke-width="2.4"/>`;
  if (rank === "K") {
    return svg`
      <path d="M38,28C35,38 36,46 40,51H60C64,46 65,38 62,28Z" fill=${hair} stroke=${INK} stroke-width="1"/>
      ${body}${face}
      <path d="M41,38C41,50 45,57 50,58.5C55,57 59,50 59,38C57,42 54,42.4 50,41.6C46,42.4 43,42 41,38Z" fill=${hair} stroke=${INK} stroke-width="0.9"/>
      <path d="M47.6,45H52.4" stroke="#8f3328" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M38,29L35,14L43,20L50,10L57,20L65,14L62,29C54,26.6 46,26.6 38,29Z" fill=${GOLD} stroke=${INK} stroke-width="1" stroke-linejoin="round"/>
      <circle cx="50" cy="22" r="1.9" fill=${trim}/><circle cx="42.6" cy="23.6" r="1.3" fill=${coat}/><circle cx="57.4" cy="23.6" r="1.3" fill=${coat}/>`;
  }
  if (rank === "Q") {
    return svg`
      <path d="M50,18C36,18 34,30 35,40C35.6,48 32,52 33,57H67C68,52 64.4,48 65,40C66,30 64,18 50,18Z" fill=${hair} stroke=${INK} stroke-width="1"/>
      ${body}${face}
      <path d="M41,34C42,28 46,26.6 50,25.4C54,26.6 58,28 59,34L60,27C55,22 45,22 40,27Z" fill=${hair} stroke=${INK} stroke-width="0.7"/>
      <circle cx="44" cy="40.6" r="1.8" fill="#ec9d8a" opacity="0.75"/><circle cx="56" cy="40.6" r="1.8" fill="#ec9d8a" opacity="0.75"/>
      <path d="M47.4,43.6C49,42.6 51,42.6 52.6,43.6C51,45.4 49,45.4 47.4,43.6Z" fill="#b5303a"/>
      <path d="M39,25L37,15L43.6,19L50,12L56.4,19L63,15L61,25C54,22.6 46,22.6 39,25Z" fill=${GOLD} stroke=${INK} stroke-width="1" stroke-linejoin="round"/>
      <circle cx="50" cy="12" r="1.8" fill=${trim} stroke=${INK} stroke-width="0.6"/>
      <circle cx="50" cy="59.6" r="2.2" fill=${trim} stroke=${INK} stroke-width="0.7"/>`;
  }
  return svg`
    <path d="M38,26C36,36 36,44 40,48H60C64,44 64,36 62,26Z" fill=${hair} stroke=${INK} stroke-width="1"/>
    ${body}${face}
    <path d="M46.6,43.8C48.6,45.4 51.4,45.4 53.4,43.8" fill="none" stroke="#9b3b2e" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M36,28C34,17 43,13 52,14C61,15 66,20 64,28C55,25 45,25 36,28Z" fill=${coat} stroke=${INK} stroke-width="1"/>
    <path d="M36,28.6C45,25 55,25 64,28.6" fill="none" stroke=${GOLD} stroke-width="2.6"/>
    <path d="M61,24C70,21 73,15 70,9C63,11 59,16 59,22Z" fill=${trim} stroke=${INK} stroke-width="0.9"/>`;
}

function joker(red: boolean): SVGTemplateResult {
  const main = red ? RED : INK;
  const other = red ? "#27447c" : "#8d95a5";
  const letters = "JOKER".split("").map((c, i) => svg`<text x="12" y=${22 + i * 14} text-anchor="middle">${c}</text>`);
  const index = svg`<g font-size="14" font-weight="700" font-family="Arial, Helvetica, sans-serif" fill=${main}>${letters}</g>`;
  return svg`${index}<g transform="rotate(180 50 70)">${index}</g>
    <path d="M50,42C44,24 30,24 25,38C33,35 37,43 38,54ZM50,42C56,24 70,24 75,38C67,35 63,43 62,54Z" fill=${main} stroke=${INK} stroke-width="1"/>
    <path d="M38,54C40,40 46,32 50,24C54,32 60,40 62,54Z" fill=${other} stroke=${INK} stroke-width="1"/>
    <circle cx="25" cy="39" r="3.4" fill=${GOLD} stroke=${INK} stroke-width="0.8"/><circle cx="75" cy="39" r="3.4" fill=${GOLD} stroke=${INK} stroke-width="0.8"/><circle cx="50" cy="23" r="3.4" fill=${GOLD} stroke=${INK} stroke-width="0.8"/>
    <path d="M38,53V64C38,74 44,80 50,80C56,80 62,74 62,64V53Z" fill=${SKIN} stroke=${INK} stroke-width="1"/>
    <path d="M37,54C45,50.6 55,50.6 63,54" fill="none" stroke=${GOLD} stroke-width="3"/>
    <circle cx="45" cy="62" r="1.5" fill=${INK}/><circle cx="55" cy="62" r="1.5" fill=${INK}/>
    <circle cx="50" cy="66.4" r="2" fill="#e2574c"/>
    <path d="M42.6,69C45,76 55,76 57.4,69C53,71.4 47,71.4 42.6,69Z" fill="#fff" stroke=${INK} stroke-width="0.9"/>
    <path d="M50,82L40,79L31,90L38,92L36,103L46,97L50,107L54,97L64,103L62,92L69,90L60,79Z" fill=${main} stroke=${INK} stroke-width="1" stroke-linejoin="round"/>
    <circle cx="50" cy="90" r="2.6" fill=${GOLD} stroke=${INK} stroke-width="0.7"/>`;
}

/** Full name for screen readers and messages, e.g. "Hearts queen". */
export function cardName(card: string, t: GameTranslate): string {
  if (isJoker(card)) return t(card === "XR" ? "french_joker_red" : "french_joker_black");
  const [suit, rank] = card;
  const name = "AJQK".includes(rank) ? t(`french_${rank}` as GameStringKey) : rank === "T" ? "10" : rank;
  return `${t(`french_${suit}` as GameStringKey)} ${name}`;
}

/** Suit sign on its own. */
export function suitSign(suit: string, size = 22): TemplateResult {
  return html`<svg class="suit" width=${size} height=${size} viewBox="-12 -12 24 24" aria-hidden="true">${pip(suit, 0, 0)}</svg>`;
}

/** The front of a card; it fills the width of its container. */
export function cardFace(card: string, t: GameTranslate): TemplateResult {
  let content: SVGTemplateResult;
  if (isJoker(card)) {
    content = joker(card === "XR");
  } else {
    const [suit, rank] = card;
    const label = rank === "T" ? "10" : rank;
    const index = svg`
      <text x="13" y="23" text-anchor="middle" font-size="23" font-weight="700" font-family="Arial, Helvetica, sans-serif" letter-spacing=${rank === "T" ? -2.5 : 0} fill=${ink(suit)}>${label}</text>
      ${pip(suit, 13, 36, 0.8)}`;
    let middle: SVGTemplateResult;
    if (rank === "A") {
      middle = pip(suit, 50, 70, suit === "s" ? 2.9 : 2.3);
    } else if (rank in SPOTS) {
      middle = svg`${SPOTS[rank].map(([x, y]) => pip(suit, x, y, 0.86, y > 70 ? 180 : 0))}`;
    } else {
      middle = svg`<rect x="23" y="8" width="54" height="124" rx="3" fill=${isRed(card) ? "#fdeeda" : "#eaf0fa"} stroke=${ink(suit)} stroke-width="0.9"/>
        ${court(suit, rank)}<g transform="rotate(180 50 70)">${court(suit, rank)}</g>
        <path d="M23,70H77" stroke=${INK} stroke-width="1.1"/>`;
    }
    content = svg`${middle}${index}<g transform="rotate(180 50 70)">${index}</g>`;
  }
  return html`<svg class="face" viewBox="0 0 100 140" role="img" aria-label=${cardName(card, t)}>
    <rect x="1" y="1" width="98" height="138" rx="8" fill=${PAPER} stroke="#8b909c" stroke-width="1.5"></rect>
    ${content}
  </svg>`;
}

export function cardBack(): TemplateResult {
  return html`<svg class="face" viewBox="0 0 100 140" aria-hidden="true">
    <rect x="1" y="1" width="98" height="138" rx="8" fill=${PAPER} stroke="#8b909c" stroke-width="1.5"></rect>
    <rect x="7" y="7" width="86" height="126" rx="5" fill="#27447c"></rect>
    ${Array.from({ length: 5 }, (_, row) =>
      Array.from(
        { length: 4 },
        (_, col) => svg`<path d="M0,-11L9,0L0,11L-9,0Z" transform="translate(${20 + col * 20} ${22 + row * 24})" fill="none" stroke="#a9bfe8" stroke-width="1.6"/>
          <circle cx=${20 + col * 20} cy=${22 + row * 24} r="2.4" fill="#a9bfe8"/>`,
      ),
    )}
  </svg>`;
}
