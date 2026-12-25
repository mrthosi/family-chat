import { w as s, b as L } from "./panel-DZKJ5bXb.js";
const R = ["s", "h", "d", "c"], t = "#1d2330", M = "#cf2030", y = "#fffefa", u = "#f6d3b0", $ = "#f0b429";
function Z(e) {
  return e[0] === "X";
}
function m(e) {
  return e[0] === "h" || e[0] === "d" || e === "XR";
}
const b = {
  s: "M0,-10C3,-5.5 9.5,-2 9.5,3C9.5,6.4 7,8 4.8,8C3,8 1.6,7 0.9,5.6C1.1,7.8 1.9,9.4 3.2,10.4H-3.2C-1.9,9.4 -1.1,7.8 -0.9,5.6C-1.6,7 -3,8 -4.8,8C-7,8 -9.5,6.4 -9.5,3C-9.5,-2 -3,-5.5 0,-10Z",
  h: "M0,10C-4,5 -10,1 -10,-4.2C-10,-7.8 -7.2,-9.6 -4.8,-9.6C-2.5,-9.6 -0.7,-8.2 0,-6.2C0.7,-8.2 2.5,-9.6 4.8,-9.6C7.2,-9.6 10,-7.8 10,-4.2C10,1 4,5 0,10Z",
  d: "M0,-10.5C2,-6.5 4.8,-3 8,0C4.8,3 2,6.5 0,10.5C-2,6.5 -4.8,3 -8,0C-4.8,-3 -2,-6.5 0,-10.5Z",
  c: "M0,-10A4.7,4.7 0 0 1 3.6,-2.3A4.8,4.8 0 1 1 0.9,4.6C1.1,7.4 1.9,9.3 3.2,10.4H-3.2C-1.9,9.3 -1.1,7.4 -0.9,4.6A4.8,4.8 0 1 1 -3.6,-2.3A4.7,4.7 0 0 1 0,-10Z"
}, C = (e) => e === "h" || e === "d" ? M : t;
function k(e, c, n, r = 1, l = 0) {
  return s`<path d=${b[e]} fill=${C(e)} transform="translate(${c} ${n}) rotate(${l}) scale(${r})"/>`;
}
const i = 37, f = 50, o = 63, p = {
  2: [[f, 30], [f, 110]],
  3: [[f, 30], [f, 70], [f, 110]],
  4: [[i, 30], [o, 30], [i, 110], [o, 110]],
  5: [[i, 30], [o, 30], [f, 70], [i, 110], [o, 110]],
  6: [[i, 30], [o, 30], [i, 70], [o, 70], [i, 110], [o, 110]],
  7: [[i, 30], [o, 30], [f, 50], [i, 70], [o, 70], [i, 110], [o, 110]],
  8: [[i, 30], [o, 30], [f, 50], [i, 70], [o, 70], [f, 90], [i, 110], [o, 110]],
  9: [[i, 28], [o, 28], [i, 56], [o, 56], [f, 70], [i, 84], [o, 84], [i, 112], [o, 112]],
  T: [[i, 28], [o, 28], [f, 42], [i, 56], [o, 56], [i, 84], [o, 84], [f, 98], [i, 112], [o, 112]]
};
function x(e, c) {
  const n = e === "h" || e === "d", r = n ? "#c22a35" : "#27447c", l = n ? "#27447c" : "#c22a35", d = c === "K" ? "#8b7f74" : c === "Q" ? "#8a4b22" : "#d59a3d", a = s`
    <path d="M41,28V38C41,45 45.5,49 50,49C54.5,49 59,45 59,38V28Z" fill=${u} stroke=${t} stroke-width="1"/>
    <circle cx="46" cy="36" r="1.2" fill=${t}/><circle cx="54" cy="36" r="1.2" fill=${t}/>
    <path d="M43.8,33.4C44.8,32.6 46.6,32.6 47.6,33.3M52.4,33.3C53.4,32.6 55.2,32.6 56.2,33.4M50,36.6L49,40H51" fill="none" stroke=${t} stroke-width="0.9" stroke-linecap="round"/>`, h = s`
    <path d="M23,70C23,58 32,53 43,51L50,57L57,51C68,53 77,58 77,70Z" fill=${r} stroke=${t} stroke-width="1.1"/>
    <path d="M43,51L50,57L57,51L60,55L50,65L40,55Z" fill=${$} stroke=${t} stroke-width="0.9"/>
    <path d="M29,70C30,64 33,60 37,58M71,70C70,64 67,60 63,58" fill="none" stroke=${$} stroke-width="2.4"/>`;
  return c === "K" ? s`
      <path d="M38,28C35,38 36,46 40,51H60C64,46 65,38 62,28Z" fill=${d} stroke=${t} stroke-width="1"/>
      ${h}${a}
      <path d="M41,38C41,50 45,57 50,58.5C55,57 59,50 59,38C57,42 54,42.4 50,41.6C46,42.4 43,42 41,38Z" fill=${d} stroke=${t} stroke-width="0.9"/>
      <path d="M47.6,45H52.4" stroke="#8f3328" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M38,29L35,14L43,20L50,10L57,20L65,14L62,29C54,26.6 46,26.6 38,29Z" fill=${$} stroke=${t} stroke-width="1" stroke-linejoin="round"/>
      <circle cx="50" cy="22" r="1.9" fill=${l}/><circle cx="42.6" cy="23.6" r="1.3" fill=${r}/><circle cx="57.4" cy="23.6" r="1.3" fill=${r}/>` : c === "Q" ? s`
      <path d="M50,18C36,18 34,30 35,40C35.6,48 32,52 33,57H67C68,52 64.4,48 65,40C66,30 64,18 50,18Z" fill=${d} stroke=${t} stroke-width="1"/>
      ${h}${a}
      <path d="M41,34C42,28 46,26.6 50,25.4C54,26.6 58,28 59,34L60,27C55,22 45,22 40,27Z" fill=${d} stroke=${t} stroke-width="0.7"/>
      <circle cx="44" cy="40.6" r="1.8" fill="#ec9d8a" opacity="0.75"/><circle cx="56" cy="40.6" r="1.8" fill="#ec9d8a" opacity="0.75"/>
      <path d="M47.4,43.6C49,42.6 51,42.6 52.6,43.6C51,45.4 49,45.4 47.4,43.6Z" fill="#b5303a"/>
      <path d="M39,25L37,15L43.6,19L50,12L56.4,19L63,15L61,25C54,22.6 46,22.6 39,25Z" fill=${$} stroke=${t} stroke-width="1" stroke-linejoin="round"/>
      <circle cx="50" cy="12" r="1.8" fill=${l} stroke=${t} stroke-width="0.6"/>
      <circle cx="50" cy="59.6" r="2.2" fill=${l} stroke=${t} stroke-width="0.7"/>` : s`
    <path d="M38,26C36,36 36,44 40,48H60C64,44 64,36 62,26Z" fill=${d} stroke=${t} stroke-width="1"/>
    ${h}${a}
    <path d="M46.6,43.8C48.6,45.4 51.4,45.4 53.4,43.8" fill="none" stroke="#9b3b2e" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M36,28C34,17 43,13 52,14C61,15 66,20 64,28C55,25 45,25 36,28Z" fill=${r} stroke=${t} stroke-width="1"/>
    <path d="M36,28.6C45,25 55,25 64,28.6" fill="none" stroke=${$} stroke-width="2.6"/>
    <path d="M61,24C70,21 73,15 70,9C63,11 59,16 59,22Z" fill=${l} stroke=${t} stroke-width="0.9"/>`;
}
function A(e) {
  const c = e ? M : t, n = e ? "#27447c" : "#8d95a5", r = "JOKER".split("").map((d, a) => s`<text x="12" y=${22 + a * 14} text-anchor="middle">${d}</text>`), l = s`<g font-size="14" font-weight="700" font-family="Arial, Helvetica, sans-serif" fill=${c}>${r}</g>`;
  return s`${l}<g transform="rotate(180 50 70)">${l}</g>
    <path d="M50,42C44,24 30,24 25,38C33,35 37,43 38,54ZM50,42C56,24 70,24 75,38C67,35 63,43 62,54Z" fill=${c} stroke=${t} stroke-width="1"/>
    <path d="M38,54C40,40 46,32 50,24C54,32 60,40 62,54Z" fill=${n} stroke=${t} stroke-width="1"/>
    <circle cx="25" cy="39" r="3.4" fill=${$} stroke=${t} stroke-width="0.8"/><circle cx="75" cy="39" r="3.4" fill=${$} stroke=${t} stroke-width="0.8"/><circle cx="50" cy="23" r="3.4" fill=${$} stroke=${t} stroke-width="0.8"/>
    <path d="M38,53V64C38,74 44,80 50,80C56,80 62,74 62,64V53Z" fill=${u} stroke=${t} stroke-width="1"/>
    <path d="M37,54C45,50.6 55,50.6 63,54" fill="none" stroke=${$} stroke-width="3"/>
    <circle cx="45" cy="62" r="1.5" fill=${t}/><circle cx="55" cy="62" r="1.5" fill=${t}/>
    <circle cx="50" cy="66.4" r="2" fill="#e2574c"/>
    <path d="M42.6,69C45,76 55,76 57.4,69C53,71.4 47,71.4 42.6,69Z" fill="#fff" stroke=${t} stroke-width="0.9"/>
    <path d="M50,82L40,79L31,90L38,92L36,103L46,97L50,107L54,97L64,103L62,92L69,90L60,79Z" fill=${c} stroke=${t} stroke-width="1" stroke-linejoin="round"/>
    <circle cx="50" cy="90" r="2.6" fill=${$} stroke=${t} stroke-width="0.7"/>`;
}
function H(e, c) {
  if (Z(e)) return c(e === "XR" ? "french_joker_red" : "french_joker_black");
  const [n, r] = e, l = "AJQK".includes(r) ? c(`french_${r}`) : r === "T" ? "10" : r;
  return `${c(`french_${n}`)} ${l}`;
}
function S(e, c) {
  let n;
  if (Z(e))
    n = A(e === "XR");
  else {
    const [r, l] = e, d = l === "T" ? "10" : l, a = s`
      <text x="13" y="23" text-anchor="middle" font-size="23" font-weight="700" font-family="Arial, Helvetica, sans-serif" letter-spacing=${l === "T" ? -2.5 : 0} fill=${C(r)}>${d}</text>
      ${k(r, 13, 36, 0.8)}`;
    let h;
    l === "A" ? h = k(r, 50, 70, r === "s" ? 2.9 : 2.3) : l in p ? h = s`${p[l].map(([g, w]) => k(r, g, w, 0.86, w > 70 ? 180 : 0))}` : h = s`<rect x="23" y="8" width="54" height="124" rx="3" fill=${m(e) ? "#fdeeda" : "#eaf0fa"} stroke=${C(r)} stroke-width="0.9"/>
        ${x(r, l)}<g transform="rotate(180 50 70)">${x(r, l)}</g>
        <path d="M23,70H77" stroke=${t} stroke-width="1.1"/>`, n = s`${h}${a}<g transform="rotate(180 50 70)">${a}</g>`;
  }
  return L`<svg class="face" viewBox="0 0 100 140" role="img" aria-label=${H(e, c)}>
    <rect x="1" y="1" width="98" height="138" rx="8" fill=${y} stroke="#8b909c" stroke-width="1.5"></rect>
    ${n}
  </svg>`;
}
function _() {
  return L`<svg class="face" viewBox="0 0 100 140" aria-hidden="true">
    <rect x="1" y="1" width="98" height="138" rx="8" fill=${y} stroke="#8b909c" stroke-width="1.5"></rect>
    <rect x="7" y="7" width="86" height="126" rx="5" fill="#27447c"></rect>
    ${Array.from(
    { length: 5 },
    (e, c) => Array.from(
      { length: 4 },
      (n, r) => s`<path d="M0,-11L9,0L0,11L-9,0Z" transform="translate(${20 + r * 20} ${22 + c * 24})" fill="none" stroke="#a9bfe8" stroke-width="1.6"/>
          <circle cx=${20 + r * 20} cy=${22 + c * 24} r="2.4" fill="#a9bfe8"/>`
    )
  )}
  </svg>`;
}
export {
  R as S,
  _ as a,
  H as b,
  S as c
};
