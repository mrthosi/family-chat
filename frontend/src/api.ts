import type { Delivery } from "./util";
import type {
  Bootstrap,
  Conversation,
  CustomTheme,
  GameResponse,
  GameView,
  Greeting,
  HomeAssistant,
  ListAddResult,
  LiveEvent,
  MapData,
  Message,
  Phone,
  SearchResult,
  Theme,
  ThemeStyle,
  TodoItem,
  PollMode,
  PollVote,
} from "./types";

const pollRef = (poll: Message) => ({ conversation_id: poll.conversation_id, message_id: poll.id });

/** Thin typed wrapper around the family_chat WebSocket commands. */
export class ChatApi {
  constructor(private hass: () => HomeAssistant) {}

  private call<T>(type: string, data: Record<string, unknown> = {}): Promise<T> {
    return this.hass().connection.sendMessagePromise<T>({ type: `family_chat/${type}`, ...data });
  }

  /**
   * A token for Home Assistant's own map tile proxy (core `map_tiles`, 2026.10+),
   * the same one its map card uses. Undefined on an older core.
   */
  async mapTilesToken(): Promise<string | undefined> {
    try {
      const result = await this.hass().connection.sendMessagePromise<{ token: string }>({
        type: "map_tiles/access_token",
      });
      return result.token;
    } catch {
      return undefined;
    }
  }

  bootstrap(): Promise<Bootstrap> {
    return this.call("bootstrap");
  }

  /**
   * Subscribe to live updates. Resolves with the unsubscribe function.
   *
   * The websocket library's own resubscribe is off: after a Home Assistant
   * restart the socket comes back before family_chat is loaded, the library's
   * one retry fails and the subscription is silently lost. The panel
   * resubscribes itself on every reconnect instead.
   */
  subscribe(language: string, onEvent: (event: LiveEvent) => void): Promise<() => Promise<void>> {
    return this.hass().connection.subscribeMessage<LiveEvent>(
      onEvent,
      { type: "family_chat/subscribe", language },
      { resubscribe: false },
    );
  }

  /** Tell the server which conversation is visible, to suppress its pushes. */
  viewing(conversationId: string | null): Promise<void> {
    return this.call("viewing", { conversation_id: conversationId });
  }

  conversations(): Promise<Conversation[]> {
    return this.call("conversations/list");
  }

  conversation(conversationId: string): Promise<Conversation> {
    return this.call("conversations/get", { conversation_id: conversationId });
  }

  messages(conversationId: string, opts: { before_id?: number; after_id?: number; limit?: number } = {}): Promise<Message[]> {
    return this.call("messages/list", { conversation_id: conversationId, ...opts });
  }

  send(
    conversationId: string,
    text: string,
    replyTo: number | null,
    attachmentIds: string[],
    delivery: Delivery = "normal",
  ): Promise<Message> {
    return this.call("messages/send", {
      conversation_id: conversationId,
      text,
      reply_to: replyTo,
      attachment_ids: attachmentIds,
      delivery,
    });
  }

  nudge(conversationId: string, userId: string): Promise<Message> {
    return this.call("nudge", { conversation_id: conversationId, user_id: userId });
  }

  nudgeAck(conversationId: string, messageId: number): Promise<Message | null> {
    return this.call("nudge/ack", { conversation_id: conversationId, message_id: messageId });
  }

  /** `closesAt` in seconds; null: the poll stays open until someone closes it. */
  pollCreate(
    conversationId: string,
    title: string,
    mode: PollMode,
    options: string[],
    closesAt: number | null,
  ): Promise<Message> {
    return this.call("poll/create", { conversation_id: conversationId, title, mode, options, closes_at: closesAt });
  }

  /** Grade or pick an option; null takes the vote back. */
  pollVote(poll: Message, optionId: number, value: PollVote | null): Promise<Message> {
    return this.call("poll/vote", { ...pollRef(poll), option_id: optionId, value });
  }

  pollAdd(poll: Message, text: string): Promise<Message> {
    return this.call("poll/add", { ...pollRef(poll), text });
  }

  pollRemove(poll: Message, optionId: number): Promise<Message> {
    return this.call("poll/remove", { ...pollRef(poll), option_id: optionId });
  }

  pollClose(poll: Message, closed: boolean): Promise<Message> {
    return this.call("poll/close", { ...pollRef(poll), closed });
  }

  /** Notify the people whose vote is missing; returns who they are. */
  pollRemind(poll: Message): Promise<{ user_ids: string[] }> {
    return this.call("poll/remind", pollRef(poll));
  }

  sendShare(shareId: string, conversationId: string, text: string): Promise<Message> {
    return this.call("shares/send", { share_id: shareId, conversation_id: conversationId, text });
  }

  dismissShare(shareId: string): Promise<void> {
    return this.call("shares/dismiss", { share_id: shareId });
  }

  gameCreate(
    conversationId: string,
    game: string,
    options: Record<string, number | string>,
    setup?: Record<string, string>,
  ): Promise<GameView> {
    return this.call("game/create", { conversation_id: conversationId, game, options, ...(setup ? { setup } : {}) });
  }

  /** The caller's chat with the computer (created on first use). */
  gameBotChat(): Promise<Conversation> {
    return this.call("game/bot_chat", {});
  }

  gameGet(gameId: string): Promise<GameView> {
    return this.call("game/get", { game_id: gameId });
  }

  gameRespond(gameId: string, action: GameResponse): Promise<GameView> {
    return this.call("game/respond", { game_id: gameId, action });
  }

  gameMove(gameId: string, move: Record<string, unknown>): Promise<GameView> {
    return this.call("game/move", { game_id: gameId, move });
  }

  gameResign(gameId: string): Promise<GameView> {
    return this.call("game/resign", { game_id: gameId });
  }

  gameDraw(gameId: string, action: "offer" | "accept" | "decline"): Promise<GameView> {
    return this.call("game/draw", { game_id: gameId, action });
  }

  map(): Promise<MapData> {
    return this.call("map");
  }

  search(query: string, conversationId?: string, limit = 50): Promise<SearchResult[]> {
    return this.call("search", { query, conversation_id: conversationId ?? null, limit });
  }

  edit(conversationId: string, messageId: number, text: string): Promise<Message> {
    return this.call("messages/edit", { conversation_id: conversationId, message_id: messageId, text });
  }

  deleteMessage(conversationId: string, messageId: number): Promise<Message> {
    return this.call("messages/delete", { conversation_id: conversationId, message_id: messageId });
  }

  forward(conversationId: string, messageId: number, targetId: string): Promise<Message> {
    return this.call("messages/forward", {
      conversation_id: conversationId,
      message_id: messageId,
      target_id: targetId,
    });
  }

  react(conversationId: string, messageId: number, emoji: string | null): Promise<void> {
    return this.call("messages/react", { conversation_id: conversationId, message_id: messageId, emoji });
  }

  markRead(conversationId: string, messageId?: number): Promise<{ last_read_id: number }> {
    return this.call("messages/read", {
      conversation_id: conversationId,
      ...(messageId ? { message_id: messageId } : {}),
    });
  }

  typing(conversationId: string): Promise<void> {
    return this.call("typing", { conversation_id: conversationId });
  }

  openDirect(userId: string): Promise<Conversation> {
    return this.call("direct/open", { user_id: userId });
  }

  createGroup(name: string, members: string[]): Promise<Conversation> {
    return this.call("groups/create", { name, members });
  }

  updateGroup(conversationId: string, changes: { name?: string; add_members?: string[] }): Promise<Conversation> {
    return this.call("groups/update", { conversation_id: conversationId, ...changes });
  }

  leaveGroup(conversationId: string): Promise<void> {
    return this.call("groups/leave", { conversation_id: conversationId });
  }

  deleteGroup(conversationId: string): Promise<void> {
    return this.call("groups/delete", { conversation_id: conversationId });
  }

  clearHistory(conversationId: string, everyone = false): Promise<void> {
    return this.call("conversations/clear", { conversation_id: conversationId, everyone });
  }

  hide(conversationId: string, hidden = true): Promise<void> {
    return this.call("conversations/hide", { conversation_id: conversationId, hidden });
  }

  markUnread(conversationId: string): Promise<void> {
    return this.call("messages/unread", { conversation_id: conversationId });
  }

  mute(conversationId: string, muted: boolean): Promise<void> {
    return this.call("conversations/mute", { conversation_id: conversationId, muted });
  }

  setTheme(theme: Theme): Promise<void> {
    return this.call("prefs/set", { theme });
  }

  /** Create a theme (no id) or change one of my own. */
  saveTheme(theme: { id?: string; name: string; shared: boolean; style: ThemeStyle }): Promise<CustomTheme> {
    return this.call("themes/save", {
      ...(theme.id ? { theme_id: theme.id } : {}),
      name: theme.name,
      shared: theme.shared,
      style: theme.style,
    });
  }

  deleteTheme(themeId: string): Promise<void> {
    return this.call("themes/delete", { theme_id: themeId });
  }

  /** Share my location or not; null follows the integration default. */
  setShareLocation(share: boolean | null): Promise<void> {
    return this.call("prefs/set", { share_location: share });
  }

  /** Keep photo metadata (EXIF) when sending; null follows the integration default. */
  setKeepExif(keep: boolean | null): Promise<void> {
    return this.call("prefs/set", { keep_exif: keep });
  }

  /** The next greeting, to play its fireworks on this screen only. */
  previewGreeting(): Promise<Greeting> {
    return this.call("greetings/preview");
  }

  /** Remember that the fireworks of a greeting were shown. */
  setGreetingSeen(messageId: number): Promise<void> {
    return this.call("prefs/set", { greeting_seen: messageId });
  }

  /** My own Android phones. */
  phones(): Promise<Phone[]> {
    return this.call("phones/list");
  }

  /** Open Android's WebView settings on one of my phones. */
  openWebviewSettings(phoneId: string): Promise<void> {
    return this.call("phones/webview_settings", { phone_id: phoneId });
  }

  /** Save the quick-send list; null restores the defaults. */
  setQuickMessages(messages: string[] | null): Promise<void> {
    return this.call("prefs/set", { quick_messages: messages });
  }

  /** Upload a file (and optional JPEG thumbnail) into a conversation. */
  async upload(
    conversationId: string,
    file: Blob,
    filename: string,
    meta: { width?: number; height?: number; duration?: number; thumbnail?: Blob },
  ): Promise<{ id: string }> {
    const form = new FormData();
    // Text fields must come before the files: the server authorises the
    // upload before it accepts any bytes.
    form.append("conversation_id", conversationId);
    if (meta.width) form.append("width", String(Math.round(meta.width)));
    if (meta.height) form.append("height", String(Math.round(meta.height)));
    if (meta.duration) form.append("duration", String(meta.duration));
    if (meta.thumbnail) form.append("thumbnail", meta.thumbnail, "thumb.jpg");
    form.append("file", file, filename);
    const response = await this.hass().fetchWithAuth("/api/family_chat/upload", { method: "POST", body: form });
    if (!response.ok) {
      let code = String(response.status);
      try {
        code = (await response.json()).error ?? code;
      } catch {
        // Keep the status code.
      }
      throw new Error(code);
    }
    return response.json();
  }

  // -- shared lists (Home Assistant to-do lists) ---------------------------

  /**
   * Follow a to-do list's items with Home Assistant's own subscription: the
   * first event has every item, later ones follow each change.
   */
  subscribeTodo(entityId: string, onItems: (items: TodoItem[]) => void): Promise<() => Promise<void>> {
    return this.hass().connection.subscribeMessage<{ items: TodoItem[] }>(
      (event) => onItems(event.items ?? []),
      { type: "todo/item/subscribe", entity_id: entityId },
      { resubscribe: false },
    );
  }

  /** Without `split` every text is one item, even with a comma in it. */
  listAdd(entityId: string, items: string[], split = true): Promise<{ results: ListAddResult[] }> {
    return this.call("lists/add", { entity_id: entityId, items, split });
  }

  listSetDone(entityId: string, uid: string, done: boolean): Promise<void> {
    return this.call("lists/update", { entity_id: entityId, uid, done });
  }

  listRename(entityId: string, uid: string, text: string): Promise<{ item: string }> {
    return this.call("lists/update", { entity_id: entityId, uid, rename: text });
  }

  listRemove(entityId: string, uids: string[]): Promise<void> {
    return this.call("lists/remove", { entity_id: entityId, uids });
  }

  /** Remember the open items the user has now seen (clears the unread badge). */
  listSeen(entityId: string, uids: string[]): Promise<void> {
    return this.call("lists/seen", { entity_id: entityId, uids });
  }

  listClearCompleted(entityId: string): Promise<void> {
    return this.call("lists/clear_completed", { entity_id: entityId });
  }
}
