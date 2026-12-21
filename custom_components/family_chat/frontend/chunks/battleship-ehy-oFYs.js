import { b as h, a as y } from "./panel-DXIu3x_C.js";
import { B as x, b as _ } from "./common-3oE0PCEs.js";
function v(p, e) {
  for (; ; ) {
    const l = [], c = /* @__PURE__ */ new Set();
    for (const s of e) {
      let f = null;
      for (let i = 0; i < 200 && !f; i++) {
        const n = Math.random() < 0.5, a = Math.floor(Math.random() * (n ? p : p - s + 1)), t = Math.floor(Math.random() * (n ? p - s + 1 : p)), r = Array.from({ length: s }, (d, o) => n ? [a, t + o] : [a + o, t]);
        r.some(([d, o]) => c.has(`${d},${o}`)) || (f = r);
      }
      if (!f) break;
      l.push(f);
      for (const [i, n] of f)
        for (let a = -1; a <= 1; a++) for (let t = -1; t <= 1; t++) c.add(`${i + a},${n + t}`);
    }
    if (l.length === e.length) return l;
  }
}
const u = class u extends x {
  constructor() {
    super(...arguments), this._draft = null;
  }
  _grid(e, l, c) {
    const s = this.state.size, f = /* @__PURE__ */ new Map();
    for (const t of e) for (const [r, d] of t.cells) f.set(`${r},${d}`, t);
    const i = new Map(l.map(([t, r, d]) => [`${t},${r}`, d])), n = /* @__PURE__ */ new Set();
    for (const t of e)
      if (t.sunk)
        for (const [r, d] of t.cells)
          for (let o = -1; o <= 1; o++) for (let m = -1; m <= 1; m++) n.add(`${r + o},${d + m}`);
    const a = this.state.last;
    return h`<div class="grid sea ${c.small ? "small" : ""}" style="grid-template-columns:repeat(${s},minmax(0,1fr));grid-template-rows:repeat(${s},minmax(0,1fr))">
      ${Array.from(
      { length: s },
      (t, r) => Array.from({ length: s }, (d, o) => {
        const m = `${r},${o}`, g = f.get(m), $ = i.get(m), k = !!c.target && this.myTurn && $ === void 0 && !n.has(m), w = !!a && a[1] === r && a[2] === o && (c.target ? a[0] === this.seat : a[0] !== this.seat);
        return h`<button
            class="cell ${g ? g.sunk ? "sunk" : "ship" : ""} ${n.has(m) && !g ? "clear" : ""} ${w ? "last" : ""}"
            ?disabled=${!k}
            @click=${() => this.move({ action: "fire", row: r, col: o })}
          >
            ${$ === void 0 ? "" : $ ? h`<span class="hit">✕</span>` : h`<span class="miss">•</span>`}
          </button>`;
      })
    )}
    </div>`;
  }
  render() {
    const e = this.seat, l = this.state.fleets, c = this.state.shots;
    if (e === null) return h``;
    const s = 1 - e;
    if (l[e] === null) {
      if (!this.active) return h``;
      const i = this._draft ??= v(this.state.size, this.state.fleet_sizes);
      return h`
        <p class="note">${this.t("place_ships")}</p>
        ${this._grid(
        i.map((n) => ({ cells: n, sunk: !1 })),
        [],
        {}
      )}
        <div class="row">
          <button class="btn" @click=${() => this._draft = v(this.state.size, this.state.fleet_sizes)}>
            🎲 ${this.t("shuffle")}
          </button>
          <button class="btn primary" @click=${() => this.move({ action: "place", ships: i })}>${this.t("ready")}</button>
        </div>
      `;
    }
    const f = c[e].filter((i) => i[2]).length;
    return h`
      ${l[s] === null && this.active ? h`<p class="note">${this.t("waiting_ships", { name: this.seatName(s) })}</p>` : h`<h3>${this.t("enemy_waters")} <small>${this.t("hits", { n: f })}</small></h3>
            ${this._grid(l[s] ?? [], c[e], { target: !0 })}`}
      <h3>${this.t("your_fleet")}</h3>
      ${this._grid(l[e] ?? [], c[s], { small: !0 })}
    `;
  }
};
u.properties = { ...x.properties, _draft: { state: !0 } }, u.styles = [
  _,
  y`
      h3 {
        font-size: 14px;
        text-align: center;
        margin: 10px 0 6px;
        color: var(--fc-muted);
      }
      h3 small {
        font-weight: 400;
      }
      .sea {
        gap: 1px;
        border-radius: 4px;
        background: color-mix(in srgb, #0a84ff 35%, var(--fc-divider));
        max-width: min(420px, calc(100dvh - 340px));
      }
      .sea.small {
        max-width: min(240px, 60vw);
      }
      .sea .cell {
        background: color-mix(in srgb, #0a84ff 12%, var(--fc-bg));
        font-size: clamp(10px, 4vw, 20px);
      }
      .sea .cell:disabled {
        cursor: default;
      }
      .sea .cell.clear {
        background: color-mix(in srgb, #0a84ff 4%, var(--fc-bg));
      }
      .sea .cell.ship {
        background: #8e9aa6;
      }
      .sea .cell.sunk {
        background: #3a3f45;
      }
      .sea .cell.last {
        outline: 2px solid #ffd60a;
        outline-offset: -2px;
      }
      .hit {
        color: #ff3b30;
      }
      .miss {
        color: var(--fc-muted);
      }
      .row {
        display: flex;
        justify-content: center;
        gap: 10px;
        margin-top: 14px;
      }
    `
];
let b = u;
customElements.define("family-chat-board-battleship", b);
export {
  v as randomFleet
};
