/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const K = globalThis, mt = K.ShadowRoot && (K.ShadyCSS === void 0 || K.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, gt = Symbol(), kt = /* @__PURE__ */ new WeakMap();
let Qt = class {
  constructor(t, e, i) {
    if (this._$cssResult$ = !0, i !== gt) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = t, this.t = e;
  }
  get styleSheet() {
    let t = this.o;
    const e = this.t;
    if (mt && t === void 0) {
      const i = e !== void 0 && e.length === 1;
      i && (t = kt.get(e)), t === void 0 && ((this.o = t = new CSSStyleSheet()).replaceSync(this.cssText), i && kt.set(e, t));
    }
    return t;
  }
  toString() {
    return this.cssText;
  }
};
const pe = (n) => new Qt(typeof n == "string" ? n : n + "", void 0, gt), Xt = (n, ...t) => {
  const e = n.length === 1 ? n[0] : t.reduce((i, s, a) => i + ((r) => {
    if (r._$cssResult$ === !0) return r.cssText;
    if (typeof r == "number") return r;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + r + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(s) + n[a + 1], n[0]);
  return new Qt(e, n, gt);
}, me = (n, t) => {
  if (mt) n.adoptedStyleSheets = t.map((e) => e instanceof CSSStyleSheet ? e : e.styleSheet);
  else for (const e of t) {
    const i = document.createElement("style"), s = K.litNonce;
    s !== void 0 && i.setAttribute("nonce", s), i.textContent = e.cssText, n.appendChild(i);
  }
}, St = mt ? (n) => n : (n) => n instanceof CSSStyleSheet ? ((t) => {
  let e = "";
  for (const i of t.cssRules) e += i.cssText;
  return pe(e);
})(n) : n;
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { is: ge, defineProperty: fe, getOwnPropertyDescriptor: be, getOwnPropertyNames: ve, getOwnPropertySymbols: ye, getPrototypeOf: $e } = Object, J = globalThis, At = J.trustedTypes, we = At ? At.emptyScript : "", xe = J.reactiveElementPolyfillSupport, P = (n, t) => n, dt = { toAttribute(n, t) {
  switch (t) {
    case Boolean:
      n = n ? we : null;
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
} }, Jt = (n, t) => !ge(n, t), Mt = { attribute: !0, type: String, converter: dt, reflect: !1, useDefault: !1, hasChanged: Jt };
Symbol.metadata ??= Symbol("metadata"), J.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let C = class extends HTMLElement {
  static addInitializer(t) {
    this._$Ei(), (this.l ??= []).push(t);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(t, e = Mt) {
    if (e.state && (e.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(t) && ((e = Object.create(e)).wrapped = !0), this.elementProperties.set(t, e), !e.noAccessor) {
      const i = Symbol(), s = this.getPropertyDescriptor(t, i, e);
      s !== void 0 && fe(this.prototype, t, s);
    }
  }
  static getPropertyDescriptor(t, e, i) {
    const { get: s, set: a } = be(this.prototype, t) ?? { get() {
      return this[e];
    }, set(r) {
      this[e] = r;
    } };
    return { get: s, set(r) {
      const c = s?.call(this);
      a?.call(this, r), this.requestUpdate(t, c, i);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(t) {
    return this.elementProperties.get(t) ?? Mt;
  }
  static _$Ei() {
    if (this.hasOwnProperty(P("elementProperties"))) return;
    const t = $e(this);
    t.finalize(), t.l !== void 0 && (this.l = [...t.l]), this.elementProperties = new Map(t.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(P("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(P("properties"))) {
      const e = this.properties, i = [...ve(e), ...ye(e)];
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
      for (const s of i) e.unshift(St(s));
    } else t !== void 0 && e.push(St(t));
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
    return me(t, this.constructor.elementStyles), t;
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
      const a = (i.converter?.toAttribute !== void 0 ? i.converter : dt).toAttribute(e, i.type);
      this._$Em = t, a == null ? this.removeAttribute(s) : this.setAttribute(s, a), this._$Em = null;
    }
  }
  _$AK(t, e) {
    const i = this.constructor, s = i._$Eh.get(t);
    if (s !== void 0 && this._$Em !== s) {
      const a = i.getPropertyOptions(s), r = typeof a.converter == "function" ? { fromAttribute: a.converter } : a.converter?.fromAttribute !== void 0 ? a.converter : dt;
      this._$Em = s;
      const c = r.fromAttribute(e, a.type);
      this[s] = c ?? this._$Ej?.get(s) ?? c, this._$Em = null;
    }
  }
  requestUpdate(t, e, i, s = !1, a) {
    if (t !== void 0) {
      const r = this.constructor;
      if (s === !1 && (a = this[t]), i ??= r.getPropertyOptions(t), !((i.hasChanged ?? Jt)(a, e) || i.useDefault && i.reflect && a === this._$Ej?.get(t) && !this.hasAttribute(r._$Eu(t, i)))) return;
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
        const { wrapped: r } = a, c = this[s];
        r !== !0 || this._$AL.has(s) || c === void 0 || this.C(s, void 0, a, c);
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
C.elementStyles = [], C.shadowRootOptions = { mode: "open" }, C[P("elementProperties")] = /* @__PURE__ */ new Map(), C[P("finalized")] = /* @__PURE__ */ new Map(), xe?.({ ReactiveElement: C }), (J.reactiveElementVersions ??= []).push("2.1.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const ft = globalThis, zt = (n) => n, Y = ft.trustedTypes, Tt = Y ? Y.createPolicy("lit-html", { createHTML: (n) => n }) : void 0, te = "$lit$", x = `lit$${Math.random().toFixed(9).slice(2)}$`, ee = "?" + x, ke = `<${ee}>`, M = document, U = () => M.createComment(""), N = (n) => n === null || typeof n != "object" && typeof n != "function", bt = Array.isArray, Se = (n) => bt(n) || typeof n?.[Symbol.iterator] == "function", it = `[ 	
\f\r]`, V = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, Ct = /-->/g, Et = />/g, k = RegExp(`>|${it}(?:([^\\s"'>=/]+)(${it}*=${it}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), Lt = /'/g, Rt = /"/g, ie = /^(?:script|style|textarea|title)$/i, se = (n) => (t, ...e) => ({ _$litType$: n, strings: t, values: e }), o = se(1), Ae = se(2), z = Symbol.for("lit-noChange"), d = Symbol.for("lit-nothing"), Ht = /* @__PURE__ */ new WeakMap(), A = M.createTreeWalker(M, 129);
function ne(n, t) {
  if (!bt(n) || !n.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return Tt !== void 0 ? Tt.createHTML(t) : t;
}
const Me = (n, t) => {
  const e = n.length - 1, i = [];
  let s, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", r = V;
  for (let c = 0; c < e; c++) {
    const l = n[c];
    let _, h, u = -1, p = 0;
    for (; p < l.length && (r.lastIndex = p, h = r.exec(l), h !== null); ) p = r.lastIndex, r === V ? h[1] === "!--" ? r = Ct : h[1] !== void 0 ? r = Et : h[2] !== void 0 ? (ie.test(h[2]) && (s = RegExp("</" + h[2], "g")), r = k) : h[3] !== void 0 && (r = k) : r === k ? h[0] === ">" ? (r = s ?? V, u = -1) : h[1] === void 0 ? u = -2 : (u = r.lastIndex - h[2].length, _ = h[1], r = h[3] === void 0 ? k : h[3] === '"' ? Rt : Lt) : r === Rt || r === Lt ? r = k : r === Ct || r === Et ? r = V : (r = k, s = void 0);
    const m = r === k && n[c + 1].startsWith("/>") ? " " : "";
    a += r === V ? l + ke : u >= 0 ? (i.push(_), l.slice(0, u) + te + l.slice(u) + x + m) : l + x + (u === -2 ? c : m);
  }
  return [ne(n, a + (n[e] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), i];
};
class O {
  constructor({ strings: t, _$litType$: e }, i) {
    let s;
    this.parts = [];
    let a = 0, r = 0;
    const c = t.length - 1, l = this.parts, [_, h] = Me(t, e);
    if (this.el = O.createElement(_, i), A.currentNode = this.el.content, e === 2 || e === 3) {
      const u = this.el.content.firstChild;
      u.replaceWith(...u.childNodes);
    }
    for (; (s = A.nextNode()) !== null && l.length < c; ) {
      if (s.nodeType === 1) {
        if (s.hasAttributes()) for (const u of s.getAttributeNames()) if (u.endsWith(te)) {
          const p = h[r++], m = s.getAttribute(u).split(x), v = /([.?@])?(.*)/.exec(p);
          l.push({ type: 1, index: a, name: v[2], strings: m, ctor: v[1] === "." ? Te : v[1] === "?" ? Ce : v[1] === "@" ? Ee : tt }), s.removeAttribute(u);
        } else u.startsWith(x) && (l.push({ type: 6, index: a }), s.removeAttribute(u));
        if (ie.test(s.tagName)) {
          const u = s.textContent.split(x), p = u.length - 1;
          if (p > 0) {
            s.textContent = Y ? Y.emptyScript : "";
            for (let m = 0; m < p; m++) s.append(u[m], U()), A.nextNode(), l.push({ type: 2, index: ++a });
            s.append(u[p], U());
          }
        }
      } else if (s.nodeType === 8) if (s.data === ee) l.push({ type: 2, index: a });
      else {
        let u = -1;
        for (; (u = s.data.indexOf(x, u + 1)) !== -1; ) l.push({ type: 7, index: a }), u += x.length - 1;
      }
      a++;
    }
  }
  static createElement(t, e) {
    const i = M.createElement("template");
    return i.innerHTML = t, i;
  }
}
function L(n, t, e = n, i) {
  if (t === z) return t;
  let s = i !== void 0 ? e._$Co?.[i] : e._$Cl;
  const a = N(t) ? void 0 : t._$litDirective$;
  return s?.constructor !== a && (s?._$AO?.(!1), a === void 0 ? s = void 0 : (s = new a(n), s._$AT(n, e, i)), i !== void 0 ? (e._$Co ??= [])[i] = s : e._$Cl = s), s !== void 0 && (t = L(n, s._$AS(n, t.values), s, i)), t;
}
class ze {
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
    const { el: { content: e }, parts: i } = this._$AD, s = (t?.creationScope ?? M).importNode(e, !0);
    A.currentNode = s;
    let a = A.nextNode(), r = 0, c = 0, l = i[0];
    for (; l !== void 0; ) {
      if (r === l.index) {
        let _;
        l.type === 2 ? _ = new R(a, a.nextSibling, this, t) : l.type === 1 ? _ = new l.ctor(a, l.name, l.strings, this, t) : l.type === 6 && (_ = new Le(a, this, t)), this._$AV.push(_), l = i[++c];
      }
      r !== l?.index && (a = A.nextNode(), r++);
    }
    return A.currentNode = M, s;
  }
  p(t) {
    let e = 0;
    for (const i of this._$AV) i !== void 0 && (i.strings !== void 0 ? (i._$AI(t, i, e), e += i.strings.length - 2) : i._$AI(t[e])), e++;
  }
}
class R {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(t, e, i, s) {
    this.type = 2, this._$AH = d, this._$AN = void 0, this._$AA = t, this._$AB = e, this._$AM = i, this.options = s, this._$Cv = s?.isConnected ?? !0;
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
    t = L(this, t, e), N(t) ? t === d || t == null || t === "" ? (this._$AH !== d && this._$AR(), this._$AH = d) : t !== this._$AH && t !== z && this._(t) : t._$litType$ !== void 0 ? this.$(t) : t.nodeType !== void 0 ? this.T(t) : Se(t) ? this.k(t) : this._(t);
  }
  O(t) {
    return this._$AA.parentNode.insertBefore(t, this._$AB);
  }
  T(t) {
    this._$AH !== t && (this._$AR(), this._$AH = this.O(t));
  }
  _(t) {
    this._$AH !== d && N(this._$AH) ? this._$AA.nextSibling.data = t : this.T(M.createTextNode(t)), this._$AH = t;
  }
  $(t) {
    const { values: e, _$litType$: i } = t, s = typeof i == "number" ? this._$AC(t) : (i.el === void 0 && (i.el = O.createElement(ne(i.h, i.h[0]), this.options)), i);
    if (this._$AH?._$AD === s) this._$AH.p(e);
    else {
      const a = new ze(s, this), r = a.u(this.options);
      a.p(e), this.T(r), this._$AH = a;
    }
  }
  _$AC(t) {
    let e = Ht.get(t.strings);
    return e === void 0 && Ht.set(t.strings, e = new O(t)), e;
  }
  k(t) {
    bt(this._$AH) || (this._$AH = [], this._$AR());
    const e = this._$AH;
    let i, s = 0;
    for (const a of t) s === e.length ? e.push(i = new R(this.O(U()), this.O(U()), this, this.options)) : i = e[s], i._$AI(a), s++;
    s < e.length && (this._$AR(i && i._$AB.nextSibling, s), e.length = s);
  }
  _$AR(t = this._$AA.nextSibling, e) {
    for (this._$AP?.(!1, !0, e); t !== this._$AB; ) {
      const i = zt(t).nextSibling;
      zt(t).remove(), t = i;
    }
  }
  setConnected(t) {
    this._$AM === void 0 && (this._$Cv = t, this._$AP?.(t));
  }
}
class tt {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(t, e, i, s, a) {
    this.type = 1, this._$AH = d, this._$AN = void 0, this.element = t, this.name = e, this._$AM = s, this.options = a, i.length > 2 || i[0] !== "" || i[1] !== "" ? (this._$AH = Array(i.length - 1).fill(new String()), this.strings = i) : this._$AH = d;
  }
  _$AI(t, e = this, i, s) {
    const a = this.strings;
    let r = !1;
    if (a === void 0) t = L(this, t, e, 0), r = !N(t) || t !== this._$AH && t !== z, r && (this._$AH = t);
    else {
      const c = t;
      let l, _;
      for (t = a[0], l = 0; l < a.length - 1; l++) _ = L(this, c[i + l], e, l), _ === z && (_ = this._$AH[l]), r ||= !N(_) || _ !== this._$AH[l], _ === d ? t = d : t !== d && (t += (_ ?? "") + a[l + 1]), this._$AH[l] = _;
    }
    r && !s && this.j(t);
  }
  j(t) {
    t === d ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, t ?? "");
  }
}
class Te extends tt {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(t) {
    this.element[this.name] = t === d ? void 0 : t;
  }
}
class Ce extends tt {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(t) {
    this.element.toggleAttribute(this.name, !!t && t !== d);
  }
}
class Ee extends tt {
  constructor(t, e, i, s, a) {
    super(t, e, i, s, a), this.type = 5;
  }
  _$AI(t, e = this) {
    if ((t = L(this, t, e, 0) ?? d) === z) return;
    const i = this._$AH, s = t === d && i !== d || t.capture !== i.capture || t.once !== i.once || t.passive !== i.passive, a = t !== d && (i === d || s);
    s && this.element.removeEventListener(this.name, this, i), a && this.element.addEventListener(this.name, this, t), this._$AH = t;
  }
  handleEvent(t) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, t) : this._$AH.handleEvent(t);
  }
}
class Le {
  constructor(t, e, i) {
    this.element = t, this.type = 6, this._$AN = void 0, this._$AM = e, this.options = i;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(t) {
    L(this, t);
  }
}
const Re = { I: R }, He = ft.litHtmlPolyfillSupport;
He?.(O, R), (ft.litHtmlVersions ??= []).push("3.3.3");
const Ve = (n, t, e) => {
  const i = e?.renderBefore ?? t;
  let s = i._$litPart$;
  if (s === void 0) {
    const a = e?.renderBefore ?? null;
    i._$litPart$ = s = new R(t.insertBefore(U(), a), a, void 0, e ?? {});
  }
  return s._$AI(n), s;
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const vt = globalThis;
let D = class extends C {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const t = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= t.firstChild, t;
  }
  update(t) {
    const e = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(t), this._$Do = Ve(e, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(!0);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(!1);
  }
  render() {
    return z;
  }
};
D._$litElement$ = !0, D.finalized = !0, vt.litElementHydrateSupport?.({ LitElement: D });
const je = vt.litElementPolyfillSupport;
je?.({ LitElement: D });
(vt.litElementVersions ??= []).push("4.2.2");
const Vt = "family-chat-chunk-reload", jt = 6e4;
function Pe(n) {
  const t = String(n?.message ?? n);
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported|Failed to fetch module/i.test(
    t
  );
}
async function W(n) {
  try {
    return await n();
  } catch (t) {
    if (Pe(t)) {
      let e = 0;
      try {
        e = Number(sessionStorage.getItem(Vt) ?? 0), Date.now() - e > jt && sessionStorage.setItem(Vt, String(Date.now()));
      } catch {
      }
      if (Date.now() - e > jt)
        return window.location.reload(), new Promise(() => {
        });
    }
    throw t;
  }
}
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const De = { CHILD: 2 }, Ue = (n) => (...t) => ({ _$litDirective$: n, values: t });
let Ne = class {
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
const { I: Oe } = Re, Pt = (n) => n, Dt = () => document.createComment(""), j = (n, t, e) => {
  const i = n._$AA.parentNode, s = t === void 0 ? n._$AB : t._$AA;
  if (e === void 0) {
    const a = i.insertBefore(Dt(), s), r = i.insertBefore(Dt(), s);
    e = new Oe(a, r, n, n.options);
  } else {
    const a = e._$AB.nextSibling, r = e._$AM, c = r !== n;
    if (c) {
      let l;
      e._$AQ?.(n), e._$AM = n, e._$AP !== void 0 && (l = n._$AU) !== r._$AU && e._$AP(l);
    }
    if (a !== s || c) {
      let l = e._$AA;
      for (; l !== a; ) {
        const _ = Pt(l).nextSibling;
        Pt(i).insertBefore(l, s), l = _;
      }
    }
  }
  return e;
}, S = (n, t, e = n) => (n._$AI(t, e), n), qe = {}, Ie = (n, t = qe) => n._$AH = t, Ge = (n) => n._$AH, st = (n) => {
  n._$AR(), n._$AA.remove();
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const Ut = (n, t, e) => {
  const i = /* @__PURE__ */ new Map();
  for (let s = t; s <= e; s++) i.set(n[s], s);
  return i;
}, Be = Ue(class extends Ne {
  constructor(n) {
    if (super(n), n.type !== De.CHILD) throw Error("repeat() can only be used in text expressions");
  }
  dt(n, t, e) {
    let i;
    e === void 0 ? e = t : t !== void 0 && (i = t);
    const s = [], a = [];
    let r = 0;
    for (const c of n) s[r] = i ? i(c, r) : r, a[r] = e(c, r), r++;
    return { values: a, keys: s };
  }
  render(n, t, e) {
    return this.dt(n, t, e).values;
  }
  update(n, [t, e, i]) {
    const s = Ge(n), { values: a, keys: r } = this.dt(t, e, i);
    if (!Array.isArray(s)) return this.ut = r, a;
    const c = this.ut ??= [], l = [];
    let _, h, u = 0, p = s.length - 1, m = 0, v = a.length - 1;
    for (; u <= p && m <= v; ) if (s[u] === null) u++;
    else if (s[p] === null) p--;
    else if (c[u] === r[m]) l[m] = S(s[u], a[m]), u++, m++;
    else if (c[p] === r[v]) l[v] = S(s[p], a[v]), p--, v--;
    else if (c[u] === r[v]) l[v] = S(s[u], a[v]), j(n, l[v + 1], s[u]), u++, v--;
    else if (c[p] === r[m]) l[m] = S(s[p], a[m]), j(n, s[u], s[p]), p--, m++;
    else if (_ === void 0 && (_ = Ut(r, m, v), h = Ut(c, u, p)), _.has(c[u])) if (_.has(c[p])) {
      const f = h.get(r[m]), y = f !== void 0 ? s[f] : null;
      if (y === null) {
        const b = j(n, s[u]);
        S(b, a[m]), l[m] = b;
      } else l[m] = S(y, a[m]), j(n, s[u], y), s[f] = null;
      m++;
    } else st(s[p]), p--;
    else st(s[u]), u++;
    for (; m <= v; ) {
      const f = j(n, l[v + 1]);
      S(f, a[m]), l[m++] = f;
    }
    for (; u <= p; ) {
      const f = s[u++];
      f !== null && st(f);
    }
    return this.ut = r, Ie(n, l), z;
  }
});
class Fe {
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
  /**
   * Subscribe to live updates. Resolves with the unsubscribe function.
   *
   * The websocket library's own resubscribe is off: after a Home Assistant
   * restart the socket comes back before family_chat is loaded, the library's
   * one retry fails and the subscription is silently lost. The panel
   * resubscribes itself on every reconnect instead.
   */
  subscribe(t, e) {
    return this.hass().connection.subscribeMessage(
      e,
      { type: "family_chat/subscribe", language: t },
      { resubscribe: !1 }
    );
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
  nudge(t, e) {
    return this.call("nudge", { conversation_id: t, user_id: e });
  }
  nudgeAck(t, e) {
    return this.call("nudge/ack", { conversation_id: t, message_id: e });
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
  /** The caller's chat with the computer (created on first use). */
  gameBotChat() {
    return this.call("game/bot_chat", {});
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
  /** Keep photo metadata (EXIF) when sending; null follows the integration default. */
  setKeepExif(t) {
    return this.call("prefs/set", { keep_exif: t });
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
      let c = String(r.status);
      try {
        c = (await r.json()).error ?? c;
      } catch {
      }
      throw new Error(c);
    }
    return r.json();
  }
  // -- shared lists (Home Assistant to-do lists) ---------------------------
  /**
   * Follow a to-do list's items with Home Assistant's own subscription: the
   * first event has every item, later ones follow each change.
   */
  subscribeTodo(t, e) {
    return this.hass().connection.subscribeMessage(
      (i) => e(i.items ?? []),
      { type: "todo/item/subscribe", entity_id: t },
      { resubscribe: !1 }
    );
  }
  listAdd(t, e) {
    return this.call("lists/add", { entity_id: t, items: e });
  }
  listSetDone(t, e, i) {
    return this.call("lists/update", { entity_id: t, uid: e, done: i });
  }
  listRename(t, e, i) {
    return this.call("lists/update", { entity_id: t, uid: e, rename: i });
  }
  listRemove(t, e) {
    return this.call("lists/remove", { entity_id: t, uids: e });
  }
  /** Remember the open items the user has now seen (clears the unread badge). */
  listSeen(t, e) {
    return this.call("lists/seen", { entity_id: t, uids: e });
  }
  listClearCompleted(t) {
    return this.call("lists/clear_completed", { entity_id: t });
  }
}
const ae = {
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
  download: "Download",
  copied: "Copied",
  copy_chat_id: "Copy chat ID (for automations)",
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
  nudge: "Nudge",
  nudge_person: "👋 Nudge {name}",
  nudge_hint: "Makes their phone vibrate",
  nudge_sent: "👋 Nudged {name}",
  nudge_you_sent: "👋 You nudged {name}",
  nudge_got: "👋 {name} nudged you",
  nudge_other: "👋 {name} nudged {target}",
  nudge_rate_limited: "You can nudge {name} again in a minute",
  nudge_ack: "👍 Here I am",
  nudge_ack_line: "👍 {name}: here I am",
  nudge_preview: "👋 Nudge",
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
  photos: "Photos",
  keep_exif: "Keep photo details (EXIF)",
  keep_exif_hint: "Camera model, time taken and the GPS position where the photo was taken. When off, they are removed before sending.",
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
  game_sketch: "Draw and guess",
  game_story: "Story chain",
  game_teamquiz: "Team quiz",
  game_spy: "Who is the spy?",
  game_charades: "Say it, draw it, act it!",
  game_mode_mix: "Mixed",
  game_mode_say: "Say it",
  game_mode_draw: "Draw it",
  game_mode_act: "Act it (one room)",
  game_helper_on: "Computer helps the smaller team",
  game_helper_off: "No computer help",
  game_cat_all: "All",
  game_cat_board: "Board games",
  game_cat_quick: "Quick and lucky",
  game_cat_words: "Quiz and words",
  game_cat_creative: "Creative",
  game_cat_team: "Team games",
  game_opt_laps: "{n} rounds",
  game_opt_time: "{n} s",
  game_see_sentence: "See the last sentence",
  game_see_words: "See only its last words",
  game_setup_opening: "Opening line (optional; else a random one)",
  game_story_done: "The story is ready 📖",
  game_genre_any: "Any genre",
  game_genre_fairy: "Fairy tale",
  game_genre_crime: "Mystery",
  game_genre_horror: "Spooky",
  game_genre_scifi: "Sci-fi",
  game_genre_love: "Love story",
  game_secret_on: "Secret words",
  game_secret_off: "No secret words",
  game_vote_on: "Vote at the end",
  game_vote_off: "No vote",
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
  bot_name: "Computer",
  bot_hint: "Play with the computer, or alone.",
  game_new: "New game",
  game_play: "Play",
  game_level_easy: "Easy",
  game_level_medium: "Medium",
  game_level_hard: "Hard",
  game_level_none: "Alone",
  game_solo_over: "Game over",
  game_setup_secret: "Who or what are you? (only you see it)",
  game_setup_secret_hint: "Hint, e.g. a person or an animal (optional)",
  game_setup_needed: "Fill in the secret first",
  game_join: "Join",
  game_leave: "Leave",
  game_lobby_host: "{n} joined · start when everyone is in",
  game_lobby_waiting: "{n} joined · waiting for more",
  game_lobby_open: "{name} starts a game · {n} joined",
  game_lobby_in: "You're in · {n} joined",
  game_waiting_many: "Waiting for {names}",
  list_add_placeholder: "Add an item…",
  list_add: "Add",
  list_open_count: "{count} to do",
  list_all_done: "All done",
  list_empty: "The list is empty. Type below to add something.",
  list_completed: "Completed ({count})",
  list_clear_completed: "Delete completed",
  list_done: "Mark as done",
  list_restore: "Put back on the list",
  list_rename: "Rename",
  list_delete: "Delete",
  list_deleted: "Deleted: {item}",
  list_undo: "Undo",
  list_unavailable: "The list is not available right now",
  list_hint: "Tap to tick off · swipe or long-press to delete",
  list_hint_no_delete: "Tap to tick off",
  list_added: "Added: {items}",
  list_restored: "Back on the list: {items}",
  list_exists: "Already on the list: {items}",
  list_add_to: "Add to list",
  list_pick: "Add to which list?",
  list_command_empty: "Write what to add, e.g. /list milk",
  list_none: "No shared list is set up",
  list_new_items: "New items",
  list_suggest_restore: "Put back",
  list_suggest_exists: "On the list"
}, Ke = {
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
  download: "Letöltés",
  copied: "Másolva",
  copy_chat_id: "Azonosító másolása (automatizáláshoz)",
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
  nudge: "Megbökés",
  nudge_person: "👋 {name} megbökése",
  nudge_hint: "Megrezgeti a telefonját",
  nudge_sent: "👋 Megbökés elküldve: {name}",
  nudge_you_sent: "👋 Megbökés elküldve: {name}",
  nudge_got: "👋 {name} megbökött",
  nudge_other: "👋 Megbökés: {name} → {target}",
  nudge_rate_limited: "{name} egy perc múlva bökhető meg újra",
  nudge_ack: "👍 Itt vagyok",
  nudge_ack_line: "👍 {name}: itt vagyok",
  nudge_preview: "👋 Megbökés",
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
  photos: "Fotók",
  keep_exif: "Fotóadatok megtartása (EXIF)",
  keep_exif_hint: "Fényképezőgép-típus, készítési idő és a fotó készítésének GPS-helye. Kikapcsolva küldés előtt törlődnek.",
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
  game_sketch: "Rajzolós találgatás",
  game_story: "Közös történet",
  game_teamquiz: "Csapatkvíz",
  game_spy: "Ki a kém?",
  game_charades: "Mondd, rajzold, mutasd!",
  game_mode_mix: "Vegyes",
  game_mode_say: "Magyarázás",
  game_mode_draw: "Rajzolás",
  game_mode_act: "Mutogatás (egy szobában)",
  game_helper_on: "A gép segít a kisebb csapatnak",
  game_helper_off: "Gép segítség nélkül",
  game_cat_all: "Mind",
  game_cat_board: "Táblás",
  game_cat_quick: "Gyors, szerencse",
  game_cat_words: "Kvíz és szavak",
  game_cat_creative: "Kreatív",
  game_cat_team: "Csapatjáték",
  game_opt_laps: "{n} kör",
  game_opt_time: "{n} mp",
  game_see_sentence: "Látszik az előző mondat",
  game_see_words: "Csak az utolsó szavak látszanak",
  game_setup_opening: "Kezdőmondat (nem kötelező; különben véletlen)",
  game_story_done: "Kész a történet 📖",
  game_genre_any: "Bármilyen műfaj",
  game_genre_fairy: "Mese",
  game_genre_crime: "Krimi",
  game_genre_horror: "Horror",
  game_genre_scifi: "Sci-fi",
  game_genre_love: "Szerelmes",
  game_secret_on: "Titkos szavak",
  game_secret_off: "Titkos szavak nélkül",
  game_vote_on: "Szavazás a végén",
  game_vote_off: "Szavazás nélkül",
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
  bot_name: "Gép",
  bot_hint: "Játssz a géppel, vagy egyedül.",
  game_new: "Új játék",
  game_play: "Játék",
  game_level_easy: "Könnyű",
  game_level_medium: "Közepes",
  game_level_hard: "Nehéz",
  game_level_none: "Egyedül",
  game_solo_over: "Vége a játéknak",
  game_setup_secret: "Ki vagy mi vagy? (csak te látod)",
  game_setup_secret_hint: "Segítség, pl. személy vagy állat (nem kötelező)",
  game_setup_needed: "Előbb add meg, kire gondolsz",
  game_join: "Beszállok",
  game_leave: "Kiszállok",
  game_lobby_host: "{n} csatlakozott · indítsd, ha mindenki itt van",
  game_lobby_waiting: "{n} csatlakozott · várunk még játékosokra",
  game_lobby_open: "{name} játékot indít · {n} csatlakozott",
  game_lobby_in: "Benne vagy · {n} csatlakozott",
  game_waiting_many: "Várjuk: {names}",
  list_add_placeholder: "Új tétel…",
  list_add: "Hozzáadás",
  list_open_count: "{count} tétel van hátra",
  list_all_done: "Minden kész",
  list_empty: "A lista üres. Írj be lent valamit.",
  list_completed: "Kész ({count})",
  list_clear_completed: "Kész tételek törlése",
  list_done: "Késznek jelöl",
  list_restore: "Visszatesz a listára",
  list_rename: "Átnevezés",
  list_delete: "Törlés",
  list_deleted: "Törölve: {item}",
  list_undo: "Visszavonás",
  list_unavailable: "A lista most nem érhető el",
  list_hint: "Koppintás: kész · húzás vagy hosszú nyomás: törlés",
  list_hint_no_delete: "Koppintás: kész",
  list_added: "Felírva: {items}",
  list_restored: "Visszatéve a listára: {items}",
  list_exists: "Már a listán van: {items}",
  list_add_to: "Hozzáadás a listához",
  list_pick: "Melyik listára?",
  list_command_empty: "Írd utána, mit írjak fel, pl. /lista tej",
  list_none: "Nincs beállítva közös lista",
  list_new_items: "Új tételek",
  list_suggest_restore: "Visszatesz",
  list_suggest_exists: "Már a listán"
}, re = { en: ae, hu: Ke };
function oe(n) {
  const t = (n ?? "en").toLowerCase().split("-")[0];
  return t in re ? t : "en";
}
function Nt(n) {
  const t = re[oe(n)];
  return (e, i) => {
    let s = t[e] ?? ae[e] ?? e;
    if (i)
      for (const [a, r] of Object.entries(i))
        s = s.replaceAll(`{${a}}`, r);
    return s;
  };
}
const We = {
  dice: "M5,3H19A2,2 0 0,1 21,5V19A2,2 0 0,1 19,21H5A2,2 0 0,1 3,19V5A2,2 0 0,1 5,3M7.5,5.5A2,2 0 0,0 5.5,7.5A2,2 0 0,0 7.5,9.5A2,2 0 0,0 9.5,7.5A2,2 0 0,0 7.5,5.5M16.5,14.5A2,2 0 0,0 14.5,16.5A2,2 0 0,0 16.5,18.5A2,2 0 0,0 18.5,16.5A2,2 0 0,0 16.5,14.5M16.5,5.5A2,2 0 0,0 14.5,7.5A2,2 0 0,0 16.5,9.5A2,2 0 0,0 18.5,7.5A2,2 0 0,0 16.5,5.5M12,10A2,2 0 0,0 10,12A2,2 0 0,0 12,14A2,2 0 0,0 14,12A2,2 0 0,0 12,10M7.5,14.5A2,2 0 0,0 5.5,16.5A2,2 0 0,0 7.5,18.5A2,2 0 0,0 9.5,16.5A2,2 0 0,0 7.5,14.5Z",
  copy: "M19,21H8V7H19M19,5H8A2,2 0 0,0 6,7V21A2,2 0 0,0 8,23H19A2,2 0 0,0 21,21V7A2,2 0 0,0 19,5M16,1H4A2,2 0 0,0 2,3V17H4V3H16V1Z",
  back: "M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z",
  menu: "M3,6H21V8H3V6M3,11H21V13H3V11M3,16H21V18H3V16Z",
  send: "M2,21L23,12L2,3V10L17,12L2,14V21Z",
  camera: "M4,4H7L9,2H15L17,4H20A2,2 0 0,1 22,6V18A2,2 0 0,1 20,20H4A2,2 0 0,1 2,18V6A2,2 0 0,1 4,4M12,7A5,5 0 0,0 7,12A5,5 0 0,0 12,17A5,5 0 0,0 17,12A5,5 0 0,0 12,7M12,9A3,3 0 0,1 15,12A3,3 0 0,1 12,15A3,3 0 0,1 9,12A3,3 0 0,1 12,9Z",
  plus: "M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z",
  compose: "M5,3C3.89,3 3,3.89 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V12H19V19H5V5H12V3H5M17.78,4C17.61,4 17.43,4.07 17.3,4.2L16.08,5.41L18.58,7.91L19.8,6.7C20.06,6.44 20.06,6 19.8,5.75L18.25,4.2C18.12,4.07 17.95,4 17.78,4M15.37,6.12L8,13.5V16H10.5L17.87,8.62L15.37,6.12Z",
  dots: "M12,16A2,2 0 0,1 14,18A2,2 0 0,1 12,20A2,2 0 0,1 10,18A2,2 0 0,1 12,16M12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12A2,2 0 0,1 12,10M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8A2,2 0 0,1 10,6A2,2 0 0,1 12,4Z",
  download: "M5,20H19V18H5M19,9H15V3H9V9H5L12,16L19,9Z",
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
function g(n) {
  return Ae`<svg viewBox="0 0 24 24" aria-hidden="true"><path d=${We[n]}></path></svg>`;
}
const Ze = Xt`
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
`, Ye = Xt`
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
  .avatar.list-avatar {
    background: var(--fc-surface);
    font-size: 24px;
    font-weight: 400;
  }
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
  .event-line {
    text-align: center;
    margin: 8px 0;
  }
  .event-line span {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    color: var(--fc-muted);
    background: var(--fc-surface);
    padding: 3px 10px;
    border-radius: 12px;
  }
  .event-line.flash span {
    animation: fc-flash 1.8s ease-out;
  }
  .event-btn {
    font: inherit;
    font-size: 13px;
    color: var(--fc-accent);
    background: none;
    border: 1px solid currentColor;
    border-radius: 10px;
    padding: 1px 8px;
    cursor: pointer;
  }
  .nudge-btn {
    font-size: 20px;
    line-height: 1;
  }
  .option .nudge-btn {
    margin-left: auto;
  }
  @keyframes fc-nudge {
    0%,
    100% {
      transform: translateX(0);
    }
    10%,
    30%,
    50%,
    70% {
      transform: translateX(-10px) rotate(-1deg);
    }
    20%,
    40%,
    60%,
    80% {
      transform: translateX(10px) rotate(1deg);
    }
  }
  :host([nudged]) .app {
    animation: fc-nudge 0.8s ease-in-out 2;
  }
  @media (prefers-reduced-motion: reduce) {
    :host([nudged]) .app {
      animation: none;
    }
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
  .read-only.bot-bar {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    flex-wrap: wrap;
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
  .viewer-actions {
    position: absolute;
    top: max(10px, env(safe-area-inset-top));
    right: 10px;
    display: flex;
    gap: 6px;
  }
  .viewer-actions .icon-btn {
    color: #fff;
    background: rgba(0, 0, 0, 0.45);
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
  .game-players {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    flex-basis: 100%;
  }
  .game-player {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 2px 9px 2px 2px;
    border-radius: 14px;
    background: var(--fc-bg);
    font-size: 13px;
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
  .chips.game-cats {
    margin: 0 0 4px;
  }
  h3.game-cat {
    margin: 16px 0 0;
    font-size: 13px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--fc-muted);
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
`, le = [69, 120, 105, 102, 0, 0], Qe = 274;
function Xe(n, t, e) {
  return e.every((i, s) => n[t + s] === i);
}
function ce(n, t) {
  return String.fromCharCode(...n.subarray(t, t + 4));
}
function Je(n) {
  if (n[0] !== 255 || n[1] !== 216) return null;
  let t = 2;
  for (; t + 4 <= n.length && n[t] === 255; ) {
    const e = n[t + 1];
    if (e === 218 || e === 217) break;
    const i = n[t + 2] << 8 | n[t + 3];
    if (e === 225 && Xe(n, t + 4, le)) return n.slice(t + 4, t + 2 + i);
    t += 2 + i;
  }
  return null;
}
function* nt(n, t, e) {
  const i = new DataView(n.buffer, n.byteOffset, n.byteLength);
  let s = t;
  for (; s + 8 <= e; ) {
    let a = i.getUint32(s), r = 8;
    if (a === 1 ? (a = Number(i.getBigUint64(s + 8)), r = 16) : a === 0 && (a = e - s), a < r || s + a > e) return;
    yield { type: ce(n, s + 4), start: s + r, end: s + a }, s += a;
  }
}
function T(n, t, e) {
  if (e === 0) return 0;
  if (e === 2) return n.getUint16(t);
  if (e === 4) return n.getUint32(t);
  if (e === 8) return Number(n.getBigUint64(t));
  throw new Error("size");
}
function ti(n) {
  try {
    const t = new DataView(n.buffer, n.byteOffset, n.byteLength), e = [...nt(n, 0, n.length)].find((b) => b.type === "meta");
    if (!e) return null;
    const i = [...nt(n, e.start + 4, e.end)], s = i.find((b) => b.type === "iinf"), a = i.find((b) => b.type === "iloc");
    if (!s || !a) return null;
    let r = null;
    const c = n[s.start], l = s.start + 4 + (c === 0 ? 2 : 4);
    for (const b of nt(n, l, s.end)) {
      if (b.type !== "infe") continue;
      const $ = n[b.start];
      if ($ < 2) continue;
      const H = $ === 2 ? 2 : 4, q = T(t, b.start + 4, H);
      if (ce(n, b.start + 4 + H + 2) === "Exif") {
        r = q;
        break;
      }
    }
    if (r === null) return null;
    const _ = n[a.start];
    let h = a.start + 4;
    const u = n[h] >> 4, p = n[h] & 15, m = n[h + 1] >> 4, v = _ === 1 || _ === 2 ? n[h + 1] & 15 : 0;
    h += 2;
    const f = _ < 2 ? 2 : 4, y = T(t, h, f);
    h += f;
    for (let b = 0; b < y; b++) {
      const $ = T(t, h, f);
      h += f;
      let H = 0;
      (_ === 1 || _ === 2) && (H = t.getUint16(h) & 15, h += 2), h += 2;
      const q = T(t, h, m);
      h += m;
      const _e = t.getUint16(h);
      h += 2;
      const yt = [];
      for (let wt = 0; wt < _e; wt++) {
        h += v;
        const xt = T(t, h, u);
        h += u;
        const ue = T(t, h, p);
        h += p, yt.push(n.subarray(q + xt, q + xt + ue));
      }
      if ($ !== r) continue;
      if (H !== 0) return null;
      const et = Q(yt), $t = et.subarray(4 + new DataView(et.buffer, et.byteOffset).getUint32(0));
      return $t.length < 8 ? null : Q([new Uint8Array(le), $t]);
    }
  } catch {
  }
  return null;
}
function Q(n) {
  const t = new Uint8Array(n.reduce((i, s) => i + s.length, 0));
  let e = 0;
  for (const i of n)
    t.set(i, e), e += i.length;
  return t;
}
function ei(n) {
  const t = n.slice();
  try {
    const i = new DataView(t.buffer, t.byteOffset + 6), s = t[6] === 73, a = i.getUint32(4, s), r = i.getUint16(a, s);
    for (let c = 0; c < r; c++) {
      const l = a + 2 + c * 12;
      i.getUint16(l, s) === Qe && i.setUint16(l + 8, 1, s);
    }
  } catch {
  }
  return t;
}
function ii(n, t) {
  if (t.length + 2 > 65535) return n;
  const e = t.length + 2, i = Q([new Uint8Array([255, 225, e >> 8, e & 255]), t]);
  let s = 2;
  return n[2] === 255 && n[3] === 224 && (s = 4 + (n[4] << 8 | n[5])), Q([n.subarray(0, 2), i, n.subarray(s)]);
}
async function si(n, t) {
  const e = new Uint8Array(await (t ? n : n.slice(0, 262144)).arrayBuffer());
  return t ? ti(e) : Je(e);
}
const ni = /\bhttps?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]]/gi;
function ai(n) {
  const t = [];
  let e = 0;
  for (const i of n.matchAll(ni)) {
    const s = i.index ?? 0;
    s > e && t.push({ text: n.slice(e, s) }), t.push({ text: i[0], href: i[0] }), e = s + i[0].length;
  }
  return e < n.length && t.push({ text: n.slice(e) }), t;
}
function ri(n) {
  const t = n.trim();
  return !t || t.length > 24 ? !1 : /^(?:\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}|\p{Emoji_Modifier})*\s*){1,3}$/u.test(t);
}
function Ot(n) {
  const t = n.trim().split(/\s+/).filter(Boolean);
  return t.length ? (t[0][0] + (t.length > 1 ? t[t.length - 1][0] : "")).toUpperCase() : "?";
}
const qt = ["#e57373", "#f06292", "#ba68c8", "#7986cb", "#4fc3f7", "#4db6ac", "#81c784", "#ffb74d", "#a1887f"];
function at(n) {
  let t = 0;
  for (const e of n) t = t * 31 + e.charCodeAt(0) >>> 0;
  return qt[t % qt.length];
}
function E(n, t) {
  const e = new Date(n * 1e3), i = new Date(t * 1e3);
  return e.getFullYear() === i.getFullYear() && e.getMonth() === i.getMonth() && e.getDate() === i.getDate();
}
function ht(n, t) {
  return new Intl.DateTimeFormat(t, { hour: "2-digit", minute: "2-digit" }).format(new Date(n * 1e3));
}
function rt(n, t, e = Date.now()) {
  const i = new Date(n * 1e3), s = (e - i.getTime()) / 864e5;
  return E(n, e / 1e3) ? ht(n, t) : s < 6 ? new Intl.DateTimeFormat(t, { weekday: "short" }).format(i) : new Intl.DateTimeFormat(t, { month: "short", day: "numeric" }).format(i);
}
function oi(n, t, e, i, s = Date.now()) {
  return E(n, s / 1e3) ? e : E(n, s / 1e3 - 86400) ? i : new Intl.DateTimeFormat(t, { weekday: "long", month: "long", day: "numeric" }).format(new Date(n * 1e3));
}
function li(n) {
  return n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`;
}
function ci(n) {
  if (!n) return "";
  const t = Math.round(n);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}
async function It(n) {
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
const di = 2048, de = 480;
function _t(n, t) {
  return new Promise(
    (e, i) => n.toBlob((s) => s ? e(s) : i(new Error("encode")), "image/jpeg", t)
  );
}
function ut(n, t, e, i) {
  const s = Math.min(1, i / Math.max(t, e)), a = document.createElement("canvas");
  return a.width = Math.max(1, Math.round(t * s)), a.height = Math.max(1, Math.round(e * s)), a.getContext("2d").drawImage(n, 0, 0, a.width, a.height), a;
}
function hi(n, t) {
  const e = n.lastIndexOf(".");
  return (e > 0 ? n.slice(0, e) : n || "photo") + t;
}
const _i = /* @__PURE__ */ new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
function ui(n) {
  return _i.has(n) || n.startsWith("video/");
}
const pi = /* @__PURE__ */ new Set(["image/heic", "image/heif", "image/heic-sequence", "image/heif-sequence"]), mi = /* @__PURE__ */ new Set(["heic", "heix", "heim", "heis", "hevc", "hevx", "mif1", "msf1"]);
async function he(n) {
  return pi.has(n.type.toLowerCase()) || /\.(heic|heif|hif)$/i.test(n.name ?? "") ? !0 : n.type && n.type !== "application/octet-stream" ? !1 : gi(new Uint8Array(await n.slice(0, 12).arrayBuffer()));
}
function gi(n) {
  if (n.length < 12) return !1;
  const t = String.fromCharCode(...n.slice(4, 12));
  return t.startsWith("ftyp") && mi.has(t.slice(4));
}
async function fi(n) {
  const t = { imageOrientation: "from-image" };
  try {
    return await createImageBitmap(n, t);
  } catch (e) {
    if (!await he(n)) throw e;
    const { heicTo: i } = await W(() => import("./heic-to-BM7GTSNe.js"));
    return i({ blob: n, type: "bitmap", options: t });
  }
}
async function bi(n, { keepExif: t = !1 } = {}) {
  const e = await he(n);
  if (n.type.startsWith("image/") && n.type !== "image/gif" || e)
    try {
      const i = await fi(n), s = ut(i, i.width, i.height, di), a = ut(i, i.width, i.height, de);
      i.close();
      let r = await _t(s, 0.85);
      const c = t && r.size >= n.size && n.type === "image/jpeg";
      if (t && !c) {
        const l = await si(n, e).catch(() => null);
        if (l) {
          const _ = ii(new Uint8Array(await r.arrayBuffer()), ei(l));
          r = new Blob([_], { type: "image/jpeg" });
        }
      }
      return {
        file: c ? n : r,
        filename: c ? n.name : hi(n.name, ".jpg"),
        width: s.width,
        height: s.height,
        thumbnail: await _t(a, 0.75),
        previewUrl: URL.createObjectURL(r)
      };
    } catch {
      return { file: n, filename: n.name };
    }
  if (n.type.startsWith("video/"))
    try {
      return { file: n, filename: n.name, ...await vi(n) };
    } catch {
      return { file: n, filename: n.name };
    }
  return { file: n, filename: n.name };
}
function vi(n) {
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
        const c = ut(s, s.videoWidth, s.videoHeight, de), l = await _t(c, 0.75);
        t({
          width: s.videoWidth,
          height: s.videoHeight,
          duration: Number.isFinite(s.duration) ? s.duration : void 0,
          thumbnail: l,
          previewUrl: URL.createObjectURL(l)
        });
      } catch (c) {
        e(c);
      } finally {
        URL.revokeObjectURL(i);
      }
    }, s.src = i;
  });
}
const yi = {
  silent: "silent",
  csendes: "silent",
  halk: "silent",
  urgent: "urgent",
  sos: "urgent",
  surgos: "urgent",
  sürgős: "urgent"
};
function Gt(n) {
  const t = /^\/(\p{L}+)(?:\s+|$)/u.exec(n.trimStart()), e = t ? yi[t[1].toLowerCase()] : void 0;
  return !t || !e ? { delivery: "normal", text: n } : { delivery: e, text: n.trimStart().slice(t[0].length) };
}
function $i(n) {
  const t = [];
  for (const [e, i] of n.split(/[\u0002\u0003]/).entries())
    i && t.push({ text: i, hit: e % 2 === 1 });
  return t;
}
function wi(n, t) {
  return !n || !t ? n !== t : n.connection !== t.connection || n.connected !== t.connected || n.language !== t.language || n.locale?.language !== t.locale?.language || n.themes?.darkMode !== t.themes?.darkMode;
}
const xi = /* @__PURE__ */ new Set(["lista", "list", "bevásárlás", "bevasarlas"]);
function ki(n) {
  const t = /^\/(\p{L}+)(?:\s+|$)/u.exec(n.trimStart());
  return !t || !xi.has(t[1].toLowerCase()) ? null : n.trimStart().slice(t[0].length).trim();
}
function Bt(n) {
  return !!n && n.startsWith("todo.");
}
function Ft(n) {
  return n.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().split(/\s+/).filter(Boolean).join(" ");
}
function ji(n, t, e = 6) {
  const i = Ft(t);
  if (i.length < 2) return [];
  const s = [], a = [];
  for (const r of n) {
    const c = Ft(r.summary);
    c.startsWith(i) || c.split(" ").some((l) => l.startsWith(i)) ? s.push(r) : c.includes(i) && a.push(r);
  }
  return [...s, ...a].slice(0, e);
}
function ot(n) {
  return /shop|bevás|bevas|grocer|einkauf/i.test(`${n.entity_id} ${n.name}`) ? "🛒" : "📋";
}
const Kt = "/family-chat", Si = ["❤️", "👍", "😂", "😮", "😢", "🙏"], Ai = 3e3, Mi = 6e3, lt = 450, I = 40, Wt = 250, G = 2, Zt = 100, zi = 30, ct = 2e3, Ti = 3e4, w = "system", B = "bot", Ci = 900, Yt = {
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
  charades: "🎭"
}, Z = [
  ["board", ["tictactoe", "connect4", "reversi", "dots", "chess", "battleship"]],
  ["quick", ["rps", "dice"]],
  ["words", ["quiz", "wordguess", "whoami"]],
  ["creative", ["sketch", "story"]],
  ["team", ["teamquiz", "spy", "charades"]]
];
function F(n) {
  return Z.find(([, t]) => t.includes(n))?.[0] ?? "other";
}
const Ei = {
  "wordguess.word": "game_setup_word",
  "wordguess.hint": "game_setup_word_hint",
  "whoami.secret": "game_setup_secret",
  "whoami.hint": "game_setup_secret_hint",
  "story.opening": "game_setup_opening"
}, X = class X extends D {
  constructor() {
    super(...arguments), this.narrow = !1, this._boot = null, this._error = null, this._conversations = /* @__PURE__ */ new Map(), this._messages = /* @__PURE__ */ new Map(), this._hasOlder = /* @__PURE__ */ new Map(), this._typing = /* @__PURE__ */ new Map(), this._online = /* @__PURE__ */ new Set(), this._replyTo = null, this._editing = null, this._pending = [], this._draft = "", this._sheet = null, this._context = null, this._convMenu = null, this._sendMenu = !1, this._suppressSendClick = !1, this._suppressRowClick = !1, this._viewer = null, this._toast = null, this._listQuery = "", this._listResults = null, this._chatSearch = null, this._flashId = null, this._shares = [], this._mapView = null, this._game = null, this._todo = /* @__PURE__ */ new Map(), this._todoUnsubs = [], this._listSeen = /* @__PURE__ */ new Map(), this._listFresh = null, this._listChunk = !1, this._searchSeq = 0, this._jumping = !1, this._api = new Fe(() => this.hass), this._lastTypingSent = 0, this._pendingKey = 0, this._stickToBottom = !0, this._language = "en", this._t = Nt("en"), this._fitToViewport = () => {
      const t = this.getBoundingClientRect().top + window.scrollY, e = window.innerHeight - Math.max(0, t);
      e > 200 && this.style.setProperty("--fc-host-height", `${Math.floor(e)}px`);
    }, this._started = !1, this._connectSeq = 0, this._retryDelay = ct, this._onReconnect = () => {
      this._retryDelay = ct, this._connect(!0);
    }, this._onDisconnect = () => {
      this._connectSeq++, window.clearTimeout(this._retryTimer), this._unsubscribe = void 0, this._todoUnsubs = [];
    }, this._onVisibility = () => {
      this._reportViewing(), this._markListSeen(), document.visibilityState === "visible" && this._currentId && this._markRead(this._currentId);
    }, this._mapTilesToken = () => this._api.mapTilesToken();
  }
  // -- lifecycle ---------------------------------------------------------
  connectedCallback() {
    super.connectedCallback(), document.addEventListener("visibilitychange", this._onVisibility), window.addEventListener("resize", this._fitToViewport), window.visualViewport?.addEventListener("resize", this._fitToViewport), this._fitToViewport(), this.hass && this._start();
  }
  disconnectedCallback() {
    super.disconnectedCallback(), document.removeEventListener("visibilitychange", this._onVisibility), window.removeEventListener("resize", this._fitToViewport), window.visualViewport?.removeEventListener("resize", this._fitToViewport), this._detachConnection(), this._dropSubscription(), this._dropListSubscriptions(), window.clearTimeout(this._retryTimer), window.clearInterval(this._typingTimer), this._started = !1;
  }
  firstUpdated() {
    this._fitToViewport();
  }
  willUpdate(t) {
    if (t.has("hass") && this.hass) {
      const e = oe(this.hass.locale?.language ?? this.hass.language);
      (e !== this._language || !t.get("hass")) && (this._language = e, this._t = Nt(e));
      const i = !!this.hass.themes?.darkMode;
      this.toggleAttribute("dark", i), this._started ? this.hass.connection !== this._conn && (this._attachConnection(), this._dropSubscription(), this._connect(!0)) : this.isConnected && this._start();
    }
  }
  updated(t) {
    if (t.has("route") || t.has("_boot")) {
      const e = this._currentId;
      Bt(e) ? this._listChunk || W(() => import("./lists-ok6jDDeh.js")).then(() => this._listChunk = !0) : e && this._boot && !this._messages.has(e) && this._loadMessages(e), e && this._boot && this._markRead(e), this._reportViewing(), t.has("route") && (this._fitToViewport(), this._stickToBottom = !0, this._replyTo = null, this._editing && this._cancelEdit(), this._chatSearch && !this._jumping && (this._chatSearch = null));
    }
    t.has("route") && (this._listFresh = null), (t.has("route") || t.has("_todo") || t.has("_boot")) && this._markListSeen(), this._stickToBottom && this._scrollToBottom();
  }
  _start() {
    this._started || (this._started = !0, this._attachConnection(), window.clearInterval(this._typingTimer), this._typingTimer = window.setInterval(() => this._expireTyping(), 1e3), this._connect(!1));
  }
  _attachConnection() {
    this._detachConnection(), this._conn = this.hass.connection, this._conn.addEventListener("ready", this._onReconnect), this._conn.addEventListener("disconnected", this._onDisconnect);
  }
  _detachConnection() {
    this._conn?.removeEventListener("ready", this._onReconnect), this._conn?.removeEventListener("disconnected", this._onDisconnect), this._conn = void 0;
  }
  _dropSubscription() {
    const t = this._unsubscribe;
    this._unsubscribe = void 0, t?.().catch(() => {
    });
  }
  /**
   * Load the state and subscribe to live updates. While Home Assistant is
   * still starting, family_chat may not be loaded yet even though the socket
   * is up, so failures other than "not a participant" are retried with a
   * growing delay until it answers.
   */
  async _connect(t) {
    const e = ++this._connectSeq;
    window.clearTimeout(this._retryTimer);
    try {
      if (await this._bootstrap(), e !== this._connectSeq) return;
      const i = await this._api.subscribe(this._language, (s) => this._onEvent(s));
      if (e !== this._connectSeq) {
        i().catch(() => {
        });
        return;
      }
      this._dropSubscription(), this._unsubscribe = i, this._retryDelay = ct, this._subscribeLists(e), t && await this._catchUp();
    } catch (i) {
      if (e !== this._connectSeq) return;
      if (i?.code === "forbidden") {
        this._error = this._t("not_participant");
        return;
      }
      this._boot || (this._error = this._t("error"));
      const a = this._retryDelay;
      if (this._retryDelay = Math.min(this._retryDelay * 2, Ti), this.hass?.connected === !1) return;
      this._retryTimer = window.setTimeout(() => {
        e === this._connectSeq && this.isConnected && this._connect(t);
      }, a);
    }
  }
  async _bootstrap() {
    const t = await this._api.bootstrap();
    this._conversations = new Map(t.conversations.map((e) => [e.id, e])), this._online = new Set(t.online), this.setAttribute("theme", t.prefs.theme ?? "classic"), this._boot = t, this._error = null, this._shares = t.shares ?? [], this._listSeen = new Map(Object.entries(t.list_seen ?? {}).map(([e, i]) => [e, new Set(i)])), this._offerShare();
  }
  /** Fetch what arrived in the open chat while we were offline. */
  async _catchUp() {
    const t = this._currentId;
    if (t) {
      const e = this._messages.get(t), i = e?.[e.length - 1]?.id;
      i ? await this._loadNewer(t, i) : await this._loadMessages(t);
    }
    this._lastViewing = void 0, this._reportViewing();
  }
  // -- derived state -----------------------------------------------------
  get _me() {
    return this._boot?.me ?? "";
  }
  get _currentId() {
    return (this.route?.path ?? "").replace(/^\//, "").split("/")[0] || null;
  }
  /** The shared list open in place of a conversation, if any. */
  get _currentList() {
    const t = this._currentId;
    return Bt(t) ? this._boot?.lists?.find((e) => e.entity_id === t) : void 0;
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
  _keepsExif() {
    return this._boot?.prefs.keep_exif ?? this._boot?.keep_exif_default ?? !1;
  }
  async _setKeepExif(t) {
    this._boot && (this._boot = { ...this._boot, prefs: { ...this._boot.prefs, keep_exif: t } }), await this._api.setKeepExif(t).catch(() => this._showToast(this._t("error")));
  }
  async _setShareLocation(t) {
    this._boot && (this._boot = { ...this._boot, prefs: { ...this._boot.prefs, share_location: t } }), await this._api.setShareLocation(t).catch(() => this._showToast(this._t("error")));
  }
  _name(t) {
    return t === this._me ? this._t("you") : t === w ? this._participant(w)?.name ?? this._t("home") : t === B ? this._t("bot_name") : this._participant(t)?.name ?? "?";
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
      case "bot":
        return this._t("bot_name");
      case "direct": {
        const e = this._otherMember(t);
        return e ? this._name(e) : "?";
      }
      default:
        return t.name ?? "?";
    }
  }
  _sortedConversations() {
    const t = this._botGames().length > 0;
    return [...this._conversations.values()].filter((e) => !e.hidden && (t || e.kind !== "bot")).sort((e, i) => e.kind === "wall" ? -1 : i.kind === "wall" ? 1 : i.updated_at - e.updated_at);
  }
  _isMuted(t) {
    return !!t.members.find((e) => e.user_id === this._me)?.muted;
  }
  // -- data loading ------------------------------------------------------
  async _loadMessages(t) {
    try {
      const e = await this._api.messages(t, { limit: I });
      this._messages = new Map(this._messages).set(t, e), this._hasOlder = new Map(this._hasOlder).set(t, e.length === I), this._conversations.has(t) || await this._refreshConversation(t);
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
    const i = this.renderRoot.querySelector(".messages"), s = i ? i.scrollHeight - i.scrollTop : 0, a = await this._api.messages(t, { before_id: e[0].id, limit: I });
    this._messages = new Map(this._messages).set(t, [...a, ...e]), this._hasOlder = new Map(this._hasOlder).set(t, a.length === I), this._stickToBottom = !1, await this.updateComplete, i && (i.scrollTop = i.scrollHeight - s);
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
        this._addMessage(t.message), this._maybeFeelNudge(t.message);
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
        i.set(t.user_id, Date.now() + Mi), e.set(t.conversation_id, i), this._typing = e;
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
      case "list_seen":
        this._listSeen = new Map(this._listSeen).set(t.entity_id, new Set(t.uids));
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
    const r = this._currentId === e && document.visibilityState === "visible", c = t.sender_id === this._me;
    this._updateConversation(e, (l) => ({
      ...l,
      last_message: t,
      updated_at: t.created_at,
      unread: c || r ? 0 : l.unread + 1,
      hidden: !1,
      marked_unread: c || r ? !1 : l.marked_unread
    })), r && !c && this._markRead(e, t.id), c && (this._stickToBottom = !0);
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
      const r = new Map([...a].filter(([, c]) => c > t));
      r.size !== a.size && (e = !0), r.size && i.set(s, r);
    }
    e && (this._typing = i);
  }
  // -- actions -----------------------------------------------------------
  _navigate(t) {
    const e = t ? `${Kt}/${t}` : Kt;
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
  /** Games that can be played in the computer chat. */
  _botGames() {
    return (this._boot?.games ?? []).filter((t) => t.bot?.length);
  }
  async _openBotChat() {
    try {
      const t = await this._api.gameBotChat();
      this._conversations = new Map(this._conversations).set(t.id, t), this._sheet = null, this._navigate(t.id);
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
    const i = this._boot?.lists?.length && !this._pending.length ? ki(this._draft) : null;
    if (i !== null) {
      if (!i) {
        this._showToast(this._t("list_command_empty"));
        return;
      }
      this._draft = "";
      const p = this.renderRoot.querySelector("textarea");
      p && (p.style.height = ""), this._addToList(i);
      return;
    }
    const s = Gt(this._draft), a = t !== "normal" ? t : s.delivery, r = s.text.trim();
    if (this._pending.some((p) => p.state === "uploading")) return;
    const c = this._pending.filter((p) => p.state === "done").map((p) => p.attachmentId);
    if (!r && !c.length) return;
    if (a === "urgent" && !this._boot?.can_send_urgent) {
      this._showToast(this._t("urgent_forbidden"));
      return;
    }
    const l = this._replyTo?.id ?? null, _ = this._draft, h = this._pending;
    this._draft = "", this._pending = [], this._replyTo = null, this._stickToBottom = !0;
    const u = this.renderRoot.querySelector("textarea");
    u && (u.style.height = "");
    try {
      const p = await this._api.send(e, r, l, c, a);
      this._addMessage(p);
      for (const m of h) m.prepared.previewUrl && URL.revokeObjectURL(m.prepared.previewUrl);
    } catch (p) {
      this._draft = _, this._pending = h;
      const m = p?.code;
      this._showToast(
        this._t(
          m === "rate_limited" ? "urgent_rate_limited" : m === "forbidden" && a === "urgent" ? "urgent_forbidden" : "send_failed"
        )
      );
    }
  }
  _sendPressStart(t) {
    t.button > 0 || this._editing || (this._suppressSendClick = !1, window.clearTimeout(this._longPressTimer), this._longPressTimer = window.setTimeout(() => {
      this._suppressSendClick = !0, this._sendMenu = !0, navigator.vibrate?.(10);
    }, lt));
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
            </button>` : d}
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
    return t.sender_id === this._me && !t.deleted && !t.extra?.game && (!!t.text || t.attachments.length > 0) && Date.now() / 1e3 - t.created_at < Ci;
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
    i && this._draft && s - this._lastTypingSent > Ai && (this._lastTypingSent = s, this._api.typing(i).catch(() => {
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
        const s = ++this._pendingKey, a = await bi(i, { keepExif: this._keepsExif() }), r = { key: s, prepared: a, state: "uploading" };
        this._pending = [...this._pending, r], this._api.upload(e, a.file, a.filename, a).then((c) => this._setPending(s, { state: "done", attachmentId: c.id })).catch((c) => {
          this._setPending(s, { state: "error" }), this._showToast(c.message === "too_large" ? this._t("too_large") : this._t("upload_failed"));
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
    const e = await It(t.text);
    this._showToast(e ? this._t("copied") : this._t("error"));
  }
  _startReply(t) {
    this._context = null, this._editing && this._cancelEdit(), this._replyTo = t, this.updateComplete.then(() => this.renderRoot.querySelector("textarea")?.focus());
  }
  /** Nudges and "here I am" answers are shown as small event lines. */
  _isEvent(t) {
    return !t.deleted && !!(t.extra?.nudge || t.extra?.nudge_ack);
  }
  async _nudge(t, e) {
    this._context = null, this._sheet = null;
    const i = this._firstName(e);
    try {
      const s = await this._api.nudge(t.id, e);
      this._addMessage(s), this._showToast(this._t("nudge_sent", { name: i }));
    } catch (s) {
      const a = s?.code;
      this._showToast(a === "rate_limited" ? this._t("nudge_rate_limited", { name: i }) : this._t("error"));
    }
  }
  async _nudgeAck(t) {
    try {
      const e = await this._api.nudgeAck(t.conversation_id, t.id);
      e && this._addMessage(e);
    } catch {
      this._showToast(this._t("error"));
    }
  }
  /** Shake the screen (and vibrate where the browser can) when someone nudges me. */
  _maybeFeelNudge(t) {
    if (!(t.extra?.nudge?.to !== this._me || t.sender_id === this._me) && !(Date.now() / 1e3 - t.created_at > 60)) {
      this._showToast(this._t("nudge_got", { name: this._firstName(t.sender_id) }));
      try {
        navigator.vibrate?.([500, 200, 500, 200, 500]);
      } catch {
      }
      this.removeAttribute("nudged"), this.offsetWidth, this.setAttribute("nudged", ""), window.clearTimeout(this._nudgeTimer), this._nudgeTimer = window.setTimeout(() => this.removeAttribute("nudged"), 1600);
    }
  }
  _nudgeAnswered(t, e) {
    return e.some((i) => i.extra?.nudge_ack?.of === t.id);
  }
  _renderEvent(t, e) {
    const i = ht(t.created_at, this._language), s = t.extra?.nudge;
    if (!s)
      return o`<div class="event-line" data-id=${t.id}>
        <span>${this._t("nudge_ack_line", { name: this._firstName(t.sender_id) })} · ${i}</span>
      </div>`;
    const a = this._firstName(t.sender_id), r = this._firstName(s.to), c = t.sender_id === this._me ? this._t("nudge_you_sent", { name: r }) : s.to === this._me ? this._t("nudge_got", { name: a }) : this._t("nudge_other", { name: a, target: r }), l = s.to === this._me && t.sender_id !== w && !this._nudgeAnswered(t, e);
    return o`<div class="event-line ${this._flashId === t.id ? "flash" : ""}" data-id=${t.id}>
      <span
        >${c} · ${i}${l ? o` <button class="event-btn" @click=${() => this._nudgeAck(t)}>${this._t("nudge_ack")}</button>` : d}</span
      >
    </div>`;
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
    }, lt));
  }
  _pressEnd() {
    window.clearTimeout(this._longPressTimer);
  }
  _rowPressStart(t, e) {
    e.button > 0 || (this._suppressRowClick = !1, window.clearTimeout(this._longPressTimer), this._longPressTimer = window.setTimeout(() => {
      this._suppressRowClick = !0, this._convMenu = t, navigator.vibrate?.(10);
    }, lt));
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
        ${t.kind !== "wall" ? o`<button @click=${() => this._hideConversation(t)}>${this._t("hide_chat")}</button>` : d}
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
    return t === w ? o`<span class="avatar" style="${a}background:#8e8e93">${g("home")}</span>` : t === B ? o`<span class="avatar" style="${a}background:#5e5ce6;font-size:${Math.round(e * 0.55)}px">🤖</span>` : i?.picture ? o`<span
        class="avatar ${s ? "online" : ""}"
        style="${a}background-image:url('${encodeURI(i.picture)}')"
      ></span>` : o`<span class="avatar ${s ? "online" : ""}" style="${a}background:${at(t)}"
      >${Ot(i?.name ?? "?")}</span
    >`;
  }
  _conversationAvatar(t, e) {
    if (t.kind === "direct") {
      const s = this._otherMember(t);
      if (s) return this._avatar(s, e);
    }
    if (t.kind === "system") return this._avatar(w, e);
    if (t.kind === "bot") return this._avatar(B, e);
    const i = t.kind === "wall" ? "var(--fc-accent)" : at(t.id);
    return o`<span class="avatar" style="width:${e}px;height:${e}px;background:${i}"
      >${g("group")}</span
    >`;
  }
  _preview(t) {
    if (!t) return "";
    if (t.deleted) return this._t("deleted_message");
    if (t.extra?.game) return `🎲 ${this._gameName(t.extra.game.type)}`;
    if (t.extra?.nudge) return this._t("nudge_preview");
    if (t.extra?.nudge_ack) return this._t("nudge_ack");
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
    const t = this._current, e = t ? void 0 : this._currentList, i = !this.narrow || !t && !e, s = !this.narrow || !!t || !!e;
    return o`
      <div class="app">
        ${i ? this._renderList() : d}
        ${s ? o`<div class="pane-chat">
              ${t ? this._renderChat(t) : e ? this._renderListView(e) : o`<div class="empty-pane">${this._t("title")}</div>`}
            </div>` : d}
      </div>
      ${this._sheet ? this._renderSheet(this._sheet) : d} ${this._context ? this._renderContext(this._context) : d}
      ${this._convMenu ? this._renderConversationMenu(this._convMenu) : d}
      ${this._sendMenu ? this._renderSendMenu() : d}
      ${this._viewer ? this._renderViewer(this._viewer) : d}
      ${this._mapView ? this._renderMap(this._mapView) : d}
      ${this._game ? this._renderGame(this._game) : d}
      ${this._toast ? o`<div class="toast">${this._toast}</div>` : d}
    `;
  }
  // -- shared lists (optional) ----------------------------------------------
  /** Follow the items of every shared list (they are few) for the list rows. */
  async _subscribeLists(t) {
    this._dropListSubscriptions();
    const e = (this._boot?.lists ?? []).filter((a) => a.available), s = (await Promise.all(
      e.map(
        (a) => this._api.subscribeTodo(a.entity_id, (r) => {
          this._todo = new Map(this._todo).set(a.entity_id, r);
        }).catch(() => {
        })
      )
    )).filter((a) => !!a);
    if (t !== this._connectSeq) {
      for (const a of s) a().catch(() => {
      });
      return;
    }
    this._todoUnsubs = s;
  }
  /** Open items of a list the user has not seen yet (none on a never opened list). */
  _listUnread(t) {
    const e = this._listSeen.get(t), i = this._todo.get(t);
    return !e || !i ? [] : i.filter((s) => s.status !== "completed" && !e.has(s.uid)).map((s) => s.uid);
  }
  /** The open list is in view: everything on it is seen now (on all devices). */
  _markListSeen() {
    const t = this._current ? void 0 : this._currentList;
    if (!t || document.visibilityState !== "visible") return;
    const e = this._todo.get(t.entity_id);
    if (!e) return;
    const i = this._listUnread(t.entity_id);
    if (this._listFresh?.entityId !== t.entity_id && (this._listFresh = { entityId: t.entity_id, uids: new Set(i) }), this._listSeen.has(t.entity_id) && !i.length) return;
    const s = e.filter((a) => a.status !== "completed").map((a) => a.uid);
    this._listSeen = new Map(this._listSeen).set(t.entity_id, new Set(s)), this._api.listSeen(t.entity_id, s).catch(() => {
    });
  }
  _dropListSubscriptions() {
    const t = this._todoUnsubs;
    this._todoUnsubs = [];
    for (const e of t) e().catch(() => {
    });
  }
  /** The family wall, then the shared lists, then the other conversations. */
  _listEntries(t) {
    const e = this._boot?.lists ?? [];
    if (!e.length) return t;
    const i = t[0]?.kind === "wall" ? 1 : 0;
    return [...t.slice(0, i), ...e, ...t.slice(i)];
  }
  _addableLists() {
    return (this._boot?.lists ?? []).filter((t) => t.available && t.can_add);
  }
  _renderListRow(t) {
    const e = this._todo.get(t.entity_id), i = e?.filter((c) => c.status !== "completed") ?? [], s = t.available ? e === void 0 ? "" : i.length ? i.map((c) => c.summary).join(", ") : this._t("list_all_done") : this._t("list_unavailable"), a = this._currentId === t.entity_id, r = this._listUnread(t.entity_id).length;
    return o`
      <button
        class="conv list-row ${r ? "unread" : ""} ${a ? "active" : ""}"
        @click=${() => this._navigate(t.entity_id)}
      >
        <span class="avatar list-avatar" style="width:50px;height:50px">${ot(t)}</span>
        <div class="body">
          <div class="row">
            <span class="name">${t.name}</span>
          </div>
          <div class="row">
            <span class="preview">${s}</span>
            ${r ? o`<span class="badge" title=${this._t("list_new_items")}>${r}</span>` : i.length ? o`<span class="badge muted">${i.length}</span>` : d}
          </div>
        </div>
      </button>
    `;
  }
  _renderListView(t) {
    return this._listChunk ? o`<family-chat-list
      .info=${t}
      .items=${this._todo.get(t.entity_id)}
      .fresh=${this._listFresh?.entityId === t.entity_id ? this._listFresh.uids : null}
      .t=${this._t}
      ?narrow=${this.narrow}
      @list-action=${(e) => this._onListAction(t, e.detail)}
    ></family-chat-list>` : o`<div class="empty-pane"></div>`;
  }
  _renderListPickSheet(t) {
    return o`
      <h2>${this._t("list_pick")}</h2>
      ${this._addableLists().map(
      (e) => o`<button class="option" @click=${() => this._addToList(t, e.entity_id)}>
          <span class="avatar list-avatar" style="width:40px;height:40px">${ot(e)}</span> ${e.name}
        </button>`
    )}
    `;
  }
  /** Change the local copy of a list right away; the subscription confirms it. */
  _patchTodo(t, e) {
    const i = this._todo.get(t);
    i && (this._todo = new Map(this._todo).set(t, e(i)));
  }
  /**
   * Add items to a list (from /lista, a message's menu or the list itself).
   * With several lists, asks which one first.
   */
  _addToList(t, e, i = !1) {
    const s = this._addableLists();
    if (!s.length) {
      this._showToast(this._t("list_none"));
      return;
    }
    if (!e) {
      if (s.length > 1) {
        this._sheet = { kind: "list_pick", text: t };
        return;
      }
      e = s[0].entity_id;
    }
    this._sheet?.kind === "list_pick" && (this._sheet = null), this._api.listAdd(e, [t]).then(({ results: a }) => {
      const r = this._listResultText(a, !i);
      r && this._showToast(r);
    }).catch((a) => this._showToast(a?.message ?? this._t("error")));
  }
  _listResultText(t, e) {
    const i = (a) => t.filter((r) => r.result === a).map((r) => r.item).join(", "), s = [];
    return e && i("added") && s.push(this._t("list_added", { items: i("added") })), i("restored") && s.push(this._t("list_restored", { items: i("restored") })), i("exists") && s.push(this._t("list_exists", { items: i("exists") })), s.join(" · ");
  }
  _onListAction(t, e) {
    const i = t.entity_id, s = (a) => this._showToast(a?.message ?? this._t("error"));
    switch (e.action) {
      case "back":
        this._navigate(null);
        break;
      case "add":
        this._addToList(e.text, i, !0);
        break;
      case "toggle":
        this._patchTodo(
          i,
          (a) => a.map((r) => r.uid === e.uid ? { ...r, status: e.done ? "completed" : "needs_action" } : r)
        ), this._api.listSetDone(i, e.uid, e.done).catch(s);
        break;
      case "rename":
        this._patchTodo(i, (a) => a.map((r) => r.uid === e.uid ? { ...r, summary: e.text } : r)), this._api.listRename(i, e.uid, e.text).catch((a) => {
          s(a), this._subscribeLists(this._connectSeq);
        });
        break;
      case "remove": {
        const a = new Set(e.items.map((r) => r.uid));
        this._patchTodo(i, (r) => r.filter((c) => !a.has(c.uid))), this._api.listRemove(i, [...a]).catch(s);
        break;
      }
      case "clear_completed":
        this._patchTodo(i, (a) => a.filter((r) => r.status !== "completed")), this._api.listClearCompleted(i).catch(s);
        break;
    }
  }
  // -- family map ----------------------------------------------------------
  async _openMap(t = null, e = null) {
    this._sheet = null, this._mapView = { focusUser: t, pin: e, data: this._mapView?.data ?? null };
    try {
      const [i] = await Promise.all([this._api.map(), W(() => import("./map-CQ9N2Jgt.js"))]);
      this._mapView && (this._mapView = { ...this._mapView, data: i });
    } catch {
      this._showToast(this._t("error"));
    }
  }
  // -- games (optional) ----------------------------------------------------
  /** Games that can be started in a conversation; none when games are off. */
  _gamesFor(t) {
    if (t.kind === "bot") return this._botGames();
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
    return t === "rounds" ? this._t("game_opt_rounds", { n: String(e) }) : t === "size" ? e === 15 ? this._t("game_opt_gomoku") : `${e}×${e}` : t === "lang" ? this._t(`game_lang_${e}`) : t === "level" ? this._t(`game_level_${e}`) : t === "topic" ? this._t(`game_topic_${e}`) : t === "see" ? this._t(`game_see_${e}`) : t === "genre" || t === "secret" || t === "vote" || t === "helper" || t === "mode" ? this._t(`game_${t}_${e}`) : t === "laps" || t === "time" ? this._t(`game_opt_${t}`, { n: String(e) }) : t === "questions" || t === "words" || t === "lives" ? this._t(`game_opt_${t}`, { n: String(e) }) : String(e);
  }
  /** The default of an option: the content language follows this device. */
  _gameOptionDefault(t, e) {
    if (t === "level" && e.includes("medium")) return "medium";
    if (t === "lang") {
      const i = this._language.toLowerCase().split("-")[0];
      if (e.includes(i)) return i;
    }
    return e[0];
  }
  /** The options of a game; in the computer chat also the computer's level. */
  _gameOptions(t, e) {
    return e.kind === "bot" && t.bot ? { level: t.bot, ...t.options } : t.options;
  }
  _renderGamesSheet(t) {
    const e = this._current;
    if (!e) return o``;
    const i = e.kind === "bot", s = (l) => {
      const _ = Z.findIndex(([, h]) => h.includes(l));
      return _ < 0 ? Z.length : _;
    }, a = this._gamesFor(e).map((l, _) => ({ game: l, index: _ })).sort((l, _) => s(l.game.id) - s(_.game.id) || l.index - _.index).map(({ game: l }) => l), r = Z.map(([l]) => l).filter(
      (l) => a.some((_) => F(_.id) === l)
    ), c = a.some((l) => l.lobby) && e.kind !== "direct" && !i;
    return o`
      <h2>${this._t("games")}</h2>
      ${i ? o`<p class="hint">${this._t("bot_hint")}</p>` : d}
      ${c && !t.only ? o`<p class="hint">${this._t("game_group_hint")}</p>` : d}
      ${r.length > 1 && !t.only ? o`<div class="chips game-cats">
            ${["all", ...r].map(
      (l) => o`<button
                class="chip ${(t.category ?? "all") === l ? "on" : ""}"
                @click=${() => this._sheet = { ...t, category: l === "all" ? void 0 : l }}
              >
                ${this._t(`game_cat_${l}`)}
              </button>`
    )}
          </div>` : d}
      ${a.filter((l) => t.only ? l.id === t.only : !t.category || F(l.id) === t.category).map((l, _, h) => {
      const u = t.options[l.id] ?? {}, p = t.setup?.[l.id] ?? {}, m = F(l.id), v = r.length > 1 && !t.only && !t.category && m !== "other" && (_ === 0 || F(h[_ - 1].id) !== m);
      return o`${v ? o`<h3 class="game-cat">${this._t(`game_cat_${m}`)}</h3>` : d}
          <div class="game-pick">
          <div class="game-pick-row">
            <span class="game-icon">${Yt[l.id] ?? "🎲"}</span>
            <b>${this._gameName(l.id)}</b>
            <button class="btn primary" @click=${() => this._createGame(l, u, p)}>
              ${this._t(i ? "game_play" : l.lobby ? "game_start_group" : "game_invite")}
            </button>
          </div>
          ${Object.entries(i ? {} : l.setup ?? {}).map(
        ([f]) => o`<div class="game-setup">
              <input
                type="text"
                maxlength=${f === "hint" ? 60 : f === "opening" ? 300 : 30}
                .value=${p[f] ?? ""}
                placeholder=${this._t(Ei[`${l.id}.${f}`] ?? "games")}
                @input=${(y) => {
          const b = this._sheet;
          if (b?.kind !== "games") return;
          const $ = y.target.value;
          this._sheet = {
            ...b,
            setup: { ...b.setup, [l.id]: { ...b.setup?.[l.id] ?? {}, [f]: $ } }
          };
        }}
              />
            </div>`
      )}
          ${Object.entries(this._gameOptions(l, e)).filter(([, f]) => f.length > 1).map(
        ([f, y]) => o`<div class="chips">
              ${y.map((b) => {
          const $ = (u[f] ?? this._gameOptionDefault(f, y)) === b;
          return o`<button
                  class="chip ${$ ? "on" : ""}"
                  @click=${() => this._sheet = {
            ...t,
            options: { ...t.options, [l.id]: { ...u, [f]: b } }
          }}
                >
                  ${this._gameOptionLabel(f, b)}
                </button>`;
        })}
            </div>`
      )}
        </div>`;
    })}
    `;
  }
  async _createGame(t, e, i = {}) {
    const s = this._current;
    if (!s) return;
    const a = {};
    for (const [l, _] of Object.entries(this._gameOptions(t, s)))
      a[l] = e[l] ?? this._gameOptionDefault(l, _);
    const r = {}, c = s.kind === "bot";
    for (const [l, _] of Object.entries(c ? {} : t.setup ?? {})) {
      const h = (i[l] ?? "").trim();
      if (h) r[l] = h;
      else if (_) {
        this._showToast(this._t("game_setup_needed"));
        return;
      }
    }
    this._sheet = null;
    try {
      const l = await this._api.gameCreate(
        s.id,
        t.id,
        a,
        Object.keys(r).length ? r : void 0
      );
      c && await this._openGame(l.id, l);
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
        return t.players.length === 1 ? this._t("game_solo_over") : t.reason === "story" ? this._t("game_story_done") : t.winners && t.winners.length > 1 ? t.winners.includes(this._me) ? this._t("game_won") : this._t("game_lost", { name: t.winners.map((i) => this._firstName(i)).join(", ") }) : t.winner ? t.winner === this._me ? this._t("game_won") : this._t("game_lost", { name: this._firstName(t.winner) }) : this._t("game_draw");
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
      <span class="game-icon">${Yt[t.type] ?? "🎲"}</span>
      <div class="game-text">
        <b>${this._gameName(t.type)}</b>
        <span>${this._gameStatus(t)}</span>
      </div>
      ${t.lobby && t.status === "invited" ? o`${this._renderLobbyPlayers(t)}${this._renderLobbyButtons(t)}` : e ? o`<div class="game-buttons" @click=${(a) => a.stopPropagation()}>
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
            </button>` : s ? o`<span class="game-open">${this._t("game_open")} ›</span>` : d}
    </div>`;
  }
  /** Who has joined so far, the starter first. */
  _renderLobbyPlayers(t) {
    return o`<div class="game-players">
      ${t.players.map(
      (e) => o`<span class="game-player">${this._avatar(e, 22)}${this._firstName(e)}</span>`
    )}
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
      const [i] = await Promise.all([e ?? this._api.gameGet(t), W(() => import("./board-DsUGQA-6.js"))]);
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
        const a = this._boot?.games?.find((c) => c.id === e.type), r = this._conversations.get(e.conversation_id)?.kind === "bot";
        if (a && Object.keys(a.setup ?? {}).length && !r) {
          this._sheet = { kind: "games", options: { [e.type]: e.options }, only: e.type };
          break;
        }
        this._api.gameCreate(e.conversation_id, e.type, e.options).then((c) => r ? this._openGame(c.id, c) : void 0).catch((c) => {
          this._showToast(c?.message ?? this._t("error"));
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
        initials: Ot(s),
        color: at(e.user_id),
        label: `${a} · ${rt(e.updated, this._language)}`
      };
    });
  }
  _renderMap(t) {
    const e = t.data ? this._mapPeople(t.data) : [];
    return o`<div class="map-view">
      <header>
        <button class="icon-btn" @click=${() => this._mapView = null} aria-label=${this._t("back")}>
          ${g("back")}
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
      ${t.data && !e.length && !t.pin ? o`<div class="map-empty">${this._t("map_nobody")}</div>` : d}
    </div>`;
  }
  // -- search ------------------------------------------------------------
  _onListSearch(t) {
    this._listQuery = t.target.value, window.clearTimeout(this._searchTimer);
    const e = this._listQuery.trim();
    if (e.length < G) {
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
    }, Wt);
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
      if (this._chatSearch = { ...this._chatSearch, query: e }, window.clearTimeout(this._searchTimer), e.trim().length < G) {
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
      }, Wt);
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
    for (let s = 0; s < zi; s++) {
      if (!i.length || i[0].id <= e || !this._hasOlder.get(t)) return;
      const a = await this._api.messages(t, { before_id: i[0].id, limit: Zt });
      i = [...a, ...i], this._messages = new Map(this._messages).set(t, i), this._hasOlder = new Map(this._hasOlder).set(t, a.length === Zt);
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
    return $i(t).map((e) => e.hit ? o`<mark>${e.text}</mark>` : o`${e.text}`);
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
          ${a ? this._conversationAvatar(a, 24) : d}
          <span>${a ? this._title(a) : "…"}</span>
        </div>
        ${s.map(
        (r) => o`<button class="search-hit" @click=${() => this._jumpTo(i, r.id)}>
            <div class="row">
              <span class="name">${this._name(r.sender_id)}</span>
              <span class="time">${rt(r.created_at, this._language)}</span>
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
          ${this.narrow ? o`<button class="icon-btn" @click=${this._toggleMenu} aria-label="Menu">${g("menu")}</button>` : d}
          <h1>${this._t("title")}</h1>
          <button class="icon-btn" @click=${() => this._openMap()} aria-label=${this._t("family_map")} title=${this._t("family_map")}>
            ${g("map")}
          </button>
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
              </button>` : d}
        </div>
        <div class="list">
          ${this._listQuery.trim().length >= G ? this._listResults ? this._renderSearchResults(this._listResults) : d : this._renderConversations(t, e)}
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
            ${this._botGames().length ? o`<button class="person" @click=${() => this._openBotChat()} title=${this._t("bot_hint")}>
                  ${this._avatar(B, 52)}<span>${this._t("bot_name")}</span>
                </button>` : d}
          </div>
          ${t.length || this._boot?.lists?.length ? Be(
      this._listEntries(t),
      (i) => "entity_id" in i ? i.entity_id : i.id,
      (i) => "entity_id" in i ? this._renderListRow(i) : this._renderConversationRow(i)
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
        @pointerdown=${(c) => this._rowPressStart(t, c)}
        @pointerup=${this._pressEnd}
        @pointerleave=${this._pressEnd}
        @pointercancel=${this._pressEnd}
        @contextmenu=${(c) => {
      c.preventDefault(), this._pressEnd(), this._convMenu = t;
    }}
      >
        ${this._conversationAvatar(t, 50)}
        <div class="body">
          <div class="row">
            <span class="name">${this._title(t)}</span>
            ${r ? o`<span class="muted-icon" title=${this._t("muted")}>${g("bellOff")}</span>` : d}
            <span class="time">${e ? rt(e.created_at, this._language) : ""}</span>
          </div>
          <div class="row">
            <span class="preview">${s}</span>
            ${t.unread ? o`<span
                  class="badge ${t.marked_unread && t.unread === 1 ? "dot" : ""} ${r ? "muted" : ""}"
                  >${t.marked_unread && t.unread === 1 ? "" : t.unread}</span
                >` : d}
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
      const a = this._otherMember(t), r = a ? this._zoneLabel(a) : "", c = a && this._online.has(a) ? this._t("online") : "";
      s = o`${r ? o`<span
            class="zone-link"
            role="link"
            @click=${(l) => {
        l.stopPropagation(), this._openMap(a ?? null);
      }}
            >📍 ${r}</span
          >` : d}${r && c ? " · " : ""}${c}`, !r && !c && (s = "");
    } else (t.kind === "group" || t.kind === "wall") && (s = t.members.map((a) => this._firstName(a.user_id)).join(", "));
    return o`
      <header>
        ${this.narrow ? o`<button class="icon-btn" @click=${() => this._navigate(null)} aria-label=${this._t("back")}>
              ${g("back")}
            </button>` : d}
        <button
          class="title"
          @click=${() => this._sheet = { kind: "info", addSelected: null, rename: null }}
          aria-label=${this._t("info")}
        >
          ${this._conversationAvatar(t, 36)}
          <div style="min-width:0">
            <div class="name">
              ${this._title(t)}
              ${this._isMuted(t) ? o`<span class="muted-icon" title=${this._t("muted")}>${g("bellOff")}</span>` : d}
            </div>
            ${s ? o`<div class="sub">${s}</div>` : d}
          </div>
        </button>
        ${t.kind === "direct" && this._otherMember(t) ? o`<button
              class="icon-btn nudge-btn"
              @click=${() => this._nudge(t, this._otherMember(t))}
              aria-label=${this._t("nudge")}
              title=${`${this._t("nudge")}: ${this._t("nudge_hint")}`}
            >
              👋
            </button>` : d}
        ${this._gamesFor(t).length ? o`<button
              class="icon-btn"
              @click=${() => this._sheet = { kind: "games", options: {} }}
              aria-label=${this._t("games")}
              title=${this._t("games")}
            >
              ${g("dice")}
            </button>` : d}
        <button class="icon-btn" @click=${this._openChatSearch} aria-label=${this._t("search")} title=${this._t("search")}>
          ${g("search")}
        </button>
      </header>
      ${this._chatSearch ? this._renderChatSearch(this._chatSearch) : d}
      <div class="messages" @scroll=${this._onScroll} @selectstart=${(a) => a.preventDefault()}>
        ${this._hasOlder.get(t.id) ? o`<button class="load-older" @click=${this._loadOlder}>${this._t("load_older")}</button>` : d}
        ${e === void 0 ? d : e.length ? this._renderMessages(t, e) : o`<p class="placeholder">${this._t("no_messages")}</p>`}
      </div>
      <div class="typing">
        ${i.length === 1 ? this._t("typing_one", { name: this._firstName(i[0]) }) : i.length > 1 ? this._t("typing_many", { names: i.map((a) => this._firstName(a)).join(", ") }) : ""}
      </div>
      ${t.kind === "system" ? o`<div class="read-only">${this._t("read_only")}</div>` : t.kind === "bot" ? o`<div class="read-only bot-bar">
              <span>${this._t("bot_hint")}</span>
              ${this._gamesFor(t).length ? o`<button class="btn primary" @click=${() => this._sheet = { kind: "games", options: {} }}>
                    🎲 ${this._t("game_new")}
                  </button>` : d}
            </div>` : this._renderComposer()}
    `;
  }
  _renderChatSearch(t) {
    const e = t.results.length, i = t.query.trim().length < G || t.busy ? "" : e ? `${t.index + 1}/${e}` : this._t("search_no_results");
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
    const i = [], s = t.kind !== "direct" && t.kind !== "system", a = [...e].reverse().find((r) => r.sender_id === this._me && !this._isEvent(r));
    return e.forEach((r, c) => {
      const l = e[c - 1], _ = e[c + 1];
      if ((!l || !E(l.created_at, r.created_at)) && i.push(
        o`<div class="day">
            <span>${oi(r.created_at, this._language, this._t("today"), this._t("yesterday"))}</span>
          </div>`
      ), this._isEvent(r)) {
        i.push(this._renderEvent(r, e));
        return;
      }
      const h = !l || this._isEvent(l) || l.sender_id !== r.sender_id || r.created_at - l.created_at > 300 || !E(l.created_at, r.created_at), u = !_ || this._isEvent(_) || _.sender_id !== r.sender_id || _.created_at - r.created_at > 300 || !E(_.created_at, r.created_at);
      if (i.push(this._renderMessage(t, r, e, { first: h, last: u, showNames: s })), r === a) {
        const p = this._receipt(t, r);
        p && i.push(o`<div class="receipt" style="text-align:right">${p}</div>`);
      }
    }), i;
  }
  _receipt(t, e) {
    const i = t.members.filter((s) => s.user_id !== this._me && s.last_read_id >= e.id);
    return t.kind === "bot" ? "" : t.kind === "direct" ? i.length ? this._t("seen") : this._t("delivered") : i.length ? i.length === t.members.length - 1 ? this._t("seen") : this._t("seen_by", { names: i.map((s) => this._firstName(s.user_id)).join(", ") }) : this._t("delivered");
  }
  _renderMessage(t, e, i, s) {
    const a = e.sender_id === this._me, r = !e.deleted && !e.attachments.length && !e.reply_to && ri(e.text), c = e.reply_to ? i.find((h) => h.id === e.reply_to) : void 0, l = e.attachments.filter((h) => ui(h.mime)), _ = e.attachments.filter((h) => !l.includes(h));
    return o`
      <div
        class="msg ${a ? "out" : "in"} ${s.first ? "first" : ""} ${this._flashId === e.id ? "flash" : ""}"
        data-id=${e.id}
        @pointerdown=${(h) => this._pressStart(e, h)}
        @pointerup=${this._pressEnd}
        @pointerleave=${this._pressEnd}
        @pointercancel=${this._pressEnd}
        @contextmenu=${(h) => {
      h.preventDefault(), e.deleted || (this._context = e);
    }}
      >
        ${!a && t.kind !== "direct" ? o`<div class="avatar-slot">${s.last ? this._avatar(e.sender_id, 28) : d}</div>` : d}
        <div class="stack">
          ${s.first && s.showNames && !a ? o`<div class="sender">${this._name(e.sender_id)}</div>` : d}
          ${l.length ? this._renderMedia(l) : d}
          ${e.extra?.game && !e.deleted ? this._renderGameCard(e.extra.game) : e.deleted ? o`<div class="bubble deleted">${this._t("deleted_message")}</div>` : e.text || _.length || e.reply_to || e.extra?.forwarded ? o`<div class="bubble ${r ? "emoji" : ""} ${e.extra?.delivery === "urgent" ? "urgent" : ""}">
                  ${e.reply_to ? o`<div class="quote">
                        <b>${c ? this._name(c.sender_id) : ""}</b>${c ? this._preview(c) : "…"}
                      </div>` : d}
                  ${e.extra?.forwarded ? o`<div class="forwarded">↪ ${this._t("forwarded")}</div>` : d}
                  ${_.map((h) => this._renderFile(h))}
                  ${e.text ? o`<span class="text">${ai(e.text).map(
      (h) => h.href ? o`<a href=${h.href} target="_blank" rel="noopener noreferrer">${h.text}</a>` : h.text
    )}</span>` : d}
                  ${r ? d : o`<span class="meta"
                        >${this._deliveryMark(e)}${e.edited_at ? `${this._t("edited")} · ` : ""}${ht(
      e.created_at,
      this._language
    )}</span
                      >`}
                </div>` : d}
          ${this._renderReactions(e)}
        </div>
      </div>
    `;
  }
  _deliveryMark(t) {
    const e = t.extra?.delivery;
    if (e !== "silent" && e !== "urgent") return d;
    const i = this._t(e === "silent" ? "silent_message" : "urgent_message");
    return o`<span class="delivery" title=${i} aria-label=${i}>${e === "silent" ? "🔕" : "🚨"}</span> `;
  }
  _renderMedia(t) {
    return o`<div class="media-grid ${t.length > 1 ? "multi" : ""}">
      ${t.map((e) => {
      const i = e.mime.startsWith("video/"), s = e.thumb_url ?? (i ? void 0 : e.url), a = e.width && e.height && t.length === 1 ? `aspect-ratio:${e.width}/${e.height}` : "";
      return o`<button class="media-item" style=${a} @click=${() => this._viewer = e}>
          ${s ? o`<img src=${s} loading="lazy" alt="" />` : d}
          ${i ? o`<span class="play">${g("play")}</span
                ><span class="duration">${ci(e.duration)}</span>` : d}
        </button>`;
    })}
    </div>`;
  }
  _renderFile(t) {
    return o`<a class="file-chip" href=${t.download_url ?? t.url ?? "#"} download=${t.filename}>
      ${g("file")}
      <span>${t.filename}<small>${li(t.size)}</small></span>
    </a>`;
  }
  _renderReactions(t) {
    const e = /* @__PURE__ */ new Map();
    for (const s of Object.values(t.reactions)) e.set(s, (e.get(s) ?? 0) + 1);
    if (!e.size) return d;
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
    const t = this._pending.some((s) => s.state === "uploading"), e = this._editing ? !!this._draft.trim() || this._editing.attachments.length > 0 : !t && (!!this._draft.trim() || this._pending.some((s) => s.state === "done")), i = this._editing ? "normal" : Gt(this._draft).delivery;
    return o`
      <div class="composer">
        ${this._editing ? o`<div class="reply-bar">
              <div><b>${this._t("editing")}</b><br />${this._preview(this._editing)}</div>
              <button class="icon-btn" @click=${() => this._cancelEdit()} aria-label=${this._t("cancel")}>
                ${g("close")}
              </button>
            </div>` : d}
        ${this._replyTo ? o`<div class="reply-bar">
              <div>
                <b>${this._t("replying_to", { name: this._name(this._replyTo.sender_id) })}</b><br />${this._preview(this._replyTo)}
              </div>
              <button class="icon-btn" @click=${() => this._replyTo = null} aria-label=${this._t("cancel")}>
                ${g("close")}
              </button>
            </div>` : d}
        ${this._pending.length ? o`<div class="pending">
              ${this._pending.map(
      (s) => o`<div class="item">
                  ${s.prepared.previewUrl ? o`<img src=${s.prepared.previewUrl} alt="" />` : s.prepared.filename}
                  ${s.state === "uploading" ? o`<span style="position:relative">${this._t("uploading")}</span>` : d}
                  ${s.state === "error" ? o`<span style="position:relative">⚠️</span>` : d}
                  <button class="remove" @click=${() => this._removePending(s.key)}>×</button>
                </div>`
    )}
            </div>` : d}
        <div class="row">
          ${this._editing ? d : o`<label class="icon-btn" aria-label=${this._t("camera")} title=${this._t("camera")}>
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
    const e = t.reactions[this._me], i = this._current?.kind !== "system" && this._current?.kind !== "bot";
    return o`<div class="context" @click=${() => this._context = null}>
      <div class="emojis" @click=${(s) => s.stopPropagation()}>
        ${Si.map(
      (s) => o`<button class=${s === e ? "mine" : ""} @click=${() => this._react(t, s)}>${s}</button>`
    )}
      </div>
      <div class="menu" @click=${(s) => s.stopPropagation()}>
        ${i ? o`<button @click=${() => this._startReply(t)}>${this._t("reply")}</button>` : d}
        ${t.text && !t.extra?.game ? o`<button @click=${() => this._copy(t)}>${this._t("copy")}</button>` : d}
        ${this._canEdit(t) ? o`<button @click=${() => this._startEdit(t)}>${this._t("edit")}</button>` : d}
        ${this._current && (this._current.kind === "group" || this._current.kind === "wall") && t.sender_id !== this._me && this._current.members.some((s) => s.user_id === t.sender_id) ? o`<button @click=${() => this._nudge(this._current, t.sender_id)}>
              ${this._t("nudge_person", { name: this._firstName(t.sender_id) })}
            </button>` : d}
        <button
          @click=${() => {
      this._context = null, this._sheet = { kind: "details", message: t };
    }}
        >
          ${this._t("details")}
        </button>
        ${t.text && !t.extra?.game && this._addableLists().length ? o`<button
              @click=${() => {
      this._context = null, this._addToList(t.text);
    }}
            >
              ${ot(this._addableLists()[0])} ${this._t("list_add_to")}
            </button>` : d}
        ${t.extra?.game ? d : o`<button
              @click=${() => {
      this._context = null, this._sheet = { kind: "forward", message: t };
    }}
            >
              ${this._t("forward")}
            </button>`}
        ${t.sender_id === this._me ? o`<button class="danger" @click=${() => this._deleteMessage(t)}>${this._t("delete_message")}</button>` : d}
      </div>
    </div>`;
  }
  _renderViewer(t) {
    const e = t.mime.startsWith("video/");
    return o`<div class="viewer" @click=${() => this._viewer = null}>
      ${e ? o`<video src=${t.url ?? ""} controls autoplay playsinline @click=${(i) => i.stopPropagation()}></video>` : o`<img src=${t.url ?? ""} alt="" />`}
      <div class="viewer-actions">
        <a
          class="icon-btn"
          href=${t.download_url ?? t.url ?? "#"}
          download=${t.filename}
          title=${this._t("download")}
          aria-label=${this._t("download")}
          @click=${(i) => i.stopPropagation()}
          >${g("download")}</a
        >
        <button class="icon-btn" aria-label=${this._t("cancel")}>${g("close")}</button>
      </div>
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
      case "list_pick":
        e = this._renderListPickSheet(t.text);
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
    const i = this._isMuted(e), s = e.kind === "group", a = new Set(e.members.map((c) => c.user_id)), r = this._others().filter((c) => !a.has(c.user_id));
    return o`
      <h2>${this._title(e)}</h2>
      ${s && t.rename !== null ? o`<input
              type="text"
              maxlength="64"
              .value=${t.rename}
              @input=${(c) => this._sheet = { ...t, rename: c.target.value }}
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
            </div>` : d}
      ${e.kind !== "system" ? o`<h3>${this._t("members")}</h3>
            ${e.members.map(
      (c) => o`<div class="option">
                ${this._avatar(c.user_id, 36)} ${this._name(c.user_id)}
                ${this._zoneLabel(c.user_id) ? o`<span class="zone">📍 ${this._zoneLabel(c.user_id)}</span>` : d}
                ${c.user_id !== this._me ? o`<button
                      class="icon-btn small nudge-btn"
                      @click=${() => this._nudge(e, c.user_id)}
                      aria-label=${this._t("nudge_person", { name: this._firstName(c.user_id) })}
                      title=${this._t("nudge_person", { name: this._firstName(c.user_id) })}
                    >
                      👋
                    </button>` : d}
              </div>`
    )}` : d}
      ${s && t.addSelected !== null ? o`<h3>${this._t("add_members")}</h3>
            ${this._personPicker(r, t.addSelected, (c) => this._sheet = { ...t, addSelected: c })}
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
            </div>` : d}
      <h3>${this._t("settings")}</h3>
      <button
        class="option"
        @click=${async () => {
      await this._api.mute(e.id, !i).catch(() => this._showToast(this._t("error")));
    }}
      >
        ${g("bellOff")} ${i ? this._t("unmute") : this._t("mute")}
      </button>
      <button
        class="option"
        @click=${async () => {
      const c = await It(e.id);
      this._showToast(c ? this._t("copied") : this._t("error"));
    }}
      >
        ${g("copy")} ${this._t("copy_chat_id")}
      </button>
      <button class="option" @click=${() => this._clearHistory(e, !1)}>
        ${g("broom")} ${this._t("clear_for_me")}
      </button>
      ${this._boot?.is_admin && e.kind !== "system" ? o`<button class="option danger" @click=${() => this._clearHistory(e, !0)}>
            ${g("broom")} ${this._t("clear_for_everyone")}
          </button>` : d}
      ${s ? o`
            <button class="option" @click=${() => this._sheet = { ...t, rename: e.name ?? "" }}>
              ${g("compose")} ${this._t("group_name")}
            </button>
            ${r.length ? o`<button class="option" @click=${() => this._sheet = { ...t, addSelected: /* @__PURE__ */ new Set() }}>
                  ${g("plus")} ${this._t("add_members")}
                </button>` : d}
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
                </button>` : d}
          ` : d}
    `;
  }
  _renderShareSheet(t) {
    const e = this._sortedConversations().filter((s) => s.kind !== "system" && s.kind !== "bot"), i = t.text.trim();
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
    const e = this._sortedConversations().filter((i) => i.kind !== "system" && i.kind !== "bot");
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
                    </dd>` : d}` : o`<dt>${this._t("location")}</dt>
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
          </div>` : d}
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
      <h3>${this._t("photos")}</h3>
      <label class="option">
        <input
          type="checkbox"
          .checked=${this._keepsExif()}
          @change=${(s) => this._setKeepExif(s.target.checked)}
        />
        ${this._t("keep_exif")}
      </label>
      <p class="hint">${this._t("keep_exif_hint")}</p>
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
X.styles = [Ze, Ye], X.properties = {
  // Home Assistant hands over a new hass object on every state change in
  // the house. The panel only reads the connection, language and theme from
  // it, so other changes must not re-render the whole chat: on a busy
  // install (and in the flood after a restart) that kept the main thread
  // busy enough to stall the page.
  hass: { attribute: !1, hasChanged: wi },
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
  _game: { state: !0 },
  _todo: { state: !0 },
  _listSeen: { state: !0 },
  _listFresh: { state: !0 },
  _listChunk: { state: !0 }
};
let pt = X;
customElements.get("family-chat-panel") || customElements.define("family-chat-panel", pt);
export {
  d as A,
  pt as F,
  Xt as a,
  o as b,
  Be as c,
  W as d,
  D as i,
  ot as l,
  ji as m,
  Ft as n,
  pe as r,
  Ae as w
};
