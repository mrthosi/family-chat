import { i, a as r } from "./panel-BoTOaVij.js";
const e = class e extends i {
  constructor() {
    super(...arguments), this.state = null, this.seat = null, this.myTurn = !1, this.active = !1, this.players = [], this.nameOf = (t) => t;
  }
  /** Display name of a seat ("You" for me). */
  seatName(t) {
    return t === this.seat ? this.t("you") : this.nameOf(this.players[t] ?? "");
  }
  move(t) {
    this.dispatchEvent(new CustomEvent("board-move", { detail: t, bubbles: !0, composed: !0 }));
  }
};
e.properties = {
  state: { attribute: !1 },
  seat: { attribute: !1 },
  myTurn: { attribute: !1 },
  active: { attribute: !1 },
  players: { attribute: !1 },
  t: { attribute: !1 },
  nameOf: { attribute: !1 }
};
let a = e;
const n = r`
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
    color: #fff;
  }
  .note {
    text-align: center;
    color: var(--fc-muted);
    font-size: 14px;
    margin: 8px 0;
  }
`;
export {
  a as B,
  n as b
};
