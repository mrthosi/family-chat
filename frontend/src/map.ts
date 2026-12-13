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

// The same tiles as the Home Assistant map card (OpenStreetMap data, CARTO style).
const TILES_LIGHT = "https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
const TILES_DARK = "https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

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
    dark: { type: Boolean },
  };

  people: MapPerson[] = [];
  zones: MapZone[] = [];
  pin: MapPin | null = null;
  /** user_id to centre on; otherwise the pin, otherwise everyone. */
  focusUser: string | null = null;
  dark = false;

  private _map?: L.Map;
  private _tiles?: L.TileLayer;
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
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this._resize.disconnect();
    this._map?.remove();
    this._map = undefined;
  }

  protected updated(changed: PropertyValues): void {
    const map = this._map;
    if (!map) return;
    if (changed.has("dark") || !this._tiles) {
      this._tiles?.remove();
      this._tiles = L.tileLayer(this.dark ? TILES_DARK : TILES_LIGHT, {
        attribution: ATTRIBUTION,
        maxZoom: 19,
        subdomains: "abcd",
      }).addTo(map);
    }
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
