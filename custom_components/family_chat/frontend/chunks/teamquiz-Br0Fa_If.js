import { b as e, A as c, a as y } from "./panel-DmyqXyIx.js";
import { B as g, b as k } from "./common-BSh3k00q.js";
const N = ["A", "B", "C", "D"], q = ["team_a", "team_b"], m = class m extends g {
  constructor() {
    super(...arguments), this._text = "";
  }
  _say() {
    const s = this._text.trim();
    s && (this.move({ say: s }), this._text = "");
  }
  _teamName(s) {
    return this.t(q[s]);
  }
  _review(s, t, l) {
    const n = (o) => o === null ? "–" : s.answers[o], [a, i] = t.locked, d = (o) => o === t.correct ? "✓" : "✗";
    return e`<div class="card review">
      <div class="muted small">${l}</div>
      <div class="qtext">${s.text}</div>
      <div class="right">${this.t("right_answer", { answer: s.answers[t.correct] })}</div>
      ${a === i ? e`<div class="small">${d(a)} ${this.t("team_both", { answer: n(a) })}</div>` : e`<div class="small">${d(a)} ${this._teamName(0)}: ${n(a)}</div>
            <div class="small">${d(i)} ${this._teamName(1)}: ${n(i)}</div>`}
    </div>`;
  }
  _teams() {
    const s = this.state.teams, t = this.state.scores, l = this.state.left;
    return e`<div class="teams">
      ${s.map(
      (n, a) => e`<div class="team t${a} ${this.state.team === a ? "mine" : ""}">
            <div class="team-head">
              <span>${this._teamName(a)}</span><b>${this.t("points", { n: t[a] })}</b>
            </div>
            <div class="members">
              ${n.map(
        (i) => e`<span class="member ${l.includes(i) ? "gone" : ""}"
                    >${this.seatName(i)}${l.includes(i) ? ` (${this.t("left")})` : ""}</span
                  >`
      )}
              ${this.state.helped === a ? e`<span class="member bot">🤖</span>` : c}
            </div>
          </div>`
    )}
    </div>`;
  }
  _chat() {
    const s = this.state.chat;
    return this.seat === null || this.state.team === null ? e`` : e`<div class="chat">
      ${s.map(
      (t) => e`<div class="said ${t.seat === this.seat ? "me" : ""}">
            <b>${this.seatName(t.seat)}:</b> ${t.text}
          </div>`
    )}
      <form class="say" @submit=${(t) => t.preventDefault()}>
        <input
          maxlength="200"
          .value=${this._text}
          placeholder=${this.t("team_chat_placeholder")}
          @input=${(t) => this._text = t.target.value}
          @keydown=${(t) => {
      t.key === "Enter" && (t.preventDefault(), this._say());
    }}
        />
        <button class="btn primary" type="button" ?disabled=${!this._text.trim()} @click=${() => this._say()}>➤</button>
      </form>
    </div>`;
  }
  render() {
    const s = this.state.questions, t = this.state.history, l = this.state.total ?? s.length;
    if (!this.active)
      return e`<div class="panel">
        <h3>${this.t("results")}</h3>
        ${this._teams()}
        ${t.map((h, r) => this._review(s[r], h, this.t("question_of", { n: r + 1, total: l })))}
      </div>`;
    const n = this.state.index, a = s[n], i = this.state.team, d = this.state.picks, o = this.state.locked, u = this.seat === null ? void 0 : d[String(this.seat)], p = i === null ? null : o[i], b = i === null ? null : o[1 - i], w = i !== null && p === null && this.seat !== null && !this.state.left.includes(this.seat), f = t.length ? t[t.length - 1] : null, x = this.state.hint, _ = (h) => Object.entries(d).filter(([, r]) => r === h).map(([r]) => this.seatName(Number(r)));
    return e`<div class="panel">
      ${this._teams()}
      ${i !== null ? e`<div class="center small">${this.t("team_yours", { team: this._teamName(i) })}</div>` : c}
      ${f ? this._review(s[n - 1], f, this.t("previous")) : c}
      <div class="muted small center">${this.t("question_of", { n: n + 1, total: l })}</div>
      <div class="qtext big">${a.text}</div>
      <div class="answers">
        ${a.answers.map((h, r) => {
      const $ = _(r);
      return e`<button
            class="answer ${u === r ? "picked" : ""} ${p === r ? "locked" : ""}"
            ?disabled=${!w || u === r}
            @click=${() => this.move({ answer: r })}
          >
            <span class="letter">${N[r]}</span>
            <span class="text"
              >${h}${$.length ? e`<span class="who">${$.join(", ")}</span>` : c}</span
            >
            ${x === r ? e`<span class="bot-pick">🤖</span>` : c}
          </button>`;
    })}
      </div>
      ${x !== null && p === null ? e`<div class="small center hint">${this.t("team_hint", { answer: a.answers[x] })}</div>` : c}
      ${p != null ? e`<div class="small center hint">${this.t("team_locked", { answer: a.answers[p] })}</div>` : e`<div class="muted small center hint">${this.t("team_majority")}</div>`}
      ${i !== null ? e`<div class="muted small center">
            ${this.t(b !== null ? "team_other_done" : "team_other_thinking")}
          </div>` : c}
      ${this._chat()}
    </div>`;
  }
};
m.properties = { ...g.properties, _text: { state: !0 } }, m.styles = [
  k,
  y`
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
      .teams {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
        margin-bottom: 8px;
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
      .member.gone {
        text-decoration: line-through;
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
      .review {
        margin-bottom: 10px;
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
      .answer[disabled] {
        cursor: default;
      }
      .answer.picked {
        border-color: var(--fc-accent);
      }
      .answer.locked {
        background: color-mix(in srgb, var(--fc-accent) 22%, var(--fc-surface));
      }
      .answer .text {
        flex: 1;
        display: flex;
        flex-direction: column;
      }
      .who {
        font-size: 12px;
        color: var(--fc-muted);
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
      .chat {
        margin-top: 14px;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .said {
        font-size: 14px;
        padding: 4px 10px;
        border-radius: 10px;
        background: var(--fc-surface);
        overflow-wrap: anywhere;
        align-self: flex-start;
      }
      .said.me {
        align-self: flex-end;
      }
      .say {
        display: flex;
        gap: 6px;
        margin-top: 4px;
      }
      .say input {
        flex: 1;
        min-width: 0;
        padding: 8px 12px;
        font: inherit;
        border-radius: 18px;
        border: 1px solid var(--fc-divider);
        background: var(--fc-surface);
        color: var(--fc-text);
      }
    `
];
let v = m;
customElements.define("family-chat-board-teamquiz", v);
