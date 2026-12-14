/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const D = globalThis, tt = D.ShadowRoot && (D.ShadyCSS === void 0 || D.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, et = Symbol(), rt = /* @__PURE__ */ new WeakMap();
let Ct = class {
  constructor(t, e, i) {
    if (this._$cssResult$ = !0, i !== et) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = t, this.t = e;
  }
  get styleSheet() {
    let t = this.o;
    const e = this.t;
    if (tt && t === void 0) {
      const i = e !== void 0 && e.length === 1;
      i && (t = rt.get(e)), t === void 0 && ((this.o = t = new CSSStyleSheet()).replaceSync(this.cssText), i && rt.set(e, t));
    }
    return t;
  }
  toString() {
    return this.cssText;
  }
};
const Nt = (n) => new Ct(typeof n == "string" ? n : n + "", void 0, et), zt = (n, ...t) => {
  const e = n.length === 1 ? n[0] : t.reduce((i, s, a) => i + ((r) => {
    if (r._$cssResult$ === !0) return r.cssText;
    if (typeof r == "number") return r;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + r + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(s) + n[a + 1], n[0]);
  return new Ct(e, n, et);
}, qt = (n, t) => {
  if (tt) n.adoptedStyleSheets = t.map((e) => e instanceof CSSStyleSheet ? e : e.styleSheet);
  else for (const e of t) {
    const i = document.createElement("style"), s = D.litNonce;
    s !== void 0 && i.setAttribute("nonce", s), i.textContent = e.cssText, n.appendChild(i);
  }
}, ot = tt ? (n) => n : (n) => n instanceof CSSStyleSheet ? ((t) => {
  let e = "";
  for (const i of t.cssRules) e += i.cssText;
  return Nt(e);
})(n) : n;
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { is: It, defineProperty: Gt, getOwnPropertyDescriptor: Bt, getOwnPropertyNames: Ft, getOwnPropertySymbols: Kt, getPrototypeOf: Wt } = Object, q = globalThis, lt = q.trustedTypes, Zt = lt ? lt.emptyScript : "", Qt = q.reactiveElementPolyfillSupport, L = (n, t) => n, Q = { toAttribute(n, t) {
  switch (t) {
    case Boolean:
      n = n ? Zt : null;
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
} }, Tt = (n, t) => !It(n, t), ct = { attribute: !0, type: String, converter: Q, reflect: !1, useDefault: !1, hasChanged: Tt };
Symbol.metadata ??= Symbol("metadata"), q.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let A = class extends HTMLElement {
  static addInitializer(t) {
    this._$Ei(), (this.l ??= []).push(t);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(t, e = ct) {
    if (e.state && (e.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(t) && ((e = Object.create(e)).wrapped = !0), this.elementProperties.set(t, e), !e.noAccessor) {
      const i = Symbol(), s = this.getPropertyDescriptor(t, i, e);
      s !== void 0 && Gt(this.prototype, t, s);
    }
  }
  static getPropertyDescriptor(t, e, i) {
    const { get: s, set: a } = Bt(this.prototype, t) ?? { get() {
      return this[e];
    }, set(r) {
      this[e] = r;
    } };
    return { get: s, set(r) {
      const l = s?.call(this);
      a?.call(this, r), this.requestUpdate(t, l, i);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(t) {
    return this.elementProperties.get(t) ?? ct;
  }
  static _$Ei() {
    if (this.hasOwnProperty(L("elementProperties"))) return;
    const t = Wt(this);
    t.finalize(), t.l !== void 0 && (this.l = [...t.l]), this.elementProperties = new Map(t.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(L("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(L("properties"))) {
      const e = this.properties, i = [...Ft(e), ...Kt(e)];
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
      for (const s of i) e.unshift(ot(s));
    } else t !== void 0 && e.push(ot(t));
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
    return qt(t, this.constructor.elementStyles), t;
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
      const a = (i.converter?.toAttribute !== void 0 ? i.converter : Q).toAttribute(e, i.type);
      this._$Em = t, a == null ? this.removeAttribute(s) : this.setAttribute(s, a), this._$Em = null;
    }
  }
  _$AK(t, e) {
    const i = this.constructor, s = i._$Eh.get(t);
    if (s !== void 0 && this._$Em !== s) {
      const a = i.getPropertyOptions(s), r = typeof a.converter == "function" ? { fromAttribute: a.converter } : a.converter?.fromAttribute !== void 0 ? a.converter : Q;
      this._$Em = s;
      const l = r.fromAttribute(e, a.type);
      this[s] = l ?? this._$Ej?.get(s) ?? l, this._$Em = null;
    }
  }
  requestUpdate(t, e, i, s = !1, a) {
    if (t !== void 0) {
      const r = this.constructor;
      if (s === !1 && (a = this[t]), i ??= r.getPropertyOptions(t), !((i.hasChanged ?? Tt)(a, e) || i.useDefault && i.reflect && a === this._$Ej?.get(t) && !this.hasAttribute(r._$Eu(t, i)))) return;
      this.C(t, e, i);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(t, e, { useDefault: i, reflect: s, wrapped: a }, r) {
    i && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(t) && (this._$Ej.set(t, r ?? e ?? this[t]), a !== !0 || r !== void 0) || (this._$AL.has(t) || (this.hasUpdated || i || (e = void 0), this._$AL.set(t, e)), s === !0 && this._$Em !== t && (this._$Eq ??= /* @__PURE__ */ new Set()).add(t));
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
        for (const [s, a] of this._$Ep) this[s] = a;
        this._$Ep = void 0;
      }
      const i = this.constructor.elementProperties;
      if (i.size > 0) for (const [s, a] of i) {
        const { wrapped: r } = a, l = this[s];
        r !== !0 || this._$AL.has(s) || l === void 0 || this.C(s, void 0, a, l);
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
A.elementStyles = [], A.shadowRootOptions = { mode: "open" }, A[L("elementProperties")] = /* @__PURE__ */ new Map(), A[L("finalized")] = /* @__PURE__ */ new Map(), Qt?.({ ReactiveElement: A }), (q.reactiveElementVersions ??= []).push("2.1.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const it = globalThis, ht = (n) => n, U = it.trustedTypes, dt = U ? U.createPolicy("lit-html", { createHTML: (n) => n }) : void 0, Et = "$lit$", v = `lit$${Math.random().toFixed(9).slice(2)}$`, Lt = "?" + v, Yt = `<${Lt}>`, k = document, H = () => k.createComment(""), P = (n) => n === null || typeof n != "object" && typeof n != "function", st = Array.isArray, Jt = (n) => st(n) || typeof n?.[Symbol.iterator] == "function", B = `[ 	
\f\r]`, T = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, _t = /-->/g, pt = />/g, $ = RegExp(`>|${B}(?:([^\\s"'>=/]+)(${B}*=${B}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), ut = /'/g, mt = /"/g, Rt = /^(?:script|style|textarea|title)$/i, Ht = (n) => (t, ...e) => ({ _$litType$: n, strings: t, values: e }), o = Ht(1), Xt = Ht(2), S = Symbol.for("lit-noChange"), h = Symbol.for("lit-nothing"), gt = /* @__PURE__ */ new WeakMap(), x = k.createTreeWalker(k, 129);
function Pt(n, t) {
  if (!st(n) || !n.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return dt !== void 0 ? dt.createHTML(t) : t;
}
const te = (n, t) => {
  const e = n.length - 1, i = [];
  let s, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", r = T;
  for (let l = 0; l < e; l++) {
    const c = n[l];
    let _, p, d = -1, u = 0;
    for (; u < c.length && (r.lastIndex = u, p = r.exec(c), p !== null); ) u = r.lastIndex, r === T ? p[1] === "!--" ? r = _t : p[1] !== void 0 ? r = pt : p[2] !== void 0 ? (Rt.test(p[2]) && (s = RegExp("</" + p[2], "g")), r = $) : p[3] !== void 0 && (r = $) : r === $ ? p[0] === ">" ? (r = s ?? T, d = -1) : p[1] === void 0 ? d = -2 : (d = r.lastIndex - p[2].length, _ = p[1], r = p[3] === void 0 ? $ : p[3] === '"' ? mt : ut) : r === mt || r === ut ? r = $ : r === _t || r === pt ? r = T : (r = $, s = void 0);
    const g = r === $ && n[l + 1].startsWith("/>") ? " " : "";
    a += r === T ? c + Yt : d >= 0 ? (i.push(_), c.slice(0, d) + Et + c.slice(d) + v + g) : c + v + (d === -2 ? l : g);
  }
  return [Pt(n, a + (n[e] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), i];
};
class j {
  constructor({ strings: t, _$litType$: e }, i) {
    let s;
    this.parts = [];
    let a = 0, r = 0;
    const l = t.length - 1, c = this.parts, [_, p] = te(t, e);
    if (this.el = j.createElement(_, i), x.currentNode = this.el.content, e === 2 || e === 3) {
      const d = this.el.content.firstChild;
      d.replaceWith(...d.childNodes);
    }
    for (; (s = x.nextNode()) !== null && c.length < l; ) {
      if (s.nodeType === 1) {
        if (s.hasAttributes()) for (const d of s.getAttributeNames()) if (d.endsWith(Et)) {
          const u = p[r++], g = s.getAttribute(d).split(v), f = /([.?@])?(.*)/.exec(u);
          c.push({ type: 1, index: a, name: f[2], strings: g, ctor: f[1] === "." ? ie : f[1] === "?" ? se : f[1] === "@" ? ae : I }), s.removeAttribute(d);
        } else d.startsWith(v) && (c.push({ type: 6, index: a }), s.removeAttribute(d));
        if (Rt.test(s.tagName)) {
          const d = s.textContent.split(v), u = d.length - 1;
          if (u > 0) {
            s.textContent = U ? U.emptyScript : "";
            for (let g = 0; g < u; g++) s.append(d[g], H()), x.nextNode(), c.push({ type: 2, index: ++a });
            s.append(d[u], H());
          }
        }
      } else if (s.nodeType === 8) if (s.data === Lt) c.push({ type: 2, index: a });
      else {
        let d = -1;
        for (; (d = s.data.indexOf(v, d + 1)) !== -1; ) c.push({ type: 7, index: a }), d += v.length - 1;
      }
      a++;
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
  const a = P(t) ? void 0 : t._$litDirective$;
  return s?.constructor !== a && (s?._$AO?.(!1), a === void 0 ? s = void 0 : (s = new a(n), s._$AT(n, e, i)), i !== void 0 ? (e._$Co ??= [])[i] = s : e._$Cl = s), s !== void 0 && (t = C(n, s._$AS(n, t.values), s, i)), t;
}
class ee {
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
    x.currentNode = s;
    let a = x.nextNode(), r = 0, l = 0, c = i[0];
    for (; c !== void 0; ) {
      if (r === c.index) {
        let _;
        c.type === 2 ? _ = new z(a, a.nextSibling, this, t) : c.type === 1 ? _ = new c.ctor(a, c.name, c.strings, this, t) : c.type === 6 && (_ = new ne(a, this, t)), this._$AV.push(_), c = i[++l];
      }
      r !== c?.index && (a = x.nextNode(), r++);
    }
    return x.currentNode = k, s;
  }
  p(t) {
    let e = 0;
    for (const i of this._$AV) i !== void 0 && (i.strings !== void 0 ? (i._$AI(t, i, e), e += i.strings.length - 2) : i._$AI(t[e])), e++;
  }
}
class z {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(t, e, i, s) {
    this.type = 2, this._$AH = h, this._$AN = void 0, this._$AA = t, this._$AB = e, this._$AM = i, this.options = s, this._$Cv = s?.isConnected ?? !0;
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
    t = C(this, t, e), P(t) ? t === h || t == null || t === "" ? (this._$AH !== h && this._$AR(), this._$AH = h) : t !== this._$AH && t !== S && this._(t) : t._$litType$ !== void 0 ? this.$(t) : t.nodeType !== void 0 ? this.T(t) : Jt(t) ? this.k(t) : this._(t);
  }
  O(t) {
    return this._$AA.parentNode.insertBefore(t, this._$AB);
  }
  T(t) {
    this._$AH !== t && (this._$AR(), this._$AH = this.O(t));
  }
  _(t) {
    this._$AH !== h && P(this._$AH) ? this._$AA.nextSibling.data = t : this.T(k.createTextNode(t)), this._$AH = t;
  }
  $(t) {
    const { values: e, _$litType$: i } = t, s = typeof i == "number" ? this._$AC(t) : (i.el === void 0 && (i.el = j.createElement(Pt(i.h, i.h[0]), this.options)), i);
    if (this._$AH?._$AD === s) this._$AH.p(e);
    else {
      const a = new ee(s, this), r = a.u(this.options);
      a.p(e), this.T(r), this._$AH = a;
    }
  }
  _$AC(t) {
    let e = gt.get(t.strings);
    return e === void 0 && gt.set(t.strings, e = new j(t)), e;
  }
  k(t) {
    st(this._$AH) || (this._$AH = [], this._$AR());
    const e = this._$AH;
    let i, s = 0;
    for (const a of t) s === e.length ? e.push(i = new z(this.O(H()), this.O(H()), this, this.options)) : i = e[s], i._$AI(a), s++;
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
  constructor(t, e, i, s, a) {
    this.type = 1, this._$AH = h, this._$AN = void 0, this.element = t, this.name = e, this._$AM = s, this.options = a, i.length > 2 || i[0] !== "" || i[1] !== "" ? (this._$AH = Array(i.length - 1).fill(new String()), this.strings = i) : this._$AH = h;
  }
  _$AI(t, e = this, i, s) {
    const a = this.strings;
    let r = !1;
    if (a === void 0) t = C(this, t, e, 0), r = !P(t) || t !== this._$AH && t !== S, r && (this._$AH = t);
    else {
      const l = t;
      let c, _;
      for (t = a[0], c = 0; c < a.length - 1; c++) _ = C(this, l[i + c], e, c), _ === S && (_ = this._$AH[c]), r ||= !P(_) || _ !== this._$AH[c], _ === h ? t = h : t !== h && (t += (_ ?? "") + a[c + 1]), this._$AH[c] = _;
    }
    r && !s && this.j(t);
  }
  j(t) {
    t === h ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, t ?? "");
  }
}
class ie extends I {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(t) {
    this.element[this.name] = t === h ? void 0 : t;
  }
}
class se extends I {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(t) {
    this.element.toggleAttribute(this.name, !!t && t !== h);
  }
}
class ae extends I {
  constructor(t, e, i, s, a) {
    super(t, e, i, s, a), this.type = 5;
  }
  _$AI(t, e = this) {
    if ((t = C(this, t, e, 0) ?? h) === S) return;
    const i = this._$AH, s = t === h && i !== h || t.capture !== i.capture || t.once !== i.once || t.passive !== i.passive, a = t !== h && (i === h || s);
    s && this.element.removeEventListener(this.name, this, i), a && this.element.addEventListener(this.name, this, t), this._$AH = t;
  }
  handleEvent(t) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, t) : this._$AH.handleEvent(t);
  }
}
class ne {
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
const re = { I: z }, oe = it.litHtmlPolyfillSupport;
oe?.(j, z), (it.litHtmlVersions ??= []).push("3.3.3");
const le = (n, t, e) => {
  const i = e?.renderBefore ?? t;
  let s = i._$litPart$;
  if (s === void 0) {
    const a = e?.renderBefore ?? null;
    i._$litPart$ = s = new z(t.insertBefore(H(), a), a, void 0, e ?? {});
  }
  return s._$AI(n), s;
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const at = globalThis;
let R = class extends A {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const t = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= t.firstChild, t;
  }
  update(t) {
    const e = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(t), this._$Do = le(e, this.renderRoot, this.renderOptions);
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
R._$litElement$ = !0, R.finalized = !0, at.litElementHydrateSupport?.({ LitElement: R });
const ce = at.litElementPolyfillSupport;
ce?.({ LitElement: R });
(at.litElementVersions ??= []).push("4.2.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const he = { CHILD: 2 }, de = (n) => (...t) => ({ _$litDirective$: n, values: t });
let _e = class {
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
const { I: pe } = re, ft = (n) => n, bt = () => document.createComment(""), E = (n, t, e) => {
  const i = n._$AA.parentNode, s = t === void 0 ? n._$AB : t._$AA;
  if (e === void 0) {
    const a = i.insertBefore(bt(), s), r = i.insertBefore(bt(), s);
    e = new pe(a, r, n, n.options);
  } else {
    const a = e._$AB.nextSibling, r = e._$AM, l = r !== n;
    if (l) {
      let c;
      e._$AQ?.(n), e._$AM = n, e._$AP !== void 0 && (c = n._$AU) !== r._$AU && e._$AP(c);
    }
    if (a !== s || l) {
      let c = e._$AA;
      for (; c !== a; ) {
        const _ = ft(c).nextSibling;
        ft(i).insertBefore(c, s), c = _;
      }
    }
  }
  return e;
}, y = (n, t, e = n) => (n._$AI(t, e), n), ue = {}, me = (n, t = ue) => n._$AH = t, ge = (n) => n._$AH, F = (n) => {
  n._$AR(), n._$AA.remove();
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const vt = (n, t, e) => {
  const i = /* @__PURE__ */ new Map();
  for (let s = t; s <= e; s++) i.set(n[s], s);
  return i;
}, fe = de(class extends _e {
  constructor(n) {
    if (super(n), n.type !== he.CHILD) throw Error("repeat() can only be used in text expressions");
  }
  dt(n, t, e) {
    let i;
    e === void 0 ? e = t : t !== void 0 && (i = t);
    const s = [], a = [];
    let r = 0;
    for (const l of n) s[r] = i ? i(l, r) : r, a[r] = e(l, r), r++;
    return { values: a, keys: s };
  }
  render(n, t, e) {
    return this.dt(n, t, e).values;
  }
  update(n, [t, e, i]) {
    const s = ge(n), { values: a, keys: r } = this.dt(t, e, i);
    if (!Array.isArray(s)) return this.ut = r, a;
    const l = this.ut ??= [], c = [];
    let _, p, d = 0, u = s.length - 1, g = 0, f = a.length - 1;
    for (; d <= u && g <= f; ) if (s[d] === null) d++;
    else if (s[u] === null) u--;
    else if (l[d] === r[g]) c[g] = y(s[d], a[g]), d++, g++;
    else if (l[u] === r[f]) c[f] = y(s[u], a[f]), u--, f--;
    else if (l[d] === r[f]) c[f] = y(s[d], a[f]), E(n, c[f + 1], s[d]), d++, f--;
    else if (l[u] === r[g]) c[g] = y(s[u], a[g]), E(n, s[d], s[u]), u--, g++;
    else if (_ === void 0 && (_ = vt(r, g, f), p = vt(l, d, u)), _.has(l[d])) if (_.has(l[u])) {
      const b = p.get(r[g]), G = b !== void 0 ? s[b] : null;
      if (G === null) {
        const nt = E(n, s[d]);
        y(nt, a[g]), c[g] = nt;
      } else c[g] = y(G, a[g]), E(n, s[d], G), s[b] = null;
      g++;
    } else F(s[u]), u--;
    else F(s[d]), d++;
    for (; g <= f; ) {
      const b = E(n, c[f + 1]);
      y(b, a[g]), c[g++] = b;
    }
    for (; d <= u; ) {
      const b = s[d++];
      b !== null && F(b);
    }
    return this.ut = r, me(n, c), S;
  }
});
class be {
  constructor(t) {
    this.hass = t;
  }
  call(t, e = {}) {
    return this.hass().connection.sendMessagePromise({ type: `family_chat/${t}`, ...e });
  }
  /**
   * A token for Home Assistant's own map tile proxy (core `map_tiles`, 2026.10+),
   * the same one its map card uses. Undefined on an older core.
   */
  async mapTilesToken() {
    try {
      return (await this.hass().connection.sendMessagePromise({
        type: "map_tiles/access_token"
      })).token;
    } catch {
      return;
    }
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
  send(t, e, i, s, a = "normal") {
    return this.call("messages/send", {
      conversation_id: t,
      text: e,
      reply_to: i,
      attachment_ids: s,
      delivery: a
    });
  }
  sendShare(t, e, i) {
    return this.call("shares/send", { share_id: t, conversation_id: e, text: i });
  }
  dismissShare(t) {
    return this.call("shares/dismiss", { share_id: t });
  }
  gameCreate(t, e, i, s) {
    return this.call("game/create", { conversation_id: t, game: e, options: i, ...s ? { setup: s } : {} });
  }
  gameGet(t) {
    return this.call("game/get", { game_id: t });
  }
  gameRespond(t, e) {
    return this.call("game/respond", { game_id: t, action: e });
  }
  gameMove(t, e) {
    return this.call("game/move", { game_id: t, move: e });
  }
  gameResign(t) {
    return this.call("game/resign", { game_id: t });
  }
  gameDraw(t, e) {
    return this.call("game/draw", { game_id: t, action: e });
  }
  map() {
    return this.call("map");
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
  clearHistory(t, e = !1) {
    return this.call("conversations/clear", { conversation_id: t, everyone: e });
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
    const a = new FormData();
    a.append("conversation_id", t), s.width && a.append("width", String(Math.round(s.width))), s.height && a.append("height", String(Math.round(s.height))), s.duration && a.append("duration", String(s.duration)), s.thumbnail && a.append("thumbnail", s.thumbnail, "thumb.jpg"), a.append("file", e, i);
    const r = await this.hass().fetchWithAuth("/api/family_chat/upload", { method: "POST", body: a });
    if (!r.ok) {
      let l = String(r.status);
      try {
        l = (await r.json()).error ?? l;
      } catch {
      }
      throw new Error(l);
    }
    return r.json();
  }
}
const jt = {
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
  clear_for_me: "Clear history for me",
  clear_for_everyone: "Clear chat for everyone",
  confirm_clear_for_me: "Clear the messages so far from your view? The others keep them.",
  confirm_clear_for_everyone: "Delete every message, photo and game in this chat for everyone? This cannot be undone.",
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
  open_map: "Show on the map",
  family_map: "Family map",
  map_nobody: "Nobody is sharing their location right now",
  message_sent_here: "Sent from here",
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
  confirm_delete_message: "Delete this message for everyone?",
  games: "Games",
  game_invite: "Invite",
  game_tictactoe: "Tic-tac-toe",
  game_connect4: "Connect four",
  game_reversi: "Reversi",
  game_battleship: "Battleship",
  game_dots: "Dots and boxes",
  game_chess: "Chess",
  game_rps: "Rock, paper, scissors",
  game_opt_rounds: "Best of {n}",
  game_opt_gomoku: "15×15, five in a row",
  game_waiting: "Waiting for {name}",
  game_invited_you: "{name} invites you",
  game_accept: "Play",
  game_decline: "Not now",
  game_your_turn: "Your turn",
  game_their_turn: "{name}'s turn",
  game_won: "You won! 🏆",
  game_lost: "{name} won",
  game_draw: "Draw",
  game_declined: "Declined",
  game_cancelled: "Cancelled",
  game_open: "Open",
  game_quiz: "Quiz",
  game_wordguess: "Word guess",
  game_dice: "Dice poker",
  game_whoami: "Who am I?",
  game_start_group: "Start",
  game_group_hint: "Group games: whoever wants to play joins on the card.",
  game_lang_en: "English",
  game_lang_hu: "Magyar",
  game_opt_questions: "{n} questions",
  game_opt_words: "{n} words",
  game_opt_lives: "{n} lives",
  game_topic_mixed: "Mixed",
  game_topic_geography: "Geography",
  game_topic_nature: "Nature",
  game_topic_science: "Science",
  game_topic_history: "History",
  game_topic_culture: "Arts and books",
  game_topic_sport: "Sport",
  game_topic_food: "Food",
  game_topic_general: "Everyday",
  game_setup_word: "Your own word (optional; then you don't guess)",
  game_setup_word_hint: "Hint for your word (optional)",
  game_setup_secret: "Who or what are you? (only you see it)",
  game_setup_secret_hint: "Hint, e.g. a person or an animal (optional)",
  game_setup_needed: "Fill in the secret first",
  game_join: "Join",
  game_leave: "Leave",
  game_lobby_host: "{n} joined · start when everyone is in",
  game_lobby_waiting: "{n} joined · waiting for more",
  game_lobby_open: "{name} starts a game · {n} joined",
  game_lobby_in: "You're in · {n} joined",
  game_waiting_many: "Waiting for {names}"
}, ve = {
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
  clear_for_me: "Előzmények törlése nálam",
  clear_for_everyone: "Chat ürítése mindenkinél",
  confirm_clear_for_me: "Eltünteted az eddigi üzeneteket a saját nézetedből? A többieknél megmaradnak.",
  confirm_clear_for_everyone: "Törlöd a chat összes üzenetét, fotóját és játékát mindenkinél? Ez nem vonható vissza.",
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
  open_map: "Megnyitás a térképen",
  family_map: "Családi térkép",
  map_nobody: "Most senki nem osztja meg a helyét",
  message_sent_here: "Innen küldték",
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
  confirm_delete_message: "Törlöd ezt az üzenetet mindenkinél?",
  games: "Játékok",
  game_invite: "Meghívás",
  game_tictactoe: "Amőba",
  game_connect4: "Négy a sorban",
  game_reversi: "Reversi",
  game_battleship: "Torpedó",
  game_dots: "Pötty és doboz",
  game_chess: "Sakk",
  game_rps: "Kő, papír, olló",
  game_opt_rounds: "{n} játszmás",
  game_opt_gomoku: "15×15, öt egy sorban",
  game_waiting: "Várjuk: {name}",
  game_invited_you: "{name} meghívott",
  game_accept: "Játszom",
  game_decline: "Most nem",
  game_your_turn: "Te jössz",
  game_their_turn: "{name} jön",
  game_won: "Nyertél! 🏆",
  game_lost: "{name} nyert",
  game_draw: "Döntetlen",
  game_declined: "Elutasítva",
  game_cancelled: "Visszavonva",
  game_open: "Megnyitás",
  game_quiz: "Kvíz",
  game_wordguess: "Szókitaláló",
  game_dice: "Kockapóker",
  game_whoami: "Ki vagyok én?",
  game_start_group: "Indítás",
  game_group_hint: "Csoportos játékok: aki játszani szeretne, a kártyán csatlakozik.",
  game_lang_en: "English",
  game_lang_hu: "Magyar",
  game_opt_questions: "{n} kérdés",
  game_opt_words: "{n} szó",
  game_opt_lives: "{n} élet",
  game_topic_mixed: "Vegyes",
  game_topic_geography: "Földrajz",
  game_topic_nature: "Természet",
  game_topic_science: "Tudomány",
  game_topic_history: "Történelem",
  game_topic_culture: "Művészet és irodalom",
  game_topic_sport: "Sport",
  game_topic_food: "Ételek",
  game_topic_general: "Hétköznapok",
  game_setup_word: "Saját szó (nem kötelező; ilyenkor te nem tippelsz)",
  game_setup_word_hint: "Segítség a szóhoz (nem kötelező)",
  game_setup_secret: "Ki vagy mi vagy? (csak te látod)",
  game_setup_secret_hint: "Segítség, pl. személy vagy állat (nem kötelező)",
  game_setup_needed: "Előbb add meg, kire gondolsz",
  game_join: "Beszállok",
  game_leave: "Kiszállok",
  game_lobby_host: "{n} csatlakozott · indítsd, ha mindenki itt van",
  game_lobby_waiting: "{n} csatlakozott · várunk még játékosokra",
  game_lobby_open: "{name} játékot indít · {n} csatlakozott",
  game_lobby_in: "Benne vagy · {n} csatlakozott",
  game_waiting_many: "Várjuk: {names}"
}, Vt = { en: jt, hu: ve };
function Ot(n) {
  const t = (n ?? "en").toLowerCase().split("-")[0];
  return t in Vt ? t : "en";
}
function $t(n) {
  const t = Vt[Ot(n)];
  return (e, i) => {
    let s = t[e] ?? jt[e] ?? e;
    if (i)
      for (const [a, r] of Object.entries(i))
        s = s.replaceAll(`{${a}}`, r);
    return s;
  };
}
const $e = {
  dice: "M5,3H19A2,2 0 0,1 21,5V19A2,2 0 0,1 19,21H5A2,2 0 0,1 3,19V5A2,2 0 0,1 5,3M7.5,5.5A2,2 0 0,0 5.5,7.5A2,2 0 0,0 7.5,9.5A2,2 0 0,0 9.5,7.5A2,2 0 0,0 7.5,5.5M16.5,14.5A2,2 0 0,0 14.5,16.5A2,2 0 0,0 16.5,18.5A2,2 0 0,0 18.5,16.5A2,2 0 0,0 16.5,14.5M16.5,5.5A2,2 0 0,0 14.5,7.5A2,2 0 0,0 16.5,9.5A2,2 0 0,0 18.5,7.5A2,2 0 0,0 16.5,5.5M12,10A2,2 0 0,0 10,12A2,2 0 0,0 12,14A2,2 0 0,0 14,12A2,2 0 0,0 12,10M7.5,14.5A2,2 0 0,0 5.5,16.5A2,2 0 0,0 7.5,18.5A2,2 0 0,0 9.5,16.5A2,2 0 0,0 7.5,14.5Z",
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
  map: "M15,19L9,16.89V5L15,7.11M20.5,3C20.44,3 20.39,3 20.34,3L15,5.1L9,3L3.36,4.9C3.15,4.97 3,5.15 3,5.38V20.5A0.5,0.5 0 0,0 3.5,21C3.55,21 3.61,21 3.66,20.97L9,18.9L15,21L20.64,19.1C20.85,19 21,18.85 21,18.62V3.5A0.5,0.5 0 0,0 20.5,3Z",
  bolt: "M11,15H6L13,1V9H18L11,23V15Z",
  play: "M8,5.14V19.14L19,12.14L8,5.14Z",
  file: "M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20Z",
  group: "M12,5.5A3.5,3.5 0 0,1 15.5,9A3.5,3.5 0 0,1 12,12.5A3.5,3.5 0 0,1 8.5,9A3.5,3.5 0 0,1 12,5.5M5,8C5.56,8 6.08,8.15 6.53,8.42C6.38,9.85 6.8,11.27 7.66,12.38C7.16,13.34 6.16,14 5,14A3,3 0 0,1 2,11A3,3 0 0,1 5,8M19,8A3,3 0 0,1 22,11A3,3 0 0,1 19,14C17.84,14 16.84,13.34 16.34,12.38C17.2,11.27 17.62,9.85 17.47,8.42C17.92,8.15 18.44,8 19,8M5.5,18.25C5.5,16.18 8.41,14.5 12,14.5C15.59,14.5 18.5,16.18 18.5,18.25V20H5.5V18.25M0,20V18.5C0,17.11 1.89,15.94 4.45,15.6C3.86,16.28 3.5,17.22 3.5,18.25V20H0M24,20H20.5V18.25C20.5,17.22 20.14,16.28 19.55,15.6C22.11,15.94 24,17.11 24,18.5V20Z",
  home: "M10,20V14H14V20H19V12H22L12,3L2,12H5V20H10Z",
  broom: "M19.36,2.72L20.78,4.14L15.06,9.85C16.13,11.39 16.28,13.24 15.38,14.44L9.06,8.12C10.26,7.22 12.11,7.37 13.65,8.44L19.36,2.72M5.93,17.57C3.92,15.56 2.69,13.16 2.35,10.92L7.23,8.83L14.67,16.27L12.58,21.15C10.34,20.81 7.94,19.58 5.93,17.57Z",
  bellOff: "M20.84,22.73L18.11,20H3V19L5,17V11C5,9.86 5.29,8.73 5.83,7.72L1.11,3L2.39,1.73L22.11,21.46L20.84,22.73M19,15.8V11C19,7.9 16.97,5.17 14,4.29C14,4.19 14,4.1 14,4A2,2 0 0,0 12,2A2,2 0 0,0 10,4C10,4.1 10,4.19 10,4.29C9.39,4.47 8.8,4.74 8.26,5.09L19,15.8M12,23A2,2 0 0,0 14,21H10A2,2 0 0,0 12,23Z"
};
function m(n) {
  return Xt`<svg viewBox="0 0 24 24" aria-hidden="true"><path d=${$e[n]}></path></svg>`;
}
const ye = zt`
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
`, we = zt`
  :host {
    /* The HA panel container has no fixed height, so size to the viewport
       ourselves; the message list scrolls inside and the composer stays put. */
    display: block;
    height: 100vh;
    height: var(--fc-host-height, 100dvh);
    overflow: hidden;
    position: relative;
    font-family: var(--fc-font);
    color: var(--fc-text);
    background: var(--fc-bg);
    -webkit-tap-highlight-color: transparent;
  }

  /* family map */
  .map-view {
    position: absolute;
    inset: 0;
    z-index: 15;
    display: flex;
    flex-direction: column;
    background: var(--fc-bg);
  }
  .map-view family-chat-map {
    flex: 1;
    min-height: 0;
  }
  .map-empty {
    position: absolute;
    left: 50%;
    bottom: 32px;
    transform: translateX(-50%);
    z-index: 1000;
    padding: 8px 14px;
    border-radius: 16px;
    background: var(--fc-bg);
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
    font-size: 14px;
    white-space: nowrap;
  }
  .zone-link {
    text-decoration: underline dotted;
    cursor: pointer;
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
  .option > svg {
    flex: none;
    width: 24px;
    height: 24px;
    margin: 0 8px;
    fill: currentColor;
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

  /* games (the boards themselves live in games/) */
  .game-card {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 230px;
    max-width: 320px;
    padding: 10px 12px;
    border-radius: var(--fc-radius);
    background: var(--fc-surface);
    color: var(--fc-text);
    border: 1px solid var(--fc-divider);
    box-shadow: 0 1px 0.5px rgba(0, 0, 0, 0.08);
    flex-wrap: wrap;
  }
  .game-card.openable {
    cursor: pointer;
  }
  .game-card.my-turn {
    border-color: var(--fc-accent);
    box-shadow: 0 0 0 1px var(--fc-accent);
  }
  .game-icon {
    font-size: 26px;
    line-height: 1;
  }
  .game-text {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }
  .game-text span {
    font-size: 14px;
    color: var(--fc-muted);
  }
  .game-card.my-turn .game-text span {
    color: var(--fc-accent);
    font-weight: 600;
  }
  .game-buttons {
    display: flex;
    justify-content: flex-end;
    gap: 6px;
    flex-basis: 100%;
  }
  .game-card .btn {
    padding: 7px 14px;
    background: var(--fc-bg);
  }
  .game-card .btn.primary {
    background: var(--fc-accent);
  }
  .game-open {
    color: var(--fc-accent);
    font-size: 14px;
    font-weight: 600;
  }
  .game-pick {
    padding: 10px 0;
    border-bottom: 1px solid var(--fc-divider);
  }
  .game-pick-row {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .game-pick-row b {
    flex: 1;
  }
  .game-setup {
    margin: 8px 0 0 38px;
  }
  .game-buttons .btn[disabled] {
    opacity: 0.5;
    cursor: default;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 8px 0 0 38px;
  }
  .chip {
    padding: 5px 12px;
    border-radius: 16px;
    border: 1px solid var(--fc-divider);
    font-size: 14px;
  }
  .chip.on {
    background: var(--fc-accent);
    border-color: var(--fc-accent);
    color: #fff;
  }
  .game-view {
    position: absolute;
    inset: 0;
    z-index: 15;
    background: var(--fc-bg);
  }
`, xe = /\bhttps?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]]/gi;
function ke(n) {
  const t = [];
  let e = 0;
  for (const i of n.matchAll(xe)) {
    const s = i.index ?? 0;
    s > e && t.push({ text: n.slice(e, s) }), t.push({ text: i[0], href: i[0] }), e = s + i[0].length;
  }
  return e < n.length && t.push({ text: n.slice(e) }), t;
}
function Se(n) {
  const t = n.trim();
  return !t || t.length > 24 ? !1 : /^(?:\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}|\p{Emoji_Modifier})*\s*){1,3}$/u.test(t);
}
function yt(n) {
  const t = n.trim().split(/\s+/).filter(Boolean);
  return t.length ? (t[0][0] + (t.length > 1 ? t[t.length - 1][0] : "")).toUpperCase() : "?";
}
const wt = ["#e57373", "#f06292", "#ba68c8", "#7986cb", "#4fc3f7", "#4db6ac", "#81c784", "#ffb74d", "#a1887f"];
function K(n) {
  let t = 0;
  for (const e of n) t = t * 31 + e.charCodeAt(0) >>> 0;
  return wt[t % wt.length];
}
function M(n, t) {
  const e = new Date(n * 1e3), i = new Date(t * 1e3);
  return e.getFullYear() === i.getFullYear() && e.getMonth() === i.getMonth() && e.getDate() === i.getDate();
}
function Dt(n, t) {
  return new Intl.DateTimeFormat(t, { hour: "2-digit", minute: "2-digit" }).format(new Date(n * 1e3));
}
function W(n, t, e = Date.now()) {
  const i = new Date(n * 1e3), s = (e - i.getTime()) / 864e5;
  return M(n, e / 1e3) ? Dt(n, t) : s < 6 ? new Intl.DateTimeFormat(t, { weekday: "short" }).format(i) : new Intl.DateTimeFormat(t, { month: "short", day: "numeric" }).format(i);
}
function Ae(n, t, e, i, s = Date.now()) {
  return M(n, s / 1e3) ? e : M(n, s / 1e3 - 86400) ? i : new Intl.DateTimeFormat(t, { weekday: "long", month: "long", day: "numeric" }).format(new Date(n * 1e3));
}
function Me(n) {
  return n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`;
}
function Ce(n) {
  if (!n) return "";
  const t = Math.round(n);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}
async function ze(n) {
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
const Te = 2048, Ut = 480;
function Y(n, t) {
  return new Promise(
    (e, i) => n.toBlob((s) => s ? e(s) : i(new Error("encode")), "image/jpeg", t)
  );
}
function J(n, t, e, i) {
  const s = Math.min(1, i / Math.max(t, e)), a = document.createElement("canvas");
  return a.width = Math.max(1, Math.round(t * s)), a.height = Math.max(1, Math.round(e * s)), a.getContext("2d").drawImage(n, 0, 0, a.width, a.height), a;
}
function Ee(n, t) {
  const e = n.lastIndexOf(".");
  return (e > 0 ? n.slice(0, e) : n || "photo") + t;
}
async function Le(n) {
  if (n.type.startsWith("image/") && n.type !== "image/gif")
    try {
      const t = await createImageBitmap(n, { imageOrientation: "from-image" }), e = J(t, t.width, t.height, Te), i = J(t, t.width, t.height, Ut);
      t.close();
      const s = await Y(e, 0.85), a = s.size >= n.size && n.type === "image/jpeg";
      return {
        file: a ? n : s,
        filename: a ? n.name : Ee(n.name, ".jpg"),
        width: e.width,
        height: e.height,
        thumbnail: await Y(i, 0.75),
        previewUrl: URL.createObjectURL(s)
      };
    } catch {
      return { file: n, filename: n.name };
    }
  if (n.type.startsWith("video/"))
    try {
      return { file: n, filename: n.name, ...await Re(n) };
    } catch {
      return { file: n, filename: n.name };
    }
  return { file: n, filename: n.name };
}
function Re(n) {
  return new Promise((t, e) => {
    const i = URL.createObjectURL(n), s = document.createElement("video");
    s.muted = !0, s.playsInline = !0, s.preload = "metadata";
    const a = () => {
      URL.revokeObjectURL(i), e(new Error("video"));
    }, r = window.setTimeout(a, 8e3);
    s.onerror = () => {
      window.clearTimeout(r), a();
    }, s.onloadedmetadata = () => {
      s.currentTime = Math.min(0.5, (s.duration || 1) / 2);
    }, s.onseeked = async () => {
      window.clearTimeout(r);
      try {
        const l = J(s, s.videoWidth, s.videoHeight, Ut), c = await Y(l, 0.75);
        t({
          width: s.videoWidth,
          height: s.videoHeight,
          duration: Number.isFinite(s.duration) ? s.duration : void 0,
          thumbnail: c,
          previewUrl: URL.createObjectURL(c)
        });
      } catch (l) {
        e(l);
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
function xt(n) {
  const t = /^\/(\p{L}+)(?:\s+|$)/u.exec(n.trimStart()), e = t ? He[t[1].toLowerCase()] : void 0;
  return !t || !e ? { delivery: "normal", text: n } : { delivery: e, text: n.trimStart().slice(t[0].length) };
}
function Pe(n) {
  const t = [];
  for (const [e, i] of n.split(/[\u0002\u0003]/).entries())
    i && t.push({ text: i, hit: e % 2 === 1 });
  return t;
}
const kt = "/family-chat", je = ["❤️", "👍", "😂", "😮", "😢", "🙏"], Ve = 3e3, Oe = 6e3, Z = 450, V = 40, St = 250, O = 2, At = 100, De = 30, w = "system", Ue = 900, Mt = {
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
  whoami: "🕵️"
}, Ne = {
  "wordguess.word": "game_setup_word",
  "wordguess.hint": "game_setup_word_hint",
  "whoami.secret": "game_setup_secret",
  "whoami.hint": "game_setup_secret_hint"
}, N = class N extends R {
  constructor() {
    super(...arguments), this.narrow = !1, this._boot = null, this._error = null, this._conversations = /* @__PURE__ */ new Map(), this._messages = /* @__PURE__ */ new Map(), this._hasOlder = /* @__PURE__ */ new Map(), this._typing = /* @__PURE__ */ new Map(), this._online = /* @__PURE__ */ new Set(), this._replyTo = null, this._editing = null, this._pending = [], this._draft = "", this._sheet = null, this._context = null, this._convMenu = null, this._sendMenu = !1, this._suppressSendClick = !1, this._suppressRowClick = !1, this._viewer = null, this._toast = null, this._listQuery = "", this._listResults = null, this._chatSearch = null, this._flashId = null, this._shares = [], this._mapView = null, this._game = null, this._searchSeq = 0, this._jumping = !1, this._api = new be(() => this.hass), this._lastTypingSent = 0, this._pendingKey = 0, this._stickToBottom = !0, this._language = "en", this._t = $t("en"), this._fitToViewport = () => {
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
    }, this._mapTilesToken = () => this._api.mapTilesToken();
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
      const e = Ot(this.hass.locale?.language ?? this.hass.language);
      (e !== this._language || !t.get("hass")) && (this._language = e, this._t = $t(e));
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
    const i = this.renderRoot.querySelector(".messages"), s = i ? i.scrollHeight - i.scrollTop : 0, a = await this._api.messages(t, { before_id: e[0].id, limit: V });
    this._messages = new Map(this._messages).set(t, [...a, ...e]), this._hasOlder = new Map(this._hasOlder).set(t, a.length === V), this._stickToBottom = !1, await this.updateComplete, i && (i.scrollTop = i.scrollHeight - s);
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
  /** Drop cached messages of a cleared chat and reload what is left. */
  _historyCleared(t) {
    const e = new Map(this._messages);
    e.delete(t), this._messages = e;
    const i = new Map(this._hasOlder);
    i.delete(t), this._hasOlder = i, this._game?.conversation_id === t && (this._game = null), this._currentId === t && (this._chatSearch = null, this._loadMessages(t)), this._refreshConversation(t);
  }
  async _clearHistory(t, e) {
    if (window.confirm(this._t(e ? "confirm_clear_for_everyone" : "confirm_clear_for_me")))
      try {
        await this._api.clearHistory(t.id, e), this._sheet = null;
      } catch {
        this._showToast(this._t("error"));
      }
  }
  // -- live events -------------------------------------------------------
  _onEvent(t) {
    switch (t.type) {
      case "message":
        this._addMessage(t.message);
        break;
      case "message_updated":
        this._maybeOpenAcceptedGame(t.message), this._replaceMessage(t.message);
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
        i.set(t.user_id, Date.now() + Oe), e.set(t.conversation_id, i), this._typing = e;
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
      case "history_cleared":
        this._historyCleared(t.conversation_id);
        break;
      case "location":
        if (this._mapView?.data) {
          const e = this._mapView.data.people.filter((s) => s.user_id !== t.user_id), i = { ...this._mapView.data, people: [...e, { ...t.location, user_id: t.user_id }] };
          this._mapView = { ...this._mapView, data: i };
        }
        break;
      case "share":
        this._shares = [...this._shares.filter((e) => e.id !== t.share.id), t.share], this._offerShare();
        break;
      case "game":
        this._game?.id === t.game.id && (this._game = t.game);
        break;
      case "share_closed":
        this._shares = this._shares.filter((e) => e.id !== t.share_id), this._sheet?.kind === "share" && this._sheet.share.id === t.share_id && (this._sheet = null, this._offerShare());
        break;
    }
  }
  _addMessage(t) {
    const e = t.conversation_id, i = this._messages.get(e);
    if (i) {
      if (i.some((c) => c.id === t.id)) return;
      this._messages = new Map(this._messages).set(e, [...i, t].sort((c, _) => c.id - _.id));
    }
    const s = this._typing.get(e);
    if (s?.has(t.sender_id)) {
      const c = new Map(s);
      c.delete(t.sender_id), this._typing = new Map(this._typing).set(e, c);
    }
    if (!this._conversations.get(e)) {
      this._refreshConversation(e);
      return;
    }
    const r = this._currentId === e && document.visibilityState === "visible", l = t.sender_id === this._me;
    this._updateConversation(e, (c) => ({
      ...c,
      last_message: t,
      updated_at: t.created_at,
      unread: l || r ? 0 : c.unread + 1,
      hidden: !1,
      marked_unread: l || r ? !1 : c.marked_unread
    })), r && !l && this._markRead(e, t.id), l && (this._stickToBottom = !0);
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
      s.map((a) => a.id === e ? i(a) : a)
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
    for (const [s, a] of this._typing) {
      const r = new Map([...a].filter(([, l]) => l > t));
      r.size !== a.size && (e = !0), r.size && i.set(s, r);
    }
    e && (this._typing = i);
  }
  // -- actions -----------------------------------------------------------
  _navigate(t) {
    const e = t ? `${kt}/${t}` : kt;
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
    const i = xt(this._draft), s = t !== "normal" ? t : i.delivery, a = i.text.trim();
    if (this._pending.some((d) => d.state === "uploading")) return;
    const r = this._pending.filter((d) => d.state === "done").map((d) => d.attachmentId);
    if (!a && !r.length) return;
    if (s === "urgent" && !this._boot?.can_send_urgent) {
      this._showToast(this._t("urgent_forbidden"));
      return;
    }
    const l = this._replyTo?.id ?? null, c = this._draft, _ = this._pending;
    this._draft = "", this._pending = [], this._replyTo = null, this._stickToBottom = !0;
    const p = this.renderRoot.querySelector("textarea");
    p && (p.style.height = "");
    try {
      const d = await this._api.send(e, a, l, r, s);
      this._addMessage(d);
      for (const u of _) u.prepared.previewUrl && URL.revokeObjectURL(u.prepared.previewUrl);
    } catch (d) {
      this._draft = c, this._pending = _;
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
    }, Z));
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
            </button>` : h}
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
    return t.sender_id === this._me && !t.deleted && !t.extra?.game && (!!t.text || t.attachments.length > 0) && Date.now() / 1e3 - t.created_at < Ue;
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
      this._shares = this._shares.filter((a) => a.id !== t.id), this._addMessage(s), this._showToast(this._t("share_sent")), this._navigate(i);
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
    i && this._draft && s - this._lastTypingSent > Ve && (this._lastTypingSent = s, this._api.typing(i).catch(() => {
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
        const s = ++this._pendingKey, a = await Le(i), r = { key: s, prepared: a, state: "uploading" };
        this._pending = [...this._pending, r], this._api.upload(e, a.file, a.filename, a).then((l) => this._setPending(s, { state: "done", attachmentId: l.id })).catch((l) => {
          this._setPending(s, { state: "error" }), this._showToast(l.message === "too_large" ? this._t("too_large") : this._t("upload_failed"));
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
    const e = await ze(t.text);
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
    }, Z));
  }
  _pressEnd() {
    window.clearTimeout(this._longPressTimer);
  }
  _rowPressStart(t, e) {
    e.button > 0 || (this._suppressRowClick = !1, window.clearTimeout(this._longPressTimer), this._longPressTimer = window.setTimeout(() => {
      this._suppressRowClick = !0, this._convMenu = t, navigator.vibrate?.(10);
    }, Z));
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
        ${t.kind !== "wall" ? o`<button @click=${() => this._hideConversation(t)}>${this._t("hide_chat")}</button>` : h}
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
    const i = this._participant(t), s = t !== this._me && this._online.has(t), a = `width:${e}px;height:${e}px;font-size:${Math.round(e * 0.4)}px;`;
    return t === w ? o`<span class="avatar" style="${a}background:#8e8e93">${m("home")}</span>` : i?.picture ? o`<span
        class="avatar ${s ? "online" : ""}"
        style="${a}background-image:url('${encodeURI(i.picture)}')"
      ></span>` : o`<span class="avatar ${s ? "online" : ""}" style="${a}background:${K(t)}"
      >${yt(i?.name ?? "?")}</span
    >`;
  }
  _conversationAvatar(t, e) {
    if (t.kind === "direct") {
      const s = this._otherMember(t);
      if (s) return this._avatar(s, e);
    }
    if (t.kind === "system") return this._avatar(w, e);
    const i = t.kind === "wall" ? "var(--fc-accent)" : K(t.id);
    return o`<span class="avatar" style="width:${e}px;height:${e}px;background:${i}"
      >${m("group")}</span
    >`;
  }
  _preview(t) {
    if (!t) return "";
    if (t.deleted) return this._t("deleted_message");
    if (t.extra?.game) return `🎲 ${this._gameName(t.extra.game.type)}`;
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
        ${e ? this._renderList() : h}
        ${i ? o`<div class="pane-chat">
              ${t ? this._renderChat(t) : o`<div class="empty-pane">${this._t("title")}</div>`}
            </div>` : h}
      </div>
      ${this._sheet ? this._renderSheet(this._sheet) : h} ${this._context ? this._renderContext(this._context) : h}
      ${this._convMenu ? this._renderConversationMenu(this._convMenu) : h}
      ${this._sendMenu ? this._renderSendMenu() : h}
      ${this._viewer ? this._renderViewer(this._viewer) : h}
      ${this._mapView ? this._renderMap(this._mapView) : h}
      ${this._game ? this._renderGame(this._game) : h}
      ${this._toast ? o`<div class="toast">${this._toast}</div>` : h}
    `;
  }
  // -- family map ----------------------------------------------------------
  async _openMap(t = null, e = null) {
    this._sheet = null, this._mapView = { focusUser: t, pin: e, data: this._mapView?.data ?? null };
    try {
      const [i] = await Promise.all([this._api.map(), import("./map-CBwNOGq_.js")]);
      this._mapView && (this._mapView = { ...this._mapView, data: i });
    } catch {
      this._showToast(this._t("error"));
    }
  }
  // -- games (optional) ----------------------------------------------------
  /** Games that can be started in a conversation; none when games are off. */
  _gamesFor(t) {
    const e = t.members.length;
    return (this._boot?.games ?? []).filter(
      (i) => i.kinds.includes(t.kind) && e >= i.min_players && (i.lobby || e <= i.max_players)
    );
  }
  _gameName(t) {
    const e = `game_${t}`, i = this._t(e);
    return i === e ? t : i;
  }
  _gameOptionLabel(t, e) {
    return t === "rounds" ? this._t("game_opt_rounds", { n: String(e) }) : t === "size" ? e === 15 ? this._t("game_opt_gomoku") : `${e}×${e}` : t === "lang" ? this._t(`game_lang_${e}`) : t === "topic" ? this._t(`game_topic_${e}`) : t === "questions" || t === "words" || t === "lives" ? this._t(`game_opt_${t}`, { n: String(e) }) : String(e);
  }
  /** The default of an option: the content language follows this device. */
  _gameOptionDefault(t, e) {
    if (t === "lang") {
      const i = this._language.toLowerCase().split("-")[0];
      if (e.includes(i)) return i;
    }
    return e[0];
  }
  _renderGamesSheet(t) {
    const e = this._current;
    return e ? o`
      <h2>${this._t("games")}</h2>
      ${this._gamesFor(e).filter((i) => !t.only || i.id === t.only).map((i, s, a) => {
      const r = t.options[i.id] ?? {}, l = t.setup?.[i.id] ?? {}, c = i.lobby && (s === 0 || !a[s - 1].lobby);
      return o`${c && e.kind !== "direct" ? o`<h3>${this._t("game_group_hint")}</h3>` : h}
          <div class="game-pick">
          <div class="game-pick-row">
            <span class="game-icon">${Mt[i.id] ?? "🎲"}</span>
            <b>${this._gameName(i.id)}</b>
            <button class="btn primary" @click=${() => this._createGame(i, r, l)}>
              ${this._t(i.lobby ? "game_start_group" : "game_invite")}
            </button>
          </div>
          ${Object.entries(i.setup ?? {}).map(
        ([_]) => o`<div class="game-setup">
              <input
                type="text"
                maxlength=${_ === "hint" ? 60 : 30}
                .value=${l[_] ?? ""}
                placeholder=${this._t(Ne[`${i.id}.${_}`] ?? "games")}
                @input=${(p) => {
          const d = this._sheet;
          if (d?.kind !== "games") return;
          const u = p.target.value;
          this._sheet = {
            ...d,
            setup: { ...d.setup, [i.id]: { ...d.setup?.[i.id] ?? {}, [_]: u } }
          };
        }}
              />
            </div>`
      )}
          ${Object.entries(i.options).map(
        ([_, p]) => o`<div class="chips">
              ${p.map((d) => {
          const u = (r[_] ?? this._gameOptionDefault(_, p)) === d;
          return o`<button
                  class="chip ${u ? "on" : ""}"
                  @click=${() => this._sheet = {
            ...t,
            options: { ...t.options, [i.id]: { ...r, [_]: d } }
          }}
                >
                  ${this._gameOptionLabel(_, d)}
                </button>`;
        })}
            </div>`
      )}
        </div>`;
    })}
    ` : o``;
  }
  async _createGame(t, e, i = {}) {
    const s = this._current;
    if (!s) return;
    const a = {};
    for (const [l, c] of Object.entries(t.options))
      a[l] = e[l] ?? this._gameOptionDefault(l, c);
    const r = {};
    for (const [l, c] of Object.entries(t.setup ?? {})) {
      const _ = (i[l] ?? "").trim();
      if (_) r[l] = _;
      else if (c) {
        this._showToast(this._t("game_setup_needed"));
        return;
      }
    }
    this._sheet = null;
    try {
      await this._api.gameCreate(s.id, t.id, a, Object.keys(r).length ? r : void 0);
    } catch (l) {
      this._showToast(l?.message ?? this._t("error"));
    }
  }
  _gameStatus(t) {
    const e = t.players.find((i) => i !== this._me) ?? t.invited_by;
    if (t.lobby && t.status === "invited") {
      const i = String(t.players.length);
      if (t.invited_by === this._me) {
        const s = this._boot?.games?.find((a) => a.id === t.type);
        return this._t(t.players.length >= (s?.min_players ?? 2) ? "game_lobby_host" : "game_lobby_waiting", { n: i });
      }
      return t.players.includes(this._me) ? this._t("game_lobby_in", { n: i }) : this._t("game_lobby_open", { name: this._firstName(t.invited_by), n: i });
    }
    if (t.lobby && t.status === "active" && t.turn.length > 1 && !t.turn.includes(this._me))
      return this._t("game_waiting_many", { names: t.turn.map((i) => this._firstName(i)).join(", ") });
    switch (t.status) {
      case "invited":
        return t.invited_by === this._me ? this._t("game_waiting", { name: this._firstName(e) }) : this._t("game_invited_you", { name: this._firstName(t.invited_by) });
      case "declined":
        return this._t("game_declined");
      case "cancelled":
        return this._t("game_cancelled");
      case "finished":
        return t.winner ? t.winner === this._me ? this._t("game_won") : this._t("game_lost", { name: this._firstName(t.winner) }) : this._t("game_draw");
      default:
        return t.turn.includes(this._me) ? this._t("game_your_turn") : this._t("game_their_turn", { name: this._firstName(t.turn[0] ?? e) });
    }
  }
  _renderGameCard(t) {
    const e = !t.lobby && t.status === "invited" && t.invited_by !== this._me && t.players.includes(this._me), i = t.status === "active" && t.turn.includes(this._me), s = t.status === "active" || t.status === "finished";
    return o`<div
      class="game-card ${i ? "my-turn" : ""} ${s ? "openable" : ""}"
      @click=${() => s && this._openGame(t.id)}
    >
      <span class="game-icon">${Mt[t.type] ?? "🎲"}</span>
      <div class="game-text">
        <b>${this._gameName(t.type)}</b>
        <span>${this._gameStatus(t)}</span>
      </div>
      ${t.lobby && t.status === "invited" ? this._renderLobbyButtons(t) : e ? o`<div class="game-buttons" @click=${(a) => a.stopPropagation()}>
            <button class="btn" @click=${() => this._respondGame(t.id, "decline")}>${this._t("game_decline")}</button>
            <button class="btn primary" @click=${() => this._respondGame(t.id, "accept")}>
              ${this._t("game_accept")}
            </button>
          </div>` : t.status === "invited" && t.invited_by === this._me ? o`<button
              class="btn"
              @click=${(a) => {
      a.stopPropagation(), this._respondGame(t.id, "cancel");
    }}
            >
              ${this._t("cancel")}
            </button>` : s ? o`<span class="game-open">${this._t("game_open")} ›</span>` : h}
    </div>`;
  }
  _renderLobbyButtons(t) {
    const e = this._boot?.games?.find((r) => r.id === t.type), i = t.players.includes(this._me), s = t.players.length >= (e?.max_players ?? 99), a = (r) => r.stopPropagation();
    return t.invited_by === this._me ? o`<div class="game-buttons" @click=${a}>
        <button class="btn" @click=${() => this._respondGame(t.id, "cancel")}>${this._t("cancel")}</button>
        <button
          class="btn primary"
          ?disabled=${t.players.length < (e?.min_players ?? 2)}
          @click=${() => this._respondGame(t.id, "start")}
        >
          ${this._t("game_start_group")}
        </button>
      </div>` : i ? o`<div class="game-buttons" @click=${a}>
        <button class="btn" @click=${() => this._respondGame(t.id, "leave")}>${this._t("game_leave")}</button>
      </div>` : s ? o`` : o`<div class="game-buttons" @click=${a}>
          <button class="btn primary" @click=${() => this._respondGame(t.id, "join")}>${this._t("game_join")}</button>
        </div>`;
  }
  /** Open the board for the inviter when the other side accepts while they are looking at the chat. */
  _maybeOpenAcceptedGame(t) {
    const e = t.extra?.game;
    if (!e || e.status !== "active" || this._game || e.invited_by !== this._me && !(e.lobby && e.players.includes(this._me)) || this._currentId !== t.conversation_id || document.visibilityState !== "visible") return;
    this._messages.get(t.conversation_id)?.find((s) => s.id === t.id)?.extra?.game?.status === "invited" && this._openGame(e.id);
  }
  async _respondGame(t, e) {
    try {
      const i = await this._api.gameRespond(t, e);
      i.status === "active" && e !== "cancel" && await this._openGame(i.id, i);
    } catch (i) {
      this._showToast(i?.message ?? this._t("error"));
    }
  }
  async _openGame(t, e) {
    try {
      const [i] = await Promise.all([e ?? this._api.gameGet(t), import("./board-DSTRI9ei.js")]);
      this._game = i;
    } catch (i) {
      this._showToast(i?.message ?? this._t("error"));
    }
  }
  async _gameRequest(t) {
    try {
      const e = await t;
      this._game?.id === e.id && (this._game = e);
    } catch (e) {
      this._showToast(e?.message ?? this._t("error"));
    }
  }
  _onGameAction(t) {
    const e = this._game;
    if (!e) return;
    const { action: i, move: s } = t.detail;
    switch (i) {
      case "move":
        this._gameRequest(this._api.gameMove(e.id, s ?? {}));
        break;
      case "resign":
        this._gameRequest(this._api.gameResign(e.id));
        break;
      case "draw_offer":
      case "draw_accept":
      case "draw_decline":
        this._gameRequest(this._api.gameDraw(e.id, i.slice(5)));
        break;
      case "rematch": {
        this._game = null;
        const a = this._boot?.games?.find((r) => r.id === e.type);
        if (a && Object.keys(a.setup ?? {}).length) {
          this._sheet = { kind: "games", options: { [e.type]: e.options }, only: e.type };
          break;
        }
        this._api.gameCreate(e.conversation_id, e.type, e.options).catch((r) => {
          this._showToast(r?.message ?? this._t("error"));
        });
        break;
      }
      case "cancel":
        this._gameRequest(this._api.gameRespond(e.id, "cancel"));
        break;
      case "close":
        this._game = null;
        break;
    }
  }
  _renderGame(t) {
    const e = this._boot?.games?.find((i) => i.id === t.type);
    return o`<div class="game-view">
      <family-chat-game
        .game=${t}
        .me=${this._me}
        .language=${this._language}
        .gameTitle=${this._gameName(t.type)}
        .drawOffers=${e?.draw_offers ?? !1}
        .nameOf=${(i) => this._firstName(i)}
        @game-action=${this._onGameAction}
      ></family-chat-game>
    </div>`;
  }
  _mapPeople(t) {
    return t.people.filter((e) => e.lat !== void 0 && e.lon !== void 0).map((e) => {
      const i = this._participant(e.user_id), s = i?.name ?? "?", a = e.zone ?? (e.state === "not_home" ? this._t("away") : e.state);
      return {
        user_id: e.user_id,
        name: s,
        lat: e.lat,
        lon: e.lon,
        accuracy: e.accuracy,
        picture: i?.picture ?? null,
        initials: yt(s),
        color: K(e.user_id),
        label: `${a} · ${W(e.updated, this._language)}`
      };
    });
  }
  _renderMap(t) {
    const e = t.data ? this._mapPeople(t.data) : [];
    return o`<div class="map-view">
      <header>
        <button class="icon-btn" @click=${() => this._mapView = null} aria-label=${this._t("back")}>
          ${m("back")}
        </button>
        <h1>${this._t("family_map")}</h1>
      </header>
      <family-chat-map
        .people=${e}
        .zones=${t.data?.zones ?? []}
        .pin=${t.pin}
        .focusUser=${t.focusUser}
        .tokenProvider=${this._mapTilesToken}
        ?dark=${this.hasAttribute("dark") || this.getAttribute("theme") === "midnight"}
        @person-click=${(i) => {
      i.detail !== this._me && (this._mapView = null, this._openDirect(i.detail));
    }}
      ></family-chat-map>
      ${t.data && !e.length && !t.pin ? o`<div class="map-empty">${this._t("map_nobody")}</div>` : h}
    </div>`;
  }
  // -- search ------------------------------------------------------------
  _onListSearch(t) {
    this._listQuery = t.target.value, window.clearTimeout(this._searchTimer);
    const e = this._listQuery.trim();
    if (e.length < O) {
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
    }, St);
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
      if (this._chatSearch = { ...this._chatSearch, query: e }, window.clearTimeout(this._searchTimer), e.trim().length < O) {
        this._chatSearch = { query: e, results: [], index: -1, busy: !1 };
        return;
      }
      this._searchTimer = window.setTimeout(async () => {
        const s = ++this._searchSeq;
        this._chatSearch = this._chatSearch && { ...this._chatSearch, busy: !0 };
        try {
          const a = await this._api.search(e.trim(), i, 200);
          if (s !== this._searchSeq || !this._chatSearch) return;
          this._chatSearch = { query: e, results: a, index: a.length ? 0 : -1, busy: !1 }, a.length && await this._jumpTo(i, a[0].id);
        } catch {
          this._showToast(this._t("error"));
        }
      }, St);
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
      const a = await this._api.messages(t, { before_id: i[0].id, limit: At });
      i = [...a, ...i], this._messages = new Map(this._messages).set(t, i), this._hasOlder = new Map(this._hasOlder).set(t, a.length === At);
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
    return Pe(t).map((e) => e.hit ? o`<mark>${e.text}</mark>` : o`${e.text}`);
  }
  _renderSearchResults(t) {
    if (!t.length) return o`<p class="placeholder">${this._t("search_no_results")}</p>`;
    const e = /* @__PURE__ */ new Map();
    for (const i of t) {
      const s = e.get(i.conversation_id);
      s ? s.push(i) : e.set(i.conversation_id, [i]);
    }
    return o`${[...e].map(([i, s]) => {
      const a = this._conversations.get(i);
      return o`<div class="search-group">
        <div class="search-group-title">
          ${a ? this._conversationAvatar(a, 24) : h}
          <span>${a ? this._title(a) : "…"}</span>
        </div>
        ${s.map(
        (r) => o`<button class="search-hit" @click=${() => this._jumpTo(i, r.id)}>
            <div class="row">
              <span class="name">${this._name(r.sender_id)}</span>
              <span class="time">${W(r.created_at, this._language)}</span>
            </div>
            <div class="snippet">${this._renderSnippet(r.snippet)}</div>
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
          ${this.narrow ? o`<button class="icon-btn" @click=${this._toggleMenu} aria-label="Menu">${m("menu")}</button>` : h}
          <h1>${this._t("title")}</h1>
          <button class="icon-btn" @click=${() => this._openMap()} aria-label=${this._t("family_map")} title=${this._t("family_map")}>
            ${m("map")}
          </button>
          <button class="icon-btn" @click=${() => this._sheet = { kind: "settings" }} aria-label=${this._t("settings")}>
            ${m("dots")}
          </button>
          <button class="icon-btn" @click=${() => this._sheet = { kind: "new" }} aria-label=${this._t("new_chat")}>
            ${m("compose")}
          </button>
        </header>
        <div class="search-box">
          ${m("search")}
          <input
            type="search"
            .value=${this._listQuery}
            placeholder=${this._t("search_placeholder")}
            @input=${this._onListSearch}
            @keydown=${(i) => i.key === "Escape" && this._clearListSearch()}
          />
          ${this._listQuery ? o`<button class="icon-btn small" @click=${this._clearListSearch} aria-label=${this._t("close")}>
                ${m("close")}
              </button>` : h}
        </div>
        <div class="list">
          ${this._listQuery.trim().length >= O ? this._listResults ? this._renderSearchResults(this._listResults) : h : this._renderConversations(t, e)}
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
    const a = this._currentId === t.id, r = this._isMuted(t);
    return o`
      <button
        class="conv ${t.unread ? "unread" : ""} ${a ? "active" : ""}"
        @click=${() => this._rowClick(t)}
        @pointerdown=${(l) => this._rowPressStart(t, l)}
        @pointerup=${this._pressEnd}
        @pointerleave=${this._pressEnd}
        @pointercancel=${this._pressEnd}
        @contextmenu=${(l) => {
      l.preventDefault(), this._pressEnd(), this._convMenu = t;
    }}
      >
        ${this._conversationAvatar(t, 50)}
        <div class="body">
          <div class="row">
            <span class="name">${this._title(t)}</span>
            ${r ? o`<span class="muted-icon" title=${this._t("muted")}>${m("bellOff")}</span>` : h}
            <span class="time">${e ? W(e.created_at, this._language) : ""}</span>
          </div>
          <div class="row">
            <span class="preview">${s}</span>
            ${t.unread ? o`<span
                  class="badge ${t.marked_unread && t.unread === 1 ? "dot" : ""} ${r ? "muted" : ""}"
                  >${t.marked_unread && t.unread === 1 ? "" : t.unread}</span
                >` : h}
          </div>
        </div>
      </button>
    `;
  }
  // -- rendering: chat ---------------------------------------------------
  _renderChat(t) {
    const e = this._messages.get(t.id), i = [...this._typing.get(t.id)?.keys() ?? []].filter((a) => a !== this._me);
    let s = "";
    if (t.kind === "direct") {
      const a = this._otherMember(t), r = a ? this._zoneLabel(a) : "", l = a && this._online.has(a) ? this._t("online") : "";
      s = o`${r ? o`<span
            class="zone-link"
            role="link"
            @click=${(c) => {
        c.stopPropagation(), this._openMap(a ?? null);
      }}
            >📍 ${r}</span
          >` : h}${r && l ? " · " : ""}${l}`, !r && !l && (s = "");
    } else (t.kind === "group" || t.kind === "wall") && (s = t.members.map((a) => this._firstName(a.user_id)).join(", "));
    return o`
      <header>
        ${this.narrow ? o`<button class="icon-btn" @click=${() => this._navigate(null)} aria-label=${this._t("back")}>
              ${m("back")}
            </button>` : h}
        <button
          class="title"
          @click=${() => this._sheet = { kind: "info", addSelected: null, rename: null }}
          aria-label=${this._t("info")}
        >
          ${this._conversationAvatar(t, 36)}
          <div style="min-width:0">
            <div class="name">
              ${this._title(t)}
              ${this._isMuted(t) ? o`<span class="muted-icon" title=${this._t("muted")}>${m("bellOff")}</span>` : h}
            </div>
            ${s ? o`<div class="sub">${s}</div>` : h}
          </div>
        </button>
        ${this._gamesFor(t).length ? o`<button
              class="icon-btn"
              @click=${() => this._sheet = { kind: "games", options: {} }}
              aria-label=${this._t("games")}
              title=${this._t("games")}
            >
              ${m("dice")}
            </button>` : h}
        <button class="icon-btn" @click=${this._openChatSearch} aria-label=${this._t("search")} title=${this._t("search")}>
          ${m("search")}
        </button>
      </header>
      ${this._chatSearch ? this._renderChatSearch(this._chatSearch) : h}
      <div class="messages" @scroll=${this._onScroll} @selectstart=${(a) => a.preventDefault()}>
        ${this._hasOlder.get(t.id) ? o`<button class="load-older" @click=${this._loadOlder}>${this._t("load_older")}</button>` : h}
        ${e === void 0 ? h : e.length ? this._renderMessages(t, e) : o`<p class="placeholder">${this._t("no_messages")}</p>`}
      </div>
      <div class="typing">
        ${i.length === 1 ? this._t("typing_one", { name: this._firstName(i[0]) }) : i.length > 1 ? this._t("typing_many", { names: i.map((a) => this._firstName(a)).join(", ") }) : ""}
      </div>
      ${t.kind === "system" ? o`<div class="read-only">${this._t("read_only")}</div>` : this._renderComposer()}
    `;
  }
  _renderChatSearch(t) {
    const e = t.results.length, i = t.query.trim().length < O || t.busy ? "" : e ? `${t.index + 1}/${e}` : this._t("search_no_results");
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
        ${m("chevronUp")}
      </button>
      <button
        class="icon-btn small"
        ?disabled=${t.index <= 0}
        @click=${() => this._stepChatSearch(-1)}
        aria-label=${this._t("search_newer")}
      >
        ${m("chevronDown")}
      </button>
      <button class="icon-btn small" @click=${() => this._chatSearch = null} aria-label=${this._t("close")}>
        ${m("close")}
      </button>
    </div>`;
  }
  _renderMessages(t, e) {
    const i = [], s = t.kind !== "direct" && t.kind !== "system", a = [...e].reverse().find((r) => r.sender_id === this._me);
    return e.forEach((r, l) => {
      const c = e[l - 1], _ = e[l + 1];
      (!c || !M(c.created_at, r.created_at)) && i.push(
        o`<div class="day">
            <span>${Ae(r.created_at, this._language, this._t("today"), this._t("yesterday"))}</span>
          </div>`
      );
      const p = !c || c.sender_id !== r.sender_id || r.created_at - c.created_at > 300 || !M(c.created_at, r.created_at), d = !_ || _.sender_id !== r.sender_id || _.created_at - r.created_at > 300 || !M(_.created_at, r.created_at);
      if (i.push(this._renderMessage(t, r, e, { first: p, last: d, showNames: s })), r === a) {
        const u = this._receipt(t, r);
        u && i.push(o`<div class="receipt" style="text-align:right">${u}</div>`);
      }
    }), i;
  }
  _receipt(t, e) {
    const i = t.members.filter((s) => s.user_id !== this._me && s.last_read_id >= e.id);
    return t.kind === "direct" ? i.length ? this._t("seen") : this._t("delivered") : i.length ? i.length === t.members.length - 1 ? this._t("seen") : this._t("seen_by", { names: i.map((s) => this._firstName(s.user_id)).join(", ") }) : this._t("delivered");
  }
  _renderMessage(t, e, i, s) {
    const a = e.sender_id === this._me, r = !e.deleted && !e.attachments.length && !e.reply_to && Se(e.text), l = e.reply_to ? i.find((p) => p.id === e.reply_to) : void 0, c = e.attachments.filter((p) => p.mime.startsWith("image/") || p.mime.startsWith("video/")), _ = e.attachments.filter((p) => !c.includes(p));
    return o`
      <div
        class="msg ${a ? "out" : "in"} ${s.first ? "first" : ""} ${this._flashId === e.id ? "flash" : ""}"
        data-id=${e.id}
        @pointerdown=${(p) => this._pressStart(e, p)}
        @pointerup=${this._pressEnd}
        @pointerleave=${this._pressEnd}
        @pointercancel=${this._pressEnd}
        @contextmenu=${(p) => {
      p.preventDefault(), e.deleted || (this._context = e);
    }}
      >
        ${!a && t.kind !== "direct" ? o`<div class="avatar-slot">${s.last ? this._avatar(e.sender_id, 28) : h}</div>` : h}
        <div class="stack">
          ${s.first && s.showNames && !a ? o`<div class="sender">${this._name(e.sender_id)}</div>` : h}
          ${c.length ? this._renderMedia(c) : h}
          ${e.extra?.game && !e.deleted ? this._renderGameCard(e.extra.game) : e.deleted ? o`<div class="bubble deleted">${this._t("deleted_message")}</div>` : e.text || _.length || e.reply_to || e.extra?.forwarded ? o`<div class="bubble ${r ? "emoji" : ""} ${e.extra?.delivery === "urgent" ? "urgent" : ""}">
                  ${e.reply_to ? o`<div class="quote">
                        <b>${l ? this._name(l.sender_id) : ""}</b>${l ? this._preview(l) : "…"}
                      </div>` : h}
                  ${e.extra?.forwarded ? o`<div class="forwarded">↪ ${this._t("forwarded")}</div>` : h}
                  ${_.map((p) => this._renderFile(p))}
                  ${e.text ? o`<span class="text">${ke(e.text).map(
      (p) => p.href ? o`<a href=${p.href} target="_blank" rel="noopener noreferrer">${p.text}</a>` : p.text
    )}</span>` : h}
                  ${r ? h : o`<span class="meta"
                        >${this._deliveryMark(e)}${e.edited_at ? `${this._t("edited")} · ` : ""}${Dt(
      e.created_at,
      this._language
    )}</span
                      >`}
                </div>` : h}
          ${this._renderReactions(e)}
        </div>
      </div>
    `;
  }
  _deliveryMark(t) {
    const e = t.extra?.delivery;
    if (e !== "silent" && e !== "urgent") return h;
    const i = this._t(e === "silent" ? "silent_message" : "urgent_message");
    return o`<span class="delivery" title=${i} aria-label=${i}>${e === "silent" ? "🔕" : "🚨"}</span> `;
  }
  _renderMedia(t) {
    return o`<div class="media-grid ${t.length > 1 ? "multi" : ""}">
      ${t.map((e) => {
      const i = e.mime.startsWith("video/"), s = e.thumb_url ?? (i ? void 0 : e.url), a = e.width && e.height && t.length === 1 ? `aspect-ratio:${e.width}/${e.height}` : "";
      return o`<button class="media-item" style=${a} @click=${() => this._viewer = e}>
          ${s ? o`<img src=${s} loading="lazy" alt="" />` : h}
          ${i ? o`<span class="play">${m("play")}</span
                ><span class="duration">${Ce(e.duration)}</span>` : h}
        </button>`;
    })}
    </div>`;
  }
  _renderFile(t) {
    return o`<a class="file-chip" href=${t.url ?? "#"} target="_blank" rel="noopener" download=${t.filename}>
      ${m("file")}
      <span>${t.filename}<small>${Me(t.size)}</small></span>
    </a>`;
  }
  _renderReactions(t) {
    const e = /* @__PURE__ */ new Map();
    for (const s of Object.values(t.reactions)) e.set(s, (e.get(s) ?? 0) + 1);
    if (!e.size) return h;
    const i = t.reactions[this._me];
    return o`<div class="reactions">
      ${[...e].map(
      ([s, a]) => o`<button class="reaction ${s === i ? "mine" : ""}" @click=${() => this._react(t, s)}>
            ${s}${a > 1 ? ` ${a}` : ""}
          </button>`
    )}
    </div>`;
  }
  _renderComposer() {
    const t = this._pending.some((s) => s.state === "uploading"), e = this._editing ? !!this._draft.trim() || this._editing.attachments.length > 0 : !t && (!!this._draft.trim() || this._pending.some((s) => s.state === "done")), i = this._editing ? "normal" : xt(this._draft).delivery;
    return o`
      <div class="composer">
        ${this._editing ? o`<div class="reply-bar">
              <div><b>${this._t("editing")}</b><br />${this._preview(this._editing)}</div>
              <button class="icon-btn" @click=${() => this._cancelEdit()} aria-label=${this._t("cancel")}>
                ${m("close")}
              </button>
            </div>` : h}
        ${this._replyTo ? o`<div class="reply-bar">
              <div>
                <b>${this._t("replying_to", { name: this._name(this._replyTo.sender_id) })}</b><br />${this._preview(this._replyTo)}
              </div>
              <button class="icon-btn" @click=${() => this._replyTo = null} aria-label=${this._t("cancel")}>
                ${m("close")}
              </button>
            </div>` : h}
        ${this._pending.length ? o`<div class="pending">
              ${this._pending.map(
      (s) => o`<div class="item">
                  ${s.prepared.previewUrl ? o`<img src=${s.prepared.previewUrl} alt="" />` : s.prepared.filename}
                  ${s.state === "uploading" ? o`<span style="position:relative">${this._t("uploading")}</span>` : h}
                  ${s.state === "error" ? o`<span style="position:relative">⚠️</span>` : h}
                  <button class="remove" @click=${() => this._removePending(s.key)}>×</button>
                </div>`
    )}
            </div>` : h}
        <div class="row">
          ${this._editing ? h : o`<label class="icon-btn" aria-label=${this._t("camera")} title=${this._t("camera")}>
            ${m("camera")}
            <input type="file" accept="image/*,video/*" capture="environment" hidden @change=${this._onFiles} />
          </label>
          <label class="icon-btn" aria-label=${this._t("gallery")} title=${this._t("gallery")}>
            ${m("plus")}
            <input type="file" multiple hidden @change=${this._onFiles} />
          </label>
          <button
            class="icon-btn quick"
            aria-label=${this._t("quick_messages")}
            title=${this._t("quick_messages")}
            @click=${() => this._sheet = { kind: "quick" }}
          >
            ${m("bolt")}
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
            ${i === "silent" ? "🔕" : i === "urgent" ? "🚨" : m("send")}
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
        ${je.map(
      (s) => o`<button class=${s === e ? "mine" : ""} @click=${() => this._react(t, s)}>${s}</button>`
    )}
      </div>
      <div class="menu" @click=${(s) => s.stopPropagation()}>
        ${i ? o`<button @click=${() => this._startReply(t)}>${this._t("reply")}</button>` : h}
        ${t.text && !t.extra?.game ? o`<button @click=${() => this._copy(t)}>${this._t("copy")}</button>` : h}
        ${this._canEdit(t) ? o`<button @click=${() => this._startEdit(t)}>${this._t("edit")}</button>` : h}
        <button
          @click=${() => {
      this._context = null, this._sheet = { kind: "details", message: t };
    }}
        >
          ${this._t("details")}
        </button>
        ${t.extra?.game ? h : o`<button
              @click=${() => {
      this._context = null, this._sheet = { kind: "forward", message: t };
    }}
            >
              ${this._t("forward")}
            </button>`}
        ${t.sender_id === this._me ? o`<button class="danger" @click=${() => this._deleteMessage(t)}>${this._t("delete_message")}</button>` : h}
      </div>
    </div>`;
  }
  _renderViewer(t) {
    const e = t.mime.startsWith("video/");
    return o`<div class="viewer" @click=${() => this._viewer = null}>
      ${e ? o`<video src=${t.url ?? ""} controls autoplay playsinline @click=${(i) => i.stopPropagation()}></video>` : o`<img src=${t.url ?? ""} alt="" />`}
      <button class="icon-btn close" aria-label=${this._t("cancel")}>${m("close")}</button>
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
      case "games":
        e = this._renderGamesSheet(t);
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
        <span class="avatar" style="width:40px;height:40px;background:var(--fc-accent)">${m("group")}</span>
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
          @change=${(a) => {
        const r = new Set(e);
        a.target.checked ? r.add(s.user_id) : r.delete(s.user_id), i(r);
      }}
        />
        ${this._avatar(s.user_id, 36)} ${s.name}
      </label>`
    );
  }
  _renderInfoSheet(t) {
    const e = this._current;
    if (!e) return o``;
    const i = this._isMuted(e), s = e.kind === "group", a = new Set(e.members.map((l) => l.user_id)), r = this._others().filter((l) => !a.has(l.user_id));
    return o`
      <h2>${this._title(e)}</h2>
      ${s && t.rename !== null ? o`<input
              type="text"
              maxlength="64"
              .value=${t.rename}
              @input=${(l) => this._sheet = { ...t, rename: l.target.value }}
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
            </div>` : h}
      ${e.kind !== "system" ? o`<h3>${this._t("members")}</h3>
            ${e.members.map(
      (l) => o`<div class="option">
                ${this._avatar(l.user_id, 36)} ${this._name(l.user_id)}
                ${this._zoneLabel(l.user_id) ? o`<span class="zone">📍 ${this._zoneLabel(l.user_id)}</span>` : h}
              </div>`
    )}` : h}
      ${s && t.addSelected !== null ? o`<h3>${this._t("add_members")}</h3>
            ${this._personPicker(r, t.addSelected, (l) => this._sheet = { ...t, addSelected: l })}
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
            </div>` : h}
      <h3>${this._t("settings")}</h3>
      <button
        class="option"
        @click=${async () => {
      await this._api.mute(e.id, !i).catch(() => this._showToast(this._t("error")));
    }}
      >
        ${m("bellOff")} ${i ? this._t("unmute") : this._t("mute")}
      </button>
      <button class="option" @click=${() => this._clearHistory(e, !1)}>
        ${m("broom")} ${this._t("clear_for_me")}
      </button>
      ${this._boot?.is_admin && e.kind !== "system" ? o`<button class="option danger" @click=${() => this._clearHistory(e, !0)}>
            ${m("broom")} ${this._t("clear_for_everyone")}
          </button>` : h}
      ${s ? o`
            <button class="option" @click=${() => this._sheet = { ...t, rename: e.name ?? "" }}>
              ${m("compose")} ${this._t("group_name")}
            </button>
            ${r.length ? o`<button class="option" @click=${() => this._sheet = { ...t, addSelected: /* @__PURE__ */ new Set() }}>
                  ${m("plus")} ${this._t("add_members")}
                </button>` : h}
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
                </button>` : h}
          ` : h}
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
    const e = t.extra?.location, i = (r) => new Date(r * 1e3).toLocaleString(this._language, { dateStyle: "medium", timeStyle: "short" }), s = e?.lat !== void 0 && e?.lon !== void 0, a = e ? e.zone ?? (e.state === "not_home" ? this._t("away") : e.state) : "";
    return o`
      <h2>${this._t("details")}</h2>
      <dl class="details">
        <dt>${this._t("sent_at")}</dt>
        <dd>${this._name(t.sender_id)}, ${i(t.created_at)}</dd>
        ${e ? o`<dt>${this._t("location")}</dt>
              <dd>📍 ${a}</dd>
              ${s ? o`<dt>${this._t("coordinates")}</dt>
                    <dd>
                      ${e.lat.toFixed(5)}, ${e.lon.toFixed(5)}
                      ${e.accuracy !== void 0 ? this._t("accuracy", { m: String(e.accuracy) }) : ""}
                      <br /><small>${this._t("position_age", { time: i(e.updated) })}</small>
                    </dd>` : h}` : o`<dt>${this._t("location")}</dt>
              <dd>${this._t("no_location")}</dd>`}
      </dl>
      ${s ? o`<div class="actions">
            <button
              class="btn primary"
              @click=${() => this._openMap(null, {
      lat: e.lat,
      lon: e.lon,
      label: `${this._name(t.sender_id)} · ${i(t.created_at)}`
    })}
            >
              ${this._t("open_map")}
            </button>
          </div>` : h}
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
N.styles = [ye, we], N.properties = {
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
  _shares: { state: !0 },
  _mapView: { state: !0 },
  _game: { state: !0 }
};
let X = N;
customElements.get("family-chat-panel") || customElements.define("family-chat-panel", X);
export {
  h as A,
  X as F,
  zt as a,
  o as b,
  R as i,
  Nt as r,
  Xt as w
};
