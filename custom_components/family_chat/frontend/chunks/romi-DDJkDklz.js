import { A as l, b as a, c as A, a as I } from "./panel-DiHTLRw-.js";
import { c as C } from "./card-styles-M5ptwwJk.js";
import { B as w, b as H } from "./common-C2h4TzR8.js";
import { S as R, b as u, a as y, c as m } from "./french-D5tZx8Yq.js";
const S = ["A23456789TJQK", "23456789TJQKA"];
function Y(o) {
  return o[1] === "A" ? 11 : "TJQK".includes(o[1]) ? 10 : Number(o[1]);
}
function _(o) {
  if (o.length < 3 || new Set(o).size !== o.length) return null;
  const t = o.reduce((s, e) => s + Y(e), 0);
  if (o.every((s) => s[1] === o[0][1])) return { cards: T(o, "suit"), points: t };
  if (o.some((s) => s[0] !== o[0][0])) return null;
  for (const s of S) {
    const e = [...o].sort((i, d) => s.indexOf(i[1]) - s.indexOf(d[1]));
    if (s.includes(e.map((i) => i[1]).join("")))
      return { cards: e, points: e[0][1] === "A" ? t - 10 : t };
  }
  return null;
}
function T(o, t) {
  const s = (i) => R.indexOf(i[0]), e = (i) => S[0].indexOf(i[1]);
  return [...o].sort(
    (i, d) => t === "suit" ? s(i) - s(d) || e(i) - e(d) : e(i) - e(d) || s(i) - s(d)
  );
}
function D(o, t) {
  const s = [...o];
  return [...t.filter((i) => {
    const d = s.indexOf(i);
    return d >= 0 && s.splice(d, 1), d >= 0;
  }), ...s];
}
const g = 8, E = 8, O = "family-chat-romi-order", f = class f extends w {
  constructor() {
    super(...arguments), this._items = [], this._selected = [], this._groups = [], this._adds = [], this._taken = null, this._sent = /* @__PURE__ */ new Set(), this._handSize = 0, this._dragging = null, this._press = null, this._dragged = !1, this._nextId = 1, this._deal = "";
  }
  // -- keeping up with the server ------------------------------------------
  willUpdate(t) {
    (t.has("state") || t.has("gameId")) && this.state && this._sync();
  }
  _sync() {
    const t = this.state, s = `${this.gameId}/${t.deal}`, e = t.hand.length < this._handSize;
    if (this._handSize = t.hand.length, e && (this._items = this._items.filter((r) => !this._sent.has(r.id)), this._sent.clear(), this._adds = [], this._taken = null), s !== this._deal) {
      this._deal = s, this._items = D(t.hand, this._savedOrder()).map((r) => this._item(r)), this._clear();
      return;
    }
    const i = [...t.hand], d = this.myTurn && t.phase === "draw";
    this._items = this._items.filter((r) => {
      if (r.id === this._taken) return d;
      const h = i.indexOf(r.card);
      return h >= 0 && i.splice(h, 1), h >= 0;
    }), this._items.push(...i.map((r) => this._item(r))), d || (this._taken = null);
    const n = new Set(this._items.map((r) => r.id));
    this._selected = this._selected.filter((r) => n.has(r)), this._groups = this._groups.filter((r) => r.every((h) => n.has(h))), this._adds = this.myTurn ? this._adds.filter((r) => n.has(r.id)) : [], this._saveOrder();
  }
  _item(t) {
    return { id: this._nextId++, card: t };
  }
  _clear() {
    this._selected = [], this._groups = [], this._adds = [], this._taken = null;
  }
  _savedOrder() {
    try {
      const t = JSON.parse(localStorage.getItem(O) ?? "null");
      return t?.deal === this._deal && Array.isArray(t.cards) ? t.cards : [];
    } catch {
      return [];
    }
  }
  _saveOrder() {
    if (this.seat !== null)
      try {
        const t = this._items.map((s) => s.card);
        localStorage.setItem(O, JSON.stringify({ deal: this._deal, cards: t }));
      } catch {
      }
  }
  // -- my cards -------------------------------------------------------------
  _cards(t) {
    return t.map((s) => this._items.find((e) => e.id === s).card);
  }
  _inHand() {
    const t = /* @__PURE__ */ new Set([...this._groups.flat(), ...this._adds.map((s) => s.id)]);
    return this._items.filter((s) => !t.has(s.id));
  }
  _toggle(t) {
    this._selected = this._selected.includes(t) ? this._selected.filter((s) => s !== t) : [...this._selected, t];
  }
  _sort(t) {
    const s = T(this._items.map((e) => e.card), t);
    this._items = [...this._items].sort((e, i) => s.indexOf(e.card) - s.indexOf(i.card)), this._saveOrder();
  }
  // Tap selects, dragging sideways moves (up and down scrolls the page).
  _down(t, s) {
    this._dragged = !1, t.button === 0 && (this._press = { id: s, x: t.clientX, y: t.clientY });
  }
  _moveTo(t) {
    if (!this._press) return;
    const s = t.currentTarget;
    if (this._dragging === null) {
      const { x: c, y: b } = this._press;
      if (Math.max(Math.abs(t.clientX - c), t.pointerType === "mouse" ? Math.abs(t.clientY - b) : 0) < E) return;
      this._dragging = this._press.id, s.setPointerCapture(t.pointerId);
    }
    const e = this._inHand(), i = s.querySelector("button");
    if (!i) return;
    const d = s.getBoundingClientRect(), n = getComputedStyle(s), r = (d.width - parseFloat(n.paddingRight)) / g, h = i.offsetHeight + parseFloat(n.rowGap), k = (c, b) => Math.max(0, Math.min(b, c)), M = k(Math.floor((t.clientX - d.left) / r), g - 1), z = k(Math.floor((t.clientY - d.top - parseFloat(n.paddingTop)) / h), Math.ceil(e.length / g) - 1), $ = Math.min(z * g + M, e.length - 1), p = e.findIndex((c) => c.id === this._dragging);
    if (p < 0 || p === $) return;
    const N = e[$], v = this._items.filter((c) => c.id !== this._dragging);
    v.splice(v.indexOf(N) + ($ > p ? 1 : 0), 0, e[p]), this._items = v;
  }
  _up() {
    this._dragging !== null && (this._dragged = !0, this._saveOrder()), this._press = null, this._dragging = null;
  }
  _click(t) {
    this._dragged ? this._dragged = !1 : this._toggle(t);
  }
  // -- the turn ---------------------------------------------------------------
  /** I hold the extra card: I may put down cards and discard. */
  get _playing() {
    return this.myTurn && (this.state.phase === "play" || this._taken !== null);
  }
  get _opened() {
    return this.seat !== null && this.state.opened[this.seat];
  }
  _take() {
    const t = this._item(this.state.top);
    this._items = [...this._items, t], this._taken = t.id, this._selected = [...this._selected, t.id];
  }
  _putBack() {
    const t = this._taken;
    this._items = this._items.filter((s) => s.id !== t), this._selected = this._selected.filter((s) => s !== t), this._groups = this._groups.filter((s) => !s.includes(t)), this._adds = [], this._taken = null;
  }
  _putDown() {
    this._groups = [...this._groups, this._selected], this._selected = [];
  }
  /** The cards of a meld on the table together with those I am adding. */
  _longer(t, s = []) {
    const e = this._adds.filter((i) => i.meld === t).map((i) => i.id);
    return [...this.state.melds[t].cards, ...this._cards([...e, ...s])];
  }
  /** Whether the selected cards can be added to a meld on the table now. */
  _fits(t) {
    return this._playing && this._selected.length > 0 && this._selected.length < this._inHand().length && // one card must stay to discard
    (this._opened || this._groups.length > 0) && _(this._longer(t, this._selected)) !== null;
  }
  _add(t) {
    this._adds = [...this._adds, ...this._selected.map((s) => ({ id: s, meld: t }))], this._selected = [];
  }
  _points() {
    return this._groups.reduce((t, s) => t + (_(this._cards(s))?.points ?? 0), 0);
  }
  /** Why the turn cannot be ended yet. */
  _problem() {
    const t = this.state.opening;
    return !this._opened && (this._groups.length || this._adds.length) && this._points() < t ? this.t("romi_need_opening", { min: t }) : this._taken !== null && this._inHand().some((s) => s.id === this._taken) ? this.t("romi_need_use", { card: u(this.state.top, this.t) }) : null;
  }
  _discard() {
    this._sent = /* @__PURE__ */ new Set([...this._groups.flat(), ...this._adds.map((s) => s.id), ...this._selected]);
    const t = /* @__PURE__ */ new Map();
    for (const s of this._adds) t.set(s.meld, [...t.get(s.meld) ?? [], ...this._cards([s.id])]);
    this.move({
      ...this._taken !== null ? { take: !0 } : {},
      melds: this._groups.map((s) => this._cards(s)),
      adds: [...t].map(([s, e]) => ({ meld: s, cards: e })),
      discard: this._cards(this._selected)[0]
    });
  }
  // -- rendering --------------------------------------------------------------
  _seats() {
    const t = this.state, s = this.active ? t.order[t.turn] : -1;
    return a`<div class="seats">
      ${t.order.map(
      (e) => a`<div class="seat ${e === s ? "on" : ""} ${t.left.includes(e) ? "gone" : ""}">
          <span class="name">${this.seatName(e)}</span>
          <span class="mini">${y()}</span>
          <b title=${this.t("cards_n", { n: t.counts[e] })}>${t.counts[e]}</b>
          ${t.opened[e] ? a`<span class="opened" title=${this.t("romi_opened")}>✓</span>` : l}
          ${t.deals > 1 ? a`<span class="muted">${this.t("points", { n: t.scores[e] })}</span>` : l}
        </div>`
    )}
    </div>`;
  }
  _logLine(t) {
    const s = this.seatName(t.seat);
    if (t.kind === "skipped") return a`<div>${this.t("romi_log_skipped", { name: s })}</div>`;
    const e = [this.t("romi_log_discard", { name: s, card: u(t.card, this.t) })];
    return t.take && e.push(this.t("romi_log_take", { card: u(t.take, this.t) })), t.melds && e.push(this.t("romi_log_melds", { n: t.melds })), t.adds && e.push(this.t("romi_log_adds", { n: t.adds })), a`<div>${e.join(" · ")}</div>`;
  }
  _result() {
    const t = this.state;
    if (!t.last || this.active && t.log.length > t.order.length) return l;
    const { deal: s, winner: e, at_once: i, results: d } = t.last, n = [...d].sort((r, h) => t.scores[r.seat] - t.scores[h.seat]);
    return a`<div class="card result">
      <b>${e === null ? this.t("romi_result_none", { n: s }) : this.t("romi_result", { n: s, name: this.seatName(e) })}</b>
      ${i ? a`<div class="muted">${this.t("romi_at_once")}</div>` : l}
      <table>
        ${t.deals > 1 ? a`<tr class="muted"><td></td><td></td><td>${this.t("romi_total")}</td></tr>` : l}
        ${n.map(
      (r) => a`<tr>
            <td>${this.seatName(r.seat)} ${r.opened || r.seat === e ? l : a`<span class="muted">(${this.t("romi_not_opened")})</span>`}</td>
            <td>+${r.points}</td>
            ${t.deals > 1 ? a`<td><b>${t.scores[r.seat]}</b></td>` : l}
          </tr>`
    )}
      </table>
    </div>`;
  }
  _stacks() {
    const t = this.state, s = this.myTurn && t.phase === "draw" && this._taken === null;
    return a`<div class="table">
      <button class="stack ${s ? "can" : ""}" ?disabled=${!s} @click=${() => this.move({ draw: !0 })}>
        ${y()}${this.t("romi_stock", { n: t.stock })}
      </button>
      <button class="stack ${s && t.top ? "can" : ""}" ?disabled=${!s || !t.top} @click=${this._take}>
        ${t.top && this._taken === null ? m(t.top, this.t) : a`<div class="blank"></div>`}
        ${this.t(t.top ? "romi_pile" : "romi_pile_empty")}
      </button>
    </div>`;
  }
  _melds() {
    const t = this.state;
    return t.melds.length ? a`<div class="melds ${t.melds.length > 5 ? "many" : ""}">
      ${t.melds.map((s, e) => {
      const i = this._fits(e), d = _(this._longer(e))?.cards ?? s.cards;
      return a`<button
          class="meld ${i ? "can" : ""}"
          title=${this.seatName(s.seat)}
          ?disabled=${!i}
          @click=${() => this._add(e)}
        >
          ${d.map((n) => a`<span class=${s.cards.includes(n) ? "" : "added"}>${m(n, this.t)}</span>`)}
        </button>`;
    })}
    </div>` : a`<div class="note">${this.t("romi_table_empty")}</div>`;
  }
  _staged() {
    if (!this._groups.length && !this._adds.length) return l;
    const t = { n: this._points(), min: this.state.opening };
    return a`<div class="staged">
      <div class="row">
        ${this._groups.length ? a`<b>${this.t(this._opened ? "romi_staged" : "romi_staged_opening", t)}</b>` : l}
        <button
          class="btn small"
          @click=${() => {
      this._groups = [], this._adds = [];
    }}
        >
          ↩ ${this.t("romi_undo")}
        </button>
      </div>
      <div class="melds">
        ${this._groups.map(
      (s) => a`<button
            class="meld"
            aria-label=${this.t("romi_undo")}
            @click=${() => this._groups = this._groups.filter((e) => e !== s)}
          >
            ${_(this._cards(s)).cards.map((e) => a`<span>${m(e, this.t)}</span>`)}
          </button>`
    )}
      </div>
    </div>`;
  }
  _hint() {
    const t = this.state;
    if (!this.myTurn) return this.t("romi_wait_hint");
    if (!this._playing) return this.t("romi_draw_hint");
    const s = this._problem();
    if (s) return s;
    if (t.melds.some((i, d) => this._fits(d))) return this.t("romi_add_hint");
    const e = !t.log.length && t.counts[this.seat] === 15;
    return this.t(e ? "romi_start_hint" : "romi_play_hint");
  }
  _myCards() {
    const t = this._inHand(), s = _(this._cards(this._selected)), e = t.length > this._selected.length, i = this._selected.length === 1 ? this._cards(this._selected)[0] : null, d = this.state.drawn ? this._items.filter((n) => n.card === this.state.drawn).pop()?.id : void 0;
    return a`<div class="mine">
      <div class="note">${this._hint()}</div>
      ${this._staged()}
      <div
        class="cards"
        @pointermove=${this._moveTo}
        @pointerup=${this._up}
        @pointercancel=${this._up}
      >
        ${A(
      t,
      (n) => n.id,
      (n) => a`<button
            class="${this._selected.includes(n.id) ? "sel" : ""} ${n.id === this._dragging ? "drag" : ""} ${n.id === d || n.id === this._taken ? "new" : ""}"
            aria-pressed=${this._selected.includes(n.id) ? "true" : "false"}
            title=${this.t("romi_drag_hint")}
            @pointerdown=${(r) => this._down(r, n.id)}
            @click=${() => this._click(n.id)}
          >
            ${m(n.card, this.t)}
          </button>`
    )}
      </div>
      <div class="row">
        <button class="btn ${s && e ? "primary" : ""}" ?disabled=${!s || !e} @click=${this._putDown}>
          ${s ? this.t("romi_down", { n: s.points }) : this.t("romi_down_empty")}
        </button>
        ${this._playing ? a`<button
              class="btn ${i && !this._problem() ? "primary" : ""}"
              ?disabled=${!i || this._problem() !== null}
              @click=${this._discard}
            >
              ${i ? this.t("romi_discard", { card: u(i, this.t) }) : this.t("romi_discard_empty")}
            </button>` : l}
        ${this._taken !== null ? a`<button class="btn" @click=${this._putBack}>${this.t("romi_take_back")}</button>` : l}
      </div>
      <div class="row">
        ${["suit", "rank"].map(
      (n) => a`<button class="btn small" @click=${() => this._sort(n)}>
            ⇅ ${this.t(`romi_by_${n}`)}
          </button>`
    )}
      </div>
    </div>`;
  }
  render() {
    const t = this.state;
    return a`<div class="panel">
      ${t.deals > 1 ? a`<div class="note">${this.t("romi_deal", { n: t.deal, total: t.deals })}</div>` : l}
      ${this._seats()} ${this._result()}
      ${this.active ? this._stacks() : l}
      <div class="log">${t.log.slice(-3).map((s) => this._logLine(s))}</div>
      ${this._melds()} ${this.seat !== null && this.active ? this._myCards() : l}
    </div>`;
  }
};
f.properties = {
  ...w.properties,
  _items: { state: !0 },
  _selected: { state: !0 },
  _groups: { state: !0 },
  _adds: { state: !0 },
  _taken: { state: !0 },
  _dragging: { state: !0 }
}, f.styles = [
  H,
  C,
  I`
      .opened {
        color: var(--fc-accent);
        font-weight: 700;
      }
      .table {
        margin: 10px 0 6px;
      }
      .stack {
        width: 66px;
        line-height: 1.2;
      }
      .stack.can .face,
      .meld.can {
        outline: 2px solid var(--fc-accent);
        outline-offset: 2px;
        border-radius: 6px;
      }
      .blank {
        aspect-ratio: 100 / 140;
        margin-bottom: 4px;
        border: 2px dashed var(--fc-divider);
        border-radius: 6px;
      }
      button[disabled] {
        cursor: default;
      }
      .log {
        text-align: center;
        font-size: 13px;
        line-height: 18px;
        color: var(--fc-muted);
      }
      .log div:last-child {
        color: var(--fc-text);
      }
      .result table {
        width: 100%;
        margin-top: 6px;
        font-size: 14px;
        border-spacing: 0 3px;
      }
      .result td:not(:first-child) {
        text-align: right;
      }
      .melds {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 8px 10px;
        margin: 8px 0;
      }
      .meld {
        display: flex;
        padding-right: 24px;
      }
      .meld span {
        width: 20px;
      }
      .meld .face {
        width: 44px;
      }
      /* Many melds: only the tops of the cards, so that the hand stays near. */
      .melds.many .meld {
        height: 42px;
        overflow: hidden;
      }
      .melds.many .meld.can {
        overflow: clip;
        overflow-clip-margin: 6px;
      }
      .meld .added .face {
        filter: drop-shadow(0 0 3px var(--fc-accent));
      }
      .staged {
        padding: 2px 8px;
        border: 2px dashed var(--fc-accent);
        border-radius: 12px;
        font-size: 14px;
      }
      .staged .row {
        margin: 6px 0;
      }
      .mine {
        position: sticky;
        bottom: 0;
        margin-top: 8px;
        padding: 4px 0;
        background: var(--fc-bg);
        border-top: 1px solid var(--fc-divider);
      }
      .cards {
        --over: 26px;
        display: grid;
        grid-template-columns: repeat(8, minmax(0, 1fr));
        row-gap: 8px;
        padding: 14px var(--over) 0 0;
        user-select: none;
        -webkit-user-select: none;
      }
      /* Raised or not, a card never covers the index of the next one. */
      .cards button {
        position: relative;
        z-index: 0;
        width: calc(100% + var(--over));
        border-radius: 7px;
        touch-action: pan-y;
        -webkit-touch-callout: none;
        transition: transform 0.12s;
      }
      .cards .face {
        pointer-events: none;
      }
      .cards .new .face {
        filter: drop-shadow(0 0 4px var(--fc-accent));
      }
      .cards .sel {
        transform: translateY(-12px);
        outline: 2px solid var(--fc-accent);
      }
      .cards .drag {
        transform: translateY(-8px) scale(1.06);
        z-index: 1;
        opacity: 0.9;
      }
      .btn.small {
        padding: 5px 12px;
        font-size: 13px;
      }
      .row {
        margin: 8px 0;
      }
    `
];
let x = f;
customElements.define("family-chat-board-romi", x);
