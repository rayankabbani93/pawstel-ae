/* Pawstel checkout: structured UAE delivery form, FIRST5 promo, website order logging, Ziina pre-filled payment, 8-second FIRST5 welcome popup. */
(() => {
"use strict";

/* ------------------------------------------------------------------ config */
const ORDERS_ENDPOINT = "https://script.google.com/macros/s/AKfycbxhpV1BTxMdvCoUMxT8rgbApPfvDmhb7jKk32ptbNbofxOvCSLeDq0BCiJuFLbyf-41/exec";
const ZIINA_PAY = "https://pay.ziina.com/Pawstel.ae";
const WHATSAPP_PHONE = "971543444881";
const PROMO_KEY = "pawstel.promo.v1";
const POPUP_KEY = "pawstel.first5.popup.v1";
const DETAILS_KEY = "pawstel.checkout.details.v1";
const PENDING_KEY = "pawstel.checkout.pending.v1";
const LAST_ORDER_KEY = "pawstel.checkout.lastorder.v1";
const confirmMsg = id => "Thank you! Your order #" + id + " is logged. Complete payment on Ziina now. Once paid, we'll confirm your order on WhatsApp and by email with your delivery update.";
const PR = window.PawstelPricing;
const LETTER = PR.LETTER;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const nf = new Intl.NumberFormat("en-AE", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const aed = n => "AED " + nf.format(Math.round(n * 100) / 100);
const r2 = n => Math.round(n * 100) / 100;
const ls = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};
const bagDialog = $("#bagDialog");
const onShop = !!bagDialog && !!window.PawstelShop;

/* ------------------------------------------------------------------ promo + totals */
let promo = (ls.get(PROMO_KEY) || "").toUpperCase() === "FIRST5" ? "FIRST5" : "";

function charmValue(bag) {
  return bag.reduce((n, i) => {
    if (i.id === "personalized-pet-name") return n + i.price * i.qty;        // letter charms only, never discounted
    return n + (Number(i.letters) || 0) * LETTER * i.qty;
  }, 0);
}
function totals() {
  const bag = onShop ? window.PawstelShop.bag : [];
  const m = onShop ? window.PawstelShop.bagMath() : { original: 0, saving: 0, total: 0, bundles: [] };
  const charms = Math.min(charmValue(bag), m.total);
  const gear = Math.max(0, m.total - charms);
  const promoDiscount = promo === "FIRST5" ? r2(gear * 0.05) : 0;
  const final = r2(m.total - promoDiscount);
  // UAE delivery: AED 20 when the discounted order subtotal is below AED 150, free from AED 150.
  const shipping = final > 0 && final < FREE_SHIP_FROM ? DELIVERY_FEE : 0;
  return { bag, math: m, charms: r2(charms), gear: r2(gear), promoDiscount, final, shipping, grand: r2(final + shipping) };
}
const FREE_SHIP_FROM = 150, DELIVERY_FEE = 20;
const shipLabel = fee => fee > 0 ? "Delivery charge" : "Shipping";
const shipValue = fee => fee > 0 ? aed(fee) : "Free";
const shipText = fee => fee > 0 ? "Delivery: AED " + fee : "Shipping: Free";
const amountParam = n => (Math.round(n * 100) / 100).toFixed(2).replace(/\.00$/, "");
const ziinaUrl = n => ZIINA_PAY + "?amount=" + amountParam(n);

function renderTotals() {
  if (!onShop) return;
  const t = totals();
  const box = $("#coSums");
  if (box) {
    box.innerHTML = promo === "FIRST5"
      ? '<dl class="sums co-promo-sums"><div><dt>Letter charms (never discounted)</dt><dd>' + aed(t.charms) + '</dd></div>' +
        '<div class="promo-line"><dt>-5% (FIRST5) on gear</dt><dd>-' + aed(t.promoDiscount) + '</dd></div>' +
        '<div class="sums-total"><dt>Total after promo</dt><dd>' + aed(t.final) + '</dd></div></dl>'
      : "";
  }
  const sl = $("#shipLabel"); if (sl) sl.textContent = shipLabel(t.shipping);
  const sf = $("#shipFee"); if (sf) sf.textContent = shipValue(t.shipping);
  const gt = $("#grandTotal"); if (gt) gt.textContent = aed(t.grand);
  const amt = $("#ziinaAmt"); if (amt) amt.textContent = aed(t.grand);
  const input = $("#promoInput");
  if (input && promo === "FIRST5" && !input.value) input.value = "FIRST5";
  const msg = $("#promoMsg");
  if (msg && promo === "FIRST5") { msg.textContent = "FIRST5 applied: 5% off gear (letter charms stay AED 5 each). You save " + aed(t.promoDiscount) + "."; msg.className = "promo-msg ok"; }
  refreshWhatsApp();
}

function applyPromo(code, silent) {
  const c = String(code || "").trim().toUpperCase();
  const msg = $("#promoMsg");
  if (!c) { promo = ""; ls.del(PROMO_KEY); if (msg) { msg.textContent = ""; } renderTotals(); return false; }
  if (c === "FIRST5") {
    promo = "FIRST5"; ls.set(PROMO_KEY, "FIRST5");
    const input = $("#promoInput"); if (input) input.value = "FIRST5";
    renderTotals(); return true;
  }
  if (msg && !silent) { msg.textContent = "Sorry, that promo code isn't valid."; msg.className = "promo-msg bad"; }
  return false;
}

/* ------------------------------------------------------------------ customer details */
const FIELDS = [
  ["coName", "full name"], ["coPhone", "mobile / WhatsApp number"], ["coEmirate", "emirate"], ["coArea", "area / community"],
  ["coStreet", "street name"], ["coBuilding", "building / villa name & number"], ["coUnit", "floor / apartment / unit"]
];
function readDetails() {
  const v = id => (($("#" + id) || {}).value || "").trim();
  return { name: v("coName"), phone: v("coPhone"), email: v("coEmail"), emirate: v("coEmirate"), area: v("coArea"),
    street: v("coStreet"), building: v("coBuilding"), unit: v("coUnit"), note: v("coNote") };
}
function normPhone(p) {
  let d = String(p || "").replace(/[^\d+]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = "971" + d.slice(1);
  if (d.length === 9 && d.startsWith("5")) d = "971" + d;
  return d;
}
function validate() {
  const d = readDetails(), missing = [];
  let focus = null;
  FIELDS.forEach(([id, label]) => {
    const el = $("#" + id); const bad = !el.value.trim();
    el.classList.toggle("invalid", bad); el.setAttribute("aria-invalid", bad ? "true" : "false");
    if (bad) { missing.push(label); if (!focus) focus = el; }
  });
  const ph = $("#coPhone"), digits = normPhone(d.phone);
  if (d.phone && !/^9715\d{8}$/.test(digits) && !/^\d{9,15}$/.test(digits)) {
    ph.classList.add("invalid"); missing.push("a valid UAE mobile number (e.g. 05X XXX XXXX)"); if (!focus) focus = ph;
  }
  const em = $("#coEmail");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email || "")) { em.classList.add("invalid"); em.setAttribute("aria-invalid", "true"); missing.push("a valid email address"); if (!focus) focus = em; }
  else { em.classList.remove("invalid"); em.setAttribute("aria-invalid", "false"); }
  const err = $("#coError");
  if (missing.length) {
    err.hidden = false; err.textContent = "Please fill in: " + missing.join(", ") + ".";
    if (focus) { focus.scrollIntoView({ block: "center", behavior: "smooth" }); focus.focus({ preventScroll: true }); }
    return null;
  }
  err.hidden = true;
  saveDetails(d);
  return d;
}
/* Delivery details stay in this tab only (sessionStorage), so the form survives the trip to Ziina and back.
   They are kept for the next visit (localStorage) only when the customer ticks "Remember these details on this device". */
const ss = {
  get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} },
  del(k) { try { sessionStorage.removeItem(k); } catch (e) {} }
};
function saveDetails(d) {
  const box = $("#coRemember"), json = JSON.stringify(d);
  if (box && box.checked) { ls.set(DETAILS_KEY, json); ss.del(DETAILS_KEY); }
  else { ls.del(DETAILS_KEY); ss.set(DETAILS_KEY, json); }
}
function restoreDetails() {
  try {
    const kept = ls.get(DETAILS_KEY), box = $("#coRemember");
    if (box) { box.checked = !!kept; box.addEventListener("change", () => { if (!box.checked) ls.del(DETAILS_KEY); }); }
    const d = JSON.parse(kept || ss.get(DETAILS_KEY) || "null"); if (!d) return;
    const map = { coName: "name", coPhone: "phone", coEmail: "email", coEmirate: "emirate", coArea: "area", coStreet: "street", coBuilding: "building", coUnit: "unit", coNote: "note" };
    Object.keys(map).forEach(id => { const el = $("#" + id); if (el && !el.value && d[map[id]]) el.value = d[map[id]]; });
  } catch (e) {}
}
const fullAddress = d => [d.unit, d.building, d.street, d.area, d.emirate, "UAE"].filter(Boolean).join(", ");

/* ------------------------------------------------------------------ order building */
function dubaiNow() {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).formatToParts(new Date());
  const g = t => (parts.find(p => p.type === t) || {}).value;
  return { date: g("year") + "-" + g("month") + "-" + g("day"), time: g("hour") + ":" + g("minute") + ":" + g("second"), ymd: g("year") + g("month") + g("day") };
}
function newOrderId() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; let s = "";
  const a = new Uint32Array(4); crypto.getRandomValues(a);
  for (let i = 0; i < 4; i++) s += chars[a[i] % chars.length];
  return "PW-" + dubaiNow().ymd + "-" + s;
}
/* every option line for the CRM and the order email: colour, size, pet name, charms, placement, holder colour, gift note */
function itemDetailLines(i) {
  const L = [];
  if (i.color) L.push("Colour: " + i.color);
  if (i.size) L.push("Size: " + i.size);
  if (i.style) L.push("Style: " + i.style);
  if (i.petName) L.push("Pet name: " + i.petName + (i.letterStyle ? " (" + i.letterStyle + " letters)" : ""));
  (i.summaryLines || []).forEach(t => L.push(t));
  if (i.occasion) L.push("Occasion: " + i.occasion);
  if (i.note) L.push((i.id === "festive-gift-box" ? "Gift note: " : "Card message: ") + i.note);
  return L;
}
function itemLines(bag) {
  return bag.map(i => {
    const letters = i.id === "personalized-pet-name" ? (i.letters || 0) : (i.letters || 0);
    return {
      product: i.name, qty: i.qty, size: i.size || "", color: i.color || "", style: i.style || "",
      petName: i.petName || "", letterStyle: i.letterStyle || "", letters,
      charms: (i.summaryLines || []).filter(s => /^Charms:/.test(s)).map(s => s.replace(/^Charms:\s*/, "")).join("; "),
      details: itemDetailLines(i).join("; "), cardMessage: i.note || "", occasion: i.occasion || "", isGiftWrap: i.id === "festive-gift-box",
      designedIn3D: !!i.from3d, unitPrice: r2(i.price), lineTotal: r2(i.price * i.qty)
    };
  });
}
function buildOrder(d, method) {
  const t = totals(), now = dubaiNow();
  const units = { collars: 0, leashes: 0, harnesses: 0, holders: 0, charms: 0 };
  t.bag.forEach(i => {
    const q = i.qty;
    if (i.kind === "collar") units.collars += q; else if (i.kind === "leash") units.leashes += q; else if (i.kind === "harness") units.harnesses += q; else if (i.kind === "holder") units.holders += q;
    units.charms += i.id === "personalized-pet-name" ? (i.letters || 0) * q : (i.letters || 0) * q;
  });
  return {
    type: "order", orderId: newOrderId(), date: now.date, time: now.time, timezone: "Asia/Dubai (UTC+4)",
    channel: "Website", paymentMethod: method, status: method === "Ziina" ? "Website Order - Pending Ziina" : "Website Order - WhatsApp",
    customer: { name: d.name, phone: d.phone, phoneNormalized: normPhone(d.phone), email: d.email, emirate: d.emirate, area: d.area,
      street: d.street, building: d.building, unit: d.unit, note: d.note, fullAddress: fullAddress(d) },
    items: itemLines(t.bag), units,
    pricing: { itemsAtSinglePrices: r2(t.math.original), bundleDiscount: r2(t.math.saving),
      bundles: (t.math.bundles || []).map(b => PR.bundleLabel(b) + " (AED " + b.price + ")"),
      bagTotal: r2(t.math.total), letterCharmsValue: t.charms, promoCode: promo === "FIRST5" ? "FIRST5" : "", promoDiscount: t.promoDiscount, finalTotal: t.final, shipping: t.shipping, grandTotal: t.grand },
    delivery: t.shipping > 0 ? "Delivery charge AED 20 (UAE, orders below AED 150; 3-5 business days)" : "Free shipping (UAE orders of AED 150 and above; 3-5 business days)", website: ($("#coWebsite") || {}).value || ""
  };
}
function orderSummaryText(o) {
  const L = ["Hi Pawstel! Order " + o.orderId, ""];
  o.items.forEach((i, n) => {
    L.push((n + 1) + ". " + i.product + " x" + i.qty + (i.designedIn3D ? " (designed in the 3D Studio)" : ""));
    if (i.color) L.push("   Colour: " + i.color);
    if (i.size) L.push("   Size: " + i.size);
    if (i.style) L.push("   Style: " + i.style);
    if (i.petName) L.push("   Pet name: " + i.petName + (i.letterStyle ? " (" + i.letterStyle + " letters)" : "") + (i.letters ? ", " + i.letters + " x AED " + LETTER : ""));
    else if (i.letters) L.push("   Letter charms: " + i.letters + " x AED " + LETTER);
    if (i.charms) L.push("   Charms: " + i.charms);
    if (i.occasion) L.push("   Occasion: " + i.occasion);
    if (i.cardMessage) L.push((i.isGiftWrap ? "   Gift note (thank-you card): " : "   Card message: ") + i.cardMessage);
    L.push("   Line total: " + aed(i.lineTotal));
  });
  L.push("");
  if (o.pricing.bundleDiscount > 0) L.push("Bundle saving: -" + aed(o.pricing.bundleDiscount));
  if (o.pricing.promoCode) L.push("Promo " + o.pricing.promoCode + ": -" + aed(o.pricing.promoDiscount));
  if (o.pricing.shipping > 0) L.push("Subtotal: " + aed(o.pricing.finalTotal));
  L.push(shipText(o.pricing.shipping));
  L.push("Total: " + aed(o.pricing.grandTotal));
  L.push("");
  const c = o.customer;
  L.push("Name: " + c.name, "Mobile/WhatsApp: " + c.phone);
  if (c.email) L.push("Email: " + c.email);
  L.push("Address: " + c.fullAddress);
  if (c.note) L.push("Delivery note: " + c.note);
  return L.join("\n");
}
function refreshWhatsApp() {
  const a = $("#waCheckout"); if (!a || !onShop) return;
  const bag = window.PawstelShop.bag;
  if (!bag.length) return;
  const d = readDetailsSafe();
  const last = (() => { try { return JSON.parse(ls.get(LAST_ORDER_KEY) || "null"); } catch (e) { return null; } })();
  const o = buildOrder(d, "WhatsApp");
  if (last && last.sig === bagSig()) o.orderId = last.orderId;
  a.href = "https://wa.me/" + WHATSAPP_PHONE + "?text=" + encodeURIComponent(orderSummaryText(o));
}
function readDetailsSafe() { try { return readDetails(); } catch (e) { return { name: "", phone: "", email: "", emirate: "", area: "", street: "", building: "", unit: "", note: "" }; } }
const bagSig = () => JSON.stringify((window.PawstelShop ? window.PawstelShop.bag : []).map(i => [i.key, i.qty])) + "|" + promo;

/* flat payload matching the Apps Script receiver (Code.gs) */
function itemsSummary(o) {
  const L = o.items.map((i, n) => {
    const bits = [i.product + " x" + i.qty];
    if (i.color) bits.push("Colour: " + i.color);
    if (i.size) bits.push("Size: " + i.size);
    if (i.style) bits.push("Style: " + i.style);
    if (i.petName) bits.push("Pet name: " + i.petName + (i.letterStyle ? " (" + i.letterStyle + " letters)" : ""));
    if (i.letters) bits.push("Letter charms: " + i.letters + " x AED " + LETTER);
    if (i.charms) bits.push("Charms: " + i.charms);
    String(i.details || "").split("; ").filter(t => /^(Name & charms:|Poop bag holder colour:)/.test(t)).forEach(t => bits.push(t));
    if (i.occasion) bits.push("Occasion: " + i.occasion);
    if (i.cardMessage) bits.push((i.isGiftWrap ? "Gift note (thank-you card): " : "Card message: ") + i.cardMessage);
    if (i.designedIn3D) bits.push("Designed in 3D Studio");
    bits.push("Line: AED " + i.lineTotal);
    return (n + 1) + ") " + bits.join(" | ");
  });
  if (o.pricing.bundles.length) L.push("Bundles: " + o.pricing.bundles.join(", ") + " (bundle saving AED " + o.pricing.bundleDiscount + ")");
  if (o.pricing.promoCode) L.push("Promo " + o.pricing.promoCode + ": -AED " + o.pricing.promoDiscount);
  if (o.pricing.shipping > 0) L.push("Subtotal: AED " + o.pricing.finalTotal);
  L.push(shipText(o.pricing.shipping));
  L.push("Total: AED " + o.pricing.grandTotal);
  return L.join("\n");
}
function apiPayload(o) {
  const c = o.customer;
  return {
    action: "order", orderId: o.orderId, name: c.name, phone: (/^971\d{9}$/.test(c.phoneNormalized) ? '+' + c.phoneNormalized : c.phone), email: c.email, emirate: c.emirate, area: c.area,
    street: c.street, building: c.building, floor: c.unit, note: c.note,
    itemsSummary: itemsSummary(o),
    items: o.items.map(i => Object.assign({}, i)),
    promoCode: o.pricing.promoCode, discount: o.pricing.promoDiscount,
    subtotal: o.pricing.itemsAtSinglePrices, total: o.pricing.grandTotal,
    shipping: o.pricing.shipping, delivery_fee: o.pricing.shipping, deliveryCharge: o.pricing.shipping,
    shippingLabel: o.pricing.shipping > 0 ? "Delivery charge AED 20" : "Free", itemsTotal: o.pricing.finalTotal,
    channel: "Website", paymentMethod: o.paymentMethod,
    status: o.paymentMethod === "Ziina" ? "Pending Ziina Payment" : "WhatsApp Order - To Confirm",
    ziinaUrl: ziinaUrl(o.pricing.grandTotal),
    units: o.units, bundleDiscount: o.pricing.bundleDiscount, promoDiscount: o.pricing.promoDiscount, website: o.website
  };
}

/* ------------------------------------------------------------------ backend */
async function postBackend(payload) {
  if (!ORDERS_ENDPOINT) throw new Error("no-endpoint");
  const res = await fetch(ORDERS_ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload) });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || ("http-" + res.status));
  return data;
}

/* ------------------------------------------------------------------ confirmation overlay */
/* keyboard: keep Tab inside an open overlay, and give focus back to where it was when the overlay closes */
const lastFocus = new WeakMap();
const tabbables = root => $$('a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), select, textarea', root).filter(n => n.offsetParent !== null || n === document.activeElement);
function holdFocus(root) {
  root.addEventListener("keydown", e => {
    if (e.key !== "Tab" || root.hidden) return;
    const f = tabbables(root); if (!f.length) { e.preventDefault(); return; }
    const first = f[0], last = f[f.length - 1], a = document.activeElement;
    if (e.shiftKey && (a === first || f.indexOf(a) < 0)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (a === last || f.indexOf(a) < 0)) { e.preventDefault(); first.focus(); }
  });
}
function releaseFocus(root) {
  const o = lastFocus.get(root); lastFocus.delete(root);
  if (o && o.isConnected && o.focus && o !== document.body) { try { o.focus({ preventScroll: true }); } catch (e) {} }
}

function overlay() {
  let el = $("#coOverlay");
  if (el) return el;
  el = document.createElement("div"); el.id = "coOverlay"; el.className = "co-overlay"; el.hidden = true;
  el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "coOvTitle");
  document.body.append(el);
  holdFocus(el);
  return el;
}
function showOverlay(html) {
  const el = overlay(), host = $$("dialog[open]").pop() || document.body;
  if (el.parentNode !== host) host.append(el);                       // stay reachable above an open modal
  if (el.hidden) lastFocus.set(el, document.activeElement);
  el.innerHTML = '<div class="co-card" tabindex="-1">' + html + '</div>'; el.hidden = false; document.documentElement.classList.add("lock");
  const card = $(".co-card", el); if (card) card.focus({ preventScroll: true });
  return el;
}
function hideOverlay() { const el = $("#coOverlay"); if (el) { el.hidden = true; releaseFocus(el); } if (!$("dialog[open]")) document.documentElement.classList.remove("lock"); }

function showSaved(o, url) {
  showOverlay('<div class="co-paw">🐾</div><h2 id="coOvTitle">Order ' + o.orderId + ' saved!</h2>' +
    '<p class="co-big">Total to pay: <b>' + aed(o.pricing.grandTotal) + '</b></p>' +
    '<p>' + confirmMsg(o.orderId) + '</p>' +
    '<p class="co-redir">Redirecting to Ziina…</p>' +
    '<a class="btn btn-butter btn-lg btn-block" id="coPayNow" href="' + url + '">Tap to Pay ' + aed(o.pricing.grandTotal) + ' on Ziina</a>' +
    '<a class="btn btn-blue btn-block co-wa" target="_blank" rel="noopener" href="https://wa.me/' + WHATSAPP_PHONE + '?text=' + encodeURIComponent(orderSummaryText(o)) + '">Send order on WhatsApp</a>');
}
function showProblem(o, message) {
  const el = showOverlay('<div class="co-paw">🐾</div><h2 id="coOvTitle">We couldn\'t save your order automatically</h2>' +
    '<p>' + message + '</p>' +
    '<a class="btn btn-blue btn-lg btn-block" target="_blank" rel="noopener" href="https://wa.me/' + WHATSAPP_PHONE + '?text=' + encodeURIComponent(orderSummaryText(o)) + '">Send this order on WhatsApp</a>' +
    '<a class="btn btn-butter btn-block" href="' + ziinaUrl(o.pricing.grandTotal) + '">Pay ' + aed(o.pricing.grandTotal) + ' on Ziina anyway</a>' +
    '<button type="button" class="btn btn-white btn-block" id="coBack">Back to bag</button>');
  $("#coBack", el).addEventListener("click", hideOverlay);
}

/* ------------------------------------------------------------------ pay with Ziina */
let paying = false;
async function payWithZiina() {
  if (paying || !onShop) return;
  if (!window.PawstelShop.bag.length) return;
  const d = validate(); if (!d) return;
  const btn = $("#ziinaCheckout");
  // Reuse the same order id if the customer retries the identical bag, so the CRM never gets duplicates.
  let o = buildOrder(d, "Ziina");
  try { const last = JSON.parse(ls.get(LAST_ORDER_KEY) || "null"); if (false) o.orderId = last.orderId; /* every Pay tap is a new order with its own ID */ } catch (e) {}
  paying = true; btn.disabled = true; const label = btn.innerHTML; btn.textContent = "Saving your order…";
  try {
    if (o.website) throw new Error("spam");
    const r = await postBackend(apiPayload(o));
    if (r.orderId) o.orderId = r.orderId;
    ls.set(LAST_ORDER_KEY, JSON.stringify({ orderId: o.orderId, sig: bagSig(), at: Date.now() }));
    const url = ziinaUrl(o.pricing.grandTotal);
    ls.set(PENDING_KEY, JSON.stringify({ orderId: o.orderId, total: o.pricing.grandTotal, at: Date.now(), order: o }));
    showSaved(o, url);
    setTimeout(() => { window.location.href = url; }, 600);                       // same-tab redirect: never blocked by popup blockers (iPhone Safari included)
  } catch (e) {
    showProblem(o, "Please send us your order on WhatsApp instead and we'll confirm it right away.");
  } finally {
    paying = false; btn.disabled = false; btn.innerHTML = label; renderTotals();
  }
}

/* returning from Ziina (browser Back): show the saved order instead of an empty confirmation */
function checkReturn() {
  let p = null; try { p = JSON.parse(ls.get(PENDING_KEY) || "null"); } catch (e) {}
  if (p && !(Date.now() - p.at < 6 * 3600e3)) { ls.del(PENDING_KEY); p = null; }      // an order in progress is not kept on the device for more than 6 hours
  try { const lo = JSON.parse(ls.get(LAST_ORDER_KEY) || "null"); if (lo && !(Date.now() - lo.at < 6 * 3600e3)) ls.del(LAST_ORDER_KEY); } catch (e) {}
  if (!p) return;
  const nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
  if (!nav || nav.type !== "back_forward") return;
  showSaved(p.order, ziinaUrl(p.total));
  const r = $(".co-redir"); if (r) r.textContent = "If you already paid on Ziina, thank you! If not, tap the button below.";
}

/* ------------------------------------------------------------------ 8-second FIRST5 welcome popup */
function popupSeen() { return !!ls.get(POPUP_KEY); }
function anyModalOpen() {
  return !!$("dialog[open]") || !!$(".sheet-bg:not([hidden])") || !!$("#coOverlay:not([hidden])") || !!$("#lightbox:not([hidden])");
}
function buildPopup() {
  const el = document.createElement("div");
  el.id = "first5Popup"; el.className = "f5-backdrop"; el.hidden = true;
  el.innerHTML = '<div class="f5-card" role="dialog" aria-modal="true" aria-labelledby="f5Title" tabindex="-1">' +
    '<button type="button" class="f5-x" id="f5Close" aria-label="Close">&times;</button>' +
    '<div class="f5-paw">🐾</div>' +
    '<p class="f5-kicker">Welcome to Pawstel</p>' +
    '<h2 id="f5Title">Unlock <span>5% extra off</span> your first order!</h2>' +
    '<p class="f5-text">Join our list for Pawstel drops and get code <b>FIRST5</b> for your first order.</p>' +
    '<form id="f5Form" novalidate><label class="sr-only" for="f5Email" style="position:absolute;left:-9999px">Email address</label>' +
    '<input id="f5Email" type="email" inputmode="email" autocomplete="email" placeholder="Your email address" maxlength="120" required>' +
    '<button type="submit" class="btn btn-butter btn-block" id="f5Submit">Unlock 5% Off</button>' +
    '<p class="f5-msg" id="f5Msg" role="alert"></p>' +
    '<p class="f5-legal">By joining you agree to get Pawstel emails about new drops and offers. You can unsubscribe at any time. <a href="privacy.html" target="_blank" rel="noopener">Privacy Policy</a></p>' +
    '<button type="button" class="f5-no" id="f5No">No thanks</button></form>' +
    '<div class="f5-done" id="f5Done" hidden><p>Your code:</p><div class="f5-code"><b id="f5Code">FIRST5</b><button type="button" class="btn btn-white btn-sm" id="f5Copy">Copy</button></div>' +
    '<button type="button" class="btn btn-blue btn-block" id="f5Apply">Apply FIRST5 to my bag</button>' +
    '<p class="f5-small">5% off gear. Letter charms stay AED 5 each.</p></div>' +
    '</div>';
  document.body.append(el);
  const close = () => { el.hidden = true; ls.set(POPUP_KEY, "closed"); releaseFocus(el); };
  $("#f5Close", el).addEventListener("click", close);
  $("#f5No", el).addEventListener("click", close);
  holdFocus(el);
  el.addEventListener("click", e => { if (e.target === el) close(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !el.hidden) close(); });
  $("#f5Form", el).addEventListener("submit", async e => {
    e.preventDefault();
    const email = $("#f5Email", el).value.trim(), msg = $("#f5Msg", el);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { msg.textContent = "Please enter a valid email address."; return; }
    msg.textContent = "";
    const btn = $("#f5Submit", el); btn.disabled = true; btn.textContent = "Unlocking…";
    try {
      const now = dubaiNow();
      await postBackend({ action: "lead", email });
      $("#f5Form", el).hidden = true; $("#f5Done", el).hidden = false;
      ls.set(POPUP_KEY, "subscribed");
    } catch (err) {
      msg.textContent = "We couldn't save your email right now. Please try again in a moment.";
    } finally { btn.disabled = false; btn.textContent = "Unlock 5% Off"; }
  });
  $("#f5Copy", el).addEventListener("click", async () => {
    try { await navigator.clipboard.writeText("FIRST5"); $("#f5Copy", el).textContent = "Copied!"; } catch (e) { $("#f5Copy", el).textContent = "FIRST5"; }
  });
  $("#f5Apply", el).addEventListener("click", () => {
    promo = "FIRST5"; ls.set(PROMO_KEY, "FIRST5");
    el.hidden = true; releaseFocus(el);
    if (onShop) { renderTotals(); if (window.PawstelShop.bag.length) bagDialog.showModal ? (!bagDialog.open && bagDialog.showModal()) : null; }
  });
  return el;
}
function schedulePopup() {
  if (popupSeen()) return;
  const el = buildPopup();
  const attempt = () => {
    if (popupSeen()) return;
    if (anyModalOpen()) { setTimeout(attempt, 2500); return; }      // never interrupt the bag or a product modal: wait until it closes
    lastFocus.set(el, document.activeElement);
    el.hidden = false; ls.set(POPUP_KEY, "shown");
    const i = $("#f5Email", el), card = $(".f5-card", el);
    if (i && window.matchMedia("(min-width: 861px)").matches) i.focus({ preventScroll: true }); else if (card) card.focus({ preventScroll: true });
  };
  setTimeout(attempt, 8000);
}

/* ------------------------------------------------------------------ wiring */
function initShop() {
  restoreDetails();
  const apply = $("#promoApply");
  if (apply) apply.addEventListener("click", () => applyPromo($("#promoInput").value));
  const pi = $("#promoInput");
  if (pi) pi.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); applyPromo(pi.value); } });
  $("#ziinaCheckout").addEventListener("click", payWithZiina);
  $$("#checkoutForm input, #checkoutForm select, #checkoutForm textarea").forEach(el => el.addEventListener("input", () => { el.classList.remove("invalid"); refreshWhatsApp(); }));
  const wa = $("#waCheckout");
  let waBusy = 0;
  if (wa) wa.addEventListener("click", e => {
    // WhatsApp orders also need the delivery details; log them too (best effort) and include them in the message.
    const d = validate();
    if (!d) { e.preventDefault(); return; }
    if (waBusy && Date.now() - waBusy < 8000) { e.preventDefault(); return; }   // double-tap guard: never log the same WhatsApp order twice
    waBusy = Date.now();
    let o = buildOrder(d, "WhatsApp");
    try { const last = JSON.parse(ls.get(LAST_ORDER_KEY) || "null"); if (false) o.orderId = last.orderId; /* every Pay tap is a new order with its own ID */ } catch (err) {}
    ls.set(LAST_ORDER_KEY, JSON.stringify({ orderId: o.orderId, sig: bagSig(), at: Date.now() }));
    wa.href = "https://wa.me/" + WHATSAPP_PHONE + "?text=" + encodeURIComponent(orderSummaryText(o));
    if (!o.website) postBackend(apiPayload(o)).catch(() => {});
  });
  const total = $("#bagTotal");
  if (total) new MutationObserver(renderTotals).observe(total, { childList: true, characterData: true, subtree: true });
  renderTotals();
  checkReturn();
}

if (onShop) {
  initShop();
  window.addEventListener("message", e => {
    const fr = $("#studioFrame");
    if (!fr || e.source !== fr.contentWindow) return;
    if (e.data && e.data.type === "PAWSTEL_OPEN_CHECKOUT") setTimeout(() => { if (!bagDialog.open) window.PawstelShop.openBag(); const n = $("#coName"); if (n) n.scrollIntoView({ block: "center" }); }, 150);
  });
  try {
    const pend = JSON.parse(ls.get("pawstel.studio.pending.v1") || "null");
    if (pend) { ls.del("pawstel.studio.pending.v1"); window.PawstelShop.addStudioDesign(pend); }
  } catch (e) {}
  if (new URLSearchParams(location.search).get("checkout") === "1") setTimeout(() => { if (!bagDialog.open) window.PawstelShop.openBag(); }, 300);
}
schedulePopup();
window.PawstelCheckout = { totals, applyPromo, ziinaUrl, get endpoint() { return ORDERS_ENDPOINT; } };
})();
