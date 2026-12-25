import { html, svg, type SVGTemplateResult, type TemplateResult } from "lit";
import type { GameStringKey, GameTranslate } from "./strings";

/**
 * The 108-card pack of Tarka, drawn for this app. A card is colour + symbol,
 * as on the server: r y g b with 0-9, S(kip), R(everse), D(raw two), and the
 * wild cards wC (colour change) and wF (draw four). Every colour also has a
 * sign (flame, sun, leaf, drop), so the cards can be told apart without it.
 */
export const COLOURS = ["r", "y", "g", "b"] as const;

const PAPER = "#fffaf0";
const NIGHT = "#2c2540";
const FONT = "ui-rounded, 'Trebuchet MS', Verdana, sans-serif";

/** Light, main and dark shade of each colour. */
const SHADES: Record<string, [string, string, string]> = {
  r: ["#ef6a5a", "#d63a3a", "#8f1f2b"],
  y: ["#ffd45c", "#f2ae1c", "#8a5600"],
  g: ["#63c07a", "#2f9a56", "#14582f"],
  b: ["#5fa8ea", "#2a74c9", "#143f7d"],
};

/** The sign of a colour around (0, 0), about 20 units high. */
function sign(colour: string, x: number, y: number, scale: number, fill: string, turn = 0): SVGTemplateResult {
  let shape: SVGTemplateResult;
  switch (colour) {
    case "r": // flame
      shape = svg`<path d="M1,-11C3,-6 8,-3.5 8,3C8,7.6 4.4,10.5 0,10.5C-4.4,10.5 -8,7.6 -8,3C-8,0 -6.4,-2.2 -4.6,-4C-4.4,-2 -3.6,-0.8 -2.2,-0.4C-2.8,-4.4 -1.8,-8.4 1,-11Z" fill=${fill} />`;
      break;
    case "y": // sun
      shape = svg`<circle r="5.4" fill=${fill} />${Array.from(
        { length: 8 },
        (_, i) => svg`<path d="M-1.9,-7L0,-11L1.9,-7Z" fill=${fill} transform="rotate(${i * 45})"/>`,
      )}`;
      break;
    case "g": // leaf
      shape = svg`<path d="M-8,9.5C-9.5,-2 -3,-9.5 9,-9.5C10,2 4,9.5 -4.6,7L-6.6,10.5Z" fill=${fill} />`;
      break;
    default: // drop
      shape = svg`<path d="M0,-11C4,-5 7.6,-1 7.6,3.2C7.6,7.6 4.2,10.5 0,10.5C-4.2,10.5 -7.6,7.6 -7.6,3.2C-7.6,-1 -4,-5 0,-11Z" fill=${fill} />`;
  }
  return svg`<g transform="translate(${x} ${y}) rotate(${turn}) scale(${scale})">${shape}</g>`;
}

/** Skip: an arrow that jumps over a player. */
function skipSign(x: number, y: number, scale: number, ink: string): SVGTemplateResult {
  return svg`<g transform="translate(${x} ${y}) scale(${scale})" fill="none" stroke=${ink} stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M-17,8C-15,-14 13,-16 16,5"/><path d="M8.5,-1L16.4,7L22,-3"/>
    <circle cx="0" cy="8" r="5" fill=${ink} stroke="none"/></g>`;
}

/** Reverse: two arrows, one each way. */
function reverseSign(x: number, y: number, scale: number, ink: string): SVGTemplateResult {
  const arrow = svg`<path d="M-15,-7H13M5,-15L14,-7L5,1"/>`;
  return svg`<g transform="translate(${x} ${y}) scale(${scale})" fill="none" stroke=${ink} stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round">
    ${arrow}<g transform="rotate(180)">${arrow}</g></g>`;
}

function text(label: string, x: number, y: number, size: number, ink: string): SVGTemplateResult {
  return svg`<text x=${x} y=${y} text-anchor="middle" font-size=${size} font-weight="800" font-family=${FONT} fill=${ink}>${label}</text>`;
}

/** The symbol of a card, centred on (x, y); ``size`` is the height of a digit. */
function symbol(kind: string, x: number, y: number, size: number, ink: string): SVGTemplateResult {
  if (kind === "S") return skipSign(x, y, size / 34, ink);
  if (kind === "R") return reverseSign(x, y, size / 34, ink);
  const label = kind === "D" ? "+2" : kind === "F" ? "+4" : kind;
  const height = label.length > 1 ? size * 1.1 : size * 1.4;
  // A line tells the six from the nine upside down.
  const line = kind === "6" || kind === "9";
  return svg`${text(label, x, y + height * 0.36, height, ink)}
    ${line ? svg`<rect x=${x - size * 0.32} y=${y + height * 0.46} width=${size * 0.64} height=${size * 0.09} rx="1" fill=${ink} />` : ""}`;
}

/** A flower of the four colours. */
function flower(x: number, y: number, scale: number, signs = true): SVGTemplateResult {
  return svg`<g transform="translate(${x} ${y}) scale(${scale})">
    ${COLOURS.map(
      (colour, i) => svg`<g transform="rotate(${i * 90 + 45})">
        <path d="M0,0C-22,-12 -19,-40 0,-40C19,-40 22,-12 0,0Z" fill=${SHADES[colour][1]} stroke=${PAPER} stroke-width="2"/>
        ${signs ? sign(colour, 0, -25, 0.85, PAPER, -i * 90 - 45) : ""}</g>`,
    )}</g>`;
}

/** Name for messages and screen readers, e.g. "red 7". */
export function cardName(card: string, t: GameTranslate): string {
  if (card[0] === "w") return t(`tarka_${card}` as GameStringKey);
  const kind = /\d/.test(card[1]) ? card[1] : t(`tarka_sym_${card[1]}` as GameStringKey);
  return `${t(`tarka_${card[0]}` as GameStringKey)} ${kind}`;
}

/** The sign of a colour on its own, on a round spot of that colour. */
export function colourSign(colour: string, size = 28): TemplateResult {
  return html`<svg class="suit" width=${size} height=${size} viewBox="-16 -16 32 32" aria-hidden="true">
    ${svg`<circle r="15" fill=${SHADES[colour][1]} stroke=${SHADES[colour][2]} stroke-width="1.5"/>${sign(colour, 0, 0, 0.9, PAPER)}`}
  </svg>`;
}

/** A card; a wild card on the table is framed in the colour that was named. */
export function cardFace(card: string, t: GameTranslate, named?: string): TemplateResult {
  const [colour, kind] = card;
  const wild = colour === "w";
  const [light, main, dark] = wild ? ["#4b3f6b", NIGHT, "#171226"] : SHADES[colour];
  const corner = wild
    ? svg`${flower(17, 20, 0.29, false)}`
    : svg`${symbol(kind, 17, 19, 15, PAPER)}${sign(colour, 17, 42, 0.62, PAPER)}`;
  const middle = wild
    ? svg`${flower(50, 78, 0.98)}
        ${kind === "F" ? svg`<circle cx="50" cy="78" r="17" fill=${PAPER} stroke=${NIGHT} stroke-width="2"/>${text("+4", 50, 86, 21, NIGHT)}` : svg`<circle cx="50" cy="78" r="6" fill=${PAPER} />`}`
    : svg`${sign(colour, 50, 78, 4.4, light)}
        <circle cx="50" cy="78" r="29" fill=${PAPER} stroke=${dark} stroke-width="1.5"/>
        ${symbol(kind, 50, 78, 34, dark)}`;
  return html`<svg class="face" viewBox="0 0 100 156" role="img" aria-label=${cardName(card, t)}>
    ${svg`<rect x="1" y="1" width="98" height="154" rx="13" fill=${main} stroke=${dark} stroke-width="1.5"/>
      ${middle}${corner}<g transform="rotate(180 50 78)">${corner}</g>
      ${named ? svg`<rect x="4" y="4" width="92" height="148" rx="10" fill="none" stroke=${SHADES[named][1]} stroke-width="7"/>` : ""}`}
  </svg>`;
}

export function cardBack(): TemplateResult {
  return html`<svg class="face" viewBox="0 0 100 156" aria-hidden="true">
    ${svg`<rect x="1" y="1" width="98" height="154" rx="13" fill=${NIGHT} stroke="#171226" stroke-width="1.5"/>
      <rect x="8" y="8" width="84" height="140" rx="8" fill="none" stroke="#8f82b8" stroke-width="1.5"/>
      ${flower(50, 44, 0.62, false)}${flower(50, 112, 0.62, false)}`}
  </svg>`;
}
