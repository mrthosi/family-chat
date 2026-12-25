import { css, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { cardStyles } from "./card-styles";
import { BoardElement, boardStyles } from "./common";
import { cardBack, cardFace, cardName } from "./french";
import { asMeld, restoreOrder, sortCards } from "./romi-meld";
import type { GameStringKey } from "./strings";

/** Two packs hold every card twice, so cards are told apart by an id. */
interface Item {
  id: number;
  card: string;
}

interface LogEntry {
  seat: number;
  kind: "turn" | "skipped";
  card?: string;
  take?: string | null;
  melds?: number;
  adds?: number;
}

const COLUMNS = 8;
const DRAG_START = 8; // px
const ORDER_KEY = "family-chat-romi-order";

/**
 * The whole turn is prepared here and sent with the discard, so everything
 * put down can still be taken back before that. Only drawing from the stock
 * goes to the server at once.
 */
class RomiBoard extends BoardElement {
  static properties = {
    ...BoardElement.properties,
    _items: { state: true },
    _selected: { state: true },
    _groups: { state: true },
    _adds: { state: true },
    _taken: { state: true },
    _dragging: { state: true },
  };

  /** My cards in my own order, those prepared to be put down included. */
  private _items: Item[] = [];
  private _selected: number[] = [];
  /** New melds prepared in this turn. */
  private _groups: number[][] = [];
  /** Cards prepared to be added to the melds on the table. */
  private _adds: { id: number; meld: number }[] = [];
  /** Id of the discard picked up (only here until the turn is sent). */
  private _taken: number | null = null;
  /** Ids of the cards of the turn sent last, until the server has accepted it. */
  private _sent = new Set<number>();
  private _handSize = 0;
  private _dragging: number | null = null;
  private _press: { id: number; x: number; y: number } | null = null;
  private _dragged = false;
  private _nextId = 1;
  private _deal = "";

  // -- keeping up with the server ------------------------------------------

  protected willUpdate(changed: PropertyValues): void {
    if ((changed.has("state") || changed.has("gameId")) && this.state) this._sync();
  }

  private _sync(): void {
    const s = this.state;
    const deal = `${this.gameId}/${s.deal}`;
    const accepted = s.hand.length < this._handSize; // only the end of my turn takes cards away
    this._handSize = s.hand.length;
    if (accepted) {
      // By id: a twin of a card that is gone must not take over its place.
      this._items = this._items.filter((item) => !this._sent.has(item.id));
      this._sent.clear();
      this._adds = [];
      this._taken = null;
    }
    if (deal !== this._deal) {
      this._deal = deal;
      this._items = restoreOrder(s.hand, this._savedOrder()).map((card) => this._item(card));
      this._clear();
      return;
    }
    const left: string[] = [...s.hand];
    const keepTaken = this.myTurn && s.phase === "draw";
    this._items = this._items.filter((item) => {
      if (item.id === this._taken) return keepTaken;
      const at = left.indexOf(item.card);
      if (at >= 0) left.splice(at, 1);
      return at >= 0;
    });
    this._items.push(...left.map((card) => this._item(card)));
    if (!keepTaken) this._taken = null;
    const mine = new Set(this._items.map((item) => item.id));
    this._selected = this._selected.filter((id) => mine.has(id));
    this._groups = this._groups.filter((group) => group.every((id) => mine.has(id)));
    this._adds = this.myTurn ? this._adds.filter((add) => mine.has(add.id)) : [];
    this._saveOrder();
  }

  private _item(card: string): Item {
    return { id: this._nextId++, card };
  }

  private _clear(): void {
    this._selected = [];
    this._groups = [];
    this._adds = [];
    this._taken = null;
  }

  private _savedOrder(): string[] {
    try {
      const saved = JSON.parse(localStorage.getItem(ORDER_KEY) ?? "null");
      return saved?.deal === this._deal && Array.isArray(saved.cards) ? saved.cards : [];
    } catch {
      return [];
    }
  }

  private _saveOrder(): void {
    if (this.seat === null) return;
    try {
      const cards = this._items.map((item) => item.card);
      localStorage.setItem(ORDER_KEY, JSON.stringify({ deal: this._deal, cards }));
    } catch {
      // Private mode: the order is lost when the page is reloaded.
    }
  }

  // -- my cards -------------------------------------------------------------

  private _cards(ids: number[]): string[] {
    return ids.map((id) => this._items.find((item) => item.id === id)!.card);
  }

  private _inHand(): Item[] {
    const down = new Set([...this._groups.flat(), ...this._adds.map((add) => add.id)]);
    return this._items.filter((item) => !down.has(item.id));
  }

  private _toggle(id: number): void {
    this._selected = this._selected.includes(id)
      ? this._selected.filter((other) => other !== id)
      : [...this._selected, id];
  }

  private _sort(by: "suit" | "rank"): void {
    const order = sortCards(this._items.map((item) => item.card), by);
    this._items = [...this._items].sort((a, b) => order.indexOf(a.card) - order.indexOf(b.card));
    this._saveOrder();
  }

  // Tap selects, dragging sideways moves (up and down scrolls the page).

  private _down(ev: PointerEvent, id: number): void {
    this._dragged = false;
    if (ev.button === 0) this._press = { id, x: ev.clientX, y: ev.clientY };
  }

  private _moveTo(ev: PointerEvent): void {
    if (!this._press) return;
    const hand = ev.currentTarget as HTMLElement;
    if (this._dragging === null) {
      const { x, y } = this._press;
      const moved = Math.max(Math.abs(ev.clientX - x), ev.pointerType === "mouse" ? Math.abs(ev.clientY - y) : 0);
      if (moved < DRAG_START) return;
      this._dragging = this._press.id;
      hand.setPointerCapture(ev.pointerId);
    }
    const shown = this._inHand();
    const first = hand.querySelector("button");
    if (!first) return;
    const box = hand.getBoundingClientRect();
    const style = getComputedStyle(hand);
    const column = (box.width - parseFloat(style.paddingRight)) / COLUMNS;
    const row = first.offsetHeight + parseFloat(style.rowGap);
    const clamp = (value: number, max: number): number => Math.max(0, Math.min(max, value));
    const x = clamp(Math.floor((ev.clientX - box.left) / column), COLUMNS - 1);
    const y = clamp(Math.floor((ev.clientY - box.top - parseFloat(style.paddingTop)) / row), Math.ceil(shown.length / COLUMNS) - 1);
    const to = Math.min(y * COLUMNS + x, shown.length - 1);
    const from = shown.findIndex((item) => item.id === this._dragging);
    if (from < 0 || from === to) return;
    const target = shown[to];
    const items = this._items.filter((item) => item.id !== this._dragging);
    items.splice(items.indexOf(target) + (to > from ? 1 : 0), 0, shown[from]);
    this._items = items;
  }

  private _up(): void {
    if (this._dragging !== null) {
      this._dragged = true; // the click that follows is not a tap
      this._saveOrder();
    }
    this._press = null;
    this._dragging = null;
  }

  private _click(id: number): void {
    if (this._dragged) this._dragged = false;
    else this._toggle(id);
  }

  // -- the turn ---------------------------------------------------------------

  /** I hold the extra card: I may put down cards and discard. */
  private get _playing(): boolean {
    return this.myTurn && (this.state.phase === "play" || this._taken !== null);
  }

  private get _opened(): boolean {
    return this.seat !== null && this.state.opened[this.seat];
  }

  private _take(): void {
    const item = this._item(this.state.top);
    this._items = [...this._items, item];
    this._taken = item.id;
    this._selected = [...this._selected, item.id];
  }

  private _putBack(): void {
    const id = this._taken;
    this._items = this._items.filter((item) => item.id !== id);
    this._selected = this._selected.filter((other) => other !== id);
    this._groups = this._groups.filter((group) => !group.includes(id!));
    this._adds = [];
    this._taken = null;
  }

  private _putDown(): void {
    this._groups = [...this._groups, this._selected];
    this._selected = [];
  }

  /** The cards of a meld on the table together with those I am adding. */
  private _longer(index: number, more: number[] = []): string[] {
    const added = this._adds.filter((add) => add.meld === index).map((add) => add.id);
    return [...this.state.melds[index].cards, ...this._cards([...added, ...more])];
  }

  /** Whether the selected cards can be added to a meld on the table now. */
  private _fits(index: number): boolean {
    return (
      this._playing &&
      this._selected.length > 0 &&
      this._selected.length < this._inHand().length && // one card must stay to discard
      (this._opened || this._groups.length > 0) &&
      asMeld(this._longer(index, this._selected)) !== null
    );
  }

  private _add(meld: number): void {
    this._adds = [...this._adds, ...this._selected.map((id) => ({ id, meld }))];
    this._selected = [];
  }

  private _points(): number {
    return this._groups.reduce((sum, group) => sum + (asMeld(this._cards(group))?.points ?? 0), 0);
  }

  /** Why the turn cannot be ended yet. */
  private _problem(): string | null {
    const opening = this.state.opening;
    if (!this._opened && (this._groups.length || this._adds.length) && this._points() < opening) {
      return this.t("romi_need_opening", { min: opening });
    }
    if (this._taken !== null && this._inHand().some((item) => item.id === this._taken)) {
      return this.t("romi_need_use", { card: cardName(this.state.top, this.t) });
    }
    return null;
  }

  private _discard(): void {
    this._sent = new Set([...this._groups.flat(), ...this._adds.map((add) => add.id), ...this._selected]);
    const adds = new Map<number, string[]>();
    for (const add of this._adds) adds.set(add.meld, [...(adds.get(add.meld) ?? []), ...this._cards([add.id])]);
    this.move({
      ...(this._taken !== null ? { take: true } : {}),
      melds: this._groups.map((group) => this._cards(group)),
      adds: [...adds].map(([meld, cards]) => ({ meld, cards })),
      discard: this._cards(this._selected)[0],
    });
  }

  // -- rendering --------------------------------------------------------------

  private _seats(): TemplateResult {
    const s = this.state;
    const turn = this.active ? s.order[s.turn] : -1;
    return html`<div class="seats">
      ${s.order.map(
        (seat: number) => html`<div class="seat ${seat === turn ? "on" : ""} ${s.left.includes(seat) ? "gone" : ""}">
          <span class="name">${this.seatName(seat)}</span>
          <span class="mini">${cardBack()}</span>
          <b title=${this.t("cards_n", { n: s.counts[seat] })}>${s.counts[seat]}</b>
          ${s.opened[seat] ? html`<span class="opened" title=${this.t("romi_opened")}>✓</span>` : nothing}
          ${s.deals > 1 ? html`<span class="muted">${this.t("points", { n: s.scores[seat] })}</span>` : nothing}
        </div>`,
      )}
    </div>`;
  }

  private _logLine(entry: LogEntry): TemplateResult {
    const name = this.seatName(entry.seat);
    if (entry.kind === "skipped") return html`<div>${this.t("romi_log_skipped", { name })}</div>`;
    const parts = [this.t("romi_log_discard", { name, card: cardName(entry.card!, this.t) })];
    if (entry.take) parts.push(this.t("romi_log_take", { card: cardName(entry.take, this.t) }));
    if (entry.melds) parts.push(this.t("romi_log_melds", { n: entry.melds }));
    if (entry.adds) parts.push(this.t("romi_log_adds", { n: entry.adds }));
    return html`<div>${parts.join(" · ")}</div>`;
  }

  private _result(): TemplateResult | typeof nothing {
    const s = this.state;
    if (!s.last || (this.active && s.log.length > s.order.length)) return nothing;
    const { deal, winner, at_once: atOnce, results } = s.last;
    const rows = [...results].sort((a, b) => s.scores[a.seat] - s.scores[b.seat]);
    return html`<div class="card result">
      <b>${winner === null ? this.t("romi_result_none", { n: deal }) : this.t("romi_result", { n: deal, name: this.seatName(winner) })}</b>
      ${atOnce ? html`<div class="muted">${this.t("romi_at_once")}</div>` : nothing}
      <table>
        ${s.deals > 1 ? html`<tr class="muted"><td></td><td></td><td>${this.t("romi_total")}</td></tr>` : nothing}
        ${rows.map(
          (row) => html`<tr>
            <td>${this.seatName(row.seat)} ${row.opened || row.seat === winner ? nothing : html`<span class="muted">(${this.t("romi_not_opened")})</span>`}</td>
            <td>+${row.points}</td>
            ${s.deals > 1 ? html`<td><b>${s.scores[row.seat]}</b></td>` : nothing}
          </tr>`,
        )}
      </table>
    </div>`;
  }

  private _stacks(): TemplateResult {
    const s = this.state;
    const drawing = this.myTurn && s.phase === "draw" && this._taken === null;
    return html`<div class="table">
      <button class="stack ${drawing ? "can" : ""}" ?disabled=${!drawing} @click=${() => this.move({ draw: true })}>
        ${cardBack()}${this.t("romi_stock", { n: s.stock })}
      </button>
      <button class="stack ${drawing && s.top ? "can" : ""}" ?disabled=${!drawing || !s.top} @click=${this._take}>
        ${s.top && this._taken === null ? cardFace(s.top, this.t) : html`<div class="blank"></div>`}
        ${this.t(s.top ? "romi_pile" : "romi_pile_empty")}
      </button>
    </div>`;
  }

  private _melds(): TemplateResult {
    const s = this.state;
    if (!s.melds.length) return html`<div class="note">${this.t("romi_table_empty")}</div>`;
    return html`<div class="melds ${s.melds.length > 5 ? "many" : ""}">
      ${s.melds.map((meld: { seat: number; cards: string[] }, index: number) => {
        const fits = this._fits(index);
        const cards = asMeld(this._longer(index))?.cards ?? meld.cards;
        return html`<button
          class="meld ${fits ? "can" : ""}"
          title=${this.seatName(meld.seat)}
          ?disabled=${!fits}
          @click=${() => this._add(index)}
        >
          ${cards.map((card) => html`<span class=${meld.cards.includes(card) ? "" : "added"}>${cardFace(card, this.t)}</span>`)}
        </button>`;
      })}
    </div>`;
  }

  private _staged(): TemplateResult | typeof nothing {
    if (!this._groups.length && !this._adds.length) return nothing;
    const values = { n: this._points(), min: this.state.opening };
    return html`<div class="staged">
      <div class="row">
        ${this._groups.length ? html`<b>${this.t(this._opened ? "romi_staged" : "romi_staged_opening", values)}</b>` : nothing}
        <button
          class="btn small"
          @click=${() => {
            this._groups = [];
            this._adds = [];
          }}
        >
          ↩ ${this.t("romi_undo")}
        </button>
      </div>
      <div class="melds">
        ${this._groups.map(
          (group) => html`<button
            class="meld"
            aria-label=${this.t("romi_undo")}
            @click=${() => (this._groups = this._groups.filter((other) => other !== group))}
          >
            ${asMeld(this._cards(group))!.cards.map((card) => html`<span>${cardFace(card, this.t)}</span>`)}
          </button>`,
        )}
      </div>
    </div>`;
  }

  private _hint(): string {
    const s = this.state;
    if (!this.myTurn) return this.t("romi_wait_hint");
    if (!this._playing) return this.t("romi_draw_hint");
    const problem = this._problem();
    if (problem) return problem;
    if (s.melds.some((_: unknown, index: number) => this._fits(index))) return this.t("romi_add_hint");
    const starter = !s.log.length && s.counts[this.seat!] === 15;
    return this.t(starter ? "romi_start_hint" : "romi_play_hint");
  }

  private _myCards(): TemplateResult {
    const hand = this._inHand();
    const meld = asMeld(this._cards(this._selected));
    const spare = hand.length > this._selected.length; // one card must stay to discard
    const single = this._selected.length === 1 ? this._cards(this._selected)[0] : null;
    const drawn = this.state.drawn ? this._items.filter((item) => item.card === this.state.drawn).pop()?.id : undefined;
    return html`<div class="mine">
      <div class="note">${this._hint()}</div>
      ${this._staged()}
      <div
        class="cards"
        @pointermove=${this._moveTo}
        @pointerup=${this._up}
        @pointercancel=${this._up}
      >
        ${repeat(
          hand,
          (item) => item.id,
          (item) => html`<button
            class="${this._selected.includes(item.id) ? "sel" : ""} ${item.id === this._dragging ? "drag" : ""} ${item.id === drawn || item.id === this._taken ? "new" : ""}"
            aria-pressed=${this._selected.includes(item.id) ? "true" : "false"}
            title=${this.t("romi_drag_hint")}
            @pointerdown=${(ev: PointerEvent) => this._down(ev, item.id)}
            @click=${() => this._click(item.id)}
          >
            ${cardFace(item.card, this.t)}
          </button>`,
        )}
      </div>
      <div class="row">
        <button class="btn ${meld && spare ? "primary" : ""}" ?disabled=${!meld || !spare} @click=${this._putDown}>
          ${meld ? this.t("romi_down", { n: meld.points }) : this.t("romi_down_empty")}
        </button>
        ${this._playing
          ? html`<button
              class="btn ${single && !this._problem() ? "primary" : ""}"
              ?disabled=${!single || this._problem() !== null}
              @click=${this._discard}
            >
              ${single ? this.t("romi_discard", { card: cardName(single, this.t) }) : this.t("romi_discard_empty")}
            </button>`
          : nothing}
        ${this._taken !== null
          ? html`<button class="btn" @click=${this._putBack}>${this.t("romi_take_back")}</button>`
          : nothing}
      </div>
      <div class="row">
        ${(["suit", "rank"] as const).map(
          (by) => html`<button class="btn small" @click=${() => this._sort(by)}>
            ⇅ ${this.t(`romi_by_${by}` as GameStringKey)}
          </button>`,
        )}
      </div>
    </div>`;
  }

  protected render(): TemplateResult {
    const s = this.state;
    return html`<div class="panel">
      ${s.deals > 1 ? html`<div class="note">${this.t("romi_deal", { n: s.deal, total: s.deals })}</div>` : nothing}
      ${this._seats()} ${this._result()}
      ${this.active ? this._stacks() : nothing}
      <div class="log">${(s.log as LogEntry[]).slice(-3).map((entry) => this._logLine(entry))}</div>
      ${this._melds()} ${this.seat !== null && this.active ? this._myCards() : nothing}
    </div>`;
  }

  static styles = [
    boardStyles,
    cardStyles,
    css`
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
    `,
  ];
}

customElements.define("family-chat-board-romi", RomiBoard);
