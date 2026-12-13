const r = "/family-chat", s = "family-chat-launcher-opened";
function c(e) {
  e ? window.history.replaceState(null, "", r) : window.history.pushState(null, "", r), window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: e } }));
}
function d() {
  return new URLSearchParams(window.location.search).has("edit");
}
function h(e) {
  const t = e.auto_open;
  return t === !1 || t === "false" ? !1 : t === "always" ? "always" : "once";
}
class l extends HTMLElement {
  constructor() {
    super(...arguments), this._config = { type: "custom:family-chat-launcher" }, this._unread = 0, this.preview = !1, this.editMode = !1;
  }
  setConfig(t) {
    this._config = t, this._render();
  }
  set hass(t) {
    const o = t.user?.id;
    let n = 0;
    if (o) {
      for (const [a, i] of Object.entries(t.states))
        if (a.startsWith("sensor.family_chat_") && i.attributes.user_id === o) {
          n = Number(i.state) || 0;
          break;
        }
    }
    n !== this._unread && (this._unread = n, this._render());
  }
  getCardSize() {
    return 1;
  }
  static getStubConfig() {
    return { type: "custom:family-chat-launcher" };
  }
  connectedCallback() {
    this._render(), window.setTimeout(() => this._maybeOpen(), 0);
  }
  _maybeOpen() {
    const t = h(this._config);
    if (!(!this.isConnected || t === !1) && !(this.preview || this.editMode || d()) && !window.location.pathname.startsWith(r)) {
      if (t === "once")
        try {
          if (window.sessionStorage.getItem(s)) return;
          window.sessionStorage.setItem(s, "1");
        } catch {
          return;
        }
      c(!0);
    }
  }
  _render() {
    this.shadowRoot || this.attachShadow({ mode: "open" });
    const t = this.shadowRoot, o = this._config.name ?? "Family Chat";
    t.innerHTML = `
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
      <button><ha-icon icon="mdi:forum"></ha-icon><span class="label"></span></button>`, t.querySelector(".label").textContent = o;
    const n = t.querySelector("button");
    if (this._unread > 0) {
      const a = document.createElement("span");
      a.className = "badge", a.textContent = String(this._unread), n.appendChild(a);
    }
    n.onclick = () => c(!1);
  }
}
if (!customElements.get("family-chat-launcher")) {
  customElements.define("family-chat-launcher", l);
  const e = window;
  e.customCards = e.customCards ?? [], e.customCards.push({
    type: "family-chat-launcher",
    name: "Family Chat launcher",
    description: "Opens Family Chat once when the app starts, then works as a button with the unread count."
  });
}
