import { A as a, b as n, a as v } from "./panel-Cipa_SgM.js";
import { B as _, b } from "./common-CWCT6z1k.js";
const h = 1e3, p = ["#1c1c1e", "#e5484d", "#f76b15", "#ffc53d", "#30a46c", "#0a84ff", "#8e4ec6", "#8d5a3b", "#f472b6", "#ffffff"], d = p.length - 1, m = [6, 14, 32], g = 200, $ = 380;
function x(r, t, s) {
  r.lineCap = "round", r.lineJoin = "round";
  for (const e of t) {
    const i = e.p;
    if (!(i.length < 2)) {
      r.strokeStyle = p[e.c] ?? p[0], r.lineWidth = Math.max(1, e.w * s), r.beginPath(), r.moveTo(i[0] * s, i[1] * s), i.length === 2 && r.lineTo(i[0] * s + 0.01, i[1] * s);
      for (let o = 2; o < i.length; o += 2) r.lineTo(i[o] * s, i[o + 1] * s);
      r.stroke();
    }
  }
}
const u = class u extends _ {
  constructor() {
    super(...arguments), this.canEnd = !0, this._guess = "", this._own = "", this._color = 0, this._width = 1, this._tick = 0, this._pending = [], this._current = null, this._deadline = 0, this._deadlineOf = 0;
  }
  connectedCallback() {
    super.connectedCallback(), this._clockTimer = window.setInterval(() => this._tick += 1, 1e3);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), window.clearInterval(this._clockTimer), window.clearTimeout(this._flushTimer), this._resize?.disconnect(), this._resize = void 0;
  }
  get _drawer() {
    return this.active && this.state.phase === "draw" && this.seat === this.state.drawer;
  }
  willUpdate(t) {
    if (!t.has("state")) return;
    const s = this.state;
    s.deadline !== this._deadlineOf && (this._deadlineOf = s.deadline, this._deadline = Date.now() + (s.remaining ?? 0) * 1e3);
    const e = s.strokes ?? [];
    this._pending = this._pending.filter((i) => i.epoch === s.epoch && i.index >= e.length), (s.phase !== "draw" || !this.active) && (this._pending = [], this._current = null);
  }
  updated() {
    const t = this.renderRoot.querySelector("canvas");
    t && !this._resize && (this._resize = new ResizeObserver(() => this._redraw()), this._resize.observe(t)), this._redraw();
  }
  /** The pieces shown now: the drawing, or the previous one between turns. */
  _shown() {
    const t = this.state;
    return t.phase === "draw" && !t.result ? [...t.strokes ?? [], ...this._pending.map((s) => s.piece)] : t.last?.strokes ?? [];
  }
  _redraw() {
    const t = this.renderRoot.querySelector("canvas");
    if (!t) return;
    const s = window.devicePixelRatio || 1, e = Math.round(t.clientWidth * s);
    if (!e) return;
    t.width !== e && (t.width = e, t.height = e);
    const i = t.getContext("2d");
    if (!i) return;
    i.fillStyle = "#ffffff", i.fillRect(0, 0, e, e);
    const o = e / h;
    x(i, this._shown(), o);
    const c = this._current;
    c && x(i, [{ c: c.c, w: c.w, p: c.p.slice(Math.max(0, c.sent - 2)) }], o);
  }
  // -- drawing -------------------------------------------------------------
  _point(t, s) {
    const e = Math.round((t.clientX - s.left) / s.width * h), i = Math.round((t.clientY - s.top) / s.height * h);
    return [Math.min(h, Math.max(0, e)), Math.min(h, Math.max(0, i))];
  }
  _down(t) {
    if (!this._drawer || t.pointerType === "mouse" && t.button !== 0) return;
    t.preventDefault(), t.currentTarget.setPointerCapture(t.pointerId), this._flush();
    const [s, e] = this._point(t, t.currentTarget.getBoundingClientRect());
    this._current = { c: this._color, w: m[this._width] * (this._color === d ? 2 : 1), p: [s, e], sent: 0 }, this._redraw(), this._flushTimer = window.setTimeout(() => this._tickFlush(), g);
  }
  _moveTo(t) {
    const s = this._current;
    if (!s) return;
    const e = t.currentTarget.getBoundingClientRect(), i = typeof t.getCoalescedEvents == "function" ? t.getCoalescedEvents() : [];
    for (const o of i.length ? i : [t]) {
      const [c, w] = this._point(o, e), l = s.p;
      Math.abs(l[l.length - 2] - c) + Math.abs(l[l.length - 1] - w) < 4 || l.push(c, w);
    }
    s.p.length - s.sent >= $ && this._flush(), this._redraw();
  }
  _up() {
    this._current && (window.clearTimeout(this._flushTimer), this._flush(), this._current = null, this._redraw());
  }
  _tickFlush() {
    this._current && (this._flush(), this._flushTimer = window.setTimeout(() => this._tickFlush(), g));
  }
  /** Send what is new of the current stroke as one piece. */
  _flush() {
    const t = this._current;
    if (!t || t.p.length <= t.sent) return;
    const s = Math.max(0, t.sent - 2), e = { c: t.c, w: t.w, p: t.p.slice(s), n: t.sent === 0 };
    t.sent = t.p.length;
    const i = this.state.strokes ?? [];
    this._pending.push({ epoch: this.state.epoch, index: i.length + this._pending.length, piece: e }), this.move({ stroke: e, e: this.state.epoch });
  }
  // -- render --------------------------------------------------------------
  _timer() {
    const t = this.state;
    if (!this.active || !t.deadline) return a;
    this._tick;
    const s = Math.max(0, Math.ceil((this._deadline - Date.now()) / 1e3)), e = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    return n`<span class="timer ${s <= 10 ? "low" : ""}">⏱ ${e}</span>`;
  }
  _pattern() {
    const t = this.state;
    if (t.phase !== "draw") return a;
    if (t.word && this.seat === t.drawer)
      return n`<div class="word">${this.t("draw_you_draw", { word: t.word })}</div>`;
    if (t.word) return n`<div class="word found">${this.t("draw_you_found", { word: t.word })}</div>`;
    const s = t.pattern ?? [], e = s.filter((i) => i === null || /[\p{L}\p{N}]/u.test(i)).length;
    return n`<div class="pattern" aria-label=${this.t("draw_letters", { n: e })}>
      ${s.map((i) => i === " " ? n`<span class="gap"></span>` : n`<span class="slot">${i ?? ""}</span>`)}
      <span class="muted small count">${e}</span>
    </div>`;
  }
  _pick() {
    const t = this.state;
    if (this.seat !== t.drawer)
      return n`<div class="note">${this.t("draw_picking", { name: this.seatName(t.drawer) })}</div>`;
    const s = this._own.trim();
    return n`<div class="card pick">
      <div class="muted small">${this.t("draw_pick")}</div>
      <div class="choices">
        ${(t.choices ?? []).map(
      (e, i) => n`<button class="btn choice" @click=${() => this.move({ pick: i })}>${e}</button>`
    )}
      </div>
      <div class="own">
        <input
          type="text"
          maxlength="30"
          autocomplete="off"
          .value=${this._own}
          placeholder=${this.t("draw_own")}
          @input=${(e) => this._own = e.target.value}
          @keydown=${(e) => e.key === "Enter" && s && this.move({ word: s })}
        />
        <button class="btn primary" ?disabled=${!s} @click=${() => this.move({ word: s })}>${this.t("draw_go")}</button>
      </div>
    </div>`;
  }
  _tools() {
    const t = this._pending.length > 0 || this._current !== null;
    return n`<div class="tools">
      <div class="colors">
        ${p.map(
      (s, e) => n`<button
            class="color ${e === this._color ? "on" : ""} ${e === d ? "eraser" : ""}"
            style="--c:${s}"
            aria-label=${e === d ? "eraser" : s}
            @click=${() => this._color = e}
          >
            ${e === d ? "⌫" : ""}
          </button>`
    )}
      </div>
      <div class="row">
        ${m.map(
      (s, e) => n`<button
            class="size ${e === this._width ? "on" : ""}"
            aria-label=${String(s)}
            @click=${() => this._width = e}
          >
            <span style="width:${4 + e * 6}px;height:${4 + e * 6}px"></span>
          </button>`
    )}
        <span class="spacer"></span>
        <button class="btn" ?disabled=${t || !this.state.strokes?.length} @click=${() => this.move({ undo: !0 })}>
          ${this.t("draw_undo")}
        </button>
        <button class="btn" ?disabled=${t || !this.state.strokes?.length} @click=${() => this.move({ clear: !0 })}>
          ${this.t("draw_clear")}
        </button>
        ${this.canEnd ? n`<button
              class="btn"
              @click=${() => {
      window.confirm(this.t("confirm_draw_end")) && this.move({ end: !0 });
    }}
            >
              ${this.t("draw_end")}
            </button>` : a}
      </div>
    </div>`;
  }
  _sendGuess() {
    const t = this._guess.trim();
    t && (this._guess = "", this.move({ guess: t }));
  }
  _guessBox() {
    const t = this.state;
    return !this.active || t.phase !== "draw" || this.seat === null || this.seat === t.drawer || t.word ? a : t.left.includes(this.seat) ? a : n`<form class="guess" @submit=${(s) => s.preventDefault()}>
      <input
        type="text"
        maxlength="60"
        autocomplete="off"
        enterkeyhint="send"
        .value=${this._guess}
        placeholder=${this.t("draw_guess_placeholder")}
        @input=${(s) => this._guess = s.target.value}
        @keydown=${(s) => s.key === "Enter" && this._sendGuess()}
      />
      <button class="btn primary" type="button" @click=${() => this._sendGuess()}>${this.t("guess")}</button>
    </form>`;
  }
  _guesses() {
    const t = this.state.guesses ?? [];
    return this.state.phase !== "draw" || !t.length ? a : n`<ol class="guesses">
      ${t.slice(-12).reverse().map(
      (s) => s.ok ? n`<li class="ok">${this.t("draw_found", { name: this.seatName(s.seat) })}</li>` : n`<li class=${s.close ? "close" : ""}>
                <span class="who">${this.seatName(s.seat)}:</span>
                ${s.close ? this.t("draw_close", { text: s.text ?? "" }) : s.text}
              </li>`
    )}
    </ol>`;
  }
  _last() {
    const t = this.state.last;
    if (!t || this.state.phase === "draw") return a;
    const s = t.solved ?? [];
    return n`<div class="last">
      <b>${this.t("draw_was", { word: t.word })}</b>
      <span class="muted small">
        ${this.t("draw_by", { name: this.seatName(t.drawer) })} ·
        ${s.length ? this.t("got_it", { names: s.map((e) => this.seatName(e)).join(", ") }) : this.t("not_solved")}
      </span>
    </div>`;
  }
  render() {
    const t = this.state, s = t.phase === "draw" || t.last && t.last.strokes?.length;
    return n`<div class="panel">
      ${t.result ? a : n`<div class="top">
            <span class="muted small">${this.t("draw_round", { n: t.round, total: t.rounds })}</span>
            ${t.phase === "draw" ? n`<span class="small">${this.t("draw_drawing", { name: this.seatName(t.drawer) })}</span>` : a}
            ${this._timer()}
          </div>`}
      ${this._pattern()} ${this._last()} ${this.active && t.phase === "pick" ? this._pick() : a}
      ${s ? n`<canvas
            class=${this._drawer ? "mine" : ""}
            @pointerdown=${this._down}
            @pointermove=${this._moveTo}
            @pointerup=${this._up}
            @pointercancel=${this._up}
          ></canvas>` : a}
      ${this._drawer ? this._tools() : a} ${this._guessBox()} ${this._guesses()}
      ${this.scoreboard(t.scores, t.left)}
    </div>`;
  }
};
u.properties = {
  ..._.properties,
  _guess: { state: !0 },
  _own: { state: !0 },
  _color: { state: !0 },
  _width: { state: !0 },
  _tick: { state: !0 }
}, u.styles = [
  b,
  v`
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
    `
];
let f = u;
customElements.get("family-chat-board-sketch") || customElements.define("family-chat-board-sketch", f);
export {
  f as DrawBoard
};
