/**
 * A small Lovelace card that opens the Family Chat panel.
 *
 * Home Assistant only offers dashboards as a user's default screen, not custom
 * panels. Put this card on a dashboard and make that dashboard your default:
 * opening the app then lands in the chat.
 *
 * `auto_open` decides when the card jumps to the chat by itself:
 *   - "once" (default): only the first time the dashboard is shown after the
 *     app or browser tab starts. Coming back to the dashboard later shows it
 *     normally, so it can be used and edited.
 *   - "always": every time the dashboard is shown.
 *   - false: never; the card is just a button.
 * In edit mode and in the card picker it never jumps.
 *
 * The button shows the signed-in user's unread count.
 */

const PANEL_PATH = "/family-chat";
const SESSION_KEY = "family-chat-launcher-opened";

type AutoOpen = "once" | "always" | false;

interface LauncherConfig {
  type: string;
  auto_open?: AutoOpen | boolean | string;
  name?: string;
}

interface HassLike {
  user?: { id: string };
  states: Record<string, { state: string; attributes: Record<string, unknown> }>;
}

function openChat(replace: boolean): void {
  if (replace) window.history.replaceState(null, "", PANEL_PATH);
  else window.history.pushState(null, "", PANEL_PATH);
  window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace } }));
}

function isEditing(): boolean {
  return new URLSearchParams(window.location.search).has("edit");
}

function autoOpenMode(config: LauncherConfig): AutoOpen {
  const value = config.auto_open;
  if (value === false || value === "false") return false;
  if (value === "always") return "always";
  return "once";
}

class FamilyChatLauncherCard extends HTMLElement {
  private _config: LauncherConfig = { type: "custom:family-chat-launcher" };
  private _unread = 0;
  /** Set by Home Assistant in edit mode and in the card picker. */
  public preview = false;
  public editMode = false;

  setConfig(config: LauncherConfig): void {
    this._config = config;
    this._render();
  }

  set hass(hass: HassLike) {
    const userId = hass.user?.id;
    let unread = 0;
    if (userId) {
      for (const [entityId, state] of Object.entries(hass.states)) {
        if (entityId.startsWith("sensor.family_chat_") && state.attributes.user_id === userId) {
          unread = Number(state.state) || 0;
          break;
        }
      }
    }
    if (unread !== this._unread) {
      this._unread = unread;
      this._render();
    }
  }

  getCardSize(): number {
    return 1;
  }

  static getStubConfig(): LauncherConfig {
    return { type: "custom:family-chat-launcher" };
  }

  connectedCallback(): void {
    this._render();
    // Let Home Assistant set preview/edit flags before deciding.
    window.setTimeout(() => this._maybeOpen(), 0);
  }

  private _maybeOpen(): void {
    const mode = autoOpenMode(this._config);
    if (!this.isConnected || mode === false) return;
    if (this.preview || this.editMode || isEditing()) return;
    if (window.location.pathname.startsWith(PANEL_PATH)) return;
    if (mode === "once") {
      try {
        if (window.sessionStorage.getItem(SESSION_KEY)) return;
        window.sessionStorage.setItem(SESSION_KEY, "1");
      } catch {
        // Without session storage we cannot tell a fresh start; stay put.
        return;
      }
    }
    openChat(true);
  }

  private _render(): void {
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
    const root = this.shadowRoot as ShadowRoot;
    const label = this._config.name ?? "Family Chat";
    root.innerHTML = `
      <style>
        button {
          display: flex; align-items: center; gap: 12px; width: 100%;
          padding: 16px; border: none; border-radius: var(--ha-card-border-radius, 12px);
          background: var(--ha-card-background, var(--card-background-color, #fff));
          color: var(--primary-text-color); font: inherit; font-size: 16px; cursor: pointer;
          box-shadow: var(--ha-card-box-shadow, none);
        }
        ha-icon { color: var(--primary-color); }
        .label { flex: 1; text-align: left; }
        .badge {
          min-width: 22px; height: 22px; padding: 0 7px; border-radius: 11px;
          background: var(--error-color, #db4437); color: #fff; font-size: 13px; font-weight: 700;
          display: inline-flex; align-items: center; justify-content: center;
        }
      </style>
      <button><ha-icon icon="mdi:forum"></ha-icon><span class="label"></span></button>`;
    (root.querySelector(".label") as HTMLElement).textContent = label;
    const button = root.querySelector("button") as HTMLElement;
    if (this._unread > 0) {
      const badge = document.createElement("span");
      badge.className = "badge";
      badge.textContent = String(this._unread);
      button.appendChild(badge);
    }
    button.onclick = () => openChat(false);
  }
}

if (!customElements.get("family-chat-launcher")) {
  customElements.define("family-chat-launcher", FamilyChatLauncherCard);
  const w = window as unknown as { customCards?: unknown[] };
  w.customCards = w.customCards ?? [];
  w.customCards.push({
    type: "family-chat-launcher",
    name: "Family Chat launcher",
    description: "Opens Family Chat once when the app starts, then works as a button with the unread count.",
  });
}
