import { css, html, svg, type SVGTemplateResult, type TemplateResult } from "lit";
import type { GameStringKey, GameTranslate } from "./strings";

/**
 * The 32-card Hungarian pack, drawn for this app (no scanned artwork).
 * A card is suit + rank, as on the server: h hearts, b bells, l leaves,
 * a acorns; 7 8 9 T U(nder) O(ver) K(ing) A(ce).
 */
export const SUITS = ["h", "b", "l", "a"] as const;

const INK = "#3b2a20";
const PAPER = "#fdf6e3";
const SKIN = "#f3cda6";

/** A suit sign around (0, 0), about 20 units high. */
function pip(suit: string, x: number, y: number, scale = 1, turn = 0): SVGTemplateResult {
  let shape: SVGTemplateResult;
  switch (suit) {
    case "h":
      shape = svg`<path d="M0,9.5C-4,5 -10,1 -10,-4.2C-10,-8 -7,-10 -4.6,-10C-2.4,-10 -0.7,-8.6 0,-6.6C0.7,-8.6 2.4,-10 4.6,-10C7,-10 10,-8 10,-4.2C10,1 4,5 0,9.5Z" fill="#d3262f" stroke="#8c141b" stroke-width="1"/>
        <path d="M-6.8,-4.5C-6.8,-6.4 -5.8,-7.3 -4.4,-7.3" fill="none" stroke="#ffb3b0" stroke-width="1.4" stroke-linecap="round"/>`;
      break;
    case "b":
      shape = svg`<path d="M-2.4,-9.5a2.4,2 0 1 1 4.8,0" fill="none" stroke="${INK}" stroke-width="1.3"/>
        <circle cx="0" cy="0.6" r="9" fill="#f2b81d" stroke="#8a5a06" stroke-width="1"/>
        <path d="M-9,-0.8H9V2.2H-9Z" fill="#c9302c" stroke="#8a5a06" stroke-width="0.8"/>
        <path d="M0,5.2V9.4M-1.9,5h3.8" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M-5.6,-3.4C-4.6,-5.4 -3,-6.4 -1.4,-6.7" fill="none" stroke="#fff3c0" stroke-width="1.4" stroke-linecap="round"/>`;
      break;
    case "l":
      shape = svg`<path d="M0,-10C5,-6.5 9.5,-2.6 9.5,1.6C9.5,5 6.8,6.6 4.4,6.4C2.6,6.3 1,5.4 0,4C-1,5.4 -2.6,6.3 -4.4,6.4C-6.8,6.6 -9.5,5 -9.5,1.6C-9.5,-2.6 -5,-6.5 0,-10Z" fill="#3f9b3c" stroke="#1d5a22" stroke-width="1"/>
        <path d="M0,-6.5V10M0,1.5L-5,-1.6M0,1.5L5,-1.6" fill="none" stroke="#1d5a22" stroke-width="1.1" stroke-linecap="round"/>`;
      break;
    default:
      shape = svg`<path d="M-5.6,-1.5C-5.6,5 -2.6,8 0,10C2.6,8 5.6,5 5.6,-1.5Z" fill="#c98a3c" stroke="#6b3d12" stroke-width="1"/>
        <path d="M-7.4,-1.2C-7.4,-6 -4,-8 0,-8C4,-8 7.4,-6 7.4,-1.2C4.6,0.2 -4.6,0.2 -7.4,-1.2Z" fill="#4f8a35" stroke="#2c5419" stroke-width="1"/>
        <path d="M0,-8V-11M-4,-5L-1.6,-2.4M0,-5.8L2.4,-3M3.6,-5.4L5.4,-3.4" stroke="#2c5419" stroke-width="1" stroke-linecap="round"/>`;
  }
  return svg`<g transform="translate(${x} ${y}) rotate(${turn}) scale(${scale})">${shape}</g>`;
}

/** Coat, trim and hat colours of the figures of a suit. */
const CLOTHES: Record<string, [string, string, string]> = {
  h: ["#c0392b", "#f4d9a4", "#7c1f1a"],
  b: ["#2f6fa8", "#f2b81d", "#1f4467"],
  l: ["#3d8b40", "#f0e2b0", "#1f5426"],
  a: ["#b5651d", "#f4d9a4", "#6b3d12"],
};

/** The upper half of a double-headed figure card (0..100 × 0..80). */
function figure(suit: string, rank: string): SVGTemplateResult {
  const [coat, trim, hat] = CLOTHES[suit];
  const hair = rank === "K" ? "#9c9184" : rank === "O" ? "#4a2f1d" : "#c58a3a";
  const head = svg`
    <path d="M37,31C35,42 37,49 41,52H59C63,49 65,42 63,31Z" fill="${hair}" stroke="${INK}" stroke-width="1"/>
    <path d="M45,48V57H55V48Z" fill="${SKIN}" stroke="${INK}" stroke-width="1"/>
    <path d="M40,30V41C40,48 45,52.5 50,52.5C55,52.5 60,48 60,41V30Z" fill="${SKIN}" stroke="${INK}" stroke-width="1"/>
    <circle cx="45.4" cy="38.5" r="1.3" fill="${INK}"/><circle cx="54.6" cy="38.5" r="1.3" fill="${INK}"/>
    <path d="M43,35.6C44,34.7 46,34.7 47.2,35.5M52.8,35.5C54,34.7 56,34.7 57,35.6M50,39.5L49,43H51" fill="none" stroke="${INK}" stroke-width="0.9" stroke-linecap="round"/>
    <circle cx="43.4" cy="43" r="1.9" fill="#e79a80" opacity="0.7"/><circle cx="56.6" cy="43" r="1.9" fill="#e79a80" opacity="0.7"/>`;
  const body = svg`
    <path d="M14,80C15,64 26,57 41,55L50,62L59,55C74,57 85,64 86,80Z" fill="${coat}" stroke="${INK}" stroke-width="1.2"/>
    <path d="M41,55L50,62L59,55L61,60L50,70L39,60Z" fill="${trim}" stroke="${INK}" stroke-width="1"/>`;
  if (rank === "K") {
    return svg`
      <path d="M22,80V34C22,26 30,22 34,18H66C70,22 78,26 78,34V80Z" fill="${hat}" stroke="${INK}" stroke-width="1"/>
      <path d="M27,80V36C28,30 33,27 36,24H64C67,27 72,30 73,36V80Z" fill="${coat}" opacity="0.55"/>
      ${head}${body}
      <path d="M31,58C36,65 43,68.5 50,68.5C57,68.5 64,65 69,58L73,62C68,71 59,75.5 50,75.5C41,75.5 32,71 27,62Z" fill="#fffdf6" stroke="${INK}" stroke-width="1"/>
      <path d="M35,65l1,3M42,69l0.6,3M50,70v3M58,69l-0.6,3M65,65l-1,3" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M40.5,42C41,54 45,60 50,61C55,60 59,54 59.5,42C57,45.5 54,45 50,44.6C46,45 43,45.5 40.5,42Z" fill="${hair}" stroke="${INK}" stroke-width="0.9"/>
      <path d="M47.6,47.6H52.4" stroke="#9b3b2e" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M36,31L33.5,14L41.5,21L50,10L58.5,21L66.5,14L64,31C55,28.6 45,28.6 36,31Z" fill="#f2b81d" stroke="#8a5a06" stroke-width="1.1" stroke-linejoin="round"/>
      <circle cx="50" cy="24" r="2" fill="#c9302c"/><circle cx="42" cy="25.4" r="1.4" fill="#2f6fa8"/><circle cx="58" cy="25.4" r="1.4" fill="#2f6fa8"/>`;
  }
  if (rank === "O") {
    return svg`
      <path d="M80,80V20" stroke="#7a4a21" stroke-width="2.6"/>
      <path d="M80,9L83,20L80,26L77,20Z" fill="#cfd6da" stroke="${INK}" stroke-width="0.9"/>
      <path d="M81,24C88,22 91,27 90,34C87,31 84,31 81,32Z" fill="#cfd6da" stroke="${INK}" stroke-width="0.9"/>
      ${head}${body}
      <circle cx="80" cy="69" r="4.4" fill="${SKIN}" stroke="${INK}" stroke-width="1"/>
      <path d="M50,44.4C47,43.4 43.5,44.6 41,47.4C45,47.6 48,47 50,45.8C52,47 55,47.6 59,47.4C56.5,44.6 53,43.4 50,44.4Z" fill="${hair}" stroke="${INK}" stroke-width="0.7"/>
      <path d="M46.5,49.2C48.5,50.2 51.5,50.2 53.5,49.2" fill="none" stroke="#9b3b2e" stroke-width="1.1" stroke-linecap="round"/>
      <path d="M28,31.5C35,27 65,27 72,31.5C66,35 34,35 28,31.5Z" fill="${hat}" stroke="${INK}" stroke-width="1"/>
      <path d="M38,30C38,20 43,16.5 50,16.5C57,16.5 62,20 62,30C55,28 45,28 38,30Z" fill="${hat}" stroke="${INK}" stroke-width="1"/>
      <path d="M60,27C66,24 71,17 69,9C62,10 57,17 58,26Z" fill="#fffdf6" stroke="${INK}" stroke-width="0.9"/>
      <path d="M39,27.6C46,25.8 54,25.8 61,27.6" fill="none" stroke="${trim}" stroke-width="2"/>`;
  }
  return svg`
    ${head}${body}
    <path d="M26,64L70,80" stroke="${trim}" stroke-width="3.4"/>
    <path d="M46,47.2C48,49.4 52,49.4 54,47.2" fill="none" stroke="#9b3b2e" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M36,32C34,22 42,16 52,17C61,17.6 66,24 64,32C55,28.4 45,28.4 36,32Z" fill="${coat}" stroke="${INK}" stroke-width="1"/>
    <path d="M35.6,32.4C44,28 56,28 64.4,32.4" fill="none" stroke="${trim}" stroke-width="2.6"/>
    <path d="M39,25C31,22 27,15 30,7C37,9 42,15 42.5,22Z" fill="${trim}" stroke="${INK}" stroke-width="0.9"/>`;
}

/** The season of each ace, as on the traditional pack. */
const SEASON: Record<string, GameStringKey> = {
  h: "card_spring",
  b: "card_summer",
  l: "card_autumn",
  a: "card_winter",
};

function season(suit: string): SVGTemplateResult {
  const around = (count: number, draw: (angle: number) => SVGTemplateResult): SVGTemplateResult[] =>
    Array.from({ length: count }, (_, i) => draw((360 / count) * i));
  switch (suit) {
    case "h": // a wreath of flowers
      return svg`<circle cx="50" cy="76" r="33" fill="none" stroke="#5d9c46" stroke-width="2.4"/>
        ${around(
          8,
          (a) => svg`<g transform="rotate(${a} 50 76) translate(50 43)">
            ${around(5, (b) => svg`<circle cx="0" cy="-3.2" r="2.7" fill="${a % 90 ? "#f7b6c8" : "#fff"}" stroke="#b9647c" stroke-width="0.5" transform="rotate(${b})"/>`)}
            <circle r="1.9" fill="#f2b81d"/></g>`,
        )}`;
    case "b": // the sun
      return svg`${around(
        16,
        (a) => svg`<path d="M46.5,46L50,${a % 45 ? 40 : 34}L53.5,46Z" fill="#f59f1b" stroke="#a85f07" stroke-width="0.6" transform="rotate(${a} 50 76)"/>`,
      )}<circle cx="50" cy="76" r="29" fill="#ffe08a" stroke="#a85f07" stroke-width="1"/>`;
    case "l": // falling leaves and grapes
      return svg`${around(
        10,
        (a) => svg`<path d="M50,38C54,41 55,45 50,49C45,45 46,41 50,38Z" fill="${a % 72 ? "#d9822b" : "#b8442a"}" stroke="#6b3d12" stroke-width="0.7" transform="rotate(${a} 50 76) rotate(24 50 43)"/>`,
      )}
        ${[-1, 1].map((d) =>
          [[0, 0], [5, 0], [10, 0], [2.5, 4.5], [7.5, 4.5], [5, 9]].map(
            ([x, y]) => svg`<circle cx="${50 + d * (17 + x)}" cy="${113 + y}" r="2.9" fill="#6c3f86" stroke="#3b1f4c" stroke-width="0.6"/>`,
          ),
        )}`;
    default: // a snowflake
      return svg`<circle cx="50" cy="76" r="35" fill="#dcecf7"/>
        ${around(
          6,
          (a) => svg`<path d="M50,58V42M50,48L45,43.5M50,48L55,43.5M50,54L45.6,50M50,54L54.4,50" fill="none" stroke="#4f86b0" stroke-width="1.7" stroke-linecap="round" transform="rotate(${a} 50 76)"/>`,
        )}`;
  }
}

/** Where the pips of the number cards stand; lower ones are upside down. */
const SPOTS: Record<string, [number, number][]> = {
  "7": [[30, 32], [70, 32], [50, 55], [30, 78], [70, 78], [30, 124], [70, 124]],
  "8": [[30, 32], [70, 32], [50, 55], [30, 78], [70, 78], [50, 101], [30, 124], [70, 124]],
  "9": [[30, 32], [70, 32], [30, 63], [70, 63], [50, 78], [30, 93], [70, 93], [30, 124], [70, 124]],
  T: [[30, 32], [70, 32], [50, 47], [30, 63], [70, 63], [30, 93], [70, 93], [50, 109], [30, 124], [70, 124]],
};

const NUMERALS: Record<string, string> = { "7": "VII", "8": "VIII", "9": "IX", T: "X" };

function corner(rank: string, t: GameTranslate): string {
  return NUMERALS[rank] ?? t(`card_short_${rank}` as GameStringKey);
}

/** Full name for screen readers and messages, e.g. "Heart Over". */
export function cardName(card: string, t: GameTranslate): string {
  return `${t(`suit_${card[0]}` as GameStringKey)} ${t(`rank_${card[1]}` as GameStringKey)}`;
}

/** Suit sign on its own. */
export function suitSign(suit: string, size = 22): TemplateResult {
  return html`<svg class="suit" width=${size} height=${size} viewBox="-12 -12 24 24" aria-hidden="true">${pip(suit, 0, 0)}</svg>`;
}

export function cardFace(card: string, t: GameTranslate): TemplateResult {
  const [suit, rank] = card;
  const label = corner(rank, t);
  const red = suit === "h" || suit === "b";
  const index = svg`
    <text x="5" y="18" font-size="${label.length > 3 ? 12.5 : 16}" font-weight="700" font-family="Georgia, 'Times New Roman', serif" fill="${red ? "#b01f27" : "#22431c"}">${label}</text>
    ${rank in SPOTS ? "" : pip(suit, 13, 31, 0.86)}`;
  let middle: SVGTemplateResult;
  if (rank === "A") {
    middle = svg`${season(suit)}${pip(suit, 50, 76, 2.1)}
      <path d="M22,130H78L83,136.5L78,143H22L17,136.5Z" fill="#f4d9a4" stroke="${INK}" stroke-width="0.9"/>
      <text x="50" y="140.3" text-anchor="middle" font-size="10" font-weight="700" font-family="Georgia, serif" fill="${INK}">${t(SEASON[suit])}</text>`;
  } else if (rank in SPOTS) {
    middle = svg`${SPOTS[rank].map(([x, y]) => pip(suit, x, y, 1.05, y > 78 ? 180 : 0))}`;
  } else {
    middle = svg`${figure(suit, rank)}
      <g transform="rotate(180 50 78)">${figure(suit, rank)}</g>
      <rect x="4" y="70" width="92" height="16" fill="#f4d9a4" stroke="${INK}" stroke-width="0.9"/>
      <text x="50" y="82" text-anchor="middle" font-size="11" font-weight="700" letter-spacing="1" font-family="Georgia, serif" fill="${INK}">${t(`rank_${rank}` as GameStringKey).toUpperCase()}</text>`;
  }
  return html`<svg class="face" viewBox="0 0 100 156" role="img" aria-label=${cardName(card, t)}>
    <rect x="1" y="1" width="98" height="154" rx="8" fill=${PAPER} stroke="#8d7b63" stroke-width="1.5"></rect>
    ${middle} ${index}
    ${rank === "A" ? "" : svg`<g transform="rotate(180 50 78)">${index}</g>`}
  </svg>`;
}

export function cardBack(): TemplateResult {
  return html`<svg class="face" viewBox="0 0 100 156" aria-hidden="true">
    <rect x="1" y="1" width="98" height="154" rx="8" fill=${PAPER} stroke="#8d7b63" stroke-width="1.5"></rect>
    <rect x="7" y="7" width="86" height="142" rx="5" fill="#8c2f2b"></rect>
    ${Array.from({ length: 5 }, (_, row) =>
      Array.from(
        { length: 3 },
        (_, col) => svg`<g transform="translate(${22 + col * 28} ${23 + row * 27.5})">
          <path d="M0,-11L10,0L0,11L-10,0Z" fill="none" stroke="#f0d9a8" stroke-width="1.5"/>
          <circle r="2.8" fill="#f0d9a8"/></g>`,
      ),
    )}
  </svg>`;
}

export const cardStyles = css`
  .face {
    display: block;
    width: 100%;
    height: auto;
    filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.35));
  }
  .suit {
    vertical-align: -5px;
  }
  .seats {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 6px;
  }
  .seat {
    display: flex;
    align-items: center;
    gap: 6px;
    max-width: 100%;
    padding: 5px 11px;
    border-radius: 16px;
    border: 2px solid transparent;
    background: var(--fc-surface);
    font-size: 14px;
  }
  .seat .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 120px;
  }
  .seat .mini {
    width: 12px;
    flex: none;
  }
  .seat.on {
    border-color: var(--fc-accent);
  }
  .seat.gone {
    opacity: 0.5;
    text-decoration: line-through;
  }
  .table {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: center;
    gap: 14px;
    margin: 14px 0;
  }
  .stack {
    width: 84px;
    text-align: center;
    font-size: 13px;
    color: var(--fc-muted);
  }
  .stack .face {
    margin-bottom: 4px;
  }
  .hand {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 6px;
    margin-top: 10px;
  }
  .hand button {
    width: clamp(62px, 18vw, 88px);
    border-radius: 8px;
    transition: transform 0.12s;
  }
  .hand.many button {
    width: clamp(52px, 14.6vw, 70px);
  }
  .hand button.can {
    transform: translateY(-4px);
    outline: 2px solid var(--fc-accent);
    outline-offset: 1px;
  }
  .hand button.no {
    opacity: 0.55;
  }
  .hand button[disabled] {
    cursor: default;
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 8px;
    margin: 10px 0;
  }
  .btn[disabled] {
    opacity: 0.5;
  }
`;
