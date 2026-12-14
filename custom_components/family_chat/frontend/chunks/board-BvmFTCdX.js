import { b as s, i as v, A as l, a as $ } from "./panel-DCRbvG5s.js";
/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const y = Symbol.for(""), x = (r) => {
  if (r?.r === y) return r?._$litStatic$;
}, k = (r) => ({ _$litStatic$: r, r: y }), _ = /* @__PURE__ */ new Map(), z = (r) => (e, ...t) => {
  const a = t.length;
  let n, i;
  const o = [], u = [];
  let f, c = 0, m = !1;
  for (; c < a; ) {
    for (f = e[c]; c < a && (i = t[c], (n = x(i)) !== void 0); ) f += n + e[++c], m = !0;
    c !== a && u.push(i), o.push(f), c++;
  }
  if (c === a && o.push(e[a]), m) {
    const p = o.join("$$lit$$");
    (e = _.get(p)) === void 0 && (o.raw = o, _.set(p, e = o)), t = u;
  }
  return r(e, ...t);
}, j = z(s), g = {
  back: "Back",
  your_turn: "Your turn",
  their_turn: "{name}'s turn",
  you_won: "You won! 🏆",
  they_won: "{name} won",
  draw: "Draw",
  waiting: "Waiting for {name} to accept",
  invited: "{name} invites you",
  declined: "Declined",
  cancelled: "Cancelled",
  accept: "Play",
  decline: "Not now",
  cancel: "Cancel",
  resign: "Resign",
  confirm_resign: "Give up this game?",
  offer_draw: "Offer a draw",
  draw_offered: "Draw offered",
  draw_offered_by: "{name} offers a draw",
  accept_draw: "Accept draw",
  decline_draw: "Decline",
  rematch: "New game",
  you: "You",
  reason_line: "",
  reason_full: "The board is full",
  reason_score: "",
  reason_sunk: "All ships sunk",
  reason_checkmate: "Checkmate",
  reason_stalemate: "Stalemate",
  reason_repetition: "Threefold repetition",
  reason_fifty_moves: "Fifty-move rule",
  reason_material: "Not enough material",
  reason_agreed: "Agreed",
  reason_resigned: "Resigned",
  check: "Check!",
  white: "White",
  black: "Black",
  promote: "Promote to",
  passed: "{name} could not move and passed",
  place_ships: "Place your fleet",
  shuffle: "Shuffle",
  ready: "Ready",
  waiting_ships: "Waiting for {name} to place the fleet",
  your_fleet: "Your fleet",
  enemy_waters: "Opponent's waters",
  hits: "Hits: {n}",
  rock: "Rock",
  paper: "Paper",
  scissors: "Scissors",
  choose: "Choose!",
  you_chose: "You chose {choice}. Waiting for {name}…",
  they_chose: "{name} has chosen",
  round: "Round {n}",
  tie: "Tie",
  first_to: "First to {n} wins",
  score: "{a} : {b}"
}, O = {
  back: "Vissza",
  your_turn: "Te jössz",
  their_turn: "{name} jön",
  you_won: "Nyertél! 🏆",
  they_won: "{name} nyert",
  draw: "Döntetlen",
  waiting: "Várjuk, hogy {name} elfogadja",
  invited: "{name} meghívott",
  declined: "Elutasítva",
  cancelled: "Visszavonva",
  accept: "Játszom",
  decline: "Most nem",
  cancel: "Visszavonás",
  resign: "Feladom",
  confirm_resign: "Feladod ezt a játékot?",
  offer_draw: "Döntetlen ajánlása",
  draw_offered: "Döntetlent ajánlottál",
  draw_offered_by: "{name} döntetlent ajánl",
  accept_draw: "Elfogadom",
  decline_draw: "Nem",
  rematch: "Új játék",
  you: "Te",
  reason_line: "",
  reason_full: "Betelt a tábla",
  reason_score: "",
  reason_sunk: "Minden hajó elsüllyedt",
  reason_checkmate: "Matt",
  reason_stalemate: "Patt",
  reason_repetition: "Háromszori ismétlés",
  reason_fifty_moves: "Ötvenlépéses szabály",
  reason_material: "Nincs elég anyag a mattoláshoz",
  reason_agreed: "Közös megegyezéssel",
  reason_resigned: "Feladta",
  check: "Sakk!",
  white: "Világos",
  black: "Sötét",
  promote: "Átváltozás",
  passed: "{name} nem tudott lépni, passzolt",
  place_ships: "Helyezd el a flottádat",
  shuffle: "Újrakeverés",
  ready: "Kész",
  waiting_ships: "Várjuk, hogy {name} elhelyezze a flottáját",
  your_fleet: "A te flottád",
  enemy_waters: "Az ellenfél vizei",
  hits: "Találat: {n}",
  rock: "Kő",
  paper: "Papír",
  scissors: "Olló",
  choose: "Válassz!",
  you_chose: "Ezt választottad: {choice}. Várjuk: {name}…",
  they_chose: "{name} már választott",
  round: "{n}. kör",
  tie: "Döntetlen",
  first_to: "{n} nyert körig tart",
  score: "{a} : {b}"
};
function w(r) {
  const e = r.toLowerCase().startsWith("hu") ? O : g;
  return (t, a) => {
    let n = e[t] ?? g[t] ?? t;
    if (a)
      for (const [i, o] of Object.entries(a)) n = n.replaceAll(`{${i}}`, String(o));
    return n;
  };
}
const b = {
  tictactoe: () => import("./tictactoe-DvLNWgIO.js"),
  connect4: () => import("./connect4-Byna9KLA.js"),
  reversi: () => import("./reversi-C6ufmTQv.js"),
  battleship: () => import("./battleship-azqIM12g.js"),
  dots: () => import("./dots-DujawpL3.js"),
  chess: () => import("./chess-DrB7snbN.js"),
  rps: () => import("./rps-BYbTpWuy.js")
}, S = "M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z", d = class d extends v {
  constructor() {
    super(...arguments), this.me = "", this.language = "en", this.gameTitle = "", this.drawOffers = !1, this.nameOf = (e) => e, this._loaded = /* @__PURE__ */ new Set(), this._t = w("en");
  }
  willUpdate(e) {
    e.has("language") && (this._t = w(this.language));
    const t = this.game?.type;
    t && !this._loaded.has(t) && b[t] && b[t]().then(() => this._loaded = /* @__PURE__ */ new Set([...this._loaded, t]));
  }
  _emit(e, t) {
    this.dispatchEvent(new CustomEvent("game-action", { detail: { action: e, move: t }, bubbles: !0, composed: !0 }));
  }
  _status() {
    const e = this.game, t = this._t, a = e.players.find((n) => n !== this.me) ?? e.invited_by;
    switch (e.status) {
      case "invited":
        return e.invited_by === this.me ? t("waiting", { name: this.nameOf(a) }) : t("invited", { name: this.nameOf(e.invited_by) });
      case "declined":
        return t("declined");
      case "cancelled":
        return t("cancelled");
      case "finished": {
        const n = e.winner ? e.winner === this.me ? t("you_won") : t("they_won", { name: this.nameOf(e.winner) }) : t("draw"), i = e.reason ? t(`reason_${e.reason}`) : "";
        return i && !i.startsWith("reason_") ? `${n} · ${i}` : n;
      }
      default:
        return e.turn.includes(this.me) ? t("your_turn") : t("their_turn", { name: this.nameOf(e.turn[0] ?? a) });
    }
  }
  _actions() {
    const e = this.game, t = this._t, a = e.seat !== null;
    if (e.status === "invited")
      return e.invited_by === this.me ? s`<button class="btn" @click=${() => this._emit("cancel")}>${t("cancel")}</button>` : l;
    if (e.status === "finished")
      return a ? s`<button class="btn primary" @click=${() => this._emit("rematch")}>${t("rematch")}</button>` : l;
    if (e.status !== "active" || !a) return l;
    let n = l;
    return this.drawOffers && (e.draw_offer && e.draw_offer !== this.me ? n = s`<div class="offer">
          <span>${t("draw_offered_by", { name: this.nameOf(e.draw_offer) })}</span>
          <button class="btn" @click=${() => this._emit("draw_decline")}>${t("decline_draw")}</button>
          <button class="btn primary" @click=${() => this._emit("draw_accept")}>${t("accept_draw")}</button>
        </div>` : e.draw_offer === this.me ? n = s`<span class="muted">${t("draw_offered")}</span>` : n = s`<button class="btn" @click=${() => this._emit("draw_offer")}>${t("offer_draw")}</button>`), s`${n}
      <button
        class="btn danger"
        @click=${() => {
      window.confirm(t("confirm_resign")) && this._emit("resign");
    }}
      >
        ${t("resign")}
      </button>`;
  }
  _board() {
    const e = this.game;
    if (!e.state) return s``;
    if (!this._loaded.has(e.type)) return s`<div class="loading">…</div>`;
    const t = k(`family-chat-board-${e.type}`);
    return j`<${t}
      .state=${e.state}
      .seat=${e.seat}
      .myTurn=${e.status === "active" && e.turn.includes(this.me)}
      .active=${e.status === "active"}
      .players=${e.players}
      .t=${this._t}
      .nameOf=${this.nameOf}
      @board-move=${(a) => this._emit("move", a.detail)}
    ></${t}>`;
  }
  render() {
    const e = this.game, t = e.status === "active" && e.turn.includes(this.me);
    return s`
      <header>
        <button class="icon-btn" @click=${() => this._emit("close")} aria-label=${this._t("back")}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d=${S}></path></svg>
        </button>
        <h1>${this.gameTitle}</h1>
      </header>
      <main>
        <div class="status ${t ? "mine" : ""}">${this._status()}</div>
        ${this._board()}
        <div class="actions">${this._actions()}</div>
      </main>
    `;
  }
};
d.properties = {
  game: { attribute: !1 },
  me: { attribute: !1 },
  language: { attribute: !1 },
  gameTitle: { attribute: !1 },
  drawOffers: { attribute: !1 },
  nameOf: { attribute: !1 },
  _loaded: { state: !0 }
}, d.styles = $`
    :host {
      display: flex;
      flex-direction: column;
      height: 100%;
      color: var(--fc-text);
      font-family: var(--fc-font);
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
    header {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px;
      padding-top: max(8px, env(safe-area-inset-top));
      background: var(--fc-header-bg);
      color: var(--fc-header-fg);
      border-bottom: 1px solid var(--fc-divider);
    }
    header h1 {
      font-size: 18px;
      margin: 0;
    }
    .icon-btn {
      width: 40px;
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
    }
    .icon-btn svg {
      width: 24px;
      height: 24px;
      fill: currentColor;
    }
    main {
      flex: 1;
      overflow-y: auto;
      padding: 12px 12px max(16px, env(safe-area-inset-bottom));
    }
    .status {
      text-align: center;
      font-size: 17px;
      font-weight: 600;
      margin: 4px 0 12px;
      min-height: 24px;
    }
    .status.mine {
      color: var(--fc-accent);
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      align-items: center;
      gap: 8px;
      margin-top: 18px;
    }
    .offer {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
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
    .btn.danger {
      color: var(--fc-danger);
    }
    .muted {
      color: var(--fc-muted);
    }
    .loading {
      text-align: center;
      padding: 40px;
      color: var(--fc-muted);
    }
  `;
let h = d;
customElements.get("family-chat-game") || customElements.define("family-chat-game", h);
export {
  h as FamilyChatGame
};
