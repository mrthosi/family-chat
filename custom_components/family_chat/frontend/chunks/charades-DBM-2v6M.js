import { b as e, A as a, a as u } from "./panel-DeqcriAZ.js";
import { DrawBoard as c } from "./sketch-QzrGXnqC.js";
const h = { say: "💬", draw: "🎨", act: "🎭" }, p = ["team_a", "team_b"], l = class l extends c {
  constructor() {
    super(...arguments), this.canEnd = !1, this._clue = "";
  }
  get _drawer() {
    const t = this.state;
    return this.active && t.phase === "play" && t.how === "draw" && this.seat === t.explainer;
  }
  willUpdate(t) {
    if (!t.has("state")) return;
    const s = this.state;
    s.deadline !== this._deadlineOf && (this._deadlineOf = s.deadline, this._deadline = Date.now() + (s.remaining ?? 0) * 1e3);
    const i = s.strokes ?? [];
    this._pending = this._pending.filter((r) => r.epoch === s.epoch && r.index >= i.length), (s.phase !== "play" || s.how !== "draw" || !this.active) && (this._pending = [], this._current = null);
  }
  _shown() {
    const t = this.state;
    return t.phase !== "play" || t.how !== "draw" || t.result ? [] : [...t.strokes ?? [], ...this._pending.map((s) => s.piece)];
  }
  _team(t) {
    const s = this.state.teams;
    return s ? s[0].includes(t) ? 0 : 1 : null;
  }
  _way(t) {
    return `${h[t] ?? ""} ${this.t(`charades_${t}`)}`;
  }
  _sendClue() {
    const t = this._clue.trim();
    t && (this._clue = "", this.move({ say: t }));
  }
  _input(t, s, i, r, o) {
    return e`<form class="guess" @submit=${(n) => n.preventDefault()}>
      <input
        type="text"
        maxlength="200"
        autocomplete="off"
        enterkeyhint="send"
        .value=${t}
        placeholder=${s}
        @input=${(n) => i(n.target.value)}
        @keydown=${(n) => n.key === "Enter" && r()}
      />
      <button class="btn primary" type="button" @click=${r}>${o}</button>
    </form>`;
  }
  _scores() {
    const t = this.state;
    if (!t.teams) return this.scoreboard(t.scores, t.left);
    const s = t.teams, i = t.left;
    return e`<div class="teams">
      ${s.map(
      (r, o) => e`<div class="team t${o} ${this.seat !== null && r.includes(this.seat) ? "mine" : ""}">
          <div class="team-head">
            <span>${this.t(p[o])}</span><b>${this.t("points", { n: t.team_scores[o] })}</b>
          </div>
          <div class="members">
            ${r.map(
        (n) => e`<span class=${i.includes(n) ? "gone" : ""}>${this.seatName(n)}</span>`
      )}
          </div>
        </div>`
    )}
    </div>`;
  }
  _card() {
    const t = this.state, s = t.card;
    if (t.phase !== "play") return a;
    if (!s)
      return this.seat === null ? a : e`<div class="note">${this.t(t.how === "act" ? "charades_guess_aloud" : "charades_guess_it")}</div>`;
    const i = this.seat === t.explainer;
    return e`<div class="card secret">
      ${i ? a : e`<div class="muted small">${this.t("charades_watch")}</div>`}
      <div class="word big">${s.w}</div>
      ${t.how === "say" ? e`<div class="taboo">
            <span class="muted small">${this.t("charades_forbidden")}</span>
            ${s.t.map((r) => e`<span class="chip">${r}</span>`)}
          </div>` : a}
    </div>`;
  }
  _actions() {
    const t = this.state;
    return !this.active || t.phase !== "play" || this.seat !== t.explainer ? a : e`${t.how === "say" ? this._input(this._clue, this.t("charades_clue"), (s) => this._clue = s, () => this._sendClue(), this.t("charades_send")) : a}
      <div class="buttons">
        ${t.how === "act" ? e`<button class="btn primary big-btn" @click=${() => this.move({ got: !0 })}>
              ✓ ${this.t("charades_got")}
            </button>` : a}
        <button class="btn" @click=${() => this.move({ pass: !0 })}>⏭ ${this.t("charades_pass")}</button>
      </div>`;
  }
  _guessing() {
    const t = this.state;
    if (!this.active || t.phase !== "play" || t.how === "act" || this.seat === null || this.seat === t.explainer)
      return a;
    if (t.left.includes(this.seat)) return a;
    const s = this._team(t.explainer);
    return s !== null && this._team(this.seat) !== s ? a : this._input(this._guess, this.t("draw_guess_placeholder"), (i) => this._guess = i, () => this._sendGuess(), this.t("guess"));
  }
  _log() {
    const t = this.state.log ?? [];
    if (this.state.phase !== "play" || !t.length) return a;
    const s = this.state.explainer;
    return e`<ol class="guesses">
      ${t.slice(-14).reverse().map((i) => {
      if (i.word !== void 0)
        return i.taboo ? e`<li class="bad">🚫 ${this.t("charades_taboo", { word: i.word })}</li>` : i.pass ? e`<li class="muted">⏭ ${this.t("charades_passed", { word: i.word })}</li>` : e`<li class="ok">
              ✓ ${i.word}${typeof i.by == "number" ? ` · ${this.seatName(i.by)}` : ""}
            </li>`;
      const r = i.seat === s;
      return e`<li class=${r ? "clue" : ""}>
            <span class="who">${this.seatName(i.seat ?? 0)}:</span> ${i.text}
          </li>`;
    })}
    </ol>`;
  }
  _ready() {
    const t = this.state;
    if (!this.active || t.phase !== "ready") return a;
    const s = this._team(t.explainer), i = s === null ? this.seatName(t.explainer) : `${this.seatName(t.explainer)} (${this.t(p[s])})`, r = t.history?.[t.history.length - 1];
    return e`${r ? e`<div class="last">
            <b>${this.t("charades_last", { name: this.seatName(r.seat), n: r.found.length })}</b>
            ${r.found.length ? e`<span class="small">✓ ${r.found.join(", ")}</span>` : a}
            ${r.missed.length ? e`<span class="muted small">✗ ${r.missed.join(", ")}</span>` : a}
          </div>` : a}
      <div class="card center">
        <div class="way">${this._way(t.how)}</div>
        <div>${this.t("charades_next", { name: i, n: t.turn_time })}</div>
        ${this.seat === t.explainer ? e`<div class="muted small">${this.t(`charades_hint_${t.how}`)}</div>
              <button class="btn primary big-btn" @click=${() => this.move({ start: !0 })}>
                ▶ ${this.t("charades_start")}
              </button>` : a}
      </div>`;
  }
  _results() {
    const t = this.state.history ?? [];
    return e`<div class="history">
      ${t.map(
      (s) => e`<div class="turn">
          <b>${h[s.how] ?? ""} ${this.seatName(s.seat)}: ${this.t("points", { n: s.found.length })}</b>
          ${s.found.length ? e`<div class="small">✓ ${s.found.join(", ")}</div>` : a}
        </div>`
    )}
    </div>`;
  }
  render() {
    const t = this.state, s = this.active && t.phase === "play";
    return e`<div class="panel">
      ${this.active ? e`<div class="top">
            <span class="muted small">${this.t("charades_turn", { n: t.turn_no, total: t.turn_count })}</span>
            ${s ? e`<span class="small">${this._way(t.how)} · ${this.seatName(t.explainer)}</span>` : a}
            ${s ? this._timer() : a}
          </div>` : a}
      ${this._ready()} ${s ? this._card() : a}
      ${s && t.how === "draw" ? e`<canvas
            class=${this._drawer ? "mine" : ""}
            @pointerdown=${this._down}
            @pointermove=${this._moveTo}
            @pointerup=${this._up}
            @pointercancel=${this._up}
          ></canvas>` : a}
      ${this._drawer ? this._tools() : a} ${this._actions()} ${this._guessing()} ${this._log()}
      ${this._scores()} ${this.active ? a : this._results()}
    </div>`;
  }
};
l.properties = { ...c.properties, _clue: { state: !0 } }, l.styles = [
  ...c.styles,
  u`
      .center {
        text-align: center;
      }
      .note {
        text-align: center;
        margin: 8px 0;
        color: var(--fc-muted);
      }
      .secret {
        text-align: center;
        border: 2px dashed var(--fc-accent);
        margin-bottom: 8px;
      }
      .word.big {
        font-size: 24px;
        margin: 4px 0;
      }
      .taboo {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        align-items: center;
        gap: 6px;
        margin-top: 6px;
      }
      .chip {
        padding: 3px 10px;
        border-radius: 12px;
        background: color-mix(in srgb, var(--fc-danger, #e5484d) 22%, var(--fc-surface));
        font-size: 14px;
      }
      .buttons {
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 8px;
        margin-top: 10px;
      }
      .big-btn {
        font-size: 18px;
        padding: 12px 22px;
      }
      .card .big-btn {
        margin-top: 10px;
      }
      .way {
        font-size: 20px;
        font-weight: 600;
        margin-bottom: 4px;
      }
      .guesses .clue {
        font-weight: 600;
      }
      .guesses .bad {
        color: var(--fc-danger, #e5484d);
        font-weight: 600;
      }
      .teams {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
        margin-top: 12px;
      }
      .team {
        border-radius: 12px;
        padding: 8px 10px;
        background: var(--fc-surface);
        border: 2px solid transparent;
      }
      .team.t0 {
        border-left: 6px solid var(--p1);
      }
      .team.t1 {
        border-left: 6px solid var(--p0);
      }
      .team.mine {
        border-top-color: var(--fc-divider);
        border-right-color: var(--fc-divider);
        border-bottom-color: var(--fc-divider);
      }
      .team-head {
        display: flex;
        justify-content: space-between;
        font-weight: 600;
        font-size: 14px;
      }
      .members {
        display: flex;
        flex-wrap: wrap;
        gap: 4px 8px;
        font-size: 13px;
        color: var(--fc-muted);
        margin-top: 4px;
      }
      .members .gone {
        text-decoration: line-through;
      }
      .history {
        margin-top: 12px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .turn {
        background: var(--fc-surface);
        border-radius: 10px;
        padding: 6px 10px;
        overflow-wrap: anywhere;
      }
    `
];
let d = l;
customElements.define("family-chat-board-charades", d);
