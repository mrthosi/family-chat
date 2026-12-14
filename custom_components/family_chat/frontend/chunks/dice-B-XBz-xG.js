import { b as i, A as p, a as k } from "./panel-BAUtHTiU.js";
import { B as _, b as y } from "./common-_3KL9nzg.js";
const f = ["ones", "twos", "threes", "fours", "fives", "sixes"];
function z(v, t) {
  const e = /* @__PURE__ */ new Map();
  for (const l of t) e.set(l, (e.get(l) ?? 0) + 1);
  const a = Math.max(...e.values()), c = t.reduce((l, n) => l + n, 0), r = (l) => l.every((n) => e.has(n)), o = f.indexOf(v);
  if (o >= 0) return (o + 1) * (e.get(o + 1) ?? 0);
  switch (v) {
    case "three_kind":
      return a >= 3 ? c : 0;
    case "four_kind":
      return a >= 4 ? c : 0;
    case "full_house":
      return [...e.values()].sort().join() === "2,3" ? 25 : 0;
    case "small_straight":
      return r([1, 2, 3, 4]) || r([2, 3, 4, 5]) || r([3, 4, 5, 6]) ? 30 : 0;
    case "large_straight":
      return e.size === 5 && (r([1, 2, 3, 4, 5]) || r([2, 3, 4, 5, 6])) ? 40 : 0;
    case "five_kind":
      return a === 5 ? 50 : 0;
    default:
      return c;
  }
}
const E = ["three_kind", "four_kind", "full_house", "small_straight", "large_straight", "five_kind", "chance"], g = ["", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"], u = 3, h = class h extends _ {
  constructor() {
    super(...arguments), this._held = [!1, !1, !1, !1, !1];
  }
  willUpdate(t) {
    t.has("state") && (this._held = [...this.state?.held ?? this._held]);
  }
  _upper(t) {
    return f.reduce((e, a) => e + (t[a] ?? 0), 0);
  }
  _row(t, e, a, c) {
    const r = this.state.dice;
    return i`<tr>
      <th>${this.t(`box_${t}`)}</th>
      ${e.map((o) => {
      const l = a[o][t];
      return l !== void 0 ? i`<td>${l}</td>` : c && o === this.seat ? i`<td>
            <button class="pick" @click=${() => this.move({ box: t })}>${z(t, r)}</button>
          </td>` : i`<td></td>`;
    })}
    </tr>`;
  }
  render() {
    const t = this.state, e = t.order, a = t.sheets, c = t.dice, r = t.rolls, o = this.myTurn, l = o && r < u, n = o && r > 0 && r < u, x = o && r > 0, d = t.last;
    return i`<div class="panel">
      ${d ? i`<div class="center small muted">
            ${this.t("scored", {
      name: this.seatName(d.seat),
      points: d.points,
      box: this.t(`box_${d.box}`)
    })}
            ${d.dice.map((s) => g[s]).join("")}
          </div>` : p}
      ${this.active ? i`<div class="dice">
              ${c.map(
      (s, b) => i`<button
                  class="die ${this._held[b] && r > 0 ? "held" : ""} ${s ? "" : "blank"}"
                  ?disabled=${!n}
                  @click=${() => {
        this._held = this._held.map(($, w) => w === b ? !$ : $);
      }}
                >
                  ${g[s] || "?"}
                </button>`
    )}
            </div>
            ${o ? i`<div class="center small muted">
                    ${r === 0 ? "" : n ? this.t("tap_to_hold") : this.t("pick_box")}
                  </div>
                  <div class="center">
                    <button
                      class="btn primary roll"
                      ?disabled=${!l}
                      @click=${() => this.move({ roll: !0, held: r === 0 ? [!1, !1, !1, !1, !1] : this._held })}
                    >
                      🎲 ${this.t("rolls_left", { n: u - r })}
                    </button>
                  </div>` : p}` : p}
      <div class="sheet-wrap">
        <table>
          <thead>
            <tr>
              <th></th>
              ${e.map(
      (s) => i`<th class="player ${s === this.seat ? "me" : ""} ${t.left.includes(s) ? "gone" : ""}">
                  ${this.seatName(s)}
                </th>`
    )}
            </tr>
          </thead>
          <tbody>
            ${f.map((s) => this._row(s, e, a, x))}
            <tr class="sum">
              <th>${this.t("upper_bonus")}</th>
              ${e.map((s) => i`<td>${this._upper(a[s]) >= 63 ? 35 : `${this._upper(a[s])}/63`}</td>`)}
            </tr>
            ${E.map((s) => this._row(s, e, a, x))}
            <tr class="sum total">
              <th>${this.t("total")}</th>
              ${e.map((s) => i`<td>${t.scores[s]}</td>`)}
            </tr>
          </tbody>
        </table>
      </div>
    </div>`;
  }
};
h.properties = { ..._.properties, _held: { state: !0 } }, h.styles = [
  y,
  k`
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
let m = h;
customElements.define("family-chat-board-dice", m);
