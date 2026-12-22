import { css, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { BoardElement, boardStyles } from "./common";

/** A piece of a stroke, as the server keeps it. Coordinates are 0..1000. */
interface Piece {
  c: number;
  w: number;
  p: number[];
  n?: boolean;
}

interface Guess {
  seat: number;
  text?: string;
  close?: boolean;
  ok?: boolean;
}

/** A piece sent to the server and not yet in its state. */
interface Pending {
  epoch: number;
  index: number;
  piece: Piece;
}

/** The stroke being drawn now. */
interface Current {
  c: number;
  w: number;
  p: number[];
  /** How many numbers of ``p`` have been sent. */
  sent: number;
}

const SIZE = 1000;
// The last colour is white: the eraser.
const PALETTE = ["#1c1c1e", "#e5484d", "#f76b15", "#ffc53d", "#30a46c", "#0a84ff", "#8e4ec6", "#8d5a3b", "#f472b6", "#ffffff"];
const ERASER = PALETTE.length - 1;
const WIDTHS = [6, 14, 32];
const FLUSH_MS = 200;
const MAX_PIECE = 380;

/** Paint pieces of strokes on a canvas whose size is in device pixels. */
function paint(ctx: CanvasRenderingContext2D, pieces: Piece[], scale: number): void {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const piece of pieces) {
    const p = piece.p;
    if (p.length < 2) continue;
    ctx.strokeStyle = PALETTE[piece.c] ?? PALETTE[0];
    ctx.lineWidth = Math.max(1, piece.w * scale);
    ctx.beginPath();
    ctx.moveTo(p[0] * scale, p[1] * scale);
    if (p.length === 2) ctx.lineTo(p[0] * scale + 0.01, p[1] * scale);
    for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i] * scale, p[i + 1] * scale);
    ctx.stroke();
  }
}

/** The board of draw and guess; Say it, draw it, act it! reuses its canvas and tools. */
export class DrawBoard extends BoardElement {
  static properties = {
    ...BoardElement.properties,
    _guess: { state: true },
    _own: { state: true },
    _color: { state: true },
    _width: { state: true },
    _tick: { state: true },
  };
  /** Whether the drawer may end the drawing early. */
  protected canEnd = true;
  protected _guess = "";
  protected _own = "";
  protected _color = 0;
  protected _width = 1;
  protected _tick = 0;
  protected _pending: Pending[] = [];
  protected _current: Current | null = null;
  protected _flushTimer: number | undefined;
  protected _clockTimer: number | undefined;
  protected _deadline = 0;
  protected _deadlineOf = 0;
  protected _resize?: ResizeObserver;

  connectedCallback(): void {
    super.connectedCallback();
    this._clockTimer = window.setInterval(() => (this._tick += 1), 1000);
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    window.clearInterval(this._clockTimer);
    window.clearTimeout(this._flushTimer);
    this._resize?.disconnect();
    this._resize = undefined;
  }

  protected get _drawer(): boolean {
    return this.active && this.state.phase === "draw" && this.seat === this.state.drawer;
  }

  protected willUpdate(changed: PropertyValues): void {
    if (!changed.has("state")) return;
    const s = this.state;
    // The server's clock may differ from ours: count down from what is left.
    if (s.deadline !== this._deadlineOf) {
      this._deadlineOf = s.deadline;
      this._deadline = Date.now() + (s.remaining ?? 0) * 1000;
    }
    const strokes: Piece[] = s.strokes ?? [];
    this._pending = this._pending.filter((item) => item.epoch === s.epoch && item.index >= strokes.length);
    if (s.phase !== "draw" || !this.active) {
      this._pending = [];
      this._current = null;
    }
  }

  protected updated(): void {
    const canvas = this.renderRoot.querySelector("canvas");
    if (canvas && !this._resize) {
      this._resize = new ResizeObserver(() => this._redraw());
      this._resize.observe(canvas);
    }
    this._redraw();
  }

  /** The pieces shown now: the drawing, or the previous one between turns. */
  protected _shown(): Piece[] {
    const s = this.state;
    if (s.phase === "draw" && !s.result) {
      return [...(s.strokes ?? []), ...this._pending.map((item) => item.piece)];
    }
    return s.last?.strokes ?? [];
  }

  protected _redraw(): void {
    const canvas = this.renderRoot.querySelector("canvas");
    if (!canvas) return;
    const ratio = window.devicePixelRatio || 1;
    const px = Math.round(canvas.clientWidth * ratio);
    if (!px) return;
    if (canvas.width !== px) {
      canvas.width = px;
      canvas.height = px;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, px, px);
    const scale = px / SIZE;
    paint(ctx, this._shown(), scale);
    const current = this._current;
    if (current) paint(ctx, [{ c: current.c, w: current.w, p: current.p.slice(Math.max(0, current.sent - 2)) }], scale);
  }

  // -- drawing -------------------------------------------------------------

  protected _point(ev: PointerEvent, rect: DOMRect): [number, number] {
    const x = Math.round(((ev.clientX - rect.left) / rect.width) * SIZE);
    const y = Math.round(((ev.clientY - rect.top) / rect.height) * SIZE);
    return [Math.min(SIZE, Math.max(0, x)), Math.min(SIZE, Math.max(0, y))];
  }

  protected _down(ev: PointerEvent): void {
    if (!this._drawer || (ev.pointerType === "mouse" && ev.button !== 0)) return;
    ev.preventDefault();
    (ev.currentTarget as HTMLCanvasElement).setPointerCapture(ev.pointerId);
    this._flush();
    const [x, y] = this._point(ev, (ev.currentTarget as HTMLCanvasElement).getBoundingClientRect());
    this._current = { c: this._color, w: WIDTHS[this._width] * (this._color === ERASER ? 2 : 1), p: [x, y], sent: 0 };
    this._redraw();
    this._flushTimer = window.setTimeout(() => this._tickFlush(), FLUSH_MS);
  }

  protected _moveTo(ev: PointerEvent): void {
    const current = this._current;
    if (!current) return;
    const rect = (ev.currentTarget as HTMLCanvasElement).getBoundingClientRect();
    const events = typeof ev.getCoalescedEvents === "function" ? ev.getCoalescedEvents() : [];
    for (const item of events.length ? events : [ev]) {
      const [x, y] = this._point(item, rect);
      const p = current.p;
      if (Math.abs(p[p.length - 2] - x) + Math.abs(p[p.length - 1] - y) < 4) continue;
      p.push(x, y);
    }
    if (current.p.length - current.sent >= MAX_PIECE) this._flush();
    this._redraw();
  }

  protected _up(): void {
    if (!this._current) return;
    window.clearTimeout(this._flushTimer);
    this._flush();
    this._current = null;
    this._redraw();
  }

  protected _tickFlush(): void {
    if (!this._current) return;
    this._flush();
    this._flushTimer = window.setTimeout(() => this._tickFlush(), FLUSH_MS);
  }

  /** Send what is new of the current stroke as one piece. */
  protected _flush(): void {
    const current = this._current;
    if (!current || current.p.length <= current.sent) return;
    // A later piece starts at the end of the one before, so the line has no gap.
    const start = Math.max(0, current.sent - 2);
    const piece: Piece = { c: current.c, w: current.w, p: current.p.slice(start), n: current.sent === 0 };
    current.sent = current.p.length;
    const strokes: Piece[] = this.state.strokes ?? [];
    this._pending.push({ epoch: this.state.epoch, index: strokes.length + this._pending.length, piece });
    this.move({ stroke: piece, e: this.state.epoch });
  }

  // -- render --------------------------------------------------------------

  protected _timer(): TemplateResult | typeof nothing {
    const s = this.state;
    if (!this.active || !s.deadline) return nothing;
    void this._tick;
    const left = Math.max(0, Math.ceil((this._deadline - Date.now()) / 1000));
    const text = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
    return html`<span class="timer ${left <= 10 ? "low" : ""}">⏱ ${text}</span>`;
  }

  protected _pattern(): TemplateResult | typeof nothing {
    const s = this.state;
    if (s.phase !== "draw") return nothing;
    if (s.word && this.seat === s.drawer) {
      return html`<div class="word">${this.t("draw_you_draw", { word: s.word })}</div>`;
    }
    if (s.word) return html`<div class="word found">${this.t("draw_you_found", { word: s.word })}</div>`;
    const pattern: (string | null)[] = s.pattern ?? [];
    const letters = pattern.filter((ch) => ch === null || /[\p{L}\p{N}]/u.test(ch)).length;
    return html`<div class="pattern" aria-label=${this.t("draw_letters", { n: letters })}>
      ${pattern.map((ch) => (ch === " " ? html`<span class="gap"></span>` : html`<span class="slot">${ch ?? ""}</span>`))}
      <span class="muted small count">${letters}</span>
    </div>`;
  }

  protected _pick(): TemplateResult {
    const s = this.state;
    if (this.seat !== s.drawer) {
      return html`<div class="note">${this.t("draw_picking", { name: this.seatName(s.drawer) })}</div>`;
    }
    const own = this._own.trim();
    return html`<div class="card pick">
      <div class="muted small">${this.t("draw_pick")}</div>
      <div class="choices">
        ${(s.choices ?? []).map(
          (word: string, index: number) =>
            html`<button class="btn choice" @click=${() => this.move({ pick: index })}>${word}</button>`,
        )}
      </div>
      <div class="own">
        <input
          type="text"
          maxlength="30"
          autocomplete="off"
          .value=${this._own}
          placeholder=${this.t("draw_own")}
          @input=${(ev: Event) => (this._own = (ev.target as HTMLInputElement).value)}
          @keydown=${(ev: KeyboardEvent) => ev.key === "Enter" && own && this.move({ word: own })}
        />
        <button class="btn primary" ?disabled=${!own} @click=${() => this.move({ word: own })}>${this.t("draw_go")}</button>
      </div>
    </div>`;
  }

  protected _tools(): TemplateResult {
    const busy = this._pending.length > 0 || this._current !== null;
    return html`<div class="tools">
      <div class="colors">
        ${PALETTE.map(
          (color, index) => html`<button
            class="color ${index === this._color ? "on" : ""} ${index === ERASER ? "eraser" : ""}"
            style="--c:${color}"
            aria-label=${index === ERASER ? "eraser" : color}
            @click=${() => (this._color = index)}
          >
            ${index === ERASER ? "⌫" : ""}
          </button>`,
        )}
      </div>
      <div class="row">
        ${WIDTHS.map(
          (width, index) => html`<button
            class="size ${index === this._width ? "on" : ""}"
            aria-label=${String(width)}
            @click=${() => (this._width = index)}
          >
            <span style="width:${4 + index * 6}px;height:${4 + index * 6}px"></span>
          </button>`,
        )}
        <span class="spacer"></span>
        <button class="btn" ?disabled=${busy || !this.state.strokes?.length} @click=${() => this.move({ undo: true })}>
          ${this.t("draw_undo")}
        </button>
        <button class="btn" ?disabled=${busy || !this.state.strokes?.length} @click=${() => this.move({ clear: true })}>
          ${this.t("draw_clear")}
        </button>
        ${this.canEnd
          ? html`<button
              class="btn"
              @click=${() => {
                if (window.confirm(this.t("confirm_draw_end"))) this.move({ end: true });
              }}
            >
              ${this.t("draw_end")}
            </button>`
          : nothing}
      </div>
    </div>`;
  }

  protected _sendGuess(): void {
    const text = this._guess.trim();
    if (!text) return;
    this._guess = "";
    this.move({ guess: text });
  }

  protected _guessBox(): TemplateResult | typeof nothing {
    const s = this.state;
    if (!this.active || s.phase !== "draw" || this.seat === null || this.seat === s.drawer || s.word) return nothing;
    if (s.left.includes(this.seat)) return nothing;
    return html`<form class="guess" @submit=${(ev: Event) => ev.preventDefault()}>
      <input
        type="text"
        maxlength="60"
        autocomplete="off"
        enterkeyhint="send"
        .value=${this._guess}
        placeholder=${this.t("draw_guess_placeholder")}
        @input=${(ev: Event) => (this._guess = (ev.target as HTMLInputElement).value)}
        @keydown=${(ev: KeyboardEvent) => ev.key === "Enter" && this._sendGuess()}
      />
      <button class="btn primary" type="button" @click=${() => this._sendGuess()}>${this.t("guess")}</button>
    </form>`;
  }

  protected _guesses(): TemplateResult | typeof nothing {
    const guesses: Guess[] = this.state.guesses ?? [];
    if (this.state.phase !== "draw" || !guesses.length) return nothing;
    return html`<ol class="guesses">
      ${guesses
        .slice(-12)
        .reverse()
        .map((guess) =>
          guess.ok
            ? html`<li class="ok">${this.t("draw_found", { name: this.seatName(guess.seat) })}</li>`
            : html`<li class=${guess.close ? "close" : ""}>
                <span class="who">${this.seatName(guess.seat)}:</span>
                ${guess.close ? this.t("draw_close", { text: guess.text ?? "" }) : guess.text}
              </li>`,
        )}
    </ol>`;
  }

  protected _last(): TemplateResult | typeof nothing {
    const last = this.state.last;
    if (!last || this.state.phase === "draw") return nothing;
    const found: number[] = last.solved ?? [];
    return html`<div class="last">
      <b>${this.t("draw_was", { word: last.word })}</b>
      <span class="muted small">
        ${this.t("draw_by", { name: this.seatName(last.drawer) })} ·
        ${found.length ? this.t("got_it", { names: found.map((seat) => this.seatName(seat)).join(", ") }) : this.t("not_solved")}
      </span>
    </div>`;
  }

  protected render(): TemplateResult {
    const s = this.state;
    const showCanvas = s.phase === "draw" || (s.last && s.last.strokes?.length);
    return html`<div class="panel">
      ${s.result
        ? nothing
        : html`<div class="top">
            <span class="muted small">${this.t("draw_round", { n: s.round, total: s.rounds })}</span>
            ${s.phase === "draw" ? html`<span class="small">${this.t("draw_drawing", { name: this.seatName(s.drawer) })}</span>` : nothing}
            ${this._timer()}
          </div>`}
      ${this._pattern()} ${this._last()} ${this.active && s.phase === "pick" ? this._pick() : nothing}
      ${showCanvas
        ? html`<canvas
            class=${this._drawer ? "mine" : ""}
            @pointerdown=${this._down}
            @pointermove=${this._moveTo}
            @pointerup=${this._up}
            @pointercancel=${this._up}
          ></canvas>`
        : nothing}
      ${this._drawer ? this._tools() : nothing} ${this._guessBox()} ${this._guesses()}
      ${this.scoreboard(s.scores, s.left)}
    </div>`;
  }

  static styles = [
    boardStyles,
    css`
      .small {
        font-size: 13px;
      }
      .top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 6px;
      }
      .timer {
        font-variant-numeric: tabular-nums;
        font-weight: 600;
      }
      .timer.low {
        color: var(--fc-danger, #e5484d);
      }
      .word {
        text-align: center;
        font-size: 18px;
        font-weight: 600;
        margin: 4px 0 8px;
      }
      .word.found {
        color: var(--fc-accent);
      }
      .pattern {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        align-items: flex-end;
        gap: 4px;
        margin: 4px 0 8px;
      }
      .slot {
        display: inline-flex;
        justify-content: center;
        width: 18px;
        height: 24px;
        border-bottom: 2px solid var(--fc-text);
        font-weight: 700;
        font-size: 17px;
        text-transform: uppercase;
      }
      .gap {
        width: 12px;
      }
      .count {
        margin-left: 6px;
      }
      canvas {
        display: block;
        width: 100%;
        max-width: min(480px, calc(100dvh - 300px));
        min-width: 220px;
        aspect-ratio: 1;
        margin: 0 auto;
        border-radius: 10px;
        border: 1px solid var(--fc-divider);
        background: #fff;
        touch-action: none;
      }
      canvas.mine {
        cursor: crosshair;
      }
      .tools {
        max-width: 480px;
        margin: 8px auto 0;
      }
      .colors {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 6px;
      }
      .color {
        width: 30px;
        height: 30px;
        border-radius: 50%;
        background: var(--c);
        border: 2px solid var(--fc-divider);
        color: #555;
        font-size: 14px;
      }
      .color.on {
        outline: 3px solid var(--fc-accent);
        outline-offset: 1px;
      }
      .row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        margin-top: 8px;
      }
      .size {
        width: 34px;
        height: 34px;
        border-radius: 50%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: var(--fc-surface);
      }
      .size span {
        display: block;
        border-radius: 50%;
        background: var(--fc-text);
      }
      .size.on {
        outline: 3px solid var(--fc-accent);
      }
      .spacer {
        flex: 1;
      }
      .row .btn {
        padding: 7px 12px;
      }
      .btn[disabled] {
        opacity: 0.5;
        cursor: default;
      }
      .pick .choices {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin: 8px 0;
      }
      .choice {
        background: var(--fc-bg);
        font-size: 16px;
      }
      .own {
        display: flex;
        gap: 8px;
      }
      .own .btn {
        white-space: nowrap;
      }
      .last {
        text-align: center;
        margin: 4px 0 8px;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .guess {
        display: flex;
        gap: 8px;
        max-width: 480px;
        margin: 10px auto 0;
      }
      .guesses {
        list-style: none;
        padding: 0;
        max-width: 480px;
        margin: 8px auto 0;
        font-size: 14px;
      }
      .guesses li {
        padding: 4px 2px;
        border-bottom: 1px solid var(--fc-divider);
        overflow-wrap: anywhere;
      }
      .guesses .who {
        color: var(--fc-muted);
      }
      .guesses .ok {
        color: var(--fc-accent);
        font-weight: 600;
      }
      .guesses .close {
        color: #c27c0e;
        font-weight: 600;
      }
    `,
  ];
}

if (!customElements.get("family-chat-board-sketch")) customElements.define("family-chat-board-sketch", DrawBoard);
