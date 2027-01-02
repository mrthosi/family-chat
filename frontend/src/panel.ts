import { LitElement, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { loadChunk } from "./chunk";
import { live } from "lit/directives/live.js";
import { repeat } from "lit/directives/repeat.js";
import { ChatApi } from "./api";
import "./composer-input";
import type { FamilyChatComposerInput } from "./composer-input";
import { translator, resolveLanguage, type StringKey, type Translate } from "./i18n";
import { icon } from "./icons";
import type { ListAction } from "./lists";
import { LongPress } from "./long-press";
import type { MapPerson, MapPin } from "./map";
import "./poll";
import { isRated, missingVotes, waitingFor, type PollAction } from "./poll-logic";
import { layoutStyles, themeStyles } from "./styles";
import type { ThemeAction, ThemeDraft } from "./theme-editor";
import { CUSTOM_THEME_PREFIX, builtinStyle, isDarkStyle, textOn, themeVars } from "./themes";
import type {
  Attachment,
  Bootstrap,
  BuiltinTheme,
  Conversation,
  CustomTheme,
  GameInfo,
  GameResponse,
  GameSummary,
  GameView,
  Greeting,
  HomeAssistant,
  ListAddResult,
  ListInfo,
  LiveEvent,
  MapData,
  Message,
  Participant,
  Phone,
  SearchResult,
  Share,
  Theme,
  TodoItem,
  PollMode,
} from "./types";
import {
  avatarColor,
  copyText,
  formatDay,
  formatDuration,
  formatListTime,
  formatSize,
  formatTime,
  hassChanged,
  initials,
  isEmojiOnly,
  isFireworksCommand,
  isListId,
  isVisualMedia,
  linkify,
  listIcon,
  parseDelivery,
  parseListCommand,
  parsePollCommand,
  prepareFile,
  sameDay,
  splitSnippet,
  type Delivery,
  type PreparedFile,
} from "./util";

const PANEL_PATH = "/family-chat";
const QUICK_REACTIONS = ["❤️", "👍", "😂", "😮", "😢", "🙏"];
const TYPING_SEND_INTERVAL = 3000;
const TYPING_SHOW_MS = 6000;
const PAGE_SIZE = 40;
const SEARCH_DELAY_MS = 250;
const SEARCH_MIN_LENGTH = 2;
const JUMP_PAGE_SIZE = 100;
const JUMP_MAX_PAGES = 30;
const RETRY_MIN_MS = 2000;
const RETRY_MAX_MS = 30000;

interface ChatSearch {
  query: string;
  results: SearchResult[];
  index: number;
  busy: boolean;
}
const SYSTEM_ID = "system";
/** The computer player of the games; it has a private chat with each user. */
const BOT_ID = "bot";
const EDIT_WINDOW_S = 15 * 60;

interface PendingUpload {
  key: number;
  prepared: PreparedFile;
  state: "uploading" | "done" | "error";
  attachmentId?: string;
}

type Sheet =
  | { kind: "new" }
  | { kind: "group"; selected: Set<string>; name: string }
  | { kind: "info"; addSelected: Set<string> | null; rename: string | null }
  | { kind: "settings"; quickDraft?: string }
  | { kind: "quick" }
  | { kind: "keyboard"; phones: Phone[] | null; busy?: boolean; sentTo?: string }
  | { kind: "details"; message: Message }
  | { kind: "forward"; message: Message }
  | { kind: "share"; share: Share; text: string }
  | { kind: "list_pick"; items: string[]; split: boolean }
  | { kind: "poll"; title: string; mode: PollMode; options: string; deadline: PollDeadline; customDeadline: string; busy?: boolean }
  | {
      kind: "games";
      options: Record<string, Record<string, number | string>>;
      /** Secret text fields of the group games, per game. */
      setup?: Record<string, Record<string, string>>;
      /** Only this game (e.g. "new game" of one that needs a secret). */
      only?: string;
      /** The category shown; none: all, under headers. */
      category?: string;
    };

/** Small symbol of each game on its chat card and in the picker. */
const GAME_ICONS: Record<string, string> = {
  tictactoe: "⭕",
  connect4: "🔴",
  reversi: "⚫",
  battleship: "🚢",
  dots: "🔲",
  chess: "♟️",
  rps: "✊",
  quiz: "❓",
  wordguess: "🔤",
  dice: "🎲",
  whoami: "🕵️",
  sketch: "🎨",
  story: "📖",
  teamquiz: "👥",
  spy: "🔍",
  charades: "🎭",
  makao: "🃏",
  zsir: "🎴",
  huszonegy: "🪙",
  blackjack: "♠️",
  romi: "♥️",
  tarka: "🌈",
  holdem: "♣️",
};

/** Categories of the game picker, in order; a game not listed goes last. */
const GAME_CATEGORIES: [string, string[]][] = [
  ["board", ["tictactoe", "connect4", "reversi", "dots", "chess", "battleship"]],
  ["quick", ["rps", "dice"]],
  ["cards", ["makao", "zsir", "huszonegy", "blackjack", "romi", "tarka", "holdem"]],
  ["words", ["quiz", "wordguess", "whoami"]],
  ["creative", ["sketch", "story"]],
  ["team", ["teamquiz", "spy", "charades"]],
];

function gameCategory(id: string): string {
  return GAME_CATEGORIES.find(([, ids]) => ids.includes(id))?.[0] ?? "other";
}

/** Quick deadlines of a new poll, in hours; "custom" asks for the time. */
const POLL_DEADLINES = { none: 0, "1h": 1, "1d": 24, "3d": 72, custom: 0 } as const;
type PollDeadline = keyof typeof POLL_DEADLINES;
const POLL_MODES: PollMode[] = ["food", "rate", "single", "multi"];
const MAX_POLL_OPTIONS = 30;
const POLL_ERRORS: Record<string, StringKey> = {
  closed: "poll_closed",
  exists: "poll_exists",
  too_many: "poll_full",
  bad_deadline: "poll_deadline_bad",
  rate_limited: "poll_remind_wait",
  unavailable: "poll_remind_failed",
};

/** Labels of the setup fields in the game picker. */
const SETUP_LABELS: Record<string, StringKey> = {
  "wordguess.word": "game_setup_word",
  "wordguess.hint": "game_setup_word_hint",
  "whoami.secret": "game_setup_secret",
  "whoami.hint": "game_setup_secret_hint",
  "story.opening": "game_setup_opening",
};

interface Route {
  prefix: string;
  path: string;
}

/**
 * The Family Chat sidebar panel.
 *
 * Holds all client state; rendering is split into small methods. Narrow
 * screens show either the list or the open conversation, wide screens show
 * both side by side.
 */
export class FamilyChatPanel extends LitElement {
  static styles = [themeStyles, layoutStyles];

  static properties = {
    // Home Assistant hands over a new hass object on every state change in
    // the house. The panel only reads the connection, language and theme from
    // it, so other changes must not re-render the whole chat: on a busy
    // install (and in the flood after a restart) that kept the main thread
    // busy enough to stall the page.
    hass: { attribute: false, hasChanged: hassChanged },
    narrow: { type: Boolean, reflect: true },
    route: { attribute: false },
    panel: { attribute: false },
    _boot: { state: true },
    _error: { state: true },
    _conversations: { state: true },
    _messages: { state: true },
    _typing: { state: true },
    _online: { state: true },
    _replyTo: { state: true },
    _editing: { state: true },
    _pending: { state: true },
    _draft: { state: true },
    _sheet: { state: true },
    _context: { state: true },
    _convMenu: { state: true },
    _sendMenu: { state: true },
    _viewer: { state: true },
    _toast: { state: true },
    _hasOlder: { state: true },
    _listQuery: { state: true },
    _listResults: { state: true },
    _chatSearch: { state: true },
    _flashId: { state: true },
    _openPolls: { state: true },
    _shares: { state: true },
    _mapView: { state: true },
    _game: { state: true },
    _todo: { state: true },
    _listSeen: { state: true },
    _listFresh: { state: true },
    _listChunk: { state: true },
    _themeEdit: { state: true },
    _themeBusy: { state: true },
    _fireworks: { state: true },
  };

  hass!: HomeAssistant;
  narrow = false;
  route?: Route;
  panel?: unknown;

  private _boot: Bootstrap | null = null;
  private _error: string | null = null;
  private _conversations = new Map<string, Conversation>();
  private _messages = new Map<string, Message[]>();
  private _hasOlder = new Map<string, boolean>();
  private _typing = new Map<string, Map<string, number>>();
  private _online = new Set<string>();
  private _replyTo: Message | null = null;
  private _editing: Message | null = null;
  private _pending: PendingUpload[] = [];
  private _draft = "";
  private _sheet: Sheet | null = null;
  private _context: Message | null = null;
  private _convMenu: Conversation | null = null;
  private _sendMenu = false;
  private _suppressSendClick = false;
  private _suppressRowClick = false;
  private _viewer: Attachment | null = null;
  private _toast: string | null = null;
  private _listQuery = "";
  private _listResults: SearchResult[] | null = null;
  private _chatSearch: ChatSearch | null = null;
  private _flashId: number | null = null;
  /** Messages with an open poll in my chats, also those not loaded (id -> message). */
  private _openPolls = new Map<number, Message>();
  /** The poll the bar above the chat showed last, so that the next tap shows another one. */
  private _pollShown = 0;
  private _shares: Share[] = [];
  private _mapView: { focusUser: string | null; pin: MapPin | null; data: MapData | null } | null = null;
  /** The game shown full screen; its board code is loaded on demand. */
  private _game: GameView | null = null;
  /** Items of the shared lists, live from Home Assistant (entity id -> items). */
  private _todo = new Map<string, TodoItem[]>();
  private _todoUnsubs: (() => Promise<void>)[] = [];
  /** Open items the user has seen, per list; a list without entry was never opened. */
  private _listSeen = new Map<string, Set<string>>();
  /** Items that were new when the open list was opened (highlighted there). */
  private _listFresh: { entityId: string; uids: Set<string> } | null = null;
  /** The list view's code is loaded (on first open). */
  private _listChunk = false;
  /** The theme open in the theme editor. */
  private _themeEdit: ThemeDraft | null = null;
  private _themeBusy = false;
  /** The greeting whose fireworks are playing. */
  private _fireworks: Greeting | null = null;
  /** A greeting that arrived while the page was hidden; plays when it is seen. */
  private _greetingWaiting: Message | null = null;
  /** Message id of the last greeting played on its own, so it plays only once. */
  private _greetingPlayed = 0;
  private _searchTimer?: number;
  private _flashTimer?: number;
  private _searchSeq = 0;
  private _jumping = false;

  private _api = new ChatApi(() => this.hass);
  private _unsubscribe?: () => Promise<void>;
  private _lastTypingSent = 0;
  private _pendingKey = 0;
  private _stickToBottom = true;
  private _longPress = new LongPress();
  private _toastTimer?: number;
  private _nudgeTimer?: number;
  private _typingTimer?: number;
  private _lastViewing: string | null | undefined;
  private _language = "en";
  private _t: Translate = translator("en");

  // -- lifecycle ---------------------------------------------------------

  connectedCallback(): void {
    super.connectedCallback();
    document.addEventListener("visibilitychange", this._onVisibility);
    window.addEventListener("resize", this._fitToViewport);
    window.visualViewport?.addEventListener("resize", this._fitToViewport);
    this._fitToViewport();
    if (this.hass) void this._start();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    document.removeEventListener("visibilitychange", this._onVisibility);
    window.removeEventListener("resize", this._fitToViewport);
    window.visualViewport?.removeEventListener("resize", this._fitToViewport);
    this._detachConnection();
    this._dropSubscription();
    this._dropListSubscriptions();
    this._longPress.cancel();
    window.clearTimeout(this._retryTimer);
    window.clearInterval(this._typingTimer);
    this._started = false;
  }

  /**
   * Size the panel to the space between its top edge and the bottom of the
   * screen. The companion app puts a safe-area inset above the panel, so a
   * plain 100dvh pushed the composer below the screen until something
   * scrolled the page.
   */
  private _fitToViewport = (): void => {
    const top = this.getBoundingClientRect().top + window.scrollY;
    const height = window.innerHeight - Math.max(0, top);
    if (height > 200) this.style.setProperty("--fc-host-height", `${Math.floor(height)}px`);
  };

  protected firstUpdated(): void {
    this._fitToViewport();
  }

  protected willUpdate(changed: PropertyValues): void {
    if (changed.has("hass") && this.hass) {
      const language = resolveLanguage(this.hass.locale?.language ?? this.hass.language);
      if (language !== this._language || !changed.get("hass")) {
        this._language = language;
        this._t = translator(language);
      }
      this._applyTheme();
      if (!this._started) {
        if (this.isConnected) void this._start();
      } else if (this.hass.connection !== this._conn) {
        // The frontend replaced its connection: follow the new one.
        this._attachConnection();
        this._dropSubscription();
        void this._connect(true);
      }
    }
  }

  protected updated(changed: PropertyValues): void {
    if (changed.has("route") || changed.has("_boot")) {
      const id = this._currentId;
      if (isListId(id)) {
        if (!this._listChunk) void loadChunk(() => import("./lists")).then(() => (this._listChunk = true));
      } else if (id && this._boot && !this._messages.has(id)) void this._loadMessages(id);
      if (id && this._boot) void this._markRead(id);
      this._reportViewing();
      if (changed.has("route")) {
        this._fitToViewport();
        this._stickToBottom = true;
        this._replyTo = null;
        if (this._editing) this._cancelEdit();
        if (this._chatSearch && !this._jumping) this._chatSearch = null;
      }
    }
    if (changed.has("route") || changed.has("_boot")) this._jumpToRouteMessage();
    if (changed.has("route")) this._listFresh = null;
    if (changed.has("route") || changed.has("_todo") || changed.has("_boot")) this._markListSeen();
    if (this._stickToBottom) this._scrollToBottom();
  }

  private _started = false;
  private _conn?: HomeAssistant["connection"];
  /** Bumped on every (re)connect so a stale attempt stops on its own. */
  private _connectSeq = 0;
  private _retryTimer?: number;
  private _retryDelay = RETRY_MIN_MS;

  private _start(): void {
    if (this._started) return;
    this._started = true;
    this._attachConnection();
    window.clearInterval(this._typingTimer);
    this._typingTimer = window.setInterval(() => this._expireTyping(), 1000);
    void this._connect(false);
  }

  private _attachConnection(): void {
    this._detachConnection();
    this._conn = this.hass.connection;
    this._conn.addEventListener("ready", this._onReconnect);
    this._conn.addEventListener("disconnected", this._onDisconnect);
  }

  private _detachConnection(): void {
    this._conn?.removeEventListener("ready", this._onReconnect);
    this._conn?.removeEventListener("disconnected", this._onDisconnect);
    this._conn = undefined;
  }

  private _dropSubscription(): void {
    const unsubscribe = this._unsubscribe;
    this._unsubscribe = undefined;
    void unsubscribe?.().catch(() => undefined);
  }

  /**
   * Load the state and subscribe to live updates. While Home Assistant is
   * still starting, family_chat may not be loaded yet even though the socket
   * is up, so failures other than "not a participant" are retried with a
   * growing delay until it answers.
   */
  private async _connect(reconnect: boolean): Promise<void> {
    const seq = ++this._connectSeq;
    window.clearTimeout(this._retryTimer);
    try {
      await this._bootstrap();
      if (seq !== this._connectSeq) return;
      const unsubscribe = await this._api.subscribe(this._language, (event) => this._onEvent(event));
      if (seq !== this._connectSeq) {
        void unsubscribe().catch(() => undefined);
        return;
      }
      this._dropSubscription();
      this._unsubscribe = unsubscribe;
      this._retryDelay = RETRY_MIN_MS;
      void this._subscribeLists(seq);
      if (reconnect) await this._catchUp();
    } catch (err) {
      if (seq !== this._connectSeq) return;
      const code = (err as { code?: string })?.code;
      if (code === "forbidden") {
        this._error = this._t("not_participant");
        return;
      }
      // Keep showing the chat we already have; only a first load shows the error.
      if (!this._boot) this._error = this._t("error");
      const delay = this._retryDelay;
      this._retryDelay = Math.min(this._retryDelay * 2, RETRY_MAX_MS);
      // A dropped socket retries from its "ready" event instead.
      if (this.hass?.connected === false) return;
      this._retryTimer = window.setTimeout(() => {
        if (seq === this._connectSeq && this.isConnected) void this._connect(reconnect);
      }, delay);
    }
  }

  private async _bootstrap(): Promise<void> {
    const boot = await this._api.bootstrap();
    this._conversations = new Map(boot.conversations.map((c) => [c.id, c]));
    this._online = new Set(boot.online);
    this._boot = boot;
    this._applyTheme();
    this._error = null;
    this._openPolls = new Map((boot.polls ?? []).map((m) => [m.id, m]));
    this._shares = boot.shares ?? [];
    this._listSeen = new Map(Object.entries(boot.list_seen ?? {}).map(([id, uids]) => [id, new Set(uids)]));
    this._offerShare();
    if (boot.greeting) this._offerGreeting(boot.greeting);
  }

  /** Fetch what arrived in the open chat while we were offline. */
  private async _catchUp(): Promise<void> {
    const id = this._currentId;
    if (id) {
      const list = this._messages.get(id);
      const last = list?.[list.length - 1]?.id;
      if (last) await this._loadNewer(id, last);
      else await this._loadMessages(id);
    }
    this._lastViewing = undefined;
    this._reportViewing();
  }

  private _onReconnect = (): void => {
    this._retryDelay = RETRY_MIN_MS;
    void this._connect(true);
  };

  private _onDisconnect = (): void => {
    // The server dropped the subscription with the socket; a stale retry
    // timer must not race the reconnect.
    this._connectSeq++;
    window.clearTimeout(this._retryTimer);
    this._unsubscribe = undefined;
    // The list subscriptions ended with the socket too.
    this._todoUnsubs = [];
  };

  private _onVisibility = (): void => {
    this._reportViewing();
    this._markListSeen();
    if (this._greetingWaiting) this._offerGreeting(this._greetingWaiting);
    if (document.visibilityState === "visible" && this._currentId) void this._markRead(this._currentId);
  };

  // -- derived state -----------------------------------------------------

  private get _me(): string {
    return this._boot?.me ?? "";
  }

  private get _currentId(): string | null {
    const path = this.route?.path ?? "";
    const id = path.replace(/^\//, "").split("/")[0];
    return id || null;
  }

  /** A poll reminder links to /family-chat/<chat>/<message>: show that message, then drop it from the URL. */
  private _jumpToRouteMessage(): void {
    const [id, message] = (this.route?.path ?? "").replace(/^\//, "").split("/");
    if (!this._boot || !/^\d+$/.test(message ?? "") || !this._conversations.has(id)) return;
    window.history.replaceState(null, "", `${PANEL_PATH}/${id}`);
    window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: true } }));
    void this._jumpOnceRouted(id, Number(message)).catch(() => undefined);
  }

  /** Jump after the cleaned route arrived, as a route change scrolls to the bottom. */
  private async _jumpOnceRouted(id: string, messageId: number): Promise<void> {
    for (let i = 0; i < 30 && /\/\d+$/.test(this.route?.path ?? ""); i++) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    await this._jumpTo(id, messageId);
  }

  /** The shared list open in place of a conversation, if any. */
  private get _currentList(): ListInfo | undefined {
    const id = this._currentId;
    return isListId(id) ? this._boot?.lists?.find((l) => l.entity_id === id) : undefined;
  }

  private get _current(): Conversation | undefined {
    const id = this._currentId;
    return id ? this._conversations.get(id) : undefined;
  }

  private _participant(userId: string): Participant | undefined {
    return this._boot?.participants.find((p) => p.user_id === userId);
  }

  /** Zone label for a participant, or "" when unknown or not shared. */
  private _zoneLabel(userId: string): string {
    const location = this._participant(userId)?.location;
    if (!location) return "";
    return location.zone ?? (location.state === "not_home" ? this._t("away") : "");
  }

  private _sharesLocation(): boolean {
    const own = this._boot?.prefs.share_location;
    return own ?? this._boot?.share_location_default ?? true;
  }

  private _keepsExif(): boolean {
    return this._boot?.prefs.keep_exif ?? this._boot?.keep_exif_default ?? false;
  }

  private async _setKeepExif(keep: boolean): Promise<void> {
    if (this._boot) this._boot = { ...this._boot, prefs: { ...this._boot.prefs, keep_exif: keep } };
    await this._api.setKeepExif(keep).catch(() => this._showToast(this._t("error")));
  }

  private async _setShareLocation(share: boolean): Promise<void> {
    if (this._boot) this._boot = { ...this._boot, prefs: { ...this._boot.prefs, share_location: share } };
    await this._api.setShareLocation(share).catch(() => this._showToast(this._t("error")));
  }

  private _name(userId: string): string {
    if (userId === this._me) return this._t("you");
    if (userId === SYSTEM_ID) return this._participant(SYSTEM_ID)?.name ?? this._t("home");
    if (userId === BOT_ID) return this._t("bot_name");
    return this._participant(userId)?.name ?? "?";
  }

  private _firstName(userId: string): string {
    return this._name(userId).split(" ")[0];
  }

  private _otherMember(conversation: Conversation): string | undefined {
    return conversation.members.find((m) => m.user_id !== this._me)?.user_id;
  }

  private _title(conversation: Conversation): string {
    switch (conversation.kind) {
      case "wall":
        return this._t("family_wall");
      case "system":
        return this._participant(SYSTEM_ID)?.name ?? this._t("home");
      case "bot":
        return this._t("bot_name");
      case "direct": {
        const other = this._otherMember(conversation);
        return other ? this._name(other) : "?";
      }
      default:
        return conversation.name ?? "?";
    }
  }

  private _sortedConversations(): Conversation[] {
    // The computer chat is left out once no game can be played there.
    const bot = this._botGames().length > 0;
    return [...this._conversations.values()].filter((c) => !c.hidden && (bot || c.kind !== "bot")).sort((a, b) => {
      // The family wall stays on top; the rest by latest activity.
      if (a.kind === "wall") return -1;
      if (b.kind === "wall") return 1;
      return b.updated_at - a.updated_at;
    });
  }

  private _isMuted(conversation: Conversation): boolean {
    return !!conversation.members.find((m) => m.user_id === this._me)?.muted;
  }

  // -- data loading ------------------------------------------------------

  private async _loadMessages(id: string): Promise<void> {
    try {
      const page = await this._api.messages(id, { limit: PAGE_SIZE });
      this._messages = new Map(this._messages).set(id, page);
      this._hasOlder = new Map(this._hasOlder).set(id, page.length === PAGE_SIZE);
      if (!this._conversations.has(id)) await this._refreshConversation(id);
    } catch {
      this._showToast(this._t("error"));
    }
  }

  private async _loadNewer(id: string, afterId: number): Promise<void> {
    const newer = await this._api.messages(id, { after_id: afterId, limit: 100 });
    for (const message of newer) this._addMessage(message);
  }

  private async _loadOlder(): Promise<void> {
    const id = this._currentId;
    const list = id ? this._messages.get(id) : undefined;
    if (!id || !list?.length) return;
    const scroller = this.renderRoot.querySelector(".messages");
    const before = scroller ? scroller.scrollHeight - scroller.scrollTop : 0;
    const page = await this._api.messages(id, { before_id: list[0].id, limit: PAGE_SIZE });
    this._messages = new Map(this._messages).set(id, [...page, ...list]);
    this._hasOlder = new Map(this._hasOlder).set(id, page.length === PAGE_SIZE);
    this._stickToBottom = false;
    await this.updateComplete;
    if (scroller) scroller.scrollTop = scroller.scrollHeight - before;
  }

  private async _refreshConversation(id: string): Promise<void> {
    try {
      const conversation = await this._api.conversation(id);
      this._conversations = new Map(this._conversations).set(id, conversation);
    } catch {
      // Not visible to us any more.
      this._removeConversation(id);
    }
  }

  private _removeConversation(id: string): void {
    const next = new Map(this._conversations);
    next.delete(id);
    this._conversations = next;
    this._dropPolls(id);
    if (this._currentId === id) this._navigate(null);
  }

  /** Drop cached messages of a cleared chat and reload what is left. */
  private _historyCleared(id: string): void {
    const messages = new Map(this._messages);
    messages.delete(id);
    this._messages = messages;
    this._dropPolls(id);
    const hasOlder = new Map(this._hasOlder);
    hasOlder.delete(id);
    this._hasOlder = hasOlder;
    if (this._game?.conversation_id === id) this._game = null;
    if (this._currentId === id) {
      this._chatSearch = null;
      void this._loadMessages(id);
    }
    void this._refreshConversation(id);
  }

  private async _clearHistory(conversation: Conversation, everyone: boolean): Promise<void> {
    if (!window.confirm(this._t(everyone ? "confirm_clear_for_everyone" : "confirm_clear_for_me"))) return;
    try {
      await this._api.clearHistory(conversation.id, everyone);
      this._sheet = null;
    } catch {
      this._showToast(this._t("error"));
    }
  }

  // -- live events -------------------------------------------------------

  private _onEvent(event: LiveEvent): void {
    switch (event.type) {
      case "message":
        this._trackPoll(event.message);
        this._addMessage(event.message);
        this._maybeFeelNudge(event.message);
        if (event.message.extra?.greeting) this._offerGreeting(event.message);
        break;
      case "message_updated":
        this._trackPoll(event.message);
        this._maybeOpenAcceptedGame(event.message);
        this._replaceMessage(event.message);
        break;
      case "reaction":
        this._updateMessage(event.conversation_id, event.message_id, (m) => {
          const reactions = { ...m.reactions };
          if (event.emoji) reactions[event.user_id] = event.emoji;
          else delete reactions[event.user_id];
          return { ...m, reactions };
        });
        break;
      case "read":
        this._updateConversation(event.conversation_id, (c) => ({
          ...c,
          unread: event.user_id === this._me ? 0 : c.unread,
          marked_unread: event.user_id === this._me ? false : c.marked_unread,
          members: c.members.map((m) =>
            m.user_id === event.user_id ? { ...m, last_read_id: event.last_read_id } : m,
          ),
        }));
        break;
      case "typing": {
        const typing = new Map(this._typing);
        const conv = new Map(typing.get(event.conversation_id) ?? []);
        conv.set(event.user_id, Date.now() + TYPING_SHOW_MS);
        typing.set(event.conversation_id, conv);
        this._typing = typing;
        break;
      }
      case "presence": {
        const online = new Set(this._online);
        if (event.online) online.add(event.user_id);
        else online.delete(event.user_id);
        this._online = online;
        break;
      }
      case "participants":
        if (this._boot) this._boot = { ...this._boot, participants: event.participants };
        break;
      case "themes":
        if (this._boot) this._boot = { ...this._boot, themes: event.themes };
        this._applyTheme();
        break;
      case "conversation_changed":
        void this._refreshConversation(event.conversation_id);
        break;
      case "conversation_removed":
        this._removeConversation(event.conversation_id);
        break;
      case "history_cleared":
        this._historyCleared(event.conversation_id);
        break;
      case "list_seen":
        this._listSeen = new Map(this._listSeen).set(event.entity_id, new Set(event.uids));
        break;
      case "location":
        if (this._mapView?.data) {
          const others = this._mapView.data.people.filter((p) => p.user_id !== event.user_id);
          const data = { ...this._mapView.data, people: [...others, { ...event.location, user_id: event.user_id }] };
          this._mapView = { ...this._mapView, data };
        }
        break;
      case "share":
        this._shares = [...this._shares.filter((s) => s.id !== event.share.id), event.share];
        this._offerShare();
        break;
      case "game":
        if (this._game?.id === event.game.id) this._game = event.game;
        break;
      case "share_closed":
        this._shares = this._shares.filter((s) => s.id !== event.share_id);
        if (this._sheet?.kind === "share" && this._sheet.share.id === event.share_id) {
          this._sheet = null;
          this._offerShare();
        }
        break;
    }
  }

  private _addMessage(message: Message): void {
    const id = message.conversation_id;
    const list = this._messages.get(id);
    if (list) {
      if (list.some((m) => m.id === message.id)) return;
      this._messages = new Map(this._messages).set(id, [...list, message].sort((a, b) => a.id - b.id));
    }
    // Stop showing "typing" for the sender.
    const typing = this._typing.get(id);
    if (typing?.has(message.sender_id)) {
      const conv = new Map(typing);
      conv.delete(message.sender_id);
      this._typing = new Map(this._typing).set(id, conv);
    }
    const conversation = this._conversations.get(id);
    if (!conversation) {
      void this._refreshConversation(id);
      return;
    }
    const viewing = this._currentId === id && document.visibilityState === "visible";
    const mine = message.sender_id === this._me;
    this._updateConversation(id, (c) => ({
      ...c,
      last_message: message,
      updated_at: message.created_at,
      unread: mine || viewing ? 0 : c.unread + 1,
      hidden: false,
      marked_unread: mine || viewing ? false : c.marked_unread,
    }));
    if (viewing && !mine) void this._markRead(id, message.id);
    if (mine) this._stickToBottom = true;
  }

  private _replaceMessage(message: Message): void {
    this._updateMessage(message.conversation_id, message.id, () => message);
    this._updateConversation(message.conversation_id, (c) =>
      c.last_message?.id === message.id ? { ...c, last_message: message } : c,
    );
  }

  private _updateMessage(conversationId: string, messageId: number, fn: (m: Message) => Message): void {
    const list = this._messages.get(conversationId);
    if (!list) return;
    this._messages = new Map(this._messages).set(
      conversationId,
      list.map((m) => (m.id === messageId ? fn(m) : m)),
    );
  }

  private _updateConversation(id: string, fn: (c: Conversation) => Conversation): void {
    const conversation = this._conversations.get(id);
    if (conversation) this._conversations = new Map(this._conversations).set(id, fn(conversation));
  }

  private _expireTyping(): void {
    const now = Date.now();
    let changed = false;
    const next = new Map<string, Map<string, number>>();
    for (const [conv, users] of this._typing) {
      const alive = new Map([...users].filter(([, until]) => until > now));
      if (alive.size !== users.size) changed = true;
      if (alive.size) next.set(conv, alive);
    }
    if (changed) this._typing = next;
  }

  // -- actions -----------------------------------------------------------

  private _navigate(conversationId: string | null): void {
    const path = conversationId ? `${PANEL_PATH}/${conversationId}` : PANEL_PATH;
    if (window.location.pathname === path) return;
    window.history.pushState(null, "", path);
    window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
  }

  private _reportViewing(): void {
    if (!this._boot) return;
    const visible = document.visibilityState === "visible";
    const viewing = visible ? this._currentId : null;
    if (viewing === this._lastViewing) return;
    this._lastViewing = viewing;
    void this._api.viewing(viewing).catch(() => undefined);
  }

  private async _markRead(id: string, messageId?: number): Promise<void> {
    const conversation = this._conversations.get(id);
    if (!conversation || document.visibilityState !== "visible") return;
    if (!messageId && conversation.unread === 0) return;
    this._updateConversation(id, (c) => ({ ...c, unread: 0, marked_unread: false }));
    await this._api.markRead(id, messageId).catch(() => undefined);
  }

  private async _openDirect(userId: string): Promise<void> {
    try {
      const conversation = await this._api.openDirect(userId);
      this._conversations = new Map(this._conversations).set(conversation.id, conversation);
      this._sheet = null;
      this._navigate(conversation.id);
    } catch {
      this._showToast(this._t("error"));
    }
  }

  /** Games that can be played in the computer chat. */
  private _botGames(): GameInfo[] {
    return (this._boot?.games ?? []).filter((g) => g.bot?.length);
  }

  private async _openBotChat(): Promise<void> {
    try {
      const conversation = await this._api.gameBotChat();
      this._conversations = new Map(this._conversations).set(conversation.id, conversation);
      this._sheet = null;
      this._navigate(conversation.id);
    } catch {
      this._showToast(this._t("error"));
    }
  }

  private async _createGroup(name: string, members: Set<string>): Promise<void> {
    try {
      const conversation = await this._api.createGroup(name, [...members]);
      this._conversations = new Map(this._conversations).set(conversation.id, conversation);
      this._sheet = null;
      this._navigate(conversation.id);
    } catch {
      this._showToast(this._t("error"));
    }
  }

  /** The user's quick-send list (their own, or the language defaults). */
  private _quickMessages(): string[] {
    const own = this._boot?.prefs.quick_messages;
    if (own) return own;
    return this._t("quick_messages_defaults")
      .split("\n")
      .filter((line) => line.trim());
  }

  private async _sendQuick(text: string): Promise<void> {
    const id = this._currentId;
    this._sheet = null;
    if (!id) return;
    const replyTo = this._replyTo?.id ?? null;
    this._replyTo = null;
    this._stickToBottom = true;
    try {
      this._addMessage(await this._api.send(id, text, replyTo, []));
    } catch {
      this._showToast(this._t("send_failed"));
    }
  }

  private async _saveQuickMessages(draft: string | undefined, reset = false): Promise<void> {
    const messages = reset
      ? null
      : (draft ?? "")
          .split("\n")
          .map((line) => line.trim().slice(0, 200))
          .filter(Boolean)
          .slice(0, 30);
    if (this._boot) this._boot = { ...this._boot, prefs: { ...this._boot.prefs, quick_messages: messages } };
    this._sheet = { kind: "settings" };
    try {
      await this._api.setQuickMessages(messages);
      this._showToast(this._t("saved"));
    } catch {
      this._showToast(this._t("error"));
    }
  }

  private async _send(chosen: Delivery = "normal"): Promise<void> {
    const id = this._currentId;
    this._sendMenu = false;
    if (!id) return;
    if (this._editing) {
      await this._saveEdit();
      return;
    }
    if (!this._pending.length && isFireworksCommand(this._draft)) {
      this._draft = "";
      await this._api
        .previewGreeting()
        .then((greeting) => this._playGreeting(greeting))
        .catch(() => this._showToast(this._t("error")));
      return;
    }
    const listText = this._boot?.lists?.length && !this._pending.length ? parseListCommand(this._draft) : null;
    if (listText !== null) {
      if (!listText) {
        this._showToast(this._t("list_command_empty"));
        return;
      }
      this._draft = "";
      this._addToList([listText]);
      return;
    }
    const pollTitle = this._pending.length ? null : parsePollCommand(this._draft);
    if (pollTitle !== null) {
      this._draft = "";
      this._newPoll(pollTitle);
      return;
    }
    const parsed = parseDelivery(this._draft);
    const delivery = chosen !== "normal" ? chosen : parsed.delivery;
    const text = parsed.text.trim();
    if (this._pending.some((p) => p.state === "uploading")) return;
    const attachmentIds = this._pending.filter((p) => p.state === "done").map((p) => p.attachmentId!);
    if (!text && !attachmentIds.length) return;
    if (delivery === "urgent" && !this._boot?.can_send_urgent) {
      this._showToast(this._t("urgent_forbidden"));
      return;
    }
    const replyTo = this._replyTo?.id ?? null;
    const previousDraft = this._draft;
    const previousPending = this._pending;
    this._draft = "";
    this._pending = [];
    this._replyTo = null;
    this._stickToBottom = true;
    try {
      const message = await this._api.send(id, text, replyTo, attachmentIds, delivery);
      this._addMessage(message);
      for (const item of previousPending) if (item.prepared.previewUrl) URL.revokeObjectURL(item.prepared.previewUrl);
    } catch (err) {
      this._draft = previousDraft;
      this._pending = previousPending;
      const code = (err as { code?: string } | null)?.code;
      this._showToast(
        this._t(
          code === "rate_limited" ? "urgent_rate_limited" : code === "forbidden" && delivery === "urgent" ? "urgent_forbidden" : "send_failed",
        ),
      );
    }
  }

  private _sendPressStart(ev: PointerEvent): void {
    if (ev.button > 0 || this._editing) return;
    this._suppressSendClick = false;
    this._longPress.start(ev, () => {
      this._suppressSendClick = true;
      this._sendMenu = true;
      navigator.vibrate?.(10);
    });
  }

  private _sendClick(): void {
    if (this._suppressSendClick) {
      this._suppressSendClick = false;
      return;
    }
    void this._send();
  }

  private _renderSendMenu(): TemplateResult {
    return html`<div class="context" @click=${() => (this._sendMenu = false)}>
      <div class="menu" @click=${(ev: Event) => ev.stopPropagation()}>
        <button class="send-option" @click=${() => this._send("silent")}>
          ${this._t("send_silent")}<small>${this._t("send_silent_hint")}</small>
        </button>
        ${this._boot?.can_send_urgent
          ? html`<button class="send-option urgent" @click=${() => this._send("urgent")}>
              ${this._t("send_urgent")}<small>${this._t("send_urgent_hint")}</small>
            </button>`
          : nothing}
      </div>
    </div>`;
  }

  private _startEdit(message: Message): void {
    this._context = null;
    this._replyTo = null;
    this._editing = message;
    this._draft = message.text;
    this._focusComposer();
  }

  private _cancelEdit(): void {
    this._editing = null;
    this._draft = "";
  }

  private async _saveEdit(): Promise<void> {
    const message = this._editing;
    if (!message) return;
    const text = this._draft.trim();
    if (!text && !message.attachments.length) return;
    this._cancelEdit();
    if (text === message.text) return;
    try {
      this._replaceMessage(await this._api.edit(message.conversation_id, message.id, text));
    } catch {
      this._showToast(this._t("error"));
    }
  }

  private _canEdit(message: Message): boolean {
    return (
      message.sender_id === this._me &&
      !message.deleted &&
      !message.extra?.game &&
      !message.extra?.poll &&
      (!!message.text || message.attachments.length > 0) &&
      Date.now() / 1000 - message.created_at < EDIT_WINDOW_S
    );
  }

  private async _deleteMessage(message: Message): Promise<void> {
    this._context = null;
    if (!window.confirm(this._t("confirm_delete_message"))) return;
    try {
      this._replaceMessage(await this._api.deleteMessage(message.conversation_id, message.id));
    } catch {
      this._showToast(this._t("error"));
    }
  }

  /** Show the oldest waiting share unless another sheet is open. */
  private _offerShare(): void {
    const share = this._shares[0];
    if (!share || this._sheet) return;
    this._sheet = { kind: "share", share, text: share.text };
  }

  private async _sendShare(share: Share, text: string, conversationId: string): Promise<void> {
    this._sheet = null;
    try {
      const sent = await this._api.sendShare(share.id, conversationId, text);
      this._shares = this._shares.filter((s) => s.id !== share.id);
      this._addMessage(sent);
      this._showToast(this._t("share_sent"));
      this._navigate(conversationId);
    } catch {
      this._showToast(this._t("error"));
    }
    this._offerShare();
  }

  private async _dismissShare(share: Share): Promise<void> {
    this._sheet = null;
    this._shares = this._shares.filter((s) => s.id !== share.id);
    await this._api.dismissShare(share.id).catch(() => undefined);
    this._offerShare();
  }

  private async _forward(message: Message, targetId: string): Promise<void> {
    this._sheet = null;
    try {
      const sent = await this._api.forward(message.conversation_id, message.id, targetId);
      this._addMessage(sent);
      this._showToast(this._t("forwarded"));
    } catch {
      this._showToast(this._t("error"));
    }
  }

  /** Pictures or files from the clipboard, or a GIF or sticker from the keyboard. */
  private _onPasteFiles(ev: CustomEvent<File[]>): void {
    void this._addFiles(ev.detail, { stickers: true });
  }

  private _onInput(ev: Event): void {
    this._draft = (ev.currentTarget as FamilyChatComposerInput).value;
    const id = this._currentId;
    const now = Date.now();
    if (id && this._draft && now - this._lastTypingSent > TYPING_SEND_INTERVAL) {
      this._lastTypingSent = now;
      void this._api.typing(id).catch(() => undefined);
    }
  }

  private _onKeyDown(ev: KeyboardEvent): void {
    // Enter sends on desktop; on phones the keyboard's return adds a line.
    if (ev.key === "Enter" && !ev.shiftKey && !this.narrow && !ev.isComposing) {
      ev.preventDefault();
      void this._send();
    }
  }

  private async _onFiles(ev: Event): Promise<void> {
    const input = ev.target as HTMLInputElement;
    const files = [...(input.files ?? [])];
    input.value = "";
    await this._addFiles(files);
  }

  private async _addFiles(files: File[], { stickers = false } = {}): Promise<void> {
    const id = this._currentId;
    if (!id) return;
    for (const file of files) {
      const key = ++this._pendingKey;
      const prepared = await prepareFile(file, { keepExif: this._keepsExif(), stickers });
      const item: PendingUpload = { key, prepared, state: "uploading" };
      this._pending = [...this._pending, item];
      this._api
        .upload(id, prepared.file, prepared.filename, prepared)
        .then((result) => this._setPending(key, { state: "done", attachmentId: result.id }))
        .catch((err: Error) => {
          this._setPending(key, { state: "error" });
          this._showToast(err.message === "too_large" ? this._t("too_large") : this._t("upload_failed"));
        });
    }
  }

  private _setPending(key: number, changes: Partial<PendingUpload>): void {
    this._pending = this._pending.map((p) => (p.key === key ? { ...p, ...changes } : p));
  }

  private _removePending(key: number): void {
    const item = this._pending.find((p) => p.key === key);
    if (item?.prepared.previewUrl) URL.revokeObjectURL(item.prepared.previewUrl);
    this._pending = this._pending.filter((p) => p.key !== key);
  }

  private async _react(message: Message, emoji: string): Promise<void> {
    this._context = null;
    const current = message.reactions[this._me];
    const next = current === emoji ? null : emoji;
    try {
      await this._api.react(message.conversation_id, message.id, next);
    } catch {
      this._showToast(this._t("error"));
    }
  }

  private async _copy(message: Message): Promise<void> {
    this._context = null;
    const ok = await copyText(message.text);
    this._showToast(ok ? this._t("copied") : this._t("error"));
  }

  private _startReply(message: Message): void {
    this._context = null;
    if (this._editing) this._cancelEdit();
    this._replyTo = message;
    this._focusComposer();
  }

  private _focusComposer(): void {
    void this.updateComplete.then(() =>
      this.renderRoot.querySelector<FamilyChatComposerInput>("family-chat-composer-input")?.focus(),
    );
  }

  /** Nudges and "here I am" answers are shown as small event lines. */
  private _isEvent(message: Message): boolean {
    return !message.deleted && !!(message.extra?.nudge || message.extra?.nudge_ack);
  }

  private async _nudge(conversation: Conversation, userId: string): Promise<void> {
    this._context = null;
    this._sheet = null;
    const name = this._firstName(userId);
    try {
      const message = await this._api.nudge(conversation.id, userId);
      this._addMessage(message);
      this._showToast(this._t("nudge_sent", { name }));
    } catch (err) {
      const code = (err as { code?: string } | null)?.code;
      this._showToast(code === "rate_limited" ? this._t("nudge_rate_limited", { name }) : this._t("error"));
    }
  }

  private async _nudgeAck(message: Message): Promise<void> {
    try {
      const ack = await this._api.nudgeAck(message.conversation_id, message.id);
      if (ack) this._addMessage(ack);
    } catch {
      this._showToast(this._t("error"));
    }
  }

  /** Shake the screen (and vibrate where the browser can) when someone nudges me. */
  private _maybeFeelNudge(message: Message): void {
    if (message.extra?.nudge?.to !== this._me || message.sender_id === this._me) return;
    if (Date.now() / 1000 - message.created_at > 60) return;
    this._showToast(this._t("nudge_got", { name: this._firstName(message.sender_id) }));
    try {
      navigator.vibrate?.([500, 200, 500, 200, 500]);
    } catch {
      // Not allowed without a user gesture in some browsers; the shake is enough.
    }
    this.removeAttribute("nudged");
    void this.offsetWidth; // restart the animation
    this.setAttribute("nudged", "");
    window.clearTimeout(this._nudgeTimer);
    this._nudgeTimer = window.setTimeout(() => this.removeAttribute("nudged"), 1600);
  }

  /** Play a new greeting's fireworks once, as soon as the page is visible. */
  private _offerGreeting(message: Message): void {
    const greeting = message.extra?.greeting;
    if (!greeting || message.id <= this._greetingPlayed) return;
    if (document.visibilityState !== "visible") {
      this._greetingWaiting = message;
      return;
    }
    this._greetingWaiting = null;
    this._greetingPlayed = message.id;
    void this._playGreeting(greeting)
      .then(() => this._api.setGreetingSeen(message.id))
      .catch(() => undefined);
  }

  private async _playGreeting(greeting: Greeting): Promise<void> {
    await loadChunk(() => import("./fireworks"));
    this._fireworks = greeting;
  }

  private _greetingText(greeting: Greeting): { title: string; body: string } {
    return greeting.texts[this._language] ?? greeting.texts.en;
  }

  private _renderGreetingCard(greeting: Greeting): TemplateResult {
    const text = this._greetingText(greeting);
    return html`<button
      class="greeting-card"
      @click=${() => this._playGreeting(greeting).catch(() => this._showToast(this._t("error")))}
    >
      <span class="greeting-year">🎆 ${greeting.year}</span>
      <b>${text.title}</b>
      <span>${text.body}</span>
      <small>${this._t("greeting_replay")}</small>
    </button>`;
  }

  private _nudgeAnswered(message: Message, all: Message[]): boolean {
    return all.some((m) => m.extra?.nudge_ack?.of === message.id);
  }

  private _renderEvent(message: Message, all: Message[]): TemplateResult {
    const time = formatTime(message.created_at, this._language);
    const nudge = message.extra?.nudge;
    if (!nudge) {
      return html`<div class="event-line" data-id=${message.id}>
        <span>${this._t("nudge_ack_line", { name: this._firstName(message.sender_id) })} · ${time}</span>
      </div>`;
    }
    const sender = this._firstName(message.sender_id);
    const target = this._firstName(nudge.to);
    const text =
      message.sender_id === this._me
        ? this._t("nudge_you_sent", { name: target })
        : nudge.to === this._me
          ? this._t("nudge_got", { name: sender })
          : this._t("nudge_other", { name: sender, target });
    const canAck =
      nudge.to === this._me && message.sender_id !== SYSTEM_ID && !this._nudgeAnswered(message, all);
    return html`<div class="event-line ${this._flashId === message.id ? "flash" : ""}" data-id=${message.id}>
      <span
        >${text} · ${time}${canAck
          ? html` <button class="event-btn" @click=${() => this._nudgeAck(message)}>${this._t("nudge_ack")}</button>`
          : nothing}</span
      >
    </div>`;
  }

  private _showToast(text: string): void {
    this._toast = text;
    window.clearTimeout(this._toastTimer);
    this._toastTimer = window.setTimeout(() => (this._toast = null), 2500);
  }

  private _scrollToBottom(): void {
    const scroller = this.renderRoot.querySelector(".messages");
    if (scroller) scroller.scrollTop = scroller.scrollHeight;
  }

  private _onScroll(ev: Event): void {
    const el = ev.target as HTMLElement;
    this._stickToBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  }

  private _pressStart(message: Message, ev: PointerEvent): void {
    if (message.deleted || ev.button > 0) return;
    this._longPress.start(ev, () => {
      window.getSelection()?.removeAllRanges();
      this._context = message;
      navigator.vibrate?.(10);
    });
  }

  private _rowPressStart(conversation: Conversation, ev: PointerEvent): void {
    if (ev.button > 0) return;
    this._suppressRowClick = false;
    this._longPress.start(ev, () => {
      this._suppressRowClick = true;
      this._convMenu = conversation;
      navigator.vibrate?.(10);
    });
  }

  private _rowClick(conversation: Conversation): void {
    if (this._suppressRowClick) {
      this._suppressRowClick = false;
      return;
    }
    this._navigate(conversation.id);
  }

  private async _hideConversation(conversation: Conversation): Promise<void> {
    this._convMenu = null;
    this._updateConversation(conversation.id, (c) => ({ ...c, hidden: true, unread: 0 }));
    if (this._currentId === conversation.id) this._navigate(null);
    try {
      await this._api.hide(conversation.id);
      this._showToast(this._t("chat_hidden"));
    } catch {
      this._showToast(this._t("error"));
      void this._refreshConversation(conversation.id);
    }
  }

  private async _toggleUnread(conversation: Conversation): Promise<void> {
    this._convMenu = null;
    try {
      if (conversation.unread) {
        this._updateConversation(conversation.id, (c) => ({ ...c, unread: 0, marked_unread: false }));
        await this._api.markRead(conversation.id);
      } else {
        this._updateConversation(conversation.id, (c) => ({ ...c, unread: 1, marked_unread: true }));
        if (this._currentId === conversation.id) this._navigate(null);
        await this._api.markUnread(conversation.id);
      }
    } catch {
      this._showToast(this._t("error"));
      void this._refreshConversation(conversation.id);
    }
  }

  private async _toggleMuteFromMenu(conversation: Conversation): Promise<void> {
    this._convMenu = null;
    await this._api.mute(conversation.id, !this._isMuted(conversation)).catch(() => this._showToast(this._t("error")));
  }

  private _renderConversationMenu(conversation: Conversation): TemplateResult {
    return html`<div class="context" @click=${() => (this._convMenu = null)}>
      <div class="menu" @click=${(ev: Event) => ev.stopPropagation()}>
        <div class="menu-title">${this._title(conversation)}</div>
        <button @click=${() => this._toggleUnread(conversation)}>
          ${this._t(conversation.unread ? "mark_read" : "mark_unread")}
        </button>
        <button @click=${() => this._toggleMuteFromMenu(conversation)}>
          ${this._t(this._isMuted(conversation) ? "unmute" : "mute")}
        </button>
        ${conversation.kind !== "wall"
          ? html`<button @click=${() => this._hideConversation(conversation)}>${this._t("hide_chat")}</button>`
          : nothing}
      </div>
    </div>`;
  }

  private async _setTheme(theme: Theme): Promise<void> {
    if (this._boot) this._boot = { ...this._boot, prefs: { ...this._boot.prefs, theme } };
    this._applyTheme();
    await this._api.setTheme(theme).catch(() => undefined);
  }

  /** The user-made theme in use; undefined for a built-in or a deleted one. */
  private _customTheme(): CustomTheme | undefined {
    const theme = this._boot?.prefs.theme;
    return this._boot?.themes?.find((c) => theme === `${CUSTOM_THEME_PREFIX}${c.id}`);
  }

  /** The built-in theme in use; Classic when a user-made one is gone. */
  private _builtinTheme(): BuiltinTheme {
    const theme = this._boot?.prefs.theme;
    return theme === "green" || theme === "midnight" ? theme : "classic";
  }

  /**
   * Show the chosen theme. The built-in ones are CSS and follow Home
   * Assistant's dark mode; a user-made one sets the same variables on the
   * element and is dark or light by itself.
   */
  private _applyTheme(): void {
    const custom = this._customTheme();
    for (const name of this._themeVarNames) this.style.removeProperty(name);
    const vars = custom ? themeVars(custom.style) : {};
    for (const [name, value] of Object.entries(vars)) this.style.setProperty(name, value);
    this._themeVarNames = Object.keys(vars);
    this.setAttribute("theme", custom ? "custom" : this._builtinTheme());
    this.toggleAttribute("dark", custom ? isDarkStyle(custom.style) : !!this.hass?.themes?.darkMode);
  }

  private _themeVarNames: string[] = [];

  /** Open the theme editor: on one of my themes, or on a new one that starts from the current look. */
  private async _editTheme(theme?: CustomTheme): Promise<void> {
    try {
      await loadChunk(() => import("./theme-editor"));
    } catch {
      this._showToast(this._t("error"));
      return;
    }
    const style = this._customTheme()?.style ?? builtinStyle(this._builtinTheme(), !!this.hass.themes?.darkMode);
    this._sheet = null;
    this._themeEdit = theme ?? { name: "", shared: false, style };
  }

  private async _onThemeAction(action: ThemeAction): Promise<void> {
    if (action.action !== "back") {
      this._themeBusy = true;
      try {
        if (action.action === "delete") {
          await this._api.deleteTheme(action.id);
          this._replaceTheme(action.id);
        } else {
          const saved = await this._api.saveTheme(action.draft);
          this._replaceTheme(saved.id, saved);
          await this._setTheme(`custom:${saved.id}`);
        }
      } catch (err) {
        const tooMany = (err as { code?: string })?.code === "too_many_themes";
        this._showToast(this._t(tooMany ? "theme_too_many" : "error"));
        return;
      } finally {
        this._themeBusy = false;
      }
    }
    this._themeEdit = null;
    this._sheet = { kind: "settings" };
  }

  /** Put a saved theme in the list without waiting for the live event, or drop a deleted one. */
  private _replaceTheme(id: string, theme?: CustomTheme): void {
    if (!this._boot) return;
    const themes = this._boot.themes ?? [];
    const known = themes.some((c) => c.id === id);
    const kept = theme ? themes.map((c) => (c.id === id ? theme : c)) : themes.filter((c) => c.id !== id);
    this._boot = { ...this._boot, themes: theme && !known ? [...kept, theme] : kept };
    this._applyTheme();
  }

  private _toggleMenu(): void {
    this.dispatchEvent(new CustomEvent("hass-toggle-menu", { bubbles: true, composed: true }));
  }

  // -- rendering: shared -------------------------------------------------

  private _avatar(userId: string, size: number): TemplateResult {
    const participant = this._participant(userId);
    const online = userId !== this._me && this._online.has(userId);
    const style = `width:${size}px;height:${size}px;font-size:${Math.round(size * 0.4)}px;`;
    if (userId === SYSTEM_ID) {
      return html`<span class="avatar" style="${style}background:#8e8e93">${icon("home")}</span>`;
    }
    if (userId === BOT_ID) {
      return html`<span class="avatar" style="${style}background:#5e5ce6;font-size:${Math.round(size * 0.55)}px">🤖</span>`;
    }
    if (participant?.picture) {
      return html`<span
        class="avatar ${online ? "online" : ""}"
        style="${style}background-image:url('${encodeURI(participant.picture)}')"
      ></span>`;
    }
    return html`<span class="avatar ${online ? "online" : ""}" style="${style}background:${avatarColor(userId)}"
      >${initials(participant?.name ?? "?")}</span
    >`;
  }

  private _conversationAvatar(conversation: Conversation, size: number): TemplateResult {
    if (conversation.kind === "direct") {
      const other = this._otherMember(conversation);
      if (other) return this._avatar(other, size);
    }
    if (conversation.kind === "system") return this._avatar(SYSTEM_ID, size);
    if (conversation.kind === "bot") return this._avatar(BOT_ID, size);
    const color = conversation.kind === "wall" ? "var(--fc-accent)" : avatarColor(conversation.id);
    return html`<span class="avatar" style="width:${size}px;height:${size}px;background:${color}"
      >${icon("group")}</span
    >`;
  }

  private _preview(message: Message | null): string {
    if (!message) return "";
    if (message.deleted) return this._t("deleted_message");
    if (message.extra?.game) return `🎲 ${this._gameName(message.extra.game.type)}`;
    if (message.extra?.poll) return `🗳️ ${message.text}`;
    if (message.extra?.greeting) return `🎆 ${this._greetingText(message.extra.greeting).title}`;
    if (message.extra?.nudge) return this._t("nudge_preview");
    if (message.extra?.nudge_ack) return this._t("nudge_ack");
    let text = message.text;
    if (!text && message.attachments.length) {
      const mime = message.attachments[0].mime;
      text = mime.startsWith("image/")
        ? `📷 ${this._t("photo")}`
        : mime.startsWith("video/")
          ? `🎥 ${this._t("video")}`
          : `📎 ${this._t("file")}`;
    }
    return text;
  }

  // -- rendering: top level ---------------------------------------------

  protected render(): TemplateResult {
    if (this._error) {
      return html`<div class="app"><div class="empty-pane">${this._error}</div></div>`;
    }
    if (!this._boot) {
      return html`<div class="app"><div class="empty-pane"></div></div>`;
    }
    const current = this._current;
    const list = current ? undefined : this._currentList;
    const showList = !this.narrow || (!current && !list);
    const showChat = !this.narrow || !!current || !!list;
    return html`
      <div class="app">
        ${showList ? this._renderList() : nothing}
        ${showChat
          ? html`<div class="pane-chat">
              ${current
                ? this._renderChat(current)
                : list
                  ? this._renderListView(list)
                  : html`<div class="empty-pane">${this._t("title")}</div>`}
            </div>`
          : nothing}
      </div>
      ${this._sheet ? this._renderSheet(this._sheet) : nothing} ${this._context ? this._renderContext(this._context) : nothing}
      ${this._convMenu ? this._renderConversationMenu(this._convMenu) : nothing}
      ${this._sendMenu ? this._renderSendMenu() : nothing}
      ${this._viewer ? this._renderViewer(this._viewer) : nothing}
      ${this._mapView ? this._renderMap(this._mapView) : nothing}
      ${this._themeEdit
        ? html`<family-chat-theme-editor
            class="theme-editor"
            .draft=${this._themeEdit}
            .t=${this._t}
            .busy=${this._themeBusy}
            @theme-action=${(ev: CustomEvent<ThemeAction>) => this._onThemeAction(ev.detail)}
          ></family-chat-theme-editor>`
        : nothing}
      ${this._game ? this._renderGame(this._game) : nothing}
      ${this._fireworks
        ? html`<family-chat-fireworks
            .year=${this._fireworks.year}
            .text=${this._greetingText(this._fireworks)}
            @fireworks-done=${() => (this._fireworks = null)}
          ></family-chat-fireworks>`
        : nothing}
      ${this._toast ? html`<div class="toast">${this._toast}</div>` : nothing}
    `;
  }

  // -- shared lists (optional) ----------------------------------------------

  /** Follow the items of every shared list (they are few) for the list rows. */
  private async _subscribeLists(seq: number): Promise<void> {
    this._dropListSubscriptions();
    const lists = (this._boot?.lists ?? []).filter((l) => l.available);
    const unsubs = await Promise.all(
      lists.map((list) =>
        this._api
          .subscribeTodo(list.entity_id, (items) => {
            this._todo = new Map(this._todo).set(list.entity_id, items);
          })
          .catch(() => undefined),
      ),
    );
    const live = unsubs.filter((u): u is () => Promise<void> => !!u);
    if (seq !== this._connectSeq) {
      for (const unsub of live) void unsub().catch(() => undefined);
      return;
    }
    this._todoUnsubs = live;
  }

  /** Open items of a list the user has not seen yet (none on a never opened list). */
  private _listUnread(entityId: string): string[] {
    const seen = this._listSeen.get(entityId);
    const items = this._todo.get(entityId);
    if (!seen || !items) return [];
    return items.filter((i) => i.status !== "completed" && !seen.has(i.uid)).map((i) => i.uid);
  }

  /** The open list is in view: everything on it is seen now (on all devices). */
  private _markListSeen(): void {
    const list = this._current ? undefined : this._currentList;
    if (!list || document.visibilityState !== "visible") return;
    const items = this._todo.get(list.entity_id);
    if (!items) return;
    const unread = this._listUnread(list.entity_id);
    // Highlight what was new when the list was opened; later changes (often
    // one's own, before the server's "seen" arrives) are not marked.
    if (this._listFresh?.entityId !== list.entity_id) this._listFresh = { entityId: list.entity_id, uids: new Set(unread) };
    if (this._listSeen.has(list.entity_id) && !unread.length) return;
    const open = items.filter((i) => i.status !== "completed").map((i) => i.uid);
    this._listSeen = new Map(this._listSeen).set(list.entity_id, new Set(open));
    void this._api.listSeen(list.entity_id, open).catch(() => undefined);
  }

  private _dropListSubscriptions(): void {
    const unsubs = this._todoUnsubs;
    this._todoUnsubs = [];
    for (const unsub of unsubs) void unsub().catch(() => undefined);
  }

  /** The family wall, then the shared lists, then the other conversations. */
  private _listEntries(conversations: Conversation[]): (Conversation | ListInfo)[] {
    const lists = this._boot?.lists ?? [];
    if (!lists.length) return conversations;
    const wall = conversations[0]?.kind === "wall" ? 1 : 0;
    return [...conversations.slice(0, wall), ...lists, ...conversations.slice(wall)];
  }

  private _addableLists(): ListInfo[] {
    return (this._boot?.lists ?? []).filter((l) => l.available && l.can_add);
  }

  private _renderListRow(list: ListInfo): TemplateResult {
    const items = this._todo.get(list.entity_id);
    const open = items?.filter((i) => i.status !== "completed") ?? [];
    const preview = !list.available
      ? this._t("list_unavailable")
      : items === undefined
        ? ""
        : open.length
          ? open.map((i) => i.summary).join(", ")
          : this._t("list_all_done");
    const active = this._currentId === list.entity_id;
    const unread = this._listUnread(list.entity_id).length;
    return html`
      <button
        class="conv list-row ${unread ? "unread" : ""} ${active ? "active" : ""}"
        @click=${() => this._navigate(list.entity_id)}
      >
        <span class="avatar list-avatar" style="width:50px;height:50px">${listIcon(list)}</span>
        <div class="body">
          <div class="row">
            <span class="name">${list.name}</span>
          </div>
          <div class="row">
            <span class="preview">${preview}</span>
            ${unread
              ? html`<span class="badge" title=${this._t("list_new_items")}>${unread}</span>`
              : open.length
                ? html`<span class="badge muted">${open.length}</span>`
                : nothing}
          </div>
        </div>
      </button>
    `;
  }

  private _renderListView(list: ListInfo): TemplateResult {
    if (!this._listChunk) return html`<div class="empty-pane"></div>`;
    return html`<family-chat-list
      .info=${list}
      .items=${this._todo.get(list.entity_id)}
      .fresh=${this._listFresh?.entityId === list.entity_id ? this._listFresh.uids : null}
      .t=${this._t}
      ?narrow=${this.narrow}
      @list-action=${(ev: CustomEvent<ListAction>) => this._onListAction(list, ev.detail)}
    ></family-chat-list>`;
  }

  private _renderListPickSheet(items: string[], split: boolean): TemplateResult {
    return html`
      <h2>${this._t("list_pick")}</h2>
      ${this._addableLists().map(
        (list) => html`<button class="option" @click=${() => this._addToList(items, list.entity_id, { split })}>
          <span class="avatar list-avatar" style="width:40px;height:40px">${listIcon(list)}</span> ${list.name}
        </button>`,
      )}
    `;
  }

  /** Change the local copy of a list right away; the subscription confirms it. */
  private _patchTodo(entityId: string, fn: (items: TodoItem[]) => TodoItem[]): void {
    const items = this._todo.get(entityId);
    if (items) this._todo = new Map(this._todo).set(entityId, fn(items));
  }

  /**
   * Add items to a list (from /lista, a message's menu or the list itself).
   * With several lists, asks which one first. Without `split` every text is
   * one item, commas included (poll options).
   */
  private _addToList(items: string[], entityId?: string, { fromList = false, split = true } = {}): void {
    const lists = this._addableLists();
    if (!lists.length) {
      this._showToast(this._t("list_none"));
      return;
    }
    if (!entityId) {
      if (lists.length > 1) {
        this._sheet = { kind: "list_pick", items, split };
        return;
      }
      entityId = lists[0].entity_id;
    }
    if (this._sheet?.kind === "list_pick") this._sheet = null;
    void this._api
      .listAdd(entityId, items, split)
      .then(({ results }) => {
        const summary = this._listResultText(results, !fromList);
        if (summary) this._showToast(summary);
      })
      .catch((err) => this._showToast((err as { message?: string })?.message ?? this._t("error")));
  }

  private _listResultText(results: ListAddResult[], withAdded: boolean): string {
    const items = (kind: ListAddResult["result"]) =>
      results
        .filter((r) => r.result === kind)
        .map((r) => r.item)
        .join(", ");
    const parts: string[] = [];
    if (withAdded && items("added")) parts.push(this._t("list_added", { items: items("added") }));
    if (items("restored")) parts.push(this._t("list_restored", { items: items("restored") }));
    if (items("exists")) parts.push(this._t("list_exists", { items: items("exists") }));
    return parts.join(" · ");
  }

  private _onListAction(list: ListInfo, action: ListAction): void {
    const id = list.entity_id;
    const failed = (err: unknown) => this._showToast((err as { message?: string })?.message ?? this._t("error"));
    switch (action.action) {
      case "back":
        this._navigate(null);
        break;
      case "add":
        this._addToList([action.text], id, { fromList: true });
        break;
      case "toggle":
        this._patchTodo(id, (items) =>
          items.map((i) => (i.uid === action.uid ? { ...i, status: action.done ? "completed" : "needs_action" } : i)),
        );
        void this._api.listSetDone(id, action.uid, action.done).catch(failed);
        break;
      case "rename":
        this._patchTodo(id, (items) => items.map((i) => (i.uid === action.uid ? { ...i, summary: action.text } : i)));
        void this._api.listRename(id, action.uid, action.text).catch((err) => {
          failed(err);
          // Show the real name again.
          void this._subscribeLists(this._connectSeq);
        });
        break;
      case "remove": {
        const uids = new Set(action.items.map((i) => i.uid));
        this._patchTodo(id, (items) => items.filter((i) => !uids.has(i.uid)));
        void this._api.listRemove(id, [...uids]).catch(failed);
        break;
      }
      case "clear_completed":
        this._patchTodo(id, (items) => items.filter((i) => i.status !== "completed"));
        void this._api.listClearCompleted(id).catch(failed);
        break;
    }
  }

  // -- polls ------------------------------------------------------------------

  /** Keep the open polls in step with live updates. */
  private _trackPoll(message: Message): void {
    const open = !message.deleted && message.extra?.poll?.closed_at === null;
    if (!open && !this._openPolls.has(message.id)) return;
    const polls = new Map(this._openPolls);
    if (open) polls.set(message.id, message);
    else polls.delete(message.id);
    this._openPolls = polls;
  }

  private _dropPolls(conversationId: string): void {
    this._openPolls = new Map([...this._openPolls].filter(([, m]) => m.conversation_id !== conversationId));
  }

  /** Open polls of a chat: those that miss my vote first, the one shown last at the end. */
  private _pollsOf(conversation: Conversation): Message[] {
    const order = (m: Message) =>
      (missingVotes(m.extra!.poll!, this._me) ? 0 : 2) + (m.id === this._pollShown ? 1 : 0);
    return [...this._openPolls.values()]
      .filter((m) => m.conversation_id === conversation.id)
      .sort((a, b) => order(a) - order(b) || a.id - b.id);
  }

  private _missesMyVote(conversation: Conversation): boolean {
    return [...this._openPolls.values()].some(
      (m) => m.conversation_id === conversation.id && missingVotes(m.extra!.poll!, this._me) > 0,
    );
  }

  /** The line above the messages that keeps an open poll in sight. */
  private _renderPollBar(conversation: Conversation): TemplateResult | typeof nothing {
    const polls = this._pollsOf(conversation);
    if (!polls.length) return nothing;
    const [message] = polls;
    const poll = message.extra!.poll!;
    const missing = missingVotes(poll, this._me);
    const waiting = waitingFor(poll, conversation.members.map((m) => m.user_id)).length;
    const status = missing
      ? poll.votes[this._me]
        ? this._t("poll_bar_new", { n: String(missing) })
        : this._t("poll_bar_vote")
      : waiting
        ? this._t("poll_bar_waiting", { n: String(waiting) })
        : this._t("poll_all_voted");
    return html`<button
      class="poll-bar ${missing ? "mine" : ""}"
      @click=${() => {
        this._pollShown = message.id;
        void this._jumpTo(conversation.id, message.id).catch(() => this._showToast(this._t("error")));
      }}
    >
      <span>🗳️</span>
      <span class="poll-bar-title">${message.text}</span>
      <span class="poll-bar-status">· ${status}</span>
      ${polls.length > 1 ? html`<span class="poll-bar-more">+${polls.length - 1}</span>` : nothing}
    </button>`;
  }

  private _pollDeadline(sheet: Extract<Sheet, { kind: "poll" }>): number | null {
    if (sheet.deadline === "none") return null;
    if (sheet.deadline === "custom") return new Date(sheet.customDeadline).getTime() / 1000;
    return Date.now() / 1000 + POLL_DEADLINES[sheet.deadline] * 3600;
  }

  private _newPoll(title = ""): void {
    const kind = this._current?.kind;
    if (!kind || kind === "system" || kind === "bot") return;
    this._sheet = { kind: "poll", title, mode: "food", options: "", deadline: "none", customDeadline: "" };
  }

  private _renderPollSheet(sheet: Extract<Sheet, { kind: "poll" }>): TemplateResult {
    const options = sheet.options.split("\n").filter((line) => line.trim());
    const rated = isRated(sheet.mode);
    const valid = !!sheet.title.trim() && options.length >= (rated ? 1 : 2) && options.length <= MAX_POLL_OPTIONS &&
      (sheet.deadline !== "custom" || !!sheet.customDeadline);
    return html`
      <h2>🗳️ ${this._t("poll_new")}</h2>
      <input
        type="text"
        maxlength="200"
        placeholder=${this._t("poll_title")}
        aria-label=${this._t("poll_title")}
        .value=${sheet.title}
        @input=${(ev: Event) => (this._sheet = { ...sheet, title: (ev.target as HTMLInputElement).value })}
      />
      <div class="chips poll-modes">
        ${POLL_MODES.map(
          (mode) => html`<button
            class="chip ${sheet.mode === mode ? "on" : ""}"
            @click=${() => (this._sheet = { ...sheet, mode })}
          >
            ${this._t(`poll_mode_${mode}`)}
          </button>`,
        )}
      </div>
      <p class="hint">${this._t(rated ? "poll_hint_rated" : "poll_hint_pick")}</p>
      <textarea
        class="quick-edit"
        rows="7"
        placeholder=${this._t("poll_options")}
        aria-label=${this._t("poll_options")}
        .value=${sheet.options}
        @input=${(ev: Event) => (this._sheet = { ...sheet, options: (ev.target as HTMLTextAreaElement).value })}
      ></textarea>
      <h3>${this._t("poll_deadline")}</h3>
      <div class="chips poll-modes">
        ${(Object.keys(POLL_DEADLINES) as PollDeadline[]).map(
          (deadline) => html`<button
            class="chip ${sheet.deadline === deadline ? "on" : ""}"
            @click=${() => (this._sheet = { ...sheet, deadline })}
          >
            ${this._t(`poll_deadline_${deadline}`)}
          </button>`,
        )}
      </div>
      ${sheet.deadline === "custom"
        ? html`<input
            type="datetime-local"
            class="poll-deadline"
            aria-label=${this._t("poll_deadline")}
            .value=${sheet.customDeadline}
            @input=${(ev: Event) => (this._sheet = { ...sheet, customDeadline: (ev.target as HTMLInputElement).value })}
          />`
        : nothing}
      <div class="actions">
        <button class="btn" @click=${() => (this._sheet = null)}>${this._t("cancel")}</button>
        <button
          class="btn primary"
          ?disabled=${!valid || sheet.busy}
          @click=${() => this._createPoll(sheet, options)}
        >
          ${this._t("poll_start")}
        </button>
      </div>
    `;
  }

  private async _createPoll(sheet: Extract<Sheet, { kind: "poll" }>, options: string[]): Promise<void> {
    const id = this._currentId;
    if (!id) return;
    this._sheet = { ...sheet, busy: true };
    try {
      this._addMessage(
        await this._api.pollCreate(id, sheet.title.trim(), sheet.mode, options.map((o) => o.trim().slice(0, 100)), this._pollDeadline(sheet)),
      );
      this._sheet = null;
    } catch (err) {
      this._sheet = sheet;
      this._showToast(this._t(POLL_ERRORS[(err as { code?: string } | null)?.code ?? ""] ?? "error"));
    }
  }

  private _renderPollCard(conversation: Conversation, message: Message): TemplateResult {
    return html`<family-chat-poll
      .poll=${message.extra!.poll}
      .heading=${message.text}
      .language=${this._language}
      .me=${this._me}
      .canManage=${message.extra!.poll!.created_by === this._me || !!this._boot?.is_admin}
      .canList=${this._addableLists().length > 0}
      .members=${conversation.members.map((m) => m.user_id)}
      .names=${(userId: string) => this._firstName(userId)}
      .t=${this._t}
      @poll-action=${(ev: CustomEvent<PollAction>) => this._onPollAction(message, ev.detail)}
    ></family-chat-poll>`;
  }

  private async _onPollAction(message: Message, action: PollAction): Promise<void> {
    try {
      // The card itself follows the live update that every change sends.
      switch (action.action) {
        case "vote":
          await this._api.pollVote(message, action.option, action.value);
          break;
        case "add":
          await this._api.pollAdd(message, action.text);
          break;
        case "remove":
          await this._api.pollRemove(message, action.option);
          break;
        case "close":
          await this._api.pollClose(message, action.closed);
          break;
        case "remind": {
          const { user_ids } = await this._api.pollRemind(message);
          const names = user_ids.map((u) => this._firstName(u)).join(", ");
          this._showToast(names ? this._t("poll_reminded", { names }) : this._t("poll_all_voted"));
          break;
        }
        case "list":
          this._addToList(action.items, undefined, { split: false });
          break;
      }
    } catch (err) {
      const code = (err as { code?: string } | null)?.code ?? "";
      this._showToast(this._t(POLL_ERRORS[code] ?? "error"));
    }
  }

  // -- family map ----------------------------------------------------------

  private async _openMap(focusUser: string | null = null, pin: MapPin | null = null): Promise<void> {
    this._sheet = null;
    this._mapView = { focusUser, pin, data: this._mapView?.data ?? null };
    try {
      // Leaflet is only loaded when the map is first opened.
      const [data] = await Promise.all([this._api.map(), loadChunk(() => import("./map"))]);
      if (this._mapView) this._mapView = { ...this._mapView, data };
    } catch {
      this._showToast(this._t("error"));
    }
  }

  // -- games (optional) ----------------------------------------------------

  /** Games that can be started in a conversation; none when games are off. */
  private _gamesFor(conversation: Conversation): GameInfo[] {
    if (conversation.kind === "bot") return this._botGames();
    const members = conversation.members.length;
    return (this._boot?.games ?? []).filter(
      (g) =>
        g.kinds.includes(conversation.kind) && members >= g.min_players && (g.lobby || members <= g.max_players),
    );
  }

  private _gameName(type: string): string {
    const key = `game_${type}` as StringKey;
    const name = this._t(key);
    return name === key ? type : name;
  }

  private _gameOptionLabel(option: string, value: number | string): string {
    if (option === "rounds") return this._t("game_opt_rounds", { n: String(value) });
    if (option === "size") return value === 15 ? this._t("game_opt_gomoku") : `${value}×${value}`;
    if (option === "target") {
      return value === 0 ? this._t("game_opt_target_0") : this._t("game_opt_target", { n: String(value) });
    }
    if (option === "lang") return this._t(`game_lang_${value}` as StringKey);
    if (option === "level") return this._t(`game_level_${value}` as StringKey);
    if (option === "topic") return this._t(`game_topic_${value}` as StringKey);
    if (option === "see") return this._t(`game_see_${value}` as StringKey);
    if (option === "genre" || option === "secret" || option === "vote" || option === "helper" || option === "mode") {
      return this._t(`game_${option}_${value}` as StringKey);
    }
    if (option === "deals" && value === 0) return this._t("game_opt_deals_all");
    if (option === "laps" || option === "deals" || option === "time") return this._t(`game_opt_${option}` as StringKey, { n: String(value) });
    if (option === "questions" || option === "words" || option === "lives") {
      return this._t(`game_opt_${option}` as StringKey, { n: String(value) });
    }
    return String(value);
  }

  /** The default of an option: the content language follows this device. */
  private _gameOptionDefault(option: string, values: (number | string)[]): number | string {
    if (option === "level" && values.includes("medium")) return "medium";
    if (option === "lang") {
      const mine = this._language.toLowerCase().split("-")[0];
      if (values.includes(mine)) return mine;
    }
    return values[0];
  }

  /** The options of a game; in the computer chat also the computer's level. */
  private _gameOptions(game: GameInfo, conversation: Conversation): Record<string, (number | string)[]> {
    return conversation.kind === "bot" && game.bot ? { level: game.bot, ...game.options } : game.options;
  }

  private _renderGamesSheet(sheet: Extract<Sheet, { kind: "games" }>): TemplateResult {
    const conversation = this._current;
    if (!conversation) return html``;
    const withBot = conversation.kind === "bot";
    const order = (id: string) => {
      const at = GAME_CATEGORIES.findIndex(([, ids]) => ids.includes(id));
      return at < 0 ? GAME_CATEGORIES.length : at;
    };
    const games = this._gamesFor(conversation)
      .map((game, index) => ({ game, index }))
      .sort((a, b) => order(a.game.id) - order(b.game.id) || a.index - b.index)
      .map(({ game }) => game);
    const tabs = GAME_CATEGORIES.map(([category]) => category).filter((category) =>
      games.some((game) => gameCategory(game.id) === category),
    );
    const groupGames = games.some((game) => game.lobby) && conversation.kind !== "direct" && !withBot;
    return html`
      <h2>${this._t("games")}</h2>
      ${withBot ? html`<p class="hint">${this._t("bot_hint")}</p>` : nothing}
      ${groupGames && !sheet.only ? html`<p class="hint">${this._t("game_group_hint")}</p>` : nothing}
      ${tabs.length > 1 && !sheet.only
        ? html`<div class="chips game-cats">
            ${["all", ...tabs].map(
              (category) => html`<button
                class="chip ${(sheet.category ?? "all") === category ? "on" : ""}"
                @click=${() => (this._sheet = { ...sheet, category: category === "all" ? undefined : category })}
              >
                ${this._t(`game_cat_${category}` as StringKey)}
              </button>`,
            )}
          </div>`
        : nothing}
      ${games
        .filter((game) => (sheet.only ? game.id === sheet.only : !sheet.category || gameCategory(game.id) === sheet.category))
        .map((game, index, list) => {
        const chosen = sheet.options[game.id] ?? {};
        const setup = sheet.setup?.[game.id] ?? {};
        const category = gameCategory(game.id);
        const header =
          tabs.length > 1 &&
          !sheet.only &&
          !sheet.category &&
          category !== "other" &&
          (index === 0 || gameCategory(list[index - 1].id) !== category);
        return html`${header ? html`<h3 class="game-cat">${this._t(`game_cat_${category}` as StringKey)}</h3>` : nothing}
          <div class="game-pick">
          <div class="game-pick-row">
            <span class="game-icon">${GAME_ICONS[game.id] ?? "🎲"}</span>
            <b>${this._gameName(game.id)}</b>
            <button class="btn primary" @click=${() => this._createGame(game, chosen, setup)}>
              ${this._t(withBot ? "game_play" : game.lobby ? "game_start_group" : "game_invite")}
            </button>
          </div>
          ${Object.entries(withBot ? {} : (game.setup ?? {})).map(
            ([field]) => html`<div class="game-setup">
              <input
                type="text"
                maxlength=${field === "hint" ? 60 : field === "opening" ? 300 : 30}
                .value=${setup[field] ?? ""}
                placeholder=${this._t(SETUP_LABELS[`${game.id}.${field}`] ?? "games")}
                @input=${(ev: Event) => {
                  const current = this._sheet;
                  if (current?.kind !== "games") return;
                  const value = (ev.target as HTMLInputElement).value;
                  this._sheet = {
                    ...current,
                    setup: { ...current.setup, [game.id]: { ...(current.setup?.[game.id] ?? {}), [field]: value } },
                  };
                }}
              />
            </div>`,
          )}
          ${Object.entries(this._gameOptions(game, conversation))
            .filter(([, values]) => values.length > 1)
            .map(
            ([option, values]) => html`<div class="chips">
              ${values.map((value) => {
                const selected = (chosen[option] ?? this._gameOptionDefault(option, values)) === value;
                return html`<button
                  class="chip ${selected ? "on" : ""}"
                  @click=${() =>
                    (this._sheet = {
                      ...sheet,
                      options: { ...sheet.options, [game.id]: { ...chosen, [option]: value } },
                    })}
                >
                  ${this._gameOptionLabel(option, value)}
                </button>`;
              })}
            </div>`,
          )}
        </div>`;
      })}
    `;
  }

  private async _createGame(
    game: GameInfo,
    options: Record<string, number | string>,
    setup: Record<string, string> = {},
  ): Promise<void> {
    const conversation = this._current;
    if (!conversation) return;
    const complete: Record<string, number | string> = {};
    for (const [option, values] of Object.entries(this._gameOptions(game, conversation))) {
      complete[option] = options[option] ?? this._gameOptionDefault(option, values);
    }
    const secret: Record<string, string> = {};
    const withBot = conversation.kind === "bot";
    for (const [field, required] of Object.entries(withBot ? {} : (game.setup ?? {}))) {
      const value = (setup[field] ?? "").trim();
      if (value) secret[field] = value;
      else if (required) {
        this._showToast(this._t("game_setup_needed"));
        return;
      }
    }
    this._sheet = null;
    try {
      const created = await this._api.gameCreate(
        conversation.id,
        game.id,
        complete,
        Object.keys(secret).length ? secret : undefined,
      );
      // Against the computer (or alone) the game starts at once.
      if (withBot) await this._openGame(created.id, created);
    } catch (err) {
      this._showToast((err as { message?: string })?.message ?? this._t("error"));
    }
  }

  private _gameStatus(game: GameSummary): string {
    const other = game.players.find((p) => p !== this._me) ?? game.invited_by;
    if (game.lobby && game.status === "invited") {
      const n = String(game.players.length);
      if (game.invited_by === this._me) {
        const info = this._boot?.games?.find((g) => g.id === game.type);
        return this._t(game.players.length >= (info?.min_players ?? 2) ? "game_lobby_host" : "game_lobby_waiting", { n });
      }
      return game.players.includes(this._me)
        ? this._t("game_lobby_in", { n })
        : this._t("game_lobby_open", { name: this._firstName(game.invited_by), n });
    }
    if (game.lobby && game.status === "active" && game.turn.length > 1 && !game.turn.includes(this._me)) {
      return this._t("game_waiting_many", { names: game.turn.map((u) => this._firstName(u)).join(", ") });
    }
    switch (game.status) {
      case "invited":
        return game.invited_by === this._me
          ? this._t("game_waiting", { name: this._firstName(other) })
          : this._t("game_invited_you", { name: this._firstName(game.invited_by) });
      case "declined":
        return this._t("game_declined");
      case "cancelled":
        return this._t("game_cancelled");
      case "finished":
        if (game.players.length === 1) return this._t("game_solo_over");
        if (game.reason === "story") return this._t("game_story_done");
        if (game.winners && game.winners.length > 1) {
          return game.winners.includes(this._me)
            ? this._t("game_won")
            : this._t("game_lost", { name: game.winners.map((u) => this._firstName(u)).join(", ") });
        }
        if (!game.winner) return this._t("game_draw");
        return game.winner === this._me ? this._t("game_won") : this._t("game_lost", { name: this._firstName(game.winner) });
      default:
        return game.turn.includes(this._me)
          ? this._t("game_your_turn")
          : this._t("game_their_turn", { name: this._firstName(game.turn[0] ?? other) });
    }
  }

  private _renderGameCard(game: GameSummary): TemplateResult {
    const invitedMe =
      !game.lobby && game.status === "invited" && game.invited_by !== this._me && game.players.includes(this._me);
    const myTurn = game.status === "active" && game.turn.includes(this._me);
    const openable = game.status === "active" || game.status === "finished";
    return html`<div
      class="game-card ${myTurn ? "my-turn" : ""} ${openable ? "openable" : ""}"
      @click=${() => openable && this._openGame(game.id)}
    >
      <span class="game-icon">${GAME_ICONS[game.type] ?? "🎲"}</span>
      <div class="game-text">
        <b>${this._gameName(game.type)}</b>
        <span>${this._gameStatus(game)}</span>
      </div>
      ${game.lobby && game.status === "invited"
        ? html`${this._renderLobbyPlayers(game)}${this._renderLobbyButtons(game)}`
        : invitedMe
        ? html`<div class="game-buttons" @click=${(ev: Event) => ev.stopPropagation()}>
            <button class="btn" @click=${() => this._respondGame(game.id, "decline")}>${this._t("game_decline")}</button>
            <button class="btn primary" @click=${() => this._respondGame(game.id, "accept")}>
              ${this._t("game_accept")}
            </button>
          </div>`
        : game.status === "invited" && game.invited_by === this._me
          ? html`<button
              class="btn"
              @click=${(ev: Event) => {
                ev.stopPropagation();
                void this._respondGame(game.id, "cancel");
              }}
            >
              ${this._t("cancel")}
            </button>`
          : openable
            ? html`<span class="game-open">${this._t("game_open")} ›</span>`
            : nothing}
    </div>`;
  }

  /** Who has joined so far, the starter first. */
  private _renderLobbyPlayers(game: GameSummary): TemplateResult {
    return html`<div class="game-players">
      ${game.players.map(
        (userId) => html`<span class="game-player">${this._avatar(userId, 22)}${this._firstName(userId)}</span>`,
      )}
    </div>`;
  }

  private _renderLobbyButtons(game: GameSummary): TemplateResult {
    const info = this._boot?.games?.find((g) => g.id === game.type);
    const joined = game.players.includes(this._me);
    const full = game.players.length >= (info?.max_players ?? 99);
    const stop = (ev: Event) => ev.stopPropagation();
    if (game.invited_by === this._me) {
      return html`<div class="game-buttons" @click=${stop}>
        <button class="btn" @click=${() => this._respondGame(game.id, "cancel")}>${this._t("cancel")}</button>
        <button
          class="btn primary"
          ?disabled=${game.players.length < (info?.min_players ?? 2)}
          @click=${() => this._respondGame(game.id, "start")}
        >
          ${this._t("game_start_group")}
        </button>
      </div>`;
    }
    if (joined) {
      return html`<div class="game-buttons" @click=${stop}>
        <button class="btn" @click=${() => this._respondGame(game.id, "leave")}>${this._t("game_leave")}</button>
      </div>`;
    }
    return full
      ? html``
      : html`<div class="game-buttons" @click=${stop}>
          <button class="btn primary" @click=${() => this._respondGame(game.id, "join")}>${this._t("game_join")}</button>
        </div>`;
  }

  /** Open the board for the inviter when the other side accepts while they are looking at the chat. */
  private _maybeOpenAcceptedGame(updated: Message): void {
    const game = updated.extra?.game;
    if (!game || game.status !== "active" || this._game) return;
    if (game.invited_by !== this._me && !(game.lobby && game.players.includes(this._me))) return;
    if (this._currentId !== updated.conversation_id || document.visibilityState !== "visible") return;
    const before = this._messages.get(updated.conversation_id)?.find((m) => m.id === updated.id);
    if (before?.extra?.game?.status === "invited") void this._openGame(game.id);
  }

  private async _respondGame(gameId: string, action: GameResponse): Promise<void> {
    try {
      const game = await this._api.gameRespond(gameId, action);
      if (game.status === "active" && action !== "cancel") await this._openGame(game.id, game);
    } catch (err) {
      this._showToast((err as { message?: string })?.message ?? this._t("error"));
    }
  }

  private async _openGame(gameId: string, known?: GameView): Promise<void> {
    try {
      // The board code is a separate file, loaded the first time a game opens.
      const [game] = await Promise.all([known ?? this._api.gameGet(gameId), loadChunk(() => import("./games/board"))]);
      this._game = game;
    } catch (err) {
      this._showToast((err as { message?: string })?.message ?? this._t("error"));
    }
  }

  private async _gameRequest(request: Promise<GameView>): Promise<void> {
    try {
      const game = await request;
      if (this._game?.id === game.id) this._game = game;
    } catch (err) {
      this._showToast((err as { message?: string })?.message ?? this._t("error"));
    }
  }

  private _onGameAction(ev: CustomEvent<{ action: string; move?: Record<string, unknown> }>): void {
    const game = this._game;
    if (!game) return;
    const { action, move } = ev.detail;
    switch (action) {
      case "move":
        void this._gameRequest(this._api.gameMove(game.id, move ?? {}));
        break;
      case "resign":
        void this._gameRequest(this._api.gameResign(game.id));
        break;
      case "draw_offer":
      case "draw_accept":
      case "draw_decline":
        void this._gameRequest(this._api.gameDraw(game.id, action.slice(5) as "offer" | "accept" | "decline"));
        break;
      case "rematch": {
        this._game = null;
        const info = this._boot?.games?.find((g) => g.id === game.type);
        const withBot = this._conversations.get(game.conversation_id)?.kind === "bot";
        if (info && Object.keys(info.setup ?? {}).length && !withBot) {
          // A new secret is needed: open the picker for this game.
          this._sheet = { kind: "games", options: { [game.type]: game.options }, only: game.type };
          break;
        }
        void this._api
          .gameCreate(game.conversation_id, game.type, game.options)
          .then((created) => (withBot ? this._openGame(created.id, created) : undefined))
          .catch((err) => {
            this._showToast((err as { message?: string })?.message ?? this._t("error"));
          });
        break;
      }
      case "cancel":
        void this._gameRequest(this._api.gameRespond(game.id, "cancel"));
        break;
      case "close":
        this._game = null;
        break;
    }
  }

  private _renderGame(game: GameView): TemplateResult {
    const info = this._boot?.games?.find((g) => g.id === game.type);
    return html`<div class="game-view">
      <family-chat-game
        .game=${game}
        .me=${this._me}
        .language=${this._language}
        .gameTitle=${this._gameName(game.type)}
        .drawOffers=${info?.draw_offers ?? false}
        .nameOf=${(userId: string) => this._firstName(userId)}
        @game-action=${this._onGameAction}
      ></family-chat-game>
    </div>`;
  }

  private _mapTilesToken = () => this._api.mapTilesToken();

  private _mapPeople(data: MapData): MapPerson[] {
    return data.people
      .filter((p) => p.lat !== undefined && p.lon !== undefined)
      .map((p) => {
        const participant = this._participant(p.user_id);
        const name = participant?.name ?? "?";
        const place = p.zone ?? (p.state === "not_home" ? this._t("away") : p.state);
        return {
          user_id: p.user_id,
          name,
          lat: p.lat!,
          lon: p.lon!,
          accuracy: p.accuracy,
          picture: participant?.picture ?? null,
          initials: initials(name),
          color: avatarColor(p.user_id),
          label: `${place} · ${formatListTime(p.updated, this._language)}`,
        };
      });
  }

  private _renderMap(view: { focusUser: string | null; pin: MapPin | null; data: MapData | null }): TemplateResult {
    const people = view.data ? this._mapPeople(view.data) : [];
    return html`<div class="map-view">
      <header>
        <button class="icon-btn" @click=${() => (this._mapView = null)} aria-label=${this._t("back")}>
          ${icon("back")}
        </button>
        <h1>${this._t("family_map")}</h1>
      </header>
      <family-chat-map
        .people=${people}
        .zones=${view.data?.zones ?? []}
        .pin=${view.pin}
        .focusUser=${view.focusUser}
        .tokenProvider=${this._mapTilesToken}
        ?dark=${this.hasAttribute("dark") || this.getAttribute("theme") === "midnight"}
        @person-click=${(ev: CustomEvent<string>) => {
          if (ev.detail === this._me) return;
          this._mapView = null;
          void this._openDirect(ev.detail);
        }}
      ></family-chat-map>
      ${view.data && !people.length && !view.pin
        ? html`<div class="map-empty">${this._t("map_nobody")}</div>`
        : nothing}
    </div>`;
  }

  // -- search ------------------------------------------------------------

  private _onListSearch(ev: Event): void {
    this._listQuery = (ev.target as HTMLInputElement).value;
    window.clearTimeout(this._searchTimer);
    const query = this._listQuery.trim();
    if (query.length < SEARCH_MIN_LENGTH) {
      this._listResults = null;
      return;
    }
    this._searchTimer = window.setTimeout(async () => {
      const seq = ++this._searchSeq;
      try {
        const results = await this._api.search(query);
        if (seq === this._searchSeq) this._listResults = results;
      } catch {
        this._showToast(this._t("error"));
      }
    }, SEARCH_DELAY_MS);
  }

  private _clearListSearch(): void {
    window.clearTimeout(this._searchTimer);
    this._searchSeq++;
    this._listQuery = "";
    this._listResults = null;
  }

  private _openChatSearch(): void {
    this._chatSearch = { query: "", results: [], index: -1, busy: false };
    void this.updateComplete.then(() =>
      (this.renderRoot.querySelector(".chat-search input") as HTMLInputElement | null)?.focus(),
    );
  }

  private _onChatSearch(ev: Event): void {
    const query = (ev.target as HTMLInputElement).value;
    const id = this._currentId;
    if (!this._chatSearch || !id) return;
    this._chatSearch = { ...this._chatSearch, query };
    window.clearTimeout(this._searchTimer);
    if (query.trim().length < SEARCH_MIN_LENGTH) {
      this._chatSearch = { query, results: [], index: -1, busy: false };
      return;
    }
    this._searchTimer = window.setTimeout(async () => {
      const seq = ++this._searchSeq;
      this._chatSearch = this._chatSearch && { ...this._chatSearch, busy: true };
      try {
        const results = await this._api.search(query.trim(), id, 200);
        if (seq !== this._searchSeq || !this._chatSearch) return;
        this._chatSearch = { query, results, index: results.length ? 0 : -1, busy: false };
        if (results.length) await this._jumpTo(id, results[0].id);
      } catch {
        this._showToast(this._t("error"));
      }
    }, SEARCH_DELAY_MS);
  }

  /** Step through in-chat results: +1 is older, -1 is newer. */
  private async _stepChatSearch(delta: number): Promise<void> {
    const search = this._chatSearch;
    const id = this._currentId;
    if (!search || !id || !search.results.length) return;
    const index = Math.min(search.results.length - 1, Math.max(0, search.index + delta));
    if (index === search.index) return;
    this._chatSearch = { ...search, index };
    await this._jumpTo(id, search.results[index].id);
  }

  /** Make sure a message is loaded in its conversation. */
  private async _loadUntil(conversationId: string, messageId: number): Promise<void> {
    if (!this._messages.has(conversationId)) await this._loadMessages(conversationId);
    let list = this._messages.get(conversationId) ?? [];
    for (let page = 0; page < JUMP_MAX_PAGES; page++) {
      if (!list.length || list[0].id <= messageId || !this._hasOlder.get(conversationId)) return;
      const older = await this._api.messages(conversationId, { before_id: list[0].id, limit: JUMP_PAGE_SIZE });
      list = [...older, ...list];
      this._messages = new Map(this._messages).set(conversationId, list);
      this._hasOlder = new Map(this._hasOlder).set(conversationId, older.length === JUMP_PAGE_SIZE);
    }
  }

  /** Open a conversation scrolled to a message and highlight it briefly. */
  private async _jumpTo(conversationId: string, messageId: number): Promise<void> {
    this._jumping = true;
    try {
      await this._loadUntil(conversationId, messageId);
      if (this._currentId !== conversationId) {
        this._navigate(conversationId);
        for (let i = 0; i < 30 && this._currentId !== conversationId; i++) {
          await new Promise((resolve) => requestAnimationFrame(resolve));
        }
      }
      await this.updateComplete;
    } finally {
      this._jumping = false;
    }
    this._stickToBottom = false;
    this._flashId = messageId;
    window.clearTimeout(this._flashTimer);
    this._flashTimer = window.setTimeout(() => (this._flashId = null), 1800);
    await this.updateComplete;
    this.renderRoot.querySelector(`.msg[data-id="${messageId}"]`)?.scrollIntoView({ block: "center" });
  }

  private _renderSnippet(snippet: string): TemplateResult[] {
    return splitSnippet(snippet).map((part) => (part.hit ? html`<mark>${part.text}</mark>` : html`${part.text}`));
  }

  private _renderSearchResults(results: SearchResult[]): TemplateResult {
    if (!results.length) return html`<p class="placeholder">${this._t("search_no_results")}</p>`;
    const groups = new Map<string, SearchResult[]>();
    for (const result of results) {
      const group = groups.get(result.conversation_id);
      if (group) group.push(result);
      else groups.set(result.conversation_id, [result]);
    }
    return html`${[...groups].map(([conversationId, items]) => {
      const conversation = this._conversations.get(conversationId);
      return html`<div class="search-group">
        <div class="search-group-title">
          ${conversation ? this._conversationAvatar(conversation, 24) : nothing}
          <span>${conversation ? this._title(conversation) : "…"}</span>
        </div>
        ${items.map(
          (item) => html`<button class="search-hit" @click=${() => this._jumpTo(conversationId, item.id)}>
            <div class="row">
              <span class="name">${this._name(item.sender_id)}</span>
              <span class="time">${formatListTime(item.created_at, this._language)}</span>
            </div>
            <div class="snippet">${this._renderSnippet(item.snippet)}</div>
          </button>`,
        )}
      </div>`;
    })}`;
  }

  private _renderList(): TemplateResult {
    const conversations = this._sortedConversations();
    const people = (this._boot?.participants ?? []).filter((p) => p.user_id !== this._me && p.user_id !== SYSTEM_ID);
    return html`
      <div class="pane-list">
        <header>
          ${this.narrow
            ? html`<button class="icon-btn" @click=${this._toggleMenu} aria-label="Menu">${icon("menu")}</button>`
            : nothing}
          <h1>${this._t("title")}</h1>
          <button class="icon-btn" @click=${() => this._openMap()} aria-label=${this._t("family_map")} title=${this._t("family_map")}>
            ${icon("map")}
          </button>
          <button class="icon-btn" @click=${() => (this._sheet = { kind: "settings" })} aria-label=${this._t("settings")}>
            ${icon("dots")}
          </button>
          <button class="icon-btn" @click=${() => (this._sheet = { kind: "new" })} aria-label=${this._t("new_chat")}>
            ${icon("compose")}
          </button>
        </header>
        <div class="search-box">
          ${icon("search")}
          <input
            type="search"
            .value=${this._listQuery}
            placeholder=${this._t("search_placeholder")}
            @input=${this._onListSearch}
            @keydown=${(ev: KeyboardEvent) => ev.key === "Escape" && this._clearListSearch()}
          />
          ${this._listQuery
            ? html`<button class="icon-btn small" @click=${this._clearListSearch} aria-label=${this._t("close")}>
                ${icon("close")}
              </button>`
            : nothing}
        </div>
        <div class="list">
          ${this._listQuery.trim().length >= SEARCH_MIN_LENGTH
            ? this._listResults
              ? this._renderSearchResults(this._listResults)
              : nothing
            : this._renderConversations(conversations, people)}
        </div>
      </div>
    `;
  }

  private _renderConversations(conversations: Conversation[], people: Participant[]): TemplateResult {
    return html`
          <div class="people-strip">
            ${people.map(
              (p) => html`<button class="person" @click=${() => this._openDirect(p.user_id)}>
                ${this._avatar(p.user_id, 52)}<span>${p.name.split(" ")[0]}</span>
              </button>`,
            )}
            ${this._botGames().length
              ? html`<button class="person" @click=${() => this._openBotChat()} title=${this._t("bot_hint")}>
                  ${this._avatar(BOT_ID, 52)}<span>${this._t("bot_name")}</span>
                </button>`
              : nothing}
          </div>
          ${conversations.length || this._boot?.lists?.length
            ? repeat(
                this._listEntries(conversations),
                (entry) => ("entity_id" in entry ? entry.entity_id : entry.id),
                (entry) => ("entity_id" in entry ? this._renderListRow(entry) : this._renderConversationRow(entry)),
              )
            : html`<p class="placeholder">${this._t("no_conversations")}</p>`}
    `;
  }

  private _renderConversationRow(conversation: Conversation): TemplateResult {
    const last = conversation.last_message;
    const typing = this._typing.get(conversation.id);
    let preview = this._preview(last);
    if (last && conversation.kind !== "direct" && conversation.kind !== "system" && !last.deleted) {
      preview = `${this._firstName(last.sender_id)}: ${preview}`;
    }
    if (typing?.size) {
      preview = this._t("typing_one", { name: this._firstName([...typing.keys()][0]) });
    }
    const active = this._currentId === conversation.id;
    const muted = this._isMuted(conversation);
    return html`
      <button
        class="conv ${conversation.unread ? "unread" : ""} ${active ? "active" : ""}"
        @click=${() => this._rowClick(conversation)}
        @pointerdown=${(ev: PointerEvent) => this._rowPressStart(conversation, ev)}
        @pointerleave=${this._longPress.release}
        @contextmenu=${(ev: Event) => this._longPress.contextMenu(ev, () => (this._convMenu = conversation))}
      >
        ${this._conversationAvatar(conversation, 50)}
        <div class="body">
          <div class="row">
            <span class="name">${this._title(conversation)}</span>
            ${muted ? html`<span class="muted-icon" title=${this._t("muted")}>${icon("bellOff")}</span>` : nothing}
            <span class="time">${last ? formatListTime(last.created_at, this._language) : ""}</span>
          </div>
          <div class="row">
            <span class="preview">${preview}</span>
            ${this._missesMyVote(conversation)
              ? html`<span class="poll-mark" title=${this._t("poll_bar_vote")} aria-label=${this._t("poll_bar_vote")}>🗳️</span>`
              : nothing}
            ${conversation.unread
              ? html`<span
                  class="badge ${conversation.marked_unread && conversation.unread === 1 ? "dot" : ""} ${muted
                    ? "muted"
                    : ""}"
                  >${conversation.marked_unread && conversation.unread === 1 ? "" : conversation.unread}</span
                >`
              : nothing}
          </div>
        </div>
      </button>
    `;
  }

  // -- rendering: chat ---------------------------------------------------

  private _renderChat(conversation: Conversation): TemplateResult {
    const messages = this._messages.get(conversation.id);
    const typing = [...(this._typing.get(conversation.id)?.keys() ?? [])].filter((u) => u !== this._me);
    let subtitle: string | TemplateResult = "";
    if (conversation.kind === "direct") {
      const other = this._otherMember(conversation);
      const zone = other ? this._zoneLabel(other) : "";
      const online = other && this._online.has(other) ? this._t("online") : "";
      subtitle = html`${zone
        ? html`<span
            class="zone-link"
            role="link"
            @click=${(ev: Event) => {
              ev.stopPropagation();
              void this._openMap(other ?? null);
            }}
            >📍 ${zone}</span
          >`
        : nothing}${zone && online ? " · " : ""}${online}`;
      if (!zone && !online) subtitle = "";
    } else if (conversation.kind === "group" || conversation.kind === "wall") {
      subtitle = conversation.members.map((m) => this._firstName(m.user_id)).join(", ");
    }
    return html`
      <header>
        ${this.narrow
          ? html`<button class="icon-btn" @click=${() => this._navigate(null)} aria-label=${this._t("back")}>
              ${icon("back")}
            </button>`
          : nothing}
        <button
          class="title"
          @click=${() => (this._sheet = { kind: "info", addSelected: null, rename: null })}
          aria-label=${this._t("info")}
        >
          ${this._conversationAvatar(conversation, 36)}
          <div style="min-width:0">
            <div class="name">
              ${this._title(conversation)}
              ${this._isMuted(conversation)
                ? html`<span class="muted-icon" title=${this._t("muted")}>${icon("bellOff")}</span>`
                : nothing}
            </div>
            ${subtitle ? html`<div class="sub">${subtitle}</div>` : nothing}
          </div>
        </button>
        ${conversation.kind === "direct" && this._otherMember(conversation)
          ? html`<button
              class="icon-btn nudge-btn"
              @click=${() => this._nudge(conversation, this._otherMember(conversation)!)}
              aria-label=${this._t("nudge")}
              title=${`${this._t("nudge")}: ${this._t("nudge_hint")}`}
            >
              👋
            </button>`
          : nothing}
        ${this._gamesFor(conversation).length
          ? html`<button
              class="icon-btn"
              @click=${() => (this._sheet = { kind: "games", options: {} })}
              aria-label=${this._t("games")}
              title=${this._t("games")}
            >
              ${icon("dice")}
            </button>`
          : nothing}
        ${conversation.kind === "group" || conversation.kind === "wall"
          ? html`<button
              class="icon-btn"
              @click=${() => this._newPoll()}
              aria-label=${this._t("poll_new")}
              title=${this._t("poll_new")}
            >
              ${icon("poll")}
            </button>`
          : nothing}
        <button class="icon-btn" @click=${this._openChatSearch} aria-label=${this._t("search")} title=${this._t("search")}>
          ${icon("search")}
        </button>
      </header>
      ${this._chatSearch ? this._renderChatSearch(this._chatSearch) : this._renderPollBar(conversation)}
      <div class="messages" @scroll=${this._onScroll} @selectstart=${(ev: Event) => ev.preventDefault()}>
        ${this._hasOlder.get(conversation.id)
          ? html`<button class="load-older" @click=${this._loadOlder}>${this._t("load_older")}</button>`
          : nothing}
        ${messages === undefined
          ? nothing
          : messages.length
            ? this._renderMessages(conversation, messages)
            : html`<p class="placeholder">${this._t("no_messages")}</p>`}
      </div>
      <div class="typing">
        ${typing.length === 1
          ? this._t("typing_one", { name: this._firstName(typing[0]) })
          : typing.length > 1
            ? this._t("typing_many", { names: typing.map((u) => this._firstName(u)).join(", ") })
            : ""}
      </div>
      ${conversation.kind === "system"
        ? html`<div class="read-only">${this._t("read_only")}</div>`
        : conversation.kind === "bot"
          ? html`<div class="read-only bot-bar">
              <span>${this._t("bot_hint")}</span>
              ${this._gamesFor(conversation).length
                ? html`<button class="btn primary" @click=${() => (this._sheet = { kind: "games", options: {} })}>
                    🎲 ${this._t("game_new")}
                  </button>`
                : nothing}
            </div>`
          : this._renderComposer()}
    `;
  }

  private _renderChatSearch(search: ChatSearch): TemplateResult {
    const count = search.results.length;
    const label =
      search.query.trim().length < SEARCH_MIN_LENGTH || search.busy
        ? ""
        : count
          ? `${search.index + 1}/${count}`
          : this._t("search_no_results");
    return html`<div class="chat-search">
      <input
        type="search"
        .value=${search.query}
        placeholder=${this._t("search_in_chat")}
        @input=${this._onChatSearch}
        @keydown=${(ev: KeyboardEvent) => {
          if (ev.key === "Enter") void this._stepChatSearch(ev.shiftKey ? -1 : 1);
          if (ev.key === "Escape") this._chatSearch = null;
        }}
      />
      <span class="count">${label}</span>
      <button
        class="icon-btn small"
        ?disabled=${search.index >= count - 1}
        @click=${() => this._stepChatSearch(1)}
        aria-label=${this._t("search_older")}
      >
        ${icon("chevronUp")}
      </button>
      <button
        class="icon-btn small"
        ?disabled=${search.index <= 0}
        @click=${() => this._stepChatSearch(-1)}
        aria-label=${this._t("search_newer")}
      >
        ${icon("chevronDown")}
      </button>
      <button class="icon-btn small" @click=${() => (this._chatSearch = null)} aria-label=${this._t("close")}>
        ${icon("close")}
      </button>
    </div>`;
  }

  private _renderMessages(conversation: Conversation, messages: Message[]): TemplateResult[] {
    const out: TemplateResult[] = [];
    const showNames = conversation.kind !== "direct" && conversation.kind !== "system";
    const lastOwn = [...messages].reverse().find((m) => m.sender_id === this._me && !this._isEvent(m));
    messages.forEach((message, index) => {
      const prev = messages[index - 1];
      const next = messages[index + 1];
      if (!prev || !sameDay(prev.created_at, message.created_at)) {
        out.push(
          html`<div class="day">
            <span>${formatDay(message.created_at, this._language, this._t("today"), this._t("yesterday"))}</span>
          </div>`,
        );
      }
      if (this._isEvent(message)) {
        out.push(this._renderEvent(message, messages));
        return;
      }
      const first =
        !prev || this._isEvent(prev) || prev.sender_id !== message.sender_id || message.created_at - prev.created_at > 300 || !sameDay(prev.created_at, message.created_at);
      const last =
        !next || this._isEvent(next) || next.sender_id !== message.sender_id || next.created_at - message.created_at > 300 || !sameDay(next.created_at, message.created_at);
      out.push(this._renderMessage(conversation, message, messages, { first, last, showNames }));
      if (message === lastOwn) {
        const receipt = this._receipt(conversation, message);
        if (receipt) out.push(html`<div class="receipt" style="text-align:right">${receipt}</div>`);
      }
    });
    return out;
  }

  private _receipt(conversation: Conversation, message: Message): string {
    const readers = conversation.members.filter((m) => m.user_id !== this._me && m.last_read_id >= message.id);
    if (conversation.kind === "bot") return "";
    if (conversation.kind === "direct") return readers.length ? this._t("seen") : this._t("delivered");
    if (!readers.length) return this._t("delivered");
    if (readers.length === conversation.members.length - 1) return this._t("seen");
    return this._t("seen_by", { names: readers.map((m) => this._firstName(m.user_id)).join(", ") });
  }

  private _renderMessage(
    conversation: Conversation,
    message: Message,
    all: Message[],
    opts: { first: boolean; last: boolean; showNames: boolean },
  ): TemplateResult {
    const out = message.sender_id === this._me;
    const emojiOnly = !message.deleted && !message.attachments.length && !message.reply_to && isEmojiOnly(message.text);
    const quoted = message.reply_to ? all.find((m) => m.id === message.reply_to) : undefined;
    const media = message.attachments.filter((a) => isVisualMedia(a.mime));
    const files = message.attachments.filter((a) => !media.includes(a));
    return html`
      <div
        class="msg ${out ? "out" : "in"} ${opts.first ? "first" : ""} ${this._flashId === message.id ? "flash" : ""}"
        data-id=${message.id}
        @pointerdown=${(ev: PointerEvent) => this._pressStart(message, ev)}
        @pointerleave=${this._longPress.release}
        @dragstart=${this._longPress.dragStart}
        @contextmenu=${(ev: Event) =>
          this._longPress.contextMenu(ev, () => {
            if (!message.deleted) this._context = message;
          })}
      >
        ${!out && conversation.kind !== "direct"
          ? html`<div class="avatar-slot">${opts.last ? this._avatar(message.sender_id, 28) : nothing}</div>`
          : nothing}
        <div class="stack">
          ${opts.first && opts.showNames && !out ? html`<div class="sender">${this._name(message.sender_id)}</div>` : nothing}
          ${media.length ? this._renderMedia(media) : nothing}
          ${message.extra?.game && !message.deleted
            ? this._renderGameCard(message.extra.game)
            : message.extra?.poll && !message.deleted
            ? this._renderPollCard(conversation, message)
            : message.extra?.greeting && !message.deleted
            ? this._renderGreetingCard(message.extra.greeting)
            : message.deleted
            ? html`<div class="bubble deleted">${this._t("deleted_message")}</div>`
            : message.text || files.length || message.reply_to || message.extra?.forwarded
              ? html`<div class="bubble ${emojiOnly ? "emoji" : ""} ${message.extra?.delivery === "urgent" ? "urgent" : ""}">
                  ${message.reply_to
                    ? html`<div class="quote">
                        <b>${quoted ? this._name(quoted.sender_id) : ""}</b>${quoted ? this._preview(quoted) : "…"}
                      </div>`
                    : nothing}
                  ${message.extra?.forwarded ? html`<div class="forwarded">↪ ${this._t("forwarded")}</div>` : nothing}
                  ${files.map((f) => this._renderFile(f))}
                  ${message.text
                    ? html`<span class="text">${linkify(message.text).map((part) =>
                        part.href
                          ? html`<a href=${part.href} target="_blank" rel="noopener noreferrer">${part.text}</a>`
                          : part.text,
                      )}</span>`
                    : nothing}
                  ${emojiOnly
                    ? nothing
                    : html`<span class="meta"
                        >${this._deliveryMark(message)}${message.edited_at ? `${this._t("edited")} · ` : ""}${formatTime(
                          message.created_at,
                          this._language,
                        )}</span
                      >`}
                </div>`
              : nothing}
          ${this._renderReactions(message)}
        </div>
      </div>
    `;
  }

  private _deliveryMark(message: Message): TemplateResult | typeof nothing {
    const delivery = message.extra?.delivery;
    if (delivery !== "silent" && delivery !== "urgent") return nothing;
    const label = this._t(delivery === "silent" ? "silent_message" : "urgent_message");
    return html`<span class="delivery" title=${label} aria-label=${label}>${delivery === "silent" ? "🔕" : "🚨"}</span> `;
  }

  private _renderMedia(items: Attachment[]): TemplateResult {
    return html`<div class="media-grid ${items.length > 1 ? "multi" : ""}">
      ${items.map((a) => {
        const isVideo = a.mime.startsWith("video/");
        const src = a.thumb_url ?? (isVideo ? undefined : a.url);
        const ratio = a.width && a.height && items.length === 1 ? `aspect-ratio:${a.width}/${a.height}` : "";
        return html`<button class="media-item" style=${ratio} @click=${() => (this._viewer = a)}>
          ${src ? html`<img src=${src} loading="lazy" alt="" />` : nothing}
          ${isVideo
            ? html`<span class="play">${icon("play")}</span
                ><span class="duration">${formatDuration(a.duration)}</span>`
            : nothing}
        </button>`;
      })}
    </div>`;
  }

  private _renderFile(file: Attachment): TemplateResult {
    return html`<a class="file-chip" href=${file.download_url ?? file.url ?? "#"} download=${file.filename}>
      ${icon("file")}
      <span>${file.filename}<small>${formatSize(file.size)}</small></span>
    </a>`;
  }

  private _renderReactions(message: Message): TemplateResult | typeof nothing {
    const counts = new Map<string, number>();
    for (const emoji of Object.values(message.reactions)) counts.set(emoji, (counts.get(emoji) ?? 0) + 1);
    if (!counts.size) return nothing;
    const mine = message.reactions[this._me];
    return html`<div class="reactions">
      ${[...counts].map(
        ([emoji, count]) =>
          html`<button class="reaction ${emoji === mine ? "mine" : ""}" @click=${() => this._react(message, emoji)}>
            ${emoji}${count > 1 ? ` ${count}` : ""}
          </button>`,
      )}
    </div>`;
  }

  private _renderComposer(): TemplateResult {
    const uploading = this._pending.some((p) => p.state === "uploading");
    const canSend = this._editing
      ? !!this._draft.trim() || this._editing.attachments.length > 0
      : !uploading && (!!this._draft.trim() || this._pending.some((p) => p.state === "done"));
    const draftDelivery = this._editing ? "normal" : parseDelivery(this._draft).delivery;
    return html`
      <div class="composer">
        ${this._editing
          ? html`<div class="reply-bar">
              <div><b>${this._t("editing")}</b><br />${this._preview(this._editing)}</div>
              <button class="icon-btn" @click=${() => this._cancelEdit()} aria-label=${this._t("cancel")}>
                ${icon("close")}
              </button>
            </div>`
          : nothing}
        ${this._replyTo
          ? html`<div class="reply-bar">
              <div>
                <b>${this._t("replying_to", { name: this._name(this._replyTo.sender_id) })}</b><br />${this._preview(this._replyTo)}
              </div>
              <button class="icon-btn" @click=${() => (this._replyTo = null)} aria-label=${this._t("cancel")}>
                ${icon("close")}
              </button>
            </div>`
          : nothing}
        ${this._pending.length
          ? html`<div class="pending">
              ${this._pending.map(
                (p) => html`<div class="item">
                  ${p.prepared.previewUrl ? html`<img src=${p.prepared.previewUrl} alt="" />` : p.prepared.filename}
                  ${p.state === "uploading" ? html`<span style="position:relative">${this._t("uploading")}</span>` : nothing}
                  ${p.state === "error" ? html`<span style="position:relative">⚠️</span>` : nothing}
                  <button class="remove" @click=${() => this._removePending(p.key)}>×</button>
                </div>`,
              )}
            </div>`
          : nothing}
        <div class="row">
          ${this._editing
            ? nothing
            : html`<label class="icon-btn" aria-label=${this._t("camera")} title=${this._t("camera")}>
            ${icon("camera")}
            <input type="file" accept="image/*,video/*" capture="environment" hidden @change=${this._onFiles} />
          </label>
          <label class="icon-btn" aria-label=${this._t("gallery")} title=${this._t("gallery")}>
            ${icon("plus")}
            <input type="file" multiple hidden @change=${this._onFiles} />
          </label>
          <button
            class="icon-btn quick"
            aria-label=${this._t("quick_messages")}
            title=${this._t("quick_messages")}
            @click=${() => (this._sheet = { kind: "quick" })}
          >
            ${icon("bolt")}
          </button>`}
          <family-chat-composer-input
            .value=${live(this._draft)}
            .placeholder=${this._t("message_placeholder")}
            .textOnly=${!!this._editing}
            @input=${this._onInput}
            @keydown=${this._onKeyDown}
            @paste-files=${this._onPasteFiles}
          ></family-chat-composer-input>
          <button
            class="icon-btn send ${draftDelivery}"
            ?disabled=${!canSend}
            @click=${this._sendClick}
            @pointerdown=${this._sendPressStart}
            @pointerleave=${this._longPress.release}
            @contextmenu=${(ev: Event) =>
              this._longPress.contextMenu(ev, () => {
                if (canSend && !this._editing) this._sendMenu = true;
              })}
            aria-label=${this._t("send")}
          >
            ${draftDelivery === "silent" ? "🔕" : draftDelivery === "urgent" ? "🚨" : icon("send")}
          </button>
        </div>
      </div>
    `;
  }

  // -- rendering: overlays -------------------------------------------------

  private _renderContext(message: Message): TemplateResult {
    const mine = message.reactions[this._me];
    const canReply = this._current?.kind !== "system" && this._current?.kind !== "bot";
    return html`<div class="context" @click=${() => (this._context = null)}>
      <div class="emojis" @click=${(ev: Event) => ev.stopPropagation()}>
        ${QUICK_REACTIONS.map(
          (emoji) =>
            html`<button class=${emoji === mine ? "mine" : ""} @click=${() => this._react(message, emoji)}>${emoji}</button>`,
        )}
      </div>
      <div class="menu" @click=${(ev: Event) => ev.stopPropagation()}>
        ${canReply ? html`<button @click=${() => this._startReply(message)}>${this._t("reply")}</button>` : nothing}
        ${message.text && !message.extra?.game
          ? html`<button @click=${() => this._copy(message)}>${this._t("copy")}</button>`
          : nothing}
        ${this._canEdit(message) ? html`<button @click=${() => this._startEdit(message)}>${this._t("edit")}</button>` : nothing}
        ${this._current &&
        (this._current.kind === "group" || this._current.kind === "wall") &&
        message.sender_id !== this._me &&
        this._current.members.some((m) => m.user_id === message.sender_id)
          ? html`<button @click=${() => this._nudge(this._current!, message.sender_id)}>
              ${this._t("nudge_person", { name: this._firstName(message.sender_id) })}
            </button>`
          : nothing}
        <button
          @click=${() => {
            this._context = null;
            this._sheet = { kind: "details", message };
          }}
        >
          ${this._t("details")}
        </button>
        ${message.text && !message.extra?.game && !message.extra?.poll && this._addableLists().length
          ? html`<button
              @click=${() => {
                this._context = null;
                this._addToList([message.text]);
              }}
            >
              ${listIcon(this._addableLists()[0])} ${this._t("list_add_to")}
            </button>`
          : nothing}
        ${message.extra?.game || message.extra?.greeting || message.extra?.poll
          ? nothing
          : html`<button
              @click=${() => {
                this._context = null;
                this._sheet = { kind: "forward", message };
              }}
            >
              ${this._t("forward")}
            </button>`}
        ${message.sender_id === this._me
          ? html`<button class="danger" @click=${() => this._deleteMessage(message)}>${this._t("delete_message")}</button>`
          : nothing}
      </div>
    </div>`;
  }

  private _renderViewer(attachment: Attachment): TemplateResult {
    const isVideo = attachment.mime.startsWith("video/");
    return html`<div class="viewer" @click=${() => (this._viewer = null)}>
      ${isVideo
        ? html`<video src=${attachment.url ?? ""} controls autoplay playsinline @click=${(ev: Event) => ev.stopPropagation()}></video>`
        : html`<img src=${attachment.url ?? ""} alt="" />`}
      <div class="viewer-actions">
        <a
          class="icon-btn"
          href=${attachment.download_url ?? attachment.url ?? "#"}
          download=${attachment.filename}
          title=${this._t("download")}
          aria-label=${this._t("download")}
          @click=${(ev: Event) => ev.stopPropagation()}
          >${icon("download")}</a
        >
        <button class="icon-btn" aria-label=${this._t("cancel")}>${icon("close")}</button>
      </div>
    </div>`;
  }

  private _renderSheet(sheet: Sheet): TemplateResult {
    let body: TemplateResult;
    switch (sheet.kind) {
      case "new":
        body = this._renderNewSheet();
        break;
      case "group":
        body = this._renderGroupSheet(sheet);
        break;
      case "info":
        body = this._renderInfoSheet(sheet);
        break;
      case "settings":
        body = this._renderSettingsSheet(sheet);
        break;
      case "forward":
        body = this._renderForwardSheet(sheet.message);
        break;
      case "share":
        body = this._renderShareSheet(sheet);
        break;
      case "quick":
        body = this._renderQuickSheet();
        break;
      case "keyboard":
        body = this._renderKeyboardSheet(sheet);
        break;
      case "details":
        body = this._renderDetailsSheet(sheet.message);
        break;
      case "games":
        body = this._renderGamesSheet(sheet);
        break;
      case "poll":
        body = this._renderPollSheet(sheet);
        break;
      case "list_pick":
        body = this._renderListPickSheet(sheet.items, sheet.split);
        break;
    }
    return html`<div class="scrim" @click=${() => (this._sheet = null)}>
      <div class="sheet" @click=${(ev: Event) => ev.stopPropagation()}>${body}</div>
    </div>`;
  }

  private _others(): Participant[] {
    return (this._boot?.participants ?? []).filter((p) => p.user_id !== this._me && p.user_id !== SYSTEM_ID);
  }

  private _renderNewSheet(): TemplateResult {
    return html`
      <h2>${this._t("new_chat")}</h2>
      <button class="option" @click=${() => (this._sheet = { kind: "group", selected: new Set(), name: "" })}>
        <span class="avatar" style="width:40px;height:40px;background:var(--fc-accent)">${icon("group")}</span>
        <b>${this._t("new_group")}</b>
      </button>
      <h3>${this._t("people")}</h3>
      ${this._others().map(
        (p) => html`<button class="option" @click=${() => this._openDirect(p.user_id)}>
          ${this._avatar(p.user_id, 40)} ${p.name}
        </button>`,
      )}
    `;
  }

  private _renderGroupSheet(sheet: Extract<Sheet, { kind: "group" }>): TemplateResult {
    const valid = sheet.name.trim().length > 0 && sheet.selected.size > 0;
    return html`
      <h2>${this._t("new_group")}</h2>
      <input
        type="text"
        maxlength="64"
        placeholder=${this._t("group_name")}
        .value=${sheet.name}
        @input=${(ev: Event) => (this._sheet = { ...sheet, name: (ev.target as HTMLInputElement).value })}
      />
      <h3>${this._t("search_people")}</h3>
      ${this._personPicker(this._others(), sheet.selected, (selected) => (this._sheet = { ...sheet, selected }))}
      <div class="actions">
        <button class="btn" @click=${() => (this._sheet = null)}>${this._t("cancel")}</button>
        <button class="btn primary" ?disabled=${!valid} @click=${() => this._createGroup(sheet.name, sheet.selected)}>
          ${this._t("create")}
        </button>
      </div>
    `;
  }

  private _personPicker(
    people: Participant[],
    selected: Set<string>,
    onChange: (selected: Set<string>) => void,
  ): TemplateResult[] {
    return people.map(
      (p) => html`<label class="option">
        <input
          type="checkbox"
          .checked=${selected.has(p.user_id)}
          @change=${(ev: Event) => {
            const next = new Set(selected);
            if ((ev.target as HTMLInputElement).checked) next.add(p.user_id);
            else next.delete(p.user_id);
            onChange(next);
          }}
        />
        ${this._avatar(p.user_id, 36)} ${p.name}
      </label>`,
    );
  }

  private _renderInfoSheet(sheet: Extract<Sheet, { kind: "info" }>): TemplateResult {
    const conversation = this._current;
    if (!conversation) return html``;
    const muted = this._isMuted(conversation);
    const isGroup = conversation.kind === "group";
    const memberIds = new Set(conversation.members.map((m) => m.user_id));
    const addable = this._others().filter((p) => !memberIds.has(p.user_id));
    return html`
      <h2>${this._title(conversation)}</h2>
      ${isGroup && sheet.rename !== null
        ? html`<input
              type="text"
              maxlength="64"
              .value=${sheet.rename}
              @input=${(ev: Event) => (this._sheet = { ...sheet, rename: (ev.target as HTMLInputElement).value })}
            />
            <div class="actions">
              <button class="btn" @click=${() => (this._sheet = { ...sheet, rename: null })}>${this._t("cancel")}</button>
              <button
                class="btn primary"
                ?disabled=${!sheet.rename.trim()}
                @click=${async () => {
                  await this._api.updateGroup(conversation.id, { name: sheet.rename! }).catch(() => this._showToast(this._t("error")));
                  this._sheet = { ...sheet, rename: null };
                }}
              >
                ${this._t("save")}
              </button>
            </div>`
        : nothing}
      ${conversation.kind !== "system"
        ? html`<h3>${this._t("members")}</h3>
            ${conversation.members.map(
              (m) => html`<div class="option member">
                ${this._avatar(m.user_id, 36)}
                <span class="member-name">${this._name(m.user_id)}</span>
                ${this._zoneLabel(m.user_id) ? html`<span class="zone">📍 ${this._zoneLabel(m.user_id)}</span>` : nothing}
                ${m.user_id !== this._me
                  ? html`<button
                      class="icon-btn small nudge-btn"
                      @click=${() => this._nudge(conversation, m.user_id)}
                      aria-label=${this._t("nudge_person", { name: this._firstName(m.user_id) })}
                      title=${this._t("nudge_person", { name: this._firstName(m.user_id) })}
                    >
                      👋
                    </button>`
                  : html`<span class="nudge-gap"></span>`}
              </div>`,
            )}`
        : nothing}
      ${isGroup && sheet.addSelected !== null
        ? html`<h3>${this._t("add_members")}</h3>
            ${this._personPicker(addable, sheet.addSelected, (addSelected) => (this._sheet = { ...sheet, addSelected }))}
            <div class="actions">
              <button class="btn" @click=${() => (this._sheet = { ...sheet, addSelected: null })}>${this._t("cancel")}</button>
              <button
                class="btn primary"
                ?disabled=${!sheet.addSelected.size}
                @click=${async () => {
                  await this._api
                    .updateGroup(conversation.id, { add_members: [...sheet.addSelected!] })
                    .catch(() => this._showToast(this._t("error")));
                  this._sheet = { ...sheet, addSelected: null };
                }}
              >
                ${this._t("save")}
              </button>
            </div>`
        : nothing}
      <h3>${this._t("settings")}</h3>
      <button
        class="option"
        @click=${async () => {
          await this._api.mute(conversation.id, !muted).catch(() => this._showToast(this._t("error")));
        }}
      >
        ${icon("bellOff")} ${muted ? this._t("unmute") : this._t("mute")}
      </button>
      <button
        class="option"
        @click=${async () => {
          const ok = await copyText(conversation.id);
          this._showToast(ok ? this._t("copied") : this._t("error"));
        }}
      >
        ${icon("copy")} ${this._t("copy_chat_id")}
      </button>
      <button class="option" @click=${() => this._clearHistory(conversation, false)}>
        ${icon("broom")} ${this._t("clear_for_me")}
      </button>
      ${this._boot?.is_admin && conversation.kind !== "system"
        ? html`<button class="option danger" @click=${() => this._clearHistory(conversation, true)}>
            ${icon("broom")} ${this._t("clear_for_everyone")}
          </button>`
        : nothing}
      ${isGroup
        ? html`
            <button class="option" @click=${() => (this._sheet = { ...sheet, rename: conversation.name ?? "" })}>
              ${icon("compose")} ${this._t("group_name")}
            </button>
            ${addable.length
              ? html`<button class="option" @click=${() => (this._sheet = { ...sheet, addSelected: new Set() })}>
                  ${icon("plus")} ${this._t("add_members")}
                </button>`
              : nothing}
            <button
              class="option danger"
              @click=${async () => {
                if (!window.confirm(this._t("confirm_leave"))) return;
                await this._api.leaveGroup(conversation.id).catch(() => this._showToast(this._t("error")));
                this._sheet = null;
                this._removeConversation(conversation.id);
              }}
            >
              ${this._t("leave_group")}
            </button>
            ${this._boot?.is_admin
              ? html`<button
                  class="option danger"
                  @click=${async () => {
                    if (!window.confirm(this._t("confirm_delete"))) return;
                    await this._api.deleteGroup(conversation.id).catch(() => this._showToast(this._t("error")));
                    this._sheet = null;
                    this._removeConversation(conversation.id);
                  }}
                >
                  ${this._t("delete_group")}
                </button>`
              : nothing}
          `
        : nothing}
    `;
  }

  private _renderShareSheet(sheet: { kind: "share"; share: Share; text: string }): TemplateResult {
    const targets = this._sortedConversations().filter((c) => c.kind !== "system" && c.kind !== "bot");
    const text = sheet.text.trim();
    return html`
      <h2>${this._t("share_title")}</h2>
      <textarea
        class="quick-edit share-edit"
        rows="3"
        .value=${sheet.text}
        @input=${(ev: Event) => (this._sheet = { ...sheet, text: (ev.target as HTMLTextAreaElement).value })}
      ></textarea>
      ${targets.map(
        (c) => html`<button class="option" ?disabled=${!text} @click=${() => this._sendShare(sheet.share, text, c.id)}>
          ${this._conversationAvatar(c, 40)} ${this._title(c)}
        </button>`,
      )}
      <div class="actions">
        <button class="btn" @click=${() => this._dismissShare(sheet.share)}>${this._t("share_dismiss")}</button>
      </div>
    `;
  }

  private _renderForwardSheet(message: Message): TemplateResult {
    const targets = this._sortedConversations().filter((c) => c.kind !== "system" && c.kind !== "bot");
    return html`
      <h2>${this._t("forward_to")}</h2>
      ${targets.map(
        (c) => html`<button class="option" @click=${() => this._forward(message, c.id)}>
          ${this._conversationAvatar(c, 40)} ${this._title(c)}
        </button>`,
      )}
    `;
  }

  private _renderDetailsSheet(message: Message): TemplateResult {
    const location = message.extra?.location;
    const when = (ts: number) =>
      new Date(ts * 1000).toLocaleString(this._language, { dateStyle: "medium", timeStyle: "short" });
    const hasGps = location?.lat !== undefined && location?.lon !== undefined;
    const zone = location ? (location.zone ?? (location.state === "not_home" ? this._t("away") : location.state)) : "";
    return html`
      <h2>${this._t("details")}</h2>
      <dl class="details">
        <dt>${this._t("sent_at")}</dt>
        <dd>${this._name(message.sender_id)}, ${when(message.created_at)}</dd>
        ${location
          ? html`<dt>${this._t("location")}</dt>
              <dd>📍 ${zone}</dd>
              ${hasGps
                ? html`<dt>${this._t("coordinates")}</dt>
                    <dd>
                      ${location.lat!.toFixed(5)}, ${location.lon!.toFixed(5)}
                      ${location.accuracy !== undefined ? this._t("accuracy", { m: String(location.accuracy) }) : ""}
                      <br /><small>${this._t("position_age", { time: when(location.updated) })}</small>
                    </dd>`
                : nothing}`
          : html`<dt>${this._t("location")}</dt>
              <dd>${this._t("no_location")}</dd>`}
      </dl>
      ${hasGps
        ? html`<div class="actions">
            <button
              class="btn primary"
              @click=${() =>
                this._openMap(null, {
                  lat: location!.lat!,
                  lon: location!.lon!,
                  label: `${this._name(message.sender_id)} · ${when(message.created_at)}`,
                })}
            >
              ${this._t("open_map")}
            </button>
          </div>`
        : nothing}
    `;
  }

  /** Whether this page runs on the given phone (the app names its model). */
  private _isThisPhone(phone: Phone): boolean {
    return !!phone.model && navigator.userAgent.includes(phone.model);
  }

  private async _openKeyboardSetup(): Promise<void> {
    this._sheet = { kind: "keyboard", phones: null };
    try {
      const phones = await this._api.phones();
      phones.sort((a, b) => Number(this._isThisPhone(b)) - Number(this._isThisPhone(a)));
      if (this._sheet?.kind === "keyboard") this._sheet = { kind: "keyboard", phones };
    } catch {
      if (this._sheet?.kind === "keyboard") this._sheet = { kind: "settings" };
      this._showToast(this._t("error"));
    }
  }

  private async _sendKeyboardSetup(phones: Phone[], phone: Phone): Promise<void> {
    this._sheet = { kind: "keyboard", phones, busy: true };
    let sentTo: string | undefined;
    try {
      await this._api.openWebviewSettings(phone.id);
      sentTo = phone.name;
    } catch {
      this._showToast(this._t("keyboard_media_failed"));
    }
    if (this._sheet?.kind === "keyboard") this._sheet = { kind: "keyboard", phones, sentTo };
  }

  private _renderKeyboardSheet(sheet: Extract<Sheet, { kind: "keyboard" }>): TemplateResult {
    const { phones } = sheet;
    return html`
      <h2>${this._t("keyboard_media")}</h2>
      <p class="hint">${this._t("keyboard_media_hint")}</p>
      ${phones && !phones.length ? html`<p>${this._t("keyboard_media_none")}</p>` : nothing}
      ${phones?.length
        ? html`<h3>${this._t("keyboard_media_pick")}</h3>
            ${phones.map(
              (phone) => html`<button
                class="option quick-option"
                ?disabled=${sheet.busy}
                @click=${() => this._sendKeyboardSetup(phones, phone)}
              >
                📱 ${phone.name}${this._isThisPhone(phone) ? ` (${this._t("keyboard_media_this")})` : ""}
              </button>`,
            )}
            ${sheet.sentTo ? html`<p class="sent-to">✓ ${this._t("keyboard_media_sent", { name: sheet.sentTo })}</p>` : nothing}
            <h3>${this._t("keyboard_media_steps")}</h3>
            <ol class="steps">
              <li>${this._t("keyboard_media_step_flags")}</li>
              <li>${this._t("keyboard_media_step_enable")}</li>
              <li>${this._t("keyboard_media_step_restart")}</li>
              <li>${this._t("keyboard_media_step_try")}</li>
            </ol>`
        : nothing}
      <div class="actions">
        <button class="btn" @click=${() => (this._sheet = { kind: "settings" })}>${this._t("settings")}</button>
      </div>
    `;
  }

  private _renderQuickSheet(): TemplateResult {
    return html`
      <h2>${this._t("quick_messages")}</h2>
      ${this._quickMessages().map(
        (text) => html`<button class="option quick-option" @click=${() => this._sendQuick(text)}>${text}</button>`,
      )}
      <div class="actions">
        <button class="btn" @click=${() => (this._sheet = { kind: "settings" })}>${this._t("quick_messages_edit")}</button>
      </div>
    `;
  }

  private _renderSettingsSheet(sheet: Extract<Sheet, { kind: "settings" }>): TemplateResult {
    const custom = this._customTheme();
    const current: Theme = custom ? `custom:${custom.id}` : this._builtinTheme();
    const themes: { id: Theme; label: string; colors: [string, string, string] }[] = [
      { id: "classic", label: this._t("theme_classic"), colors: ["#ffffff", "#e9e9eb", "#0a84ff"] },
      { id: "green", label: this._t("theme_green"), colors: ["#efeae2", "#ffffff", "#d9fdd3"] },
      { id: "midnight", label: this._t("theme_midnight"), colors: ["#0d0f1a", "#23273d", "#8b5cff"] },
    ];
    return html`
      <h2>${this._t("settings")}</h2>
      <h3>${this._t("theme")}</h3>
      <div class="theme-row">
        ${themes.map(
          (theme) => html`<button
            class="theme-swatch ${current === theme.id ? "selected" : ""}"
            style="background:${theme.colors[0]};color:${theme.id === "midnight" ? "#eef0ff" : "#111"}"
            @click=${() => this._setTheme(theme.id)}
          >
            <div class="demo"><i style="background:${theme.colors[1]}"></i><i style="background:${theme.colors[2]}"></i></div>
            ${theme.label}
          </button>`,
        )}
        ${(this._boot?.themes ?? []).map(
          (theme) => html`<button
            class="theme-swatch ${custom?.id === theme.id ? "selected" : ""}"
            style="background:${theme.style.background};color:${textOn(theme.style.background)}"
            @click=${() => this._setTheme(`custom:${theme.id}`)}
          >
            <div class="demo"><i style="background:${theme.style.in}"></i><i style="background:${theme.style.out}"></i></div>
            ${theme.name}
            ${theme.owner_id === this._me
              ? nothing
              : html`<small>${this._t("theme_by", { name: this._name(theme.owner_id) })}</small>`}
          </button>`,
        )}
        <button class="theme-swatch new" @click=${() => this._editTheme()}><b>+</b>${this._t("theme_new")}</button>
      </div>
      <p class="hint theme-hint">${this._t("theme_new_hint")}</p>
      ${custom?.owner_id === this._me
        ? html`<button class="btn theme-edit" @click=${() => this._editTheme(custom)}>${this._t("theme_edit")}</button>`
        : nothing}
      <h3>${this._t("location")}</h3>
      <label class="option">
        <input
          type="checkbox"
          .checked=${this._sharesLocation()}
          @change=${(ev: Event) => this._setShareLocation((ev.target as HTMLInputElement).checked)}
        />
        ${this._t("share_location")}
      </label>
      <p class="hint">${this._t("share_location_hint")}</p>
      <h3>${this._t("photos")}</h3>
      <label class="option">
        <input
          type="checkbox"
          .checked=${this._keepsExif()}
          @change=${(ev: Event) => this._setKeepExif((ev.target as HTMLInputElement).checked)}
        />
        ${this._t("keep_exif")}
      </label>
      <p class="hint">${this._t("keep_exif_hint")}</p>
      <h3>${this._t("keyboard_media")}</h3>
      <p class="hint">${this._t("keyboard_media_hint")}</p>
      <button class="btn keyboard-setup" @click=${() => this._openKeyboardSetup()}>${this._t("keyboard_media_setup")}</button>
      <h3>${this._t("quick_messages")}</h3>
      <p class="hint">${this._t("quick_messages_hint")}</p>
      <textarea
        class="quick-edit"
        rows="8"
        .value=${sheet.quickDraft ?? this._quickMessages().join("\n")}
        @input=${(ev: Event) => (this._sheet = { ...sheet, quickDraft: (ev.target as HTMLTextAreaElement).value })}
      ></textarea>
      <div class="actions">
        <button class="btn" @click=${() => this._saveQuickMessages(undefined, true)}>
          ${this._t("quick_messages_reset")}
        </button>
        <button
          class="btn primary"
          ?disabled=${sheet.quickDraft === undefined}
          @click=${() => this._saveQuickMessages(sheet.quickDraft)}
        >
          ${this._t("save")}
        </button>
      </div>
    `;
  }
}

if (!customElements.get("family-chat-panel")) {
  customElements.define("family-chat-panel", FamilyChatPanel);
}
