<img src="custom_components/family_chat/brand/icon.png" alt="" width="96" align="right">

# Family Chat

A private messenger for the household, built into Home Assistant. It opens as a
sidebar panel, so everyone uses it from the Home Assistant companion app on
their phone.

| Conversations | Classic | Green | Midnight |
|---|---|---|---|
| ![](docs/list-classic.png) | ![](docs/chat-classic.png) | ![](docs/chat-green.png) | ![](docs/chat-midnight.png) |

## Features

- Direct chats, groups and a family wall that includes everyone
- Replies, emoji reactions, read receipts, typing indicator, online status
- Photos, videos and files; take a photo or video straight from the composer.
  Tap a photo or video to open it full screen, where ⬇ saves it to the device under its original file name.
  HEIC/HEIF photos (e.g. from iPhones or Samsung phones) are converted to JPEG
  before sending, so everyone can see them; the converter (libheif via
  [heic-to](https://github.com/hoppergee/heic-to), LGPL-3.0) is loaded only
  when such a photo is picked and the browser cannot open it itself
- Photo details (EXIF: camera, time taken, GPS position where the photo was
  taken) are removed before sending. The integration option *Keep photo
  metadata (EXIF) by default* changes the default, and everyone can choose for
  themselves under Settings → Photos (remembered per person)
- Edit, delete and forward messages; paste images from the clipboard
- GIFs and stickers from the Android keyboard (Gboard, Samsung Keyboard), sent
  as pictures that stay animated and transparent. Android's web view has this
  turned off for now (Chromium feature `AndroidMediaInsertion`, listed in the
  WebView DevTools flags since version 145), so keyboards do not offer them until it is enabled.
  Settings → *GIFs and stickers from the keyboard* lists the user's own Android
  phones, opens that screen on the chosen one and shows the steps
- Location: the other person's zone (from their `person` entity) next to their
  name in the chat header; each message stores the sender's zone and GPS
  position, shown under *Details* when you long-press it. On by default
  (integration option), and everyone can switch it off in Settings
- Quick messages: tap ⚡ in the composer to send a canned message without
  typing; each person edits their own list in Settings (handy in the car)
- Search: the 🔍 field above the chat list searches all your chats (results
  grouped by chat; tap one to jump to the message), and the 🔍 in a chat's
  header searches only that chat with ▲▼ to step through the hits. Case and
  accents are ignored ("delutan" finds "délután"), words match as prefixes,
  and file names are searched too. Uses an SQLite FTS5 index that is built
  once for existing messages when you upgrade
- Family map: the 🗺️ button above the chat list shows everyone who shares
  their location, with their picture, zone and last update, and the zones as
  circles; tap a person to chat. Tap "📍 zone" in a chat header to find that
  person, or *Show on the map* in a message's details to see where it was sent
  from. Updates live. Uses Leaflet (loaded only when the map opens) with the
  same OpenStreetMap tiles as the Home Assistant map, through its built-in tile proxy
- Share from other apps (Android): share text or a link to the **Home
  Assistant** app. The phone immediately gets a notification with buttons for
  your two most recent chats (one tap sends it) and *Other chat…*; the chat
  also offers it in a "Share to…" sheet where you can edit the text first.
  Unsent shares are dropped after an hour. Files and photos cannot be shared
  this way (the companion app only passes text and links)
- Silent and urgent messages: long-press the send button, or start the
  message with `/silent` (`/csendes`) or `/sos` (`/surgos`). Silent messages
  arrive without sound; urgent ones ring even when the recipient muted the
  phone or the chat. Only administrators (or the people chosen in the options)
  may send urgent messages, at most one per conversation every 5 minutes
- Nudge 👋: makes one person's phone (and watch) vibrate with a distinct
  pattern, without text. Tap 👋 in a direct chat's header; in a group,
  long-press someone's message or use the member list in the chat details.
  The chat shows a small event line, and the nudged person can answer with
  "👍 Here I am" from the notification or the chat. If they have the chat
  open, the screen shakes. Nudges reach people who muted the chat but follow
  do-not-disturb and quiet hours (unlike urgent messages); one nudge per
  person per minute
- Games (optional) in two-person chats: tic-tac-toe (3×3 or 15×15 five in a
  row), connect four, reversi, battleship, dots and boxes, chess and rock,
  paper, scissors. Tap 🎲 in the chat header to invite the other person; the
  game appears in the chat as a card that shows whose turn it is, and opens
  the board. The server checks every move and keeps hidden information
  (ships, secret choices) to itself. Chess has the complete rules (castling,
  en passant, promotion, checkmate, stalemate, repetition, fifty moves) and
  draw offers; every game can be resigned. "Your turn" arrives as a silent
  notification, at most every 10 minutes per game. Group games in any chat,
  the family wall included: quiz, word guess, dice poker, Who am I?, draw and guess, story chain, and the
  team games team quiz, Who is the spy? and Say it, draw it, act it!, with
  English and Hungarian questions and words, and three card games with the Hungarian pack,
  makaó, zsírozás and twenty-one (huszonegy), black jack, rummy (römi) and Texas Hold'em poker with French cards, and Tarka with a colourful pack of its own. Play against the computer
  (🤖 Computer, easy, medium or hard) or alone in your own computer chat. See
  [Games](#games) for how they work and for turning games off
- Polls: everyone grades a list of ideas (😋 sounds good, 😐 if I must, 🚫 I
  don't eat this) or picks one or several options, right on a chat card. Open
  polls stay in sight until everyone is done. See [Polls](#polls)
- Shared lists (optional): Home Assistant to-do lists, such as the shopping
  list, pinned under the family wall for everyone. Tick items off, put them
  back, rename or delete them; add from any chat with `/list milk, bread`
  (`/lista`) or *Add to list* in a message's menu. Nothing is added twice. See
  [Shared lists](#shared-lists)
- New Year greeting 🎆: at midnight **Home** posts a greeting card on the family
  wall and full-screen fireworks play, right away in every open chat and
  otherwise the first time someone opens it within a week. Tap to close it, tap
  the card to play it again. There is no sound, and phones get a silent
  notification. Turn it off with the integration option *New Year greeting*.
  To see it beforehand, send `/fireworks` (`/tűzijáték`) in any chat: it plays
  only on your screen and nothing is posted
- Long-press a chat in the list to mark it read or unread, mute it, or hide it
  from your own list (messages are kept; it comes back with the next message)
- Phone notifications with a **Reply** button, delivered through your own
  notification script (default `script.announce`), so do-not-disturb, quiet
  hours and routing stay in one place
- No notification while you are looking at the conversation
- Three themes (Classic, Green, Midnight), following Home Assistant's
  light/dark mode, and your own: pick the colors, bubble shape and background
  in *Settings* with a live preview, and share the theme with the family if
  you like. Text colors adjust themselves so everything stays readable
- English and Hungarian UI, following the user's Home Assistant language
- `sensor.family_chat_<person>_unread_messages` (count) and
  `binary_sensor.family_chat_<person>_has_unread_messages` (on/off) for every
  participant
- `family_chat.send_message` action (text, camera snapshots, entity pictures, image files) and
  `family_chat_*` events for automations

## Installation (HACS)

1. HACS → ⋮ → *Custom repositories* → add this repository as *Integration*.
2. Install **Family Chat** and restart Home Assistant.
3. *Settings → Devices & services → Add integration → Family Chat*.

Every active Home Assistant user that is linked to a `person` can chat.
Administrators can exclude users in the integration options.

## Start the app in the chat

Home Assistant only offers dashboards, not panels, as a user's default
screen. Family Chat therefore ships a small *Family Chat launcher* card that
opens the chat as soon as its dashboard is shown:

1. *Settings → Dashboards → Add dashboard* → *New dashboard from scratch*,
   e.g. "Chat" (not admin-only).
2. Open it, edit, and add the card (search for *Family Chat launcher*), or
   paste:

   ```yaml
   type: custom:family-chat-launcher
   ```

3. On your profile page choose this dashboard as your default dashboard (or
   set it as default for everyone in *Settings → Dashboards*).
4. Optional: to keep a single sidebar entry, turn off *Show in the sidebar* in
   the integration options. The Family Chat icon then disappears from
   everyone's sidebar at once (no restart needed), while the chat still opens
   from the launcher card, from notifications and at `/family-chat`.

The Home Assistant app now starts in the chat. By default the card does this
only once per app start (`auto_open: once`): when you come back to the
dashboard it stays there, so you can use it with other cards and edit it, and
the card works as a button showing your unread count. Use `auto_open: always`
to jump every time, or `auto_open: false` for a plain button. In edit mode the
card never jumps.

## Notifications

For each new message the integration calls the configured script once per
recipient (skipping the sender, people who muted the conversation and people
who are looking at it):

```yaml
action: script.announce
data:
  message: "Anna: See you at 5"
  notification_type: chat_private   # chat_group for groups and the wall
  to: [ben]                         # object id of the person entity
  speaker: false
  url: /family-chat/<conversation_id>
  tag: family_chat_<conversation_id>
  alert_once: false                 # true for follow-ups within 60 seconds
  image: /api/family_chat/push/...  # signed preview link, if there is a photo
  notification_actions:
    - action: FAMILY_CHAT_REPLY_<conversation_id>
      title: Reply
      behavior: textInput
    - action: FAMILY_CHAT_READ_<conversation_id>
      title: Mark as read
```

Silent messages add `silent: true`; urgent messages add `sos: true` and are
also delivered to people who muted the conversation. Your script decides what
these mean: with `script.announce`, `sos` uses the Android alarm channel that
breaks through do-not-disturb, and `silent` should use a quiet channel. A
script without a `silent` field simply ignores it.

A nudge goes only to the nudged person, as a notification of its own:

```yaml
action: script.announce
data:
  message: "Anna: 👋 nudged you"
  notification_type: nudge          # its own Android channel
  vibration: "0, 500, 200, 500, 200, 500"   # pass on as data.vibrationPattern
  to: [ben]
  speaker: false
  url: /family-chat/<conversation_id>
  tag: family_chat_nudge_<message_id>
  alert_once: false
  notification_actions:
    - action: FAMILY_CHAT_NUDGE_OK_<conversation_id>_<message_id>
      title: 👍 Here I am
```

Android fixes a channel's vibration when the channel is first created, so
send `vibrationPattern` on the `nudge` channel from the first nudge on. To
change the pattern later, delete the channel in the companion app's
notification settings.

The integration listens for `mobile_app_notification_action` and posts the
typed reply (or the "Here I am" answer) as the phone's owner.

## Automations

```yaml
action: family_chat.send_message
data:
  to: person.lili        # omit to post on the family wall
  message: The car is fully charged.
  delivery: silent       # normal (default), silent or urgent
```

```yaml
action: family_chat.send_message
data:
  message: Someone is at the door.
  camera: camera.front_door   # snapshot taken by Family Chat; or image: /path/to/file.jpg
```

```yaml
action: family_chat.nudge
data:
  to: person.lili
```

Called from an automation, the message (or nudge) comes from the virtual
**Home** sender into a read-only conversation, without a rate limit. Called by
a person from the UI, it is sent as that person.

Events: `family_chat_message_received`, `family_chat_reaction`,
`family_chat_read`.

All fields, events, the unread sensors and more examples:
[docs/automations.md](docs/automations.md).

## Games

Games are on by default and can be switched off one by one, or all at once,
in the integration options (*Games*). Untick all of them and nothing of the
games is loaded: their Python modules are not imported, their commands are
not registered, and the app shows no game button. The board of each game is
a separate small file that the app downloads only when such a game is first
opened, so the chat itself does not get heavier.

Two-player games (tic-tac-toe, connect four, reversi, battleship, dots and
boxes, chess, rock-paper-scissors) are offered in direct chats. Group games
work in any chat, including the family wall: the starter announces the game,
whoever wants to play taps *Join* on the card, and the starter starts it (it
starts by itself once everyone in the chat has joined). Players can leave a
running group game and the others play on; the starter can stop waiting for
someone who does not answer.

- **Quiz**: everyone answers the same multiple-choice questions at their own
  pace (each may change their answer once until everyone has answered); 5, 10
  or 15 questions, mixed or from one of eight topics, 500 questions in all.
- **Word guess**: players take turns to guess a letter or the whole word, with
  shared lives. Words come from the bundled list, or the starter gives their
  own word (and a hint) and watches.
- **Dice poker**: five dice, three rolls a turn, thirteen boxes to fill, with
  the joker rule (another 5 of a kind earns 100 bonus points and may fill a
  lower box in full).
- **Who am I?**: the starter thinks of someone or something; the others ask
  yes/no questions in turn and try to guess it within 10, 20 or 30 questions.
- **Draw and guess**: players take turns to draw. The drawer picks one of
  three words (or types their own) and draws it on a shared canvas; the others
  see the picture grow and type guesses. Faster guessers earn more points, and
  the drawer earns points for every player who finds the word. Each drawing
  has a time limit (60 to 180 seconds); letters of the word appear as hints
  along the way.
- **Story chain**: everyone adds one sentence in turn, seeing only the
  sentence before theirs (or only its last few words). It starts from the
  starter's own opening line or a random one of the chosen genre (fairy tale,
  mystery, spooky, sci-fi, love story). Each writer can get a secret word to
  work into their sentence. The whole story is revealed with its writers (and
  their words) at the end, and with three or more players everyone votes for
  the funniest sentence.

Card games with the 32-card Hungarian pack (the cards are drawn for this app):

- **Makaó** (2 to 6 players, two packs from five): follow suit or rank and get
  rid of your cards first. A seven makes the next player draw two (sevens add
  up), an ace makes them miss a turn, an over goes on anything and names the
  suit. Call *Makaó!* before your last but one card, or draw five.
- **Zsírozás** (2 to 5 players; four play in pairs, five with two packs): win tricks with aces and
  tens in them. The last card of the rank that was led takes the trick, sevens
  stand for any rank, and the leader may go on with a trick that is being lost.
- **Twenty-one** (huszonegy, 2 to 10 players, two packs from six): everyone
  plays against the bank, which the computer always holds, and all at the same
  time. Bet some of your 100 chips (no money involved), then draw or stand: from
  15 points you may stand, over 21 you lose, two aces win at once. The bank
  draws up to 16 and wins ties. Most chips after 5, 10 or 15 rounds wins.

Card games with the 52-card French pack (also drawn for this app):

- **Black jack** (2 to 10 players, six packs): like twenty-one, everyone plays
  at the same time against the bank held by the computer, with 100 chips and no
  money involved. You see one of the bank's cards once you have bet. Hit,
  stand, double, or split a pair once. A black jack pays 3 to 2 (rounded up),
  a tie gives the bet back, and the bank draws up to 16 and stands from 17.
  There is no insurance.
- **Rummy** (römi, 2 to 6 players, no jokers; two packs, three from five
  players): 14 cards each, 15 for the starter. Put down sequences and sets, add
  to the melds of others, and discard your last card to go out. The first melds
  must be worth 51 points together, and the top discard may be taken only to
  put it down in that turn. Cards left in the hand are penalty points (100 for
  who has put nothing down); the fewest after 1, 3 or 5 deals win. Tap cards to
  select them, drag them sideways to sort your hand, and take back what you put
  down until you discard.
- **Texas Hold'em poker** (2 to 10 players, one pack): no-limit Hold'em with
  1000 chips each and no money involved. Blinds start at 10/20 and double
  after every 5 deals. All-in bets, side pots and split pots are handled by
  the server, and the screen names the hand you hold. The most chips after 10
  or 20 deals win, or play until one player has them all. The result of a deal
  stays on your screen until you go on; the others do not wait for that.

And one with a pack of its own, 108 cards in four colours:

- **Tarka** (2 to 10 players): follow colour, number or sign and get rid of
  your cards first. There are skip, reverse, +2, colour change and +4 cards. A
  +2 is passed on with a +2 and a +4 with a +4, and the cards to draw add up. If
  you cannot play, draw a card, which you may play at once. Call *Tarka!*
  before your last but one card, or draw two. Who plays their last card can be
  called back by the next player with a reverse of the colour to follow: they
  draw two and it is their turn again. Play a single deal, or to 200 or 500
  points.

Team games, which also work with an odd number of players:

- **Team quiz**: the players are drawn into two teams that answer the same
  quiz questions. Each team talks it over in its own chat (the other team
  cannot see it), and its answer is locked once more than half of the team
  picks it. The team with more right answers wins. With an odd number of
  players the computer can help the smaller team: it strikes
  out two wrong answers of every question, so it never misleads. Team quiz also works in direct
  chats, one against one.
- **Who is the spy?** (3 or more players): everyone sees the same secret
  place, except the spy. Players take turns to ask someone a question about it;
  after the set number of questions everyone votes for the spy. A caught spy
  can still win by naming the place, and the spy may guess the place at any
  time on their turn. At the end everyone sees who voted for whom. 36 places in
  English and Hungarian.
- **Say it, draw it, act it!** (3 or more players): from four players two
  teams take turns (with three, everyone plays for themselves). In a turn the
  explainer gets as many words found by their team as they can before the time
  is up (45 to 120 seconds; with uneven teams the smaller team gets more time,
  in proportion). *Say it*: written clues in the game, where the word itself
  and the four forbidden words of the card, in any form, are refused and cost a
  point. *Draw it*: on the canvas of draw and guess. *Act it*: for one room:
  only the explainer's screen shows the word, the team guesses aloud and the
  explainer taps *Got it!*. Pick one way, or *Mixed*, where the three take
  turns. 126 cards in English and Hungarian.

The game picker sorts the games into categories (board games, quick and
lucky, card games, quiz and words, creative, team games), with a chip for each category
at the top to show only that one.

Every game screen has a **?** button with the short rules of the game, in
English or Hungarian.

The quiz questions and word lists are bundled in English and Hungarian
(`games/content/`). The content language is chosen when the game is started
(the starter's app language by default) and is the same for all players; the
buttons and labels follow each player's own app language.

Games added in a new version are switched on automatically, unless all games
were switched off.

### Playing against the computer

🤖 Computer appears next to the family members at the top of the chat list
once games are on. Tapping it opens your own chat with the computer (nobody
else sees it), where 🎲 New game starts a game at once:

- Against the computer, at three levels (easy, medium, hard): tic-tac-toe
  (perfect play on 3×3 when hard), connect four, reversi, battleship, dots
  and boxes, chess (a small built-in engine, from beginner to casual club
  strength), rock, paper, scissors (the higher levels look for habits), makaó,
  zsírozás, rummy, Tarka and Texas Hold'em poker (the hard one also bluffs more and
  reads your bets).
- Alone or with the computer: quiz (the computer knows more answers on higher
  levels) and dice poker.
- Alone: word guess, with words picked from the bundled list, and twenty-one
  and black jack against the bank.

The computer plays on the server, sees only what a person in its seat would
see (never your ships or your pick), and its moves are checked by the same
rules as anyone's. It moves after a short pause; chess may think a few
seconds on hard. A computer player lives in `games/bots/` as a `Bot` with a
`choose` method, so another kind of player (for example a Home Assistant
conversation agent) can be plugged in later.

Game state is stored in a `games` table in `chat.db` (created the first time
games are enabled) and removed together with its chat card by the message
retention. Adding a game means a rule module in
`custom_components/family_chat/games/` (see `base.py`) and a board in
`frontend/src/games/`; each game declares its player count and the chat
kinds it can be played in; group games derive from `GroupRules`.

## Polls

Tap the chart icon in the header of a group or the family wall, or send
`/poll Lunches next week` (`/szavazás`) in any chat with people. Give a title
and the options, one per line, and choose how to vote:

- **Rate dishes** / **Rate ideas**: everyone gives every option one of three
  grades. The ranking puts first what nobody refused, then what got the most
  good grades.
- **One choice** / **Several choices**: a plain poll.

Votes are not secret: the card shows who chose what and whose vote is missing.
Tap your choice again to take it back. Anyone can add options while the poll is
open (repeated ones are refused). Whoever added an option, the poll's creator
and administrators can remove it.

- The chat shows a line on top as long as a poll is open: whether you still have
  to vote, how many new options wait for you, or how many people are missing. Tap
  it to jump to the poll. The chat list shows 🗳️ on the chat until you voted,
  even if its messages are read.
- Notifications: one when the poll starts and one with the result when it
  closes. Votes and new options are silent. **Remind** notifies only the
  people whose vote is missing (at most every 10 minutes, also if they muted the
  chat).
- Deadline (optional, up to 90 days): the poll closes by itself, and reminds
  the missing people once before that (a quarter of the time before the end,
  between 15 minutes and 3 hours; not for polls shorter than 30 minutes).
  Without a deadline its creator or an administrator closes it, and they can
  reopen it.
- Closed poll: **Add to a list** puts the ticked options on a
  [shared list](#shared-lists), if there is one.

## Shared lists

Pick one or more to-do lists (`todo.*` entities, for example the built-in
**Shopping list** or a **Local To-do** list) under *Shared lists* in the
integration's options. Each one appears under the family wall in everyone's
chat list, showing what is still open. The items stay in the to-do entity
itself, so the list is the same one you see in the Home Assistant app, can
fill by voice ("add milk to the shopping list") or use in automations. With no
list chosen the feature is off and its code is not loaded.

- Open the list to see the open items; tap one to tick it off. Completed items
  are folded away at the bottom; tap one to put it back on the list, or
  *Delete completed* to clear them.
- Type in the box at the bottom to add (several at once separated by commas or
  on separate lines). While you type, items already on the list or completed
  earlier show up as suggestions; tap a completed one to put it back.
- Swipe an item sideways, or long-press (right-click) it, to delete it (with
  *Undo*) or rename it.
- From any chat: `/list milk, bread` (or `/lista`) or long-press a message and
  choose *Add to list*. With several lists you pick which one.
- No duplicates: an item that is already on the list (ignoring case, accents
  and extra spaces) is not added again. If it was completed it is put back on
  the list, otherwise you get "Already on the list".
- Unread badge: items someone else added since you last opened the list show
  as a count on the list and a dot next to the item, in step across your
  devices. Without new items the list shows how many are open (in grey).
- *Notify about new list items* (option, off by default) sends the others a
  silent notification when someone adds to a list from the chat.

Only what a list supports is offered: a list that cannot delete items shows
no delete, and so on.

## Data

Everything lives in `<config>/family_chat/`: `chat.db` (SQLite) and `media/`.
Messages older than the retention period (default 365 days) are removed.
Removing the integration keeps the data.

To tidy up a chat, open its menu (tap the chat's name in the header):

- *Clear history for me* (anyone): hides the messages so far only from you,
  also from your search results and unread counts. The others keep them.
- *Clear chat for everyone* (administrators): deletes every message, photo,
  file and game of the chat for everyone, after a confirmation. The chat and
  its members stay. Deleting a whole group is also for administrators only.

## Versions

Every change of `version` in `manifest.json` on `main` publishes a GitHub
release `vX.Y.Z`, which is what HACS shows and offers as an update.

## Development

```bash
pip install -r requirements_test.txt ruff
pytest
cd frontend && npm ci && npm test && npm run build
```

The built panel (`custom_components/family_chat/frontend/family-chat-panel.js`)
is committed so HACS can install it; CI checks that it matches the source.
