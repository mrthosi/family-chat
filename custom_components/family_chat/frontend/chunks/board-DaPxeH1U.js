import { b as o, i as w, f as v, A as d, a as j } from "./panel-CUFJ9DL5.js";
/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const f = Symbol.for(""), A = (r) => {
  if (r?.r === f) return r?._$litStatic$;
}, T = (r) => ({ _$litStatic$: r, r: f }), y = /* @__PURE__ */ new Map(), x = (r) => (e, ...a) => {
  const t = a.length;
  let s, l;
  const n = [], h = [];
  let m, i = 0, _ = !1;
  for (; i < t; ) {
    for (m = e[i]; i < t && (l = a[i], (s = A(l)) !== void 0); ) m += s + e[++i], _ = !0;
    i !== t && h.push(l), n.push(m), i++;
  }
  if (i === t && n.push(e[t]), _) {
    const p = n.join("$$lit$$");
    (e = y.get(p)) === void 0 && (n.raw = n, y.set(p, e = n)), a = h;
  }
  return r(e, ...a);
}, M = x(o), u = {
  tictactoe: [
    "Get your marks in a row: three on the 3×3 board, five on the 15×15 board.",
    "Players take turns to put one mark in an empty cell.",
    "Rows count across, down and diagonally.",
    "If the board fills up with no row, it is a draw."
  ],
  connect4: [
    "Get four of your discs in a row on the 7×6 grid.",
    "Tap a column: your disc falls to its lowest free cell.",
    "Rows count across, down and diagonally.",
    "If the grid fills up with no row, it is a draw."
  ],
  reversi: [
    "Have more discs of your colour than your opponent when the board is full or nobody can move.",
    "Place a disc so that it closes in a straight line of the opponent's discs between it and one of yours; those discs turn to your colour.",
    "Lines count across, down and diagonally, several at once.",
    "Only moves that turn over at least one disc are allowed. If you have none, your turn passes."
  ],
  battleship: [
    "Sink all of your opponent's ships first.",
    "Both fleets are on a 10×10 grid: ships of 5, 4, 3, 3 and 2 cells. Ships never touch, not even at a corner.",
    "Shuffle until you like your fleet, then tap Ready.",
    "Take turns to fire at one cell of the opponent's waters. You see whether it was a hit; a sunk ship is shown whole."
  ],
  dots: [
    "Close more boxes than your opponent.",
    "Take turns to draw one line between two neighbouring dots.",
    "If your line closes a box, the box is yours and you draw again.",
    "When every line is drawn, the most boxes wins."
  ],
  chess: [
    "Checkmate the opponent's king. White moves first.",
    "Every rule of chess applies: castling, en passant and promotion.",
    "Stalemate, threefold repetition, the fifty-move rule and too little material end the game in a draw.",
    "You may also offer a draw, or resign."
  ],
  rps: [
    "Win most of the rounds (best of 1, 3 or 5).",
    "Both players choose in secret: rock, paper or scissors.",
    "Rock beats scissors, scissors beat paper, paper beats rock.",
    "Tied rounds do not count and are played again."
  ],
  quiz: [
    "Answer the most questions right.",
    "Everyone gets the same multiple-choice question and answers at their own pace.",
    "You may change your answer once, until everyone has answered.",
    "The next question comes when everyone has answered. The host can skip whoever is not answering.",
    "Every right answer is worth 1 point."
  ],
  wordguess: [
    "Find the hidden words letter by letter, and collect the most points.",
    "Players take turns to guess one letter or the whole word.",
    "A right letter is worth 1 point for each place it appears. Solving the word earns a point for every letter still hidden, plus 3.",
    "A wrong guess costs one of the shared lives. When they run out, the word is lost.",
    "If the host gave the word, the host does not guess, and wins if nobody finds it."
  ],
  dice: [
    "Score the most points with five dice over 13 turns.",
    "Each turn you may roll up to three times. Tap dice to keep them between rolls.",
    "Then write the dice in one empty box. A box that does not fit scores 0.",
    "Upper boxes count only that face. 63 or more in them earns a 35 point bonus.",
    "3 and 4 of a kind and Chance count all five dice. Full house 25, small straight (4 in a row) 30, large straight (5 in a row) 40, 5 of a kind 50.",
    "Joker: if you roll 5 of a kind again after that box is filled, you get 100 bonus points (only if the box holds 50). You must use the matching upper box if it is empty; otherwise any empty lower box scores in full; when the lower section is full, you zero an upper box."
  ],
  whoami: [
    "The host thinks of someone or something; the others find out who or what.",
    "Guessers take turns to ask a yes/no question or to make a guess.",
    "The host answers: yes, no, maybe, or got it.",
    "Whoever guesses right wins. If nobody does within the question limit, the host wins."
  ],
  sketch: [
    "Guess what the others draw, and draw so that they guess it. Most points win.",
    "Players take turns to draw. The drawer picks one of three words (or types an own one) and draws it on the canvas.",
    "The others type guesses. Accents and capitals do not matter. A guess one letter off is marked as close, only for you.",
    "The first to find the word gets 5 points, the second 4, the third 3, everyone after that 2. The drawer gets 2 points for each player who finds it.",
    "The drawing has a time limit. Halfway through, and again at three quarters for long words, a letter is shown as a hint.",
    "No letters or numbers in the drawing!"
  ],
  story: [
    "Write a story together, one sentence each, without seeing the whole of it.",
    "Players take turns in a drawn order. The story starts from an opening line: the host's own, or a random one.",
    "You only see the sentence before yours (or only its last few words), so keep it going as best you can.",
    "Once everyone has written in every round, the whole story is revealed with the names of the writers.",
    "Pick a genre (fairy tale, mystery, spooky, sci-fi, love story) for a matching opening line.",
    "With secret words on, every writer gets a word to work into their sentence. The words are revealed at the end.",
    "With three or more players, everyone then votes for the funniest sentence (not their own). Most votes wins; without a vote there is no winner."
  ],
  teamquiz: [
    "Two teams answer the same multiple-choice questions; the team with more right answers wins.",
    "The teams are drawn at random. With an odd number of players the computer can help the smaller team: it strikes out two wrong answers of every question, so it never misleads.",
    "Talk it over in your team's own chat (the other team can't see it) and tap an answer. The team's answer is locked once more than half of the team picks the same one.",
    "When both teams have answered, the right answer is shown and the next question comes."
  ],
  spy: [
    "Everyone gets the same secret place, except one player: the spy, who doesn't know it.",
    "Players take turns to ask someone a question about the place; whoever answered asks next. Ask so that the spy can't work out the place, but the others can tell you know it.",
    "After the set number of questions (or when the host calls it) everyone votes for who they think the spy is.",
    "If the spy gets the most votes, they get one guess at the place: right, the spy wins; wrong, everyone else wins. If someone else gets the most votes, or it is a tie, the spy wins.",
    "On their turn the spy may guess the place at any time instead of asking: right, the spy wins; wrong, everyone else wins."
  ],
  charades: [
    "Two teams (from four players; with three everyone plays for themselves) take turns. In a turn one player explains as many words to their team as they can before the time is up; the explainer changes every turn.",
    "Say it: write clues. The word itself and the forbidden words on the card, in any form, are refused by the computer and cost a point.",
    "Draw it: draw the word on the canvas, without letters. In both, your team types guesses; a right guess is a point and the next word comes.",
    "Act it: for playing in one room. Only the explainer's screen shows the word; act it out without a sound, the team guesses aloud, and the explainer taps Got it!",
    "A word may be passed (no point). The other team sees the word too, to keep watch. Mixed: the three ways take turns.",
    "With uneven teams the smaller team gets more time, in proportion (three against two: 1.5 times). Most points wins."
  ],
  makao: [
    "Get rid of all your cards first.",
    "Hungarian pack of 32 cards (two packs from five players). Everyone gets 5 cards; the first card turned up is never a seven, an ace or an over.",
    "Play a card of the same suit or the same rank as the top card.",
    "Seven: the next player draws 2 cards, unless they answer with a seven. Each seven adds 2 more: 4, 6, 8…",
    "Ace: the next player misses a turn, unless they answer with an ace; then the one after them does. Whoever has no ace misses the turn by itself.",
    "Over: goes on any card, and you name the suit to follow. It is no answer to a seven or an ace. Another over may change the suit.",
    "The other cards, the under and the king included, have no special effect.",
    "If you cannot or do not want to play, draw 1 card. That ends your turn: the card drawn can be played next time.",
    "Before you play your last but one card, tap Makaó! If you forget, you draw 5 cards.",
    "When the talon runs out, the played cards are shuffled into a new one. Whoever plays their last card wins at once, whatever card it is."
  ],
  zsir: [
    "Take the most fat: aces and tens are worth 10 points each, 80 in all (160 with five players).",
    "Two players play against each other, four in pairs (partners sit opposite and are drawn by lot). Three play each for themselves, with two eights left out. Five also play each for themselves, with two packs and four eights left out.",
    "Hungarian pack of 32 cards (two packs with five players). Everyone holds 4 cards; the rest is the talon.",
    "Any card may be played, suits do not matter. The trick is taken by the last card of the rank that was led.",
    "Sevens stand for any rank, so a seven takes every trick, until the led rank or another seven is played on it.",
    "If the other side is winning once everyone has played, the leader may go on with another card of the led rank or a seven, and everyone plays one more card. Otherwise the trick is let go.",
    "After the trick everyone fills their hand up to 4 from the talon, the winner first, and the winner leads. When the talon is gone, the hands are played out.",
    "The most points win. If that is a tie (40–40), whoever took the last trick wins. With three or five players, if the last trick went to someone not in the tie, it is a draw."
  ],
  romi: [
    "Get rid of all your cards by putting down melds. The fewest penalty points win.",
    "Two French packs, three from five players; no jokers. Everyone gets 14 cards, the starter 15. The starter does not draw, only discards.",
    "Your turn: draw from the stock (or take the discard), put down what you can and want to, then discard one card.",
    "Melds: at least three cards of a suit in sequence (5-6-7 of hearts), or three or four cards of the same rank in different suits. The ace is low before the 2 or high after the king, but K-A-2 is not a sequence.",
    "Points: the ace is 11 (1 in A-2-3), 10, jack, queen and king are 10, the others their number.",
    "The first time, your melds must be worth at least 51 points together. After that you can put down any meld and add cards to any meld on the table, also to those of others.",
    "You can take the top discard only if you put it down in the same turn. It counts towards the 51.",
    "You go out by discarding your last card, so one card must always be left to discard.",
    "The others get the points of the cards left in their hands (an ace is 11), or 100 if they have put nothing down. If the winner put all cards down in a single turn, these count double.",
    "If the stock runs out, the discards are shuffled into a new one. If that runs out too, the deal ends without a winner and everyone counts their cards.",
    "On the screen: tap cards to select them, drag a card sideways to move it. What you put down can be taken back until you discard."
  ],
  tarka: [
    "Get rid of all your cards first.",
    "A pack of 108 cards in four colours: numbers from 0 to 9, skip, reverse and +2 cards, and eight wild cards (half of them +4). Everyone gets 7 cards; the first card turned up is a number.",
    "Play a card of the same colour, the same number or the same sign as the top card.",
    "Skip: the next player misses a turn. Reverse: play goes the other way; between two players it is a skip.",
    "Colour change: goes on any card, and you name the colour to follow. +4: the same, and the next player draws 4 cards, but you can play it only if you have no card of the colour to follow.",
    "+2 and +4 can be passed on, only with the same card: +2 on +2, +4 on +4. The cards add up, and whoever does not pass them on draws them all and misses the turn. Without such a card this happens by itself.",
    "If you cannot or do not want to play, draw 1 card. If it fits, you can play it at once or keep it; otherwise your turn ends.",
    "Before you play your last but one card, tap Tarka! If you forget, you draw 2 cards.",
    "Calling back: when someone plays their last card, the next player can call them back with a reverse of the colour to follow. They draw 2 cards, it is their turn again, and play goes the other way. If their last card was a +2 or +4, nobody draws for it.",
    "One deal: whoever runs out of cards wins. To 200 or 500 points: the winner of a deal gets the points of the cards left with the others: numbers their value, skip, reverse and +2 are 20, wild cards 50.",
    "When the talon runs out, the played cards are shuffled into a new one."
  ],
  holdem: [
    "Win the chips of the others: with the best five cards at the end, or by betting until everyone else folds.",
    "One French pack of 52 cards. Everyone starts with 1000 chips, which are only for this game and have nothing to do with money.",
    "Everyone gets two secret cards. Five open cards follow in the middle: first three (the flop), then one (the turn), then one more (the river). They belong to everyone.",
    "The two players after the dealer (D) must bet before the cards are seen: these are the small and the big blind. With two players the dealer posts the small blind. The dealer changes with every deal, and the blinds (10/20 at first) double after every 5 deals.",
    "There is a round of betting before the first open cards and after each step. Fold: you give up your cards and what you have bet. Check: you stay in without betting, if there is nothing to call. Call: you match the highest bet. Raise: you bet more, and the others have to answer.",
    "A raise must be at least as big as the one before it, and at least the big blind. You can always go all in.",
    "All in: you bet every chip you have and stay in until the end. From each player you can only win as much as you have put in yourself; the rest goes to a side pot for the others.",
    "If several players are left at the end, they show their cards, and the best five of the two own and the five open cards win. Equal hands share the pot; suits do not count.",
    "Hands from the best down: royal flush (A-K-Q-J-10 of a suit), straight flush (five in sequence of a suit), four of a kind, full house (three of a kind and a pair), flush (five of a suit), straight (five in sequence; the ace is high or low), three of a kind, two pair, pair, high card.",
    "If two hands are of the same kind, the higher cards decide, also the ones beside the pair.",
    "Whoever runs out of chips is out. The most chips win after 10 or 20 deals, or you play until one player has every chip."
  ],
  huszonegy: [
    "Collect more points than the bank without going over 21. The computer always holds the bank.",
    "Hungarian pack of 32 cards (two packs from six players), shuffled again for every round. Ace 11, king 4, over 3, under 2; seven, eight, nine and ten count as their number. The ace is always 11.",
    "Everyone starts with 100 chips, which are only for this game and have nothing to do with money. Bet, and you get two cards.",
    "You play against the bank, not against each other, so nobody waits for a turn: everyone bets and draws at the same time.",
    "Draw as many cards as you like, or stand. You can only stand from 15 points; at exactly 21 you stand by yourself.",
    "Over 21 you lose your bet at once. Two aces win at once, whatever the bank has.",
    "Once everyone is done the bank draws: up to 16 points it must draw, from 17 it stands.",
    "Win and you get as many chips as you bet; otherwise your bet is lost. A tie goes to the bank, and two aces of the bank beat everyone but two aces.",
    "Whoever runs out of chips is out. After the last round (or when only one player has chips left) the most chips win."
  ],
  blackjack: [
    "Collect more points than the bank without going over 21. The computer always holds the bank.",
    "French cards, six packs of 52, shuffled again for every round. Two to ten count as their number, jack, queen and king are 10, and the ace is 1 or 11, whichever is better for you.",
    "Everyone starts with 100 chips, which are only for this game and have nothing to do with money. Bet, and you get two cards; then you also see one of the bank's two cards.",
    "You play against the bank, not against each other, so nobody waits for a turn: everyone bets and plays at the same time.",
    "Draw as many cards as you like, or stand whenever you want. At 21 you stand by yourself; over 21 you lose your bet at once.",
    "Black jack: an ace and a ten, jack, queen or king as your first two cards. It beats any other 21 and pays one and a half times your bet, rounded up to whole fives.",
    "Double: with two cards you may double your bet. You get exactly one more card and then stand.",
    "Split: if your first two cards are worth the same, you may split them into two hands with a new card each. The second hand needs the same bet again. You can split once; split aces get only one card each, and 21 after a split is not a black jack.",
    "Once everyone is done the bank turns its other card over: up to 16 points it must draw, from 17 it stands.",
    "Win and you get as many chips as you bet. On a tie you get your bet back. If the bank has a black jack, it beats everything but a black jack, but only takes your original bet, not what you added by doubling or splitting.",
    "Whoever runs out of chips is out. After the last round (or when only one player has chips left) the most chips win."
  ]
}, H = {
  tictactoe: [
    "Rakj ki egy sort a jeleidből: a 3×3-as táblán hármat, a 15×15-ösön ötöt.",
    "Felváltva tesztek egy-egy jelet egy üres mezőre.",
    "Vízszintes, függőleges és átlós sor is számít.",
    "Ha betelik a tábla, és nincs sor, döntetlen."
  ],
  connect4: [
    "Rakj ki négy korongot egy sorban a 7×6-os rácson.",
    "Koppints egy oszlopra: a korong a legalsó szabad helyre esik.",
    "Vízszintes, függőleges és átlós sor is számít.",
    "Ha betelik a rács, és nincs sor, döntetlen."
  ],
  reversi: [
    "Legyen több korongod a táblán, mint az ellenfélnek, amikor betelik, vagy senki nem tud lépni.",
    "Úgy tedd le a korongod, hogy egy egyenes vonalban közrezárd az ellenfél korongjait egy saját korongoddal: ezek a te színedre fordulnak.",
    "Vízszintesen, függőlegesen és átlósan is, egyszerre több irányban is fordíthatsz.",
    "Csak olyan lépés szabályos, ami legalább egy korongot átfordít. Ha nincs ilyen, kimaradsz."
  ],
  battleship: [
    "Süllyeszd el elsőként az ellenfél összes hajóját.",
    "Mindkét flotta 10×10-es rácson van: 5, 4, 3, 3 és 2 mezős hajók. A hajók sarokkal sem érintkeznek.",
    "Keverd újra, amíg tetszik a flottád, aztán nyomd meg a Kész gombot.",
    "Felváltva lőtök az ellenfél vizének egy mezőjére. Látod, hogy talált-e; az elsüllyedt hajó teljes egészében megjelenik."
  ],
  dots: [
    "Zárj be több négyzetet, mint az ellenfél.",
    "Felváltva húztok egy vonalat két szomszédos pont közé.",
    "Ha a vonalad bezár egy négyzetet, az a tiéd, és újra te jössz.",
    "Ha minden vonal megvan, az nyer, akinek több négyzete van."
  ],
  chess: [
    "Adj mattot az ellenfél királyának. Világos kezd.",
    "A sakk minden szabálya érvényes: sáncolás, menet közbeni ütés, gyalogátváltozás.",
    "Patt, háromszori ismétlés, az 50 lépéses szabály és a mattadásra elégtelen anyag döntetlent jelent.",
    "Döntetlent is ajánlhatsz, vagy feladhatod."
  ],
  rps: [
    "Nyerd meg a fordulók többségét (1, 3 vagy 5 fordulóból).",
    "Mindketten titokban választotok: kő, papír vagy olló.",
    "A kő üti az ollót, az olló a papírt, a papír a követ.",
    "A döntetlen forduló nem számít, újrajátsszátok."
  ],
  quiz: [
    "Válaszolj helyesen a legtöbb kérdésre.",
    "Mindenki ugyanazt a feleletválasztós kérdést kapja, és a saját tempójában válaszol.",
    "A válaszodat egyszer módosíthatod, amíg mindenki nem válaszolt.",
    "A következő kérdés akkor jön, ha mindenki válaszolt. A kezdő átugorhatja, aki nem válaszol.",
    "Minden jó válasz 1 pont."
  ],
  wordguess: [
    "Találd ki a rejtett szavakat betűről betűre, és gyűjts minél több pontot.",
    "Felváltva tippeltek egy betűt vagy a teljes szót.",
    "Egy jó betű annyi pont, ahányszor szerepel. Aki kitalálja a szót, minden még rejtett betűért kap egy pontot, plusz 3-at.",
    "Minden rossz tipp elvesz egy közös életet. Ha elfogynak, a szó elveszett.",
    "Ha a kezdő adta a szót, ő nem tippel, és ő nyer, ha senki nem találja ki."
  ],
  dice: [
    "Gyűjts minél több pontot öt kockával, 13 körön át.",
    "Egy körben legfeljebb háromszor dobhatsz. A dobások között koppints a megtartandó kockákra.",
    "Utána írd be a dobást egy üres rubrikába. Ha nem illik bele, 0 pont.",
    "A felső rubrikák csak az adott számot adják össze. Ha ezek együtt elérik a 63-at, 35 pont bónusz jár.",
    "A drill, a póker és az esély mind az öt kockát összeadja. Full 25, kis sor (4 egymás után) 30, nagy sor (5 egymás után) 40, nagypóker 50.",
    "Joker: ha a nagypóker rubrika már be van írva, és újra nagypókert dobsz, 100 pont bónusz jár (csak ha ott 50 áll). Ilyenkor a megfelelő felső rubrikába kell írnod, ha üres; ha nem, bármelyik üres alsó rubrika teljes értékkel számít; ha az alsó rész tele van, egy felső rubrikába 0 kerül."
  ],
  whoami: [
    "A kezdő gondol valakire vagy valamire, a többiek kitalálják.",
    "A tippelők felváltva tesznek fel egy igen/nem kérdést, vagy tippelnek.",
    "A kezdő gombbal válaszol: igen, nem, talán vagy eltaláltad.",
    "Aki kitalálja, nyer. Ha a kérdések elfogynak, és senki nem találta ki, a kezdő nyer."
  ],
  sketch: [
    "Találd ki, mit rajzolnak a többiek, és rajzolj úgy, hogy kitalálják. A legtöbb pont nyer.",
    "Felváltva rajzoltok. A rajzoló három szó közül választ (vagy beír egy sajátot), és lerajzolja a vásznon.",
    "A többiek tippeket írnak. Az ékezet és a kis- vagy nagybetű nem számít. Ha egy betűn múlik, csak neked jelzi, hogy közel jársz.",
    "Aki elsőként kitalálja, 5 pontot kap, a második 4-et, a harmadik 3-at, a többiek 2-t. A rajzoló minden kitalálóért 2 pontot kap.",
    "A rajzolásra korlátozott idő jut. Félidőben, hosszú szavaknál háromnegyed időnél is, egy betű segítségként megjelenik.",
    "A rajzon ne legyen betű vagy szám!"
  ],
  story: [
    "Írjatok közösen egy történetet, mindenki egy-egy mondatot, úgy, hogy senki nem látja az egészet.",
    "Kisorsolt sorrendben írtok. A történet egy kezdőmondattal indul: a kezdő sajátjával vagy egy véletlennel.",
    "Csak az előző mondatot látod (vagy csak az utolsó pár szavát), ehhez kell kapcsolódnod.",
    "Ha minden kör lement, a gép felfedi az egész történetet, az írók nevével együtt.",
    "Választhattok műfajt (mese, krimi, horror, sci-fi, szerelmes), ehhez illő kezdőmondatot kaptok.",
    "Titkos szavakkal mindenki kap egy szót, amit bele kell csempésznie a mondatába. A végén kiderül, ki mit kapott.",
    "Legalább három játékosnál a végén mindenki szavaz a legviccesebb mondatra (a sajátjára nem). A legtöbb szavazat nyer; szavazás nélkül nincs győztes."
  ],
  teamquiz: [
    "Két csapat ugyanazokra a feleletválasztós kérdésekre válaszol; az nyer, amelyiknek több jó válasza van.",
    "A csapatokat a gép sorsolja. Páratlan létszámnál a gép segíthet a kisebb csapatnak: minden kérdésnél kihúz két rossz választ, így sosem vezet félre.",
    "Beszéljétek meg a csapat saját csevegőjében (a másik csapat nem látja), és bökjetek egy válaszra. A csapat válasza akkor dől el, ha a csapat több mint fele ugyanazt választja.",
    "Ha mindkét csapat válaszolt, kiderül a helyes válasz, és jön a következő kérdés."
  ],
  spy: [
    "Mindenki ugyanazt a titkos helyszínt kapja, kivéve egy játékost: a kémet, aki nem tudja, hol vagytok.",
    "Sorban kérdeztek valakit a helyszínről; aki válaszolt, az kérdez legközelebb. Úgy kérdezz, hogy a kém ne jöjjön rá a helyszínre, de a többiek lássák, hogy te tudod.",
    "A beállított számú kérdés után (vagy ha a házigazda úgy dönt) mindenki szavaz, szerinte ki a kém.",
    "Ha a kém kapja a legtöbb szavazatot, még egyszer tippelhet a helyszínre: ha eltalálja, ő nyer, ha nem, a többiek. Ha más kapja a legtöbbet, vagy holtverseny van, a kém nyer.",
    "A kém a saját körében kérdezés helyett bármikor tippelhet a helyszínre: ha eltalálja, nyert, ha nem, a többiek nyertek."
  ],
  charades: [
    "Két csapat (négy főtől; háromnál mindenki magának játszik) felváltva jön. Egy körben a magyarázó annyi szót próbál kitaláltatni a csapatával, amennyit az idő enged; a magyarázó körről körre változik.",
    "Magyarázás: írásban magyarázol. A szót magát és a kártya tiltott szavait, bármilyen alakban, a gép nem engedi, és egy pontba kerülnek.",
    "Rajzolás: a vásznon rajzolod a szót, betűk nélkül. Mindkettőnél a csapatod beírja a tippjeit; a jó tipp egy pont, és jön a következő szó.",
    "Mutogatás: egy szobában játszva. Csak a magyarázó képernyője mutatja a szót; hang nélkül mutogatod, a csapat hangosan tippel, és a magyarázó bök a Kitalálták! gombra.",
    "Egy szót passzolni is lehet (pont nélkül). A másik csapat is látja a szót, hogy ellenőrizhesse. Vegyes: a három forma körről körre váltja egymást.",
    "Ha a csapatok nem egyformák, a kisebb csapat arányosan több időt kap (három a kettő ellen: 1,5-szer annyit). A több pont nyer."
  ],
  makao: [
    "Az nyer, akinek elsőként elfogy az összes lapja.",
    "32 lapos magyar kártya (öt főtől két pakli). Mindenki 5 lapot kap; a kezdőlap sosem hetes, ász vagy felső.",
    "Az asztalon lévő lapra azonos színű vagy azonos értékű (figurájú) lapot tehetsz.",
    "Hetes: a következő játékos 2 lapot húz, hacsak nem tesz rá ő is hetest. Minden újabb hetes 2-vel növeli a büntetést: 4, 6, 8…",
    "Ász: a következő játékos kimarad, hacsak nem tesz rá ő is ászt; akkor az utána következő marad ki. Akinek nincs ásza, magától kimarad.",
    "Felső: bármilyen lapra rátehető, és te mondod meg, milyen színnel kell folytatni. Hetesre és ászra válaszként nem jó. Egy újabb felsővel át lehet kérni a színt.",
    "A többi lapnak, az alsónak és a királynak sincs külön szerepe.",
    "Ha nem tudsz vagy nem akarsz tenni, húzol 1 lapot, és ezzel vége a körödnek: a húzott lapot legközelebb teheted le.",
    "Az utolsó előtti lapod letétele előtt bökj a Makaó! gombra. Ha elfelejted, 5 lapot húzol.",
    "Ha elfogy a talon, a letett lapokból keverünk újat. Aki leteszi az utolsó lapját, azonnal nyer, bármi is az a lap."
  ],
  zsir: [
    "Gyűjtsd a legtöbb zsírt: az ász és a tízes 10-10 pontot ér, összesen 80 pont van (öt fővel 160).",
    "Ketten egymás ellen, négyen párban játszotok (a párok egymással szemben ülnek, sorsolással). Hárman mindenki magának játszik, és két nyolcas kimarad. Öten is mindenki magának játszik, két paklival, és négy nyolcas marad ki.",
    "32 lapos magyar kártya (öt fővel két pakli). Mindenkinél 4 lap van, a többi a talon.",
    "Bármilyen lapot tehetsz, a szín nem számít. Az ütést az viszi, aki utoljára tett a hívott lappal azonos értékűt.",
    "A hetes bármelyik lapot helyettesíti, tehát mindent üt, amíg rá nem tesznek a hívott értékből vagy egy újabb hetest.",
    "Ha mindenki tett, és az ellenfél viszi az ütést, a hívó folytathatja a hívott értékkel vagy hetessel, és mindenki tesz még egy lapot. Ha nem folytatja, elengedi az ütést.",
    "Az ütés után mindenki 4 lapra egészíti ki a kezét a talonból, az ütés vivője kezdi, és ő is hív. Ha elfogyott a talon, a kézben lévő lapokat játsszátok ki.",
    "A több pont nyer. Egyenlőségnél (40–40) az nyer, aki az utolsó ütést vitte. Hárman vagy öten, ha az utolsó ütést nem az egyenlők egyike vitte, döntetlen."
  ],
  romi: [
    "Szabadulj meg az összes lapodtól úgy, hogy sorokat és csoportokat raksz le. A legkevesebb büntetőpont nyer.",
    "Két pakli francia kártya, öt főtől három; dzsóker nincs. Mindenki 14 lapot kap, a kezdő 15-öt. A kezdő nem húz, csak dob.",
    "A köröd: húzol a talonból (vagy felveszed a dobott lapot), leraksz, amit tudsz és akarsz, majd eldobsz egy lapot.",
    "Lerakható: legalább három egymást követő, azonos színű lap (kőr 5-6-7), vagy három-négy azonos értékű, különböző színű lap. Az ász állhat a kettes előtt vagy a király után, de a K-Á-2 nem sor.",
    "Pontok: az ász 11 (az Á-2-3 sorban 1), a 10-es, a bubi, a dáma és a király 10, a többi annyi, amennyi rajta áll.",
    "Az első lerakásodnak összesen legalább 51 pontosnak kell lennie. Utána bármilyen sort vagy csoportot lerakhatsz, és bármelyik lerakotthoz hozzátehetsz, a többiekéhez is.",
    "A legfelső dobott lapot csak akkor veheted fel, ha még abban a körben le is rakod. Az 51 pontba beleszámít.",
    "Úgy mész ki, hogy az utolsó lapodat eldobod, ezért egy lapnak mindig maradnia kell a dobáshoz.",
    "A többiek a kezükben maradt lapok pontjait kapják büntetésnek (az ász 11), vagy 100 pontot, ha még nem raktak le semmit. Ha a nyertes egyetlen körben rakta le minden lapját, ez duplán számít.",
    "Ha elfogy a talon, a dobott lapokból keverünk újat. Ha az is elfogy, a leosztás nyertes nélkül ér véget, és mindenki megszámolja a lapjait.",
    "A képernyőn: bökéssel jelölsz ki lapot, oldalra húzva áthelyezed. Amit leraksz, a dobásig még visszaveheted."
  ],
  tarka: [
    "Az nyer, akinek elsőként elfogy az összes lapja.",
    "108 lapos pakli négy színnel: számok 0-tól 9-ig, kimaradsz, fordító és +2 lapok, meg nyolc színkérő (a felük +4-es). Mindenki 7 lapot kap; a kezdőlap mindig szám.",
    "Az asztalon lévő lapra azonos színű, azonos számú vagy azonos jelű lapot tehetsz.",
    "Kimaradsz: a következő játékos kimarad. Fordító: megfordul a játék iránya; két játékosnál a másik kimarad.",
    "Színkérő: bármire rátehető, és te mondod meg, milyen színnel kell folytatni. +4: ugyanez, és a következő 4 lapot húz, de csak akkor teheted le, ha nincs a folytatandó színből lapod.",
    "A +2 és a +4 továbbadható, de csak azonossal: +2-re +2, +4-re +4. A lapok összeadódnak, és aki nem adja tovább, az összeset felhúzza és kimarad. Ha nincs ilyen lapod, ez magától megtörténik.",
    "Ha nem tudsz vagy nem akarsz tenni, húzol 1 lapot. Ha illik, rögtön leteheted vagy megtarthatod, különben vége a körödnek.",
    "Az utolsó előtti lapod letétele előtt bökj a Tarka! gombra. Ha elfelejted, 2 lapot húzol.",
    "Visszahívás: ha valaki leteszi az utolsó lapját, a következő játékos visszahívhatja a folytatandó színű fordítóval. A visszahívott 2 lapot húz, újra ő jön, és megfordul a játék iránya. Ha az utolsó lapja +2 vagy +4 volt, azért senki nem húz.",
    "Egy leosztás: az nyer, akinek elfogy a lapja. 200 vagy 500 pontig: a leosztás nyertese megkapja a többieknél maradt lapok pontjait: a szám annyi, amennyi rajta áll, a kimaradsz, a fordító és a +2 20, a színkérő és a +4 50 pont.",
    "Ha elfogy a talon, a letett lapokból keverünk újat."
  ],
  holdem: [
    "Nyerd el a többiek zsetonjait: vagy nálad van a végén a legjobb öt lap, vagy addig emelsz, amíg mindenki más bedobja.",
    "Egy 52 lapos francia pakli. Mindenki 1000 zsetonnal indul, ez csak a játékhoz kell, pénzhez nincs köze.",
    "Mindenki két titkos lapot kap. Középre öt nyílt lap kerül: először három (flop), aztán egy (turn), majd még egy (river). Ezek mindenkié.",
    "Az osztó (D) utáni két játékosnak előre tétet kell tennie: ez a kisvak és a nagyvak. Két játékosnál az osztó teszi a kisvakot. Az osztó leosztásonként változik, a vakok (kezdetben 10/20) 5 leosztásonként duplázódnak.",
    "Licitálni az első nyílt lapok előtt és minden újabb lépés után lehet. Bedobom: feladod a lapjaidat és azt, amit eddig betettél. Passz: tét nélkül maradsz játékban, ha nincs mit megadni. Megadom: kiegészíted a téted a legmagasabbra. Emelek: többet teszel, és erre a többieknek válaszolniuk kell.",
    "Az emelés legalább akkora, mint az előző emelés, és legalább a nagyvak. All in-t mindig mondhatsz.",
    "All in: minden zsetonodat beteszed, és a végéig játékban maradsz. Mindenkitől legfeljebb annyit nyerhetsz, amennyit te is betettél; a többi külön kasszába kerül, amiért a többiek játszanak.",
    "Ha a végén többen maradtak, megmutatjátok a lapjaitokat, és a két saját és öt közös lapból kirakható legjobb öt lap nyer. Egyforma lapoknál osztoztok a kasszán; a színek között nincs rangsor.",
    "A kombinációk a legjobbtól lefelé: royal flöss (azonos színű 10-B-D-K-Á), színsor (öt egymást követő azonos színű lap), póker (négy egyforma), full (drill és pár), flöss (öt azonos színű), sor (öt egymást követő; az ász alul és felül is állhat), drill (három egyforma), két pár, pár, magas lap.",
    "Azonos kombinációnál a magasabb lapok döntenek, a pár melletti lapok is.",
    "Akinek elfogy a zsetonja, kiesik. 10 vagy 20 leosztás után az nyer, akinek a legtöbb zsetonja van, vagy addig játszotok, amíg egyvalakinél lesz minden zseton."
  ],
  huszonegy: [
    "Gyűjts több pontot, mint a bank, de ne lépd túl a 21-et. A bankot mindig a gép adja.",
    "32 lapos magyar kártya (hat főtől két pakli), minden körben újrakeverve. Az ász 11, a király 4, a felső 3, az alsó 2 pont; a hetes, nyolcas, kilences és tízes annyi, amennyi rajta áll. Az ász mindig 11.",
    "Mindenki 100 zsetonnal indul, ez csak a játékhoz kell, pénzhez nincs köze. Tedd meg a tétet, és kapsz két lapot.",
    "Mindenki a bank ellen játszik, nem egymás ellen, ezért nem kell egymásra várni: egyszerre tesztek tétet és kértek lapot.",
    "Annyi lapot kérsz, amennyit akarsz, vagy megállsz. Megállni csak 15 ponttól lehet; pontosan 21-nél magától megállsz.",
    "21 fölött besokalltál, a téted azonnal elveszett. Két ász azonnal nyer, bármi van a banknál.",
    "Ha mindenki kész, a bank húz: 16 pontig köteles lapot húzni, 17-től megáll.",
    "Ha nyersz, a téteddel azonos zsetont kapsz, különben a téted elveszett. Egyenlőségnél a bank nyer, a bank két ásza pedig mindenkit megver, akinek nincs szintén két ásza.",
    "Akinek elfogy a zsetonja, kiesik. Az utolsó kör után (vagy ha már csak egy játékosnak van zsetonja) az nyer, akinek a legtöbb zsetonja van."
  ],
  blackjack: [
    "Gyűjts több pontot, mint a bank, de ne lépd túl a 21-et. A bankot mindig a gép adja.",
    "Francia kártya, hat 52 lapos pakli, minden körben újrakeverve. A kettestől a tízesig minden lap annyit ér, amennyi rajta áll, a bubi, a dáma és a király 10, az ász pedig 1 vagy 11, amelyik neked jobb.",
    "Mindenki 100 zsetonnal indul, ez csak a játékhoz kell, pénzhez nincs köze. Tedd meg a tétet, és kapsz két lapot; ekkor látod meg a bank két lapja közül az egyiket is.",
    "Mindenki a bank ellen játszik, nem egymás ellen, ezért nem kell egymásra várni: egyszerre tesztek tétet és játszotok.",
    "Annyi lapot kérsz, amennyit akarsz, és bármikor megállhatsz. 21-nél magától megállsz; 21 fölött besokalltál, a téted azonnal elveszett.",
    "Black jack: ha az első két lapod egy ász és egy tízes, bubi, dáma vagy király. Minden más 21-et megver, és a téted másfélszeresét fizeti, ötösre felfelé kerekítve.",
    "Duplázás: két lapnál megduplázhatod a tétet. Ekkor pontosan egy lapot kapsz még, és megállsz.",
    "Szétosztás: ha az első két lapod ugyanannyit ér, két külön kézre oszthatod, mindkettőhöz kapsz egy új lapot. A második kézre is ugyanakkora tét kell. Egyszer lehet osztani; szétosztott ászokhoz csak egy-egy lap jár, és az osztás utáni 21 nem black jack.",
    "Ha mindenki kész, a bank felfordítja a másik lapját: 16 pontig köteles lapot húzni, 17-től megáll.",
    "Ha nyersz, a téteddel azonos zsetont kapsz. Egyenlőségnél visszakapod a tétet. Ha a banknak black jackje van, az a black jacken kívül mindent megver, de csak az eredeti tétedet viszi el, a duplázással vagy szétosztással hozzátettet nem.",
    "Akinek elfogy a zsetonja, kiesik. Az utolsó kör után (vagy ha már csak egy játékosnak van zsetonja) az nyer, akinek a legtöbb zsetonja van."
  ]
};
function $(r, e) {
  return (e.toLowerCase().startsWith("hu") ? H : u)[r] ?? u[r] ?? [];
}
const g = {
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
  five_bonus: "5 of a kind bonus",
  joker: "Joker! 5 of a kind again",
  rules: "Rules",
  close: "Close",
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
  guess_tag: "Guess",
  change_once: "You can change your answer once, until everyone has answered.",
  reason_story: "",
  story_done: "The story is ready",
  draw_pick: "Pick a word to draw",
  draw_own: "Or your own word",
  draw_go: "Draw it",
  draw_picking: "{name} is choosing a word…",
  draw_drawing: "{name} is drawing",
  draw_you_draw: "Draw: {word}",
  draw_guess_placeholder: "Your guess",
  draw_close: "{text} – close!",
  draw_found: "{name} found it! ✅",
  draw_you_found: "You found it: {word} ✅",
  draw_was: "It was: {word}",
  draw_by: "Drawn by {name}",
  draw_undo: "Undo",
  draw_clear: "Clear",
  draw_end: "Give up",
  confirm_draw_end: "End this drawing? Nobody gets more points for it.",
  draw_round: "Round {n} of {total}",
  draw_letters: "{n} letters",
  draw_full: "The drawing is full",
  story_first: "Start the story after this opening:",
  story_continue: "Continue the story. You only see this:",
  story_placeholder: "Write the next sentence",
  story_send: "Add",
  story_written: "Sentences: {n} of {total}",
  story_waiting: "{name} is writing…",
  story_next: "After them: {names}",
  story_title: "Our story",
  story_copy: "Copy story",
  story_copied: "Copied",
  story_word: "Your secret word: {word}",
  story_word_hint: "Work it into your sentence; the others find out at the end.",
  story_vote: "Vote for the funniest sentence (not your own)",
  story_voted: "Your vote is in. Waiting for {names}",
  story_votes: "{n} votes",
  story_used: "used",
  reason_votes: "Most votes",
  genre_fairy: "Fairy tale",
  genre_crime: "Mystery",
  genre_horror: "Spooky",
  genre_scifi: "Sci-fi",
  genre_love: "Love story",
  reason_spy_guessed: "The spy named the place",
  reason_spy_wrong: "The spy guessed the wrong place",
  reason_spy_caught: "The spy was caught",
  reason_spy_escaped: "The spy got away",
  spy_you_are: "You are the spy! 🕵️",
  spy_you_are_hint: "Find out the place from the questions, and don't give yourself away.",
  spy_place: "The place: {place}",
  spy_place_hint: "One of you is the spy and doesn't know it. Ask so that the spy can't guess.",
  spy_asked: "Questions: {n} of {total}",
  spy_ask_to: "Ask someone:",
  spy_ask_placeholder: "Your question",
  spy_send: "Send",
  spy_answer_to: "{name} asks you:",
  spy_answer_placeholder: "Your answer",
  spy_asking: "{name} is asking…",
  spy_answering: "{name} is answering…",
  spy_guess_now: "Guess the place now",
  spy_guess_pick: "Which place is it? A wrong guess loses.",
  spy_guess_cancel: "Not yet",
  spy_vote: "Who is the spy? Vote:",
  spy_voted: "Your vote is in. Waiting for {names}",
  spy_caught: "{name} was caught as the spy and gets one guess at the place",
  spy_was: "The spy was: {name}",
  spy_place_was: "The place was: {place}",
  spy_guessed_place: "The spy guessed: {place}",
  spy_votes: "Who suspected whom",
  spy_no_vote: "did not vote",
  spy_places: "Possible places",
  team_a: "Blue team",
  team_b: "Red team",
  team_yours: "Your team: {team}",
  team_helper: "🤖 The computer helps the smaller team",
  team_hint: "🤖 The computer struck out two wrong answers",
  team_locked: "Your team answered: {answer}",
  team_other_done: "The other team has answered",
  team_other_thinking: "The other team is thinking",
  team_majority: "The answer is locked when more than half of the team picks it.",
  team_chat_placeholder: "Message to your team",
  team_score: "{a} – {b}",
  team_both: "Both teams: {answer}",
  charades_say: "Say it",
  charades_draw: "Draw it",
  charades_act: "Act it",
  charades_turn: "Turn {n} of {total}",
  charades_next: "Next: {name}, {n} seconds",
  charades_start: "Start",
  charades_hint_say: "Write clues for your team. The word and the forbidden words (in any form) cost a point.",
  charades_hint_draw: "Draw the words for your team. No letters!",
  charades_hint_act: "Everyone in one room: act the words out, your team guesses aloud. Tap when they got it.",
  charades_watch: "The other team is explaining:",
  charades_forbidden: "Forbidden:",
  charades_guess_it: "Guess the word!",
  charades_guess_aloud: "Guess aloud!",
  charades_clue: "Your clue",
  charades_send: "Send",
  charades_got: "Got it!",
  charades_pass: "Pass",
  charades_taboo: "{word}: forbidden word, −1 point",
  charades_passed: "{word}: passed",
  charades_last: "{name} got {n} words found",
  suit_h: "Hearts",
  suit_b: "Bells",
  suit_l: "Leaves",
  suit_a: "Acorns",
  rank_7: "seven",
  rank_8: "eight",
  rank_9: "nine",
  rank_T: "ten",
  rank_U: "under",
  rank_O: "over",
  rank_K: "king",
  rank_A: "ace",
  card_short_U: "U",
  card_short_O: "O",
  card_short_K: "K",
  card_short_A: "A",
  card_spring: "SPRING",
  card_summer: "SUMMER",
  card_autumn: "AUTUMN",
  card_winter: "WINTER",
  french_s: "Spades",
  french_h: "Hearts",
  french_d: "Diamonds",
  french_c: "Clubs",
  french_A: "ace",
  french_J: "jack",
  french_Q: "queen",
  french_K: "king",
  french_joker_red: "Red joker",
  french_joker_black: "Black joker",
  cards_n: "{n} cards",
  talon: "Talon: {n}",
  reason_cards_out: "Out of cards",
  reason_stuck: "No cards left to draw",
  reason_last_trick: "Tied: the last trick decides",
  makao_asked: "Suit asked for:",
  makao_pick_suit: "Which suit do you ask for?",
  makao_hint_ace: "Answer with an ace, or miss your turn.",
  makao_hint_seven: "Answer with a seven, or draw {n} cards.",
  makao_call: "Makaó!",
  makao_call_hint: "Tap Makaó! before you play your last but one card, or you draw 5.",
  makao_draw: "Draw {n}",
  makao_miss: "Miss the turn",
  makao_log_play: "{name}: {card}",
  makao_log_over: "{name}: {card}, asks for {suit}",
  makao_log_draw: "{name} drew {n}",
  makao_log_missed: "{name} missed a turn",
  makao_log_makao: "{name}: Makaó! 📣",
  makao_log_forgot: "{name} forgot to call makaó: {n} cards drawn",
  zsir_last: "Last trick: {name}, {n} pts",
  zsir_lead: "Next to lead: {name}",
  zsir_ask: "{name} is winning. Go on with a marked card, or let it go?",
  zsir_stop: "Let it go",
  reason_penalty: "Fewest penalty points",
  romi_deal: "Deal {n} of {total}",
  romi_draw_hint: "Tap the stock, or the discard to put it down at once.",
  romi_start_hint: "You start with 15 cards: discard one, or put down melds first.",
  romi_play_hint: "Select cards to put them down, or one card to discard it.",
  romi_stock: "Stock: {n}",
  romi_pile: "Discard",
  romi_pile_empty: "No discard yet",
  romi_take_back: "Put the discard back",
  romi_by_suit: "By suit",
  romi_by_rank: "By rank",
  romi_down: "Put down · {n} pts",
  romi_down_empty: "Put down",
  romi_discard: "Discard: {card}",
  romi_discard_empty: "Discard",
  romi_staged: "To put down: {n} pts",
  romi_staged_opening: "To put down: {n} of {min} pts",
  romi_undo: "Take back",
  romi_need_opening: "The first melds must be worth {min} points together.",
  romi_need_use: "Put the {card} you took down in this turn, or put it back.",
  romi_add_hint: "Tap a marked meld to add the selected cards.",
  romi_wait_hint: "You can already sort your cards and prepare melds.",
  romi_table_empty: "Nothing has been put down yet.",
  romi_opened: "has put down melds",
  romi_log_discard: "{name} discarded: {card}",
  romi_log_take: "took the {card}",
  romi_log_melds: "melds put down: {n}",
  romi_log_adds: "cards added: {n}",
  romi_log_skipped: "{name} was skipped",
  romi_result: "Deal {n}: {name} went out",
  romi_result_none: "Deal {n}: the stock ran out, nobody won",
  romi_at_once: "All cards in one turn: double penalty",
  romi_not_opened: "put nothing down",
  romi_total: "Total",
  romi_drag_hint: "Drag a card sideways to move it.",
  tarka_r: "red",
  tarka_y: "yellow",
  tarka_g: "green",
  tarka_b: "blue",
  tarka_sym_S: "skip",
  tarka_sym_R: "reverse",
  tarka_sym_D: "draw two",
  tarka_wC: "colour change",
  tarka_wF: "draw four",
  tarka_colour: "Colour to follow:",
  tarka_pick: "Which colour do you ask for?",
  tarka_dir: "Direction of play",
  tarka_deal: "Deal {n} · to {target} points",
  tarka_hint_penalty: "Pass it on with the same card, or draw {n}.",
  tarka_hint_drawn: "You can play the card you drew, or keep it.",
  tarka_hint_back: "{name} has no cards left. Call them back with your reverse?",
  tarka_call: "Tarka!",
  tarka_call_hint: "Tap Tarka! before you play your last but one card, or you draw 2.",
  tarka_draw: "Draw {n}",
  tarka_keep: "Keep it",
  tarka_let_go: "Let them win",
  tarka_log_play: "{name}: {card}",
  tarka_log_wild: "{name}: {card}, asks for {colour}",
  tarka_log_draw: "{name} drew {n}",
  tarka_log_missed: "{name} missed a turn",
  tarka_log_call: "{name}: Tarka! 📣",
  tarka_log_forgot: "{name} forgot to call Tarka: {n} cards drawn",
  tarka_log_back: "{name} was called back: {n} cards drawn",
  tarka_result: "Deal {n}: {name} won, +{points} points",
  tarka_result_none: "Deal {n}: nobody won",
  reason_bank: "The bank won every chip",
  h21_round: "Round {n} of {total}",
  h21_bet: "How many chips do you bet?",
  h21_all_in: "All in ({n})",
  h21_draw: "Draw a card",
  h21_stand: "Stand",
  h21_stand_from: "You can stand from {n} points.",
  h21_hand: "Your hand: {n} points, bet: {bet}",
  h21_wait: "The bank draws once everyone is done.",
  h21_bank: "Bank",
  h21_bank_idle: "The bank did not have to draw.",
  h21_result: "Result of round {n}",
  h21_points: "{n} points",
  h21_aces: "Two aces!",
  h21_bust: "Over 21",
  h21_state_bet: "betting",
  h21_state_play: "drawing",
  h21_state_stand: "stands",
  h21_state_bust: "over 21",
  h21_state_aces: "two aces",
  h21_state_sat_out: "sits out",
  h21_state_broke: "out of chips",
  bj_hand: "Your hand: {n} points, bet: {bet}",
  bj_hand_of: "Hand {i}: {n} points, bet: {bet}",
  bj_open: "The bank's open card",
  bj_draw: "Hit",
  bj_double: "Double",
  bj_split: "Split",
  bj_blackjack: "Black jack!",
  bj_push: "Tie",
  bj_state_play: "playing",
  bj_state_done: "done",
  reason_chips: "Every chip is in one hand",
  hold_deal: "Deal {n} of {total} · blinds {small}/{big}",
  hold_deal_open: "Deal {n} · blinds {small}/{big}",
  hold_dealer: "Dealer",
  hold_pot: "Pot: {n}",
  hold_hand: "Your cards",
  hold_out: "You folded. You can follow the rest of the deal.",
  hold_broke_me: "You are out of chips. You can follow the game.",
  hold_fold: "Fold",
  hold_check: "Check",
  hold_call: "Call {n}",
  hold_call_all: "Call, all in ({n})",
  hold_raise: "Raise to {n}",
  hold_bet: "Bet {n}",
  hold_all_in: "All in ({n})",
  hold_less: "Less",
  hold_more: "More",
  hold_amount: "Amount",
  hold_min: "Minimum",
  hold_half: "Half pot",
  hold_full: "Pot",
  hold_max: "All in",
  hold_did_fold: "folded",
  hold_did_check: "checked",
  hold_did_call: "called",
  hold_did_raise: "raised",
  hold_did_small: "small blind",
  hold_did_big: "big blind",
  hold_state_all_in: "all in",
  hold_state_broke: "out of chips",
  hold_result: "Deal {n}: the result",
  hold_no_show: "Everyone else folded, so the cards stay secret.",
  hold_continue: "Go on",
  hold_previous: "Previous deal: {names}",
  hold_rank_high: "High card",
  hold_rank_pair: "Pair",
  hold_rank_two_pair: "Two pair",
  hold_rank_three: "Three of a kind",
  hold_rank_straight: "Straight",
  hold_rank_flush: "Flush",
  hold_rank_full: "Full house",
  hold_rank_four: "Four of a kind",
  hold_rank_straight_flush: "Straight flush",
  hold_rank_royal: "Royal flush"
}, E = {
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
  five_bonus: "Nagypóker bónusz",
  joker: "Joker! Újra nagypóker",
  rules: "Játékszabály",
  close: "Bezárás",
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
  guess_tag: "Tipp",
  change_once: "Egyszer még módosíthatod a válaszod, amíg mindenki nem válaszolt.",
  reason_story: "",
  story_done: "Kész a történet",
  draw_pick: "Válassz egy szót, amit lerajzolsz",
  draw_own: "Vagy egy saját szó",
  draw_go: "Ezt rajzolom",
  draw_picking: "{name} szót választ…",
  draw_drawing: "{name} rajzol",
  draw_you_draw: "Rajzold le: {word}",
  draw_guess_placeholder: "Mi lehet ez?",
  draw_close: "{text} – közel jársz!",
  draw_found: "{name} kitalálta! ✅",
  draw_you_found: "Kitaláltad: {word} ✅",
  draw_was: "A megoldás: {word}",
  draw_by: "Rajzolta: {name}",
  draw_undo: "Vissza",
  draw_clear: "Törlés",
  draw_end: "Feladom",
  confirm_draw_end: "Befejezed ezt a rajzot? Erre már senki nem kap pontot.",
  draw_round: "{n}. kör / {total}",
  draw_letters: "{n} betű",
  draw_full: "Betelt a rajz",
  story_first: "Folytasd a történetet ez után a kezdés után:",
  story_continue: "Folytasd a történetet. Csak ennyit látsz belőle:",
  story_placeholder: "Írd meg a következő mondatot",
  story_send: "Hozzáírom",
  story_written: "Mondatok: {n} / {total}",
  story_waiting: "{name} ír…",
  story_next: "Utána: {names}",
  story_title: "A közös történetünk",
  story_copy: "Történet másolása",
  story_copied: "Kimásolva",
  story_word: "A titkos szavad: {word}",
  story_word_hint: "Csempészd bele a mondatodba; a többiek csak a végén tudják meg.",
  story_vote: "Szavazz a legviccesebb mondatra (a sajátodra nem lehet)",
  story_voted: "Leadtad a szavazatod. Várjuk: {names}",
  story_votes: "{n} szavazat",
  story_used: "benne van",
  reason_votes: "A legtöbb szavazat",
  genre_fairy: "Mese",
  genre_crime: "Krimi",
  genre_horror: "Horror",
  genre_scifi: "Sci-fi",
  genre_love: "Szerelmes",
  reason_spy_guessed: "A kém kitalálta a helyszínt",
  reason_spy_wrong: "A kém rossz helyszínt tippelt",
  reason_spy_caught: "Lebukott a kém",
  reason_spy_escaped: "A kém megúszta",
  spy_you_are: "Te vagy a kém! 🕵️",
  spy_you_are_hint: "Találd ki a kérdésekből a helyszínt, és ne bukj le.",
  spy_place: "A helyszín: {place}",
  spy_place_hint: "Egyikőtök a kém, ő nem tudja. Úgy kérdezz, hogy ne jöjjön rá.",
  spy_asked: "Kérdések: {n} / {total}",
  spy_ask_to: "Kérdezz valakit:",
  spy_ask_placeholder: "A kérdésed",
  spy_send: "Küldés",
  spy_answer_to: "{name} kérdezi tőled:",
  spy_answer_placeholder: "A válaszod",
  spy_asking: "{name} kérdez…",
  spy_answering: "{name} válaszol…",
  spy_guess_now: "Tippelek a helyszínre",
  spy_guess_pick: "Melyik a helyszín? Ha rossz, vesztettél.",
  spy_guess_cancel: "Még nem",
  spy_vote: "Ki a kém? Szavazz:",
  spy_voted: "Leadtad a szavazatod. Várjuk: {names}",
  spy_caught: "{name} lebukott, de még egyszer tippelhet a helyszínre",
  spy_was: "A kém: {name}",
  spy_place_was: "A helyszín: {place}",
  spy_guessed_place: "A kém tippje: {place}",
  spy_votes: "Ki kit gondolt kémnek",
  spy_no_vote: "nem szavazott",
  spy_places: "Lehetséges helyszínek",
  team_a: "Kék csapat",
  team_b: "Piros csapat",
  team_yours: "A csapatod: {team}",
  team_helper: "🤖 A kisebb csapatnak a gép segít",
  team_hint: "🤖 A gép kihúzott két rossz választ",
  team_locked: "A csapatod válasza: {answer}",
  team_other_done: "A másik csapat már válaszolt",
  team_other_thinking: "A másik csapat gondolkodik",
  team_majority: "A válasz akkor dől el, ha a csapat több mint fele azt választja.",
  team_chat_placeholder: "Üzenet a csapatnak",
  team_score: "{a} – {b}",
  team_both: "Mindkét csapat: {answer}",
  charades_say: "Magyarázás",
  charades_draw: "Rajzolás",
  charades_act: "Mutogatás",
  charades_turn: "{n}. kör / {total}",
  charades_next: "Következik: {name}, {n} másodperc",
  charades_start: "Indulhat",
  charades_hint_say: "Írj magyarázatot a csapatodnak. A szó és a tiltott szavak (bármilyen alakban) egy pontba kerülnek.",
  charades_hint_draw: "Rajzold le a szavakat a csapatodnak. Betűt nem írhatsz!",
  charades_hint_act: "Egy szobában vagytok: mutogasd el a szavakat, a csapatod hangosan tippel. Bökj, ha kitalálták.",
  charades_watch: "A másik csapat ezt magyarázza:",
  charades_forbidden: "Tiltott:",
  charades_guess_it: "Találd ki a szót!",
  charades_guess_aloud: "Tippeljetek hangosan!",
  charades_clue: "A magyarázatod",
  charades_send: "Küldés",
  charades_got: "Kitalálták!",
  charades_pass: "Passz",
  charades_taboo: "{word}: tiltott szó, −1 pont",
  charades_passed: "{word}: passz",
  charades_last: "{name} körében {n} szót találtak ki",
  suit_h: "Piros",
  suit_b: "Tök",
  suit_l: "Zöld",
  suit_a: "Makk",
  rank_7: "hetes",
  rank_8: "nyolcas",
  rank_9: "kilences",
  rank_T: "tízes",
  rank_U: "alsó",
  rank_O: "felső",
  rank_K: "király",
  rank_A: "ász",
  card_short_U: "Al",
  card_short_O: "Fe",
  card_short_K: "Ki",
  card_short_A: "Ász",
  card_spring: "TAVASZ",
  card_summer: "NYÁR",
  card_autumn: "ŐSZ",
  card_winter: "TÉL",
  french_s: "Pikk",
  french_h: "Kőr",
  french_d: "Káró",
  french_c: "Treff",
  french_A: "ász",
  french_J: "bubi",
  french_Q: "dáma",
  french_K: "király",
  french_joker_red: "Piros dzsóker",
  french_joker_black: "Fekete dzsóker",
  cards_n: "{n} lap",
  talon: "Talon: {n}",
  reason_cards_out: "Elfogytak a lapok",
  reason_stuck: "Nincs több húzható lap",
  reason_last_trick: "Egyenlő pontszám: az utolsó ütés döntött",
  makao_asked: "Kért szín:",
  makao_pick_suit: "Milyen színt kérsz?",
  makao_hint_ace: "Tegyél rá ászt, vagy kimaradsz.",
  makao_hint_seven: "Tegyél rá hetest, vagy húzz {n} lapot.",
  makao_call: "Makaó!",
  makao_call_hint: "Az utolsó előtti lapod előtt bökj a Makaó! gombra, különben 5 lapot húzol.",
  makao_draw: "Húzok {n} lapot",
  makao_miss: "Kimaradok",
  makao_log_play: "{name}: {card}",
  makao_log_over: "{name}: {card}, kért szín: {suit}",
  makao_log_draw: "{name}: {n} lap húzva",
  makao_log_missed: "{name}: kimaradt",
  makao_log_makao: "{name}: Makaó! 📣",
  makao_log_forgot: "{name}: elmaradt a makaó, {n} lap büntetés",
  zsir_last: "Előző ütés: {name}, {n} pont",
  zsir_lead: "Hív: {name}",
  zsir_ask: "Most {name} viszi. Folytatod egy kijelölt lappal, vagy elengeded?",
  zsir_stop: "Elengedem",
  reason_penalty: "Legkevesebb büntetőpont",
  romi_deal: "{n}. leosztás / {total}",
  romi_draw_hint: "Bökj a talonra, vagy a dobott lapra, ha rögtön lerakod.",
  romi_start_hint: "15 lappal kezdesz: dobj el egyet, vagy előbb rakj le.",
  romi_play_hint: "Jelöld ki a lerakandó lapokat, vagy egy lapot az eldobáshoz.",
  romi_stock: "Talon: {n}",
  romi_pile: "Dobott lap",
  romi_pile_empty: "Még nincs dobott lap",
  romi_take_back: "Visszateszem a dobott lapot",
  romi_by_suit: "Szín szerint",
  romi_by_rank: "Érték szerint",
  romi_down: "Lerakom · {n} pont",
  romi_down_empty: "Lerakom",
  romi_discard: "Eldobom: {card}",
  romi_discard_empty: "Eldobom",
  romi_staged: "Lerakásra kész: {n} pont",
  romi_staged_opening: "Lerakásra kész: {n} / {min} pont",
  romi_undo: "Visszaveszem",
  romi_need_opening: "Az első lerakásnak összesen legalább {min} pontosnak kell lennie.",
  romi_need_use: "A felvett lapot ({card}) még ebben a körben le kell raknod, vagy tedd vissza.",
  romi_add_hint: "Bökj egy megjelölt sorra vagy csoportra, és hozzáteszed a kijelölt lapokat.",
  romi_wait_hint: "Közben már rendezheted a lapjaidat, és előkészítheted a lerakást.",
  romi_table_empty: "Még senki nem rakott le.",
  romi_opened: "már lerakott",
  romi_log_discard: "{name} eldobta: {card}",
  romi_log_take: "felvette: {card}",
  romi_log_melds: "lerakás: {n}",
  romi_log_adds: "hozzátett lap: {n}",
  romi_log_skipped: "{name} kimaradt",
  romi_result: "{n}. leosztás: {name} kiment",
  romi_result_none: "{n}. leosztás: elfogyott a talon, senki nem nyert",
  romi_at_once: "Egyszerre rakott le mindent: dupla büntetőpont",
  romi_not_opened: "nem rakott le",
  romi_total: "Összesen",
  romi_drag_hint: "Egy lapot oldalra húzva áthelyezhetsz.",
  tarka_r: "piros",
  tarka_y: "sárga",
  tarka_g: "zöld",
  tarka_b: "kék",
  tarka_sym_S: "kimaradsz",
  tarka_sym_R: "fordító",
  tarka_sym_D: "+2",
  tarka_wC: "színkérő",
  tarka_wF: "+4",
  tarka_colour: "Folytatni kell:",
  tarka_pick: "Milyen színt kérsz?",
  tarka_dir: "A játék iránya",
  tarka_deal: "{n}. leosztás · {target} pontig",
  tarka_hint_penalty: "Add tovább ugyanilyen lappal, vagy húzz {n} lapot.",
  tarka_hint_drawn: "A húzott lapot leteheted, vagy megtarthatod.",
  tarka_hint_back: "{name}: elfogyott a lapja. Visszahívod a fordítóddal?",
  tarka_call: "Tarka!",
  tarka_call_hint: "Az utolsó előtti lapod előtt bökj a Tarka! gombra, különben 2 lapot húzol.",
  tarka_draw: "Húzok {n} lapot",
  tarka_keep: "Megtartom",
  tarka_let_go: "Hadd nyerjen",
  tarka_log_play: "{name}: {card}",
  tarka_log_wild: "{name}: {card}, kért szín: {colour}",
  tarka_log_draw: "{name}: {n} lap húzva",
  tarka_log_missed: "{name}: kimaradt",
  tarka_log_call: "{name}: Tarka! 📣",
  tarka_log_forgot: "{name}: elmaradt a Tarka, {n} lap büntetés",
  tarka_log_back: "{name}: visszahívva, {n} lap húzva",
  tarka_result: "{n}. leosztás: {name} nyert, +{points} pont",
  tarka_result_none: "{n}. leosztás: senki nem nyert",
  reason_bank: "A bank minden zsetont elnyert",
  h21_round: "{n}. kör ({total} közül)",
  h21_bet: "Mennyi zsetont teszel fel?",
  h21_all_in: "Mindet ({n})",
  h21_draw: "Lapot kérek",
  h21_stand: "Megállok",
  h21_stand_from: "Megállni {n} ponttól lehet.",
  h21_hand: "A lapjaid: {n} pont, tét: {bet}",
  h21_wait: "Ha mindenki kész, a bank húz.",
  h21_bank: "Bank",
  h21_bank_idle: "A banknak nem kellett húznia.",
  h21_result: "{n}. kör eredménye",
  h21_points: "{n} pont",
  h21_aces: "Két ász!",
  h21_bust: "Besokallt",
  h21_state_bet: "tétet tesz",
  h21_state_play: "lapot kér",
  h21_state_stand: "megállt",
  h21_state_bust: "besokallt",
  h21_state_aces: "két ász",
  h21_state_sat_out: "kimarad",
  h21_state_broke: "elfogyott a zsetonja",
  bj_hand: "A lapjaid: {n} pont, tét: {bet}",
  bj_hand_of: "{i}. kéz: {n} pont, tét: {bet}",
  bj_open: "A bank nyitott lapja",
  bj_draw: "Lapot kérek",
  bj_double: "Duplázok",
  bj_split: "Szétosztom",
  bj_blackjack: "Black jack!",
  bj_push: "Döntetlen",
  bj_state_play: "játszik",
  bj_state_done: "kész",
  reason_chips: "Minden zseton egy kézben",
  hold_deal: "{n}. leosztás / {total} · vakok: {small}/{big}",
  hold_deal_open: "{n}. leosztás · vakok: {small}/{big}",
  hold_dealer: "Osztó",
  hold_pot: "Kassza: {n}",
  hold_hand: "A lapjaid",
  hold_out: "Bedobtad a lapjaidat. A leosztást végignézheted.",
  hold_broke_me: "Elfogytak a zsetonjaid. A játékot végignézheted.",
  hold_fold: "Bedobom",
  hold_check: "Passz",
  hold_call: "Megadom: {n}",
  hold_call_all: "Megadom, all in ({n})",
  hold_raise: "Emelek: {n}",
  hold_bet: "Nyitok: {n}",
  hold_all_in: "All in ({n})",
  hold_less: "Kevesebb",
  hold_more: "Több",
  hold_amount: "Összeg",
  hold_min: "Minimum",
  hold_half: "Fél kassza",
  hold_full: "Kassza",
  hold_max: "All in",
  hold_did_fold: "bedobta",
  hold_did_check: "passzolt",
  hold_did_call: "megadta",
  hold_did_raise: "emelt",
  hold_did_small: "kisvak",
  hold_did_big: "nagyvak",
  hold_state_all_in: "all in",
  hold_state_broke: "elfogyott a zsetonja",
  hold_result: "{n}. leosztás eredménye",
  hold_no_show: "Mindenki más bedobta, ezért a lapok titokban maradnak.",
  hold_continue: "Tovább",
  hold_previous: "Előző leosztás: {names}",
  hold_rank_high: "Magas lap",
  hold_rank_pair: "Pár",
  hold_rank_two_pair: "Két pár",
  hold_rank_three: "Drill",
  hold_rank_straight: "Sor",
  hold_rank_flush: "Flöss",
  hold_rank_full: "Full",
  hold_rank_four: "Póker",
  hold_rank_straight_flush: "Színsor",
  hold_rank_royal: "Royal flöss"
};
function z(r) {
  const e = r.toLowerCase().startsWith("hu") ? E : g;
  return (a, t) => {
    let s = e[a] ?? g[a] ?? a;
    if (t)
      for (const [l, n] of Object.entries(t)) s = s.replaceAll(`{${l}}`, String(n));
    return s;
  };
}
const b = {
  tictactoe: () => import("./tictactoe-BMmJHgeb.js"),
  connect4: () => import("./connect4-B7HzXFaG.js"),
  reversi: () => import("./reversi-2Yht6DMT.js"),
  battleship: () => import("./battleship-BEI2T8SX.js"),
  dots: () => import("./dots-BSj7DnGg.js"),
  chess: () => import("./chess-CVhsqQvk.js"),
  rps: () => import("./rps-Bgi05fiz.js"),
  quiz: () => import("./quiz-DBVa2d_g.js"),
  wordguess: () => import("./wordguess-Cs4kkl2H.js"),
  dice: () => import("./dice-CGXmhoDc.js"),
  whoami: () => import("./whoami-Ci_WkA9C.js"),
  sketch: () => import("./sketch-B65N_4aT.js"),
  story: () => import("./story-CwKcxuti.js"),
  teamquiz: () => import("./teamquiz--0UqwG6C.js"),
  spy: () => import("./spy-DVm3i24o.js"),
  charades: () => import("./charades-BbkfrbdH.js"),
  makao: () => import("./makao-UKm0fNeo.js"),
  zsir: () => import("./zsir-BgVeObra.js"),
  huszonegy: () => import("./huszonegy-B4OYdywN.js"),
  blackjack: () => import("./blackjack-kscM6Nw3.js"),
  romi: () => import("./romi-CPLtXSwM.js"),
  tarka: () => import("./tarka-CE9C-1qk.js"),
  holdem: () => import("./holdem-CptTu4gX.js")
}, S = "M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z", K = "M15.07,11.25L14.17,12.17C13.45,12.89 13,13.5 13,15H11V14.5C11,13.39 11.45,12.39 12.17,11.67L13.41,10.41C13.78,10.05 14,9.55 14,9C14,7.89 13.1,7 12,7A2,2 0 0,0 10,9H8A4,4 0 0,1 12,5A4,4 0 0,1 16,9C16,9.88 15.64,10.67 15.07,11.25M13,19H11V17H13M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12C22,6.47 17.5,2 12,2Z", k = class k extends w {
  constructor() {
    super(...arguments), this.me = "", this.language = "en", this.gameTitle = "", this.drawOffers = !1, this.nameOf = (e) => e, this._loaded = /* @__PURE__ */ new Set(), this._rules = !1, this._t = z("en");
  }
  willUpdate(e) {
    e.has("language") && (this._t = z(this.language));
    const a = this.game?.type;
    a && !this._loaded.has(a) && b[a] && v(b[a]).then(() => this._loaded = /* @__PURE__ */ new Set([...this._loaded, a]));
  }
  _emit(e, a) {
    this.dispatchEvent(new CustomEvent("game-action", { detail: { action: e, move: a }, bubbles: !0, composed: !0 }));
  }
  _status() {
    const e = this.game, a = this._t, t = e.players.find((s) => s !== this.me) ?? e.invited_by;
    switch (e.status) {
      case "invited":
        return e.invited_by === this.me ? a("waiting", { name: this.nameOf(t) }) : a("invited", { name: this.nameOf(e.invited_by) });
      case "declined":
        return a("declined");
      case "cancelled":
        return a("cancelled");
      case "finished": {
        const s = e.players.length === 1 ? a("solo_over") : e.reason === "story" ? a("story_done") : e.winners && e.winners.length > 1 ? e.winners.includes(this.me) ? a("you_won") : a("they_won", { name: e.winners.map((n) => this.nameOf(n)).join(", ") }) : e.winner ? e.winner === this.me ? a("you_won") : a("they_won", { name: this.nameOf(e.winner) }) : a("draw"), l = e.reason ? a(`reason_${e.reason}`) : "";
        return l && !l.startsWith("reason_") ? `${s} · ${l}` : s;
      }
      default:
        return e.turn.includes(this.me) ? a("your_turn") : e.turn.length > 1 ? a("waiting_for", { names: e.turn.map((s) => this.nameOf(s)).join(", ") }) : a("their_turn", { name: this.nameOf(e.turn[0] ?? t) });
    }
  }
  _actions() {
    const e = this.game, a = this._t, t = e.seat !== null;
    if (e.status === "invited")
      return e.invited_by === this.me ? o`<button class="btn" @click=${() => this._emit("cancel")}>${a("cancel")}</button>` : d;
    if (e.status === "finished")
      return t ? o`<button class="btn primary" @click=${() => this._emit("rematch")}>${a("rematch")}</button>` : d;
    if (e.status !== "active" || !t) return d;
    let s = d;
    if (this.drawOffers && (e.draw_offer && e.draw_offer !== this.me ? s = o`<div class="offer">
          <span>${a("draw_offered_by", { name: this.nameOf(e.draw_offer) })}</span>
          <button class="btn" @click=${() => this._emit("draw_decline")}>${a("decline_draw")}</button>
          <button class="btn primary" @click=${() => this._emit("draw_accept")}>${a("accept_draw")}</button>
        </div>` : e.draw_offer === this.me ? s = o`<span class="muted">${a("draw_offered")}</span>` : s = o`<button class="btn" @click=${() => this._emit("draw_offer")}>${a("offer_draw")}</button>`), e.lobby) {
      const l = e.seat === 0 && e.turn.length && !e.turn.includes(this.me) ? o`<button
              class="btn"
              @click=${() => {
        const n = e.turn.map((h) => this.nameOf(h)).join(", ");
        window.confirm(a("confirm_skip", { names: n })) && this._emit("move", { skip: !0 });
      }}
            >
              ${a("skip")}
            </button>` : d;
      return o`${l}
        <button
          class="btn danger"
          @click=${() => {
        window.confirm(a("confirm_quit")) && this._emit("resign");
      }}
        >
          ${a("quit")}
        </button>`;
    }
    return o`${s}
      <button
        class="btn danger"
        @click=${() => {
      window.confirm(a("confirm_resign")) && this._emit("resign");
    }}
      >
        ${a("resign")}
      </button>`;
  }
  _board() {
    const e = this.game;
    if (!e.state) return o``;
    if (!this._loaded.has(e.type)) return o`<div class="loading">…</div>`;
    const a = T(`family-chat-board-${e.type}`);
    return M`<${a}
      .gameId=${e.id}
      .state=${e.state}
      .seat=${e.seat}
      .myTurn=${e.status === "active" && e.turn.includes(this.me)}
      .active=${e.status === "active"}
      .players=${e.players}
      .t=${this._t}
      .nameOf=${this.nameOf}
      @board-move=${(t) => this._emit("move", t.detail)}
    ></${a}>`;
  }
  _rulesSheet() {
    const [e, ...a] = $(this.game.type, this.language);
    return o`<section class="rules" role="region" aria-label=${this._t("rules")}>
      <div class="rules-head">
        <b>${this._t("rules")}</b>
        <button class="btn" @click=${() => this._rules = !1}>${this._t("close")}</button>
      </div>
      <p class="goal">${e}</p>
      <ul>
        ${a.map((t) => o`<li>${t}</li>`)}
      </ul>
    </section>`;
  }
  render() {
    const e = this.game, a = e.status === "active" && e.turn.includes(this.me);
    return o`
      <header>
        <button class="icon-btn" @click=${() => this._emit("close")} aria-label=${this._t("back")}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d=${S}></path></svg>
        </button>
        <h1>${this.gameTitle}</h1>
        <button
          class="icon-btn help ${this._rules ? "on" : ""}"
          @click=${() => this._rules = !this._rules}
          aria-label=${this._t("rules")}
          aria-expanded=${this._rules ? "true" : "false"}
          title=${this._t("rules")}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d=${K}></path></svg>
        </button>
      </header>
      ${this._rules ? this._rulesSheet() : d}
      <main>
        <div class="status ${a ? "mine" : ""}">${this._status()}</div>
        ${this._board()}
        <div class="actions">${this._actions()}</div>
      </main>
    `;
  }
};
k.properties = {
  game: { attribute: !1 },
  me: { attribute: !1 },
  language: { attribute: !1 },
  gameTitle: { attribute: !1 },
  drawOffers: { attribute: !1 },
  nameOf: { attribute: !1 },
  _loaded: { state: !0 },
  _rules: { state: !0 }
}, k.styles = j`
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
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .help {
      opacity: 0.8;
    }
    .help.on {
      opacity: 1;
      background: rgba(127, 127, 127, 0.2);
    }
    .rules {
      max-height: 55%;
      overflow-y: auto;
      padding: 10px 16px 12px;
      background: var(--fc-surface);
      border-bottom: 1px solid var(--fc-divider);
      font-size: 14px;
      line-height: 1.45;
    }
    .rules-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .rules-head .btn {
      padding: 5px 14px;
      background: var(--fc-bg);
    }
    .rules .goal {
      font-weight: 600;
      margin: 8px 0 6px;
    }
    .rules ul {
      margin: 0;
      padding-left: 20px;
    }
    .rules li {
      margin: 3px 0;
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
      color: var(--fc-accent-fg);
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
let c = k;
customElements.get("family-chat-game") || customElements.define("family-chat-game", c);
export {
  c as FamilyChatGame
};
