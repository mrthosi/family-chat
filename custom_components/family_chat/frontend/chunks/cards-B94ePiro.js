import { a as u, w as a, b as p } from "./panel-Cipa_SgM.js";
const Z = ["h", "b", "l", "a"], r = "#3b2a20", w = "#fdf6e3", f = "#f3cda6";
function n(i, e, t, o = 1, l = 0) {
  let s;
  switch (i) {
    case "h":
      s = a`<path d="M0,9.5C-4,5 -10,1 -10,-4.2C-10,-8 -7,-10 -4.6,-10C-2.4,-10 -0.7,-8.6 0,-6.6C0.7,-8.6 2.4,-10 4.6,-10C7,-10 10,-8 10,-4.2C10,1 4,5 0,9.5Z" fill="#d3262f" stroke="#8c141b" stroke-width="1"/>
        <path d="M-6.8,-4.5C-6.8,-6.4 -5.8,-7.3 -4.4,-7.3" fill="none" stroke="#ffb3b0" stroke-width="1.4" stroke-linecap="round"/>`;
      break;
    case "b":
      s = a`<path d="M-2.4,-9.5a2.4,2 0 1 1 4.8,0" fill="none" stroke="${r}" stroke-width="1.3"/>
        <circle cx="0" cy="0.6" r="9" fill="#f2b81d" stroke="#8a5a06" stroke-width="1"/>
        <path d="M-9,-0.8H9V2.2H-9Z" fill="#c9302c" stroke="#8a5a06" stroke-width="0.8"/>
        <path d="M0,5.2V9.4M-1.9,5h3.8" stroke="${r}" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M-5.6,-3.4C-4.6,-5.4 -3,-6.4 -1.4,-6.7" fill="none" stroke="#fff3c0" stroke-width="1.4" stroke-linecap="round"/>`;
      break;
    case "l":
      s = a`<path d="M0,-10C5,-6.5 9.5,-2.6 9.5,1.6C9.5,5 6.8,6.6 4.4,6.4C2.6,6.3 1,5.4 0,4C-1,5.4 -2.6,6.3 -4.4,6.4C-6.8,6.6 -9.5,5 -9.5,1.6C-9.5,-2.6 -5,-6.5 0,-10Z" fill="#3f9b3c" stroke="#1d5a22" stroke-width="1"/>
        <path d="M0,-6.5V10M0,1.5L-5,-1.6M0,1.5L5,-1.6" fill="none" stroke="#1d5a22" stroke-width="1.1" stroke-linecap="round"/>`;
      break;
    default:
      s = a`<path d="M-5.6,-1.5C-5.6,5 -2.6,8 0,10C2.6,8 5.6,5 5.6,-1.5Z" fill="#c98a3c" stroke="#6b3d12" stroke-width="1"/>
        <path d="M-7.4,-1.2C-7.4,-6 -4,-8 0,-8C4,-8 7.4,-6 7.4,-1.2C4.6,0.2 -4.6,0.2 -7.4,-1.2Z" fill="#4f8a35" stroke="#2c5419" stroke-width="1"/>
        <path d="M0,-8V-11M-4,-5L-1.6,-2.4M0,-5.8L2.4,-3M3.6,-5.4L5.4,-3.4" stroke="#2c5419" stroke-width="1" stroke-linecap="round"/>`;
  }
  return a`<g transform="translate(${e} ${t}) rotate(${l}) scale(${o})">${s}</g>`;
}
const C = {
  h: ["#c0392b", "#f4d9a4", "#7c1f1a"],
  b: ["#2f6fa8", "#f2b81d", "#1f4467"],
  l: ["#3d8b40", "#f0e2b0", "#1f5426"],
  a: ["#b5651d", "#f4d9a4", "#6b3d12"]
};
function $(i, e) {
  const [t, o, l] = C[i], s = e === "K" ? "#9c9184" : e === "O" ? "#4a2f1d" : "#c58a3a", c = a`
    <path d="M37,31C35,42 37,49 41,52H59C63,49 65,42 63,31Z" fill="${s}" stroke="${r}" stroke-width="1"/>
    <path d="M45,48V57H55V48Z" fill="${f}" stroke="${r}" stroke-width="1"/>
    <path d="M40,30V41C40,48 45,52.5 50,52.5C55,52.5 60,48 60,41V30Z" fill="${f}" stroke="${r}" stroke-width="1"/>
    <circle cx="45.4" cy="38.5" r="1.3" fill="${r}"/><circle cx="54.6" cy="38.5" r="1.3" fill="${r}"/>
    <path d="M43,35.6C44,34.7 46,34.7 47.2,35.5M52.8,35.5C54,34.7 56,34.7 57,35.6M50,39.5L49,43H51" fill="none" stroke="${r}" stroke-width="0.9" stroke-linecap="round"/>
    <circle cx="43.4" cy="43" r="1.9" fill="#e79a80" opacity="0.7"/><circle cx="56.6" cy="43" r="1.9" fill="#e79a80" opacity="0.7"/>`, d = a`
    <path d="M14,80C15,64 26,57 41,55L50,62L59,55C74,57 85,64 86,80Z" fill="${t}" stroke="${r}" stroke-width="1.2"/>
    <path d="M41,55L50,62L59,55L61,60L50,70L39,60Z" fill="${o}" stroke="${r}" stroke-width="1"/>`;
  return e === "K" ? a`
      <path d="M22,80V34C22,26 30,22 34,18H66C70,22 78,26 78,34V80Z" fill="${l}" stroke="${r}" stroke-width="1"/>
      <path d="M27,80V36C28,30 33,27 36,24H64C67,27 72,30 73,36V80Z" fill="${t}" opacity="0.55"/>
      ${c}${d}
      <path d="M31,58C36,65 43,68.5 50,68.5C57,68.5 64,65 69,58L73,62C68,71 59,75.5 50,75.5C41,75.5 32,71 27,62Z" fill="#fffdf6" stroke="${r}" stroke-width="1"/>
      <path d="M35,65l1,3M42,69l0.6,3M50,70v3M58,69l-0.6,3M65,65l-1,3" stroke="${r}" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M40.5,42C41,54 45,60 50,61C55,60 59,54 59.5,42C57,45.5 54,45 50,44.6C46,45 43,45.5 40.5,42Z" fill="${s}" stroke="${r}" stroke-width="0.9"/>
      <path d="M47.6,47.6H52.4" stroke="#9b3b2e" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M36,31L33.5,14L41.5,21L50,10L58.5,21L66.5,14L64,31C55,28.6 45,28.6 36,31Z" fill="#f2b81d" stroke="#8a5a06" stroke-width="1.1" stroke-linejoin="round"/>
      <circle cx="50" cy="24" r="2" fill="#c9302c"/><circle cx="42" cy="25.4" r="1.4" fill="#2f6fa8"/><circle cx="58" cy="25.4" r="1.4" fill="#2f6fa8"/>` : e === "O" ? a`
      <path d="M80,80V20" stroke="#7a4a21" stroke-width="2.6"/>
      <path d="M80,9L83,20L80,26L77,20Z" fill="#cfd6da" stroke="${r}" stroke-width="0.9"/>
      <path d="M81,24C88,22 91,27 90,34C87,31 84,31 81,32Z" fill="#cfd6da" stroke="${r}" stroke-width="0.9"/>
      ${c}${d}
      <circle cx="80" cy="69" r="4.4" fill="${f}" stroke="${r}" stroke-width="1"/>
      <path d="M50,44.4C47,43.4 43.5,44.6 41,47.4C45,47.6 48,47 50,45.8C52,47 55,47.6 59,47.4C56.5,44.6 53,43.4 50,44.4Z" fill="${s}" stroke="${r}" stroke-width="0.7"/>
      <path d="M46.5,49.2C48.5,50.2 51.5,50.2 53.5,49.2" fill="none" stroke="#9b3b2e" stroke-width="1.1" stroke-linecap="round"/>
      <path d="M28,31.5C35,27 65,27 72,31.5C66,35 34,35 28,31.5Z" fill="${l}" stroke="${r}" stroke-width="1"/>
      <path d="M38,30C38,20 43,16.5 50,16.5C57,16.5 62,20 62,30C55,28 45,28 38,30Z" fill="${l}" stroke="${r}" stroke-width="1"/>
      <path d="M60,27C66,24 71,17 69,9C62,10 57,17 58,26Z" fill="#fffdf6" stroke="${r}" stroke-width="0.9"/>
      <path d="M39,27.6C46,25.8 54,25.8 61,27.6" fill="none" stroke="${o}" stroke-width="2"/>` : a`
    ${c}${d}
    <path d="M26,64L70,80" stroke="${o}" stroke-width="3.4"/>
    <path d="M46,47.2C48,49.4 52,49.4 54,47.2" fill="none" stroke="#9b3b2e" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M36,32C34,22 42,16 52,17C61,17.6 66,24 64,32C55,28.4 45,28.4 36,32Z" fill="${t}" stroke="${r}" stroke-width="1"/>
    <path d="M35.6,32.4C44,28 56,28 64.4,32.4" fill="none" stroke="${o}" stroke-width="2.6"/>
    <path d="M39,25C31,22 27,15 30,7C37,9 42,15 42.5,22Z" fill="${o}" stroke="${r}" stroke-width="0.9"/>`;
}
const b = {
  h: "card_spring",
  b: "card_summer",
  l: "card_autumn",
  a: "card_winter"
};
function M(i) {
  const e = (t, o) => Array.from({ length: t }, (l, s) => o(360 / t * s));
  switch (i) {
    case "h":
      return a`<circle cx="50" cy="76" r="33" fill="none" stroke="#5d9c46" stroke-width="2.4"/>
        ${e(
        8,
        (t) => a`<g transform="rotate(${t} 50 76) translate(50 43)">
            ${e(5, (o) => a`<circle cx="0" cy="-3.2" r="2.7" fill="${t % 90 ? "#f7b6c8" : "#fff"}" stroke="#b9647c" stroke-width="0.5" transform="rotate(${o})"/>`)}
            <circle r="1.9" fill="#f2b81d"/></g>`
      )}`;
    case "b":
      return a`${e(
        16,
        (t) => a`<path d="M46.5,46L50,${t % 45 ? 40 : 34}L53.5,46Z" fill="#f59f1b" stroke="#a85f07" stroke-width="0.6" transform="rotate(${t} 50 76)"/>`
      )}<circle cx="50" cy="76" r="29" fill="#ffe08a" stroke="#a85f07" stroke-width="1"/>`;
    case "l":
      return a`${e(
        10,
        (t) => a`<path d="M50,38C54,41 55,45 50,49C45,45 46,41 50,38Z" fill="${t % 72 ? "#d9822b" : "#b8442a"}" stroke="#6b3d12" stroke-width="0.7" transform="rotate(${t} 50 76) rotate(24 50 43)"/>`
      )}
        ${[-1, 1].map(
        (t) => [[0, 0], [5, 0], [10, 0], [2.5, 4.5], [7.5, 4.5], [5, 9]].map(
          ([o, l]) => a`<circle cx="${50 + t * (17 + o)}" cy="${113 + l}" r="2.9" fill="#6c3f86" stroke="#3b1f4c" stroke-width="0.6"/>`
        )
      )}`;
    default:
      return a`<circle cx="50" cy="76" r="35" fill="#dcecf7"/>
        ${e(
        6,
        (t) => a`<path d="M50,58V42M50,48L45,43.5M50,48L55,43.5M50,54L45.6,50M50,54L54.4,50" fill="none" stroke="#4f86b0" stroke-width="1.7" stroke-linecap="round" transform="rotate(${t} 50 76)"/>`
      )}`;
  }
}
const h = {
  7: [[30, 32], [70, 32], [50, 55], [30, 78], [70, 78], [30, 124], [70, 124]],
  8: [[30, 32], [70, 32], [50, 55], [30, 78], [70, 78], [50, 101], [30, 124], [70, 124]],
  9: [[30, 32], [70, 32], [30, 63], [70, 63], [50, 78], [30, 93], [70, 93], [30, 124], [70, 124]],
  T: [[30, 32], [70, 32], [50, 47], [30, 63], [70, 63], [30, 93], [70, 93], [50, 109], [30, 124], [70, 124]]
}, g = { 7: "VII", 8: "VIII", 9: "IX", T: "X" };
function m(i, e) {
  return g[i] ?? e(`card_short_${i}`);
}
function y(i, e) {
  return `${e(`suit_${i[0]}`)} ${e(`rank_${i[1]}`)}`;
}
function v(i, e = 22) {
  return p`<svg class="suit" width=${e} height=${e} viewBox="-12 -12 24 24" aria-hidden="true">${n(i, 0, 0)}</svg>`;
}
function V(i, e) {
  const [t, o] = i, l = m(o, e), s = t === "h" || t === "b", c = a`
    <text x="5" y="18" font-size="${l.length > 3 ? 12.5 : 16}" font-weight="700" font-family="Georgia, 'Times New Roman', serif" fill="${s ? "#b01f27" : "#22431c"}">${l}</text>
    ${o in h ? "" : n(t, 13, 31, 0.86)}`;
  let d;
  return o === "A" ? d = a`${M(t)}${n(t, 50, 76, 2.1)}
      <path d="M22,130H78L83,136.5L78,143H22L17,136.5Z" fill="#f4d9a4" stroke="${r}" stroke-width="0.9"/>
      <text x="50" y="140.3" text-anchor="middle" font-size="10" font-weight="700" font-family="Georgia, serif" fill="${r}">${e(b[t])}</text>` : o in h ? d = a`${h[o].map(([x, k]) => n(t, x, k, 1.05, k > 78 ? 180 : 0))}` : d = a`${$(t, o)}
      <g transform="rotate(180 50 78)">${$(t, o)}</g>
      <rect x="4" y="70" width="92" height="16" fill="#f4d9a4" stroke="${r}" stroke-width="0.9"/>
      <text x="50" y="82" text-anchor="middle" font-size="11" font-weight="700" letter-spacing="1" font-family="Georgia, serif" fill="${r}">${e(`rank_${o}`).toUpperCase()}</text>`, p`<svg class="face" viewBox="0 0 100 156" role="img" aria-label=${y(i, e)}>
    <rect x="1" y="1" width="98" height="154" rx="8" fill=${w} stroke="#8d7b63" stroke-width="1.5"></rect>
    ${d} ${c}
    ${o === "A" ? "" : a`<g transform="rotate(180 50 78)">${c}</g>`}
  </svg>`;
}
function S() {
  return p`<svg class="face" viewBox="0 0 100 156" aria-hidden="true">
    <rect x="1" y="1" width="98" height="154" rx="8" fill=${w} stroke="#8d7b63" stroke-width="1.5"></rect>
    <rect x="7" y="7" width="86" height="142" rx="5" fill="#8c2f2b"></rect>
    ${Array.from(
    { length: 5 },
    (i, e) => Array.from(
      { length: 3 },
      (t, o) => a`<g transform="translate(${22 + o * 28} ${23 + e * 27.5})">
          <path d="M0,-11L10,0L0,11L-10,0Z" fill="none" stroke="#f0d9a8" stroke-width="1.5"/>
          <circle r="2.8" fill="#f0d9a8"/></g>`
    )
  )}
  </svg>`;
}
const _ = u`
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
export {
  Z as S,
  S as a,
  V as b,
  y as c,
  _ as d,
  v as s
};
