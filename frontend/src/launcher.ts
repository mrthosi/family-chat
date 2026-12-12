/**
 * A tiny Lovelace card that jumps to the Family Chat panel.
 *
 * Home Assistant only offers dashboards as a user's default screen, not custom
 * panels. Put this card on a dashboard and make that dashboard your default:
 * opening the app then lands in the chat. While the dashboard is being edited
 * (or the card is shown as a preview) it only renders a button.
 */

const PANEL_PATH = "/family-chat";

interface LauncherConfig {
  type: string;
  /** Set to false to show only the button. */
  auto_open?: boolean;
  name?: string;
}

function openChat(replace: boolean): void {
  if (replace) window.history.replaceState(null, "", PANEL_PATH);
  else window.history.pushState(null, "", PANEL_PATH);
  window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace } }));
}

function isEditing(): boolean {
  return new URLSearchParams(window.location.search).has("edit");
}

class FamilyChatLauncherCard extends HTMLElement {
  private _config: LauncherConfig = { type: "custom:family-chat-launcher" };
  /** Set by Home Assistant in edit mode and in the card picker. */
  public preview = false;
  public editMode = false;

  setConfig(config: LauncherConfig): void {
    this._config = config;
    this._render();
  }

  set hass(_hass: unknown) {
    // Not needed; the card only navigates.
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
    window.setTimeout(() => {
      if (!this.isConnected || this._config.auto_open === false) return;
      if (this.preview || this.editMode || isEditing()) return;
      if (window.location.pathname.startsWith(PANEL_PATH)) return;
      openChat(true);
    }, 0);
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
      </style>
      <button><ha-icon icon="mdi:forum"></ha-icon><span></span></button>`;
    (root.querySelector("span") as HTMLElement).textContent = label;
    (root.querySelector("button") as HTMLElement).onclick = () => openChat(false);
  }
}

if (!customElements.get("family-chat-launcher")) {
  customElements.define("family-chat-launcher", FamilyChatLauncherCard);
  const w = window as unknown as { customCards?: unknown[] };
  w.customCards = w.customCards ?? [];
  w.customCards.push({
    type: "family-chat-launcher",
    name: "Family Chat launcher",
    description: "Opens Family Chat. Make this dashboard your default to start the app in the chat.",
  });
}
