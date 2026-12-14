import { b as r, a as f } from "./panel-BAUtHTiU.js";
import { B as u, b as g } from "./common-_3KL9nzg.js";
const m = ["A", "B", "C", "D"], c = class c extends u {
  /** Who got a finished question right. */
  _winners(s) {
    const t = s.answers.map((n, e) => n === s.correct ? this.seatName(e) : null).filter((n) => n !== null);
    return t.length ? t.join(", ") : this.t("nobody");
  }
  _review(s, t, n) {
    const e = this.seat === null ? null : t.answers[this.seat];
    return r`<div class="card review">
      <div class="muted small">${n}</div>
      <div class="qtext">${s.text}</div>
      <div class="right">${this.t("right_answer", { answer: s.answers[t.correct] })}</div>
      ${e != null && e !== t.correct ? r`<div class="wrong">✗ ${s.answers[e]}</div>` : ""}
      <div class="muted small">${this.t("got_it", { names: this._winners(t) })}</div>
    </div>`;
  }
  render() {
    const s = this.state.questions, t = this.state.history, n = this.state.scores, e = this.state.left, d = this.state.total ?? s.length;
    if (!this.active)
      return r`<div class="panel">
        <h3>${this.t("results")}</h3>
        ${this.scoreboard(n, e)}
        ${t.map((i, a) => this._review(s[a], i, this.t("question_of", { n: a + 1, total: d })))}
      </div>`;
    const l = this.state.index, p = s[l], h = this.state.answers, v = this.seat === null ? null : h[this.seat], x = this.myTurn && v === null, w = t.length ? t[t.length - 1] : null;
    return r`<div class="panel">
      ${w ? this._review(s[l - 1], w, this.t("previous")) : ""}
      <div class="muted small center">${this.t("question_of", { n: l + 1, total: d })}</div>
      <div class="qtext big">${p.text}</div>
      <div class="answers">
        ${p.answers.map(
      (i, a) => r`<button
            class="answer ${v === a ? "picked" : ""}"
            ?disabled=${!x}
            @click=${() => this.move({ answer: a })}
          >
            <span class="letter">${m[a]}</span><span>${i}</span>
          </button>`
    )}
      </div>
      <div class="status-row">
        ${h.map(
      (i, a) => e.includes(a) ? "" : r`<span class="pill ${i !== null ? "done" : ""}">${i !== null ? "✓ " : ""}${this.seatName(a)}</span>`
    )}
      </div>
      ${this.scoreboard(n, e)}
    </div>`;
  }
};
c.styles = [
  g,
  f`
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
let o = c;
customElements.define("family-chat-board-quiz", o);
