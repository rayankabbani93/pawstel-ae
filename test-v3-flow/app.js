/* Pawstel v3 pastel retro storefront (test preview). Static, zero build step. */
(() => {
"use strict";

/* ------------------------------------------------------------------ config */
const WHATSAPP_PHONE = "971543444881";
const WHATSAPP_FALLBACK = "https://wa.me/message/GEXG6PBFNRE2K1";
const ZIINA_URL = "";            // Paste the Ziina payment link here to show a "Pay Now with Ziina" button in the cart.
const LETTER_PRICE = 5;          // AED per letter charm, never discounted
const MAX_LETTERS = 10;
const STORE_KEY = "pawstel.cart.v3";
const PREFS_KEY = "pawstel.delivery.v3";

/* ------------------------------------------------------------------ helpers */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const nf = new Intl.NumberFormat("en-AE", { maximumFractionDigits: 2 });
const aed = n => "AED " + nf.format(n);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const icon = id => `<svg class="ic" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const cleanName = s => String(s || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, MAX_LETTERS);
const clip = (s, n) => String(s == null ? "" : s).replace(/[\u2014\u2013]/g, "-").replace(/\s+/g, " ").trim().slice(0, n);
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

/* ------------------------------------------------------------------ colours (real product colours, from the v2 catalogue) */
const HEX = {
  "Lilac Dream": "#B39CCB", "Sunshine Yellow": "#EEC632", "Cornflower Blue": "#8A93D2",
  "Pastel Green": "#BCE3CF", "Light Blue": "#B5D9F3", "Baby Blue": "#B5D9F3",
  "Lilac": "#B39CCB", "Butter Yellow": "#F6E299", "Blush Pink": "#E5A7B6"
};
const LETTER_COLOURS = ["Rainbow mix", "Lilac", "Baby Blue", "Butter Yellow", "Blush Pink"];
const RAINBOW = ["#E5A7B6", "#F6E299", "#B5D9F3", "#B39CCB"];
const letterHex = (c, i) => c === "Rainbow mix" ? RAINBOW[i % RAINBOW.length] : (HEX[c] || RAINBOW[0]);
const swatchStyle = c => c === "Rainbow mix"
  ? "background:conic-gradient(#E5A7B6 0 25%,#F6E299 0 50%,#B5D9F3 0 75%,#B39CCB 0)"
  : `background:${HEX[c] || "#E3D9FB"}`;
const FONTS = [
  { id: "Bubble", css: "'Fredoka', sans-serif", weight: 700 },
  { id: "Soft", css: "'Baloo 2', sans-serif", weight: 800 },
  { id: "Chunky", css: "'Lilita One', sans-serif", weight: 400 }
];
const fontOf = id => FONTS.find(f => f.id === id) || FONTS[0];

/* Verified colour photos: clicking a swatch shows the matching photo. */
const COLOUR_PHOTOS = {
  collar:  { "Lilac Dream": "assets/colors/collar-lilac.jpg",  "Sunshine Yellow": "assets/colors/collar-yellow.jpg",  "Cornflower Blue": "assets/colors/collar-blue.jpg" },
  harness: { "Lilac Dream": "assets/colors/harness-lilac.jpg", "Sunshine Yellow": "assets/colors/harness-yellow.jpg", "Cornflower Blue": "assets/colors/harness-blue.jpg" },
  leash:   { "Lilac Dream": "assets/colors/leash-lilac.jpg",   "Sunshine Yellow": "assets/colors/leash-yellow.jpg",   "Cornflower Blue": "assets/colors/leash-blue.jpg" }
};

/* ------------------------------------------------------------------ catalogue (facts and prices from the v2 site) */
const S5 = ["XS", "S", "M", "L", "XL"], S4 = ["XS", "S", "M", "L"], S3 = ["XS", "S/M", "L/XL"];
const CLASSIC = { "Lilac Dream": S4, "Sunshine Yellow": S4, "Cornflower Blue": S5 };   // XL is made in Cornflower Blue
const ALL5 = { "Lilac Dream": S5, "Sunshine Yellow": S5, "Cornflower Blue": S5 };
const P = "assets/products/";

const PRODUCTS = [
  { id: "classic-collars", name: "Classic Collar", full: "Classic Collars", price: 105, kind: "collar", tag: "Bestseller",
    images: [P + "classic-collars-1.jpg", P + "classic-collars-2.jpg"],
    alt: "Three Pawstel collars in yellow, lilac and blue covered in water droplets",
    blurb: "Waterproof silicone-coated collar with a strong nylon core. Add their name in letter charms.",
    variants: CLASSIC, letters: true, catNote: true },
  { id: "classic-leashes", name: "Classic Leash", full: "Classic Leashes", price: 79, kind: "leash", tag: "Bestseller",
    images: [P + "classic-leashes-1.jpg", P + "classic-leashes-2.jpg"],
    alt: "Three Pawstel leashes hanging in yellow, lilac and blue",
    blurb: "Waterproof silicone-coated leash that rinses clean after the beach or pool.",
    variants: ALL5, letters: true, catNote: true },
  { id: "classic-dog-harness", name: "Classic Harness", full: "Classic Dog Harness", price: 130, kind: "harness", tag: "Bestseller",
    images: [P + "classic-dog-harness-1.jpg", P + "classic-dog-harness-2.jpg"],
    alt: "A white dog wearing a lilac Pawstel harness",
    blurb: "Waterproof silicone-coated harness with a strong nylon core.",
    variants: CLASSIC, catNote: true },
  { id: "pawstel-trio-offer", name: "Pawstel Trio Offer", full: "Pawstel Trio Offer", price: 290, was: 314, tag: "Bundle",
    images: [P + "pawstel-trio-offer-1.jpg", P + "pawstel-trio-offer-2.jpg"],
    photos: { "Sunshine Yellow": P + "pawstel-trio-offer-1.jpg", "Cornflower Blue": P + "pawstel-trio-offer-2.jpg", "Lilac Dream": COLOUR_PHOTOS.harness["Lilac Dream"] },
    alt: "A dog on a striped cushion wearing a yellow collar, harness and leash",
    blurb: "The full walk set in one colour.", includes: ["Classic collar", "Classic harness", "Classic leash"],
    variants: CLASSIC, letters: true, catNote: true },
  { id: "pawstel-duo-offer", name: "Pawstel Duo Offer", full: "Pawstel Duo Offer", price: 160, was: 184, kind: "collar", tag: "Bundle",
    images: [P + "pawstel-duo-offer-1.jpg"],
    photos: { "Lilac Dream": P + "pawstel-duo-offer-1.jpg" },
    alt: "A dog on a beach rock wearing a name collar and matching lilac leash",
    blurb: "Collar and matching leash together.", includes: ["Classic collar", "Classic leash"],
    variants: CLASSIC, letters: true, catNote: true },
  { id: "pawstel-duo-bundle-charmed-collar-leash-set", name: "Charmed Duo", full: "Pawstel Duo Bundle - Charmed Collar & Leash set", price: 140, tag: "Charmed",
    images: [P + "pawstel-duo-bundle-charmed-collar-leash-set-1.jpg", P + "pawstel-duo-bundle-charmed-collar-leash-set-2.jpg"],
    photos: { "Cornflower Blue": P + "pawstel-duo-bundle-charmed-collar-leash-set-1.jpg" },
    alt: "A dog wearing a blue collar and leash decorated with cartoon charms",
    blurb: "Collar and leash dressed with cartoon charms. Made in size M, Cornflower Blue.", includes: ["Charmed collar", "Charmed leash"],
    variants: { "Cornflower Blue": ["M"] } },
  { id: "leash-holder-set-duo-offer", name: "Leash & Holder Duo", full: "Leash & Holder Set - Duo Offer", price: 129, was: 138, kind: "leash", tag: "Bundle",
    images: [P + "leash-holder-set-duo-offer-1.jpg", P + "leash-holder-set-duo-offer-2.jpg"],
    photos: { "Cornflower Blue": P + "leash-holder-set-duo-offer-1.jpg", "Lilac Dream": P + "leash-holder-set-duo-offer-2.jpg" },
    alt: "A blue leash with a blue bone-shaped poop bag holder laid flat",
    blurb: "Leash and a squishy poop bag holder.", includes: ["Classic leash", "Poop bag holder", "2 free charms"],
    variants: { "Lilac Dream": S3, "Sunshine Yellow": S3, "Cornflower Blue": S3 }, letters: true },
  { id: "pawstel-harness-duo", name: "Harness Duo", full: "Pawstel Harness Duo (Harness + Leash)", price: 195, kind: "harness", tag: "Bundle",
    images: [P + "classic-dog-harness-1.jpg", P + "classic-leashes-1.jpg"],
    alt: "A white dog wearing a lilac Pawstel harness",
    blurb: "Harness and matching leash together.", includes: ["Classic harness", "Classic leash"],
    variants: CLASSIC, letters: true },
  { id: "collar-leash-holder-set-trio-offer", name: "Collar, Leash & Holder Trio", full: "Collar, Leash & Holder set - Trio Offer", price: 209, was: 219, kind: "collar", tag: "Bundle",
    images: [P + "collar-leash-holder-set-trio-offer-1.jpg", P + "collar-leash-holder-set-trio-offer-2.jpg"],
    photos: { "Lilac Dream": P + "collar-leash-holder-set-trio-offer-1.jpg", "Sunshine Yellow": P + "collar-leash-holder-set-trio-offer-2.jpg" },
    alt: "A lilac collar and leash with a pink bone-shaped poop bag holder laid flat",
    blurb: "Collar, leash and a squishy poop bag holder.", includes: ["Classic collar", "Classic leash", "Poop bag holder", "2 free charms"],
    variants: CLASSIC, letters: true, catNote: true },
  { id: "harness-leash-holder-set-trio-offer", name: "Harness, Leash & Holder Trio", full: "Harness, Leash & Holder set - Trio Offer", price: 239, was: 254, kind: "harness", tag: "Bundle",
    images: [P + "harness-leash-holder-set-trio-offer-1.jpg", P + "harness-leash-holder-set-trio-offer-2.jpg"],
    photos: { "Sunshine Yellow": P + "harness-leash-holder-set-trio-offer-1.jpg", "Cornflower Blue": P + "harness-leash-holder-set-trio-offer-2.jpg" },
    alt: "A yellow harness and leash with a green bone-shaped poop bag holder laid flat",
    blurb: "Harness, leash and a squishy poop bag holder.", includes: ["Classic harness", "Classic leash", "Poop bag holder", "2 free charms"],
    variants: CLASSIC, letters: true },
  { id: "ultimate-pawstel-full-set-bundle-offer", name: "Ultimate Full Set", full: "Ultimate Pawstel Full Set - Bundle Offer", price: 335, was: 349, kind: "collar", tag: "Bundle",
    images: [P + "ultimate-pawstel-full-set-bundle-offer-1.jpg", P + "ultimate-pawstel-full-set-bundle-offer-2.jpg"],
    photos: { "Cornflower Blue": P + "ultimate-pawstel-full-set-bundle-offer-1.jpg", "Lilac Dream": P + "ultimate-pawstel-full-set-bundle-offer-2.jpg", "Baby Blue": P + "ultimate-pawstel-full-set-bundle-offer-1.jpg" },
    alt: "A blue collar, harness, leash and bone-shaped poop bag holder laid flat",
    blurb: "Everything for the walk, matched.", includes: ["Classic collar", "Classic harness", "Classic leash", "Poop bag holder", "2 free charms"],
    variants: { "Lilac Dream": S4, "Sunshine Yellow": S4, "Cornflower Blue": S5, "Baby Blue": S4 }, letters: true, catNote: true },
  { id: "bone-shaped-squishy-poop-bag-holders", name: "Poop Bag Holder", full: "Bone-Shaped Squishy Poop Bag Holders", price: 59, tag: "2 free charms",
    images: [P + "bone-shaped-squishy-poop-bag-holders-1.jpg", P + "bone-shaped-squishy-poop-bag-holders-2.jpg"],
    photos: { "Pastel Green": P + "bone-shaped-squishy-poop-bag-holders-2.jpg", "Light Blue": P + "bone-shaped-squishy-poop-bag-holders-1.jpg", "Lilac Dream": P + "bone-shaped-squishy-poop-bag-holders-1.jpg" },
    alt: "Bone-shaped silicone poop bag holders in blue, lilac and green decorated with cartoon charms",
    blurb: "Bone-shaped squishy silicone poop bag holder. Includes 2 free charms.", includes: ["Poop bag holder", "2 free charms"],
    colours: ["Pastel Green", "Light Blue", "Lilac Dream"] },
  { id: "personalized-pet-name", name: "Personalized Pet Name", full: "Personalized Pet Name", price: 5, unit: "per letter", tag: "Personalised",
    images: [P + "personalized-pet-name-1.jpg", P + "personalized-pet-name-2.jpg"],
    alt: "A hand holding two Pawstel collars with names in letter charms by the sea",
    blurb: "Letter charms that spell their name. AED 5 per letter, never discounted.",
    nameOnly: true, sizes: S3, sizeLabel: "Letter size (match your gear)" },
  { id: "add-on-charms-collection", name: "Add-on Charms", full: "Add-on Charms Collection", price: 3, unit: "each", tag: "Add-on",
    images: [P + "add-on-charms-collection-1.jpg", P + "add-on-charms-collection-2.jpg"],
    alt: "A smiling white cloud cartoon charm",
    blurb: "Cartoon and shape charms to add to your Pawstel gear.",
    styles: ["Checkered Heart", "Bone", "Rainbow Love", "Kawaii Cloud", "Strawberry Donut"] },
  { id: "festive-gift-box", name: "Festive Gift Box", full: "Festive Gift Box", price: 7, tag: "Gift",
    images: [P + "festive-gift-box-1.jpg"],
    alt: "A dog sniffing a festive gift box with a Pawstel collar inside",
    blurb: "Add a festive gift box to your order, with an optional message on the card.",
    giftNote: true }
];
const BY_ID = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
const BEST = ["classic-collars", "classic-leashes", "classic-dog-harness", "pawstel-trio-offer"];
const SECTIONS = {
  collars: ["classic-collars", "pawstel-duo-offer", "pawstel-duo-bundle-charmed-collar-leash-set"],
  leashes: ["classic-leashes", "leash-holder-set-duo-offer"],
  harnesses: ["classic-dog-harness", "pawstel-harness-duo"],
  accessories: ["bone-shaped-squishy-poop-bag-holders", "personalized-pet-name", "add-on-charms-collection", "festive-gift-box"],
  bundles: ["leash-holder-set-duo-offer", "collar-leash-holder-set-trio-offer", "harness-leash-holder-set-trio-offer", "ultimate-pawstel-full-set-bundle-offer",
            "pawstel-duo-offer", "pawstel-harness-duo", "pawstel-trio-offer", "pawstel-duo-bundle-charmed-collar-leash-set"]
};
const FILLERS = {
  collars: { span: 1, img: "assets/gallery/14_obi.jpg", alt: "A brown poodle on a blue cushion wearing a blue Pawstel collar with name letter charms", text: "Their name, in letter charms" },
  leashes: { span: 2, img: "assets/gallery/18_leashes.jpg", alt: "Three Pawstel leashes in yellow, lilac and blue with names in letter charms", text: "Leashes take letter charms too" },
  harnesses: { span: 2, img: "assets/gallery/19_maltese.jpg", alt: "A white Maltese wearing a blue Pawstel harness with a matching leash", text: "Harness and matching leash" }
};
const TAG_FILL = { "Bestseller": "c-butter", "Bundle": "c-sky", "Personalised": "c-lav", "Charmed": "c-blush", "2 free charms": "c-blush", "Add-on": "c-sky", "Gift": "c-blush" };

const coloursOf = p => p.variants ? Object.keys(p.variants) : (p.colours || []);
const sizesOf = p => p.variants ? [...new Set(Object.values(p.variants).flat())].sort((a, b) => S5.concat(S3).indexOf(a) - S5.concat(S3).indexOf(b)) : (p.sizes || []);
const sizeOk = (p, colour, size) => !p.variants || (p.variants[colour] || []).includes(size);
const saving = p => p.was ? p.was - p.price : 0;
const needsOptions = p => !!(p.variants || p.sizes || p.nameOnly || p.styles || p.giftNote);
const photoFor = (p, colour) => (colour && ((p.photos && p.photos[colour]) || (p.kind && COLOUR_PHOTOS[p.kind][colour]))) || p.images[0];

/* neck circumference in cm, from the Pawstel breed sizing chart */
const SIZE_INFO = { XS: [22, 27], S: [26, 32], M: [31, 40], L: [39, 55], XL: [46, 66], "S/M": [26, 40], "L/XL": [39, 66] };
const rangeText = (size, sep = "-") => SIZE_INFO[size] ? SIZE_INFO[size][0] + sep + SIZE_INFO[size][1] : "";

/* ------------------------------------------------------------------ cart state */
function sanitizeItem(raw) {
  if (!raw || typeof raw !== "object") return null;
  const price = Number(raw.price), qty = Math.round(Number(raw.qty) || 1);
  if (!isFinite(price) || price < 0 || price > 5000) return null;
  const img = typeof raw.image === "string" && /^assets\/(products|gallery|colors)\/[\w.-]+\.jpg$/.test(raw.image) ? raw.image : "assets/products/classic-collars-1.jpg";
  return {
    key: clip(raw.key || raw.id || "item", 240), id: clip(raw.id, 80), name: clip(raw.name, 90) || "Pawstel item",
    price, qty: Math.min(Math.max(qty, 1), 20), image: img,
    color: clip(raw.color, 40), size: clip(raw.size, 12), petName: clip(raw.petName, 24), letterStyle: clip(raw.letterStyle, 30), letterFont: clip(raw.letterFont, 20),
    style: clip(raw.style, 40), note: clip(raw.note, 200), letters: Math.min(Math.max(Math.round(Number(raw.letters) || 0), 0), 40),
    summaryLines: Array.isArray(raw.summaryLines) ? raw.summaryLines.slice(0, 12).map(a => clip(a, 110)).filter(Boolean) : [],
    isCustom: !!raw.isCustom
  };
}
function loadCart() {
  try { const a = JSON.parse(localStorage.getItem(STORE_KEY) || "[]"); return Array.isArray(a) ? a.map(sanitizeItem).filter(Boolean) : []; }
  catch (e) { return []; }
}
let cart = loadCart();
let prefs = (() => { try { const p = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}"); return { emirate: clip(p.emirate, 30) }; } catch (e) { return { emirate: "" }; } })();
const saveCart = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(cart)); } catch (e) { /* private mode: cart lives for this visit only */ } };
const savePrefs = () => { try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) {} };
const cartCount = () => cart.reduce((n, i) => n + i.qty, 0);
const cartTotal = () => cart.reduce((n, i) => n + i.price * i.qty, 0);

function addToCart(raw, { open = true } = {}) {
  const item = sanitizeItem(raw);
  if (!item) return;
  const found = cart.find(i => i.key === item.key);
  if (found) found.qty = Math.min(found.qty + item.qty, 20); else cart.push(item);
  saveCart(); renderCart();
  if (open) openDialog(cartDialog); else toast(`Added to cart: ${item.name}`, { label: "View Cart", fn: () => openDialog(cartDialog) });
}

/* ------------------------------------------------------------------ dialogs (native modal dialogs: focus is trapped, Esc closes) */
const cartDialog = $("#cartDialog"), popDialog = $("#popDialog"), lbDialog = $("#lbDialog");
const openers = new WeakMap();
function openDialog(d, { stack = false } = {}) {
  if (!d || d.open) return;
  if (!stack) $$("dialog[open]").forEach(o => { if (o !== d) o.close(); });
  openers.set(d, document.activeElement);
  d.showModal();
  document.documentElement.classList.add("lock");
}
function closeDialog(d) { if (d && d.open) d.close(); }
const focusables = d => $$('a[href], button:not([disabled]), input:not([disabled]), select, textarea, summary, [tabindex]:not([tabindex="-1"])', d).filter(el => el.offsetParent !== null || el === document.activeElement);
[cartDialog, popDialog, lbDialog].forEach(d => {
  d.addEventListener("close", () => {
    if (!$("dialog[open]")) document.documentElement.classList.remove("lock");
    const o = openers.get(d);
    if (o && o.isConnected && o.focus) o.focus({ preventScroll: true });
  });
  d.addEventListener("click", e => {
    if (e.target === d) return closeDialog(d);                    // backdrop
    if (e.target.closest("[data-close]")) closeDialog(d);         // close buttons and in-sheet links
  });
  d.addEventListener("keydown", e => {                            // keep Tab inside the dialog
    if (e.key !== "Tab") return;
    const f = focusables(d); if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
});
$(".lb-scroll", lbDialog).addEventListener("click", e => { if (e.target.id !== "lbImg") closeDialog(lbDialog); });
document.addEventListener("click", e => {
  if (e.target.closest("[data-open-cart]")) { e.preventDefault(); openDialog(cartDialog); }
  const lb = e.target.closest("[data-lightbox]");
  if (lb) {
    e.preventDefault();
    const img = $("#lbImg"); img.src = lb.dataset.lightbox; img.alt = lb.dataset.lightboxAlt || "";
    openDialog(lbDialog, { stack: true });
  }
});

/* ------------------------------------------------------------------ toast */
const toastEl = $("#toast"); let toastTimer;
function toast(msg, action) {
  ($$("dialog[open]").pop() || document.body).append(toastEl);
  toastEl.textContent = "";
  const s = document.createElement("span"); s.textContent = msg; toastEl.append(s);
  if (action) { const b = document.createElement("button"); b.type = "button"; b.textContent = action.label; b.addEventListener("click", () => { toastEl.classList.remove("show"); action.fn(); }); toastEl.append(b); }
  toastEl.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove("show"), action ? 5200 : 2600);
}

/* ------------------------------------------------------------------ cards */
const cardColour = {};   // product id -> colour picked on any card or in the popup
const priceHtml = p => `<p class="price"><span>${aed(p.price)}</span>${p.was ? ` <s><span class="sr">was </span>${aed(p.was)}</s>` : ""}${p.unit ? ` <small>${esc(p.unit)}</small>` : ""}</p>`;
const swatchesHtml = (p, big) => {
  const colours = coloursOf(p), picked = cardColour[p.id];
  return colours.length ? `<div class="swatches" role="group" aria-label="Colour for ${esc(p.name)}">${colours.map(c =>
    `<button type="button" class="sw${big ? " sw-lg" : ""}" data-colour="${esc(c)}" aria-pressed="${picked === c}" aria-label="${esc(c)}" title="${esc(c)}"><i style="${swatchStyle(c)}"></i></button>`).join("")}</div>` : `<div class="swatches"></div>`;
};
const buyLabel = p => p.nameOnly ? "Spell a Name" : "Buy";

function bestCardHtml(p, i) {
  const fill = ["c-sky", "c-butter", "c-lav", "c-blush"][i % 4];
  return `<article class="bcard ${fill}" data-id="${p.id}">
    <div class="bcard-top">
      <div><h3><button type="button" data-pop="${p.id}">${esc(p.name)}</button></h3>${priceHtml(p)}</div>
      <button type="button" class="plus" data-add="${p.id}" aria-label="Quick add: ${esc(p.name)}">${icon("plus")}</button>
    </div>
    <button type="button" class="bcard-media" data-pop="${p.id}" aria-label="View ${esc(p.name)}">
      <img data-main src="${photoFor(p, cardColour[p.id])}" alt="${esc(p.alt)}" width="800" height="800" decoding="async">
    </button>
    ${swatchesHtml(p)}
  </article>`;
}
function cardHtml(p) {
  const note = p.includes ? p.includes.filter(x => !/free charms/.test(x)).join(" + ") : "";
  return `<article class="pcard" data-id="${p.id}">
    ${p.tag ? `<span class="tag ${TAG_FILL[p.tag] || "c-butter"}">${esc(p.tag)}</span>` : ""}
    <button type="button" class="pcard-media" data-pop="${p.id}" aria-label="View ${esc(p.name)}">
      <svg class="deco m-cloud-a" aria-hidden="true"><use href="#s-cloud"/></svg>
      <svg class="deco m-cloud-b" aria-hidden="true"><use href="#s-cloud"/></svg>
      <svg class="deco m-spark-b" aria-hidden="true"><use href="#s-sparkle"/></svg>
      <span class="pcard-photo"><img data-main src="${photoFor(p, cardColour[p.id])}" alt="${esc(p.alt)}" width="800" height="900" loading="lazy" decoding="async"></span>
      <svg class="deco m-spark" aria-hidden="true"><use href="#s-sparkle"/></svg>
    </button>
    <div class="pcard-body">
      <h4><button type="button" data-pop="${p.id}">${esc(p.name)}</button></h4>
      ${priceHtml(p)}
      ${note ? `<p class="pcard-note">${esc(note)}</p>` : ""}
      ${swatchesHtml(p)}
      <div class="pcard-actions">
        <button type="button" class="btn btn-white btn-sm" data-pop="${p.id}">Read More</button>
        <button type="button" class="btn btn-blue btn-sm" data-add="${p.id}" aria-label="${esc(buyLabel(p))}: ${esc(p.name)}">${esc(buyLabel(p))}</button>
      </div>
    </div>
  </article>`;
}
function renderShop() {
  $("#bestGrid").innerHTML = BEST.map((id, i) => bestCardHtml(BY_ID[id], i)).join("");
  $$(".cat-row").forEach(row => {
    const key = row.dataset.cat, f = FILLERS[key];
    row.innerHTML = SECTIONS[key].map(id => cardHtml(BY_ID[id])).join("") +
      (f ? `<figure class="filler filler-${f.span}"><img src="${f.img}" alt="${esc(f.alt)}" width="1050" height="1400" loading="lazy" decoding="async"><p>${esc(f.text)}</p></figure>` : "");
  });
}
/* one colour choice per product, mirrored on every card that shows it */
function setCardColour(id, colour) {
  const p = BY_ID[id]; cardColour[id] = colour;
  $$(`[data-id="${id}"]`).forEach(card => {
    $$(".sw", card).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.colour === colour)));
    const img = $("[data-main]", card), src = photoFor(p, colour);
    if (img && img.getAttribute("src") !== src) img.src = src;
  });
}
function quickAdd(id) {
  const p = BY_ID[id];
  if (needsOptions(p)) return openPopup(id);                       // a size, name, style or message is needed first
  const colour = cardColour[p.id] || coloursOf(p)[0] || "";
  addToCart({ key: p.id + "|" + colour, id: p.id, name: p.full, price: p.price, qty: 1, image: photoFor(p, colour), color: colour }, { open: false });
}
$("#main").addEventListener("click", e => {
  const sw = e.target.closest(".bcard .sw, .pcard .sw");
  if (sw) return setCardColour(sw.closest("[data-id]").dataset.id, sw.dataset.colour);
  const pop = e.target.closest("[data-pop]");
  if (pop) return openPopup(pop.dataset.pop);
  const add = e.target.closest("[data-add]");
  if (add) quickAdd(add.dataset.add);
});

/* ------------------------------------------------------------------ live 2D collar preview (popup and studio fallback) */
function collar2dHtml({ name, band, letterColour, font, ghost = "MOCHI" }) {
  const shown = name || ghost, f = fontOf(font);
  return `<div class="c2d" role="img" aria-label="Collar preview${name ? " with the name " + esc(name) : ""}" style="--band:${band}">
    <div class="c2d-band">
      <span class="c2d-ring"></span><span class="c2d-stud"></span>
      <span class="c2d-letters${name ? "" : " ghost"}" style="--n:${Math.max(shown.length, 4)};font-family:${f.css};font-weight:${f.weight}">${[...shown].map((ch, i) => `<span style="--c:${letterHex(letterColour, i)}">${ch}</span>`).join("")}</span>
      <span class="c2d-buckle"></span>
    </div>
  </div>`;
}
const fontPills = (picked, attr) => FONTS.map(f => `<button type="button" class="pill" ${attr}="${f.id}" aria-pressed="${f.id === picked}" style="font-family:${f.css};font-weight:${f.weight}">${f.id}</button>`).join("");
const letterPills = (picked, attr) => LETTER_COLOURS.map(c => `<button type="button" class="pill pill-row" ${attr}="${esc(c)}" aria-pressed="${c === picked}"><i style="${swatchStyle(c)}"></i>${esc(c)}</button>`).join("");

/* ------------------------------------------------------------------ product popup */
const popBody = $("#popBody");
let pv = null;   // { p, colour, size, name, letterColour, font, style, note, qty, img, tried }

function galleryOf(p, colour) {
  const list = [];
  const cp = colour && photoFor(p, colour);
  if (cp) list.push(cp);
  p.images.forEach(src => { if (!list.includes(src)) list.push(src); });
  return list.slice(0, 4);
}
function openPopup(id) {
  const p = BY_ID[id]; if (!p) return;
  const colours = coloursOf(p), picked = cardColour[id];
  pv = { p, colour: picked || colours.find(c => photoFor(p, c) === p.images[0]) || colours[0] || "", size: "", name: "", letterColour: LETTER_COLOURS[0], font: FONTS[0].id, style: p.styles ? p.styles[0] : "", note: "", qty: 1, tried: false };
  pv.img = picked ? photoFor(p, picked) : p.images[0];
  const sizes = sizesOf(p);
  if (sizes.length === 1) pv.size = sizes[0];
  renderPopup();
  openDialog(popDialog);
  popBody.scrollTop = 0;
}
const pvLetters = () => pv.name.length;
const pvUnit = () => pv.p.nameOnly ? LETTER_PRICE * pvLetters() : pv.p.price + (pv.p.letters ? LETTER_PRICE * pvLetters() : 0);

function renderPopup() {
  const p = pv.p, colours = coloursOf(p), sizes = sizesOf(p), showName = p.letters || p.nameOnly;
  popBody.innerHTML = `
    <button class="icon-btn pop-close" type="button" data-close aria-label="Close product details">${icon("close")}</button>
    <div class="pop-media">
      <svg class="deco deco-spark" aria-hidden="true"><use href="#s-sparkle"/></svg>
      <svg class="deco deco-cloud" aria-hidden="true"><use href="#s-cloud"/></svg>
      <div class="halo" id="popHalo"></div>
    </div>
    <div class="pop-info">
      <h2 id="popName">${esc(p.name)}</h2>
      <p class="price"><span>${aed(p.price)}</span>${p.was ? ` <s><span class="sr">was </span>${aed(p.was)}</s> <em class="save">Save ${aed(saving(p))}</em>` : ""}${p.unit ? ` <small>${esc(p.unit)}</small>` : ""}</p>
      <p class="pop-blurb">${esc(p.blurb)}</p>
      ${p.includes ? `<ul class="pop-includes">${p.includes.map(x => `<li>${icon("check")}${esc(x)}</li>`).join("")}</ul>` : ""}

      ${colours.length ? `<fieldset class="opt"><legend>Colour <b id="popColourName">${esc(pv.colour)}</b></legend>
        <div class="opt-row">${colours.map(c => `<button type="button" class="sw sw-lg" data-colour="${esc(c)}" aria-pressed="${c === pv.colour}" aria-label="${esc(c)}" title="${esc(c)}"><i style="${swatchStyle(c)}"></i></button>`).join("")}</div></fieldset>` : ""}

      ${sizes.length ? `<fieldset class="opt"><legend>${esc(p.sizeLabel || "Size")} <b>neck in cm</b>
        <button type="button" class="text-link" data-lightbox="assets/brand/size-guide-chart.jpg" data-lightbox-alt="Pawstel dog breed sizing chart, sizes XS to XL">${icon("ruler")}Size Chart</button></legend>
        <div class="opt-row">${sizes.map(s => `<button type="button" class="pill" data-size="${s}" aria-pressed="${s === pv.size}" aria-label="${s}, neck ${rangeText(s, " to ")} cm">${s}<small>${rangeText(s)} cm</small></button>`).join("")}</div>
        <p class="opt-help" id="popSizeHelp"></p></fieldset>` : ""}

      ${showName ? `<section class="c2d-box" aria-labelledby="popPrevTitle">
        <h3 id="popPrevTitle">Live Collar Preview <b>AED ${LETTER_PRICE} per letter</b></h3>
        <div id="popPreview"></div>
        <div class="opt">
          <label for="popPetName">${p.nameOnly ? "Pet name" : "Add their name (optional)"}</label>
          <div class="name-row">
            <input id="popPetName" name="pet-name" type="text" maxlength="${MAX_LETTERS}" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="MOCHI…" value="${esc(pv.name)}">
            <span class="name-count" id="popNameCount">0/${MAX_LETTERS}</span>
          </div>
        </div>
        <fieldset class="opt"><legend>Letter font</legend><div class="opt-row">${fontPills(pv.font, "data-font")}</div></fieldset>
        <fieldset class="opt"><legend>Letter colour</legend><div class="opt-row">${letterPills(pv.letterColour, "data-lc")}</div></fieldset>
        <p class="c2d-total"><small id="popLetterMath"></small><span id="popLetterTotal"></span></p>
      </section>` : ""}

      ${p.styles ? `<fieldset class="opt"><legend>Charm style</legend>
        <div class="opt-row">${p.styles.map(s => `<button type="button" class="pill" data-style="${esc(s)}" aria-pressed="${s === pv.style}">${esc(s)}</button>`).join("")}</div></fieldset>` : ""}

      ${p.giftNote ? `<div class="opt"><label for="popGift">Message on the card (optional)</label>
        <textarea id="popGift" name="gift-message" rows="2" maxlength="160" autocomplete="off" placeholder="Happy birthday, Mochi"></textarea></div>` : ""}

      <p class="pop-error" id="popError" role="alert" hidden></p>
      <div class="pop-foot">
        <div class="pop-buy">
          <div class="qty" role="group" aria-label="Quantity">
            <button type="button" data-qty="-1" aria-label="Decrease quantity">${icon("minus")}</button>
            <output id="popQty" aria-live="polite">${pv.qty}</output>
            <button type="button" data-qty="1" aria-label="Increase quantity">${icon("plus")}</button>
          </div>
          <button type="button" class="btn btn-blue btn-lg" id="popAdd">Add to Cart <span id="popTotal"></span></button>
        </div>
        <p class="pop-ship">${icon("truck")}Free UAE delivery in 3 to 5 business days</p>
      </div>
    </div>`;
  const nameInput = $("#popPetName", popBody);
  if (nameInput) nameInput.addEventListener("input", () => {
    const v = cleanName(nameInput.value); if (v !== nameInput.value) nameInput.value = v;
    pv.name = v; updatePopup();
  });
  const gift = $("#popGift", popBody);
  if (gift) gift.addEventListener("input", () => { pv.note = gift.value; });
  $("#popAdd", popBody).addEventListener("click", submitPopup);
  updatePopup();
}

function updatePopup() {
  const p = pv.p, n = pvLetters(), total = pvUnit() * pv.qty;
  if (p.variants && pv.size && !sizeOk(p, pv.colour, pv.size)) pv.size = "";
  /* halo gallery */
  const gal = galleryOf(p, pv.colour);
  if (!gal.includes(pv.img)) pv.img = gal[0];
  $("#popHalo", popBody).innerHTML = `<div class="halo-main"><img src="${pv.img}" alt="${esc(p.alt)}" width="800" height="800"></div>` +
    (gal.length > 1 ? gal.map((src, i) => `<button type="button" class="halo-thumb" data-img="${src}" aria-pressed="${src === pv.img}" aria-label="Photo ${i + 1} of ${gal.length}"><img src="${src}" alt="" width="120" height="120"></button>`).join("") : "");
  $$(".sw", popBody).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.colour === pv.colour)));
  const cn = $("#popColourName", popBody); if (cn) cn.textContent = pv.colour;
  $$("[data-size]", popBody).forEach(b => { b.disabled = !sizeOk(p, pv.colour, b.dataset.size); b.setAttribute("aria-pressed", String(b.dataset.size === pv.size)); });
  $$("[data-style]", popBody).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.style === pv.style)));
  $$("[data-lc]", popBody).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.lc === pv.letterColour)));
  $$("[data-font]", popBody).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.font === pv.font)));
  const sh = $("#popSizeHelp", popBody);
  if (sh) {
    const bits = [];
    if (p.variants) {
      const missing = sizesOf(p).filter(s => !sizeOk(p, pv.colour, s));
      if (missing.length) {
        const where = Object.keys(p.variants).filter(c => missing.every(s => p.variants[c].includes(s)));
        bits.push(`${missing.join(", ")} comes in ${where.join(" and ")} only.`);
      }
    }
    if (p.catNote) bits.push("XS also fits cats.");
    sh.textContent = bits.join(" ");
  }
  const prev = $("#popPreview", popBody);
  if (prev) {
    prev.innerHTML = collar2dHtml({ name: pv.name, band: HEX[pv.colour] || HEX["Cornflower Blue"], letterColour: pv.letterColour, font: pv.font });
    $("#popNameCount", popBody).textContent = `${n}/${MAX_LETTERS}`;
    $("#popLetterMath", popBody).textContent = n
      ? (p.nameOnly ? `${plural(n, "letter")} x AED ${LETTER_PRICE}` : `${aed(p.price)} + ${plural(n, "letter")} x AED ${LETTER_PRICE}`)
      : "Letters A to Z, up to 10. Never discounted.";
    $("#popLetterTotal", popBody).textContent = n || !p.nameOnly ? aed(pvUnit()) : "";
  }
  $("#popQty", popBody).textContent = pv.qty;
  $("#popTotal", popBody).textContent = total ? aed(total) : "";
  if (pv.tried) validatePopup();
}
function validatePopup() {
  const p = pv.p, err = $("#popError", popBody); let msg = "", focus = null;
  if (sizesOf(p).length && !pv.size) { msg = "Choose a size to continue."; focus = $("[data-size]:not([disabled])", popBody); }
  else if (p.nameOnly && !pvLetters()) { msg = "Type the name you want in letter charms."; focus = $("#popPetName", popBody); }
  err.textContent = msg; err.hidden = !msg;
  return { ok: !msg, focus };
}
function submitPopup() {
  pv.tried = true;
  const v = validatePopup();
  if (!v.ok) { if (v.focus) v.focus.focus(); return; }
  const p = pv.p, n = pvLetters(), hasName = (p.letters || p.nameOnly) && n > 0;
  const item = {
    id: p.id, name: p.full, price: pvUnit(), qty: pv.qty, image: photoFor(p, pv.colour),
    color: pv.colour, size: pv.size, style: pv.style, note: pv.note,
    petName: hasName ? pv.name : "", letterStyle: hasName ? pv.letterColour : "", letterFont: hasName ? pv.font : "", letters: hasName ? n : 0
  };
  item.key = [p.id, item.color, item.size, item.style, item.petName, item.letterStyle, item.letterFont, item.note].join("|");
  closeDialog(popDialog);
  addToCart(item);
}
popBody.addEventListener("click", e => {
  if (!pv) return;
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.colour) { pv.colour = b.dataset.colour; pv.img = photoFor(pv.p, pv.colour); setCardColour(pv.p.id, pv.colour); }
  else if (b.dataset.size) pv.size = b.dataset.size;
  else if (b.dataset.style) pv.style = b.dataset.style;
  else if (b.dataset.lc) pv.letterColour = b.dataset.lc;
  else if (b.dataset.font) pv.font = b.dataset.font;
  else if (b.dataset.img) pv.img = b.dataset.img;
  else if (b.dataset.qty) pv.qty = Math.min(Math.max(pv.qty + Number(b.dataset.qty), 1), 20);
  else return;
  const keep = b.dataset.img ? `[data-img="${b.dataset.img}"]` : null;
  updatePopup();
  if (keep) { const again = $(keep, popBody); if (again) again.focus(); }
});

/* ------------------------------------------------------------------ cart drawer */
const cartItems = $("#cartItems");
function lineDetails(i) {
  const out = [];
  if (i.color) out.push("Colour: " + i.color);
  if (i.size) out.push("Size: " + i.size);
  if (i.style) out.push("Style: " + i.style);
  if (i.petName) out.push(`Pet name: ${i.petName}` + (i.letterStyle ? ` (${i.letterStyle} letters${i.letterFont ? ", " + i.letterFont + " font" : ""})` : "") + (i.letters && !i.isCustom ? `, ${i.letters} x AED ${LETTER_PRICE}` : ""));
  if (i.note) out.push("Card message: " + i.note);
  i.summaryLines.forEach(t => out.push(t));
  return out;
}
function renderCart() {
  const count = cartCount();
  $$("[data-cart-count]").forEach(el => { el.textContent = count; el.hidden = count === 0; });
  $$("[data-open-cart]").forEach(el => el.setAttribute("aria-label", `Open cart, ${plural(count, "item")}`));
  cartItems.textContent = "";
  cart.forEach(i => {
    const li = document.createElement("li"); li.className = "line";
    li.innerHTML = `<img src="${esc(i.image)}" alt="" width="76" height="76" loading="lazy">
      <div class="line-main">
        <p class="line-name"></p>
        <ul class="line-specs"></ul>
        <div class="line-row">
          <div class="qty qty-sm" role="group" aria-label="Quantity">
            <button type="button" data-step="-1" aria-label="Decrease quantity">${icon("minus")}</button>
            <output>${i.qty}</output>
            <button type="button" data-step="1" aria-label="Increase quantity">${icon("plus")}</button>
          </div>
          <strong class="line-price">${aed(i.price * i.qty)}</strong>
        </div>
      </div>
      <button type="button" class="icon-btn line-remove" data-remove>${icon("trash")}</button>`;
    $(".line-name", li).textContent = i.name;
    $("[data-remove]", li).setAttribute("aria-label", "Remove " + i.name);
    const specs = $(".line-specs", li);
    lineDetails(i).forEach(t => { const s = document.createElement("li"); s.textContent = t; specs.append(s); });
    li.dataset.key = i.key;
    cartItems.append(li);
  });
  const empty = cart.length === 0;
  $("#cartEmpty").hidden = !empty; $("#cartDelivery").hidden = empty; $("#cartFoot").hidden = empty;
  $("#cartSubtotal").textContent = aed(cartTotal());
  $("#waCheckout").href = whatsappUrl();
}
cartItems.addEventListener("click", e => {
  const li = e.target.closest(".line"); if (!li) return;
  const idx = cart.findIndex(i => i.key === li.dataset.key); if (idx < 0) return;
  const step = e.target.closest("[data-step]");
  if (step) {
    const dir = Number(step.dataset.step);
    cart[idx].qty = Math.min(Math.max(cart[idx].qty + dir, 1), 20);
    saveCart(); renderCart();
    const again = $$(".line", cartItems)[idx]; if (again) $(`[data-step="${dir}"]`, again).focus();
    return;
  }
  if (e.target.closest("[data-remove]")) {
    const [gone] = cart.splice(idx, 1);
    saveCart(); renderCart();
    toast(`Removed ${gone.name}`, { label: "Undo", fn: () => { cart.splice(Math.min(idx, cart.length), 0, gone); saveCart(); renderCart(); } });
    ($("[data-remove]", cartItems) || $("[data-close]", cartDialog)).focus();
  }
});
const emirateSel = $("#cartEmirate");
if ([...emirateSel.options].some(o => o.text === prefs.emirate)) emirateSel.value = prefs.emirate;
emirateSel.addEventListener("change", () => { prefs.emirate = emirateSel.value; savePrefs(); $("#waCheckout").href = whatsappUrl(); });

/* ------------------------------------------------------------------ WhatsApp order */
function orderText() {
  const L = ["Hi Pawstel! I would like to place this order:", ""];
  cart.forEach((i, n) => {
    L.push(`${n + 1}. ${i.name} x${i.qty}`);
    lineDetails(i).forEach(d => L.push("   " + d));
    L.push(`   Line total: ${aed(i.price * i.qty)}`);
    L.push("");
  });
  L.push("Delivery emirate: " + (prefs.emirate || "to be confirmed"));
  L.push("Delivery: Free UAE delivery (3-5 business days)");
  L.push(`Total: ${aed(cartTotal())}`);
  return L.join("\n");
}
function whatsappUrl() {
  if (!cart.length) return WHATSAPP_FALLBACK;
  return `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(orderText())}`;
}
if (ZIINA_URL) {
  const a = document.createElement("a");
  a.className = "btn btn-butter btn-lg"; a.href = ZIINA_URL; a.target = "_blank"; a.rel = "noopener";
  a.textContent = "Pay Now with Ziina";
  $("#ziinaSlot").append(a);
}

/* ------------------------------------------------------------------ top bar: menu + live search */
const menuBtn = $("#menuBtn"), nav = $("#siteNav"), searchBtn = $("#searchBtn"), searchBox = $("#searchBox"), searchInput = $("#searchInput"), searchResults = $("#searchResults");
function setMenu(open) { nav.classList.toggle("open", open); menuBtn.setAttribute("aria-expanded", String(open)); menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu"); $("use", menuBtn).setAttribute("href", open ? "#i-close" : "#i-menu"); }
function setSearch(open) { searchBox.classList.toggle("open", open); searchBtn.setAttribute("aria-expanded", String(open)); if (open) searchInput.focus(); else hideResults(); }
menuBtn.addEventListener("click", () => { setSearch(false); setMenu(!nav.classList.contains("open")); });
searchBtn.addEventListener("click", () => { setMenu(false); setSearch(!searchBox.classList.contains("open")); });
nav.addEventListener("click", e => { if (e.target.closest("a")) setMenu(false); });

let hits = [], hitIdx = -1;
const haystack = p => (p.name + " " + p.full + " " + p.blurb + " " + (p.includes || []).join(" ") + " " + coloursOf(p).join(" ") + " " + (p.tag || "") + " " + (p.styles || []).join(" ")).toLowerCase();
function sectionOf(id) { return Object.keys(SECTIONS).find(k => SECTIONS[k].includes(id)); }
function hideResults() { searchResults.hidden = true; searchInput.setAttribute("aria-expanded", "false"); searchInput.removeAttribute("aria-activedescendant"); hitIdx = -1; }
function renderResults() {
  const q = searchInput.value.trim().toLowerCase();
  if (!q) return hideResults();
  const words = q.split(/\s+/);
  hits = PRODUCTS.filter(p => { const h = haystack(p); return words.every(w => h.includes(w)); }).slice(0, 7);
  hitIdx = hits.length ? 0 : -1;
  searchResults.innerHTML = hits.length
    ? hits.map((p, i) => `<li role="option" id="hit-${i}" data-hit="${p.id}" aria-selected="${i === hitIdx}"><img src="${p.images[0]}" alt="" width="46" height="46"><span><b>${esc(p.name)}</b><small>${aed(p.price)}${p.unit ? " " + esc(p.unit) : ""}</small></span></li>`).join("")
    : `<li class="none" role="option" aria-disabled="true">No products match. Try "collar" or "bundle".</li>`;
  searchResults.hidden = false; searchInput.setAttribute("aria-expanded", "true");
  if (hitIdx >= 0) searchInput.setAttribute("aria-activedescendant", "hit-0");
}
function markHit() {
  $$("[data-hit]", searchResults).forEach((li, i) => li.setAttribute("aria-selected", String(i === hitIdx)));
  if (hitIdx >= 0) { searchInput.setAttribute("aria-activedescendant", "hit-" + hitIdx); const el = $("#hit-" + hitIdx); if (el) el.scrollIntoView({ block: "nearest" }); }
}
function jumpTo(id) {
  const sec = sectionOf(id), card = sec && $(`#${sec} .pcard[data-id="${id}"]`);
  searchInput.value = ""; hideResults(); setSearch(false); searchInput.blur();
  if (!card) return;
  const row = card.parentElement;                                   // bring the card into view inside a horizontal row too
  if (row.scrollWidth > row.clientWidth) row.scrollLeft = card.offsetLeft - row.offsetLeft - 16;
  const flow = window.__pawstelFlow;                                // scroll flow (flow.js) owns smooth scrolling when it is running
  if (flow && flow.center) flow.center(card); else card.scrollIntoView({ block: "center", behavior: reducedMotion.matches ? "auto" : "smooth" });
  card.classList.remove("hit"); void card.offsetWidth; card.classList.add("hit");
  setTimeout(() => card.classList.remove("hit"), 3400);
}
searchInput.addEventListener("input", renderResults);
searchInput.addEventListener("focus", renderResults);
searchInput.addEventListener("keydown", e => {
  if (e.key === "ArrowDown" && hits.length) { e.preventDefault(); hitIdx = (hitIdx + 1) % hits.length; markHit(); }
  else if (e.key === "ArrowUp" && hits.length) { e.preventDefault(); hitIdx = (hitIdx - 1 + hits.length) % hits.length; markHit(); }
  else if (e.key === "Enter") { e.preventDefault(); if (hitIdx >= 0 && hits[hitIdx]) jumpTo(hits[hitIdx].id); }
  else if (e.key === "Escape") { searchInput.value = ""; hideResults(); setSearch(false); }
});
searchResults.addEventListener("mousedown", e => e.preventDefault());   // keep focus in the input while picking
searchResults.addEventListener("click", e => { const li = e.target.closest("[data-hit]"); if (li) jumpTo(li.dataset.hit); });
document.addEventListener("click", e => {
  if (!e.target.closest("#searchBox, #searchBtn")) hideResults();
  if (!e.target.closest("#siteNav, #menuBtn")) setMenu(false);
});

/* ------------------------------------------------------------------ hero video */
const video = $("#heroVideo"), vToggle = $("#heroToggle");
function setVideoUi() {
  vToggle.setAttribute("aria-label", video.paused ? "Play video" : "Pause video");
  $("use", vToggle).setAttribute("href", video.paused ? "#i-play" : "#i-pause");
}
if (reducedMotion.matches) { video.removeAttribute("autoplay"); video.pause(); }
else { const pr = video.play(); if (pr && pr.catch) pr.catch(() => {}); }
vToggle.addEventListener("click", () => { if (video.paused) { const pr = video.play(); if (pr && pr.catch) pr.catch(() => {}); } else video.pause(); });
video.addEventListener("play", setVideoUi); video.addEventListener("pause", setVideoUi);
setVideoUi();

/* ------------------------------------------------------------------ why choose us */
const CMP = [
  ["Waterproof", "Sealed, non-porous coating.", "Soaks into the weave and stays there."],
  ["Odor-Free", "Moisture and bacteria are blocked from soaking in.", "Trapped moisture brings the damp-collar smell."],
  ["Wipe-Clean", "Wipes clean with a damp cloth in seconds.", "Needs a proper wash, then time to dry."],
  ["Durability", "A high-tensile nylon core handles strong pulls.", ""],
  ["Fade Resistance", "", ""],
  ["Comfort", "A smooth matte finish glides without matting or chafing.", "A damp collar can irritate the skin underneath."],
  ["Custom Name", "Their name in letter charms, AED 5 per letter.", ""]
];
$("#cmpRows").innerHTML = CMP.map(([f, yes, no]) => `<tr>
  <th scope="row">${f}</th>
  <td><span class="mark mark-yes">${icon("check")}</span><span class="sr">Yes.</span>${yes ? `<small>${yes}</small>` : ""}</td>
  <td><span class="mark mark-no">${icon("cross")}</span><span class="sr">No.</span>${no ? `<small>${no}</small>` : ""}</td></tr>`).join("");

/* ------------------------------------------------------------------ studio (section 7) */
const HARDWARE = [                                   // preview finishes for the buckle and D-ring; no price difference
  { id: "Colour-matched", note: "" },
  { id: "Silver tone", label: "Silver tone (preview only)", note: "to be confirmed on WhatsApp" }
];
const UPSELLS = [
  { id: "leash-holder-set-duo-offer", code: "B1", adds: "Leash + poop bag holder", includesCollar: false },
  { id: "collar-leash-holder-set-trio-offer", code: "B2", adds: "Leash + poop bag holder", includesCollar: true },
  { id: "harness-leash-holder-set-trio-offer", code: "B3", adds: "Harness + leash + poop bag holder", includesCollar: false },
  { id: "ultimate-pawstel-full-set-bundle-offer", code: "B4", adds: "Harness + leash + poop bag holder", includesCollar: true }
];
const COLLAR = BY_ID["classic-collars"];
const st = { colour: "Cornflower Blue", hardware: HARDWARE[0].id, size: "M", name: "", font: FONTS[0].id, letterColour: LETTER_COLOURS[0], bundle: "" };
let studio3d = null;   // set once the Three.js scene is ready

function studioPrice() {
  const n = st.name.length, u = UPSELLS.find(x => x.id === st.bundle), b = u && BY_ID[u.id];
  const lines = [];
  if (u && u.includesCollar) lines.push({ label: `${b.name} (includes your collar)`, amount: b.price });
  else { lines.push({ label: "Custom collar", amount: COLLAR.price }); if (u) lines.push({ label: b.name, amount: b.price }); }
  if (n) lines.push({ label: `${plural(n, "letter charm")} x AED ${LETTER_PRICE}`, amount: n * LETTER_PRICE });
  return { lines, total: lines.reduce((s, l) => s + l.amount, 0) };
}
function renderStudio() {
  if (!sizeOk(COLLAR, st.colour, st.size)) st.size = "L";
  $("#stColours").innerHTML = coloursOf(COLLAR).map(c => `<button type="button" class="sw sw-lg" data-st-colour="${esc(c)}" aria-pressed="${c === st.colour}" aria-label="${esc(c)}" title="${esc(c)}"><i style="${swatchStyle(c)}"></i></button>`).join("");
  $("#stColourName").textContent = st.colour;
  $("#stHardware").innerHTML = HARDWARE.map(h => `<button type="button" class="pill" data-st-hw="${h.id}" aria-pressed="${h.id === st.hardware}">${h.label || h.id}</button>`).join("");
  const hw = HARDWARE.find(h => h.id === st.hardware);
  $("#stHardwareName").textContent = hw.note ? hw.note : "";
  $("#stSizes").innerHTML = S5.map(s => `<button type="button" class="pill" data-st-size="${s}" aria-pressed="${s === st.size}" aria-label="${s}, neck ${rangeText(s, " to ")} cm" ${sizeOk(COLLAR, st.colour, s) ? "" : "disabled"}>${s}<small>${rangeText(s)} cm</small></button>`).join("");
  $("#stSizeHelp").textContent = (st.colour !== "Cornflower Blue" ? "XL comes in Cornflower Blue only. " : "") + "XS also fits cats.";
  $("#stFonts").innerHTML = fontPills(st.font, "data-st-font");
  $("#stLetterColours").innerHTML = letterPills(st.letterColour, "data-st-lc");
  $("#stNameCount").textContent = `${st.name.length}/${MAX_LETTERS}`;
  $("#upsellGrid").innerHTML = UPSELLS.map(u => { const b = BY_ID[u.id]; return `<button type="button" class="ucard" data-st-bundle="${u.id}" aria-pressed="${st.bundle === u.id}">
      <img src="${(b.photos && b.photos[st.colour]) || b.images[0]}" alt="${esc(b.alt)}" width="800" height="600" loading="lazy">
      <span class="tick" aria-hidden="true">${icon("check")}</span>
      <span class="ucard-body"><b>${esc(b.name)}</b><small>${esc(u.adds)}</small>
      <span class="price"><span>${u.includesCollar ? "" : "+ "}${aed(b.price)}</span> <s><span class="sr">was </span>${aed(b.was)}</s></span>
      <small>${u.includesCollar ? "Replaces the collar price: your custom collar is part of the set." : "Added on top of your custom collar."}</small></span></button>`; }).join("");
  $("#upsellHelp").textContent = st.bundle === "harness-leash-holder-set-trio-offer"
    ? `Tip: the Ultimate Full Set has the same pieces and includes your collar for ${aed(BY_ID["ultimate-pawstel-full-set-bundle-offer"].price)}.` : "";
  const pr = studioPrice();
  $("#stLines").innerHTML = pr.lines.map(l => `<li>${esc(l.label)}: ${aed(l.amount)}</li>`).join("") + `<li>Free UAE delivery</li>`;
  $("#stTotal").textContent = aed(pr.total);
  if (studio3d) studio3d.update(st);
  else { const fb = $("#orbitFallback"); if (!fb.hidden) fb.innerHTML = collar2dHtml({ name: st.name, band: HEX[st.colour], letterColour: st.letterColour, font: st.font }); }
}
$("#design").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  const d = b.dataset;
  if (d.stColour) st.colour = d.stColour;
  else if (d.stHw) st.hardware = d.stHw;
  else if (d.stSize) st.size = d.stSize;
  else if (d.stFont) st.font = d.stFont;
  else if (d.stLc) st.letterColour = d.stLc;
  else if (d.stBundle) st.bundle = st.bundle === d.stBundle ? "" : d.stBundle;
  else return;
  const key = Object.keys(d).find(k => k.startsWith("st")), sel = `[data-${key.replace(/[A-Z]/g, m => "-" + m.toLowerCase())}="${d[key]}"]`;
  renderStudio();
  const again = $(sel, $("#design")); if (again && !again.disabled) again.focus();
});
const stName = $("#stName");
stName.addEventListener("input", () => { const v = cleanName(stName.value); if (v !== stName.value) stName.value = v; st.name = v; renderStudio(); });
$("#studioForm").addEventListener("submit", e => e.preventDefault());
$("#stAdd").addEventListener("click", () => {
  const pr = studioPrice(), n = st.name.length, u = UPSELLS.find(x => x.id === st.bundle), hw = HARDWARE.find(h => h.id === st.hardware);
  const lines = [`Hardware: ${hw.id}${hw.note ? " (" + hw.note + ")" : ""}`];
  if (u) lines.push(`Bundle: ${BY_ID[u.id].full} (${u.code}), matched to the collar colour and size`);
  pr.lines.forEach(l => lines.push(`${l.label}: ${aed(l.amount)}`));
  addToCart({
    key: ["custom", st.colour, st.size, st.hardware, st.name, st.font, st.letterColour, st.bundle].join("|"), id: "custom-design",
    name: n ? `Custom Collar Design: ${st.name}` : "Custom Collar Design", price: pr.total, qty: 1, image: COLOUR_PHOTOS.collar[st.colour],
    color: st.colour, size: st.size, petName: st.name, letterStyle: n ? st.letterColour : "", letterFont: n ? st.font : "", letters: n,
    summaryLines: lines, isCustom: true
  });
});

/* Three.js orbit window. Falls back to the 2D preview if WebGL or the CDN is unavailable. */
function studioFallback() {
  $("#orbitCanvas").hidden = true;
  $("#orbitFallback").hidden = false;
  $("#orbitHint").textContent = "Live preview of your collar";
  renderStudio();
}
async function initStudio3d() {
  const canvas = $("#orbitCanvas"), win = $("#orbitWindow");
  const probe = document.createElement("canvas");
  if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) return studioFallback();
  let THREE, OrbitControls, RoundedBoxGeometry, RoomEnvironment;
  try {
    [THREE, { OrbitControls }, { RoundedBoxGeometry }, { RoomEnvironment }] = await Promise.all([
      import("three"), import("three/addons/controls/OrbitControls.js"),
      import("three/addons/geometries/RoundedBoxGeometry.js"), import("three/addons/environments/RoomEnvironment.js")
    ]);
  } catch (err) { return studioFallback(); }
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (err) { return studioFallback(); }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x3B2822, 0);
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  camera.position.set(0.8, 1.05, 4.5);
  const key = new THREE.DirectionalLight(0xFFF6E8, 1.3); key.position.set(2.5, 4, 3.5); scene.add(key);
  scene.add(new THREE.HemisphereLight(0xFFFFFF, 0xF9D4F2, 0.55));

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false;
  controls.minDistance = 2.8; controls.maxDistance = 8.5; controls.minPolarAngle = 0.5; controls.maxPolarAngle = 2.1;
  controls.autoRotate = !reducedMotion.matches; controls.autoRotateSpeed = 1.1;
  controls.enableZoom = false;                                      // the wheel zooms only while the pointer is working the collar, so the page still scrolls
  canvas.addEventListener("pointerdown", () => { controls.enableZoom = true; controls.autoRotate = false; });
  canvas.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") controls.enableZoom = false; });
  canvas.addEventListener("keydown", e => {
    const step = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[e.key];
    if (!step && e.key !== "+" && e.key !== "=" && e.key !== "-") return;
    e.preventDefault(); controls.autoRotate = false;
    const off = camera.position.clone().sub(controls.target), sph = new THREE.Spherical().setFromVector3(off);
    if (step) { sph.theta += step[0]; sph.phi = Math.min(Math.max(sph.phi + step[1], controls.minPolarAngle), controls.maxPolarAngle); }
    else sph.radius = Math.min(Math.max(sph.radius * (e.key === "-" ? 1.12 : 0.89), controls.minDistance), controls.maxDistance);
    camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sph));
  });

  /* soft espresso-tinted contact shadow */
  const sc = document.createElement("canvas"); sc.width = sc.height = 256;
  const sx = sc.getContext("2d"), grad = sx.createRadialGradient(128, 128, 20, 128, 128, 128);
  grad.addColorStop(0, "rgba(59,40,34,.34)"); grad.addColorStop(1, "rgba(59,40,34,0)");
  sx.fillStyle = grad; sx.fillRect(0, 0, 256, 256);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; scene.add(shadow);

  const collar = new THREE.Group(); scene.add(collar);
  const BAND_W = 0.4, BAND_T = 0.08;
  const SCALE = { XS: 0.8, S: 0.9, M: 1, L: 1.1, XL: 1.2 };
  const glyphs = new Map();
  function glyph(ch, font) {                                        // white letter on a transparent tile; the material tints it
    const k = font.id + ch; if (glyphs.has(k)) return glyphs.get(k);
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const x = c.getContext("2d");
    x.font = `${font.weight} 190px ${font.css}`; x.textAlign = "center"; x.textBaseline = "alphabetic"; x.fillStyle = "#FFFFFF";
    const m = x.measureText(ch), asc = m.actualBoundingBoxAscent || 140, desc = m.actualBoundingBoxDescent || 0;
    x.lineJoin = "round"; x.lineWidth = 14; x.strokeStyle = "#FFFFFF";
    const y = 128 + (asc - desc) / 2;
    x.strokeText(ch, 128, y); x.fillText(ch, 128, y);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    glyphs.set(k, t); return t;
  }
  function bandGeometry(R) {                                        // rounded strap profile, revolved into a ring
    const t = BAND_T / 2, h = BAND_W / 2, r = t * 0.96, pts = [];
    const arc = (cx, cy, a0, a1) => { for (let i = 0; i <= 6; i++) { const a = a0 + (a1 - a0) * i / 6; pts.push(new THREE.Vector2(R + cx + r * Math.cos(a), cy + r * Math.sin(a))); } };
    arc(t - r, -h + r, -Math.PI / 2, 0); arc(t - r, h - r, 0, Math.PI / 2);
    arc(-t + r, h - r, Math.PI / 2, Math.PI); arc(-t + r, -h + r, Math.PI, Math.PI * 1.5);
    pts.push(pts[0].clone());
    return new THREE.LatheGeometry(pts, 120);
  }
  const place = (obj, R, angle, y = 0) => { obj.position.set(R * Math.sin(angle), y, R * Math.cos(angle)); obj.rotation.y = angle; return obj; };
  const shade = (hex, k) => new THREE.Color(hex).multiplyScalar(k);

  let fontsReady = false;
  function build(s) {
    collar.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    collar.clear();
    const R = SCALE[s.size] || 1, hex = HEX[s.colour];
    const bandMat = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.5, metalness: 0 });
    const silver = s.hardware === "Silver tone";
    const hwMat = silver ? new THREE.MeshStandardMaterial({ color: 0xEEF0F4, roughness: 0.3, metalness: 0.8 })
                         : new THREE.MeshStandardMaterial({ color: shade(hex, 0.93), roughness: 0.42, metalness: 0 });
    const hwHi = silver ? hwMat : new THREE.MeshStandardMaterial({ color: shade(hex, 1.08), roughness: 0.42, metalness: 0 });
    collar.add(new THREE.Mesh(bandGeometry(R), bandMat));
    const Ro = R + BAND_T / 2;

    /* letters: a short stack of tinted glyph tiles reads as a chunky charm */
    const ghost = !s.name, shown = s.name || "MOCHI", n = shown.length, font = fontOf(s.font);
    const size = Math.min(0.27, (1.55 * R) / Math.max(n, 1)), stepA = (size * 0.9) / Ro, tile = size * 1.5;
    [...shown].forEach((ch, i) => {
      const a = (i - (n - 1) / 2) * stepA, col = letterHex(s.letterColour, i), tex = fontsReady ? glyph(ch, font) : null;
      if (!tex) return;
      const g = new THREE.Group();
      for (let k = ghost ? 13 : 0; k < 14; k++) {
        const top = k === 13;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(tile, tile), new THREE.MeshStandardMaterial({ map: tex, color: top ? col : shade(col, 0.8), alphaTest: ghost ? 0.2 : 0.5, transparent: ghost, opacity: ghost ? 0.45 : 1, roughness: 0.55, metalness: 0 }));
        m.position.z = 0.004 + k * 0.0045; g.add(m);
      }
      collar.add(place(g, Ro, a));
    });

    /* side-release buckle */
    const buckle = new THREE.Group();
    const box = (w, h, d, r, mat, x, z) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), mat); m.position.set(x, 0, z); buckle.add(m); return m; };
    box(0.44, 0.46, 0.13, 0.045, hwMat, -0.06, 0.035);
    box(0.24, 0.42, 0.105, 0.04, hwMat, 0.27, 0.012).rotation.y = 0.26;
    box(0.11, 0.3, 0.14, 0.03, hwHi, 0.31, 0.018).rotation.y = 0.26;
    [0.17, -0.17].forEach(y => { const m = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.07, 0.15, 3, 0.025), hwHi); m.position.set(-0.02, y, 0.035); buckle.add(m); });
    buckle.scale.setScalar(1.12); collar.add(place(buckle, Ro, 1.2));

    /* D-ring on a strap loop, plus two domed studs */
    const dring = new THREE.Group();
    const loop = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.42, 0.13, 3, 0.03), hwMat); loop.position.z = 0.02; dring.add(loop);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 14, 40), hwMat); ring.position.set(0, -0.27, 0.05); ring.rotation.x = 0.35; dring.add(ring);
    collar.add(place(dring, Ro, -1.2));
    [-0.98, 0.9].forEach(a => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 18, 12), hwHi); m.scale.z = 0.5; collar.add(place(m, Ro, a)); });

    shadow.scale.setScalar(R * 3.1); shadow.position.y = -0.62;
    collar.rotation.x = 0.08;
  }
  function resize() { const w = Math.max(win.clientWidth, 10); renderer.setSize(w, w, false); }
  new ResizeObserver(resize).observe(win); resize();
  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(win);
  renderer.setAnimationLoop(() => { if (!visible) return; controls.update(); renderer.render(scene, camera); });

  studio3d = { update: s => build(s), camera, controls };
  window.__pawstelStudio = studio3d;
  build(st);
  /* letter tiles are drawn with the web fonts, so wait for them before the first glyph is made */
  const loads = FONTS.map(f => document.fonts.load(`${f.weight} 190px ${f.css}`, "ABC").catch(() => {}));
  Promise.race([Promise.all(loads), new Promise(r => setTimeout(r, 2500))]).then(() => { fontsReady = true; build(st); });
}
if ("IntersectionObserver" in window) {
  const so = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { so.disconnect(); initStudio3d(); } }, { rootMargin: "700px 0px" });
  so.observe($("#design"));
} else initStudio3d();

/* ------------------------------------------------------------------ Q & A: one answer open at a time (for browsers without <details name>) */
$$(".acc details").forEach(d => d.addEventListener("toggle", () => { if (d.open) $$(".acc details").forEach(o => { if (o !== d) o.open = false; }); }));

/* ------------------------------------------------------------------ newsletter (no backend: friendly confirmation only) */
$("#newsForm").addEventListener("submit", e => {
  e.preventDefault();
  const input = $("#newsEmail"), msg = $("#newsMsg"), v = input.value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { msg.textContent = "Please enter a valid email address, like you@example.com."; input.focus(); return; }
  msg.textContent = "Thank you! You are on the list. Give your pet a treat from us.";
  input.value = "";
});

$("#year").textContent = new Intl.DateTimeFormat("en", { year: "numeric" }).format(new Date());

/* ------------------------------------------------------------------ boot */
renderShop();
renderCart();
renderStudio();
window.addEventListener("storage", e => { if (e.key === STORE_KEY) { cart = loadCart(); renderCart(); } });
})();
