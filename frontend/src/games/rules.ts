// Short rules of every game, shown by the "?" button of the game screen.
// One line per rule; the first line is the goal.

type Rules = Record<string, string[]>;

const en: Rules = {
  tictactoe: [
    "Get your marks in a row: three on the 3×3 board, five on the 15×15 board.",
    "Players take turns to put one mark in an empty cell.",
    "Rows count across, down and diagonally.",
    "If the board fills up with no row, it is a draw.",
  ],
  connect4: [
    "Get four of your discs in a row on the 7×6 grid.",
    "Tap a column: your disc falls to its lowest free cell.",
    "Rows count across, down and diagonally.",
    "If the grid fills up with no row, it is a draw.",
  ],
  reversi: [
    "Have more discs of your colour than your opponent when the board is full or nobody can move.",
    "Place a disc so that it closes in a straight line of the opponent's discs between it and one of yours; those discs turn to your colour.",
    "Lines count across, down and diagonally, several at once.",
    "Only moves that turn over at least one disc are allowed. If you have none, your turn passes.",
  ],
  battleship: [
    "Sink all of your opponent's ships first.",
    "Both fleets are on a 10×10 grid: ships of 5, 4, 3, 3 and 2 cells. Ships never touch, not even at a corner.",
    "Shuffle until you like your fleet, then tap Ready.",
    "Take turns to fire at one cell of the opponent's waters. You see whether it was a hit; a sunk ship is shown whole.",
  ],
  dots: [
    "Close more boxes than your opponent.",
    "Take turns to draw one line between two neighbouring dots.",
    "If your line closes a box, the box is yours and you draw again.",
    "When every line is drawn, the most boxes wins.",
  ],
  chess: [
    "Checkmate the opponent's king. White moves first.",
    "Every rule of chess applies: castling, en passant and promotion.",
    "Stalemate, threefold repetition, the fifty-move rule and too little material end the game in a draw.",
    "You may also offer a draw, or resign.",
  ],
  rps: [
    "Win most of the rounds (best of 1, 3 or 5).",
    "Both players choose in secret: rock, paper or scissors.",
    "Rock beats scissors, scissors beat paper, paper beats rock.",
    "Tied rounds do not count and are played again.",
  ],
  quiz: [
    "Answer the most questions right.",
    "Everyone gets the same multiple-choice question and answers at their own pace.",
    "You may change your answer once, until everyone has answered.",
    "The next question comes when everyone has answered. The host can skip whoever is not answering.",
    "Every right answer is worth 1 point.",
  ],
  wordguess: [
    "Find the hidden words letter by letter, and collect the most points.",
    "Players take turns to guess one letter or the whole word.",
    "A right letter is worth 1 point for each place it appears. Solving the word earns a point for every letter still hidden, plus 3.",
    "A wrong guess costs one of the shared lives. When they run out, the word is lost.",
    "If the host gave the word, the host does not guess, and wins if nobody finds it.",
  ],
  dice: [
    "Score the most points with five dice over 13 turns.",
    "Each turn you may roll up to three times. Tap dice to keep them between rolls.",
    "Then write the dice in one empty box. A box that does not fit scores 0.",
    "Upper boxes count only that face. 63 or more in them earns a 35 point bonus.",
    "3 and 4 of a kind and Chance count all five dice. Full house 25, small straight (4 in a row) 30, large straight (5 in a row) 40, 5 of a kind 50.",
    "Joker: if you roll 5 of a kind again after that box is filled, you get 100 bonus points (only if the box holds 50). You must use the matching upper box if it is empty; otherwise any empty lower box scores in full; when the lower section is full, you zero an upper box.",
  ],
  whoami: [
    "The host thinks of someone or something; the others find out who or what.",
    "Guessers take turns to ask a yes/no question or to make a guess.",
    "The host answers: yes, no, maybe, or got it.",
    "Whoever guesses right wins. If nobody does within the question limit, the host wins.",
  ],
  sketch: [
    "Guess what the others draw, and draw so that they guess it. Most points win.",
    "Players take turns to draw. The drawer picks one of three words (or types an own one) and draws it on the canvas.",
    "The others type guesses. Accents and capitals do not matter. A guess one letter off is marked as close, only for you.",
    "The first to find the word gets 5 points, the second 4, the third 3, everyone after that 2. The drawer gets 2 points for each player who finds it.",
    "The drawing has a time limit. Halfway through, and again at three quarters for long words, a letter is shown as a hint.",
    "No letters or numbers in the drawing!",
  ],
  story: [
    "Write a story together, one sentence each, without seeing the whole of it.",
    "Players take turns in a drawn order. The story starts from an opening line: the host's own, or a random one.",
    "You only see the sentence before yours (or only its last few words), so keep it going as best you can.",
    "Once everyone has written in every round, the whole story is revealed with the names of the writers.",
    "Pick a genre (fairy tale, mystery, spooky, sci-fi, love story) for a matching opening line.",
    "With secret words on, every writer gets a word to work into their sentence. The words are revealed at the end.",
    "With three or more players, everyone then votes for the funniest sentence (not their own). Most votes wins; without a vote there is no winner.",
  ],
  teamquiz: [
    "Two teams answer the same multiple-choice questions; the team with more right answers wins.",
    "The teams are drawn at random. With an odd number of players the computer can help the smaller team: it strikes out two wrong answers of every question, so it never misleads.",
    "Talk it over in your team's own chat (the other team can't see it) and tap an answer. The team's answer is locked once more than half of the team picks the same one.",
    "When both teams have answered, the right answer is shown and the next question comes.",
  ],
  spy: [
    "Everyone gets the same secret place, except one player: the spy, who doesn't know it.",
    "Players take turns to ask someone a question about the place; whoever answered asks next. Ask so that the spy can't work out the place, but the others can tell you know it.",
    "After the set number of questions (or when the host calls it) everyone votes for who they think the spy is.",
    "If the spy gets the most votes, they get one guess at the place: right, the spy wins; wrong, everyone else wins. If someone else gets the most votes, or it is a tie, the spy wins.",
    "On their turn the spy may guess the place at any time instead of asking: right, the spy wins; wrong, everyone else wins.",
  ],
  charades: [
    "Two teams (from four players; with three everyone plays for themselves) take turns. In a turn one player explains as many words to their team as they can before the time is up; the explainer changes every turn.",
    "Say it: write clues. The word itself and the forbidden words on the card, in any form, are refused by the computer and cost a point.",
    "Draw it: draw the word on the canvas, without letters. In both, your team types guesses; a right guess is a point and the next word comes.",
    "Act it: for playing in one room. Only the explainer's screen shows the word; act it out without a sound, the team guesses aloud, and the explainer taps Got it!",
    "A word may be passed (no point). The other team sees the word too, to keep watch. Mixed: the three ways take turns.",
    "With uneven teams the smaller team gets more time, in proportion (three against two: 1.5 times). Most points wins.",
  ],
};

const hu: Rules = {
  tictactoe: [
    "Rakj ki egy sort a jeleidből: a 3×3-as táblán hármat, a 15×15-ösön ötöt.",
    "Felváltva tesztek egy-egy jelet egy üres mezőre.",
    "Vízszintes, függőleges és átlós sor is számít.",
    "Ha betelik a tábla, és nincs sor, döntetlen.",
  ],
  connect4: [
    "Rakj ki négy korongot egy sorban a 7×6-os rácson.",
    "Koppints egy oszlopra: a korong a legalsó szabad helyre esik.",
    "Vízszintes, függőleges és átlós sor is számít.",
    "Ha betelik a rács, és nincs sor, döntetlen.",
  ],
  reversi: [
    "Legyen több korongod a táblán, mint az ellenfélnek, amikor betelik, vagy senki nem tud lépni.",
    "Úgy tedd le a korongod, hogy egy egyenes vonalban közrezárd az ellenfél korongjait egy saját korongoddal: ezek a te színedre fordulnak.",
    "Vízszintesen, függőlegesen és átlósan is, egyszerre több irányban is fordíthatsz.",
    "Csak olyan lépés szabályos, ami legalább egy korongot átfordít. Ha nincs ilyen, kimaradsz.",
  ],
  battleship: [
    "Süllyeszd el elsőként az ellenfél összes hajóját.",
    "Mindkét flotta 10×10-es rácson van: 5, 4, 3, 3 és 2 mezős hajók. A hajók sarokkal sem érintkeznek.",
    "Keverd újra, amíg tetszik a flottád, aztán nyomd meg a Kész gombot.",
    "Felváltva lőtök az ellenfél vizének egy mezőjére. Látod, hogy talált-e; az elsüllyedt hajó teljes egészében megjelenik.",
  ],
  dots: [
    "Zárj be több négyzetet, mint az ellenfél.",
    "Felváltva húztok egy vonalat két szomszédos pont közé.",
    "Ha a vonalad bezár egy négyzetet, az a tiéd, és újra te jössz.",
    "Ha minden vonal megvan, az nyer, akinek több négyzete van.",
  ],
  chess: [
    "Adj mattot az ellenfél királyának. Világos kezd.",
    "A sakk minden szabálya érvényes: sáncolás, menet közbeni ütés, gyalogátváltozás.",
    "Patt, háromszori ismétlés, az 50 lépéses szabály és a mattadásra elégtelen anyag döntetlent jelent.",
    "Döntetlent is ajánlhatsz, vagy feladhatod.",
  ],
  rps: [
    "Nyerd meg a fordulók többségét (1, 3 vagy 5 fordulóból).",
    "Mindketten titokban választotok: kő, papír vagy olló.",
    "A kő üti az ollót, az olló a papírt, a papír a követ.",
    "A döntetlen forduló nem számít, újrajátsszátok.",
  ],
  quiz: [
    "Válaszolj helyesen a legtöbb kérdésre.",
    "Mindenki ugyanazt a feleletválasztós kérdést kapja, és a saját tempójában válaszol.",
    "A válaszodat egyszer módosíthatod, amíg mindenki nem válaszolt.",
    "A következő kérdés akkor jön, ha mindenki válaszolt. A kezdő átugorhatja, aki nem válaszol.",
    "Minden jó válasz 1 pont.",
  ],
  wordguess: [
    "Találd ki a rejtett szavakat betűről betűre, és gyűjts minél több pontot.",
    "Felváltva tippeltek egy betűt vagy a teljes szót.",
    "Egy jó betű annyi pont, ahányszor szerepel. Aki kitalálja a szót, minden még rejtett betűért kap egy pontot, plusz 3-at.",
    "Minden rossz tipp elvesz egy közös életet. Ha elfogynak, a szó elveszett.",
    "Ha a kezdő adta a szót, ő nem tippel, és ő nyer, ha senki nem találja ki.",
  ],
  dice: [
    "Gyűjts minél több pontot öt kockával, 13 körön át.",
    "Egy körben legfeljebb háromszor dobhatsz. A dobások között koppints a megtartandó kockákra.",
    "Utána írd be a dobást egy üres rubrikába. Ha nem illik bele, 0 pont.",
    "A felső rubrikák csak az adott számot adják össze. Ha ezek együtt elérik a 63-at, 35 pont bónusz jár.",
    "A drill, a póker és az esély mind az öt kockát összeadja. Full 25, kis sor (4 egymás után) 30, nagy sor (5 egymás után) 40, nagypóker 50.",
    "Joker: ha a nagypóker rubrika már be van írva, és újra nagypókert dobsz, 100 pont bónusz jár (csak ha ott 50 áll). Ilyenkor a megfelelő felső rubrikába kell írnod, ha üres; ha nem, bármelyik üres alsó rubrika teljes értékkel számít; ha az alsó rész tele van, egy felső rubrikába 0 kerül.",
  ],
  whoami: [
    "A kezdő gondol valakire vagy valamire, a többiek kitalálják.",
    "A tippelők felváltva tesznek fel egy igen/nem kérdést, vagy tippelnek.",
    "A kezdő gombbal válaszol: igen, nem, talán vagy eltaláltad.",
    "Aki kitalálja, nyer. Ha a kérdések elfogynak, és senki nem találta ki, a kezdő nyer.",
  ],
  sketch: [
    "Találd ki, mit rajzolnak a többiek, és rajzolj úgy, hogy kitalálják. A legtöbb pont nyer.",
    "Felváltva rajzoltok. A rajzoló három szó közül választ (vagy beír egy sajátot), és lerajzolja a vásznon.",
    "A többiek tippeket írnak. Az ékezet és a kis- vagy nagybetű nem számít. Ha egy betűn múlik, csak neked jelzi, hogy közel jársz.",
    "Aki elsőként kitalálja, 5 pontot kap, a második 4-et, a harmadik 3-at, a többiek 2-t. A rajzoló minden kitalálóért 2 pontot kap.",
    "A rajzolásra korlátozott idő jut. Félidőben, hosszú szavaknál háromnegyed időnél is, egy betű segítségként megjelenik.",
    "A rajzon ne legyen betű vagy szám!",
  ],
  story: [
    "Írjatok közösen egy történetet, mindenki egy-egy mondatot, úgy, hogy senki nem látja az egészet.",
    "Kisorsolt sorrendben írtok. A történet egy kezdőmondattal indul: a kezdő sajátjával vagy egy véletlennel.",
    "Csak az előző mondatot látod (vagy csak az utolsó pár szavát), ehhez kell kapcsolódnod.",
    "Ha minden kör lement, a gép felfedi az egész történetet, az írók nevével együtt.",
    "Választhattok műfajt (mese, krimi, horror, sci-fi, szerelmes), ehhez illő kezdőmondatot kaptok.",
    "Titkos szavakkal mindenki kap egy szót, amit bele kell csempésznie a mondatába. A végén kiderül, ki mit kapott.",
    "Legalább három játékosnál a végén mindenki szavaz a legviccesebb mondatra (a sajátjára nem). A legtöbb szavazat nyer; szavazás nélkül nincs győztes.",
  ],
  teamquiz: [
    "Két csapat ugyanazokra a feleletválasztós kérdésekre válaszol; az nyer, amelyiknek több jó válasza van.",
    "A csapatokat a gép sorsolja. Páratlan létszámnál a gép segíthet a kisebb csapatnak: minden kérdésnél kihúz két rossz választ, így sosem vezet félre.",
    "Beszéljétek meg a csapat saját csevegőjében (a másik csapat nem látja), és bökjetek egy válaszra. A csapat válasza akkor dől el, ha a csapat több mint fele ugyanazt választja.",
    "Ha mindkét csapat válaszolt, kiderül a helyes válasz, és jön a következő kérdés.",
  ],
  spy: [
    "Mindenki ugyanazt a titkos helyszínt kapja, kivéve egy játékost: a kémet, aki nem tudja, hol vagytok.",
    "Sorban kérdeztek valakit a helyszínről; aki válaszolt, az kérdez legközelebb. Úgy kérdezz, hogy a kém ne jöjjön rá a helyszínre, de a többiek lássák, hogy te tudod.",
    "A beállított számú kérdés után (vagy ha a házigazda úgy dönt) mindenki szavaz, szerinte ki a kém.",
    "Ha a kém kapja a legtöbb szavazatot, még egyszer tippelhet a helyszínre: ha eltalálja, ő nyer, ha nem, a többiek. Ha más kapja a legtöbbet, vagy holtverseny van, a kém nyer.",
    "A kém a saját körében kérdezés helyett bármikor tippelhet a helyszínre: ha eltalálja, nyert, ha nem, a többiek nyertek.",
  ],
  charades: [
    "Két csapat (négy főtől; háromnál mindenki magának játszik) felváltva jön. Egy körben a magyarázó annyi szót próbál kitaláltatni a csapatával, amennyit az idő enged; a magyarázó körről körre változik.",
    "Magyarázás: írásban magyarázol. A szót magát és a kártya tiltott szavait, bármilyen alakban, a gép nem engedi, és egy pontba kerülnek.",
    "Rajzolás: a vásznon rajzolod a szót, betűk nélkül. Mindkettőnél a csapatod beírja a tippjeit; a jó tipp egy pont, és jön a következő szó.",
    "Mutogatás: egy szobában játszva. Csak a magyarázó képernyője mutatja a szót; hang nélkül mutogatod, a csapat hangosan tippel, és a magyarázó bök a Kitalálták! gombra.",
    "Egy szót passzolni is lehet (pont nélkül). A másik csapat is látja a szót, hogy ellenőrizhesse. Vegyes: a három forma körről körre váltja egymást.",
    "Ha a csapatok nem egyformák, a kisebb csapat arányosan több időt kap (három a kettő ellen: 1,5-szer annyit). A több pont nyer.",
  ],
};

/** The rules of a game in the device language (English if not Hungarian). */
export function gameRules(type: string, language: string): string[] {
  const table = language.toLowerCase().startsWith("hu") ? hu : en;
  return table[type] ?? en[type] ?? [];
}
