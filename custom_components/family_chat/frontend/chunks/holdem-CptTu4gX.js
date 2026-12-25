import { b as i, A as o, a as f } from "./panel-CUFJ9DL5.js";
import { c as m } from "./card-styles-CQoY4iOF.js";
import { B as _, b } from "./common-DSK_ykkq.js";
import { c as h, a as v } from "./french-YXpTAp3W.js";
const c = class c extends _ {
  constructor() {
    super(...arguments), this._amount = null, this._seen = -1, this._game = "", this._spot = "";
  }
  willUpdate(t) {
    if (!t.has("state") && !t.has("gameId")) return;
    const s = this.state;
    if (this._game !== this.gameId) {
      this._game = this.gameId, this._spot = "";
      const n = s.street > 0 || s.acted.includes(this.seat);
      this._seen = n ? s.last?.deal ?? 0 : (s.last?.deal ?? 0) - 1;
    }
    const e = `${s.deal}/${s.street}/${s.to_call}/${s.pot}`;
    e !== this._spot && (this._spot = e, this._amount = null);
  }
  _winners() {
    return this.state.last.results.filter((t) => t.won > 0).map((t) => {
      const s = t.rank ? ` (${this._rank(t.rank)})` : "";
      return `${this.seatName(t.seat)} +${t.won}${s}`;
    }).join(", ");
  }
  _rank(t) {
    return this.t(`hold_rank_${t}`);
  }
  _board(t, s) {
    return i`<div class="board">
      ${[0, 1, 2, 3, 4].map(
      (e) => t[e] ? i`<div class=${s && !s.has(t[e]) ? "dim" : ""}>${h(t[e], this.t)}</div>` : i`<div class="slot"></div>`
    )}
    </div>`;
  }
  /** The finished deal: open cards, the hands shown and who won how much. */
  _result() {
    const t = this.state.last, s = [...t.results].sort((a, d) => d.won - a.won || d.change - a.change), e = s.some((a) => a.hand), n = s[0].best;
    return i`<div class="card result">
      <div class="title">${this.t("hold_result", { n: t.deal })} · ${this.t("hold_pot", { n: t.pot })}</div>
      ${t.board.length ? this._board(t.board, n ? new Set(n) : void 0) : o}
      ${e ? o : i`<div class="note">${this.t("hold_no_show")}</div>`}
      ${s.map(
      (a) => i`<div class="line ${a.won ? "winner" : ""}">
          <div class="who">
            <b class="name">${this.seatName(a.seat)}</b>
            <span class="muted">${a.rank ? this._rank(a.rank) : e || !a.won ? this.t("hold_did_fold") : ""}</span>
          </div>
          <div class="pair">
            ${(a.hand ?? []).map(
        (d) => i`<div class=${a.won && !a.best.includes(d) ? "dim" : ""}>${h(d, this.t)}</div>`
      )}
          </div>
          <b class="change ${a.change > 0 ? "won" : a.change < 0 ? "lost" : ""}"
            >${a.change > 0 ? "+" : a.change < 0 ? "−" : ""}${Math.abs(a.change)}</b
          >
        </div>`
    )}
      ${this.active ? i`<div class="row">
            <button class="btn primary" @click=${() => this._seen = t.deal}>${this.t("hold_continue")}</button>
          </div>` : o}
    </div>`;
  }
  _seat(t) {
    const s = this.state, e = s.left.includes(t), n = this.active && s.in_deal[t], a = s.folded.includes(t), d = s.did[t];
    let l = "";
    this.active && !e && (n ? a ? l = this.t("hold_did_fold") : s.chips[t] ? d && (l = this.t(`hold_did_${d}`)) : l = this.t("hold_state_all_in") : l = this.t("hold_state_broke"));
    const r = this.active && s.current === t;
    return i`<div class="player ${r ? "on" : ""} ${e ? "gone" : ""} ${this.active && (!n || a) ? "off" : ""}">
      <div class="top">
        <span class="name">${this.seatName(t)}</span>
        ${this.active && s.button === t ? i`<span class="dealer" title=${this.t("hold_dealer")} aria-label=${this.t("hold_dealer")}>D</span>` : o}
      </div>
      <div class="top"><b>🪙 ${s.chips[t]}</b>${n && s.bets[t] ? i`<span class="bet">${s.bets[t]}</span>` : o}</div>
      <span class="muted did">${l}</span>
    </div>`;
  }
  /** Bring an amount to a whole step within what I may bet. */
  _fit(t) {
    const { step: s, raise_from: e, raise_to: n } = this.state;
    return Math.max(e, Math.min(n, Math.round(t / s) * s));
  }
  _raise() {
    const t = this.state, s = this._amount ?? t.raise_from, e = t.bets[this.seat], n = (l) => this._fit(e + t.to_call + l * (t.pot + t.to_call)), a = [
      ["hold_min", t.raise_from],
      ["hold_half", n(0.5)],
      ["hold_full", n(1)],
      ["hold_max", t.raise_to]
    ], d = s === t.raise_to ? "hold_all_in" : Math.max(...t.bets) ? "hold_raise" : "hold_bet";
    return i`<div class="card raise">
      ${t.raise_from < t.raise_to ? i`<div class="slide">
              <button class="btn" aria-label=${this.t("hold_less")} @click=${() => this._amount = this._fit(s - t.step)}>−</button>
              <input
                type="range"
                aria-label=${this.t("hold_amount")}
                min=${t.raise_from}
                max=${t.raise_to}
                step=${t.step}
                .value=${String(s)}
                @input=${(l) => this._amount = this._fit(Number(l.target.value))}
              />
              <button class="btn" aria-label=${this.t("hold_more")} @click=${() => this._amount = this._fit(s + t.step)}>+</button>
            </div>
            <div class="presets">
              ${a.map(
      ([l, r]) => i`<button
                  class="btn ${r === s ? "on" : ""}"
                  aria-pressed=${r === s ? "true" : "false"}
                  @click=${() => this._amount = r}
                >
                  ${this.t(l)}
                </button>`
    )}
            </div>` : o}
      <button class="btn primary wide" @click=${() => this.move({ raise: s })}>${this.t(d, { n: s })}</button>
    </div>`;
  }
  _turn() {
    const t = this.state, s = t.to_call > 0 && t.to_call === t.chips[this.seat];
    return i`<div class="row main">
        ${t.to_call ? i`<button class="btn" @click=${() => this.move({ fold: !0 })}>${this.t("hold_fold")}</button>` : o}
        <button class="btn primary" @click=${() => this.move({ call: !0 })}>
          ${t.to_call ? this.t(s ? "hold_call_all" : "hold_call", { n: t.to_call }) : this.t("hold_check")}
        </button>
      </div>
      ${t.can_raise ? this._raise() : o}`;
  }
  _own() {
    const t = this.state;
    if (this.seat === null || t.left.includes(this.seat)) return o;
    if (!t.hand.length) return i`<div class="note">${this.t("hold_broke_me")}</div>`;
    const s = t.folded.includes(this.seat);
    return i`<div class="note">${s ? this.t("hold_out") : i`${this.t("hold_hand")} · <b>${this._rank(t.rank)}</b>`}</div>
      <div class="own ${s ? "dim" : ""}">${t.hand.map((e) => i`<div>${h(e, this.t)}</div>`)}</div>`;
  }
  render() {
    const t = this.state, s = i`<div class="players">${t.chips.map((n, a) => this._seat(a))}</div>`;
    if (!this.active) return i`<div class="panel">${s}${t.last ? this._result() : o}</div>`;
    if (t.last && t.last.deal > this._seen) return i`<div class="panel">${this._result()}</div>`;
    const e = { n: t.deal, total: t.deals, small: t.blind / 2, big: t.blind };
    return i`<div class="panel">
      <div class="note">${this.t(t.deals ? "hold_deal" : "hold_deal_open", e)}</div>
      ${s}
      <div class="felt">
        ${t.board.length ? this._board(t.board) : i`<div class="board">${[0, 1, 2, 3, 4].map(() => i`<div class="back">${v()}</div>`)}</div>`}
        <b>${this.t("hold_pot", { n: t.pot })}</b>
      </div>
      ${this._own()} ${this.myTurn ? this._turn() : o}
      ${t.last ? i`<div class="note">${this.t("hold_previous", { names: this._winners() })}</div>` : o}
    </div>`;
  }
};
c.properties = {
  ..._.properties,
  _amount: { state: !0 },
  _seen: { state: !0 }
}, c.styles = [
  b,
  m,
  f`
      .players {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(104px, 1fr));
        gap: 6px;
      }
      .player {
        min-width: 0;
        padding: 5px 9px;
        border-radius: 12px;
        border: 2px solid transparent;
        background: var(--fc-surface);
        font-size: 14px;
      }
      .player.on {
        border-color: var(--fc-accent);
      }
      .player.off {
        opacity: 0.55;
      }
      .player.gone .name {
        text-decoration: line-through;
      }
      .top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
        white-space: nowrap;
      }
      .top .name {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .dealer {
        flex: none;
        width: 18px;
        height: 18px;
        line-height: 18px;
        border-radius: 50%;
        text-align: center;
        font-size: 11px;
        font-weight: 700;
        background: #f0b429;
        color: #1d2330;
      }
      .bet {
        padding: 0 7px;
        border-radius: 9px;
        font-size: 12px;
        font-weight: 700;
        background: var(--fc-accent);
        color: var(--fc-accent-fg);
      }
      .did {
        display: block;
        min-height: 16px;
        font-size: 12px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .felt {
        margin: 12px 0;
        padding: 12px 10px 8px;
        border-radius: 18px;
        text-align: center;
        background: #1f6b46;
        color: #fff;
      }
      .board {
        display: flex;
        justify-content: center;
        gap: 6px;
        margin-bottom: 8px;
      }
      .board > div {
        width: clamp(48px, 16.5vw, 78px);
      }
      .felt .back {
        opacity: 0.35;
      }
      .slot {
        aspect-ratio: 100 / 140;
        border-radius: 7px;
        border: 2px dashed rgba(255, 255, 255, 0.4);
      }
      .result .slot {
        border-color: var(--fc-divider);
      }
      .dim {
        opacity: 0.4;
      }
      .own {
        display: flex;
        justify-content: center;
        gap: 8px;
      }
      .own > div {
        width: clamp(70px, 21vw, 96px);
      }
      .main .btn {
        flex: 1;
        padding: 13px 10px;
      }
      .raise .btn {
        background: var(--fc-bg);
      }
      .raise .btn.primary {
        background: var(--fc-accent);
      }
      .slide {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .slide .btn {
        flex: none;
        width: 44px;
        height: 44px;
        padding: 0;
        border-radius: 50%;
        font-size: 20px;
      }
      .slide input {
        flex: 1;
        min-width: 0;
        height: 32px;
        accent-color: var(--fc-accent);
      }
      .presets {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 6px;
        margin: 8px 0;
      }
      .presets .btn {
        padding: 9px 2px;
        font-size: 13px;
        border: 2px solid transparent;
      }
      .presets .btn.on {
        border-color: var(--fc-accent);
      }
      .wide {
        width: 100%;
        padding: 13px 10px;
      }
      .title {
        font-weight: 600;
        margin-bottom: 10px;
      }
      .line {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 7px 4px;
        border-top: 1px solid var(--fc-divider);
      }
      .line .who {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        font-size: 14px;
      }
      .line .name {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .line .muted {
        font-size: 12px;
      }
      .pair {
        display: flex;
        gap: 4px;
      }
      .pair > div {
        width: 42px;
      }
      .change {
        min-width: 58px;
        text-align: right;
        font-size: 16px;
      }
      .change.won {
        color: #2e9e4f;
      }
      .change.lost {
        color: var(--fc-danger);
      }
    `
];
let p = c;
customElements.define("family-chat-board-holdem", p);
