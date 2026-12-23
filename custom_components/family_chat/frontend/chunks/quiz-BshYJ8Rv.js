import { b as i, a as u } from "./panel-BJlsicXx.js";
import { B as m, b as $ } from "./common-CBH9lI8t.js";
const b = ["A", "B", "C", "D"], d = class d extends m {
  /** Who got a finished question right. */
  _winners(s) {
    const t = s.answers.map((n, e) => n === s.correct ? this.seatName(e) : null).filter((n) => n !== null);
    return t.length ? t.join(", ") : this.t("nobody");
  }
  _review(s, t, n) {
    const e = this.seat === null ? null : t.answers[this.seat];
    return i`<div class="card review">
      <div class="muted small">${n}</div>
      <div class="qtext">${s.text}</div>
      <div class="right">${this.t("right_answer", { answer: s.answers[t.correct] })}</div>
      ${e != null && e !== t.correct ? i`<div class="wrong">✗ ${s.answers[e]}</div>` : ""}
      <div class="muted small">${this.t("got_it", { names: this._winners(t) })}</div>
    </div>`;
  }
  render() {
    const s = this.state.questions, t = this.state.history, n = this.state.scores, e = this.state.left, h = this.state.total ?? s.length;
    if (!this.active)
      return i`<div class="panel">
        <h3>${this.t("results")}</h3>
        ${this.scoreboard(n, e)}
        ${t.map((r, a) => this._review(s[a], r, this.t("question_of", { n: a + 1, total: h })))}
      </div>`;
    const c = this.state.index, p = s[c], v = this.state.answers, l = this.seat === null ? null : v[this.seat], f = this.state.changed ?? [], w = this.seat !== null && l !== null && !f[this.seat] && !e.includes(this.seat), g = this.myTurn && l === null || w, x = t.length ? t[t.length - 1] : null;
    return i`<div class="panel">
      ${x ? this._review(s[c - 1], x, this.t("previous")) : ""}
      <div class="muted small center">${this.t("question_of", { n: c + 1, total: h })}</div>
      <div class="qtext big">${p.text}</div>
      <div class="answers">
        ${p.answers.map(
      (r, a) => i`<button
            class="answer ${l === a ? "picked" : ""}"
            ?disabled=${!g || l === a}
            @click=${() => this.move({ answer: a })}
          >
            <span class="letter">${b[a]}</span><span>${r}</span>
          </button>`
    )}
      </div>
      ${w ? i`<div class="muted small center hint">${this.t("change_once")}</div>` : ""}
      <div class="status-row">
        ${v.map(
      (r, a) => e.includes(a) ? "" : i`<span class="pill ${r !== null ? "done" : ""}">${r !== null ? "✓ " : ""}${this.seatName(a)}</span>`
    )}
      </div>
      ${this.scoreboard(n, e)}
    </div>`;
  }
};
d.styles = [
  $,
  u`
      h3 {
        text-align: center;
        margin: 4px 0;
      }
      .small {
        font-size: 13px;
      }
      .center {
        text-align: center;
      }
      .qtext {
        font-weight: 600;
        margin: 4px 0;
        overflow-wrap: anywhere;
      }
      .qtext.big {
        font-size: 19px;
        text-align: center;
        margin: 6px 0 14px;
      }
      .right {
        color: var(--fc-accent);
        font-weight: 600;
      }
      .wrong {
        color: var(--fc-danger, #e5484d);
      }
      .hint {
        margin-top: 8px;
      }
      .answers {
        display: grid;
        gap: 8px;
      }
      .answer {
        display: flex;
        align-items: center;
        gap: 10px;
        text-align: left;
        padding: 12px 14px;
        border-radius: 12px;
        background: var(--fc-surface);
        border: 2px solid transparent;
        font-size: 16px;
        overflow-wrap: anywhere;
      }
      .answer:not([disabled]):active {
        transform: scale(0.98);
      }
      .answer[disabled] {
        cursor: default;
      }
      .answer.picked {
        border-color: var(--fc-accent);
      }
      .letter {
        flex: none;
        width: 28px;
        height: 28px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        background: var(--fc-bg);
        font-weight: 700;
        font-size: 14px;
      }
      .status-row {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 6px;
        margin-top: 14px;
      }
      .pill {
        font-size: 13px;
        padding: 3px 10px;
        border-radius: 12px;
        background: var(--fc-surface);
        color: var(--fc-muted);
        max-width: 160px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .pill.done {
        color: var(--fc-accent);
      }
    `
];
let o = d;
customElements.define("family-chat-board-quiz", o);
