/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const O = globalThis, J = O.ShadowRoot && (O.ShadyCSS === void 0 || O.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, X = Symbol(), nt = /* @__PURE__ */ new WeakMap();
let At = class {
  constructor(t, e, i) {
    if (this._$cssResult$ = !0, i !== X) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = t, this.t = e;
  }
  get styleSheet() {
    let t = this.o;
    const e = this.t;
    if (J && t === void 0) {
      const i = e !== void 0 && e.length === 1;
      i && (t = nt.get(e)), t === void 0 && ((this.o = t = new CSSStyleSheet()).replaceSync(this.cssText), i && nt.set(e, t));
    }
    return t;
  }
  toString() {
    return this.cssText;
  }
};
const Ot = (n) => new At(typeof n == "string" ? n : n + "", void 0, X), Mt = (n, ...t) => {
  const e = n.length === 1 ? n[0] : t.reduce((i, s, r) => i + ((a) => {
    if (a._$cssResult$ === !0) return a.cssText;
    if (typeof a == "number") return a;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + a + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(s) + n[r + 1], n[0]);
  return new At(e, n, X);
}, jt = (n, t) => {
  if (J) n.adoptedStyleSheets = t.map((e) => e instanceof CSSStyleSheet ? e : e.styleSheet);
  else for (const e of t) {
    const i = document.createElement("style"), s = O.litNonce;
    s !== void 0 && i.setAttribute("nonce", s), i.textContent = e.cssText, n.appendChild(i);
  }
}, rt = J ? (n) => n : (n) => n instanceof CSSStyleSheet ? ((t) => {
  let e = "";
  for (const i of t.cssRules) e += i.cssText;
  return Ot(e);
})(n) : n;
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { is: Nt, defineProperty: qt, getOwnPropertyDescriptor: It, getOwnPropertyNames: Bt, getOwnPropertySymbols: Ft, getPrototypeOf: Gt } = Object, q = globalThis, at = q.trustedTypes, Kt = at ? at.emptyScript : "", Zt = q.reactiveElementPolyfillSupport, L = (n, t) => n, Z = { toAttribute(n, t) {
  switch (t) {
    case Boolean:
      n = n ? Kt : null;
      break;
    case Object:
    case Array:
      n = n == null ? n : JSON.stringify(n);
  }
  return n;
}, fromAttribute(n, t) {
  let e = n;
  switch (t) {
    case Boolean:
      e = n !== null;
      break;
    case Number:
      e = n === null ? null : Number(n);
      break;
    case Object:
    case Array:
      try {
        e = JSON.parse(n);
      } catch {
        e = null;
      }
  }
  return e;
} }, Ct = (n, t) => !Nt(n, t), ot = { attribute: !0, type: String, converter: Z, reflect: !1, useDefault: !1, hasChanged: Ct };
Symbol.metadata ??= Symbol("metadata"), q.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let A = class extends HTMLElement {
  static addInitializer(t) {
    this._$Ei(), (this.l ??= []).push(t);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(t, e = ot) {
    if (e.state && (e.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(t) && ((e = Object.create(e)).wrapped = !0), this.elementProperties.set(t, e), !e.noAccessor) {
      const i = Symbol(), s = this.getPropertyDescriptor(t, i, e);
      s !== void 0 && qt(this.prototype, t, s);
    }
  }
  static getPropertyDescriptor(t, e, i) {
    const { get: s, set: r } = It(this.prototype, t) ?? { get() {
      return this[e];
    }, set(a) {
      this[e] = a;
    } };
    return { get: s, set(a) {
      const h = s?.call(this);
      r?.call(this, a), this.requestUpdate(t, h, i);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(t) {
    return this.elementProperties.get(t) ?? ot;
  }
  static _$Ei() {
    if (this.hasOwnProperty(L("elementProperties"))) return;
    const t = Gt(this);
    t.finalize(), t.l !== void 0 && (this.l = [...t.l]), this.elementProperties = new Map(t.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(L("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(L("properties"))) {
      const e = this.properties, i = [...Bt(e), ...Ft(e)];
      for (const s of i) this.createProperty(s, e[s]);
    }
    const t = this[Symbol.metadata];
    if (t !== null) {
      const e = litPropertyMetadata.get(t);
      if (e !== void 0) for (const [i, s] of e) this.elementProperties.set(i, s);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [e, i] of this.elementProperties) {
      const s = this._$Eu(e, i);
      s !== void 0 && this._$Eh.set(s, e);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(t) {
    const e = [];
    if (Array.isArray(t)) {
      const i = new Set(t.flat(1 / 0).reverse());
      for (const s of i) e.unshift(rt(s));
    } else t !== void 0 && e.push(rt(t));
    return e;
  }
  static _$Eu(t, e) {
    const i = e.attribute;
    return i === !1 ? void 0 : typeof i == "string" ? i : typeof t == "string" ? t.toLowerCase() : void 0;
  }
  constructor() {
    super(), this._$Ep = void 0, this.isUpdatePending = !1, this.hasUpdated = !1, this._$Em = null, this._$Ev();
  }
  _$Ev() {
    this._$ES = new Promise((t) => this.enableUpdating = t), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((t) => t(this));
  }
  addController(t) {
    (this._$EO ??= /* @__PURE__ */ new Set()).add(t), this.renderRoot !== void 0 && this.isConnected && t.hostConnected?.();
  }
  removeController(t) {
    this._$EO?.delete(t);
  }
  _$E_() {
    const t = /* @__PURE__ */ new Map(), e = this.constructor.elementProperties;
    for (const i of e.keys()) this.hasOwnProperty(i) && (t.set(i, this[i]), delete this[i]);
    t.size > 0 && (this._$Ep = t);
  }
  createRenderRoot() {
    const t = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return jt(t, this.constructor.elementStyles), t;
  }
  connectedCallback() {
    this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((t) => t.hostConnected?.());
  }
  enableUpdating(t) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((t) => t.hostDisconnected?.());
  }
  attributeChangedCallback(t, e, i) {
    this._$AK(t, i);
  }
  _$ET(t, e) {
    const i = this.constructor.elementProperties.get(t), s = this.constructor._$Eu(t, i);
    if (s !== void 0 && i.reflect === !0) {
      const r = (i.converter?.toAttribute !== void 0 ? i.converter : Z).toAttribute(e, i.type);
      this._$Em = t, r == null ? this.removeAttribute(s) : this.setAttribute(s, r), this._$Em = null;
    }
  }
  _$AK(t, e) {
    const i = this.constructor, s = i._$Eh.get(t);
    if (s !== void 0 && this._$Em !== s) {
      const r = i.getPropertyOptions(s), a = typeof r.converter == "function" ? { fromAttribute: r.converter } : r.converter?.fromAttribute !== void 0 ? r.converter : Z;
      this._$Em = s;
      const h = a.fromAttribute(e, r.type);
      this[s] = h ?? this._$Ej?.get(s) ?? h, this._$Em = null;
    }
  }
  requestUpdate(t, e, i, s = !1, r) {
    if (t !== void 0) {
      const a = this.constructor;
      if (s === !1 && (r = this[t]), i ??= a.getPropertyOptions(t), !((i.hasChanged ?? Ct)(r, e) || i.useDefault && i.reflect && r === this._$Ej?.get(t) && !this.hasAttribute(a._$Eu(t, i)))) return;
      this.C(t, e, i);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(t, e, { useDefault: i, reflect: s, wrapped: r }, a) {
    i && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(t) && (this._$Ej.set(t, a ?? e ?? this[t]), r !== !0 || a !== void 0) || (this._$AL.has(t) || (this.hasUpdated || i || (e = void 0), this._$AL.set(t, e)), s === !0 && this._$Em !== t && (this._$Eq ??= /* @__PURE__ */ new Set()).add(t));
  }
  async _$EP() {
    this.isUpdatePending = !0;
    try {
      await this._$ES;
    } catch (e) {
      Promise.reject(e);
    }
    const t = this.scheduleUpdate();
    return t != null && await t, !this.isUpdatePending;
  }
  scheduleUpdate() {
    return this.performUpdate();
  }
  performUpdate() {
    if (!this.isUpdatePending) return;
    if (!this.hasUpdated) {
      if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
        for (const [s, r] of this._$Ep) this[s] = r;
        this._$Ep = void 0;
      }
      const i = this.constructor.elementProperties;
      if (i.size > 0) for (const [s, r] of i) {
        const { wrapped: a } = r, h = this[s];
        a !== !0 || this._$AL.has(s) || h === void 0 || this.C(s, void 0, r, h);
      }
    }
    let t = !1;
    const e = this._$AL;
    try {
      t = this.shouldUpdate(e), t ? (this.willUpdate(e), this._$EO?.forEach((i) => i.hostUpdate?.()), this.update(e)) : this._$EM();
    } catch (i) {
      throw t = !1, this._$EM(), i;
    }
    t && this._$AE(e);
  }
  willUpdate(t) {
  }
  _$AE(t) {
    this._$EO?.forEach((e) => e.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(t)), this.updated(t);
  }
  _$EM() {
    this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = !1;
  }
  get updateComplete() {
    return this.getUpdateComplete();
  }
  getUpdateComplete() {
    return this._$ES;
  }
  shouldUpdate(t) {
    return !0;
  }
  update(t) {
    this._$Eq &&= this._$Eq.forEach((e) => this._$ET(e, this[e])), this._$EM();
  }
  updated(t) {
  }
  firstUpdated(t) {
  }
};
A.elementStyles = [], A.shadowRootOptions = { mode: "open" }, A[L("elementProperties")] = /* @__PURE__ */ new Map(), A[L("finalized")] = /* @__PURE__ */ new Map(), Zt?.({ ReactiveElement: A }), (q.reactiveElementVersions ??= []).push("2.1.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const tt = globalThis, ht = (n) => n, j = tt.trustedTypes, lt = j ? j.createPolicy("lit-html", { createHTML: (n) => n }) : void 0, Tt = "$lit$", v = `lit$${Math.random().toFixed(9).slice(2)}$`, Et = "?" + v, Wt = `<${Et}>`, k = document, R = () => k.createComment(""), P = (n) => n === null || typeof n != "object" && typeof n != "function", et = Array.isArray, Qt = (n) => et(n) || typeof n?.[Symbol.iterator] == "function", F = `[ 	
\f\r]`, E = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, ct = /-->/g, dt = />/g, $ = RegExp(`>|${F}(?:([^\\s"'>=/]+)(${F}*=${F}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), pt = /'/g, _t = /"/g, zt = /^(?:script|style|textarea|title)$/i, Lt = (n) => (t, ...e) => ({ _$litType$: n, strings: t, values: e }), o = Lt(1), Yt = Lt(2), S = Symbol.for("lit-noChange"), c = Symbol.for("lit-nothing"), ut = /* @__PURE__ */ new WeakMap(), y = k.createTreeWalker(k, 129);
function Ht(n, t) {
  if (!et(n) || !n.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return lt !== void 0 ? lt.createHTML(t) : t;
}
const Jt = (n, t) => {
  const e = n.length - 1, i = [];
  let s, r = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", a = E;
  for (let h = 0; h < e; h++) {
    const l = n[h];
    let _, p, d = -1, u = 0;
    for (; u < l.length && (a.lastIndex = u, p = a.exec(l), p !== null); ) u = a.lastIndex, a === E ? p[1] === "!--" ? a = ct : p[1] !== void 0 ? a = dt : p[2] !== void 0 ? (zt.test(p[2]) && (s = RegExp("</" + p[2], "g")), a = $) : p[3] !== void 0 && (a = $) : a === $ ? p[0] === ">" ? (a = s ?? E, d = -1) : p[1] === void 0 ? d = -2 : (d = a.lastIndex - p[2].length, _ = p[1], a = p[3] === void 0 ? $ : p[3] === '"' ? _t : pt) : a === _t || a === pt ? a = $ : a === ct || a === dt ? a = E : (a = $, s = void 0);
    const f = a === $ && n[h + 1].startsWith("/>") ? " " : "";
    r += a === E ? l + Wt : d >= 0 ? (i.push(_), l.slice(0, d) + Tt + l.slice(d) + v + f) : l + v + (d === -2 ? h : f);
  }
  return [Ht(n, r + (n[e] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), i];
};
class U {
  constructor({ strings: t, _$litType$: e }, i) {
    let s;
    this.parts = [];
    let r = 0, a = 0;
    const h = t.length - 1, l = this.parts, [_, p] = Jt(t, e);
    if (this.el = U.createElement(_, i), y.currentNode = this.el.content, e === 2 || e === 3) {
      const d = this.el.content.firstChild;
      d.replaceWith(...d.childNodes);
    }
    for (; (s = y.nextNode()) !== null && l.length < h; ) {
      if (s.nodeType === 1) {
        if (s.hasAttributes()) for (const d of s.getAttributeNames()) if (d.endsWith(Tt)) {
          const u = p[a++], f = s.getAttribute(d).split(v), m = /([.?@])?(.*)/.exec(u);
          l.push({ type: 1, index: r, name: m[2], strings: f, ctor: m[1] === "." ? te : m[1] === "?" ? ee : m[1] === "@" ? ie : I }), s.removeAttribute(d);
        } else d.startsWith(v) && (l.push({ type: 6, index: r }), s.removeAttribute(d));
        if (zt.test(s.tagName)) {
          const d = s.textContent.split(v), u = d.length - 1;
          if (u > 0) {
            s.textContent = j ? j.emptyScript : "";
            for (let f = 0; f < u; f++) s.append(d[f], R()), y.nextNode(), l.push({ type: 2, index: ++r });
            s.append(d[u], R());
          }
        }
      } else if (s.nodeType === 8) if (s.data === Et) l.push({ type: 2, index: r });
      else {
        let d = -1;
        for (; (d = s.data.indexOf(v, d + 1)) !== -1; ) l.push({ type: 7, index: r }), d += v.length - 1;
      }
      r++;
    }
  }
  static createElement(t, e) {
    const i = k.createElement("template");
    return i.innerHTML = t, i;
  }
}
function C(n, t, e = n, i) {
  if (t === S) return t;
  let s = i !== void 0 ? e._$Co?.[i] : e._$Cl;
  const r = P(t) ? void 0 : t._$litDirective$;
  return s?.constructor !== r && (s?._$AO?.(!1), r === void 0 ? s = void 0 : (s = new r(n), s._$AT(n, e, i)), i !== void 0 ? (e._$Co ??= [])[i] = s : e._$Cl = s), s !== void 0 && (t = C(n, s._$AS(n, t.values), s, i)), t;
}
class Xt {
  constructor(t, e) {
    this._$AV = [], this._$AN = void 0, this._$AD = t, this._$AM = e;
  }
  get parentNode() {
    return this._$AM.parentNode;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  u(t) {
    const { el: { content: e }, parts: i } = this._$AD, s = (t?.creationScope ?? k).importNode(e, !0);
    y.currentNode = s;
    let r = y.nextNode(), a = 0, h = 0, l = i[0];
    for (; l !== void 0; ) {
      if (a === l.index) {
        let _;
        l.type === 2 ? _ = new T(r, r.nextSibling, this, t) : l.type === 1 ? _ = new l.ctor(r, l.name, l.strings, this, t) : l.type === 6 && (_ = new se(r, this, t)), this._$AV.push(_), l = i[++h];
      }
      a !== l?.index && (r = y.nextNode(), a++);
    }
    return y.currentNode = k, s;
  }
  p(t) {
    let e = 0;
    for (const i of this._$AV) i !== void 0 && (i.strings !== void 0 ? (i._$AI(t, i, e), e += i.strings.length - 2) : i._$AI(t[e])), e++;
  }
}
class T {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(t, e, i, s) {
    this.type = 2, this._$AH = c, this._$AN = void 0, this._$AA = t, this._$AB = e, this._$AM = i, this.options = s, this._$Cv = s?.isConnected ?? !0;
  }
  get parentNode() {
    let t = this._$AA.parentNode;
    const e = this._$AM;
    return e !== void 0 && t?.nodeType === 11 && (t = e.parentNode), t;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(t, e = this) {
    t = C(this, t, e), P(t) ? t === c || t == null || t === "" ? (this._$AH !== c && this._$AR(), this._$AH = c) : t !== this._$AH && t !== S && this._(t) : t._$litType$ !== void 0 ? this.$(t) : t.nodeType !== void 0 ? this.T(t) : Qt(t) ? this.k(t) : this._(t);
  }
  O(t) {
    return this._$AA.parentNode.insertBefore(t, this._$AB);
  }
  T(t) {
    this._$AH !== t && (this._$AR(), this._$AH = this.O(t));
  }
  _(t) {
    this._$AH !== c && P(this._$AH) ? this._$AA.nextSibling.data = t : this.T(k.createTextNode(t)), this._$AH = t;
  }
  $(t) {
    const { values: e, _$litType$: i } = t, s = typeof i == "number" ? this._$AC(t) : (i.el === void 0 && (i.el = U.createElement(Ht(i.h, i.h[0]), this.options)), i);
    if (this._$AH?._$AD === s) this._$AH.p(e);
    else {
      const r = new Xt(s, this), a = r.u(this.options);
      r.p(e), this.T(a), this._$AH = r;
    }
  }
  _$AC(t) {
    let e = ut.get(t.strings);
    return e === void 0 && ut.set(t.strings, e = new U(t)), e;
  }
  k(t) {
    et(this._$AH) || (this._$AH = [], this._$AR());
    const e = this._$AH;
    let i, s = 0;
    for (const r of t) s === e.length ? e.push(i = new T(this.O(R()), this.O(R()), this, this.options)) : i = e[s], i._$AI(r), s++;
    s < e.length && (this._$AR(i && i._$AB.nextSibling, s), e.length = s);
  }
  _$AR(t = this._$AA.nextSibling, e) {
    for (this._$AP?.(!1, !0, e); t !== this._$AB; ) {
      const i = ht(t).nextSibling;
      ht(t).remove(), t = i;
    }
  }
  setConnected(t) {
    this._$AM === void 0 && (this._$Cv = t, this._$AP?.(t));
  }
}
class I {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(t, e, i, s, r) {
    this.type = 1, this._$AH = c, this._$AN = void 0, this.element = t, this.name = e, this._$AM = s, this.options = r, i.length > 2 || i[0] !== "" || i[1] !== "" ? (this._$AH = Array(i.length - 1).fill(new String()), this.strings = i) : this._$AH = c;
  }
  _$AI(t, e = this, i, s) {
    const r = this.strings;
    let a = !1;
    if (r === void 0) t = C(this, t, e, 0), a = !P(t) || t !== this._$AH && t !== S, a && (this._$AH = t);
    else {
      const h = t;
      let l, _;
      for (t = r[0], l = 0; l < r.length - 1; l++) _ = C(this, h[i + l], e, l), _ === S && (_ = this._$AH[l]), a ||= !P(_) || _ !== this._$AH[l], _ === c ? t = c : t !== c && (t += (_ ?? "") + r[l + 1]), this._$AH[l] = _;
    }
    a && !s && this.j(t);
  }
  j(t) {
    t === c ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, t ?? "");
  }
}
class te extends I {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(t) {
    this.element[this.name] = t === c ? void 0 : t;
  }
}
class ee extends I {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(t) {
    this.element.toggleAttribute(this.name, !!t && t !== c);
  }
}
class ie extends I {
  constructor(t, e, i, s, r) {
    super(t, e, i, s, r), this.type = 5;
  }
  _$AI(t, e = this) {
    if ((t = C(this, t, e, 0) ?? c) === S) return;
    const i = this._$AH, s = t === c && i !== c || t.capture !== i.capture || t.once !== i.once || t.passive !== i.passive, r = t !== c && (i === c || s);
    s && this.element.removeEventListener(this.name, this, i), r && this.element.addEventListener(this.name, this, t), this._$AH = t;
  }
  handleEvent(t) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, t) : this._$AH.handleEvent(t);
  }
}
class se {
  constructor(t, e, i) {
    this.element = t, this.type = 6, this._$AN = void 0, this._$AM = e, this.options = i;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(t) {
    C(this, t);
  }
}
const ne = { I: T }, re = tt.litHtmlPolyfillSupport;
re?.(U, T), (tt.litHtmlVersions ??= []).push("3.3.3");
const ae = (n, t, e) => {
  const i = e?.renderBefore ?? t;
  let s = i._$litPart$;
  if (s === void 0) {
    const r = e?.renderBefore ?? null;
    i._$litPart$ = s = new T(t.insertBefore(R(), r), r, void 0, e ?? {});
  }
  return s._$AI(n), s;
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const it = globalThis;
let H = class extends A {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const t = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= t.firstChild, t;
  }
  update(t) {
    const e = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(t), this._$Do = ae(e, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(!0);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(!1);
  }
  render() {
    return S;
  }
};
H._$litElement$ = !0, H.finalized = !0, it.litElementHydrateSupport?.({ LitElement: H });
const oe = it.litElementPolyfillSupport;
oe?.({ LitElement: H });
(it.litElementVersions ??= []).push("4.2.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const he = { CHILD: 2 }, le = (n) => (...t) => ({ _$litDirective$: n, values: t });
let ce = class {
  constructor(t) {
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AT(t, e, i) {
    this._$Ct = t, this._$AM = e, this._$Ci = i;
  }
  _$AS(t, e) {
    return this.update(t, e);
  }
  update(t, e) {
    return this.render(...e);
  }
};
/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { I: de } = ne, ft = (n) => n, gt = () => document.createComment(""), z = (n, t, e) => {
  const i = n._$AA.parentNode, s = t === void 0 ? n._$AB : t._$AA;
  if (e === void 0) {
    const r = i.insertBefore(gt(), s), a = i.insertBefore(gt(), s);
    e = new de(r, a, n, n.options);
  } else {
    const r = e._$AB.nextSibling, a = e._$AM, h = a !== n;
    if (h) {
      let l;
      e._$AQ?.(n), e._$AM = n, e._$AP !== void 0 && (l = n._$AU) !== a._$AU && e._$AP(l);
    }
    if (r !== s || h) {
      let l = e._$AA;
      for (; l !== r; ) {
        const _ = ft(l).nextSibling;
        ft(i).insertBefore(l, s), l = _;
      }
    }
  }
  return e;
}, x = (n, t, e = n) => (n._$AI(t, e), n), pe = {}, _e = (n, t = pe) => n._$AH = t, ue = (n) => n._$AH, G = (n) => {
  n._$AR(), n._$AA.remove();
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const mt = (n, t, e) => {
  const i = /* @__PURE__ */ new Map();
  for (let s = t; s <= e; s++) i.set(n[s], s);
  return i;
}, fe = le(class extends ce {
  constructor(n) {
    if (super(n), n.type !== he.CHILD) throw Error("repeat() can only be used in text expressions");
  }
  dt(n, t, e) {
    let i;
    e === void 0 ? e = t : t !== void 0 && (i = t);
    const s = [], r = [];
    let a = 0;
    for (const h of n) s[a] = i ? i(h, a) : a, r[a] = e(h, a), a++;
    return { values: r, keys: s };
  }
  render(n, t, e) {
    return this.dt(n, t, e).values;
  }
  update(n, [t, e, i]) {
    const s = ue(n), { values: r, keys: a } = this.dt(t, e, i);
    if (!Array.isArray(s)) return this.ut = a, r;
    const h = this.ut ??= [], l = [];
    let _, p, d = 0, u = s.length - 1, f = 0, m = r.length - 1;
    for (; d <= u && f <= m; ) if (s[d] === null) d++;
    else if (s[u] === null) u--;
    else if (h[d] === a[f]) l[f] = x(s[d], r[f]), d++, f++;
    else if (h[u] === a[m]) l[m] = x(s[u], r[m]), u--, m--;
    else if (h[d] === a[m]) l[m] = x(s[d], r[m]), z(n, l[m + 1], s[d]), d++, m--;
    else if (h[u] === a[f]) l[f] = x(s[u], r[f]), z(n, s[d], s[u]), u--, f++;
    else if (_ === void 0 && (_ = mt(a, f, m), p = mt(h, d, u)), _.has(h[d])) if (_.has(h[u])) {
      const b = p.get(a[f]), B = b !== void 0 ? s[b] : null;
      if (B === null) {
        const st = z(n, s[d]);
        x(st, r[f]), l[f] = st;
      } else l[f] = x(B, r[f]), z(n, s[d], B), s[b] = null;
      f++;
    } else G(s[u]), u--;
    else G(s[d]), d++;
    for (; f <= m; ) {
      const b = z(n, l[m + 1]);
      x(b, r[f]), l[f++] = b;
    }
    for (; d <= u; ) {
      const b = s[d++];
      b !== null && G(b);
    }
    return this.ut = a, _e(n, l), S;
  }
});
class ge {
  constructor(t) {
    this.hass = t;
  }
  call(t, e = {}) {
    return this.hass().connection.sendMessagePromise({ type: `family_chat/${t}`, ...e });
  }
  bootstrap() {
    return this.call("bootstrap");
  }
  /** Subscribe to live updates. Resolves with the unsubscribe function. */
  subscribe(t, e) {
    return this.hass().connection.subscribeMessage(e, {
      type: "family_chat/subscribe",
      language: t
    });
  }
  /** Tell the server which conversation is visible, to suppress its pushes. */
  viewing(t) {
    return this.call("viewing", { conversation_id: t });
  }
  conversations() {
    return this.call("conversations/list");
  }
  conversation(t) {
    return this.call("conversations/get", { conversation_id: t });
  }
  messages(t, e = {}) {
    return this.call("messages/list", { conversation_id: t, ...e });
  }
  send(t, e, i, s, r = "normal") {
    return this.call("messages/send", {
      conversation_id: t,
      text: e,
      reply_to: i,
      attachment_ids: s,
      delivery: r
    });
  }
  sendShare(t, e, i) {
    return this.call("shares/send", { share_id: t, conversation_id: e, text: i });
  }
  dismissShare(t) {
    return this.call("shares/dismiss", { share_id: t });
  }
  search(t, e, i = 50) {
    return this.call("search", { query: t, conversation_id: e ?? null, limit: i });
  }
  edit(t, e, i) {
    return this.call("messages/edit", { conversation_id: t, message_id: e, text: i });
  }
  deleteMessage(t, e) {
    return this.call("messages/delete", { conversation_id: t, message_id: e });
  }
  forward(t, e, i) {
    return this.call("messages/forward", {
      conversation_id: t,
      message_id: e,
      target_id: i
    });
  }
  react(t, e, i) {
    return this.call("messages/react", { conversation_id: t, message_id: e, emoji: i });
  }
  markRead(t, e) {
    return this.call("messages/read", {
      conversation_id: t,
      ...e ? { message_id: e } : {}
    });
  }
  typing(t) {
    return this.call("typing", { conversation_id: t });
  }
  openDirect(t) {
    return this.call("direct/open", { user_id: t });
  }
  createGroup(t, e) {
    return this.call("groups/create", { name: t, members: e });
  }
  updateGroup(t, e) {
    return this.call("groups/update", { conversation_id: t, ...e });
  }
  leaveGroup(t) {
    return this.call("groups/leave", { conversation_id: t });
  }
  deleteGroup(t) {
    return this.call("groups/delete", { conversation_id: t });
  }
  hide(t, e = !0) {
    return this.call("conversations/hide", { conversation_id: t, hidden: e });
  }
  markUnread(t) {
    return this.call("messages/unread", { conversation_id: t });
  }
  mute(t, e) {
    return this.call("conversations/mute", { conversation_id: t, muted: e });
  }
  setTheme(t) {
    return this.call("prefs/set", { theme: t });
  }
  /** Share my location or not; null follows the integration default. */
  setShareLocation(t) {
    return this.call("prefs/set", { share_location: t });
  }
  /** Save the quick-send list; null restores the defaults. */
  setQuickMessages(t) {
    return this.call("prefs/set", { quick_messages: t });
  }
  /** Upload a file (and optional JPEG thumbnail) into a conversation. */
  async upload(t, e, i, s) {
    const r = new FormData();
    r.append("conversation_id", t), s.width && r.append("width", String(Math.round(s.width))), s.height && r.append("height", String(Math.round(s.height))), s.duration && r.append("duration", String(s.duration)), s.thumbnail && r.append("thumbnail", s.thumbnail, "thumb.jpg"), r.append("file", e, i);
    const a = await this.hass().fetchWithAuth("/api/family_chat/upload", { method: "POST", body: r });
    if (!a.ok) {
      let h = String(a.status);
      try {
        h = (await a.json()).error ?? h;
      } catch {
      }
      throw new Error(h);
    }
    return a.json();
  }
}
const Rt = {
  title: "Family Chat",
  family_wall: "Family wall",
  home: "Home",
  new_chat: "New chat",
  new_group: "New group",
  group_name: "Group name",
  create: "Create",
  cancel: "Cancel",
  save: "Save",
  members: "Members",
  add_members: "Add members",
  leave_group: "Leave group",
  delete_group: "Delete group",
  confirm_delete: "Delete this group and all of its messages for everyone?",
  confirm_leave: "Leave this group?",
  mute: "Mute notifications",
  unmute: "Unmute notifications",
  muted: "Muted",
  settings: "Settings",
  theme: "Theme",
  theme_classic: "Classic",
  theme_green: "Green",
  theme_midnight: "Midnight",
  message_placeholder: "Message",
  read_only: "Messages from your home. You can't reply here.",
  send: "Send",
  camera: "Camera",
  gallery: "Photos and files",
  reply: "Reply",
  copy: "Copy",
  copied: "Copied",
  replying_to: "Replying to {name}",
  you: "You",
  photo: "Photo",
  video: "Video",
  file: "File",
  deleted_message: "Message deleted",
  no_messages: "No messages yet. Say hi!",
  no_conversations: "No conversations yet.",
  typing_one: "{name} is typing…",
  typing_many: "{names} are typing…",
  seen: "Seen",
  seen_by: "Seen by {names}",
  delivered: "Delivered",
  online: "Online",
  today: "Today",
  yesterday: "Yesterday",
  load_older: "Load older messages",
  uploading: "Uploading…",
  upload_failed: "Upload failed",
  too_large: "The file is too large",
  send_failed: "Could not send the message",
  share_title: "Share to…",
  share_dismiss: "Discard",
  share_sent: "Shared",
  search: "Search",
  search_placeholder: "Search messages",
  search_in_chat: "Search in this chat",
  search_no_results: "No results",
  search_older: "Older result",
  search_newer: "Newer result",
  close: "Close",
  send_silent: "🔕 Send silently",
  send_silent_hint: "No sound or vibration",
  send_urgent: "🚨 Send as urgent",
  send_urgent_hint: "Rings even on a muted phone",
  urgent_forbidden: "You are not allowed to send urgent messages",
  urgent_rate_limited: "Only one urgent message every 5 minutes",
  silent_message: "Sent silently",
  urgent_message: "Urgent",
  not_participant: "Your user is not linked to a person, so you can't use Family Chat.",
  error: "Something went wrong",
  back: "Back",
  info: "Details",
  people: "People",
  groups: "Groups",
  search_people: "Choose people",
  edit: "Edit",
  editing: "Editing message",
  edited: "edited",
  forward: "Forward",
  forwarded: "Forwarded",
  forward_to: "Forward to…",
  delete_message: "Delete for everyone",
  hide_chat: "Hide chat",
  chat_hidden: "Chat hidden. It comes back with the next message.",
  mark_read: "Mark as read",
  mark_unread: "Mark as unread",
  saved: "Saved",
  away: "Away",
  details: "Details",
  sent_at: "Sent",
  location: "Location",
  coordinates: "Coordinates",
  accuracy: "± {m} m",
  position_age: "Position from {time}",
  open_map: "Open map",
  no_location: "No location stored for this message.",
  share_location: "Share my location",
  share_location_hint: "Others see your zone in the chat header, and your zone and GPS position are stored with each message you send.",
  quick_messages: "Quick messages",
  quick_messages_hint: "One message per line. Tap ⚡ next to the message box to send one.",
  quick_messages_reset: "Restore defaults",
  quick_messages_edit: "Edit list",
  quick_messages_defaults: `I'm leaving now
On my way
I've arrived.
I'm here.
Come!
Almost there
Can't talk now
Call me when you can`,
  confirm_delete_message: "Delete this message for everyone?"
}, me = {
  title: "Családi chat",
  family_wall: "Családi fal",
  home: "Otthon",
  new_chat: "Új beszélgetés",
  new_group: "Új csoport",
  group_name: "Csoport neve",
  create: "Létrehozás",
  cancel: "Mégse",
  save: "Mentés",
  members: "Tagok",
  add_members: "Tagok hozzáadása",
  leave_group: "Kilépés a csoportból",
  delete_group: "Csoport törlése",
  confirm_delete: "Törlöd a csoportot és minden üzenetét mindenkinél?",
  confirm_leave: "Kilépsz a csoportból?",
  mute: "Értesítések némítása",
  unmute: "Értesítések visszakapcsolása",
  muted: "Némítva",
  settings: "Beállítások",
  theme: "Téma",
  theme_classic: "Klasszikus",
  theme_green: "Zöld",
  theme_midnight: "Éjfél",
  message_placeholder: "Üzenet",
  read_only: "Az otthonod üzenetei. Ide nem lehet válaszolni.",
  send: "Küldés",
  camera: "Kamera",
  gallery: "Fotók és fájlok",
  reply: "Válasz",
  copy: "Másolás",
  copied: "Másolva",
  replying_to: "Válasz neki: {name}",
  you: "Te",
  photo: "Fénykép",
  video: "Videó",
  file: "Fájl",
  deleted_message: "Törölt üzenet",
  no_messages: "Még nincs üzenet. Köszönj be!",
  no_conversations: "Még nincs beszélgetés.",
  typing_one: "{name} éppen ír…",
  typing_many: "{names} éppen írnak…",
  seen: "Látta",
  seen_by: "Látta: {names}",
  delivered: "Kézbesítve",
  online: "Elérhető",
  today: "Ma",
  yesterday: "Tegnap",
  load_older: "Korábbi üzenetek",
  uploading: "Feltöltés…",
  upload_failed: "A feltöltés nem sikerült",
  too_large: "A fájl túl nagy",
  send_failed: "Az üzenetet nem sikerült elküldeni",
  share_title: "Megosztás ide…",
  share_dismiss: "Elvetés",
  share_sent: "Megosztva",
  search: "Keresés",
  search_placeholder: "Keresés az üzenetekben",
  search_in_chat: "Keresés ebben a chatben",
  search_no_results: "Nincs találat",
  search_older: "Korábbi találat",
  search_newer: "Újabb találat",
  close: "Bezárás",
  send_silent: "🔕 Csendes küldés",
  send_silent_hint: "Hang és rezgés nélkül",
  send_urgent: "🚨 Sürgős küldés",
  send_urgent_hint: "Némított telefonon is megszólal",
  urgent_forbidden: "Nem küldhetsz sürgős üzenetet",
  urgent_rate_limited: "Sürgős üzenet csak 5 percenként küldhető",
  silent_message: "Csendesen küldve",
  urgent_message: "Sürgős",
  not_participant: "A felhasználód nincs személyhez kötve, ezért nem használhatod a Családi chatet.",
  error: "Hiba történt",
  back: "Vissza",
  info: "Részletek",
  people: "Emberek",
  groups: "Csoportok",
  search_people: "Válassz embereket",
  edit: "Szerkesztés",
  editing: "Üzenet szerkesztése",
  edited: "szerkesztve",
  forward: "Továbbítás",
  forwarded: "Továbbított",
  forward_to: "Továbbítás ide…",
  delete_message: "Törlés mindenkinél",
  hide_chat: "Chat elrejtése",
  chat_hidden: "Chat elrejtve. A következő üzenettel visszajön.",
  mark_read: "Megjelölés olvasottként",
  mark_unread: "Megjelölés olvasatlanként",
  saved: "Mentve",
  away: "Úton",
  details: "Részletek",
  sent_at: "Elküldve",
  location: "Hely",
  coordinates: "Koordináták",
  accuracy: "± {m} m",
  position_age: "Helyadat ideje: {time}",
  open_map: "Térkép megnyitása",
  no_location: "Ehhez az üzenethez nincs helyadat.",
  share_location: "Helyem megosztása",
  share_location_hint: "A többiek látják a zónádat a chat fejlécében, és minden elküldött üzenetedhez eltárolódik a zónád és a GPS-helyed.",
  quick_messages: "Gyorsüzenetek",
  quick_messages_hint: "Soronként egy üzenet. Az üzenetmező melletti ⚡ gombbal küldheted el őket.",
  quick_messages_reset: "Alapértékek visszaállítása",
  quick_messages_edit: "Lista szerkesztése",
  quick_messages_defaults: `Indulok
Úton vagyok
Megérkeztem.
Itt vagyok.
Gyere!
Mindjárt ott vagyok
Most nem alkalmas
Hívj, ha tudsz`,
  confirm_delete_message: "Törlöd ezt az üzenetet mindenkinél?"
}, Pt = { en: Rt, hu: me };
function Ut(n) {
  const t = (n ?? "en").toLowerCase().split("-")[0];
  return t in Pt ? t : "en";
}
function bt(n) {
  const t = Pt[Ut(n)];
  return (e, i) => {
    let s = t[e] ?? Rt[e] ?? e;
    if (i)
      for (const [r, a] of Object.entries(i))
        s = s.replaceAll(`{${r}}`, a);
    return s;
  };
}
const be = {
  back: "M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z",
  menu: "M3,6H21V8H3V6M3,11H21V13H3V11M3,16H21V18H3V16Z",
  send: "M2,21L23,12L2,3V10L17,12L2,14V21Z",
  camera: "M4,4H7L9,2H15L17,4H20A2,2 0 0,1 22,6V18A2,2 0 0,1 20,20H4A2,2 0 0,1 2,18V6A2,2 0 0,1 4,4M12,7A5,5 0 0,0 7,12A5,5 0 0,0 12,17A5,5 0 0,0 17,12A5,5 0 0,0 12,7M12,9A3,3 0 0,1 15,12A3,3 0 0,1 12,15A3,3 0 0,1 9,12A3,3 0 0,1 12,9Z",
  plus: "M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z",
  compose: "M5,3C3.89,3 3,3.89 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V12H19V19H5V5H12V3H5M17.78,4C17.61,4 17.43,4.07 17.3,4.2L16.08,5.41L18.58,7.91L19.8,6.7C20.06,6.44 20.06,6 19.8,5.75L18.25,4.2C18.12,4.07 17.95,4 17.78,4M15.37,6.12L8,13.5V16H10.5L17.87,8.62L15.37,6.12Z",
  dots: "M12,16A2,2 0 0,1 14,18A2,2 0 0,1 12,20A2,2 0 0,1 10,18A2,2 0 0,1 12,16M12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12A2,2 0 0,1 12,10M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8A2,2 0 0,1 10,6A2,2 0 0,1 12,4Z",
  close: "M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z",
  search: "M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z",
  chevronUp: "M7.41,15.41L12,10.83L16.59,15.41L18,14L12,8L6,14L7.41,15.41Z",
  chevronDown: "M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z",
  bolt: "M11,15H6L13,1V9H18L11,23V15Z",
  play: "M8,5.14V19.14L19,12.14L8,5.14Z",
  file: "M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20Z",
  group: "M12,5.5A3.5,3.5 0 0,1 15.5,9A3.5,3.5 0 0,1 12,12.5A3.5,3.5 0 0,1 8.5,9A3.5,3.5 0 0,1 12,5.5M5,8C5.56,8 6.08,8.15 6.53,8.42C6.38,9.85 6.8,11.27 7.66,12.38C7.16,13.34 6.16,14 5,14A3,3 0 0,1 2,11A3,3 0 0,1 5,8M19,8A3,3 0 0,1 22,11A3,3 0 0,1 19,14C17.84,14 16.84,13.34 16.34,12.38C17.2,11.27 17.62,9.85 17.47,8.42C17.92,8.15 18.44,8 19,8M5.5,18.25C5.5,16.18 8.41,14.5 12,14.5C15.59,14.5 18.5,16.18 18.5,18.25V20H5.5V18.25M0,20V18.5C0,17.11 1.89,15.94 4.45,15.6C3.86,16.28 3.5,17.22 3.5,18.25V20H0M24,20H20.5V18.25C20.5,17.22 20.14,16.28 19.55,15.6C22.11,15.94 24,17.11 24,18.5V20Z",
  home: "M10,20V14H14V20H19V12H22L12,3L2,12H5V20H10Z",
  bellOff: "M20.84,22.73L18.11,20H3V19L5,17V11C5,9.86 5.29,8.73 5.83,7.72L1.11,3L2.39,1.73L22.11,21.46L20.84,22.73M19,15.8V11C19,7.9 16.97,5.17 14,4.29C14,4.19 14,4.1 14,4A2,2 0 0,0 12,2A2,2 0 0,0 10,4C10,4.1 10,4.19 10,4.29C9.39,4.47 8.8,4.74 8.26,5.09L19,15.8M12,23A2,2 0 0,0 14,21H10A2,2 0 0,0 12,23Z"
};
function g(n) {
  return Yt`<svg viewBox="0 0 24 24" aria-hidden="true"><path d=${be[n]}></path></svg>`;
}
const ve = Mt`
  :host {
    --fc-font: var(--ha-font-family-body, Roboto, "Segoe UI", system-ui, sans-serif);
    --fc-radius: 18px;
    --fc-bg: #ffffff;
    --fc-surface: #f2f2f7;
    --fc-header-bg: rgba(249, 249, 251, 0.94);
    --fc-header-fg: #111;
    --fc-text: #111;
    --fc-muted: #8a8a8e;
    --fc-divider: rgba(60, 60, 67, 0.15);
    --fc-accent: #0a84ff;
    --fc-out-bg: #0a84ff;
    --fc-out-fg: #fff;
    --fc-in-bg: #e9e9eb;
    --fc-in-fg: #111;
    --fc-chat-bg: #ffffff;
    --fc-chat-pattern: none;
    --fc-chat-pattern-size: 18px 18px;
    --fc-composer-bg: var(--fc-header-bg);
    --fc-unread: #0a84ff;
    --fc-danger: #ff3b30;
  }
  :host([dark]) {
    --fc-bg: #000;
    --fc-surface: #1c1c1e;
    --fc-header-bg: rgba(22, 22, 24, 0.94);
    --fc-header-fg: #f5f5f7;
    --fc-text: #f5f5f7;
    --fc-muted: #8d8d93;
    --fc-divider: rgba(84, 84, 88, 0.45);
    --fc-in-bg: #26252a;
    --fc-in-fg: #f5f5f7;
    --fc-chat-bg: #000;
  }

  :host([theme="green"]) {
    --fc-radius: 10px;
    --fc-header-bg: #008069;
    --fc-header-fg: #fff;
    --fc-accent: #00a884;
    --fc-out-bg: #d9fdd3;
    --fc-out-fg: #111b21;
    --fc-in-bg: #ffffff;
    --fc-in-fg: #111b21;
    --fc-chat-bg: #efeae2;
    --fc-chat-pattern: radial-gradient(rgba(0, 0, 0, 0.035) 1.2px, transparent 1.3px);
    --fc-composer-bg: #f0f2f5;
    --fc-unread: #25d366;
  }
  :host([theme="green"][dark]) {
    --fc-header-bg: #202c33;
    --fc-header-fg: #e9edef;
    --fc-bg: #111b21;
    --fc-surface: #202c33;
    --fc-text: #e9edef;
    --fc-out-bg: #005c4b;
    --fc-out-fg: #e9edef;
    --fc-in-bg: #202c33;
    --fc-in-fg: #e9edef;
    --fc-chat-bg: #0b141a;
    --fc-chat-pattern: radial-gradient(rgba(255, 255, 255, 0.03) 1.2px, transparent 1.3px);
    --fc-composer-bg: #202c33;
  }

  :host([theme="midnight"]) {
    --fc-radius: 20px;
    --fc-bg: #0d0f1a;
    --fc-surface: #171a2b;
    --fc-header-bg: rgba(13, 15, 26, 0.92);
    --fc-header-fg: #eef0ff;
    --fc-text: #eef0ff;
    --fc-muted: #8b90b0;
    --fc-divider: rgba(140, 150, 220, 0.18);
    --fc-accent: #8b7cff;
    --fc-out-bg: linear-gradient(135deg, #7b5cff, #c053ff);
    --fc-out-fg: #fff;
    --fc-in-bg: #23273d;
    --fc-in-fg: #eef0ff;
    --fc-chat-bg: #0d0f1a;
    --fc-chat-pattern: radial-gradient(circle at 20% 0%, rgba(123, 92, 255, 0.12), transparent 45%);
    --fc-chat-pattern-size: 100% 100%;
    --fc-unread: #c053ff;
  }
`, $e = Mt`
  :host {
    /* The HA panel container has no fixed height, so size to the viewport
       ourselves; the message list scrolls inside and the composer stays put. */
    display: block;
    height: 100vh;
    height: var(--fc-host-height, 100dvh);
    overflow: hidden;
    font-family: var(--fc-font);
    color: var(--fc-text);
    background: var(--fc-bg);
    -webkit-tap-highlight-color: transparent;
  }
  * {
    box-sizing: border-box;
  }
  button {
    font: inherit;
    color: inherit;
    background: none;
    border: none;
    cursor: pointer;
    padding: 0;
  }
  .app {
    display: flex;
    height: 100%;
    overflow: hidden;
  }
  .pane-list {
    width: 340px;
    flex-shrink: 0;
    border-right: 1px solid var(--fc-divider);
    display: flex;
    flex-direction: column;
    background: var(--fc-bg);
  }
  .pane-chat {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    position: relative;
  }
  :host([narrow]) .pane-list {
    width: 100%;
    border-right: none;
  }
  .empty-pane {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--fc-muted);
    background: var(--fc-chat-bg);
  }

  header {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 56px;
    padding: 6px 8px;
    padding-top: max(6px, env(safe-area-inset-top));
    background: var(--fc-header-bg);
    color: var(--fc-header-fg);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    border-bottom: 1px solid var(--fc-divider);
    position: relative;
    z-index: 2;
  }
  header h1 {
    font-size: 20px;
    font-weight: 700;
    margin: 0 8px;
    flex: 1;
  }
  header .title {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 10px;
    text-align: left;
  }
  header .title .name {
    font-weight: 600;
    font-size: 16px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  header .title .sub {
    font-size: 12px;
    opacity: 0.75;
  }
  .icon-btn {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .icon-btn:hover {
    background: rgba(127, 127, 127, 0.12);
  }
  .icon-btn svg {
    width: 24px;
    height: 24px;
    fill: currentColor;
  }

  .icon-btn.small {
    width: 32px;
    height: 32px;
  }
  .icon-btn.small svg {
    width: 20px;
    height: 20px;
  }
  .icon-btn:disabled {
    opacity: 0.35;
  }

  /* search */
  .search-box {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 8px 12px 4px;
    padding: 0 6px 0 10px;
    border-radius: 10px;
    background: var(--fc-surface);
    color: var(--fc-muted);
  }
  .search-box > svg {
    width: 20px;
    height: 20px;
    fill: currentColor;
    flex-shrink: 0;
  }
  .search-box input,
  .chat-search input {
    flex: 1;
    min-width: 0;
    border: none;
    outline: none;
    background: transparent;
    color: var(--fc-text);
    font: inherit;
    font-size: 16px;
    padding: 9px 0;
  }
  .search-box input::-webkit-search-cancel-button,
  .chat-search input::-webkit-search-cancel-button {
    display: none;
  }
  .search-group-title {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 16px 4px;
    font-size: 13px;
    font-weight: 600;
    color: var(--fc-muted);
  }
  .search-hit {
    display: block;
    width: 100%;
    text-align: left;
    padding: 8px 16px 8px 48px;
    border-bottom: 1px solid var(--fc-divider);
  }
  .search-hit:hover {
    background: rgba(127, 127, 127, 0.08);
  }
  .search-hit .row {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }
  .search-hit .name {
    flex: 1;
    font-weight: 600;
    font-size: 14px;
  }
  .search-hit .time {
    font-size: 12px;
    color: var(--fc-muted);
  }
  .search-hit .snippet {
    font-size: 14px;
    color: var(--fc-muted);
    margin-top: 2px;
    overflow: hidden;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }
  mark {
    background: rgba(255, 204, 0, 0.45);
    color: inherit;
    border-radius: 3px;
    padding: 0 1px;
  }
  .chat-search {
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 2px 6px 2px 14px;
    background: var(--fc-header-bg);
    border-bottom: 1px solid var(--fc-divider);
    position: relative;
    z-index: 2;
  }
  .chat-search .count {
    font-size: 13px;
    color: var(--fc-muted);
    white-space: nowrap;
    padding: 0 4px;
  }
  @keyframes fc-flash {
    0%,
    60% {
      box-shadow: 0 0 0 3px rgba(255, 204, 0, 0.9);
    }
    100% {
      box-shadow: 0 0 0 3px rgba(255, 204, 0, 0);
    }
  }
  .msg.flash .bubble,
  .msg.flash .media-grid {
    animation: fc-flash 1.8s ease-out;
  }

  /* Long-press opens our own menus: keep the system text selection bar away.
     Copying stays available from the message menu. */
  .messages,
  .list,
  .context,
  .chat-search .count {
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }

  /* conversation list */
  .list {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }
  .conv {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    padding: 10px 14px;
    text-align: left;
  }
  .conv:hover,
  .conv.active {
    background: var(--fc-surface);
  }
  .conv .body {
    flex: 1;
    min-width: 0;
    border-bottom: 1px solid var(--fc-divider);
    padding-bottom: 10px;
  }
  .conv .row {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }
  .conv .name {
    flex: 1;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .conv .time {
    font-size: 12px;
    color: var(--fc-muted);
  }
  .conv .preview {
    flex: 1;
    font-size: 14px;
    color: var(--fc-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    margin-top: 2px;
  }
  .conv.unread .preview {
    color: var(--fc-text);
    font-weight: 500;
  }
  .badge {
    min-width: 20px;
    height: 20px;
    padding: 0 6px;
    border-radius: 10px;
    background: var(--fc-unread);
    color: #fff;
    font-size: 12px;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .badge.muted {
    background: var(--fc-muted);
  }
  .muted-icon {
    display: inline-flex;
    flex-shrink: 0;
    vertical-align: -2px;
    color: var(--fc-muted);
  }
  .muted-icon svg {
    width: 16px;
    height: 16px;
    fill: currentColor;
  }
  .badge.dot {
    min-width: 12px;
    width: 12px;
    height: 12px;
    padding: 0;
  }
  .people-strip {
    display: flex;
    gap: 14px;
    padding: 12px 14px 6px;
    overflow-x: auto;
  }
  .person {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    font-size: 12px;
    width: 58px;
    flex-shrink: 0;
  }
  .person span {
    max-width: 58px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* avatars */
  .avatar {
    position: relative;
    border-radius: 50%;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: #fff;
    font-weight: 600;
    background-size: cover;
    background-position: center;
  }
  .avatar.online::after {
    content: "";
    position: absolute;
    right: 0;
    bottom: 0;
    width: 28%;
    height: 28%;
    border-radius: 50%;
    background: #34c759;
    border: 2px solid var(--fc-bg);
  }
  .avatar svg {
    width: 60%;
    height: 60%;
    fill: #fff;
  }

  /* chat */
  .messages {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 8px 10px 4px;
    background-color: var(--fc-chat-bg);
    background-image: var(--fc-chat-pattern);
    background-size: var(--fc-chat-pattern-size);
  }
  .day {
    text-align: center;
    margin: 14px 0 8px;
  }
  .day span {
    font-size: 12px;
    color: var(--fc-muted);
    background: var(--fc-surface);
    padding: 3px 10px;
    border-radius: 10px;
  }
  .msg {
    display: flex;
    align-items: flex-end;
    gap: 6px;
    margin-top: 2px;
  }
  .msg.first {
    margin-top: 10px;
  }
  .msg.out {
    flex-direction: row-reverse;
  }
  .msg .avatar-slot {
    width: 28px;
    flex-shrink: 0;
  }
  .stack {
    display: flex;
    flex-direction: column;
    max-width: min(78%, 520px);
    min-width: 0;
  }
  .msg.out .stack {
    align-items: flex-end;
  }
  .sender {
    font-size: 12px;
    color: var(--fc-muted);
    margin: 0 12px 2px;
  }
  .bubble {
    position: relative;
    padding: 7px 12px;
    border-radius: var(--fc-radius);
    background: var(--fc-in-bg);
    color: var(--fc-in-fg);
    line-height: 1.35;
    font-size: 16px;
    overflow-wrap: anywhere;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    box-shadow: 0 1px 0.5px rgba(0, 0, 0, 0.08);
  }
  .msg.out .bubble {
    background: var(--fc-out-bg);
    color: var(--fc-out-fg);
  }
  .bubble .text {
    white-space: pre-wrap;
  }
  .bubble a {
    color: inherit;
    text-decoration: underline;
  }
  .bubble.emoji {
    background: none !important;
    box-shadow: none;
    font-size: 40px;
    line-height: 1.1;
    padding: 0 4px;
  }
  .bubble.deleted {
    font-style: italic;
    opacity: 0.6;
  }
  .bubble .meta {
    float: right;
    font-size: 11px;
    opacity: 0.65;
    margin: 6px 0 -4px 10px;
  }
  .bubble.urgent {
    box-shadow: 0 0 0 2px var(--fc-danger);
  }
  .bubble .meta .delivery {
    font-size: 10px;
  }
  .context .menu button.send-option small {
    display: block;
    font-size: 12px;
    color: var(--fc-muted);
    margin-top: 2px;
  }
  .context .menu button.send-option.urgent {
    color: var(--fc-danger);
  }
  .composer .send.silent,
  .composer .send.urgent {
    font-size: 20px;
  }
  .forwarded {
    font-size: 12px;
    font-style: italic;
    opacity: 0.75;
    margin-bottom: 2px;
  }
  .context .menu button.danger {
    color: var(--fc-danger);
  }
  .quote {
    border-left: 3px solid var(--fc-accent);
    background: rgba(127, 127, 127, 0.14);
    border-radius: 8px;
    padding: 4px 8px;
    margin: 0 0 4px;
    font-size: 13px;
    opacity: 0.9;
    max-height: 60px;
    overflow: hidden;
    cursor: pointer;
  }
  .msg.out .quote {
    border-left-color: currentColor;
  }
  .quote b {
    display: block;
    font-size: 12px;
  }
  .media-grid {
    display: grid;
    gap: 3px;
    border-radius: var(--fc-radius);
    overflow: hidden;
    margin-bottom: 2px;
    max-width: 320px;
  }
  .media-grid.multi {
    grid-template-columns: 1fr 1fr;
  }
  .media-item {
    position: relative;
    display: block;
    background: rgba(127, 127, 127, 0.2);
    min-height: 80px;
  }
  .media-item img {
    display: block;
    width: 100%;
    height: 100%;
    max-height: 360px;
    object-fit: cover;
  }
  .media-grid.multi .media-item img {
    aspect-ratio: 1;
  }
  .media-item .play {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .media-item .play svg {
    width: 52px;
    height: 52px;
    fill: rgba(255, 255, 255, 0.92);
    filter: drop-shadow(0 1px 3px rgba(0, 0, 0, 0.5));
  }
  .media-item .duration {
    position: absolute;
    right: 6px;
    bottom: 6px;
    color: #fff;
    font-size: 12px;
    background: rgba(0, 0, 0, 0.5);
    padding: 1px 6px;
    border-radius: 8px;
  }
  .file-chip {
    display: flex;
    align-items: center;
    gap: 8px;
    text-decoration: none;
    color: inherit;
  }
  .file-chip svg {
    width: 28px;
    height: 28px;
    fill: currentColor;
    flex-shrink: 0;
  }
  .file-chip small {
    display: block;
    opacity: 0.7;
  }
  .reactions {
    display: flex;
    gap: 3px;
    margin-top: -6px;
    padding: 0 8px;
    z-index: 1;
    position: relative;
  }
  .reaction {
    background: var(--fc-surface);
    border: 1px solid var(--fc-divider);
    border-radius: 12px;
    font-size: 13px;
    padding: 1px 6px;
    line-height: 18px;
  }
  .reaction.mine {
    border-color: var(--fc-accent);
  }
  .receipt {
    font-size: 11px;
    color: var(--fc-muted);
    margin: 2px 6px 0;
  }
  .typing {
    font-size: 13px;
    color: var(--fc-muted);
    padding: 4px 16px;
    min-height: 22px;
    background: var(--fc-chat-bg);
  }
  .load-older {
    display: block;
    margin: 8px auto;
    font-size: 13px;
    color: var(--fc-accent);
  }
  .placeholder {
    text-align: center;
    color: var(--fc-muted);
    margin-top: 40px;
  }

  /* composer */
  .composer {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 6px 8px;
    padding-bottom: max(6px, env(safe-area-inset-bottom));
    background: var(--fc-composer-bg);
    border-top: 1px solid var(--fc-divider);
  }
  .composer .row {
    display: flex;
    align-items: flex-end;
    gap: 4px;
  }
  .composer textarea {
    flex: 1;
    resize: none;
    border: 1px solid var(--fc-divider);
    border-radius: 20px;
    padding: 9px 14px;
    font: inherit;
    font-size: 16px;
    line-height: 20px;
    max-height: 140px;
    background: var(--fc-bg);
    color: var(--fc-text);
    outline: none;
  }
  .composer .send {
    background: var(--fc-accent);
    color: #fff;
  }
  .composer .send:disabled {
    opacity: 0.4;
  }
  .composer .icon-btn {
    color: var(--fc-accent);
  }
  .composer .send.icon-btn {
    color: #fff;
  }
  .reply-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    border-left: 3px solid var(--fc-accent);
    padding: 2px 8px;
  }
  .reply-bar div {
    flex: 1;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .pending {
    display: flex;
    gap: 6px;
    overflow-x: auto;
  }
  .pending .item {
    position: relative;
    width: 64px;
    height: 64px;
    border-radius: 10px;
    overflow: hidden;
    background: var(--fc-surface);
    flex-shrink: 0;
    font-size: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 2px;
  }
  .pending img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .pending .remove {
    position: absolute;
    top: 2px;
    right: 2px;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.6);
    color: #fff;
    font-size: 13px;
    line-height: 20px;
  }
  .read-only {
    text-align: center;
    font-size: 13px;
    color: var(--fc-muted);
    padding: 12px;
    padding-bottom: max(12px, env(safe-area-inset-bottom));
    background: var(--fc-header-bg);
  }

  /* overlays */
  .scrim {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.35);
    z-index: 10;
    display: flex;
    align-items: flex-end;
    justify-content: center;
  }
  :host(:not([narrow])) .scrim {
    align-items: center;
  }
  .sheet {
    background: var(--fc-bg);
    color: var(--fc-text);
    width: 100%;
    max-width: 440px;
    max-height: 85vh;
    overflow-y: auto;
    border-radius: 16px 16px 0 0;
    padding: 16px;
    padding-bottom: max(16px, env(safe-area-inset-bottom));
  }
  :host(:not([narrow])) .sheet {
    border-radius: 16px;
  }
  .sheet h2 {
    font-size: 18px;
    margin: 0 0 12px;
  }
  .sheet h3 {
    font-size: 13px;
    text-transform: uppercase;
    color: var(--fc-muted);
    margin: 16px 0 6px;
  }
  .sheet input[type="text"] {
    width: 100%;
    padding: 10px 12px;
    font: inherit;
    border-radius: 10px;
    border: 1px solid var(--fc-divider);
    background: var(--fc-surface);
    color: var(--fc-text);
  }
  .option {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    padding: 8px 4px;
    text-align: left;
  }
  .option input {
    width: 20px;
    height: 20px;
    accent-color: var(--fc-accent);
  }
  .option.danger {
    color: var(--fc-danger);
  }
  .sheet .hint {
    margin: 0 0 8px;
    font-size: 13px;
    color: var(--fc-muted);
  }
  .sheet textarea.share-edit {
    margin-bottom: 8px;
  }
  .sheet textarea.quick-edit {
    width: 100%;
    padding: 10px 12px;
    font: inherit;
    border-radius: 10px;
    border: 1px solid var(--fc-divider);
    background: var(--fc-surface);
    color: var(--fc-text);
    resize: vertical;
  }
  .option .zone {
    margin-left: auto;
    font-size: 13px;
    color: var(--fc-muted);
  }
  dl.details {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 8px 14px;
    margin: 0;
  }
  dl.details dt {
    color: var(--fc-muted);
    font-size: 13px;
  }
  dl.details dd {
    margin: 0;
  }
  dl.details small {
    color: var(--fc-muted);
  }
  a.btn {
    text-decoration: none;
    display: inline-block;
  }
  .quick-option {
    padding: 12px 8px;
    border-bottom: 1px solid var(--fc-divider);
    font-size: 16px;
  }
  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 16px;
  }
  .btn {
    padding: 9px 18px;
    border-radius: 20px;
    font-weight: 600;
  }
  .btn.primary {
    background: var(--fc-accent);
    color: #fff;
  }
  .btn.primary:disabled {
    opacity: 0.4;
  }
  .theme-row {
    display: flex;
    gap: 10px;
  }
  .theme-swatch {
    flex: 1;
    border-radius: 12px;
    border: 2px solid var(--fc-divider);
    padding: 10px;
    text-align: center;
    font-size: 13px;
  }
  .theme-swatch.selected {
    border-color: var(--fc-accent);
  }
  .theme-swatch .demo {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-bottom: 6px;
  }
  .theme-swatch .demo i {
    height: 12px;
    border-radius: 6px;
    width: 70%;
  }
  .theme-swatch .demo i:last-child {
    align-self: flex-end;
  }

  .context {
    position: fixed;
    inset: 0;
    z-index: 10;
    background: rgba(0, 0, 0, 0.25);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
  }
  .context .emojis {
    background: var(--fc-bg);
    border-radius: 28px;
    padding: 6px 10px;
    display: flex;
    gap: 4px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.25);
  }
  .context .emojis button {
    font-size: 28px;
    width: 44px;
    height: 44px;
    border-radius: 50%;
  }
  .context .emojis button.mine {
    background: var(--fc-surface);
  }
  .context .menu {
    background: var(--fc-bg);
    border-radius: 14px;
    min-width: 200px;
    overflow: hidden;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.25);
  }
  .context .menu button {
    display: block;
    width: 100%;
    text-align: left;
    padding: 12px 16px;
    border-bottom: 1px solid var(--fc-divider);
  }
  .context .menu .menu-title {
    padding: 12px 16px 8px;
    font-weight: 600;
    color: var(--fc-muted);
    border-bottom: 1px solid var(--fc-divider);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .viewer {
    position: fixed;
    inset: 0;
    z-index: 20;
    background: #000;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .viewer img,
  .viewer video {
    max-width: 100%;
    max-height: 100%;
  }
  .viewer .close {
    position: absolute;
    top: max(10px, env(safe-area-inset-top));
    right: 10px;
    color: #fff;
  }
  .toast {
    position: absolute;
    left: 50%;
    bottom: 90px;
    transform: translateX(-50%);
    background: rgba(30, 30, 30, 0.92);
    color: #fff;
    padding: 8px 16px;
    border-radius: 18px;
    font-size: 14px;
    z-index: 30;
  }
`, xe = /\bhttps?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]]/gi;
function we(n) {
  const t = [];
  let e = 0;
  for (const i of n.matchAll(xe)) {
    const s = i.index ?? 0;
    s > e && t.push({ text: n.slice(e, s) }), t.push({ text: i[0], href: i[0] }), e = s + i[0].length;
  }
  return e < n.length && t.push({ text: n.slice(e) }), t;
}
function ye(n) {
  const t = n.trim();
  return !t || t.length > 24 ? !1 : /^(?:\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}|\p{Emoji_Modifier})*\s*){1,3}$/u.test(t);
}
function ke(n) {
  const t = n.trim().split(/\s+/).filter(Boolean);
  return t.length ? (t[0][0] + (t.length > 1 ? t[t.length - 1][0] : "")).toUpperCase() : "?";
}
const vt = ["#e57373", "#f06292", "#ba68c8", "#7986cb", "#4fc3f7", "#4db6ac", "#81c784", "#ffb74d", "#a1887f"];
function $t(n) {
  let t = 0;
  for (const e of n) t = t * 31 + e.charCodeAt(0) >>> 0;
  return vt[t % vt.length];
}
function M(n, t) {
  const e = new Date(n * 1e3), i = new Date(t * 1e3);
  return e.getFullYear() === i.getFullYear() && e.getMonth() === i.getMonth() && e.getDate() === i.getDate();
}
function Vt(n, t) {
  return new Intl.DateTimeFormat(t, { hour: "2-digit", minute: "2-digit" }).format(new Date(n * 1e3));
}
function xt(n, t, e = Date.now()) {
  const i = new Date(n * 1e3), s = (e - i.getTime()) / 864e5;
  return M(n, e / 1e3) ? Vt(n, t) : s < 6 ? new Intl.DateTimeFormat(t, { weekday: "short" }).format(i) : new Intl.DateTimeFormat(t, { month: "short", day: "numeric" }).format(i);
}
function Se(n, t, e, i, s = Date.now()) {
  return M(n, s / 1e3) ? e : M(n, s / 1e3 - 86400) ? i : new Intl.DateTimeFormat(t, { weekday: "long", month: "long", day: "numeric" }).format(new Date(n * 1e3));
}
function Ae(n) {
  return n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`;
}
function Me(n) {
  if (!n) return "";
  const t = Math.round(n);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}
async function Ce(n) {
  try {
    if (navigator.clipboard && window.isSecureContext)
      return await navigator.clipboard.writeText(n), !0;
  } catch {
  }
  const t = document.createElement("textarea");
  t.value = n, t.setAttribute("readonly", ""), t.style.position = "fixed", t.style.opacity = "0", document.body.appendChild(t), t.select(), t.setSelectionRange(0, n.length);
  let e = !1;
  try {
    e = document.execCommand("copy");
  } catch {
    e = !1;
  }
  return t.remove(), e;
}
const Te = 2048, Dt = 480;
function W(n, t) {
  return new Promise(
    (e, i) => n.toBlob((s) => s ? e(s) : i(new Error("encode")), "image/jpeg", t)
  );
}
function Q(n, t, e, i) {
  const s = Math.min(1, i / Math.max(t, e)), r = document.createElement("canvas");
  return r.width = Math.max(1, Math.round(t * s)), r.height = Math.max(1, Math.round(e * s)), r.getContext("2d").drawImage(n, 0, 0, r.width, r.height), r;
}
function Ee(n, t) {
  const e = n.lastIndexOf(".");
  return (e > 0 ? n.slice(0, e) : n || "photo") + t;
}
async function ze(n) {
  if (n.type.startsWith("image/") && n.type !== "image/gif")
    try {
      const t = await createImageBitmap(n, { imageOrientation: "from-image" }), e = Q(t, t.width, t.height, Te), i = Q(t, t.width, t.height, Dt);
      t.close();
      const s = await W(e, 0.85), r = s.size >= n.size && n.type === "image/jpeg";
      return {
        file: r ? n : s,
        filename: r ? n.name : Ee(n.name, ".jpg"),
        width: e.width,
        height: e.height,
        thumbnail: await W(i, 0.75),
        previewUrl: URL.createObjectURL(s)
      };
    } catch {
      return { file: n, filename: n.name };
    }
  if (n.type.startsWith("video/"))
    try {
      return { file: n, filename: n.name, ...await Le(n) };
    } catch {
      return { file: n, filename: n.name };
    }
  return { file: n, filename: n.name };
}
function Le(n) {
  return new Promise((t, e) => {
    const i = URL.createObjectURL(n), s = document.createElement("video");
    s.muted = !0, s.playsInline = !0, s.preload = "metadata";
    const r = () => {
      URL.revokeObjectURL(i), e(new Error("video"));
    }, a = window.setTimeout(r, 8e3);
    s.onerror = () => {
      window.clearTimeout(a), r();
    }, s.onloadedmetadata = () => {
      s.currentTime = Math.min(0.5, (s.duration || 1) / 2);
    }, s.onseeked = async () => {
      window.clearTimeout(a);
      try {
        const h = Q(s, s.videoWidth, s.videoHeight, Dt), l = await W(h, 0.75);
        t({
          width: s.videoWidth,
          height: s.videoHeight,
          duration: Number.isFinite(s.duration) ? s.duration : void 0,
          thumbnail: l,
          previewUrl: URL.createObjectURL(l)
        });
      } catch (h) {
        e(h);
      } finally {
        URL.revokeObjectURL(i);
      }
    }, s.src = i;
  });
}
const He = {
  silent: "silent",
  csendes: "silent",
  halk: "silent",
  urgent: "urgent",
  sos: "urgent",
  surgos: "urgent",
  sürgős: "urgent"
};
function wt(n) {
  const t = /^\/(\p{L}+)(?:\s+|$)/u.exec(n.trimStart()), e = t ? He[t[1].toLowerCase()] : void 0;
  return !t || !e ? { delivery: "normal", text: n } : { delivery: e, text: n.trimStart().slice(t[0].length) };
}
function Re(n) {
  const t = [];
  for (const [e, i] of n.split(/[\u0002\u0003]/).entries())
    i && t.push({ text: i, hit: e % 2 === 1 });
  return t;
}
const yt = "/family-chat", Pe = ["❤️", "👍", "😂", "😮", "😢", "🙏"], Ue = 3e3, Ve = 6e3, K = 450, V = 40, kt = 250, D = 2, St = 100, De = 30, w = "system", Oe = 900, N = class N extends H {
  constructor() {
    super(...arguments), this.narrow = !1, this._boot = null, this._error = null, this._conversations = /* @__PURE__ */ new Map(), this._messages = /* @__PURE__ */ new Map(), this._hasOlder = /* @__PURE__ */ new Map(), this._typing = /* @__PURE__ */ new Map(), this._online = /* @__PURE__ */ new Set(), this._replyTo = null, this._editing = null, this._pending = [], this._draft = "", this._sheet = null, this._context = null, this._convMenu = null, this._sendMenu = !1, this._suppressSendClick = !1, this._suppressRowClick = !1, this._viewer = null, this._toast = null, this._listQuery = "", this._listResults = null, this._chatSearch = null, this._flashId = null, this._shares = [], this._searchSeq = 0, this._jumping = !1, this._api = new ge(() => this.hass), this._lastTypingSent = 0, this._pendingKey = 0, this._stickToBottom = !0, this._language = "en", this._t = bt("en"), this._fitToViewport = () => {
      const t = this.getBoundingClientRect().top + window.scrollY, e = window.innerHeight - Math.max(0, t);
      e > 200 && this.style.setProperty("--fc-host-height", `${Math.floor(e)}px`);
    }, this._started = !1, this._onReconnect = async () => {
      try {
        await this._bootstrap();
        const t = this._currentId;
        if (t) {
          const e = this._messages.get(t), i = e?.[e.length - 1]?.id;
          i ? await this._loadNewer(t, i) : await this._loadMessages(t);
        }
        this._lastViewing = void 0, this._reportViewing();
      } catch (t) {
        this._handleBootError(t);
      }
    }, this._onVisibility = () => {
      this._reportViewing(), document.visibilityState === "visible" && this._currentId && this._markRead(this._currentId);
    };
  }
  // -- lifecycle ---------------------------------------------------------
  connectedCallback() {
    super.connectedCallback(), document.addEventListener("visibilitychange", this._onVisibility), window.addEventListener("resize", this._fitToViewport), window.visualViewport?.addEventListener("resize", this._fitToViewport), this._fitToViewport(), this.hass && this._start();
  }
  disconnectedCallback() {
    super.disconnectedCallback(), document.removeEventListener("visibilitychange", this._onVisibility), window.removeEventListener("resize", this._fitToViewport), window.visualViewport?.removeEventListener("resize", this._fitToViewport), this.hass?.connection.removeEventListener("ready", this._onReconnect), this._unsubscribe?.(), this._unsubscribe = void 0, window.clearInterval(this._typingTimer);
  }
  firstUpdated() {
    this._fitToViewport();
  }
  willUpdate(t) {
    if (t.has("hass") && this.hass) {
      const e = Ut(this.hass.locale?.language ?? this.hass.language);
      (e !== this._language || !t.get("hass")) && (this._language = e, this._t = bt(e));
      const i = !!this.hass.themes?.darkMode;
      this.toggleAttribute("dark", i), !t.get("hass") && this.isConnected && this._start();
    }
  }
  updated(t) {
    if (t.has("route") || t.has("_boot")) {
      const e = this._currentId;
      e && this._boot && !this._messages.has(e) && this._loadMessages(e), e && this._boot && this._markRead(e), this._reportViewing(), t.has("route") && (this._fitToViewport(), this._stickToBottom = !0, this._replyTo = null, this._editing && this._cancelEdit(), this._chatSearch && !this._jumping && (this._chatSearch = null));
    }
    this._stickToBottom && this._scrollToBottom();
  }
  async _start() {
    if (!this._started) {
      this._started = !0, this.hass.connection.addEventListener("ready", this._onReconnect), this._typingTimer = window.setInterval(() => this._expireTyping(), 1e3);
      try {
        await this._bootstrap(), this._unsubscribe = await this._api.subscribe(this._language, (t) => this._onEvent(t));
      } catch (t) {
        this._handleBootError(t);
      }
    }
  }
  async _bootstrap() {
    const t = await this._api.bootstrap();
    this._conversations = new Map(t.conversations.map((e) => [e.id, e])), this._online = new Set(t.online), this.setAttribute("theme", t.prefs.theme ?? "classic"), this._boot = t, this._error = null, this._shares = t.shares ?? [], this._offerShare();
  }
  _handleBootError(t) {
    const e = t?.code;
    this._error = e === "forbidden" ? this._t("not_participant") : this._t("error"), this._started = !1;
  }
  // -- derived state -----------------------------------------------------
  get _me() {
    return this._boot?.me ?? "";
  }
  get _currentId() {
    return (this.route?.path ?? "").replace(/^\//, "").split("/")[0] || null;
  }
  get _current() {
    const t = this._currentId;
    return t ? this._conversations.get(t) : void 0;
  }
  _participant(t) {
    return this._boot?.participants.find((e) => e.user_id === t);
  }
  /** Zone label for a participant, or "" when unknown or not shared. */
  _zoneLabel(t) {
    const e = this._participant(t)?.location;
    return e ? e.zone ?? (e.state === "not_home" ? this._t("away") : "") : "";
  }
  _sharesLocation() {
    return this._boot?.prefs.share_location ?? this._boot?.share_location_default ?? !0;
  }
  async _setShareLocation(t) {
    this._boot && (this._boot = { ...this._boot, prefs: { ...this._boot.prefs, share_location: t } }), await this._api.setShareLocation(t).catch(() => this._showToast(this._t("error")));
  }
  _name(t) {
    return t === this._me ? this._t("you") : t === w ? this._participant(w)?.name ?? this._t("home") : this._participant(t)?.name ?? "?";
  }
  _firstName(t) {
    return this._name(t).split(" ")[0];
  }
  _otherMember(t) {
    return t.members.find((e) => e.user_id !== this._me)?.user_id;
  }
  _title(t) {
    switch (t.kind) {
      case "wall":
        return this._t("family_wall");
      case "system":
        return this._participant(w)?.name ?? this._t("home");
      case "direct": {
        const e = this._otherMember(t);
        return e ? this._name(e) : "?";
      }
      default:
        return t.name ?? "?";
    }
  }
  _sortedConversations() {
    return [...this._conversations.values()].filter((t) => !t.hidden).sort((t, e) => t.kind === "wall" ? -1 : e.kind === "wall" ? 1 : e.updated_at - t.updated_at);
  }
  _isMuted(t) {
    return !!t.members.find((e) => e.user_id === this._me)?.muted;
  }
  // -- data loading ------------------------------------------------------
  async _loadMessages(t) {
    try {
      const e = await this._api.messages(t, { limit: V });
      this._messages = new Map(this._messages).set(t, e), this._hasOlder = new Map(this._hasOlder).set(t, e.length === V), this._conversations.has(t) || await this._refreshConversation(t);
    } catch {
      this._showToast(this._t("error"));
    }
  }
  async _loadNewer(t, e) {
    const i = await this._api.messages(t, { after_id: e, limit: 100 });
    for (const s of i) this._addMessage(s);
  }
  async _loadOlder() {
    const t = this._currentId, e = t ? this._messages.get(t) : void 0;
    if (!t || !e?.length) return;
    const i = this.renderRoot.querySelector(".messages"), s = i ? i.scrollHeight - i.scrollTop : 0, r = await this._api.messages(t, { before_id: e[0].id, limit: V });
    this._messages = new Map(this._messages).set(t, [...r, ...e]), this._hasOlder = new Map(this._hasOlder).set(t, r.length === V), this._stickToBottom = !1, await this.updateComplete, i && (i.scrollTop = i.scrollHeight - s);
  }
  async _refreshConversation(t) {
    try {
      const e = await this._api.conversation(t);
      this._conversations = new Map(this._conversations).set(t, e);
    } catch {
      this._removeConversation(t);
    }
  }
  _removeConversation(t) {
    const e = new Map(this._conversations);
    e.delete(t), this._conversations = e, this._currentId === t && this._navigate(null);
  }
  // -- live events -------------------------------------------------------
  _onEvent(t) {
    switch (t.type) {
      case "message":
        this._addMessage(t.message);
        break;
      case "message_updated":
        this._replaceMessage(t.message);
        break;
      case "reaction":
        this._updateMessage(t.conversation_id, t.message_id, (e) => {
          const i = { ...e.reactions };
          return t.emoji ? i[t.user_id] = t.emoji : delete i[t.user_id], { ...e, reactions: i };
        });
        break;
      case "read":
        this._updateConversation(t.conversation_id, (e) => ({
          ...e,
          unread: t.user_id === this._me ? 0 : e.unread,
          marked_unread: t.user_id === this._me ? !1 : e.marked_unread,
          members: e.members.map(
            (i) => i.user_id === t.user_id ? { ...i, last_read_id: t.last_read_id } : i
          )
        }));
        break;
      case "typing": {
        const e = new Map(this._typing), i = new Map(e.get(t.conversation_id) ?? []);
        i.set(t.user_id, Date.now() + Ve), e.set(t.conversation_id, i), this._typing = e;
        break;
      }
      case "presence": {
        const e = new Set(this._online);
        t.online ? e.add(t.user_id) : e.delete(t.user_id), this._online = e;
        break;
      }
      case "participants":
        this._boot && (this._boot = { ...this._boot, participants: t.participants });
        break;
      case "conversation_changed":
        this._refreshConversation(t.conversation_id);
        break;
      case "conversation_removed":
        this._removeConversation(t.conversation_id);
        break;
      case "share":
        this._shares = [...this._shares.filter((e) => e.id !== t.share.id), t.share], this._offerShare();
        break;
      case "share_closed":
        this._shares = this._shares.filter((e) => e.id !== t.share_id), this._sheet?.kind === "share" && this._sheet.share.id === t.share_id && (this._sheet = null, this._offerShare());
        break;
    }
  }
  _addMessage(t) {
    const e = t.conversation_id, i = this._messages.get(e);
    if (i) {
      if (i.some((l) => l.id === t.id)) return;
      this._messages = new Map(this._messages).set(e, [...i, t].sort((l, _) => l.id - _.id));
    }
    const s = this._typing.get(e);
    if (s?.has(t.sender_id)) {
      const l = new Map(s);
      l.delete(t.sender_id), this._typing = new Map(this._typing).set(e, l);
    }
    if (!this._conversations.get(e)) {
      this._refreshConversation(e);
      return;
    }
    const a = this._currentId === e && document.visibilityState === "visible", h = t.sender_id === this._me;
    this._updateConversation(e, (l) => ({
      ...l,
      last_message: t,
      updated_at: t.created_at,
      unread: h || a ? 0 : l.unread + 1,
      hidden: !1,
      marked_unread: h || a ? !1 : l.marked_unread
    })), a && !h && this._markRead(e, t.id), h && (this._stickToBottom = !0);
  }
  _replaceMessage(t) {
    this._updateMessage(t.conversation_id, t.id, () => t), this._updateConversation(
      t.conversation_id,
      (e) => e.last_message?.id === t.id ? { ...e, last_message: t } : e
    );
  }
  _updateMessage(t, e, i) {
    const s = this._messages.get(t);
    s && (this._messages = new Map(this._messages).set(
      t,
      s.map((r) => r.id === e ? i(r) : r)
    ));
  }
  _updateConversation(t, e) {
    const i = this._conversations.get(t);
    i && (this._conversations = new Map(this._conversations).set(t, e(i)));
  }
  _expireTyping() {
    const t = Date.now();
    let e = !1;
    const i = /* @__PURE__ */ new Map();
    for (const [s, r] of this._typing) {
      const a = new Map([...r].filter(([, h]) => h > t));
      a.size !== r.size && (e = !0), a.size && i.set(s, a);
    }
    e && (this._typing = i);
  }
  // -- actions -----------------------------------------------------------
  _navigate(t) {
    const e = t ? `${yt}/${t}` : yt;
    window.location.pathname !== e && (window.history.pushState(null, "", e), window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: !1 } })));
  }
  _reportViewing() {
    if (!this._boot) return;
    const e = document.visibilityState === "visible" ? this._currentId : null;
    e !== this._lastViewing && (this._lastViewing = e, this._api.viewing(e).catch(() => {
    }));
  }
  async _markRead(t, e) {
    const i = this._conversations.get(t);
    !i || document.visibilityState !== "visible" || !e && i.unread === 0 || (this._updateConversation(t, (s) => ({ ...s, unread: 0, marked_unread: !1 })), await this._api.markRead(t, e).catch(() => {
    }));
  }
  async _openDirect(t) {
    try {
      const e = await this._api.openDirect(t);
      this._conversations = new Map(this._conversations).set(e.id, e), this._sheet = null, this._navigate(e.id);
    } catch {
      this._showToast(this._t("error"));
    }
  }
  async _createGroup(t, e) {
    try {
      const i = await this._api.createGroup(t, [...e]);
      this._conversations = new Map(this._conversations).set(i.id, i), this._sheet = null, this._navigate(i.id);
    } catch {
      this._showToast(this._t("error"));
    }
  }
  /** The user's quick-send list (their own, or the language defaults). */
  _quickMessages() {
    const t = this._boot?.prefs.quick_messages;
    return t || this._t("quick_messages_defaults").split(`
`).filter((e) => e.trim());
  }
  async _sendQuick(t) {
    const e = this._currentId;
    if (this._sheet = null, !e) return;
    const i = this._replyTo?.id ?? null;
    this._replyTo = null, this._stickToBottom = !0;
    try {
      this._addMessage(await this._api.send(e, t, i, []));
    } catch {
      this._showToast(this._t("send_failed"));
    }
  }
  async _saveQuickMessages(t, e = !1) {
    const i = e ? null : (t ?? "").split(`
`).map((s) => s.trim().slice(0, 200)).filter(Boolean).slice(0, 30);
    this._boot && (this._boot = { ...this._boot, prefs: { ...this._boot.prefs, quick_messages: i } }), this._sheet = { kind: "settings" };
    try {
      await this._api.setQuickMessages(i), this._showToast(this._t("saved"));
    } catch {
      this._showToast(this._t("error"));
    }
  }
  async _send(t = "normal") {
    const e = this._currentId;
    if (this._sendMenu = !1, !e) return;
    if (this._editing) {
      await this._saveEdit();
      return;
    }
    const i = wt(this._draft), s = t !== "normal" ? t : i.delivery, r = i.text.trim();
    if (this._pending.some((d) => d.state === "uploading")) return;
    const a = this._pending.filter((d) => d.state === "done").map((d) => d.attachmentId);
    if (!r && !a.length) return;
    if (s === "urgent" && !this._boot?.can_send_urgent) {
      this._showToast(this._t("urgent_forbidden"));
      return;
    }
    const h = this._replyTo?.id ?? null, l = this._draft, _ = this._pending;
    this._draft = "", this._pending = [], this._replyTo = null, this._stickToBottom = !0;
    const p = this.renderRoot.querySelector("textarea");
    p && (p.style.height = "");
    try {
      const d = await this._api.send(e, r, h, a, s);
      this._addMessage(d);
      for (const u of _) u.prepared.previewUrl && URL.revokeObjectURL(u.prepared.previewUrl);
    } catch (d) {
      this._draft = l, this._pending = _;
      const u = d?.code;
      this._showToast(
        this._t(
          u === "rate_limited" ? "urgent_rate_limited" : u === "forbidden" && s === "urgent" ? "urgent_forbidden" : "send_failed"
        )
      );
    }
  }
  _sendPressStart(t) {
    t.button > 0 || this._editing || (this._suppressSendClick = !1, window.clearTimeout(this._longPressTimer), this._longPressTimer = window.setTimeout(() => {
      this._suppressSendClick = !0, this._sendMenu = !0, navigator.vibrate?.(10);
    }, K));
  }
  _sendClick() {
    if (this._suppressSendClick) {
      this._suppressSendClick = !1;
      return;
    }
    this._send();
  }
  _renderSendMenu() {
    return o`<div class="context" @click=${() => this._sendMenu = !1}>
      <div class="menu" @click=${(t) => t.stopPropagation()}>
        <button class="send-option" @click=${() => this._send("silent")}>
          ${this._t("send_silent")}<small>${this._t("send_silent_hint")}</small>
        </button>
        ${this._boot?.can_send_urgent ? o`<button class="send-option urgent" @click=${() => this._send("urgent")}>
              ${this._t("send_urgent")}<small>${this._t("send_urgent_hint")}</small>
            </button>` : c}
      </div>
    </div>`;
  }
  _startEdit(t) {
    this._context = null, this._replyTo = null, this._editing = t, this._draft = t.text, this.updateComplete.then(() => {
      const e = this.renderRoot.querySelector("textarea");
      e && (e.focus(), e.style.height = "auto", e.style.height = `${Math.min(e.scrollHeight, 140)}px`);
    });
  }
  _cancelEdit() {
    this._editing = null, this._draft = "";
    const t = this.renderRoot.querySelector("textarea");
    t && (t.style.height = "");
  }
  async _saveEdit() {
    const t = this._editing;
    if (!t) return;
    const e = this._draft.trim();
    if (!(!e && !t.attachments.length) && (this._cancelEdit(), e !== t.text))
      try {
        this._replaceMessage(await this._api.edit(t.conversation_id, t.id, e));
      } catch {
        this._showToast(this._t("error"));
      }
  }
  _canEdit(t) {
    return t.sender_id === this._me && !t.deleted && (!!t.text || t.attachments.length > 0) && Date.now() / 1e3 - t.created_at < Oe;
  }
  async _deleteMessage(t) {
    if (this._context = null, !!window.confirm(this._t("confirm_delete_message")))
      try {
        this._replaceMessage(await this._api.deleteMessage(t.conversation_id, t.id));
      } catch {
        this._showToast(this._t("error"));
      }
  }
  /** Show the oldest waiting share unless another sheet is open. */
  _offerShare() {
    const t = this._shares[0];
    !t || this._sheet || (this._sheet = { kind: "share", share: t, text: t.text });
  }
  async _sendShare(t, e, i) {
    this._sheet = null;
    try {
      const s = await this._api.sendShare(t.id, i, e);
      this._shares = this._shares.filter((r) => r.id !== t.id), this._addMessage(s), this._showToast(this._t("share_sent")), this._navigate(i);
    } catch {
      this._showToast(this._t("error"));
    }
    this._offerShare();
  }
  async _dismissShare(t) {
    this._sheet = null, this._shares = this._shares.filter((e) => e.id !== t.id), await this._api.dismissShare(t.id).catch(() => {
    }), this._offerShare();
  }
  async _forward(t, e) {
    this._sheet = null;
    try {
      const i = await this._api.forward(t.conversation_id, t.id, e);
      this._addMessage(i), this._showToast(this._t("forwarded"));
    } catch {
      this._showToast(this._t("error"));
    }
  }
  /** Paste images or files from the clipboard straight into the composer. */
  _onPaste(t) {
    const e = [...t.clipboardData?.files ?? []];
    !e.length || this._editing || (t.preventDefault(), this._addFiles(e));
  }
  _onInput(t) {
    const e = t.target;
    this._draft = e.value, e.style.height = "auto", e.style.height = `${Math.min(e.scrollHeight, 140)}px`;
    const i = this._currentId, s = Date.now();
    i && this._draft && s - this._lastTypingSent > Ue && (this._lastTypingSent = s, this._api.typing(i).catch(() => {
    }));
  }
  _onKeyDown(t) {
    t.key === "Enter" && !t.shiftKey && !this.narrow && !t.isComposing && (t.preventDefault(), this._send());
  }
  async _onFiles(t) {
    const e = t.target, i = [...e.files ?? []];
    e.value = "", await this._addFiles(i);
  }
  async _addFiles(t) {
    const e = this._currentId;
    if (e)
      for (const i of t) {
        const s = ++this._pendingKey, r = await ze(i), a = { key: s, prepared: r, state: "uploading" };
        this._pending = [...this._pending, a], this._api.upload(e, r.file, r.filename, r).then((h) => this._setPending(s, { state: "done", attachmentId: h.id })).catch((h) => {
          this._setPending(s, { state: "error" }), this._showToast(h.message === "too_large" ? this._t("too_large") : this._t("upload_failed"));
        });
      }
  }
  _setPending(t, e) {
    this._pending = this._pending.map((i) => i.key === t ? { ...i, ...e } : i);
  }
  _removePending(t) {
    const e = this._pending.find((i) => i.key === t);
    e?.prepared.previewUrl && URL.revokeObjectURL(e.prepared.previewUrl), this._pending = this._pending.filter((i) => i.key !== t);
  }
  async _react(t, e) {
    this._context = null;
    const s = t.reactions[this._me] === e ? null : e;
    try {
      await this._api.react(t.conversation_id, t.id, s);
    } catch {
      this._showToast(this._t("error"));
    }
  }
  async _copy(t) {
    this._context = null;
    const e = await Ce(t.text);
    this._showToast(e ? this._t("copied") : this._t("error"));
  }
  _startReply(t) {
    this._context = null, this._editing && this._cancelEdit(), this._replyTo = t, this.updateComplete.then(() => this.renderRoot.querySelector("textarea")?.focus());
  }
  _showToast(t) {
    this._toast = t, window.clearTimeout(this._toastTimer), this._toastTimer = window.setTimeout(() => this._toast = null, 2500);
  }
  _scrollToBottom() {
    const t = this.renderRoot.querySelector(".messages");
    t && (t.scrollTop = t.scrollHeight);
  }
  _onScroll(t) {
    const e = t.target;
    this._stickToBottom = e.scrollHeight - e.scrollTop - e.clientHeight < 80;
  }
  _pressStart(t, e) {
    t.deleted || e.button > 0 || (window.clearTimeout(this._longPressTimer), this._longPressTimer = window.setTimeout(() => {
      window.getSelection()?.removeAllRanges(), this._context = t, navigator.vibrate?.(10);
    }, K));
  }
  _pressEnd() {
    window.clearTimeout(this._longPressTimer);
  }
  _rowPressStart(t, e) {
    e.button > 0 || (this._suppressRowClick = !1, window.clearTimeout(this._longPressTimer), this._longPressTimer = window.setTimeout(() => {
      this._suppressRowClick = !0, this._convMenu = t, navigator.vibrate?.(10);
    }, K));
  }
  _rowClick(t) {
    if (this._suppressRowClick) {
      this._suppressRowClick = !1;
      return;
    }
    this._navigate(t.id);
  }
  async _hideConversation(t) {
    this._convMenu = null, this._updateConversation(t.id, (e) => ({ ...e, hidden: !0, unread: 0 })), this._currentId === t.id && this._navigate(null);
    try {
      await this._api.hide(t.id), this._showToast(this._t("chat_hidden"));
    } catch {
      this._showToast(this._t("error")), this._refreshConversation(t.id);
    }
  }
  async _toggleUnread(t) {
    this._convMenu = null;
    try {
      t.unread ? (this._updateConversation(t.id, (e) => ({ ...e, unread: 0, marked_unread: !1 })), await this._api.markRead(t.id)) : (this._updateConversation(t.id, (e) => ({ ...e, unread: 1, marked_unread: !0 })), this._currentId === t.id && this._navigate(null), await this._api.markUnread(t.id));
    } catch {
      this._showToast(this._t("error")), this._refreshConversation(t.id);
    }
  }
  async _toggleMuteFromMenu(t) {
    this._convMenu = null, await this._api.mute(t.id, !this._isMuted(t)).catch(() => this._showToast(this._t("error")));
  }
  _renderConversationMenu(t) {
    return o`<div class="context" @click=${() => this._convMenu = null}>
      <div class="menu" @click=${(e) => e.stopPropagation()}>
        <div class="menu-title">${this._title(t)}</div>
        <button @click=${() => this._toggleUnread(t)}>
          ${this._t(t.unread ? "mark_read" : "mark_unread")}
        </button>
        <button @click=${() => this._toggleMuteFromMenu(t)}>
          ${this._t(this._isMuted(t) ? "unmute" : "mute")}
        </button>
        ${t.kind !== "wall" ? o`<button @click=${() => this._hideConversation(t)}>${this._t("hide_chat")}</button>` : c}
      </div>
    </div>`;
  }
  async _setTheme(t) {
    this.setAttribute("theme", t), this._boot && (this._boot = { ...this._boot, prefs: { ...this._boot.prefs, theme: t } }), await this._api.setTheme(t).catch(() => {
    });
  }
  _toggleMenu() {
    this.dispatchEvent(new CustomEvent("hass-toggle-menu", { bubbles: !0, composed: !0 }));
  }
  // -- rendering: shared -------------------------------------------------
  _avatar(t, e) {
    const i = this._participant(t), s = t !== this._me && this._online.has(t), r = `width:${e}px;height:${e}px;font-size:${Math.round(e * 0.4)}px;`;
    return t === w ? o`<span class="avatar" style="${r}background:#8e8e93">${g("home")}</span>` : i?.picture ? o`<span
        class="avatar ${s ? "online" : ""}"
        style="${r}background-image:url('${encodeURI(i.picture)}')"
      ></span>` : o`<span class="avatar ${s ? "online" : ""}" style="${r}background:${$t(t)}"
      >${ke(i?.name ?? "?")}</span
    >`;
  }
  _conversationAvatar(t, e) {
    if (t.kind === "direct") {
      const s = this._otherMember(t);
      if (s) return this._avatar(s, e);
    }
    if (t.kind === "system") return this._avatar(w, e);
    const i = t.kind === "wall" ? "var(--fc-accent)" : $t(t.id);
    return o`<span class="avatar" style="width:${e}px;height:${e}px;background:${i}"
      >${g("group")}</span
    >`;
  }
  _preview(t) {
    if (!t) return "";
    if (t.deleted) return this._t("deleted_message");
    let e = t.text;
    if (!e && t.attachments.length) {
      const i = t.attachments[0].mime;
      e = i.startsWith("image/") ? `📷 ${this._t("photo")}` : i.startsWith("video/") ? `🎥 ${this._t("video")}` : `📎 ${this._t("file")}`;
    }
    return e;
  }
  // -- rendering: top level ---------------------------------------------
  render() {
    if (this._error)
      return o`<div class="app"><div class="empty-pane">${this._error}</div></div>`;
    if (!this._boot)
      return o`<div class="app"><div class="empty-pane"></div></div>`;
    const t = this._current, e = !this.narrow || !t, i = !this.narrow || !!t;
    return o`
      <div class="app">
        ${e ? this._renderList() : c}
        ${i ? o`<div class="pane-chat">
              ${t ? this._renderChat(t) : o`<div class="empty-pane">${this._t("title")}</div>`}
            </div>` : c}
      </div>
      ${this._sheet ? this._renderSheet(this._sheet) : c} ${this._context ? this._renderContext(this._context) : c}
      ${this._convMenu ? this._renderConversationMenu(this._convMenu) : c}
      ${this._sendMenu ? this._renderSendMenu() : c}
      ${this._viewer ? this._renderViewer(this._viewer) : c}
      ${this._toast ? o`<div class="toast">${this._toast}</div>` : c}
    `;
  }
  // -- search ------------------------------------------------------------
  _onListSearch(t) {
    this._listQuery = t.target.value, window.clearTimeout(this._searchTimer);
    const e = this._listQuery.trim();
    if (e.length < D) {
      this._listResults = null;
      return;
    }
    this._searchTimer = window.setTimeout(async () => {
      const i = ++this._searchSeq;
      try {
        const s = await this._api.search(e);
        i === this._searchSeq && (this._listResults = s);
      } catch {
        this._showToast(this._t("error"));
      }
    }, kt);
  }
  _clearListSearch() {
    window.clearTimeout(this._searchTimer), this._searchSeq++, this._listQuery = "", this._listResults = null;
  }
  _openChatSearch() {
    this._chatSearch = { query: "", results: [], index: -1, busy: !1 }, this.updateComplete.then(
      () => this.renderRoot.querySelector(".chat-search input")?.focus()
    );
  }
  _onChatSearch(t) {
    const e = t.target.value, i = this._currentId;
    if (!(!this._chatSearch || !i)) {
      if (this._chatSearch = { ...this._chatSearch, query: e }, window.clearTimeout(this._searchTimer), e.trim().length < D) {
        this._chatSearch = { query: e, results: [], index: -1, busy: !1 };
        return;
      }
      this._searchTimer = window.setTimeout(async () => {
        const s = ++this._searchSeq;
        this._chatSearch = this._chatSearch && { ...this._chatSearch, busy: !0 };
        try {
          const r = await this._api.search(e.trim(), i, 200);
          if (s !== this._searchSeq || !this._chatSearch) return;
          this._chatSearch = { query: e, results: r, index: r.length ? 0 : -1, busy: !1 }, r.length && await this._jumpTo(i, r[0].id);
        } catch {
          this._showToast(this._t("error"));
        }
      }, kt);
    }
  }
  /** Step through in-chat results: +1 is older, -1 is newer. */
  async _stepChatSearch(t) {
    const e = this._chatSearch, i = this._currentId;
    if (!e || !i || !e.results.length) return;
    const s = Math.min(e.results.length - 1, Math.max(0, e.index + t));
    s !== e.index && (this._chatSearch = { ...e, index: s }, await this._jumpTo(i, e.results[s].id));
  }
  /** Make sure a message is loaded in its conversation. */
  async _loadUntil(t, e) {
    this._messages.has(t) || await this._loadMessages(t);
    let i = this._messages.get(t) ?? [];
    for (let s = 0; s < De; s++) {
      if (!i.length || i[0].id <= e || !this._hasOlder.get(t)) return;
      const r = await this._api.messages(t, { before_id: i[0].id, limit: St });
      i = [...r, ...i], this._messages = new Map(this._messages).set(t, i), this._hasOlder = new Map(this._hasOlder).set(t, r.length === St);
    }
  }
  /** Open a conversation scrolled to a message and highlight it briefly. */
  async _jumpTo(t, e) {
    this._jumping = !0;
    try {
      if (await this._loadUntil(t, e), this._currentId !== t) {
        this._navigate(t);
        for (let i = 0; i < 30 && this._currentId !== t; i++)
          await new Promise((s) => requestAnimationFrame(s));
      }
      await this.updateComplete;
    } finally {
      this._jumping = !1;
    }
    this._stickToBottom = !1, this._flashId = e, window.clearTimeout(this._flashTimer), this._flashTimer = window.setTimeout(() => this._flashId = null, 1800), await this.updateComplete, this.renderRoot.querySelector(`.msg[data-id="${e}"]`)?.scrollIntoView({ block: "center" });
  }
  _renderSnippet(t) {
    return Re(t).map((e) => e.hit ? o`<mark>${e.text}</mark>` : o`${e.text}`);
  }
  _renderSearchResults(t) {
    if (!t.length) return o`<p class="placeholder">${this._t("search_no_results")}</p>`;
    const e = /* @__PURE__ */ new Map();
    for (const i of t) {
      const s = e.get(i.conversation_id);
      s ? s.push(i) : e.set(i.conversation_id, [i]);
    }
    return o`${[...e].map(([i, s]) => {
      const r = this._conversations.get(i);
      return o`<div class="search-group">
        <div class="search-group-title">
          ${r ? this._conversationAvatar(r, 24) : c}
          <span>${r ? this._title(r) : "…"}</span>
        </div>
        ${s.map(
        (a) => o`<button class="search-hit" @click=${() => this._jumpTo(i, a.id)}>
            <div class="row">
              <span class="name">${this._name(a.sender_id)}</span>
              <span class="time">${xt(a.created_at, this._language)}</span>
            </div>
            <div class="snippet">${this._renderSnippet(a.snippet)}</div>
          </button>`
      )}
      </div>`;
    })}`;
  }
  _renderList() {
    const t = this._sortedConversations(), e = (this._boot?.participants ?? []).filter((i) => i.user_id !== this._me && i.user_id !== w);
    return o`
      <div class="pane-list">
        <header>
          ${this.narrow ? o`<button class="icon-btn" @click=${this._toggleMenu} aria-label="Menu">${g("menu")}</button>` : c}
          <h1>${this._t("title")}</h1>
          <button class="icon-btn" @click=${() => this._sheet = { kind: "settings" }} aria-label=${this._t("settings")}>
            ${g("dots")}
          </button>
          <button class="icon-btn" @click=${() => this._sheet = { kind: "new" }} aria-label=${this._t("new_chat")}>
            ${g("compose")}
          </button>
        </header>
        <div class="search-box">
          ${g("search")}
          <input
            type="search"
            .value=${this._listQuery}
            placeholder=${this._t("search_placeholder")}
            @input=${this._onListSearch}
            @keydown=${(i) => i.key === "Escape" && this._clearListSearch()}
          />
          ${this._listQuery ? o`<button class="icon-btn small" @click=${this._clearListSearch} aria-label=${this._t("close")}>
                ${g("close")}
              </button>` : c}
        </div>
        <div class="list">
          ${this._listQuery.trim().length >= D ? this._listResults ? this._renderSearchResults(this._listResults) : c : this._renderConversations(t, e)}
        </div>
      </div>
    `;
  }
  _renderConversations(t, e) {
    return o`
          <div class="people-strip">
            ${e.map(
      (i) => o`<button class="person" @click=${() => this._openDirect(i.user_id)}>
                ${this._avatar(i.user_id, 52)}<span>${i.name.split(" ")[0]}</span>
              </button>`
    )}
          </div>
          ${t.length ? fe(
      t,
      (i) => i.id,
      (i) => this._renderConversationRow(i)
    ) : o`<p class="placeholder">${this._t("no_conversations")}</p>`}
    `;
  }
  _renderConversationRow(t) {
    const e = t.last_message, i = this._typing.get(t.id);
    let s = this._preview(e);
    e && t.kind !== "direct" && t.kind !== "system" && !e.deleted && (s = `${this._firstName(e.sender_id)}: ${s}`), i?.size && (s = this._t("typing_one", { name: this._firstName([...i.keys()][0]) }));
    const r = this._currentId === t.id, a = this._isMuted(t);
    return o`
      <button
        class="conv ${t.unread ? "unread" : ""} ${r ? "active" : ""}"
        @click=${() => this._rowClick(t)}
        @pointerdown=${(h) => this._rowPressStart(t, h)}
        @pointerup=${this._pressEnd}
        @pointerleave=${this._pressEnd}
        @pointercancel=${this._pressEnd}
        @contextmenu=${(h) => {
      h.preventDefault(), this._pressEnd(), this._convMenu = t;
    }}
      >
        ${this._conversationAvatar(t, 50)}
        <div class="body">
          <div class="row">
            <span class="name">${this._title(t)}</span>
            ${a ? o`<span class="muted-icon" title=${this._t("muted")}>${g("bellOff")}</span>` : c}
            <span class="time">${e ? xt(e.created_at, this._language) : ""}</span>
          </div>
          <div class="row">
            <span class="preview">${s}</span>
            ${t.unread ? o`<span
                  class="badge ${t.marked_unread && t.unread === 1 ? "dot" : ""} ${a ? "muted" : ""}"
                  >${t.marked_unread && t.unread === 1 ? "" : t.unread}</span
                >` : c}
          </div>
        </div>
      </button>
    `;
  }
  // -- rendering: chat ---------------------------------------------------
  _renderChat(t) {
    const e = this._messages.get(t.id), i = [...this._typing.get(t.id)?.keys() ?? []].filter((r) => r !== this._me);
    let s = "";
    if (t.kind === "direct") {
      const r = this._otherMember(t), a = [], h = r ? this._zoneLabel(r) : "";
      h && a.push(`📍 ${h}`), r && this._online.has(r) && a.push(this._t("online")), s = a.join(" · ");
    } else (t.kind === "group" || t.kind === "wall") && (s = t.members.map((r) => this._firstName(r.user_id)).join(", "));
    return o`
      <header>
        ${this.narrow ? o`<button class="icon-btn" @click=${() => this._navigate(null)} aria-label=${this._t("back")}>
              ${g("back")}
            </button>` : c}
        <button
          class="title"
          @click=${() => this._sheet = { kind: "info", addSelected: null, rename: null }}
          aria-label=${this._t("info")}
        >
          ${this._conversationAvatar(t, 36)}
          <div style="min-width:0">
            <div class="name">
              ${this._title(t)}
              ${this._isMuted(t) ? o`<span class="muted-icon" title=${this._t("muted")}>${g("bellOff")}</span>` : c}
            </div>
            ${s ? o`<div class="sub">${s}</div>` : c}
          </div>
        </button>
        <button class="icon-btn" @click=${this._openChatSearch} aria-label=${this._t("search")} title=${this._t("search")}>
          ${g("search")}
        </button>
      </header>
      ${this._chatSearch ? this._renderChatSearch(this._chatSearch) : c}
      <div class="messages" @scroll=${this._onScroll} @selectstart=${(r) => r.preventDefault()}>
        ${this._hasOlder.get(t.id) ? o`<button class="load-older" @click=${this._loadOlder}>${this._t("load_older")}</button>` : c}
        ${e === void 0 ? c : e.length ? this._renderMessages(t, e) : o`<p class="placeholder">${this._t("no_messages")}</p>`}
      </div>
      <div class="typing">
        ${i.length === 1 ? this._t("typing_one", { name: this._firstName(i[0]) }) : i.length > 1 ? this._t("typing_many", { names: i.map((r) => this._firstName(r)).join(", ") }) : ""}
      </div>
      ${t.kind === "system" ? o`<div class="read-only">${this._t("read_only")}</div>` : this._renderComposer()}
    `;
  }
  _renderChatSearch(t) {
    const e = t.results.length, i = t.query.trim().length < D || t.busy ? "" : e ? `${t.index + 1}/${e}` : this._t("search_no_results");
    return o`<div class="chat-search">
      <input
        type="search"
        .value=${t.query}
        placeholder=${this._t("search_in_chat")}
        @input=${this._onChatSearch}
        @keydown=${(s) => {
      s.key === "Enter" && this._stepChatSearch(s.shiftKey ? -1 : 1), s.key === "Escape" && (this._chatSearch = null);
    }}
      />
      <span class="count">${i}</span>
      <button
        class="icon-btn small"
        ?disabled=${t.index >= e - 1}
        @click=${() => this._stepChatSearch(1)}
        aria-label=${this._t("search_older")}
      >
        ${g("chevronUp")}
      </button>
      <button
        class="icon-btn small"
        ?disabled=${t.index <= 0}
        @click=${() => this._stepChatSearch(-1)}
        aria-label=${this._t("search_newer")}
      >
        ${g("chevronDown")}
      </button>
      <button class="icon-btn small" @click=${() => this._chatSearch = null} aria-label=${this._t("close")}>
        ${g("close")}
      </button>
    </div>`;
  }
  _renderMessages(t, e) {
    const i = [], s = t.kind !== "direct" && t.kind !== "system", r = [...e].reverse().find((a) => a.sender_id === this._me);
    return e.forEach((a, h) => {
      const l = e[h - 1], _ = e[h + 1];
      (!l || !M(l.created_at, a.created_at)) && i.push(
        o`<div class="day">
            <span>${Se(a.created_at, this._language, this._t("today"), this._t("yesterday"))}</span>
          </div>`
      );
      const p = !l || l.sender_id !== a.sender_id || a.created_at - l.created_at > 300 || !M(l.created_at, a.created_at), d = !_ || _.sender_id !== a.sender_id || _.created_at - a.created_at > 300 || !M(_.created_at, a.created_at);
      if (i.push(this._renderMessage(t, a, e, { first: p, last: d, showNames: s })), a === r) {
        const u = this._receipt(t, a);
        u && i.push(o`<div class="receipt" style="text-align:right">${u}</div>`);
      }
    }), i;
  }
  _receipt(t, e) {
    const i = t.members.filter((s) => s.user_id !== this._me && s.last_read_id >= e.id);
    return t.kind === "direct" ? i.length ? this._t("seen") : this._t("delivered") : i.length ? i.length === t.members.length - 1 ? this._t("seen") : this._t("seen_by", { names: i.map((s) => this._firstName(s.user_id)).join(", ") }) : this._t("delivered");
  }
  _renderMessage(t, e, i, s) {
    const r = e.sender_id === this._me, a = !e.deleted && !e.attachments.length && !e.reply_to && ye(e.text), h = e.reply_to ? i.find((p) => p.id === e.reply_to) : void 0, l = e.attachments.filter((p) => p.mime.startsWith("image/") || p.mime.startsWith("video/")), _ = e.attachments.filter((p) => !l.includes(p));
    return o`
      <div
        class="msg ${r ? "out" : "in"} ${s.first ? "first" : ""} ${this._flashId === e.id ? "flash" : ""}"
        data-id=${e.id}
        @pointerdown=${(p) => this._pressStart(e, p)}
        @pointerup=${this._pressEnd}
        @pointerleave=${this._pressEnd}
        @pointercancel=${this._pressEnd}
        @contextmenu=${(p) => {
      p.preventDefault(), e.deleted || (this._context = e);
    }}
      >
        ${!r && t.kind !== "direct" ? o`<div class="avatar-slot">${s.last ? this._avatar(e.sender_id, 28) : c}</div>` : c}
        <div class="stack">
          ${s.first && s.showNames && !r ? o`<div class="sender">${this._name(e.sender_id)}</div>` : c}
          ${l.length ? this._renderMedia(l) : c}
          ${e.deleted ? o`<div class="bubble deleted">${this._t("deleted_message")}</div>` : e.text || _.length || e.reply_to || e.extra?.forwarded ? o`<div class="bubble ${a ? "emoji" : ""} ${e.extra?.delivery === "urgent" ? "urgent" : ""}">
                  ${e.reply_to ? o`<div class="quote">
                        <b>${h ? this._name(h.sender_id) : ""}</b>${h ? this._preview(h) : "…"}
                      </div>` : c}
                  ${e.extra?.forwarded ? o`<div class="forwarded">↪ ${this._t("forwarded")}</div>` : c}
                  ${_.map((p) => this._renderFile(p))}
                  ${e.text ? o`<span class="text">${we(e.text).map(
      (p) => p.href ? o`<a href=${p.href} target="_blank" rel="noopener noreferrer">${p.text}</a>` : p.text
    )}</span>` : c}
                  ${a ? c : o`<span class="meta"
                        >${this._deliveryMark(e)}${e.edited_at ? `${this._t("edited")} · ` : ""}${Vt(
      e.created_at,
      this._language
    )}</span
                      >`}
                </div>` : c}
          ${this._renderReactions(e)}
        </div>
      </div>
    `;
  }
  _deliveryMark(t) {
    const e = t.extra?.delivery;
    if (e !== "silent" && e !== "urgent") return c;
    const i = this._t(e === "silent" ? "silent_message" : "urgent_message");
    return o`<span class="delivery" title=${i} aria-label=${i}>${e === "silent" ? "🔕" : "🚨"}</span> `;
  }
  _renderMedia(t) {
    return o`<div class="media-grid ${t.length > 1 ? "multi" : ""}">
      ${t.map((e) => {
      const i = e.mime.startsWith("video/"), s = e.thumb_url ?? (i ? void 0 : e.url), r = e.width && e.height && t.length === 1 ? `aspect-ratio:${e.width}/${e.height}` : "";
      return o`<button class="media-item" style=${r} @click=${() => this._viewer = e}>
          ${s ? o`<img src=${s} loading="lazy" alt="" />` : c}
          ${i ? o`<span class="play">${g("play")}</span
                ><span class="duration">${Me(e.duration)}</span>` : c}
        </button>`;
    })}
    </div>`;
  }
  _renderFile(t) {
    return o`<a class="file-chip" href=${t.url ?? "#"} target="_blank" rel="noopener" download=${t.filename}>
      ${g("file")}
      <span>${t.filename}<small>${Ae(t.size)}</small></span>
    </a>`;
  }
  _renderReactions(t) {
    const e = /* @__PURE__ */ new Map();
    for (const s of Object.values(t.reactions)) e.set(s, (e.get(s) ?? 0) + 1);
    if (!e.size) return c;
    const i = t.reactions[this._me];
    return o`<div class="reactions">
      ${[...e].map(
      ([s, r]) => o`<button class="reaction ${s === i ? "mine" : ""}" @click=${() => this._react(t, s)}>
            ${s}${r > 1 ? ` ${r}` : ""}
          </button>`
    )}
    </div>`;
  }
  _renderComposer() {
    const t = this._pending.some((s) => s.state === "uploading"), e = this._editing ? !!this._draft.trim() || this._editing.attachments.length > 0 : !t && (!!this._draft.trim() || this._pending.some((s) => s.state === "done")), i = this._editing ? "normal" : wt(this._draft).delivery;
    return o`
      <div class="composer">
        ${this._editing ? o`<div class="reply-bar">
              <div><b>${this._t("editing")}</b><br />${this._preview(this._editing)}</div>
              <button class="icon-btn" @click=${() => this._cancelEdit()} aria-label=${this._t("cancel")}>
                ${g("close")}
              </button>
            </div>` : c}
        ${this._replyTo ? o`<div class="reply-bar">
              <div>
                <b>${this._t("replying_to", { name: this._name(this._replyTo.sender_id) })}</b><br />${this._preview(this._replyTo)}
              </div>
              <button class="icon-btn" @click=${() => this._replyTo = null} aria-label=${this._t("cancel")}>
                ${g("close")}
              </button>
            </div>` : c}
        ${this._pending.length ? o`<div class="pending">
              ${this._pending.map(
      (s) => o`<div class="item">
                  ${s.prepared.previewUrl ? o`<img src=${s.prepared.previewUrl} alt="" />` : s.prepared.filename}
                  ${s.state === "uploading" ? o`<span style="position:relative">${this._t("uploading")}</span>` : c}
                  ${s.state === "error" ? o`<span style="position:relative">⚠️</span>` : c}
                  <button class="remove" @click=${() => this._removePending(s.key)}>×</button>
                </div>`
    )}
            </div>` : c}
        <div class="row">
          ${this._editing ? c : o`<label class="icon-btn" aria-label=${this._t("camera")} title=${this._t("camera")}>
            ${g("camera")}
            <input type="file" accept="image/*,video/*" capture="environment" hidden @change=${this._onFiles} />
          </label>
          <label class="icon-btn" aria-label=${this._t("gallery")} title=${this._t("gallery")}>
            ${g("plus")}
            <input type="file" multiple hidden @change=${this._onFiles} />
          </label>
          <button
            class="icon-btn quick"
            aria-label=${this._t("quick_messages")}
            title=${this._t("quick_messages")}
            @click=${() => this._sheet = { kind: "quick" }}
          >
            ${g("bolt")}
          </button>`}
          <textarea
            rows="1"
            .value=${this._draft}
            placeholder=${this._t("message_placeholder")}
            @input=${this._onInput}
            @keydown=${this._onKeyDown}
            @paste=${this._onPaste}
          ></textarea>
          <button
            class="icon-btn send ${i}"
            ?disabled=${!e}
            @click=${this._sendClick}
            @pointerdown=${this._sendPressStart}
            @pointerup=${this._pressEnd}
            @pointerleave=${this._pressEnd}
            @pointercancel=${this._pressEnd}
            @contextmenu=${(s) => {
      s.preventDefault(), e && !this._editing && (this._sendMenu = !0);
    }}
            aria-label=${this._t("send")}
          >
            ${i === "silent" ? "🔕" : i === "urgent" ? "🚨" : g("send")}
          </button>
        </div>
      </div>
    `;
  }
  // -- rendering: overlays -------------------------------------------------
  _renderContext(t) {
    const e = t.reactions[this._me], i = this._current?.kind !== "system";
    return o`<div class="context" @click=${() => this._context = null}>
      <div class="emojis" @click=${(s) => s.stopPropagation()}>
        ${Pe.map(
      (s) => o`<button class=${s === e ? "mine" : ""} @click=${() => this._react(t, s)}>${s}</button>`
    )}
      </div>
      <div class="menu" @click=${(s) => s.stopPropagation()}>
        ${i ? o`<button @click=${() => this._startReply(t)}>${this._t("reply")}</button>` : c}
        ${t.text ? o`<button @click=${() => this._copy(t)}>${this._t("copy")}</button>` : c}
        ${this._canEdit(t) ? o`<button @click=${() => this._startEdit(t)}>${this._t("edit")}</button>` : c}
        <button
          @click=${() => {
      this._context = null, this._sheet = { kind: "details", message: t };
    }}
        >
          ${this._t("details")}
        </button>
        <button
          @click=${() => {
      this._context = null, this._sheet = { kind: "forward", message: t };
    }}
        >
          ${this._t("forward")}
        </button>
        ${t.sender_id === this._me ? o`<button class="danger" @click=${() => this._deleteMessage(t)}>${this._t("delete_message")}</button>` : c}
      </div>
    </div>`;
  }
  _renderViewer(t) {
    const e = t.mime.startsWith("video/");
    return o`<div class="viewer" @click=${() => this._viewer = null}>
      ${e ? o`<video src=${t.url ?? ""} controls autoplay playsinline @click=${(i) => i.stopPropagation()}></video>` : o`<img src=${t.url ?? ""} alt="" />`}
      <button class="icon-btn close" aria-label=${this._t("cancel")}>${g("close")}</button>
    </div>`;
  }
  _renderSheet(t) {
    let e;
    switch (t.kind) {
      case "new":
        e = this._renderNewSheet();
        break;
      case "group":
        e = this._renderGroupSheet(t);
        break;
      case "info":
        e = this._renderInfoSheet(t);
        break;
      case "settings":
        e = this._renderSettingsSheet(t);
        break;
      case "forward":
        e = this._renderForwardSheet(t.message);
        break;
      case "share":
        e = this._renderShareSheet(t);
        break;
      case "quick":
        e = this._renderQuickSheet();
        break;
      case "details":
        e = this._renderDetailsSheet(t.message);
        break;
    }
    return o`<div class="scrim" @click=${() => this._sheet = null}>
      <div class="sheet" @click=${(i) => i.stopPropagation()}>${e}</div>
    </div>`;
  }
  _others() {
    return (this._boot?.participants ?? []).filter((t) => t.user_id !== this._me && t.user_id !== w);
  }
  _renderNewSheet() {
    return o`
      <h2>${this._t("new_chat")}</h2>
      <button class="option" @click=${() => this._sheet = { kind: "group", selected: /* @__PURE__ */ new Set(), name: "" }}>
        <span class="avatar" style="width:40px;height:40px;background:var(--fc-accent)">${g("group")}</span>
        <b>${this._t("new_group")}</b>
      </button>
      <h3>${this._t("people")}</h3>
      ${this._others().map(
      (t) => o`<button class="option" @click=${() => this._openDirect(t.user_id)}>
          ${this._avatar(t.user_id, 40)} ${t.name}
        </button>`
    )}
    `;
  }
  _renderGroupSheet(t) {
    const e = t.name.trim().length > 0 && t.selected.size > 0;
    return o`
      <h2>${this._t("new_group")}</h2>
      <input
        type="text"
        maxlength="64"
        placeholder=${this._t("group_name")}
        .value=${t.name}
        @input=${(i) => this._sheet = { ...t, name: i.target.value }}
      />
      <h3>${this._t("search_people")}</h3>
      ${this._personPicker(this._others(), t.selected, (i) => this._sheet = { ...t, selected: i })}
      <div class="actions">
        <button class="btn" @click=${() => this._sheet = null}>${this._t("cancel")}</button>
        <button class="btn primary" ?disabled=${!e} @click=${() => this._createGroup(t.name, t.selected)}>
          ${this._t("create")}
        </button>
      </div>
    `;
  }
  _personPicker(t, e, i) {
    return t.map(
      (s) => o`<label class="option">
        <input
          type="checkbox"
          .checked=${e.has(s.user_id)}
          @change=${(r) => {
        const a = new Set(e);
        r.target.checked ? a.add(s.user_id) : a.delete(s.user_id), i(a);
      }}
        />
        ${this._avatar(s.user_id, 36)} ${s.name}
      </label>`
    );
  }
  _renderInfoSheet(t) {
    const e = this._current;
    if (!e) return o``;
    const i = this._isMuted(e), s = e.kind === "group", r = new Set(e.members.map((h) => h.user_id)), a = this._others().filter((h) => !r.has(h.user_id));
    return o`
      <h2>${this._title(e)}</h2>
      ${s && t.rename !== null ? o`<input
              type="text"
              maxlength="64"
              .value=${t.rename}
              @input=${(h) => this._sheet = { ...t, rename: h.target.value }}
            />
            <div class="actions">
              <button class="btn" @click=${() => this._sheet = { ...t, rename: null }}>${this._t("cancel")}</button>
              <button
                class="btn primary"
                ?disabled=${!t.rename.trim()}
                @click=${async () => {
      await this._api.updateGroup(e.id, { name: t.rename }).catch(() => this._showToast(this._t("error"))), this._sheet = { ...t, rename: null };
    }}
              >
                ${this._t("save")}
              </button>
            </div>` : c}
      ${e.kind !== "system" ? o`<h3>${this._t("members")}</h3>
            ${e.members.map(
      (h) => o`<div class="option">
                ${this._avatar(h.user_id, 36)} ${this._name(h.user_id)}
                ${this._zoneLabel(h.user_id) ? o`<span class="zone">📍 ${this._zoneLabel(h.user_id)}</span>` : c}
              </div>`
    )}` : c}
      ${s && t.addSelected !== null ? o`<h3>${this._t("add_members")}</h3>
            ${this._personPicker(a, t.addSelected, (h) => this._sheet = { ...t, addSelected: h })}
            <div class="actions">
              <button class="btn" @click=${() => this._sheet = { ...t, addSelected: null }}>${this._t("cancel")}</button>
              <button
                class="btn primary"
                ?disabled=${!t.addSelected.size}
                @click=${async () => {
      await this._api.updateGroup(e.id, { add_members: [...t.addSelected] }).catch(() => this._showToast(this._t("error"))), this._sheet = { ...t, addSelected: null };
    }}
              >
                ${this._t("save")}
              </button>
            </div>` : c}
      <h3>${this._t("settings")}</h3>
      <button
        class="option"
        @click=${async () => {
      await this._api.mute(e.id, !i).catch(() => this._showToast(this._t("error")));
    }}
      >
        ${g("bellOff")} ${i ? this._t("unmute") : this._t("mute")}
      </button>
      ${s ? o`
            <button class="option" @click=${() => this._sheet = { ...t, rename: e.name ?? "" }}>
              ${g("compose")} ${this._t("group_name")}
            </button>
            ${a.length ? o`<button class="option" @click=${() => this._sheet = { ...t, addSelected: /* @__PURE__ */ new Set() }}>
                  ${g("plus")} ${this._t("add_members")}
                </button>` : c}
            <button
              class="option danger"
              @click=${async () => {
      window.confirm(this._t("confirm_leave")) && (await this._api.leaveGroup(e.id).catch(() => this._showToast(this._t("error"))), this._sheet = null, this._removeConversation(e.id));
    }}
            >
              ${this._t("leave_group")}
            </button>
            ${this._boot?.is_admin ? o`<button
                  class="option danger"
                  @click=${async () => {
      window.confirm(this._t("confirm_delete")) && (await this._api.deleteGroup(e.id).catch(() => this._showToast(this._t("error"))), this._sheet = null, this._removeConversation(e.id));
    }}
                >
                  ${this._t("delete_group")}
                </button>` : c}
          ` : c}
    `;
  }
  _renderShareSheet(t) {
    const e = this._sortedConversations().filter((s) => s.kind !== "system"), i = t.text.trim();
    return o`
      <h2>${this._t("share_title")}</h2>
      <textarea
        class="quick-edit share-edit"
        rows="3"
        .value=${t.text}
        @input=${(s) => this._sheet = { ...t, text: s.target.value }}
      ></textarea>
      ${e.map(
      (s) => o`<button class="option" ?disabled=${!i} @click=${() => this._sendShare(t.share, i, s.id)}>
          ${this._conversationAvatar(s, 40)} ${this._title(s)}
        </button>`
    )}
      <div class="actions">
        <button class="btn" @click=${() => this._dismissShare(t.share)}>${this._t("share_dismiss")}</button>
      </div>
    `;
  }
  _renderForwardSheet(t) {
    const e = this._sortedConversations().filter((i) => i.kind !== "system");
    return o`
      <h2>${this._t("forward_to")}</h2>
      ${e.map(
      (i) => o`<button class="option" @click=${() => this._forward(t, i.id)}>
          ${this._conversationAvatar(i, 40)} ${this._title(i)}
        </button>`
    )}
    `;
  }
  _renderDetailsSheet(t) {
    const e = t.extra?.location, i = (a) => new Date(a * 1e3).toLocaleString(this._language, { dateStyle: "medium", timeStyle: "short" }), s = e?.lat !== void 0 && e?.lon !== void 0, r = e ? e.zone ?? (e.state === "not_home" ? this._t("away") : e.state) : "";
    return o`
      <h2>${this._t("details")}</h2>
      <dl class="details">
        <dt>${this._t("sent_at")}</dt>
        <dd>${this._name(t.sender_id)}, ${i(t.created_at)}</dd>
        ${e ? o`<dt>${this._t("location")}</dt>
              <dd>📍 ${r}</dd>
              ${s ? o`<dt>${this._t("coordinates")}</dt>
                    <dd>
                      ${e.lat.toFixed(5)}, ${e.lon.toFixed(5)}
                      ${e.accuracy !== void 0 ? this._t("accuracy", { m: String(e.accuracy) }) : ""}
                      <br /><small>${this._t("position_age", { time: i(e.updated) })}</small>
                    </dd>` : c}` : o`<dt>${this._t("location")}</dt>
              <dd>${this._t("no_location")}</dd>`}
      </dl>
      ${s ? o`<div class="actions">
            <a
              class="btn primary"
              target="_blank"
              rel="noopener"
              href="https://www.openstreetmap.org/?mlat=${e.lat}&mlon=${e.lon}#map=17/${e.lat}/${e.lon}"
              >${this._t("open_map")}</a
            >
          </div>` : c}
    `;
  }
  _renderQuickSheet() {
    return o`
      <h2>${this._t("quick_messages")}</h2>
      ${this._quickMessages().map(
      (t) => o`<button class="option quick-option" @click=${() => this._sendQuick(t)}>${t}</button>`
    )}
      <div class="actions">
        <button class="btn" @click=${() => this._sheet = { kind: "settings" }}>${this._t("quick_messages_edit")}</button>
      </div>
    `;
  }
  _renderSettingsSheet(t) {
    const e = this.getAttribute("theme") ?? "classic", i = [
      { id: "classic", label: this._t("theme_classic"), colors: ["#ffffff", "#e9e9eb", "#0a84ff"] },
      { id: "green", label: this._t("theme_green"), colors: ["#efeae2", "#ffffff", "#d9fdd3"] },
      { id: "midnight", label: this._t("theme_midnight"), colors: ["#0d0f1a", "#23273d", "#8b5cff"] }
    ];
    return o`
      <h2>${this._t("settings")}</h2>
      <h3>${this._t("theme")}</h3>
      <div class="theme-row">
        ${i.map(
      (s) => o`<button
            class="theme-swatch ${e === s.id ? "selected" : ""}"
            style="background:${s.colors[0]};color:${s.id === "midnight" ? "#eef0ff" : "#111"}"
            @click=${() => this._setTheme(s.id)}
          >
            <div class="demo"><i style="background:${s.colors[1]}"></i><i style="background:${s.colors[2]}"></i></div>
            ${s.label}
          </button>`
    )}
      </div>
      <h3>${this._t("location")}</h3>
      <label class="option">
        <input
          type="checkbox"
          .checked=${this._sharesLocation()}
          @change=${(s) => this._setShareLocation(s.target.checked)}
        />
        ${this._t("share_location")}
      </label>
      <p class="hint">${this._t("share_location_hint")}</p>
      <h3>${this._t("quick_messages")}</h3>
      <p class="hint">${this._t("quick_messages_hint")}</p>
      <textarea
        class="quick-edit"
        rows="8"
        .value=${t.quickDraft ?? this._quickMessages().join(`
`)}
        @input=${(s) => this._sheet = { ...t, quickDraft: s.target.value }}
      ></textarea>
      <div class="actions">
        <button class="btn" @click=${() => this._saveQuickMessages(void 0, !0)}>
          ${this._t("quick_messages_reset")}
        </button>
        <button
          class="btn primary"
          ?disabled=${t.quickDraft === void 0}
          @click=${() => this._saveQuickMessages(t.quickDraft)}
        >
          ${this._t("save")}
        </button>
      </div>
    `;
  }
};
N.styles = [ve, $e], N.properties = {
  hass: { attribute: !1 },
  narrow: { type: Boolean, reflect: !0 },
  route: { attribute: !1 },
  panel: { attribute: !1 },
  _boot: { state: !0 },
  _error: { state: !0 },
  _conversations: { state: !0 },
  _messages: { state: !0 },
  _typing: { state: !0 },
  _online: { state: !0 },
  _replyTo: { state: !0 },
  _editing: { state: !0 },
  _pending: { state: !0 },
  _draft: { state: !0 },
  _sheet: { state: !0 },
  _context: { state: !0 },
  _convMenu: { state: !0 },
  _sendMenu: { state: !0 },
  _viewer: { state: !0 },
  _toast: { state: !0 },
  _hasOlder: { state: !0 },
  _listQuery: { state: !0 },
  _listResults: { state: !0 },
  _chatSearch: { state: !0 },
  _flashId: { state: !0 },
  _shares: { state: !0 }
};
let Y = N;
customElements.get("family-chat-panel") || customElements.define("family-chat-panel", Y);
export {
  Y as FamilyChatPanel
};
