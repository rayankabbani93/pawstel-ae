/* 3D Studio Ziina checkout. "Pay with Ziina" in the 3D Studio (sticky order bar, order summary and order sheet)
   opens a Pawstel checkout right on designer.html: design summary, FIRST5 promo, UAE delivery form.
   On submit the order is logged to the live v2 Apps Script (Pawstel CRM: Website Orders + Client Database, plus the
   automatic checkout email), then the customer goes to Ziina with the exact total.
   When the studio is embedded in the shop (index.html iframe) the old handoff is kept: the design goes into the shop bag
   and the shop's own checkout opens, so the rest of the bag is paid together. */
(() => {
"use strict";

const ORDERS_ENDPOINT = "https://script.google.com/macros/s/AKfycbxhpV1BTxMdvCoUMxT8rgbApPfvDmhb7jKk32ptbNbofxOvCSLeDq0BCiJuFLbyf-41/exec";
const ZIINA_PAY = "https://pay.ziina.com/Pawstel.ae";
const WHATSAPP_PHONE = "971543444881";
const PROMO_KEY = "pawstel.promo.v1";
const DETAILS_KEY = "pawstel.checkout.details.v1";
const PENDING_KEY = "pawstel.studio.checkout.pending.v1";
const LETTER = (window.PawstelPricing && window.PawstelPricing.LETTER) || 5;
const REDIRECT_MS = 1600;

const embedded = window.self !== window.top;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const nf = new Intl.NumberFormat("en-AE", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const r2 = n => Math.round(n * 100) / 100;
const aed = n => "AED " + nf.format(r2(n));
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ls = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};

/* ------------------------------------------------------------------ design + pricing */
function design() {
  const P = window.Pawstel;
  return P && P.studioExport ? P.studioExport() : null;
}
/* a design starts with a collar or with a leash; the rest are add-ons */
const hasCollar = S => S.hasCollar !== false;
const lead = S => S.start === "leash" ? "leash" : "collar";
const Lead = S => lead(S) === "leash" ? "Leash" : "Collar";
function addOns(S) {
  const a = [];
  if (lead(S) === "leash" && hasCollar(S)) a.push("matching collar");
  if (lead(S) !== "leash" && S.leash) a.push("matching leash");
  if (S.harness) a.push("matching harness");
  if (S.holder) a.push("poop bag holder (" + S.holderCol + ")");
  return a;
}
function designItem() {
  const X = design();
  if (!X) return null;
  const S = X.state, pr = X.price, where = pr.charms ? X.where : [];
  const charmsOn = k => where.indexOf(k) >= 0 ? pr.charms : 0;
  const parts = [];
  if (hasCollar(S)) parts.push({ kind: "collar", charms: charmsOn("collar") });
  if (S.leash) parts.push({ kind: "leash", charms: charmsOn("leash") });
  if (S.harness) parts.push({ kind: "harness", charms: charmsOn("harness") });
  if (S.holder) parts.push({ kind: "holder", color: S.holderCol, charms: 0 });
  const fancy = S.mode === "custom" || pr.shapes > 0;
  return {
    id: "custom-3d-" + Date.now(), parts, color: S.collar, size: S.size, petName: S.name,
    letterStyle: S.mode === "rainbow" ? "Rainbow mix" : S.mode === "single" ? S.single : "Custom mix",
    charmText: fancy ? String(X.charmText || "").replace(/[^\x20-\x7E]+/g, " ").replace(/\s+/g, " ").trim() : "",
    total: pr.total, isCustom3D: true, checkoutHandoff: true
  };
}

let promo = (ls.get(PROMO_KEY) || "").toUpperCase() === "FIRST5" ? "FIRST5" : "";

/* FIRST5: 5% off the gear only (collar, bundles, add-ons). Letter and shape charms are AED 5 each and never discounted. */
function priceNow() {
  const X = design();
  if (!X) return null;
  const pr = X.price;
  const charms = r2(pr.items.filter(i => /^Charms/.test(i.label)).reduce((n, i) => n + i.amount, 0));
  const gear = r2(Math.max(0, pr.total - charms));
  const promoDiscount = promo === "FIRST5" ? r2(gear * 0.05) : 0;
  const final = r2(pr.total - promoDiscount);
  // UAE delivery: AED 20 when the discounted order subtotal is below AED 150, free from AED 150.
  const shipping = final > 0 && final < FREE_SHIP_FROM ? DELIVERY_FEE : 0;
  return { X, S: X.state, pr, charms, gear, promoDiscount, final, shipping, grand: r2(final + shipping),
    charmCount: pr.charms * (pr.charms ? X.where.length : 1) };
}
const FREE_SHIP_FROM = 150, DELIVERY_FEE = 20;
const shipText = fee => fee > 0 ? "Delivery: AED " + fee : "Shipping: Free";
const payOf = p => p ? p.grand : 0;
const amountParam = n => r2(n).toFixed(2).replace(/\.00$/, "");
const ziinaUrl = n => ZIINA_PAY + "?amount=" + amountParam(n);

function letterStyleOf(S) { return S.mode === "rainbow" ? "Rainbow mix" : S.mode === "single" ? S.single : "Custom mix"; }
function charmDetails(S, pr) {
  const P = window.Pawstel, out = [];
  if (!pr.charms) return out;
  if (S.sStart) out.push({ label: ((P.SHAPE[S.sStart] || {}).label || S.sStart) + " shape (before)", col: S.sStartCol });
  String(S.name || "").split("").forEach((ch, i) => out.push({ label: ch, col: S.letters[i] || "" }));
  if (S.sEnd) out.push({ label: ((P.SHAPE[S.sEnd] || {}).label || S.sEnd) + " shape (after)", col: S.sEndCol });
  return out;
}
function designLink() {
  try {
    const P = window.Pawstel, o = P.prepareOrder ? P.prepareOrder(true) : null;
    return o && o.meta && o.meta.link ? o.meta.link : "https://pawstel.ae/designer.html";
  } catch (e) { return "https://pawstel.ae/designer.html"; }
}

/* ------------------------------------------------------------------ styles */
const CSS = `
.sz-btn{display:flex;align-items:center;justify-content:center;gap:8px;border:0;border-radius:999px;cursor:pointer;
  font-family:var(--head);font-weight:700;color:#fff;background:#3F66E3;text-decoration:none;
  box-shadow:inset 0 2px 0 rgba(255,255,255,.28),0 10px 20px -10px rgba(59,40,34,.55);transition:transform .12s,filter .15s}
.sz-btn:active{transform:scale(.97) translateY(1px)}
.sz-btn[disabled]{opacity:.65;pointer-events:none}
.bar-in.sz-bar{flex-wrap:wrap;gap:8px 10px;max-width:560px}
.bar-in.sz-bar .tot{flex:1 1 100%;display:flex;justify-content:space-between;align-items:center;min-width:0}
.bar-in.sz-bar .btn,.bar-in.sz-bar .sz-btn{height:52px;min-width:0;padding:0 10px;white-space:nowrap}
.bar-in.sz-bar .sz-pay{flex:1.35 1 0;font-size:19px}
.bar-in.sz-bar #orderBtn{flex:1 1 0;font-size:17px}
.bar-in.sz-bar #orderBtn svg{font-size:24px}
@media (max-width:520px){.bar-in.sz-bar{gap:6px 8px}.bar-in.sz-bar .btn,.bar-in.sz-bar .sz-btn{height:44px;width:auto;padding:0 6px}
  .bar-in.sz-bar .sz-pay{flex:1 1 auto;font-size:15px;gap:4px}.bar-in.sz-bar #orderBtn{flex:1 1 auto;font-size:13.5px;gap:4px}.bar-in.sz-bar #orderBtn svg{font-size:19px}}
@media (max-width:389px){.bar-in.sz-bar #orderBtn .wa-long{display:none}}
.summary .sz-summary-pay{width:100%;height:56px;margin-top:14px;font-size:21px}
.sz-note{margin:8px 0 0;text-align:center;font-size:14.5px;font-weight:700;color:var(--ink-soft)}
#sheetZiina.sz-sheet{background:#3F66E3;color:#fff;border-color:#3B2822}

.sz-bg{position:fixed;inset:0;z-index:80;background:rgba(59,40,34,.5);display:flex;align-items:flex-end;justify-content:center;padding:0}
.sz-bg[hidden]{display:none}
.sz-modal{position:relative;width:100%;max-width:560px;max-height:96vh;max-height:96dvh;display:flex;flex-direction:column;
  background:#FCF8EE;color:#3B2822;border-radius:26px 26px 0 0;box-shadow:0 -18px 50px rgba(59,40,34,.35);font-family:var(--body);overflow:hidden}
@media (min-width:700px){.sz-bg{align-items:center;padding:20px}.sz-modal{border-radius:26px;border:2.5px solid #3B2822;box-shadow:6px 6px 0 #3B2822;max-height:92vh}}
.sz-head{padding:16px 58px 12px 18px;border-bottom:2px solid #EADFCF;background:#FCF8EE}
.sz-head h2{margin:0;font-family:var(--head);font-weight:700;font-size:23px;color:#3B2822;line-height:1.15}
.sz-head p{margin:2px 0 0;font-size:14.5px;font-weight:700;color:#6B554B}
.sz-x{position:absolute;right:12px;top:12px;width:38px;height:38px;border-radius:50%;background:#fff;border:2px solid #3B2822;font:800 26px/1 var(--body);color:#3B2822;display:grid;place-items:center;cursor:pointer}
.sz-body{overflow-y:auto;-webkit-overflow-scrolling:touch;padding:14px 16px 18px;flex:1 1 auto}
.sz-card{background:#fff;border:2px solid #EADFCF;border-radius:20px;padding:14px 14px 12px;margin:0 0 12px}
.sz-card h3{margin:0 0 8px;font-family:var(--head);font-weight:700;font-size:18px;color:#3B2822}
.sz-dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:4px 12px;font-size:15.5px;font-weight:700}
.sz-dl dt{color:#6B554B}.sz-dl dd{margin:0;text-align:right;color:#3B2822}
.sz-letters{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 2px}
.sz-letters[hidden]{display:none}
.sz-letters span{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;border:1.5px solid #3B2822;background:#FCF8EE;font-size:13.5px;font-weight:800}
.sz-letters i{width:12px;height:12px;border-radius:50%;border:1px solid rgba(59,40,34,.35);display:inline-block}
.sz-lines{list-style:none;margin:10px 0 0;padding:10px 0 0;border-top:2px dashed #EADFCF}
.sz-lines li{display:flex;justify-content:space-between;gap:10px;font-size:15.5px;font-weight:700;padding:3px 0}
.sz-lines li small{display:block;font-weight:700;color:#6B554B;font-size:13px}
.sz-lines li.sz-promo{color:#1f7a4d;font-weight:800}
.sz-total{display:flex;justify-content:space-between;align-items:baseline;margin-top:8px;padding-top:8px;border-top:2px solid #3B2822;font-family:var(--head);font-weight:700;font-size:21px}
.sz-ship,.sz-grand{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-weight:800;font-size:16px;margin-top:6px}
.sz-grand{font-family:var(--head);font-weight:700;font-size:21px;margin-top:8px;padding-top:8px;border-top:2px dashed #3B2822}
.sz-free{margin:4px 0 0;font-size:13.5px;font-weight:800;color:#6B554B;text-align:right}
.sz-promo-row{display:flex;gap:8px;margin-top:6px}
.sz-promo-row input{flex:1;min-width:0;text-transform:uppercase}
.sz-apply{flex:none;padding:0 18px;border-radius:999px;border:2px solid #3B2822;background:#fff;font:700 15.5px var(--head);color:#3B2822;cursor:pointer}
.sz-msg{margin:6px 0 0;font-size:14px;font-weight:700}
.sz-msg.ok{color:#1f7a4d}.sz-msg.bad{color:#b3261e}
.sz-f{display:block;margin:11px 0 0;font-family:var(--head);font-weight:600;font-size:15.5px;color:#3B2822}
.sz-f input,.sz-f select,.sz-f textarea,.sz-promo-row input{display:block;width:100%;margin-top:6px;min-height:48px;padding:10px 14px;border:2px solid #3B2822;border-radius:16px;
  background:#fff;color:#3B2822;font:700 16px var(--body)}
.sz-promo-row input{margin-top:0}
.sz-f textarea{resize:vertical}
.sz-f select{appearance:none;background-image:linear-gradient(45deg,transparent 50%,#3B2822 50%),linear-gradient(135deg,#3B2822 50%,transparent 50%);background-position:calc(100% - 22px) 50%,calc(100% - 16px) 50%;background-size:6px 6px;background-repeat:no-repeat}
.sz-f .invalid{border-color:#d23b3b;background:#fff1f1}
.sz-err{margin:12px 0 0;padding:10px 14px;border:2px solid #d23b3b;border-radius:14px;background:#fff1f1;color:#8f1d1d;font-weight:800;font-size:14.5px}
.sz-err[hidden]{display:none}
.sz-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}
.sz-foot{padding:12px 16px calc(12px + env(safe-area-inset-bottom));border-top:2px solid #EADFCF;background:#FCF8EE}
.sz-foot .sz-btn{width:100%;height:56px;font-size:21px;border:2.5px solid #3B2822}
.sz-foot .sz-wa{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:46px;margin-top:8px;border-radius:999px;background:#fff;border:2px solid #3B2822;color:#3B2822;font:700 17px var(--head);cursor:pointer}
.sz-foot-note{margin:8px 0 0;text-align:center;font-size:13px;font-weight:700;color:#6B554B}
.sz-check{display:flex;align-items:flex-start;gap:10px;margin:14px 0 0;font:700 15px/1.35 var(--body);color:#3B2822;cursor:pointer}
.sz-check input{flex:none;width:22px;height:22px;margin:0;accent-color:#3F66E3}
.sz-legal{margin:10px 0 0;font-size:13.5px;font-weight:700;line-height:1.45;color:#6B554B}
.sz-legal a{color:#3B2822;font-weight:800}
.sz-modal:focus,.sz-done-card:focus{outline:none}
html.sz-lock,html.sz-lock body{overflow:hidden}
.sz-done{position:fixed;inset:0;z-index:90;display:grid;place-items:center;padding:16px;background:rgba(252,248,238,.7);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.sz-done[hidden]{display:none}
.sz-done-card{width:min(440px,100%);background:#FCF8EE;color:#3B2822;border:2.5px solid #3B2822;border-radius:26px;box-shadow:6px 6px 0 #3B2822;padding:26px 22px;text-align:center;font-family:var(--body)}
.sz-done-card h2{font-family:var(--head);font-size:24px;margin:4px 0 10px}
.sz-done-card p{margin:8px 0;font-weight:700}
.sz-done-card .sz-btn,.sz-done-card .sz-alt{margin-top:10px}
.sz-done-card .sz-btn{width:100%;min-height:54px;font-size:19px;border:2.5px solid #3B2822;padding:8px 16px}
.sz-alt{display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;border-radius:999px;background:#fff;border:2px solid #3B2822;color:#3B2822;font:700 17px var(--head);text-decoration:none;cursor:pointer}
.sz-paw{font-size:34px}
`;

/* ------------------------------------------------------------------ modal markup */
function buildModal() {
  const bg = document.createElement("div");
  bg.className = "sz-bg"; bg.id = "szCheckout"; bg.hidden = true;
  bg.innerHTML = `
  <div class="sz-modal" role="dialog" aria-modal="true" aria-labelledby="szTitle" tabindex="-1">
    <button type="button" class="sz-x" id="szClose" aria-label="Close checkout">&times;</button>
    <div class="sz-head"><h2 id="szTitle">Checkout · Pay with Ziina</h2><p>Your 3D Studio design, secure payment on Ziina. Free shipping above 150 AED in UAE.</p></div>
    <div class="sz-body">
      <section class="sz-card" aria-label="Your 3D design">
        <h3>Your 3D design 🐾</h3>
        <dl class="sz-dl" id="szDesign"></dl>
        <div class="sz-letters" id="szLetters" aria-label="Charm colors"></div>
        <ul class="sz-lines" id="szLines"></ul>
        <div class="sz-total"><span>Total</span><span id="szTotal">AED 0</span></div>
        <div class="sz-ship"><span id="szShipLabel">Delivery charge</span><span id="szShipFee">AED 20</span></div>
        <div class="sz-grand"><span>Total to pay</span><span id="szGrand">AED 0</span></div>
        <p class="sz-free">AED 20 UAE delivery below AED 150, free from AED 150 (3-5 business days)</p>
      </section>
      <section class="sz-card" aria-label="Promo code">
        <h3><label for="szPromo">Promo code</label></h3>
        <div class="sz-promo-row">
          <input id="szPromo" type="text" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="e.g. FIRST5">
          <button type="button" class="sz-apply" id="szPromoApply">Apply</button>
        </div>
        <p class="sz-msg" id="szPromoMsg" role="status" aria-live="polite"></p>
      </section>
      <section class="sz-card" aria-label="Delivery and contact details">
        <h3>Delivery &amp; contact details</h3>
        <p class="sz-msg" style="color:#6B554B">Required before paying, so your order reaches the right door.</p>
        <label class="sz-f">Full name *<input id="szName" autocomplete="name" maxlength="80" required></label>
        <label class="sz-f">Mobile / WhatsApp number *<input id="szPhone" type="tel" inputmode="tel" autocomplete="tel" maxlength="24" placeholder="05X XXX XXXX" required></label>
        <label class="sz-f">Email * (for your order confirmation)<input id="szEmail" type="email" inputmode="email" autocomplete="email" maxlength="120" required></label>
        <label class="sz-f">Emirate *
          <select id="szEmirate" autocomplete="address-level1" required>
            <option value="">Choose an emirate</option>
            <option>Dubai</option><option>Abu Dhabi</option><option>Sharjah</option><option>Ajman</option><option>Ras Al Khaimah</option><option>Fujairah</option><option>Umm Al Quwain</option>
          </select></label>
        <label class="sz-f">Area / community *<input id="szArea" autocomplete="address-level2" maxlength="80" placeholder="e.g. Dubai Marina, JVC, Downtown" required></label>
        <label class="sz-f">Street name *<input id="szStreet" autocomplete="address-line1" maxlength="100" required></label>
        <label class="sz-f">Building / villa name &amp; number *<input id="szBuilding" autocomplete="address-line2" maxlength="100" required></label>
        <label class="sz-f">Floor / apartment / unit *<input id="szUnit" autocomplete="address-line3" maxlength="60" required></label>
        <label class="sz-f">Delivery note / Google Maps pin (optional)<textarea id="szNote" rows="2" maxlength="300" placeholder="Landmark, best time to deliver, Maps link…"></textarea></label>
        <label class="sz-check"><input type="checkbox" id="szRemember"><span>Remember these details on this device for next time</span></label>
        <p class="sz-legal">By placing your order you agree to our <a href="terms.html" target="_blank" rel="noopener">Terms of Sale</a> and <a href="returns.html" target="_blank" rel="noopener">Refund Policy</a>. We use your details to deliver your order and to contact you about it. See our <a href="privacy.html" target="_blank" rel="noopener">Privacy Policy</a>.</p>
        <p class="sz-err" id="szError" role="alert" hidden></p>
        <input type="text" id="szWebsite" tabindex="-1" autocomplete="off" aria-hidden="true" class="sz-hp">
      </section>
    </div>
    <div class="sz-foot">
      <button type="button" class="sz-btn" id="szPay">Pay with Ziina · <span id="szPayAmt">AED 0</span></button>
      <button type="button" class="sz-wa" id="szWa">Order on WhatsApp instead</button>
      <p class="sz-foot-note">Your order is logged when you tap Pay with Ziina. After payment we confirm on WhatsApp and by email.</p>
    </div>
  </div>`;
  document.body.append(bg);
  const done = document.createElement("div");
  done.className = "sz-done"; done.id = "szDone"; done.hidden = true;
  done.setAttribute("role", "dialog"); done.setAttribute("aria-modal", "true");
  document.body.append(done);
  return bg;
}

/* ------------------------------------------------------------------ rendering */
let modal = null;
function renderButtons() {
  const p = priceNow(); if (!p) return;
  $$(".sz-pay-amt").forEach(el => { el.textContent = aed(p.grand); });
  const sheet = $("#sheetZiina");
  if (sheet && !embedded && !sheet.hidden) sheet.textContent = "Pay with Ziina · " + aed(p.grand);
}
function renderSummary() {
  const p = priceNow(); if (!p || !modal) return;
  const S = p.S, pr = p.pr, HEX = window.Pawstel.HEX || {};
  const rows = [];
  rows.push([Lead(S) + " color", S.collar]);
  rows.push(["Size", S.size === "XS" ? "XS (also fits cats)" : S.size]);
  rows.push(["Pet name", S.name || (pr.shapes ? "(no name, charms only)" : "(no name, plain " + lead(S) + ")")]);
  if (pr.letters) rows.push(["Letter style", letterStyleOf(S)]);
  const adds = addOns(S);
  if (adds.length) rows.push(["Add-ons", adds.join(", ")]);
  if (pr.charms && ((S.leash && hasCollar(S)) || p.X.where.some(x => x !== lead(S)))) rows.push(["Charms go on", p.X.where.join(" + ")]);
  $("#szDesign").innerHTML = rows.map(([k, v]) => "<dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd>").join("");
  const charms = charmDetails(S, pr);
  const letters = $("#szLetters");
  letters.innerHTML = charms.map(c => '<span><i style="background:' + esc(HEX[c.col] || "#eee") + '"></i>' + esc(c.label) + (c.col ? " · " + esc(c.col) : "") + "</span>").join("");
  letters.hidden = !charms.length;
  const L = pr.items.map(i => "<li><span>" + esc(i.label) + (i.sub ? "<small>" + esc(i.sub) + "</small>" : "") + (i.was ? " <s>" + aed(i.was) + "</s>" : "") + "</span><span>" + aed(i.amount) + "</span></li>");
  if (pr.charms) L.push('<li><span>Letter charms count<small>AED ' + LETTER + " each, never discounted</small></span><span>" + p.charmCount + "</span></li>");
  if (promo === "FIRST5") L.push('<li class="sz-promo"><span>-5% (FIRST5) on gear, not on charms</span><span>-' + aed(p.promoDiscount) + "</span></li>");
  $("#szLines").innerHTML = L.join("");
  $("#szTotal").textContent = aed(p.final);
  $("#szShipLabel").textContent = p.shipping > 0 ? "Delivery charge" : "Shipping";
  $("#szShipFee").textContent = p.shipping > 0 ? aed(p.shipping) : "Free";
  $("#szGrand").textContent = aed(p.grand);
  $("#szPayAmt").textContent = aed(p.grand);
  if (promo === "FIRST5") {
    const inp = $("#szPromo"); if (!inp.value) inp.value = "FIRST5";
    const m = $("#szPromoMsg"); m.textContent = "FIRST5 applied: 5% off gear (letter charms stay AED " + LETTER + " each). You save " + aed(p.promoDiscount) + "."; m.className = "sz-msg ok";
  }
  renderButtons();
}
function applyPromo(code) {
  const c = String(code || "").trim().toUpperCase(), m = $("#szPromoMsg");
  if (!c) { promo = ""; ls.del(PROMO_KEY); m.textContent = ""; m.className = "sz-msg"; renderSummary(); return; }
  if (c === "FIRST5") { promo = "FIRST5"; ls.set(PROMO_KEY, "FIRST5"); $("#szPromo").value = "FIRST5"; renderSummary(); return; }
  m.textContent = "Sorry, that promo code isn't valid."; m.className = "sz-msg bad";
}

/* ------------------------------------------------------------------ details */
const FIELDS = [["szName", "full name"], ["szPhone", "mobile / WhatsApp number"], ["szEmirate", "emirate"], ["szArea", "area / community"],
  ["szStreet", "street name"], ["szBuilding", "building / villa name & number"], ["szUnit", "floor / apartment / unit"]];
const MAP = { szName: "name", szPhone: "phone", szEmail: "email", szEmirate: "emirate", szArea: "area", szStreet: "street", szBuilding: "building", szUnit: "unit", szNote: "note" };
function readDetails() {
  const d = {}; Object.keys(MAP).forEach(id => { d[MAP[id]] = (($("#" + id) || {}).value || "").trim(); }); return d;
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
  const d = readDetails(), missing = []; let focus = null;
  FIELDS.forEach(([id, label]) => {
    const el = $("#" + id), bad = !el.value.trim();
    el.classList.toggle("invalid", bad); el.setAttribute("aria-invalid", bad ? "true" : "false");
    if (bad) { missing.push(label); if (!focus) focus = el; }
  });
  const ph = $("#szPhone"), digits = normPhone(d.phone);
  if (d.phone && !/^9715\d{8}$/.test(digits) && !/^\d{9,15}$/.test(digits)) { ph.classList.add("invalid"); missing.push("a valid UAE mobile number (e.g. 05X XXX XXXX)"); if (!focus) focus = ph; }
  const em = $("#szEmail");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email || "")) { em.classList.add("invalid"); em.setAttribute("aria-invalid", "true"); missing.push("a valid email address"); if (!focus) focus = em; }
  else { em.classList.remove("invalid"); em.setAttribute("aria-invalid", "false"); }
  const err = $("#szError");
  if (missing.length) {
    err.hidden = false; err.textContent = "Please fill in: " + missing.join(", ") + ".";
    if (focus) { focus.scrollIntoView({ block: "center", behavior: "smooth" }); focus.focus({ preventScroll: true }); }
    return null;
  }
  err.hidden = true;
  saveDetails(d);
  return d;
}
/* Delivery details stay in this tab only, unless the customer ticks "Remember these details on this device" (same rule as the shop checkout). */
const ss = {
  get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} },
  del(k) { try { sessionStorage.removeItem(k); } catch (e) {} }
};
function saveDetails(d) {
  const box = $("#szRemember"), json = JSON.stringify(d);
  if (box && box.checked) { ls.set(DETAILS_KEY, json); ss.del(DETAILS_KEY); }
  else { ls.del(DETAILS_KEY); ss.set(DETAILS_KEY, json); }
}
let rememberWired = false;
function restoreDetails() {
  try {
    const kept = ls.get(DETAILS_KEY), box = $("#szRemember");
    if (box) { box.checked = !!kept; if (!rememberWired) { rememberWired = true; box.addEventListener("change", () => { if (!box.checked) ls.del(DETAILS_KEY); }); } }
    const d = JSON.parse(kept || ss.get(DETAILS_KEY) || "null"); if (!d) return;
    Object.keys(MAP).forEach(id => { const el = $("#" + id); if (el && !el.value && d[MAP[id]]) el.value = d[MAP[id]]; });
  } catch (e) {}
}
const fullAddress = d => [d.unit, d.building, d.street, d.area, d.emirate, "UAE"].filter(Boolean).join(", ");

/* ------------------------------------------------------------------ order */
function dubaiYmd() {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const g = t => (parts.find(p => p.type === t) || {}).value;
  return g("year") + g("month") + g("day");
}
function newOrderId() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; let s = "";
  const a = new Uint32Array(4);
  if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(a); else for (let i = 0; i < 4; i++) a[i] = Math.floor(Math.random() * 1e9);
  for (let i = 0; i < 4; i++) s += chars[a[i] % chars.length];
  return "PW-" + dubaiYmd() + "-" + s;
}
function charmTextPlain(S, pr) {
  if (!pr.charms) return "";
  return charmDetails(S, pr).map(c => c.label + (c.col ? " " + c.col : "")).join(", ");
}
function buildPayload(d, orderId) {
  const p = priceNow(), S = p.S, pr = p.pr;
  const adds = addOns(S);
  const product = "Custom 3D Studio Design: Classic " + Lead(S) + (adds.length ? " + " + adds.join(" + ") : "");
  const charmsTxt = charmTextPlain(S, pr);
  const link = designLink();
  const item = {
    product, qty: 1, size: S.size, color: S.collar, style: "",
    petName: S.name || "", letterStyle: pr.letters ? letterStyleOf(S) : "", letters: p.charmCount,
    charms: charmsTxt, details: [Lead(S) + " color: " + S.collar, "Size: " + S.size, S.name ? "Pet name: " + S.name : "", charmsTxt ? "Charms: " + charmsTxt : "", "Design: " + link].filter(Boolean).join("; "),
    cardMessage: "", occasion: "", isGiftWrap: false, designedIn3D: true, unitPrice: r2(pr.total), lineTotal: r2(pr.total)
  };
  const lines = ["1) " + [product, Lead(S) + " color: " + S.collar, "Size: " + S.size,
    S.name ? "Pet name: " + S.name + (pr.letters ? " (" + letterStyleOf(S) + " letters)" : "") : "",
    p.charmCount ? "Charms: " + p.charmCount + " x AED " + LETTER + (charmsTxt ? " (" + charmsTxt + ")" : "") : "",
    pr.charms && p.X.where.length ? "Charms on: " + p.X.where.join(" + ") : "",
    "Designed in 3D Studio", "Design link: " + link, "Line: AED " + pr.total].filter(Boolean).join(" | ")];
  if (pr.bundleNames && pr.bundleNames.length) lines.push("Bundles: " + pr.bundleNames.join(", ") + " (bundle saving AED " + pr.saving + ")");
  if (promo === "FIRST5") lines.push("Promo FIRST5: -AED " + p.promoDiscount);
  if (p.shipping > 0) lines.push("Subtotal: AED " + p.final);
  lines.push(shipText(p.shipping));
  lines.push("Total: AED " + p.grand);
  const units = { collars: hasCollar(S) ? 1 : 0, leashes: S.leash ? 1 : 0, harnesses: S.harness ? 1 : 0, holders: S.holder ? 1 : 0, charms: p.charmCount };
  const phoneN = normPhone(d.phone);
  return {
    action: "order", orderId, name: d.name, phone: /^971\d{9}$/.test(phoneN) ? "+" + phoneN : d.phone, email: d.email,
    emirate: d.emirate, area: d.area, street: d.street, building: d.building, floor: d.unit, note: d.note,
    itemsSummary: lines.join("\n"), items: [item],
    promoCode: promo === "FIRST5" ? "FIRST5" : "", discount: p.promoDiscount,
    subtotal: r2(pr.original || pr.total), total: p.grand,
    shipping: p.shipping, delivery_fee: p.shipping, deliveryCharge: p.shipping,
    shippingLabel: p.shipping > 0 ? "Delivery charge AED 20" : "Free", itemsTotal: p.final,
    channel: "Website", paymentMethod: "Ziina", status: "Pending Ziina Payment",
    ziinaUrl: ziinaUrl(p.grand), units, bundleDiscount: r2(pr.saving || 0), promoDiscount: p.promoDiscount,
    website: ($("#szWebsite") || {}).value || "", source: "3D Studio (designer.html)"
  };
}
function waText(o, d) {
  const p = priceNow(), S = p.S;
  const L = ["Hi Pawstel! " + (o ? "Order " + o : "My 3D Studio design"), ""];
  L.push("Design: " + [lead(S)].concat(addOns(S)).join(" + "), Lead(S) + " color: " + S.collar, "Size: " + S.size);
  if (S.name) L.push("Pet name: " + S.name + " (" + letterStyleOf(S) + " letters)");
  const ct = charmTextPlain(S, p.pr); if (ct) L.push("Charms: " + ct);
  if (promo === "FIRST5") L.push("Promo FIRST5: -" + aed(p.promoDiscount));
  if (p.shipping > 0) L.push("Subtotal: " + aed(p.final));
  L.push(shipText(p.shipping));
  L.push("Total: " + aed(p.grand), "Design link: " + designLink());
  if (d && d.name) {
    L.push("", "Name: " + d.name, "Mobile/WhatsApp: " + d.phone);
    if (d.email) L.push("Email: " + d.email);
    L.push("Address: " + fullAddress(d));
    if (d.note) L.push("Delivery note: " + d.note);
  }
  return L.join("\n");
}
async function postBackend(payload) {
  const res = await fetch(ORDERS_ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload) });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || ("http-" + res.status));
  return data;
}

/* ------------------------------------------------------------------ keyboard focus */
const tabbables = root => $$('a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), select, textarea, summary', root).filter(n => n.offsetParent !== null || n === document.activeElement);
function holdFocus(root) {
  root.addEventListener("keydown", e => {
    if (e.key !== "Tab" || root.hidden) return;
    const f = tabbables(root); if (!f.length) { e.preventDefault(); return; }
    const first = f[0], last = f[f.length - 1], a = document.activeElement;
    if (e.shiftKey && (a === first || f.indexOf(a) < 0)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (a === last || f.indexOf(a) < 0)) { e.preventDefault(); first.focus(); }
  });
}
/* the studio's own "order picture" sheet: focus goes in when it opens, Escape closes it, focus returns to the button that opened it */
function wireSheet() {
  const sheet = $("#sheet"), x = $("#sheetClose"); if (!sheet || !x) return;
  let opener = null;
  holdFocus(sheet);
  sheet.addEventListener("keydown", e => { if (e.key === "Escape") x.click(); });
  new MutationObserver(() => {
    if (!sheet.hidden) { opener = document.activeElement; try { x.focus({ preventScroll: true }); } catch (e) {} }
    else if (opener && opener.isConnected && (!modal || modal.hidden)) { try { opener.focus({ preventScroll: true }); } catch (e) {} opener = null; }
  }).observe(sheet, { attributes: true, attributeFilter: ["hidden"] });
}

/* ------------------------------------------------------------------ confirmation */
let doneWired = false;
function showDone(html) {
  const el = $("#szDone"); el.innerHTML = '<div class="sz-done-card" tabindex="-1">' + html + "</div>"; el.hidden = false;
  if (!doneWired) { doneWired = true; holdFocus(el); }
  const card = $(".sz-done-card", el); if (card) try { card.focus({ preventScroll: true }); } catch (e) {}
  return el;
}
function hideDone() { const el = $("#szDone"); if (el) el.hidden = true; const m = modal && !modal.hidden ? $(".sz-modal", modal) : null; if (m) try { m.focus({ preventScroll: true }); } catch (e) {} }
function showSaved(o, url) {
  showDone('<div class="sz-paw">🐾</div><h2>Order ' + esc(o.orderId) + " saved!</h2>" +
    '<p style="font-size:19px">Total to pay: <b>' + aed(o.total) + "</b></p>" +
    "<p>Thank you! Your order #" + esc(o.orderId) + " is logged. Complete payment on Ziina now. Once paid, we'll confirm your order on WhatsApp and by email with your delivery update.</p>" +
    '<p style="color:#6B554B">Redirecting to Ziina…</p>' +
    '<a class="sz-btn" id="szPayNow" href="' + esc(url) + '">Tap to Pay ' + aed(o.total) + ' on Ziina</a>');
}
function showProblem(o, d) {
  const el = showDone('<div class="sz-paw">🐾</div><h2>We couldn\'t save your order automatically</h2>' +
    "<p>Please send us your order on WhatsApp instead and we'll confirm it right away.</p>" +
    '<a class="sz-alt" target="_blank" rel="noopener" href="https://wa.me/' + WHATSAPP_PHONE + "?text=" + encodeURIComponent(waText(o.orderId, d)) + '">Send this order on WhatsApp</a>' +
    '<a class="sz-btn" href="' + esc(ziinaUrl(o.total)) + '">Pay ' + aed(o.total) + ' on Ziina anyway</a>' +
    '<button type="button" class="sz-alt" id="szBack">Back to checkout</button>');
  $("#szBack", el).addEventListener("click", hideDone);
}

let paying = false;
async function pay() {
  if (paying) return;                                   // double-tap guard
  const d = validate(); if (!d) return;
  const btn = $("#szPay");
  const o = buildPayload(d, newOrderId());
  paying = true; btn.disabled = true; const label = btn.innerHTML; btn.textContent = "Saving your order…";
  try {
    if (o.website) throw new Error("spam");
    const r = await postBackend(o);
    if (r.orderId) o.orderId = r.orderId;
    const url = ziinaUrl(o.total);
    ls.set(PENDING_KEY, JSON.stringify({ orderId: o.orderId, total: o.total, at: Date.now() }));
    showSaved(o, url);
    setTimeout(() => { window.location.href = url; }, REDIRECT_MS);   // same-tab redirect: never blocked by popup blockers
  } catch (e) {
    showProblem(o, d);
  } finally {
    paying = false; btn.disabled = false; btn.innerHTML = label; renderSummary();
  }
}

/* returning from Ziina with the browser Back button: show the saved order instead of a blank confirmation */
function checkReturn() {
  let p = null; try { p = JSON.parse(ls.get(PENDING_KEY) || "null"); } catch (e) {}
  if (p && !(Date.now() - p.at < 6 * 3600 * 1000)) { ls.del(PENDING_KEY); p = null; }   // not kept on the device for more than 6 hours
  if (!p) return;
  const nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
  if (!nav || nav.type !== "back_forward") return;
  const el = showDone('<div class="sz-paw">🐾</div><h2>Order ' + esc(p.orderId) + "</h2>" +
    '<p style="font-size:19px">Total to pay: <b>' + aed(p.total) + "</b></p>" +
    "<p>If you already paid on Ziina, thank you! We'll confirm your order on WhatsApp. If not, you can finish payment below.</p>" +
    '<a class="sz-btn" href="' + esc(ziinaUrl(p.total)) + '">Pay ' + aed(p.total) + ' on Ziina</a>' +
    '<button type="button" class="sz-alt" id="szBackDesign">Back to my design</button>');
  $("#szBackDesign", el).addEventListener("click", hideDone);
}

/* ------------------------------------------------------------------ open / close */
let lastFocus = null;
function openModal() {
  if (!modal) return;
  lastFocus = document.activeElement;
  const sheet = $("#sheet"); if (sheet && !sheet.hidden) { const c = $("#sheetClose"); if (c) c.click(); }
  renderSummary(); restoreDetails();
  modal.hidden = false; document.documentElement.classList.add("sz-lock");
  const body = $(".sz-body", modal); if (body) body.scrollTop = 0;
  const box = $(".sz-modal", modal); if (box) try { box.focus({ preventScroll: true }); } catch (e) {}
}
function closeModal() {
  if (!modal || paying) return;
  modal.hidden = true; document.documentElement.classList.remove("sz-lock");
  if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
}

/* embedded in the shop: keep the bag handoff */
function handoff() {
  const item = designItem();
  if (!item) return;
  window.parent.postMessage({ type: "PAWSTEL_ADD_TO_BAG", item }, "*");
  window.parent.postMessage({ type: "PAWSTEL_OPEN_CHECKOUT" }, "*");
}

/* ------------------------------------------------------------------ WhatsApp double-tap guard (never logs an order) */
function guardWhatsApp() {
  let last = 0;
  const ok = () => { const n = Date.now(); if (n - last < 3000) return false; last = n; return true; };
  ["#orderBtn", "#sheetWa"].forEach(sel => {
    const el = $(sel);
    if (el) el.addEventListener("click", e => { if (!ok()) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  });
}

/* ------------------------------------------------------------------ boot */
function boot() {
  const sheetBtn = $("#sheetZiina");
  wireSheet();
  if (embedded) {
    if (sheetBtn) sheetBtn.addEventListener("click", handoff);
    guardWhatsApp();
    return;
  }
  const style = document.createElement("style"); style.id = "szStyles"; style.textContent = CSS; document.head.append(style);
  modal = buildModal();
  holdFocus(modal);

  // sticky order bar: Pay with Ziina is the primary button, Order on WhatsApp stays secondary
  const barIn = $(".bar-in"), orderBtn = $("#orderBtn");
  if (barIn && orderBtn) {
    barIn.classList.add("sz-bar");
    const b = document.createElement("button");
    b.type = "button"; b.id = "barZiina"; b.className = "sz-btn sz-pay";
    b.innerHTML = 'Pay with Ziina · <span class="sz-pay-amt"></span>';
    barIn.insertBefore(b, orderBtn);
    b.addEventListener("click", openModal);
  }
  // order summary card
  const summary = $(".card.summary");
  if (summary) {
    const b = document.createElement("button");
    b.type = "button"; b.id = "summaryZiina"; b.className = "sz-btn sz-summary-pay";
    b.innerHTML = 'Pay with Ziina · <span class="sz-pay-amt"></span>';
    const share = $("#shareBtn", summary);
    summary.insertBefore(b, share || null);
    b.addEventListener("click", openModal);
    const n = document.createElement("p"); n.className = "sz-note";
    n.textContent = "Pay securely on Ziina: add your delivery details here, then pay the exact total.";
    b.after(n);
  }
  // order sheet button: open the checkout here instead of sending people to the shop bag
  if (sheetBtn) {
    sheetBtn.classList.add("sz-sheet");
    sheetBtn.addEventListener("click", openModal);
    const note = $("#ziinaNote"); if (note) note.textContent = "Opens checkout here: add your delivery details, then pay the exact total on Ziina.";
  }

  $("#szClose").addEventListener("click", closeModal);
  modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !modal.hidden) closeModal(); });
  $("#szPromoApply").addEventListener("click", () => applyPromo($("#szPromo").value));
  $("#szPromo").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); applyPromo($("#szPromo").value); } });
  $("#szPay").addEventListener("click", pay);
  let waBusy = 0;
  $("#szWa").addEventListener("click", () => {
    if (waBusy && Date.now() - waBusy < 4000) return;       // double-tap guard; WhatsApp never logs an order
    waBusy = Date.now();
    const d = readDetails();
    const url = "https://wa.me/" + WHATSAPP_PHONE + "?text=" + encodeURIComponent(waText("", d.name ? d : null));
    let w = null; try { w = window.open(url, "_blank"); } catch (e) { w = null; }
    if (w) { try { w.opener = null; } catch (e) {} } else location.href = url;
  });
  $$(".sz-f input, .sz-f select, .sz-f textarea", modal).forEach(el => el.addEventListener("input", () => el.classList.remove("invalid")));

  if (window.Pawstel && window.Pawstel.subscribe) window.Pawstel.subscribe(() => { renderButtons(); if (modal && !modal.hidden) renderSummary(); });
  // the studio's own sheet code writes "Pay AED x with Ziina" when the sheet opens: keep our "Pay with Ziina · AED x" label
  if (sheetBtn) new MutationObserver(() => {
    const want = "Pay with Ziina · " + aed((priceNow() || { grand: 0 }).grand);
    if (!sheetBtn.hidden && sheetBtn.textContent !== want) sheetBtn.textContent = want;
  }).observe(sheetBtn, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
  renderButtons();
  guardWhatsApp();
  checkReturn();

  window.PawstelStudioCheckout = { priceNow, ziinaUrl, open: openModal, buildPayload, get promo() { return promo; } };
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
