import { b as s, A as l, a as $ } from "./panel-BJlsicXx.js";
import { b as v, a as u, d as x } from "./cards-CD3YEdqt.js";
import { B as k, b as f } from "./common-CBH9lI8t.js";
const m = class m extends k {
  _teamName(t) {
    return t.map((n) => this.seatName(n)).join(" + ");
  }
  /** The cards of a trick, one row for each time everyone played; the winning card is marked. */
  _cards(t, n = !1) {
    const r = t[0][1][1], c = t.reduce((e, [, i], p) => i[1] === r || i[1] === "7" ? p : e, 0), d = this.state.order.length, o = n ? "small" : t.length > d ? "mid" : "", a = Math.min(t.length, d === 2 ? 4 : d);
    return s`<div class="trick ${o}" style="grid-template-columns: repeat(${a}, auto)">
      ${t.map(
      ([e, i], p) => s`<div class="stack ${p === c ? "wins" : ""}">
          ${v(i, this.t)}<span>${this.seatName(e)}</span>
        </div>`
    )}
    </div>`;
  }
  render() {
    const t = this.state, n = t.hand, r = t.playable, c = this.myTurn, d = t.order.length, o = t.asking ? t.leader : t.order[(t.order.indexOf(t.leader) + t.trick.length) % d];
    return s`<div class="panel">
      <div class="seats">
        ${t.teams.map(
      (a, e) => s`<div
            class="seat ${this.active && a.includes(o) ? "on" : ""} ${a.every((i) => t.left.includes(i)) ? "gone" : ""}"
          >
            <span class="name wide">${this._teamName(a)}</span> <b>${this.t("points", { n: t.scores[e] })}</b>
          </div>`
    )}
      </div>
      ${t.last ? s`<div class="last">
            <div class="note">${this.t("zsir_last", { name: this.seatName(t.last.seat), n: t.last.points })}</div>
            ${this._cards(t.last.cards, !0)}
          </div>` : l}
      ${this.active ? s`<div class="table">
            ${t.talon ? s`<div class="stack talon">${u()}${this.t("talon", { n: t.talon })}</div>` : l}
            ${t.trick.length ? this._cards(t.trick) : s`<div class="empty">${this.t("zsir_lead", { name: this.seatName(t.leader) })}</div>`}
          </div>` : l}
      ${c && t.asking ? s`<div class="note">${this.t("zsir_ask", { name: this.seatName(t.winning) })}</div>
            <div class="row">
              <button class="btn primary" @click=${() => this.move({ stop: !0 })}>${this.t("zsir_stop")}</button>
            </div>` : l}
      ${this.seat === null ? l : s`<div class="hand">
            ${n.map((a) => {
      const e = c && r.includes(a);
      return s`<button
                class="${e ? "can" : c ? "no" : ""}"
                ?disabled=${!e}
                @click=${() => this.move({ card: a })}
              >
                ${v(a, this.t)}
              </button>`;
    })}
          </div>`}
    </div>`;
  }
};
m.styles = [
  f,
  x,
  $`
      .seat .wide {
        max-width: 200px;
      }
      .trick {
        display: grid;
        justify-content: center;
        gap: 6px;
      }
      .talon {
        width: 50px;
        font-size: 11px;
      }
      .trick .stack {
        width: 72px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        padding: 3px;
        border-radius: 10px;
      }
      .trick .stack.wins {
        background: var(--fc-accent);
        color: var(--fc-accent-fg);
      }
      .trick.mid .stack {
        width: 58px;
        font-size: 12px;
      }
      .trick.small .stack {
        width: 46px;
        font-size: 11px;
      }
      .last {
        margin-top: 10px;
      }
      .empty {
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 112px;
        min-width: 150px;
        padding: 0 14px;
        border: 2px dashed var(--fc-divider);
        border-radius: 12px;
        color: var(--fc-muted);
        font-size: 14px;
      }
    `
];
let h = m;
customElements.define("family-chat-board-zsir", h);
