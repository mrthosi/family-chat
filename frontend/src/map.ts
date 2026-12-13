import { LitElement, css, html, unsafeCSS, type PropertyValues } from "lit";
import L from "leaflet";
import leafletCss from "leaflet/dist/leaflet.css?inline";

export interface MapPerson {
  user_id: string;
  name: string;
  lat: number;
  lon: number;
  accuracy?: number;
  /** Avatar: a picture URL, or initials on a colour. */
  picture?: string | null;
  initials: string;
  color: string;
  label: string;
}

export interface MapZone {
  id: string;
  name: string;
  lat: number;
  lon: number;
  radius: number;
  passive: boolean;
}

export interface MapPin {
  lat: number;
  lon: number;
  label: string;
}

// OpenStreetMap tiles through Home Assistant's own tile proxy (core `map_tiles`),
// as the HA map card uses since CARTO started asking for an API key. The proxy
// wants a rotating access token; without one (older core) the tiles come
// straight from OpenStreetMap.
const PROXY_TILES = "/api/map_tiles/raster/{z}/{x}/{y}.png?token={token}";
const OSM_TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
// Core rotates every 30 minutes and keeps the previous token valid.
const TOKEN_REFRESH_MS = 20 * 60 * 1000;
const RETRY_THROTTLE_MS = 30 * 1000;

export type TokenProvider = () => Promise<string | undefined>;

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/** A Leaflet map with people as avatar markers, zones as circles and an optional pin. */
export class FamilyChatMap extends LitElement {
  static properties = {
    people: { attribute: false },
    zones: { attribute: false },
    pin: { attribute: false },
    focusUser: { attribute: false },
    dark: { type: Boolean, reflect: true },
    tokenProvider: { attribute: false },
  };

  people: MapPerson[] = [];
  zones: MapZone[] = [];
  pin: MapPin | null = null;
  /** user_id to centre on; otherwise the pin, otherwise everyone. */
  focusUser: string | null = null;
  dark = false;
  tokenProvider: TokenProvider | null = null;

  private _map?: L.Map;
  private _tiles?: L.TileLayer;
  private _token?: string;
  private _refreshTimer?: number;
  private _lastRetry = 0;
  private _layer = L.layerGroup();
  private _markers = new Map<string, L.Marker>();
  private _fitted = false;
  private _resize = new ResizeObserver(() => this._map?.invalidateSize());

  static styles = [
    unsafeCSS(leafletCss),
    css`
      :host {
        display: block;
        position: relative;
      }
      .map {
        position: absolute;
        inset: 0;
      }
      /* OSM has no dark tiles: darken them like the Home Assistant map does. */
      :host([dark]) .leaflet-tile-pane {
        filter: invert(0.9) hue-rotate(170deg) brightness(1.5) contrast(1.2) saturate(0.3);
      }
      :host([dark]) .leaflet-container {
        background: #333;
      }
      .fc-avatar {
        width: 40px;
        height: 40px;
        border-radius: 50%;
        border: 3px solid #fff;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
        background-size: cover;
        background-position: center;
        color: #fff;
        font: 600 15px/34px system-ui, sans-serif;
        text-align: center;
        box-sizing: border-box;
      }
      .fc-pin {
        font-size: 32px;
        line-height: 32px;
        text-align: center;
        filter: drop-shadow(0 2px 2px rgba(0, 0, 0, 0.35));
      }
      .leaflet-tooltip {
        font: 13px/1.3 system-ui, sans-serif;
      }
    `,
  ];

  protected render() {
    return html`<div class="map"></div>`;
  }

  protected firstUpdated(): void {
    const el = this.renderRoot.querySelector(".map") as HTMLElement;
    this._map = L.map(el, { zoomControl: true, attributionControl: true }).setView([47.5, 19.05], 7);
    this._layer.addTo(this._map);
    this._resize.observe(el);
    void this._addTiles();
  }

  private async _fetchToken(): Promise<string | undefined> {
    return this.tokenProvider ? await this.tokenProvider() : undefined;
  }

  private async _addTiles(): Promise<void> {
    this._token = await this._fetchToken();
    const map = this._map;
    if (!map) return;
    const proxied = this._token !== undefined;
    this._tiles = L.tileLayer(proxied ? PROXY_TILES : OSM_TILES, {
      attribution: ATTRIBUTION,
      maxZoom: 20,
      maxNativeZoom: 19,
      token: this._token ?? "",
    } as L.TileLayerOptions).addTo(map);
    if (!proxied) return;
    // A refused tile means a stale token: fetch a new one and redraw.
    this._tiles.on("tileerror", () => {
      if (Date.now() - this._lastRetry < RETRY_THROTTLE_MS) return;
      this._lastRetry = Date.now();
      void this._refreshToken(true);
    });
    this._refreshTimer = window.setInterval(() => void this._refreshToken(false), TOKEN_REFRESH_MS);
  }

  private async _refreshToken(redraw: boolean): Promise<void> {
    const token = await this._fetchToken();
    if (!token || !this._tiles) return;
    const changed = token !== this._token;
    this._token = token;
    (this._tiles.options as L.TileLayerOptions & { token: string }).token = token;
    if (redraw && changed) this._tiles.redraw();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this._resize.disconnect();
    window.clearInterval(this._refreshTimer);
    this._map?.remove();
    this._map = undefined;
  }

  protected updated(changed: PropertyValues): void {
    const map = this._map;
    if (!map) return;
    if (changed.has("people") || changed.has("zones") || changed.has("pin")) this._draw();
    if (changed.has("focusUser") || changed.has("pin")) this._fitted = false;
    if (!this._fitted && (this.people.length || this.pin || this.zones.length)) {
      this._fit();
      this._fitted = true;
    }
  }

  private _draw(): void {
    this._layer.clearLayers();
    this._markers.clear();
    for (const zone of this.zones) {
      if (zone.passive || !zone.radius) continue;
      L.circle([zone.lat, zone.lon], {
        radius: zone.radius,
        color: "#ff9800",
        weight: 1,
        fillOpacity: 0.12,
        interactive: false,
      }).addTo(this._layer);
    }
    for (const person of this.people) {
      const style = person.picture
        ? `background-image:url('${encodeURI(person.picture)}')`
        : `background:${person.color}`;
      const icon = L.divIcon({
        className: "",
        html: `<div class="fc-avatar" style="${style}">${person.picture ? "" : escapeHtml(person.initials)}</div>`,
        iconSize: [40, 40],
        iconAnchor: [20, 20],
      });
      const marker = L.marker([person.lat, person.lon], { icon, title: person.name })
        .bindTooltip(`<b>${escapeHtml(person.name)}</b><br>${escapeHtml(person.label)}`, {
          direction: "top",
          offset: [0, -22],
        })
        .on("click", () =>
          this.dispatchEvent(new CustomEvent("person-click", { detail: person.user_id, bubbles: true, composed: true })),
        )
        .addTo(this._layer);
      this._markers.set(person.user_id, marker);
    }
    if (this.pin) {
      L.marker([this.pin.lat, this.pin.lon], {
        icon: L.divIcon({ className: "", html: '<div class="fc-pin">📍</div>', iconSize: [32, 32], iconAnchor: [16, 30] }),
        zIndexOffset: 1000,
      })
        .bindTooltip(escapeHtml(this.pin.label), { direction: "top", offset: [0, -28], permanent: true })
        .addTo(this._layer);
    }
  }

  private _fit(): void {
    const map = this._map!;
    const focused = this.focusUser ? this.people.find((p) => p.user_id === this.focusUser) : undefined;
    if (focused) {
      map.setView([focused.lat, focused.lon], 15);
      this._markers.get(focused.user_id)?.openTooltip();
      return;
    }
    if (this.pin) {
      map.setView([this.pin.lat, this.pin.lon], 16);
      return;
    }
    const points: L.LatLngExpression[] = this.people.map((p) => [p.lat, p.lon]);
    if (!points.length) for (const z of this.zones) points.push([z.lat, z.lon]);
    if (points.length === 1) map.setView(points[0], 14);
    else if (points.length) map.fitBounds(L.latLngBounds(points), { padding: [48, 48], maxZoom: 15 });
  }
}

if (!customElements.get("family-chat-map")) customElements.define("family-chat-map", FamilyChatMap);
