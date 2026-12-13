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
  extra: { forwarded?: boolean; location?: MessageLocation; delivery?: "silent" | "urgent" } | null;
  reactions: Record<string, string>;
  attachments: Attachment[];
}

export type ConversationKind = "direct" | "group" | "wall" | "system";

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
  prefs: { theme?: Theme; language?: string; quick_messages?: string[] | null; share_location?: boolean | null };
  share_location_default?: boolean;
  /** May break through the recipients' mute with urgent messages. */
  can_send_urgent?: boolean;
  /** Content shared from other apps that still needs a conversation. */
  shares?: Share[];
}

export type Theme = "classic" | "green" | "midnight";

export type LiveEvent =
  | { type: "message"; conversation_id: string; message: Message }
  | { type: "message_updated"; conversation_id: string; message: Message }
  | { type: "reaction"; conversation_id: string; message_id: number; user_id: string; emoji: string | null }
  | { type: "read"; conversation_id: string; user_id: string; last_read_id: number }
  | { type: "typing"; conversation_id: string; user_id: string }
  | { type: "presence"; user_id: string; online: boolean }
  | { type: "participants"; participants: Participant[] }
  | { type: "conversation_changed"; conversation_id: string }
  | { type: "conversation_removed"; conversation_id: string }
  | { type: "share"; share: Share }
  | { type: "location"; user_id: string; location: MessageLocation }
  | { type: "share_closed"; share_id: string };

/** Text or a link shared from another app, waiting for a conversation. */
export interface Share {
  id: string;
  text: string;
  source: string | null;
  created_at: number;
}

// The subset of the Home Assistant frontend object this panel uses.
export interface HomeAssistant {
  connection: {
    sendMessagePromise<T>(msg: Record<string, unknown>): Promise<T>;
    subscribeMessage<T>(
      callback: (msg: T) => void,
      msg: Record<string, unknown>,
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
