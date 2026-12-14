import { b as n, i as y, A as c, a as v } from "./panel-DlIh3by9.js";
/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const k = Symbol.for(""), x = (i) => {
  if (i?.r === k) return i?._$litStatic$;
}, $ = (i) => ({ _$litStatic$: i, r: k }), g = /* @__PURE__ */ new Map(), z = (i) => (e, ...t) => {
  const a = t.length;
  let s, o;
  const r = [], d = [];
  let _, l = 0, m = !1;
  for (; l < a; ) {
    for (_ = e[l]; l < a && (o = t[l], (s = x(o)) !== void 0); ) _ += s + e[++l], m = !0;
    l !== a && d.push(o), r.push(_), l++;
  }
  if (l === a && r.push(e[a]), m) {
    const h = r.join("$$lit$$");
    (e = g.get(h)) === void 0 && (r.raw = r, g.set(h, e = r)), t = d;
  }
  return i(e, ...t);
}, j = z(n), p = {
  back: "Back",
  your_turn: "Your turn",
  their_turn: "{name}'s turn",
  you_won: "You won! 🏆",
  solo_over: "Game over",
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
  score: "{a} : {b}",
  waiting_for: "Waiting for {names}",
  skip: "Don't wait",
  confirm_skip: "Go on without waiting for {names}?",
  quit: "Leave game",
  confirm_quit: "Leave this game? The others play on.",
  reason_hanged: "The word was not found",
  reason_guessed: "",
  reason_not_guessed: "Nobody found it",
  reason_abandoned: "Everyone left",
  left: "left",
  points: "{n} pts",
  question_of: "Question {n} of {total}",
  answered: "Answered",
  previous: "Previous question",
  right_answer: "Right answer: {answer}",
  got_it: "Got it: {names}",
  nobody: "nobody",
  scores: "Scores",
  results: "Results",
  word_of: "Word {n} of {total}",
  lives_left: "Lives: {n}",
  hint: "Hint: {hint}",
  your_word: "Your word: {word}",
  guess_word: "Guess the whole word",
  guess: "Guess",
  last_letter: "{name}: {letter}",
  last_word: "{name} guessed: {word}",
  solved_by: "Found by {name}",
  not_solved: "Not found",
  roll: "Roll",
  rolls_left: "Roll ({n} left)",
  tap_to_hold: "Tap the dice you want to keep",
  pick_box: "Pick a box to score",
  scored: "{name}: {points} pts in {box}",
  upper_bonus: "Bonus (63+)",
  total: "Total",
  box_ones: "Ones",
  box_twos: "Twos",
  box_threes: "Threes",
  box_fours: "Fours",
  box_fives: "Fives",
  box_sixes: "Sixes",
  box_three_kind: "3 of a kind",
  box_four_kind: "4 of a kind",
  box_full_house: "Full house",
  box_small_straight: "Small straight",
  box_large_straight: "Large straight",
  box_five_kind: "5 of a kind",
  box_chance: "Chance",
  your_secret: "Your secret: {secret}",
  secret_was: "It was: {secret}",
  questions_left: "Questions: {n} / {limit}",
  ask_placeholder: "Ask a yes/no question, or guess",
  ask: "Ask",
  make_guess: "Guess!",
  answer_it: "{name} asks:",
  answer_guess: "{name} guesses:",
  waiting_host: "Waiting for {name} to answer",
  ans_yes: "Yes",
  ans_no: "No",
  ans_maybe: "Maybe",
  ans_correct: "Got it!",
  ans_wrong: "No",
  guess_tag: "Guess"
}, T = {
  back: "Vissza",
  your_turn: "Te jössz",
  their_turn: "{name} jön",
  you_won: "Nyertél! 🏆",
  solo_over: "Vége a játéknak",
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
  score: "{a} : {b}",
  waiting_for: "Várjuk: {names}",
  skip: "Ne várjunk",
  confirm_skip: "Továbblépsz anélkül, hogy megvárnád: {names}?",
  quit: "Kiszállok",
  confirm_quit: "Kiszállsz ebből a játékból? A többiek folytatják.",
  reason_hanged: "Nem sikerült kitalálni a szót",
  reason_guessed: "",
  reason_not_guessed: "Senki sem találta ki",
  reason_abandoned: "Mindenki kiszállt",
  left: "kiszállt",
  points: "{n} pont",
  question_of: "{n}. kérdés / {total}",
  answered: "Válaszolt",
  previous: "Előző kérdés",
  right_answer: "Jó válasz: {answer}",
  got_it: "Eltalálta: {names}",
  nobody: "senki",
  scores: "Pontok",
  results: "Eredmények",
  word_of: "{n}. szó / {total}",
  lives_left: "Élet: {n}",
  hint: "Segítség: {hint}",
  your_word: "A te szavad: {word}",
  guess_word: "Tippeld meg az egész szót",
  guess: "Tipp",
  last_letter: "{name}: {letter}",
  last_word: "{name} tippje: {word}",
  solved_by: "Kitalálta: {name}",
  not_solved: "Nem találták ki",
  roll: "Dobás",
  rolls_left: "Dobás (még {n})",
  tap_to_hold: "Koppints a kockákra, amiket megtartasz",
  pick_box: "Válassz rubrikát",
  scored: "{name}: {points} pont – {box}",
  upper_bonus: "Bónusz (63+)",
  total: "Összesen",
  box_ones: "Egyesek",
  box_twos: "Kettesek",
  box_threes: "Hármasok",
  box_fours: "Négyesek",
  box_fives: "Ötösök",
  box_sixes: "Hatosok",
  box_three_kind: "Drill",
  box_four_kind: "Póker",
  box_full_house: "Full",
  box_small_straight: "Kis sor",
  box_large_straight: "Nagy sor",
  box_five_kind: "Nagypóker",
  box_chance: "Esély",
  your_secret: "Erre gondoltál: {secret}",
  secret_was: "A megoldás: {secret}",
  questions_left: "Kérdések: {n} / {limit}",
  ask_placeholder: "Kérdezz igen/nem kérdést, vagy tippelj",
  ask: "Kérdezek",
  make_guess: "Tippelek!",
  answer_it: "{name} kérdezi:",
  answer_guess: "{name} tippje:",
  waiting_host: "Várjuk, hogy {name} válaszoljon",
  ans_yes: "Igen",
  ans_no: "Nem",
  ans_maybe: "Talán",
  ans_correct: "Eltaláltad!",
  ans_wrong: "Nem az",
  guess_tag: "Tipp"
};
function b(i) {
  const e = i.toLowerCase().startsWith("hu") ? T : p;
  return (t, a) => {
    let s = e[t] ?? p[t] ?? t;
    if (a)
      for (const [o, r] of Object.entries(a)) s = s.replaceAll(`{${o}}`, String(r));
    return s;
  };
}
const w = {
  tictactoe: () => import("./tictactoe-BMr_3Vnk.js"),
  connect4: () => import("./connect4-aFRzwvzQ.js"),
  reversi: () => import("./reversi-BO0oOw2N.js"),
  battleship: () => import("./battleship-CYFhhjlN.js"),
  dots: () => import("./dots-B1TN-CAL.js"),
  chess: () => import("./chess-DGoIcndI.js"),
  rps: () => import("./rps-CsjBDkqz.js"),
  quiz: () => import("./quiz-Cw7EyOY2.js"),
  wordguess: () => import("./wordguess-D2d-AL-l.js"),
  dice: () => import("./dice-BBIPFOju.js"),
  whoami: () => import("./whoami-DBlmoyWB.js")
}, O = "M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z", u = class u extends y {
  constructor() {
    super(...arguments), this.me = "", this.language = "en", this.gameTitle = "", this.drawOffers = !1, this.nameOf = (e) => e, this._loaded = /* @__PURE__ */ new Set(), this._t = b("en");
  }
  willUpdate(e) {
    e.has("language") && (this._t = b(this.language));
    const t = this.game?.type;
    t && !this._loaded.has(t) && w[t] && w[t]().then(() => this._loaded = /* @__PURE__ */ new Set([...this._loaded, t]));
  }
  _emit(e, t) {
    this.dispatchEvent(new CustomEvent("game-action", { detail: { action: e, move: t }, bubbles: !0, composed: !0 }));
  }
  _status() {
    const e = this.game, t = this._t, a = e.players.find((s) => s !== this.me) ?? e.invited_by;
    switch (e.status) {
      case "invited":
        return e.invited_by === this.me ? t("waiting", { name: this.nameOf(a) }) : t("invited", { name: this.nameOf(e.invited_by) });
      case "declined":
        return t("declined");
      case "cancelled":
        return t("cancelled");
      case "finished": {
        const s = e.players.length === 1 ? t("solo_over") : e.winner ? e.winner === this.me ? t("you_won") : t("they_won", { name: this.nameOf(e.winner) }) : t("draw"), o = e.reason ? t(`reason_${e.reason}`) : "";
        return o && !o.startsWith("reason_") ? `${s} · ${o}` : s;
      }
      default:
        return e.turn.includes(this.me) ? t("your_turn") : e.turn.length > 1 ? t("waiting_for", { names: e.turn.map((s) => this.nameOf(s)).join(", ") }) : t("their_turn", { name: this.nameOf(e.turn[0] ?? a) });
    }
  }
  _actions() {
    const e = this.game, t = this._t, a = e.seat !== null;
    if (e.status === "invited")
      return e.invited_by === this.me ? n`<button class="btn" @click=${() => this._emit("cancel")}>${t("cancel")}</button>` : c;
    if (e.status === "finished")
      return a ? n`<button class="btn primary" @click=${() => this._emit("rematch")}>${t("rematch")}</button>` : c;
    if (e.status !== "active" || !a) return c;
    let s = c;
    if (this.drawOffers && (e.draw_offer && e.draw_offer !== this.me ? s = n`<div class="offer">
          <span>${t("draw_offered_by", { name: this.nameOf(e.draw_offer) })}</span>
          <button class="btn" @click=${() => this._emit("draw_decline")}>${t("decline_draw")}</button>
          <button class="btn primary" @click=${() => this._emit("draw_accept")}>${t("accept_draw")}</button>
        </div>` : e.draw_offer === this.me ? s = n`<span class="muted">${t("draw_offered")}</span>` : s = n`<button class="btn" @click=${() => this._emit("draw_offer")}>${t("offer_draw")}</button>`), e.lobby) {
      const o = e.seat === 0 && e.turn.length && !e.turn.includes(this.me) ? n`<button
              class="btn"
              @click=${() => {
        const r = e.turn.map((d) => this.nameOf(d)).join(", ");
        window.confirm(t("confirm_skip", { names: r })) && this._emit("move", { skip: !0 });
      }}
            >
              ${t("skip")}
            </button>` : c;
      return n`${o}
        <button
          class="btn danger"
          @click=${() => {
        window.confirm(t("confirm_quit")) && this._emit("resign");
      }}
        >
          ${t("quit")}
        </button>`;
    }
    return n`${s}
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
    if (!e.state) return n``;
    if (!this._loaded.has(e.type)) return n`<div class="loading">…</div>`;
    const t = $(`family-chat-board-${e.type}`);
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
    return n`
      <header>
        <button class="icon-btn" @click=${() => this._emit("close")} aria-label=${this._t("back")}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d=${O}></path></svg>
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
u.properties = {
  game: { attribute: !1 },
  me: { attribute: !1 },
  language: { attribute: !1 },
  gameTitle: { attribute: !1 },
  drawOffers: { attribute: !1 },
  nameOf: { attribute: !1 },
  _loaded: { state: !0 }
}, u.styles = v`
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
let f = u;
customElements.get("family-chat-game") || customElements.define("family-chat-game", f);
export {
  f as FamilyChatGame
};
