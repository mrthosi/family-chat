// Shapes returned by the family_chat WebSocket API.

export interface Participant {
  user_id: string;
  name: string;
  person: string | null;
  picture: string | null;
  /** Current zone; null when the person does not share their location. */
  location?: ZoneInfo | null;
}

export interface ZoneInfo {
  /** Raw person state: "home", "not_home" or a zone name. */
  state: string;
  /** Display name of the zone; null when away. */
  zone: string | null;
  since: number;
}

/** Where a message was sent from (stored with the message). */
export interface MessageLocation {
  state: string;
  zone: string | null;
  /** When the position was last reported (seconds). */
  updated: number;
  lat?: number;
  lon?: number;
  accuracy?: number;
}

export interface Member {
  user_id: string;
  joined_at: number;
  left_at: number | null;
  muted: boolean;
  last_read_id: number;
}

export interface Attachment {
  id: string;
  mime: string;
  size: number;
  filename: string;
  width: number | null;
  height: number | null;
  duration: number | null;
  has_thumb: boolean;
  url?: string;
  thumb_url?: string;
  download_url?: string;
}

export interface Message {
  id: number;
  conversation_id: string;
  sender_id: string;
  created_at: number;
  text: string;
  reply_to: number | null;
  edited_at: number | null;
  deleted: boolean;
  extra: {
    forwarded?: boolean;
    location?: MessageLocation;
    delivery?: "silent" | "urgent";
    game?: GameSummary;
    poll?: Poll;
    /** A holiday greeting card (no text of its own). */
    greeting?: Greeting;
    /** A nudge (vibration, no text) for one member. */
    nudge?: { to: string };
    /** "Here I am": the answer to nudge message `of`, sent by `to`'s target. */
    nudge_ack?: { of: number; to: string };
  } | null;
  reactions: Record<string, string>;
  attachments: Attachment[];
}

/** "food" and "rate" grade every option, "single" and "multi" pick. */
export type PollMode = "food" | "rate" | "single" | "multi";
export type PollVote = "good" | "ok" | "no" | "yes";

/** A poll card; its title is the message text. */
export interface Poll {
  mode: PollMode;
  options: PollOption[];
  /** user id -> option id -> vote */
  votes: Record<string, Record<string, PollVote>>;
  created_by: string;
  /** Closes by itself then. */
  closes_at?: number | null;
  closed_at: number | null;
}

export interface PollOption {
  id: number;
  text: string;
  /** Who added it. */
  by: string;
}

/** A greeting posted at midnight, with its text in every language. */
export interface Greeting {
  id: string;
  year: number;
  texts: Record<string, { title: string; body: string }>;
}

export type ConversationKind = "direct" | "group" | "wall" | "system" | "bot";

export interface Conversation {
  id: string;
  kind: ConversationKind;
  name: string | null;
  created_by: string | null;
  created_at: number;
  updated_at: number;
  members: Member[];
  unread: number;
  last_message: Message | null;
  /** Hidden from my list until the next message. */
  hidden?: boolean;
  /** I flagged it as unread myself. */
  marked_unread?: boolean;
}

export interface Bootstrap {
  me: string;
  is_admin: boolean;
  participants: Participant[];
  online: string[];
  conversations: Conversation[];
  prefs: { theme?: Theme; language?: string; quick_messages?: string[] | null; share_location?: boolean | null; keep_exif?: boolean | null };
  /** My own themes and those the others shared. */
  themes?: CustomTheme[];
  /** The open polls of my chats. */
  polls?: Message[];
  /** A recent greeting whose fireworks I have not seen yet. */
  greeting?: Message | null;
  share_location_default?: boolean;
  keep_exif_default?: boolean;
  /** May break through the recipients' mute with urgent messages. */
  can_send_urgent?: boolean;
  /** Content shared from other apps that still needs a conversation. */
  shares?: Share[];
  /** Enabled games; empty when games are turned off. */
  games?: GameInfo[];
  /** Shared to-do lists; empty when shared lists are turned off. */
  lists?: ListInfo[];
  /** Open items the user has seen, per list (no entry: never opened). */
  list_seen?: Record<string, string[]>;
}

/** One of my own Android devices with the companion app. */
export interface Phone {
  id: string;
  name: string;
  model: string | null;
}

/** A Home Assistant to-do list shared in the chat. */
export interface ListInfo {
  entity_id: string;
  name: string;
  available: boolean;
  can_add: boolean;
  can_update: boolean;
  can_delete: boolean;
}

/** An item of a to-do list, as Home Assistant's todo/item/subscribe sends it. */
export interface TodoItem {
  uid: string;
  summary: string;
  status: "needs_action" | "completed";
  /** Shown before the server confirmed it (added locally). */
  pending?: boolean;
}

export type ListAddResult = { item: string; uid: string | null; result: "added" | "restored" | "exists" };

/** A game the server offers (games are optional). */
export interface GameInfo {
  id: string;
  min_players: number;
  max_players: number;
  /** Conversation kinds it can be played in. */
  kinds: ConversationKind[];
  /** option -> allowed values; the first is the default. */
  options: Record<string, (number | string)[]>;
  draw_offers: boolean;
  /** Group game: members join, the starter starts it. */
  lobby: boolean;
  /** Secret text fields asked when starting it: name -> required. */
  setup: Record<string, boolean>;
  /** Levels of the computer in the computer chat ("none": alone); null: not offered there. */
  bot?: string[] | null;
}

export type GameResponse = "accept" | "decline" | "cancel" | "join" | "leave" | "start";

export type GameStatus = "invited" | "active" | "finished" | "declined" | "cancelled";

/** The public part of a game, kept on its chat card. */
export interface GameSummary {
  id: string;
  type: string;
  status: GameStatus;
  options: Record<string, number | string>;
  invited_by: string;
  /** User ids in seat order (seat 0 first). */
  players: string[];
  /** Users who have to act now. */
  turn: string[];
  winner: string | null;
  /** Team games: everyone who won. */
  winners?: string[];
  reason: string | null;
  draw_offer: string | null;
  /** Group game: while "invited", players holds those who joined so far. */
  lobby?: boolean;
}

/** A game as the current user may see it. */
export interface GameView extends GameSummary {
  conversation_id: string;
  message_id: number;
  seat: number | null;
  // Shape depends on the game; see games/*.ts.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  state: any;
}

export type BuiltinTheme = "classic" | "green" | "midnight";
/** A built-in theme, or "custom:<id>" for one that somebody made. */
export type Theme = BuiltinTheme | `custom:${string}`;

/** What the author of a theme picks; the rest is derived (see themes.ts). */
export interface ThemeStyle {
  accent: string;
  header: string;
  out: string;
  /** Second color of my bubbles (gradient); null: one color. */
  out2: string | null;
  in: string;
  background: string;
  pattern: "none" | "dots" | "glow";
  /** Corner radius of the bubbles, in pixels. */
  radius: number;
}

/** A theme made by a user: mine, or shared by someone else. */
export interface CustomTheme {
  id: string;
  owner_id: string;
  name: string;
  shared: boolean;
  style: ThemeStyle;
}

export type LiveEvent =
  | { type: "message"; conversation_id: string; message: Message }
  | { type: "message_updated"; conversation_id: string; message: Message }
  | { type: "reaction"; conversation_id: string; message_id: number; user_id: string; emoji: string | null }
  | { type: "read"; conversation_id: string; user_id: string; last_read_id: number }
  | { type: "typing"; conversation_id: string; user_id: string }
  | { type: "presence"; user_id: string; online: boolean }
  | { type: "participants"; participants: Participant[] }
  | { type: "themes"; themes: CustomTheme[] }
  | { type: "conversation_changed"; conversation_id: string }
  | { type: "conversation_removed"; conversation_id: string }
  | { type: "history_cleared"; conversation_id: string }
  | { type: "share"; share: Share }
  | { type: "location"; user_id: string; location: MessageLocation }
  | { type: "share_closed"; share_id: string }
  | { type: "game"; conversation_id: string; game: GameView }
  | { type: "list_seen"; entity_id: string; uids: string[] };

/** Text or a link shared from another app, waiting for a conversation. */
export interface Share {
  id: string;
  text: string;
  source: string | null;
  created_at: number;
}

// The subset of the Home Assistant frontend object this panel uses.
export interface HomeAssistant {
  connected?: boolean;
  connection: {
    sendMessagePromise<T>(msg: Record<string, unknown>): Promise<T>;
    subscribeMessage<T>(
      callback: (msg: T) => void,
      msg: Record<string, unknown>,
      options?: { resubscribe?: boolean },
    ): Promise<() => Promise<void>>;
    addEventListener(event: string, cb: () => void): void;
    removeEventListener(event: string, cb: () => void): void;
  };
  language: string;
  locale?: { language: string };
  themes?: { darkMode?: boolean };
  user?: { id: string; name: string; is_admin: boolean };
  fetchWithAuth(path: string, init?: RequestInit): Promise<Response>;
  hassUrl(path?: string): string;
}

/** A search hit; the snippet marks matched words with \u0002 and \u0003. */
export interface SearchResult {
  id: number;
  conversation_id: string;
  sender_id: string;
  created_at: number;
  snippet: string;
}

export interface MapData {
  people: (MessageLocation & { user_id: string })[];
  zones: { id: string; name: string; lat: number; lon: number; radius: number; passive: boolean }[];
}
