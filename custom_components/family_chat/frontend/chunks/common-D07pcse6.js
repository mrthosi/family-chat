import { i as c, b as o, a as p } from "./panel-DZKJ5bXb.js";
const r = class r extends c {
  constructor() {
    super(...arguments), this.gameId = "", this.state = null, this.seat = null, this.myTurn = !1, this.active = !1, this.players = [], this.nameOf = (t) => t;
  }
  /** Display name of a seat ("You" for me). */
  seatName(t) {
    return t === this.seat ? this.t("you") : this.nameOf(this.players[t] ?? "");
  }
  /** Players by score, best first; those who left are marked. */
  scoreboard(t, i = [], s) {
    const d = (s ?? t.map((e, a) => a)).slice().sort((e, a) => t[a] - t[e]);
    return o`<ol class="scoreboard">
      ${d.map(
      (e) => o`<li class="${e === this.seat ? "me" : ""} ${i.includes(e) ? "gone" : ""}">
          <span class="name">${this.seatName(e)}${i.includes(e) ? ` (${this.t("left")})` : ""}</span>
          <b>${this.t("points", { n: t[e] })}</b>
        </li>`
    )}
    </ol>`;
  }
  move(t) {
    this.dispatchEvent(new CustomEvent("board-move", { detail: t, bubbles: !0, composed: !0 }));
  }
};
r.properties = {
  gameId: { attribute: !1 },
  state: { attribute: !1 },
  seat: { attribute: !1 },
  myTurn: { attribute: !1 },
  active: { attribute: !1 },
  players: { attribute: !1 },
  t: { attribute: !1 },
  nameOf: { attribute: !1 }
};
let n = r;
const f = p`
  :host {
    display: block;
    --p0: #e5484d;
    --p1: #0a84ff;
  }
  * {
    box-sizing: border-box;
  }
  button {
    font: inherit;
    color: inherit;
    background: none;
    border: none;
    padding: 0;
    cursor: pointer;
  }
  .legend {
    display: flex;
    justify-content: center;
    gap: 16px;
    margin-bottom: 10px;
    font-size: 14px;
    color: var(--fc-muted);
  }
  .legend b {
    color: var(--fc-text);
  }
  .grid {
    display: grid;
    width: 100%;
    max-width: min(480px, calc(100dvh - 260px));
    margin: 0 auto;
    aspect-ratio: 1;
    gap: 2px;
    background: var(--fc-divider);
    border-radius: 8px;
    overflow: hidden;
    touch-action: manipulation;
  }
  .cell {
    background: var(--fc-surface);
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 0;
    min-height: 0;
    aspect-ratio: 1;
    overflow: hidden;
    line-height: 1;
    font-weight: 700;
  }
  .btn {
    padding: 9px 18px;
    border-radius: 20px;
    font-weight: 600;
    background: var(--fc-surface);
  }
  .btn.primary {
    background: var(--fc-accent);
    color: var(--fc-accent-fg);
  }
  .scoreboard {
    list-style: none;
    padding: 0;
    margin: 16px auto 0;
    max-width: 420px;
  }
  .scoreboard li {
    display: flex;
    gap: 8px;
    padding: 7px 4px;
    border-bottom: 1px solid var(--fc-divider);
    font-size: 15px;
  }
  .scoreboard .name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .scoreboard .me .name {
    font-weight: 600;
  }
  .scoreboard .gone {
    color: var(--fc-muted);
  }
  .panel {
    max-width: 520px;
    margin: 0 auto;
  }
  .card {
    background: var(--fc-surface);
    border-radius: 12px;
    padding: 12px 14px;
    margin: 10px 0;
  }
  .muted {
    color: var(--fc-muted);
  }
  input[type="text"] {
    width: 100%;
    min-width: 0;
    padding: 10px 12px;
    font: inherit;
    border-radius: 10px;
    border: 1px solid var(--fc-divider);
    background: var(--fc-surface);
    color: var(--fc-text);
  }
  .note {
    text-align: center;
    color: var(--fc-muted);
    font-size: 14px;
    margin: 8px 0;
  }
`;
export {
  n as B,
  f as b
};
