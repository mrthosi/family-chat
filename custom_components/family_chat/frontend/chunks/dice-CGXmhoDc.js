import { b as a, A as u, a as S } from "./panel-CUFJ9DL5.js";
import { B as k, b as O } from "./common-DSK_ykkq.js";
const f = ["ones", "twos", "threes", "fours", "fives", "sixes"], x = ["three_kind", "four_kind", "full_house", "small_straight", "large_straight", "five_kind", "chance"], y = { full_house: 25, small_straight: 30, large_straight: 40 };
function b(n, t) {
  return !!t && t.five_kind !== void 0 && n[0] > 0 && n.every((r) => r === n[0]);
}
function R(n, t) {
  const r = [...f, ...x].filter((o) => t[o] === void 0);
  if (!b(n, t)) return r;
  const e = f[n[0] - 1];
  if (t[e] === void 0) return [e];
  const c = r.filter((o) => x.includes(o));
  return c.length ? c : r;
}
function L(n, t, r) {
  if (y[n] !== void 0 && b(t, r)) return y[n];
  const e = /* @__PURE__ */ new Map();
  for (const l of t) e.set(l, (e.get(l) ?? 0) + 1);
  const c = Math.max(...e.values()), o = t.reduce((l, d) => l + d, 0), i = (l) => l.every((d) => e.has(d)), h = f.indexOf(n);
  if (h >= 0) return (h + 1) * (e.get(h + 1) ?? 0);
  switch (n) {
    case "three_kind":
      return c >= 3 ? o : 0;
    case "four_kind":
      return c >= 4 ? o : 0;
    case "full_house":
      return [...e.values()].sort().join() === "2,3" ? 25 : 0;
    case "small_straight":
      return i([1, 2, 3, 4]) || i([2, 3, 4, 5]) || i([3, 4, 5, 6]) ? 30 : 0;
    case "large_straight":
      return e.size === 5 && (i([1, 2, 3, 4, 5]) || i([2, 3, 4, 5, 6])) ? 40 : 0;
    case "five_kind":
      return c === 5 ? 50 : 0;
    default:
      return o;
  }
}
const z = ["", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"], v = 3, m = class m extends k {
  constructor() {
    super(...arguments), this._held = [!1, !1, !1, !1, !1];
  }
  willUpdate(t) {
    t.has("state") && (this._held = [...this.state?.held ?? this._held]);
  }
  _upper(t) {
    return f.reduce((r, e) => r + (t[e] ?? 0), 0);
  }
  _row(t, r, e, c) {
    const o = this.state.dice, i = this.seat !== null ? e[this.seat] : void 0, h = c && i ? R(o, i) : [];
    return a`<tr>
      <th>${this.t(`box_${t}`)}</th>
      ${r.map((l) => {
      const d = e[l][t];
      return d !== void 0 ? a`<td>${d}</td>` : l === this.seat && h.includes(t) ? a`<td>
            <button class="pick" @click=${() => this.move({ box: t })}>${L(t, o, i)}</button>
          </td>` : a`<td></td>`;
    })}
    </tr>`;
  }
  render() {
    const t = this.state, r = t.order, e = t.sheets, c = t.dice, o = t.rolls, i = this.myTurn, h = i && o < v, l = i && o > 0 && o < v, d = i && o > 0, p = t.last, _ = t.extra ?? r.map(() => 0), j = d && this.seat !== null && b(c, e[this.seat]);
    return a`<div class="panel">
      ${p ? a`<div class="center small muted">
            ${this.t("scored", {
      name: this.seatName(p.seat),
      points: p.points,
      box: this.t(`box_${p.box}`)
    })}
            ${p.dice.map((s) => z[s]).join("")}
            ${p.bonus ? a`<b class="bonus">+${p.bonus}</b>` : u}
          </div>` : u}
      ${this.active ? a`<div class="dice">
              ${c.map(
      (s, g) => a`<button
                  class="die ${this._held[g] && o > 0 ? "held" : ""} ${s ? "" : "blank"}"
                  ?disabled=${!l}
                  @click=${() => {
        this._held = this._held.map((w, E) => E === g ? !w : w);
      }}
                >
                  ${z[s] || "?"}
                </button>`
    )}
            </div>
            ${i ? a`<div class="center small muted">
                    ${o === 0 ? "" : l ? this.t("tap_to_hold") : this.t("pick_box")}
                    ${j ? a`<div class="joker">${this.t("joker")}</div>` : u}
                  </div>
                  <div class="center">
                    <button
                      class="btn primary roll"
                      ?disabled=${!h}
                      @click=${() => this.move({ roll: !0, held: o === 0 ? [!1, !1, !1, !1, !1] : this._held })}
                    >
                      🎲 ${this.t("rolls_left", { n: v - o })}
                    </button>
                  </div>` : u}` : u}
      <div class="sheet-wrap">
        <table>
          <thead>
            <tr>
              <th></th>
              ${r.map(
      (s) => a`<th class="player ${s === this.seat ? "me" : ""} ${t.left.includes(s) ? "gone" : ""}">
                  ${this.seatName(s)}
                </th>`
    )}
            </tr>
          </thead>
          <tbody>
            ${f.map((s) => this._row(s, r, e, d))}
            <tr class="sum">
              <th>${this.t("upper_bonus")}</th>
              ${r.map((s) => a`<td>${this._upper(e[s]) >= 63 ? 35 : `${this._upper(e[s])}/63`}</td>`)}
            </tr>
            ${x.map((s) => this._row(s, r, e, d))}
            ${_.some((s) => s > 0) ? a`<tr class="sum">
                  <th>${this.t("five_bonus")}</th>
                  ${r.map((s) => a`<td>${_[s] || ""}</td>`)}
                </tr>` : u}
            <tr class="sum total">
              <th>${this.t("total")}</th>
              ${r.map((s) => a`<td>${t.scores[s]}</td>`)}
            </tr>
          </tbody>
        </table>
      </div>
    </div>`;
  }
};
m.properties = { ...k.properties, _held: { state: !0 } }, m.styles = [
  O,
  S`
      .small {
        font-size: 13px;
      }
      .center {
        text-align: center;
      }
      .dice {
        display: flex;
        justify-content: center;
        gap: 6px;
        margin: 8px 0;
      }
      .die {
        font-size: clamp(44px, 15vw, 64px);
        line-height: 1;
        width: clamp(50px, 17vw, 72px);
        height: clamp(54px, 18vw, 76px);
        border-radius: 12px;
        border: 3px solid transparent;
        background: var(--fc-surface);
      }
      .die.held {
        border-color: var(--fc-accent);
        color: var(--fc-accent);
      }
      .die.blank {
        color: var(--fc-muted);
        font-size: 28px;
      }
      .die[disabled] {
        cursor: default;
      }
      .roll {
        margin: 6px 0 4px;
      }
      .roll[disabled] {
        opacity: 0.5;
      }
      .sheet-wrap {
        overflow-x: auto;
        margin-top: 12px;
      }
      table {
        border-collapse: collapse;
        width: 100%;
        font-size: 14px;
      }
      th,
      td {
        padding: 5px 6px;
        border-bottom: 1px solid var(--fc-divider);
        text-align: center;
        white-space: nowrap;
      }
      tbody th {
        text-align: left;
        font-weight: 400;
        position: sticky;
        left: 0;
        background: var(--fc-bg);
      }
      .player {
        max-width: 72px;
        overflow: hidden;
        text-overflow: ellipsis;
        font-size: 13px;
      }
      .player.me {
        color: var(--fc-accent);
      }
      .player.gone {
        color: var(--fc-muted);
        text-decoration: line-through;
      }
      .sum td,
      .sum th {
        color: var(--fc-muted);
        font-size: 13px;
      }
      .total td,
      .total th {
        color: var(--fc-text);
        font-weight: 700;
        font-size: 15px;
      }
      .joker,
      .bonus {
        color: var(--fc-accent);
        font-weight: 700;
      }
      .joker {
        font-size: 15px;
        margin-top: 2px;
      }
      .pick {
        min-width: 36px;
        padding: 2px 8px;
        border-radius: 10px;
        border: 1px dashed var(--fc-accent);
        color: var(--fc-accent);
        font-weight: 600;
      }
    `
];
let $ = m;
customElements.define("family-chat-board-dice", $);
