import { b as h, a as _ } from "./panel-Do_cEZhR.js";
import { B as x, b as w } from "./common-vENk8xxP.js";
function v(m, s) {
  for (; ; ) {
    const n = [], c = /* @__PURE__ */ new Set();
    for (const e of s) {
      let f = null;
      for (let i = 0; i < 200 && !f; i++) {
        const l = Math.random() < 0.5, a = Math.floor(Math.random() * (l ? m : m - e + 1)), t = Math.floor(Math.random() * (l ? m - e + 1 : m)), r = Array.from({ length: e }, (d, o) => l ? [a, t + o] : [a + o, t]);
        r.some(([d, o]) => c.has(`${d},${o}`)) || (f = r);
      }
      if (!f) break;
      n.push(f);
      for (const [i, l] of f)
        for (let a = -1; a <= 1; a++) for (let t = -1; t <= 1; t++) c.add(`${i + a},${l + t}`);
    }
    if (n.length === s.length) return n;
  }
}
const u = class u extends x {
  constructor() {
    super(...arguments), this._draft = null;
  }
  _grid(s, n, c) {
    const e = this.state.size, f = /* @__PURE__ */ new Map();
    for (const t of s) for (const [r, d] of t.cells) f.set(`${r},${d}`, t);
    const i = new Map(n.map(([t, r, d]) => [`${t},${r}`, d])), l = /* @__PURE__ */ new Set();
    for (const t of s)
      if (t.sunk)
        for (const [r, d] of t.cells)
          for (let o = -1; o <= 1; o++) for (let p = -1; p <= 1; p++) l.add(`${r + o},${d + p}`);
    const a = this.state.last;
    return h`<div class="grid sea ${c.small ? "small" : ""}" style="grid-template-columns:repeat(${e},1fr)">
      ${Array.from(
      { length: e },
      (t, r) => Array.from({ length: e }, (d, o) => {
        const p = `${r},${o}`, g = f.get(p), $ = i.get(p), k = !!c.target && this.myTurn && $ === void 0 && !l.has(p), y = !!a && a[1] === r && a[2] === o && (c.target ? a[0] === this.seat : a[0] !== this.seat);
        return h`<button
            class="cell ${g ? g.sunk ? "sunk" : "ship" : ""} ${l.has(p) && !g ? "clear" : ""} ${y ? "last" : ""}"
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
    const s = this.seat, n = this.state.fleets, c = this.state.shots;
    if (s === null) return h``;
    const e = 1 - s;
    if (n[s] === null) {
      if (!this.active) return h``;
      const i = this._draft ??= v(this.state.size, this.state.fleet_sizes);
      return h`
        <p class="note">${this.t("place_ships")}</p>
        ${this._grid(
        i.map((l) => ({ cells: l, sunk: !1 })),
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
    const f = c[s].filter((i) => i[2]).length;
    return h`
      ${n[e] === null && this.active ? h`<p class="note">${this.t("waiting_ships", { name: this.seatName(e) })}</p>` : h`<h3>${this.t("enemy_waters")} <small>${this.t("hits", { n: f })}</small></h3>
            ${this._grid(n[e] ?? [], c[s], { target: !0 })}`}
      <h3>${this.t("your_fleet")}</h3>
      ${this._grid(n[s] ?? [], c[e], { small: !0 })}
    `;
  }
};
u.properties = { ...x.properties, _draft: { state: !0 } }, u.styles = [
  w,
  _`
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
