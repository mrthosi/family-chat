import { A as e, b as s, a as x } from "./panel-DiHTLRw-.js";
import { b as $, a as k } from "./cards-Ci8XHqss.js";
import { c as u } from "./card-styles-M5ptwwJk.js";
import { B as g, b as f } from "./common-C2h4TzR8.js";
const v = class v extends g {
  _teamName(t) {
    return t.map((n) => this.seatName(n)).join(" + ");
  }
  /** The cards of a trick, one row for each time everyone played; the winning card is marked. */
  _cards(t, n = !1) {
    const p = t[0][1][1], d = t.reduce((r, [, o], h) => o[1] === p || o[1] === "7" ? h : r, 0), a = this.state.order.length, l = n && t.length > a, i = l ? "tiny" : n ? "small" : t.length > Math.min(a, 4) ? "mid" : "", c = l ? Math.min(t.length, 10) : Math.min(t.length, a === 2 ? 4 : a);
    return s`<div class="trick ${i}" style="grid-template-columns: repeat(${c}, auto)">
      ${t.map(
      ([r, o], h) => s`<div class="stack ${h === d ? "wins" : ""}">
          ${$(o, this.t)}${l ? e : s`<span>${this.seatName(r)}</span>`}
        </div>`
    )}
    </div>`;
  }
  render() {
    const t = this.state, n = t.hand, p = t.playable, d = this.myTurn, a = t.order.length, l = t.asking ? t.leader : t.order[(t.order.indexOf(t.leader) + t.trick.length) % a];
    return s`<div class="panel">
      <div class="seats">
        ${t.teams.map(
      (i, c) => s`<div
            class="seat ${this.active && i.includes(l) ? "on" : ""} ${i.every((r) => t.left.includes(r)) ? "gone" : ""}"
          >
            <span class="name wide">${this._teamName(i)}</span> <b>${this.t("points", { n: t.scores[c] })}</b>
          </div>`
    )}
      </div>
      ${t.last ? s`<div class="last">
            <div class="note">${this.t("zsir_last", { name: this.seatName(t.last.seat), n: t.last.points })}</div>
            ${this._cards(t.last.cards, !0)}
          </div>` : e}
      ${this.active && t.talon && a >= 4 ? s`<div class="note">${this.t("talon", { n: t.talon })}</div>` : e}
      ${this.active ? s`<div class="table">
            ${t.talon && a < 4 ? s`<div class="stack talon">${k()}${this.t("talon", { n: t.talon })}</div>` : e}
            ${t.trick.length ? this._cards(t.trick) : s`<div class="empty">${this.t("zsir_lead", { name: this.seatName(t.leader) })}</div>`}
          </div>` : e}
      ${d && t.asking ? s`<div class="note">${this.t("zsir_ask", { name: this.seatName(t.winning) })}</div>
            <div class="row">
              <button class="btn primary" @click=${() => this.move({ stop: !0 })}>${this.t("zsir_stop")}</button>
            </div>` : e}
      ${this.seat === null ? e : s`<div class="hand">
            ${n.map((i) => {
      const c = d && p.includes(i);
      return s`<button
                class="${c ? "can" : d ? "no" : ""}"
                ?disabled=${!c}
                @click=${() => this.move({ card: i })}
              >
                ${$(i, this.t)}
              </button>`;
    })}
          </div>`}
    </div>`;
  }
};
v.styles = [
  f,
  u,
  x`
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
      .trick.tiny {
        gap: 2px;
      }
      .trick.tiny .stack {
        width: 32px;
        padding: 2px;
        border-radius: 6px;
      }
      .trick.tiny .face {
        margin-bottom: 0;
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
let m = v;
customElements.define("family-chat-board-zsir", m);
