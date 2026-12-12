const a = "/family-chat";
function o(t) {
  t ? window.history.replaceState(null, "", a) : window.history.pushState(null, "", a), window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: t } }));
}
function i() {
  return new URLSearchParams(window.location.search).has("edit");
}
class r extends HTMLElement {
  constructor() {
    super(...arguments), this._config = { type: "custom:family-chat-launcher" }, this.preview = !1, this.editMode = !1;
  }
  setConfig(e) {
    this._config = e, this._render();
  }
  set hass(e) {
  }
  getCardSize() {
    return 1;
  }
  static getStubConfig() {
    return { type: "custom:family-chat-launcher" };
  }
  connectedCallback() {
    this._render(), window.setTimeout(() => {
      !this.isConnected || this._config.auto_open === !1 || this.preview || this.editMode || i() || window.location.pathname.startsWith(a) || o(!0);
    }, 0);
  }
  _render() {
    this.shadowRoot || this.attachShadow({ mode: "open" });
    const e = this.shadowRoot, n = this._config.name ?? "Family Chat";
    e.innerHTML = `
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
      <button><ha-icon icon="mdi:forum"></ha-icon><span></span></button>`, e.querySelector("span").textContent = n, e.querySelector("button").onclick = () => o(!1);
  }
}
if (!customElements.get("family-chat-launcher")) {
  customElements.define("family-chat-launcher", r);
  const t = window;
  t.customCards = t.customCards ?? [], t.customCards.push({
    type: "family-chat-launcher",
    name: "Family Chat launcher",
    description: "Opens Family Chat. Make this dashboard your default to start the app in the chat."
  });
}
