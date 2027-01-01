/* Pawstel flagship storefront (pawstel.ae) v4. Static, zero build step. Prices and bundles come from pricing.js. */
(() => {
"use strict";

/* ------------------------------------------------------------------ config */
const WHATSAPP_PHONE = "971543444881";
const WHATSAPP_FALLBACK = "https://wa.me/message/GEXG6PBFNRE2K1";
const ZIINA_URL = "";            // Paste the Ziina payment link here to show a "Pay Now with Ziina" button in the bag.
const PR = window.PawstelPricing;
const LETTER_PRICE = PR.LETTER;  // AED per letter charm, never discounted
const MAX_LETTERS = 10;          // same cap as the 3D studio
const STORE_KEY = "pawstel.bag.v4", OLD_STORE_KEY = "pawstel.bag.v1";
const PREFS_KEY = "pawstel.delivery.v1";

/* ------------------------------------------------------------------ helpers */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const nf = new Intl.NumberFormat("en-AE", { maximumFractionDigits: 2 });
const aed = n => "AED " + nf.format(n);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const icon = id => `<svg class="ic" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const cleanName = s => String(s || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, MAX_LETTERS);
const clip = (s, n) => String(s == null ? "" : s).replace(/[—–]/g, "-").replace(/\s+/g, " ").trim().slice(0, n);
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

/* ------------------------------------------------------------------ colours (matched to the real straps and letter charms) */
const HEX = {
  "Lilac Dream": "#C5B0EC", "Sunshine Yellow": "#F7D84A", "Cornflower Blue": "#7C9BEA",
  "Pastel Green": "#BCE3CF", "Light Blue": "#B5D9F3", "Baby Blue": "#A9D4F5",
  "Sky Blue": "#A9D4F5", "Lilac": "#D2C2F5", "Yellow": "#F7D84A", "Blue": "#7C9BEA",
  "Butter Yellow": "#FBE38E", "Blush Pink": "#F7B8CC", "Baby Pink": "#F7B8CC"
};
const LETTER_COLOURS = ["Rainbow mix", "Baby Blue", "Butter Yellow", "Lilac", "Baby Pink"];
const RAINBOW = ["Lilac", "Baby Blue", "Butter Yellow", "Baby Pink"];          // alternating, like the real KIVA collar
const letterHex = (c, i) => HEX[c === "Rainbow mix" ? RAINBOW[i % RAINBOW.length] : c] || HEX.Lilac;
const swatchStyle = c => c === "Rainbow mix"
  ? `background:conic-gradient(${HEX.Lilac} 0 25%,${HEX["Baby Blue"]} 0 50%,${HEX["Butter Yellow"]} 0 75%,${HEX["Blush Pink"]} 0)`
  : `background:${HEX[c] || "#E3D9FB"}`;
function shade(hex, amt) {         // amt < 0 mixes toward espresso, amt > 0 toward white
  const n = parseInt(hex.slice(1), 16), rgb = [n >> 16 & 255, n >> 8 & 255, n & 255];
  const to = amt < 0 ? [59, 40, 34] : [255, 255, 255], k = Math.abs(amt);
  return "#" + rgb.map((v, i) => Math.round(v + (to[i] - v) * k).toString(16).padStart(2, "0")).join("");
}

/* Verified colour photos: tapping a swatch on a single product shows the matching photo. */
const COLOUR_PHOTOS = {
  collar:  { "Lilac Dream": "assets/colors/collar-lilac.jpg",  "Sunshine Yellow": "assets/colors/collar-yellow.jpg",  "Cornflower Blue": "assets/colors/collar-blue.jpg" },
  harness: { "Lilac Dream": "assets/colors/harness-lilac.jpg", "Sunshine Yellow": "assets/colors/harness-yellow.jpg", "Cornflower Blue": "assets/colors/harness-blue.jpg" },
  leash:   { "Lilac Dream": "assets/colors/leash-lilac.jpg",   "Sunshine Yellow": "assets/colors/leash-yellow.jpg",   "Cornflower Blue": "assets/colors/leash-blue.jpg" }
};
/* these colour photos are the same picture as a product's second photo, so the hover falls back to the first one */
const TWINS = { "assets/colors/collar-lilac.jpg": "assets/products/classic-collars-2.jpg", "assets/colors/leash-yellow.jpg": "assets/products/classic-leashes-2.jpg" };
const DIMS = {
  "assets/colors/collar-lilac.jpg": [896, 1195], "assets/colors/collar-yellow.jpg": [896, 1195], "assets/colors/collar-blue.jpg": [896, 1195],
  "assets/colors/harness-lilac.jpg": [1080, 1080], "assets/colors/harness-yellow.jpg": [1080, 1080], "assets/colors/harness-blue.jpg": [1080, 1080],
  "assets/colors/leash-lilac.jpg": [928, 1152], "assets/colors/leash-yellow.jpg": [928, 1152], "assets/colors/leash-blue.jpg": [928, 1152]
};

/* ------------------------------------------------------------------ catalogue */
const S5 = ["XS", "S", "M", "L", "XL"], S4 = ["XS", "S", "M", "L"], S3 = ["XS", "S/M", "L/XL"];
const CLASSIC = { "Lilac Dream": S4, "Sunshine Yellow": S4, "Cornflower Blue": S5 };   // XL is made in Cornflower Blue
const ALL5 = { "Lilac Dream": S5, "Sunshine Yellow": S5, "Cornflower Blue": S5 };
const P = "assets/products/";
DIMS["assets/gallery/leashes-maxmochitedy.jpg"] = [864, 1152]; DIMS["assets/gallery/husky-full-set.jpg"] = [1024, 1024]; DIMS[P + "addon-charms-main.jpg"] = [1024, 1024]; DIMS[P + "gift-wrap-addon.jpg"] = [864, 1152];
const img2 = (slug, d1, d2) => { DIMS[P + slug + "-1.jpg"] = d1; DIMS[P + slug + "-2.jpg"] = d2; return [P + slug + "-1.jpg", P + slug + "-2.jpg"]; };
const WAS = PR.WAS_BY_PRODUCT;

const PRODUCTS = [
  { id: "classic-collars", name: "Classic Collars", full: "Classic Collar", price: PR.SINGLES.collar, kind: "collar", tag: "Bestseller", stage: "collars",
    images: img2("classic-collars", [896, 1195], [896, 1195]),
    alt: "Three Pawstel collars in yellow, lilac and blue covered in water droplets", alt2: "A lilac Pawstel collar with a colour-matched buckle",
    blurb: "Waterproof coated collar with a strong nylon core. Add their name in letter charms.",
    variants: CLASSIC, letters: true, catNote: true },
  { id: "classic-leashes", name: "Classic Leashes", full: "Classic Leash", price: PR.SINGLES.leash, kind: "leash", tag: "Bestseller", stage: "leashes",
    images: ["assets/gallery/leashes-maxmochitedy.jpg"].concat(img2("classic-leashes", [896, 1195], [928, 1152])),
    alt: "A hand holding three Pawstel leashes in yellow, lilac and blue with the names MAX, MOCHI and TEDY in letter charms", alt2: "Three Pawstel leashes hanging in yellow, lilac and blue", alt3: "A yellow Pawstel leash coiled with its metal snap hook",
    blurb: "Waterproof coated leash that rinses clean after the beach or pool.",
    variants: ALL5, letters: true },
  { id: "classic-dog-harness", name: "Classic Dog Harness", full: "Classic Dog Harness", price: PR.SINGLES.harness, kind: "harness", tag: "Bestseller", stage: "harnesses",
    images: img2("classic-dog-harness", [1200, 1200], [1200, 1200]),
    alt: "A white dog wearing a lilac Pawstel harness", alt2: "A cocker spaniel wearing a yellow Pawstel harness",
    blurb: "Waterproof coated harness with a strong nylon core.",
    variants: CLASSIC, letters: true },

  { id: "bone-shaped-squishy-poop-bag-holders", name: "Squishy Poop Bag Holder", full: "Bone-Shaped Squishy Poop Bag Holder", price: PR.SINGLES.holder, kind: "holder", tag: "2 free charms", stage: "accessories",
    images: img2("bone-shaped-squishy-poop-bag-holders", [1024, 1024], [1152, 864]),
    alt: "Bone-shaped silicone poop bag holders in blue, lilac and green decorated with cartoon charms", alt2: "A green bone-shaped poop bag holder with a mushroom and a daisy charm",
    blurb: "Bone-shaped squishy silicone poop bag holder that clips to the leash. Includes 2 free charms.", includes: ["Poop bag holder", "2 free charms"],
    colours: ["Light Blue", "Pastel Green", "Lilac Dream"] },
  { id: "personalized-pet-name", name: "Personalised Pet Name", full: "Personalised Pet Name", price: LETTER_PRICE, unit: "per letter", tag: "Personalised", stage: "accessories",
    images: img2("personalized-pet-name", [900, 1200], [1162, 912]),
    alt: "A hand holding two Pawstel collars with names in letter charms by the sea", alt2: "Three collars spelling TEDY, MAX and MOCHI in letter charms",
    blurb: "Letter charms that spell their name. AED 5 per letter, never discounted.",
    nameOnly: true, sizes: S3, sizeLabel: "Letter size (match your gear)" },
  { id: "add-on-charms-collection", name: "Add-on Charms", full: "Add-on Charms Collection", price: 3, unit: "each", tag: "Add-on", stage: "accessories",
    images: [P + "addon-charms-main.jpg", P + "add-on-charms-collection-2.jpg"],
    alt: "Five Pawstel add-on charms: a pink donut, a heart rainbow, a smiling cloud, a bone and a checkered heart", alt2: "A pink strawberry donut cartoon charm",
    blurb: "Cartoon and shape charms to add to your Pawstel gear.",
    styles: ["Checkered Heart", "Bone", "Rainbow Love", "Kawaii Cloud", "Strawberry Donut"] },
  { id: "festive-gift-box", name: "Gift Wrap Add-on", full: "Gift Wrap Add-on", price: 7, tag: "Gift", stage: "accessories",
    images: [P + "gift-wrap-addon.jpg"],
    alt: "A Pawstel gift wrapped in colorful checkered paper with a lilac satin ribbon bow",
    blurb: "Signature Pawstel gift wrap, shredded paper, and a personal gift note—ideal for every occasion.",
    giftNote: true },

  { id: "pawstel-duo-offer", name: "Pawstel Duo Offer", full: "Pawstel Duo Offer", price: 160, was: WAS["pawstel-duo-offer"], stage: "bundles",
    images: img2("pawstel-duo-offer", [896, 1195], [3024, 4032]),
    alt: "A dog on a beach rock wearing a name collar and matching lilac leash", alt2: "A fluffy dog sitting on grass wearing a blue Pawstel collar and leash",
    blurb: "Collar and matching leash together.", includes: ["Classic collar", "Classic leash"],
    variants: CLASSIC, letters: true, catNote: true },
  { id: "pawstel-duo-bundle-charmed-collar-leash-set", name: "Charmed Duo", full: "Pawstel Duo Bundle - Charmed Collar & Leash Set", price: 140, tag: "Charmed", stage: "bundles",
    images: img2("pawstel-duo-bundle-charmed-collar-leash-set", [901, 1200], [898, 1200]),
    alt: "A dog wearing a blue collar and leash decorated with cartoon charms", alt2: "A dalmatian being cuddled, wearing a collar dressed with cartoon charms",
    blurb: "Collar and leash dressed with cartoon charms. Made in size M, Cornflower Blue.", includes: ["Charmed collar", "Charmed leash"],
    variants: { "Cornflower Blue": ["M"] }, letters: true },
  { id: "pawstel-harness-duo", name: "Pawstel Harness Duo", full: "Pawstel Harness Duo (Harness + Leash)", price: 195, was: WAS["pawstel-harness-duo"], stage: "bundles",
    images: img2("pawstel-harness-duo", [1024, 1024], [1047, 1400]),
    alt: "A blue Pawstel harness and matching leash laid flat", alt2: "A white Maltese wearing a blue harness with a matching leash",
    blurb: "Harness and matching leash together.", includes: ["Classic harness", "Classic leash"],
    variants: CLASSIC, letters: true },
  { id: "leash-holder-set-duo-offer", name: "Leash & Holder Duo", full: "Leash & Holder Set - Duo Offer", price: 129, was: WAS["leash-holder-set-duo-offer"], stage: "bundles",
    images: img2("leash-holder-set-duo-offer", [1024, 1024], [1024, 1024]),
    alt: "A blue leash with a blue bone-shaped poop bag holder laid flat", alt2: "A lilac leash with a pink bone-shaped poop bag holder laid flat",
    blurb: "Leash and a squishy poop bag holder.", includes: ["Classic leash", "Poop bag holder", "2 free charms"],
    variants: { "Lilac Dream": S3, "Sunshine Yellow": S3, "Cornflower Blue": S3 }, letters: true, holderPick: true },
  { id: "collar-leash-holder-set-trio-offer", name: "Collar, Leash & Holder Trio", full: "Collar, Leash & Holder Set - Trio Offer", price: 209, was: WAS["collar-leash-holder-set-trio-offer"], stage: "bundles",
    images: img2("collar-leash-holder-set-trio-offer", [1024, 1024], [1024, 1024]),
    alt: "A lilac collar and leash with a pink bone-shaped poop bag holder laid flat", alt2: "A yellow collar and leash with a green bone-shaped poop bag holder laid flat",
    blurb: "Collar, leash and a squishy poop bag holder.", includes: ["Classic collar", "Classic leash", "Poop bag holder", "2 free charms"],
    variants: CLASSIC, letters: true, catNote: true, holderPick: true },
  { id: "harness-leash-holder-set-trio-offer", name: "Harness, Leash & Holder Trio", full: "Harness, Leash & Holder Set - Trio Offer", price: 239, was: WAS["harness-leash-holder-set-trio-offer"], stage: "bundles",
    images: img2("harness-leash-holder-set-trio-offer", [1024, 1024], [1024, 1024]),
    alt: "A yellow harness and leash with a green bone-shaped poop bag holder laid flat", alt2: "A blue harness and leash with a blue bone-shaped poop bag holder laid flat",
    blurb: "Harness, leash and a squishy poop bag holder.", includes: ["Classic harness", "Classic leash", "Poop bag holder", "2 free charms"],
    variants: CLASSIC, letters: true, holderPick: true },
  { id: "pawstel-trio-offer", name: "Pawstel Trio Offer", full: "Pawstel Trio Offer", price: 290, was: WAS["pawstel-trio-offer"], stage: "bundles",
    images: img2("pawstel-trio-offer", [900, 1200], [1043, 1200]),
    alt: "A dog on a striped cushion wearing a yellow collar, harness and leash", alt2: "A small dog on a blue court wearing a blue harness, leash and name collar",
    blurb: "The full walk set in one colour.", includes: ["Classic collar", "Classic harness", "Classic leash"],
    variants: CLASSIC, letters: true, catNote: true },
  { id: "ultimate-pawstel-full-set-bundle-offer", name: "Ultimate Full Set", full: "Ultimate Pawstel Full Set - Bundle Offer", price: 335, was: WAS["ultimate-pawstel-full-set-bundle-offer"], stage: "bundles",
    images: ["assets/gallery/husky-full-set.jpg"].concat(img2("ultimate-pawstel-full-set-bundle-offer", [1024, 1024], [1024, 1024])),
    alt: "A husky on a striped cushion wearing a yellow collar, harness and leash with MAX in letter charms and a lilac poop bag holder", alt2: "A blue collar, harness, leash and bone-shaped poop bag holder laid flat", alt3: "A lilac collar, harness, leash and pink bone-shaped poop bag holder laid flat",
    blurb: "Everything for the walk, matched.", includes: ["Classic collar", "Classic harness", "Classic leash", "Poop bag holder", "2 free charms"],
    variants: { "Lilac Dream": S4, "Sunshine Yellow": S4, "Cornflower Blue": S5 }, letters: true, catNote: true, holderPick: true }
];
const BY_ID = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
const BY_KIND = Object.fromEntries(PRODUCTS.filter(p => p.kind).map(p => [p.kind, p]));
const STAGES = ["collars", "leashes", "harnesses", "accessories", "bundles"];
const TAG_FILL = { "Bestseller": "c-butter", "Personalised": "c-lav", "Charmed": "c-blush", "2 free charms": "c-blush", "Add-on": "c-sky", "Gift": "c-blush" };

const coloursOf = p => p.variants ? Object.keys(p.variants) : (p.colours || []);
const sizesOf = p => p.variants ? [...new Set(Object.values(p.variants).flat())].sort((a, b) => S5.concat(S3).indexOf(a) - S5.concat(S3).indexOf(b)) : (p.sizes || []);
const sizeOk = (p, colour, size) => !p.variants || (p.variants[colour] || []).includes(size);
const saving = p => p.was ? p.was - p.price : 0;
const needsOptions = p => !!(p.variants || p.sizes || p.nameOnly || p.styles || p.giftNote);
const colourPhoto = (p, colour) => (p.kind && COLOUR_PHOTOS[p.kind] && COLOUR_PHOTOS[p.kind][colour]) || "";
const primaryFor = (p, colour) => colourPhoto(p, colour) || p.images[0];
const hoverFor = (p, colour) => { const a = primaryFor(p, colour); if (!p.images[1]) return p.images[0]; return TWINS[a] === p.images[1] ? p.images[0] : p.images[1]; };
const dim = src => DIMS[src] || [1000, 1000];

/* neck circumference in cm, from the Pawstel breed sizing chart */
const SIZE_INFO = { XS: [22, 27], S: [26, 32], M: [31, 40], L: [39, 55], XL: [46, 66], "S/M": [26, 40], "L/XL": [39, 66] };
const rangeText = (size, sep = "-") => SIZE_INFO[size] ? SIZE_INFO[size][0] + sep + SIZE_INFO[size][1] : "";
const GROUPED = { S: "S/M", M: "S/M", L: "L/XL", XL: "L/XL" };
const COLLAR_CHART = { key: "collar", label: "Collar Size Guide", src: "assets/brand/collar-size-guide.jpg", w: 864, h: 1231, alt: "Pawstel collar size guide and breed sizing chart. XS 22 to 27 cm, S 26 to 32 cm, M 31 to 40 cm, L 39 to 55 cm, XL 46 to 66 cm, with example breeds for each size." };
const HARNESS_CHART = { key: "harness", label: "Harness Size Chart", src: "assets/brand/harness-size-chart.jpg", w: 1024, h: 1024, alt: "Pawstel harness size chart. Neck and chest in cm: XS neck 22-30, chest 34-44; S neck 26-38, chest 43-58; M neck 32-44, chest 57-72; L neck 38-52, chest 71-88; XL neck 48-66, chest 87-108." };
const SIZE_CHART = COLLAR_CHART;

/* ------------------------------------------------------------------ bag state */
function sanitizeItem(raw) {
  if (!raw || typeof raw !== "object") return null;
  const qty = Math.round(Number(raw.qty) || 1);
  const id = clip(raw.id, 80), known = BY_ID[id];
  const kind = PR.KINDS.includes(raw.kind) ? raw.kind : (known && known.kind && !raw.isCustom3D ? known.kind : "");
  const letters = Math.min(Math.max(Math.round(Number(raw.letters) || 0), 0), 40);
  let price = Number(raw.price);
  if (kind) price = PR.SINGLES[kind] + letters * LETTER_PRICE;      // single items always carry the list price; bundles are worked out in the bag
  if (!isFinite(price) || price < 0 || price > 5000) return null;
  const img = typeof raw.image === "string" && /^assets\/(products|gallery|colors)\/[\w.-]+\.jpg$/.test(raw.image) ? raw.image : "assets/products/classic-collars-1.jpg";
  return {
    key: clip(raw.key || raw.id || "item", 240), id, kind, name: clip(raw.name, 90) || "Pawstel item",
    price, qty: Math.min(Math.max(qty, 1), 20), image: img,
    color: clip(raw.color, 40), size: clip(raw.size, 12), petName: clip(raw.petName, 24), letterStyle: clip(raw.letterStyle, 30),
    style: clip(raw.style, 40), note: clip(raw.note, 200), occasion: clip(raw.occasion, 40), letters,
    summaryLines: Array.isArray(raw.summaryLines) ? raw.summaryLines.slice(0, 12).map(a => clip(a, 110)).filter(Boolean) : [],
    from3d: !!(raw.from3d || raw.isCustom3D)
  };
}
function loadBag() {
  try {
    const raw = localStorage.getItem(STORE_KEY) || localStorage.getItem(OLD_STORE_KEY) || "[]";
    const a = JSON.parse(raw); return Array.isArray(a) ? a.map(sanitizeItem).filter(Boolean) : [];
  } catch (e) { return []; }
}
let bag = loadBag();
bag.forEach(i => { if (i.id === "festive-gift-box") { i.name = "Gift Wrap Add-on"; i.image = "assets/products/gift-wrap-addon.jpg"; } });
bag.forEach(i => { const p = BY_ID[i.id]; if (p && p.variants && i.color && !p.variants[i.color]) { i.color = Object.keys(p.variants)[0]; } });
let prefs = (() => { try { const p = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}"); return { emirate: clip(p.emirate, 30), note: clip(p.note, 300) }; } catch (e) { return { emirate: "", note: "" }; } })();
const saveBag = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(bag)); } catch (e) { /* private mode: bag lives for this visit only */ } };
const savePrefs = () => { try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) {} };
const bagCount = () => bag.reduce((n, i) => n + i.qty, 0);

/* units of collar / leash / harness / holder bought as single items (bundle products keep their own price) */
function bagUnits() {
  const u = { collar: 0, leash: 0, harness: 0, holder: 0 };
  bag.forEach(i => { if (i.kind) u[i.kind] += i.qty; });
  return u;
}
/* the whole bag: list total, auto-applied bundles, saving and the final total */
function bagMath() {
  const original = bag.reduce((n, i) => n + i.price * i.qty, 0);
  const deal = PR.describe(bagUnits());
  return { original, saving: deal.saving, total: original - deal.saving, bundles: deal.bundles, names: deal.names, deal };
}

function addToBag(raw, { open = true, quiet = false } = {}) {
  const item = sanitizeItem(raw);
  if (!item) return;
  const found = bag.find(i => i.key === item.key);
  if (found) found.qty = Math.min(found.qty + item.qty, 20); else bag.push(item);
  saveBag(); renderBag();
  if (quiet) return;
  if (open) openDialog(bagDialog); else toast(`Added to bag: ${item.name}`, { label: "View Bag", fn: () => openDialog(bagDialog) });
}

/* ------------------------------------------------------------------ dialogs (native modal dialogs: Esc closes, focus is trapped) */
const bagDialog = $("#bagDialog"), popDialog = $("#popDialog"), lbDialog = $("#lbDialog"), menuDialog = $("#menuDialog");
const aboutDialog = $("#aboutDialog");
const DIALOGS = [bagDialog, popDialog, lbDialog, menuDialog, aboutDialog];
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
DIALOGS.forEach(d => {
  d.addEventListener("close", () => {
    if (!$("dialog[open]")) document.documentElement.classList.remove("lock");
    const o = openers.get(d);
    if (o && o.isConnected && o.focus && !o.closest("dialog:not([open])")) o.focus({ preventScroll: true });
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
document.addEventListener("click", e => {
  if (e.target.closest("[data-open-bag]")) { e.preventDefault(); openDialog(bagDialog); }
  if (e.target.closest("[data-open-menu]")) { e.preventDefault(); openDialog(menuDialog); }
});

/* ------------------------------------------------------------------ toast */
const toastEl = $("#toast"); let toastTimer;
function toast(msg, action) {
  ($$("dialog[open]").pop() || document.body).append(toastEl);     // stay above an open modal
  toastEl.textContent = "";
  const s = document.createElement("span"); s.textContent = msg; toastEl.append(s);
  if (action) { const b = document.createElement("button"); b.type = "button"; b.textContent = action.label; b.addEventListener("click", () => { toastEl.classList.remove("show"); action.fn(); }); toastEl.append(b); }
  toastEl.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove("show"), action ? 5200 : 2600);
}

/* ------------------------------------------------------------------ prices with live bundle urgency */
/* For a single item: what it costs on top of the bag right now. Lower than the list price = a bundle is unlocked. */
function dealFor(p) {
  if (!p.kind) return null;
  const m = PR.marginal(bagUnits(), p.kind);
  return m.price < m.single && m.unlocks ? m : null;
}
function priceHtml(p, big) {
  const d = dealFor(p);
  if (d) return `<p class="price${big ? " price-lg" : ""} price-deal"><s><span class="sr">was </span>${aed(d.single)}</s> <span>${aed(d.price)}</span></p>
    <p class="unlock" data-unlock>Save ${aed(d.saving)}</p>`;
  return `<p class="price${big ? " price-lg" : ""}"><span>${aed(p.price)}</span>${p.was ? ` <s><span class="sr">was </span>${aed(p.was)}</s>` : ""}${p.unit ? ` <small>${esc(p.unit)}</small>` : ""}${big && p.was ? ` <em class="save">Save ${aed(saving(p))}</em>` : ""}</p>`;
}
function refreshPrices() {
  $$("[data-price-for]").forEach(el => { const p = BY_ID[el.dataset.priceFor]; if (p) el.innerHTML = priceHtml(p, el.hasAttribute("data-big")); });
  $$(".pcard").forEach(c => c.classList.toggle("has-deal", !!$("[data-unlock]", c)));
}

/* ------------------------------------------------------------------ shop, in stages */
const cardColour = {};   // product id -> colour picked on its card or in the popup
const tagOf = p => p.was ? { text: `Save ${aed(saving(p))}`, fill: "c-butter" } : p.tag ? { text: p.tag, fill: TAG_FILL[p.tag] || "c-sky" } : null;
const buyLabel = p => p.nameOnly ? "Spell It" : "Buy";

function cardHtml(p) {
  const colours = coloursOf(p), picked = cardColour[p.id] || "";
  const a = primaryFor(p, picked), b = hoverFor(p, picked), da = dim(a), db = dim(b), tag = tagOf(p);
  const parts = p.includes ? p.includes.filter(x => !/free charms/.test(x)) : [];
  const note = parts.length > 1 ? parts.map((x, i) => { const w = x.replace(/^Classic /, "").replace(/^Poop bag /, "").replace(i ? /^Charmed / : /^$/, ""); return i ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1); }).join(" + ") : "";
  return `<article class="pcard" data-id="${p.id}" data-primary="${a}" data-hover="${b}">
    ${tag ? `<span class="tag ${tag.fill}">${esc(tag.text)}</span>` : ""}
    ${p.stage === "bundles" && p.was ? `<span class="tag tag-right c-sky">Bundle</span>` : ""}
    <button type="button" class="pcard-media" data-pop="${p.id}" aria-label="View ${esc(p.name)}">
      <svg class="deco m-cloud-a" aria-hidden="true"><use href="#s-cloud"/></svg>
      <svg class="deco m-cloud-b" aria-hidden="true"><use href="#s-cloud"/></svg>
      <svg class="deco m-spark-b" aria-hidden="true"><use href="#s-sparkle"/></svg>
      <span class="pcard-photo">
        <img class="ph ph-a" data-main data-primary="${a}" src="${a}" alt="${esc(p.alt)}" width="${da[0]}" height="${da[1]}" loading="lazy" decoding="async">
        <img class="ph ph-b" data-alt data-hover="${b}" src="${b}" alt="" width="${db[0]}" height="${db[1]}" loading="lazy" decoding="async">
      </span>
      <svg class="deco m-spark" aria-hidden="true"><use href="#s-sparkle"/></svg>
      <span class="dots" aria-hidden="true"><i></i><i></i></span>
    </button>
    <div class="pcard-body">
      <h4><button type="button" data-pop="${p.id}">${esc(p.name)}</button></h4>
      <div class="pcard-price" data-price-for="${p.id}">${priceHtml(p)}</div>
      ${note ? `<p class="pcard-note">${esc(note)}</p>` : ""}
      ${colours.length ? `<div class="swatches" role="group" aria-label="Colour for ${esc(p.name)}">${colours.map(c =>
        `<button type="button" class="sw" data-colour="${esc(c)}" aria-pressed="${picked === c}" aria-label="${esc(c)}" title="${esc(c)}"><i style="${swatchStyle(c)}"></i></button>`).join("")}<span class="sw-name" data-sw-name>${esc(picked)}</span></div>` : ""}
      <div class="pcard-actions">
        <button type="button" class="btn btn-white btn-sm" data-pop="${p.id}">Read More</button>
        <button type="button" class="btn btn-blue btn-sm" data-add="${p.id}" aria-label="${esc(buyLabel(p))}: ${esc(p.name)}">${esc(buyLabel(p))}</button>
      </div>
    </div>
  </article>`;
}

const STAGE_EXTRAS = {
  collars: {
    photo: { src: "assets/gallery/maeve-collar.jpg", w: 832, h: 1176, alt: "A golden retriever wearing a Cornflower Blue Pawstel collar that spells MAEVE in Blush Pink letter charms", cap: "MAEVE, wearing Cornflower Blue with Blush Pink letters" }
  },
  leashes: {
    photo: { src: "assets/gallery/leashes-maxmochitedy.jpg", w: 864, h: 1152, alt: "A hand holding three Pawstel leashes in yellow, lilac and blue with the names MAX, MOCHI and TEDY in letter charms", cap: "MAX, MOCHI & TEDY leashes" }
  },
  harnesses: {
    photo: { src: "assets/gallery/husky-full-set-hd.jpg", w: 1024, h: 768, alt: "A husky on a lilac striped cushion wearing a yellow Pawstel collar, harness and leash with lilac MAX letters and a lilac poop bag holder", cap: "MAX in the full Sunshine Yellow set" }
  }
};
function extrasHtml(key) {
  const x = STAGE_EXTRAS[key]; if (!x) return "";
  return `<figure class="filler"><img src="${x.photo.src}" alt="${esc(x.photo.alt)}" width="${x.photo.w}" height="${x.photo.h}" loading="lazy" decoding="async"><figcaption>${esc(x.photo.cap)}</figcaption></figure>`;
}
function renderShop() {
  $$("[data-stage-grid]").forEach(grid => {
    const key = grid.dataset.stageGrid, list = PRODUCTS.filter(p => p.stage === key);
    grid.classList.toggle("stage-solo", list.length === 1);
    grid.innerHTML = list.map(cardHtml).join("") + extrasHtml(key);
  });
  refreshPrices();
}
/* one colour choice per product; single products also swap to the verified photo of that colour */
function setCardColour(id, colour) {
  const p = BY_ID[id]; cardColour[id] = colour;
  const a = primaryFor(p, colour), b = hoverFor(p, colour);
  $$(`.pcard[data-id="${id}"]`).forEach(card => {
    $$(".sw", card).forEach(s => s.setAttribute("aria-pressed", String(s.dataset.colour === colour)));
    const nm = $("[data-sw-name]", card); if (nm) nm.textContent = colour;
    const main = $("[data-main]", card), alt = $("[data-alt]", card);
    if (main.getAttribute("src") !== a) { main.src = a; main.width = dim(a)[0]; main.height = dim(a)[1]; }
    if (alt.getAttribute("src") !== b) { alt.src = b; alt.width = dim(b)[0]; alt.height = dim(b)[1]; }
    main.dataset.primary = card.dataset.primary = a; alt.dataset.hover = card.dataset.hover = b;
    card.classList.remove("flip");
  });
}
function quickAdd(id) {
  const p = BY_ID[id];
  if (needsOptions(p)) return openPopup(id);                       // a size, name, style or message is needed first
  const colour = cardColour[p.id] || coloursOf(p)[0] || "";
  addToBag({ key: p.id + "|" + colour, id: p.id, kind: p.kind || "", name: p.full, price: p.price, qty: 1, image: p.images[0], color: colour }, { open: false });
}
document.addEventListener("click", e => {
  if (e.target.closest("dialog")) return;
  const sw = e.target.closest(".pcard .sw");
  if (sw) return setCardColour(sw.closest("[data-id]").dataset.id, sw.dataset.colour);
  const pop = e.target.closest("[data-pop]");
  if (pop) return openPopup(pop.dataset.pop, pop.dataset.popSize);
  const add = e.target.closest("[data-add]");
  if (add) quickAdd(add.dataset.add);
});

/* hover slideshow on touch screens: cards in view slowly cross-fade between their two photos */
if (window.matchMedia("(hover: none)").matches && !reducedMotion.matches && "IntersectionObserver" in window) {
  const seen = new Set();
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) seen.add(e.target); else { seen.delete(e.target); e.target.classList.remove("flip"); } }), { threshold: 0.5 });
  const watch = () => $$(".pcard").forEach(c => io.observe(c));
  let tick = 0;
  setInterval(() => { if (document.hidden) return; tick++; [...seen].forEach((c, i) => { if ((i + tick) % 2 === 0) c.classList.toggle("flip"); }); }, 2600);
  document.addEventListener("pawstel:shop", watch);
}

/* ------------------------------------------------------------------ live 2D collar preview (inline SVG, modelled on the real flat collars) */
const C2D = { W: 648, H: 132, Y0: 22, cy: 85, zoneX: 300, zoneW: 256, fs: 100, gap: 5, cap: 70 };
/* letters are drawn from the traced outlines of the real charms, so A, B, D, O, P, Q and R keep their holes (counters) */
const GLY = window.PAWSTEL_GLYPHS || {};
const glyphCache = {};
function glyphOf(ch) {
  if (glyphCache[ch] !== undefined) return glyphCache[ch];
  const rings = GLY[ch]; if (!rings || !rings[0]) return (glyphCache[ch] = null);
  let mx = 1e9, Mx = -1e9; rings[0].forEach(p => { mx = Math.min(mx, p[0]); Mx = Math.max(Mx, p[0]); });
  const cx = (mx + Mx) / 2, k = C2D.cap;
  const d = rings.map(r => "M" + r.map(p => ((p[0] - cx) * k).toFixed(1) + " " + (-p[1] * k).toFixed(1)).join("L") + "Z").join("");
  return (glyphCache[ch] = { d, w: (Mx - mx) * k });
}
const measurer = document.createElement("canvas").getContext("2d");
const ADV_FALLBACK = { I: .32, J: .5, L: .52, M: .82, W: .88, default: .64 };
function advance(ch) {
  const gl = glyphOf(ch); if (gl) return gl.w / C2D.fs;
  let w = 0;
  try { measurer.font = `700 100px Fredoka`; if (document.fonts && document.fonts.check("700 100px Fredoka")) w = measurer.measureText(ch).width / 100; } catch (e) { w = 0; }
  return w > 0.1 ? w : (ADV_FALLBACK[ch] || ADV_FALLBACK.default);
}
function collarSvg(labelId) {
  return `<svg class="c2d-svg" id="c2dSvg" viewBox="0 ${C2D.Y0} ${C2D.W} ${C2D.H}" role="img" aria-labelledby="${labelId}" focusable="false">
    <defs>
      <linearGradient id="c2dSheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".36" stop-color="#fff" stop-opacity="0"/><stop offset=".66" stop-color="#3B2822" stop-opacity="0"/><stop offset="1" stop-color="#3B2822" stop-opacity=".14"/></linearGradient>
      <linearGradient id="c2dGloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#3B2822" stop-opacity="0"/><stop offset="1" stop-color="#3B2822" stop-opacity=".12"/></linearGradient>
      <filter id="c2dSoft" x="-10%" y="-80%" width="120%" height="260%"><feGaussianBlur stdDeviation="6"/></filter>
      <filter id="c2dDrop" x="-40%" y="-40%" width="180%" height="200%"><feDropShadow dx="0" dy="4" stdDeviation="2.6" flood-color="#3B2822" flood-opacity=".34"/></filter>
    </defs>
    <ellipse class="c2d-floor" cx="324" cy="130" rx="290" ry="10" filter="url(#c2dSoft)"/>
    <!-- flat matte strap -->
    <rect class="c2d-strap" x="44" y="59" width="520" height="52" rx="8"/>
    <rect x="44" y="59" width="520" height="52" rx="8" fill="url(#c2dSheen)"/>
    <!-- male buckle end with its three prongs -->
    <path class="c2d-hw" d="M10 62h13v7H10zM10 81.500h13v7H10zM10 101h13v7H10zM20 57h34a7 7 0 0 1 7 7v42a7 7 0 0 1-7 7H20z"/>
    <rect class="c2d-hw-in" x="31" y="68" width="18" height="34" rx="5"/>
    <!-- adjuster slider -->
    <rect class="c2d-hw" x="84" y="46" width="78" height="78" rx="13"/>
    <rect class="c2d-hw-raise" x="101" y="58" width="44" height="54" rx="7"/>
    <rect x="101" y="58" width="44" height="54" rx="7" fill="url(#c2dSheen)"/>
    <!-- two rivets -->
    <g class="c2d-rivet"><circle cx="446" cy="85" r="9"/><circle cx="484" cy="85" r="9"/></g>
    <g class="c2d-rivet-hi"><circle cx="444" cy="82.500" r="3.200"/><circle cx="482" cy="82.500" r="3.200"/></g>
    <!-- D-ring, curved side lying back over the strap -->
    <path class="c2d-ring-edge" d="M548 47h-18c-25 0-36 19-36 38s11 38 36 38h18"/>
    <path class="c2d-ring" d="M548 47h-18c-25 0-36 19-36 38s11 38 36 38h18"/>
    <path class="c2d-ring-hi" d="M542 44.500h-12c-22 0-33 14-36 30"/>
    <!-- side-release buckle with the tiny embossed wordmark -->
    <path class="c2d-hw" d="M546 49h72a9 9 0 0 1 9 9v7l10 5v30l-10 5v7a9 9 0 0 1-9 9h-72a7 7 0 0 1-7-7V56a7 7 0 0 1 7-7z"/>
    <rect class="c2d-hw-in" x="550" y="63" width="20" height="44" rx="6"/>
    <text class="c2d-mark-lo" x="600" y="89.700" text-anchor="middle">Pawstel</text>
    <text class="c2d-mark" x="600" y="89" text-anchor="middle">Pawstel</text>
    <text class="c2d-ghost" id="c2dGhost" x="${C2D.zoneX}" y="92" text-anchor="middle">their name here</text>
    <g id="c2dLetters"></g>
  </svg>`;
}
/* keyed letter nodes: a newly typed letter is appended (and pops), a deleted one is removed, the rest only slide */
const SVGNS = "http://www.w3.org/2000/svg";
let c2dShown = "";
/* shape charms (paw / flower / star / heart): same traced outlines as the 3D Studio, drawn like the letter charms */
const SHAPE_IDS = ["paw", "flower", "star", "heart"], SHAPE_LABEL = { paw: "Paw", flower: "Flower", star: "Star", heart: "Heart" };
const shapeCache = {};
function shapeGlyph(id) {
  if (shapeCache[id] !== undefined) return shapeCache[id];
  const rings = GLY[id]; if (!rings || !rings[0]) return (shapeCache[id] = null);
  let mx = 1e9, Mx = -1e9, my = 1e9, My = -1e9; rings[0].forEach(q => { mx = Math.min(mx, q[0]); Mx = Math.max(Mx, q[0]); my = Math.min(my, q[1]); My = Math.max(My, q[1]); });
  const k = C2D.cap * 1.06 / Math.max(Mx - mx, My - my), cx = (mx + Mx) / 2, cy = (my + My) / 2;
  const d = rings.map(r => "M" + r.map(q => ((q[0] - cx) * k).toFixed(1) + " " + (-(q[1] - cy) * k).toFixed(1)).join("L") + "Z").join("");
  let pads = "";
  if (id === "paw" && Array.isArray(GLY._pads)) pads = GLY._pads.map(pd => {
    const ex = (pd[1] - cx) * k, ey = -(pd[2] - cy) * k, rx = pd[3] * k, ry = pd[4] * k, a = pd[5] || 0;
    const pts = []; for (let j = 0; j < 28; j++) { const t = j / 28 * Math.PI * 2, x = rx * Math.cos(t), y = ry * Math.sin(t);
      pts.push((ex + x * Math.cos(a) - y * Math.sin(a)).toFixed(1) + " " + (ey + x * Math.sin(a) + y * Math.cos(a)).toFixed(1)); }
    return "M" + pts.join("L") + "Z";
  }).join("");
  return (shapeCache[id] = { d, pads, w: (Mx - mx) * k });
}
function letterNode(ch) {
  const g = document.createElementNS(SVGNS, "g"); g.setAttribute("class", "c2d-letter"); g.dataset.ch = ch;
  const pop = document.createElementNS(SVGNS, "g"); pop.setAttribute("class", "c2d-pop"); pop.setAttribute("filter", "url(#c2dDrop)");
  const shape = SHAPE_IDS.includes(ch), gl = shape ? shapeGlyph(ch) : glyphOf(ch);
  ["l-edge", "l-body", "l-gloss"].forEach(cls => {
    if (gl) { const q = document.createElementNS(SVGNS, "path"); q.setAttribute("class", cls); q.setAttribute("d", gl.d); q.setAttribute("fill-rule", "evenodd");
      if (cls === "l-edge") q.setAttribute("transform", "translate(0 4)"); pop.append(q);
      if (cls === "l-body" && shape && gl.pads) { const pd = document.createElementNS(SVGNS, "path"); pd.setAttribute("class", "l-pads"); pd.setAttribute("d", gl.pads); pop.append(pd); }
      return; }
    const t = document.createElementNS(SVGNS, "text"); t.setAttribute("class", cls); t.setAttribute("text-anchor", "middle");
    t.setAttribute("y", cls === "l-edge" ? C2D.fs * 0.345 + 3 : C2D.fs * 0.345); t.textContent = ch; pop.append(t);
  });
  g.append(pop); return g;
}
function syncLetters(name, letterColour, animate, shapes) {
  const host = $("#c2dLetters", popBody); if (!host) return;
  /* strap order: shape charm before the name, the letters, shape charm after the name */
  const seq = [];
  if (shapes && shapes.start) seq.push({ ch: shapes.start, col: shapes.startCol });
  [...name].forEach((ch, i) => seq.push({ ch, col: letterHex(letterColour, i), li: i }));
  if (shapes && shapes.end) seq.push({ ch: shapes.end, col: shapes.endCol });
  const nodes = $$(".c2d-letter", host);
  let keep = 0; while (keep < seq.length && keep < nodes.length && nodes[keep].dataset.ch === seq[keep].ch) keep++;
  nodes.slice(keep).forEach(n => n.remove());
  for (let i = keep; i < seq.length; i++) {
    const n = letterNode(seq[i].ch);
    if (animate && !reducedMotion.matches) n.classList.add("is-new");
    host.append(n);
  }
  /* layout: letters sit almost touching, centred on the strap, scaled down together when the name is long */
  const adv = seq.map(t => SHAPE_IDS.includes(t.ch) ? ((shapeGlyph(t.ch) || { w: C2D.cap }).w / C2D.fs) : advance(t.ch)), widths = adv.map(a => a * C2D.fs);
  const total = widths.reduce((a, b) => a + b, 0) + C2D.gap * Math.max(0, seq.length - 1);
  const s = total > C2D.zoneW ? C2D.zoneW / total : 1;
  let x = C2D.zoneX - total * s / 2;
  $$(".c2d-letter", host).forEach((n, i) => {
    const cx = x + widths[i] * s / 2; x += (widths[i] + C2D.gap) * s;
    n.style.transform = `translate(${cx.toFixed(2)}px, ${C2D.cy}px) scale(${s.toFixed(4)})`;
    const c = seq[i].col;
    n.style.setProperty("--c", c); n.style.setProperty("--cd", shade(c, -0.24));
  });
  const ghost = $("#c2dGhost", popBody); if (ghost) ghost.style.display = seq.length ? "none" : "";
  c2dShown = name;
}
function setStrapColour(hex) {
  const svg = $("#c2dSvg", popBody); if (!svg) return;
  svg.dataset.strap = hex;
  svg.style.setProperty("--strap", hex);
  svg.style.setProperty("--strap-d", shade(hex, -0.07));
  svg.style.setProperty("--strap-dd", shade(hex, -0.26));
  svg.style.setProperty("--strap-l", shade(hex, 0.2));
}
if (document.fonts && document.fonts.load) document.fonts.load("700 92px Fredoka").then(() => { if (pv && popDialog.open) syncLetters(pv.name, pv.letterColour, false, pvShapes()); }, () => {});

/* ------------------------------------------------------------------ product popup */
const popBody = $("#popBody");
const GIFT_ID = "festive-gift-box";
const GIFT_OCCASIONS = ["Birthday", "Thank You", "Gotcha / Adoption Day", "Thanksgiving", "Christmas", "Eid", "Valentine's Day", "Just Because", "Other"];
let pv = null;   // { p, colour, size, name, letterColour, style, note, qty, img, tried, sStart, sStartCol, sEnd, sEndCol, charmCol, place, holderCol }

/* v9: shape charms + charm colours + placement, matching the 3D Studio */
const CHARM_COLOURS = ["Baby Blue", "Butter Yellow", "Lilac", "Baby Pink"];
const CHARM_HEX = { "Baby Blue": HEX["Baby Blue"], "Butter Yellow": HEX["Butter Yellow"], "Lilac": HEX.Lilac, "Baby Pink": HEX["Baby Pink"] };
const SHAPE_DEF_COL = { heart: "Baby Blue", star: "Butter Yellow", paw: "Butter Yellow", flower: "Baby Blue" };   // usual colour of each shape, as in the 3D Studio
const HOLDER_COLOURS = ["Light Blue", "Pastel Green", "Lilac Dream"];
const charmHex = c => CHARM_HEX[c] || HEX[c] || HEX.Lilac;
const hasLeash = p => p.id === "classic-leashes" || (p.includes || []).some(x => /leash/i.test(x));
const hasCollar = p => p.id === "classic-collars" || (p.includes || []).some(x => /collar/i.test(x));
const hasHarness = p => p.id === "classic-dog-harness" || (p.includes || []).some(x => /harness/i.test(x));
/* which size guide(s) a product shows: harness-only -> harness chart, collar + harness bundles -> both, everything else that has a size -> collar guide */
const sizeGuidesFor = p => { const c = hasCollar(p), h = hasHarness(p); return c && h ? [COLLAR_CHART, HARNESS_CHART] : h ? [HARNESS_CHART] : [COLLAR_CHART]; };
const pvShapes = () => pv ? { start: pv.sStart, startCol: charmHex(pv.sStartCol), end: pv.sEnd, endCol: charmHex(pv.sEndCol) } : null;
const pvShapeCount = () => (pv.sStart ? 1 : 0) + (pv.sEnd ? 1 : 0);
const pvCharms = () => (pv.p.letters || pv.p.nameOnly ? pv.name.length : 0) + (pv.p.letters ? pvShapeCount() : 0);
const shapeName = (t, c) => `${SHAPE_LABEL[t]} (${c})`;
function shapeSlotHtml(slot, label) {
  const cur = slot === "start" ? pv.sStart : pv.sEnd, col = slot === "start" ? pv.sStartCol : pv.sEndCol;
  return `<div class="c2d-slot" data-slot="${slot}"><div class="c2d-slot-l"><span>${label}</span><span class="c2d-slot-v" data-slot-v>${cur ? esc(shapeName(cur, col)) : "None"}</span></div>
    <div class="shape-row" role="group" aria-label="Charm ${label.toLowerCase()}">${[["", "None"]].concat(SHAPE_IDS.map(t => [t, SHAPE_LABEL[t]])).map(([t, l]) =>
      `<button type="button" class="shape-btn" data-shape="${t}" data-slot="${slot}" aria-pressed="${t === cur}" style="--c:${charmHex(t ? (t === cur ? col : SHAPE_DEF_COL[t]) : col)}">${t ? shapeIcon(t) : NONE_ICON}<span>${l}</span></button>`).join("")}</div>
    <div class="charm-col-row" data-slot-cols ${cur ? "" : "hidden"}><span>Colour</span>${CHARM_COLOURS.map(c => `<button type="button" class="cdot" data-shape-col="${esc(c)}" data-slot="${slot}" style="--c:${charmHex(c)}" aria-pressed="${c === col}" aria-label="${esc(c)}" title="${esc(c)}"></button>`).join("")}</div></div>`;
}
const shapeIconCache = {};
function shapeIcon(t) {
  if (!shapeIconCache[t]) {
    const rings = GLY[t]; if (!rings) return "";
    let mx = 1e9, Mx = -1e9, my = 1e9, My = -1e9; rings[0].forEach(q => { mx = Math.min(mx, q[0]); Mx = Math.max(Mx, q[0]); my = Math.min(my, q[1]); My = Math.max(My, q[1]); });
    const k = 1.96 / Math.max(Mx - mx, My - my), cx = (mx + Mx) / 2, cy = (my + My) / 2;
    const d = rings.map(r => "M" + r.map(q => ((q[0] - cx) * k).toFixed(3) + " " + (-(q[1] - cy) * k).toFixed(3)).join("L") + "Z").join("");
    let pads = "";
    if (t === "paw" && Array.isArray(GLY._pads)) pads = GLY._pads.map(pd => {
      const ex = (pd[1] - cx) * k, ey = -(pd[2] - cy) * k, rx = pd[3] * k, ry = pd[4] * k, a = pd[5] || 0, pts = [];
      for (let j = 0; j < 28; j++) { const u = j / 28 * Math.PI * 2, x = rx * Math.cos(u), y = ry * Math.sin(u); pts.push((ex + x * Math.cos(a) - y * Math.sin(a)).toFixed(3) + " " + (ey + x * Math.sin(a) + y * Math.cos(a)).toFixed(3)); }
      return "M" + pts.join("L") + "Z"; }).join("");
    shapeIconCache[t] = `<svg class="shp" viewBox="-1.08 -1.08 2.16 2.16" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${d}"/>${pads ? `<path fill="rgba(44,27,74,.22)" d="${pads}"/>` : ""}</svg>`;
  }
  return shapeIconCache[t];
}
const NONE_ICON = '<svg class="shp" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="8.2"/><path d="M6.3 17.7 17.7 6.3"/></g></svg>';

function galleryOf(p, colour) {
  const list = [], cp = colourPhoto(p, colour);
  if (cp) list.push(cp);
  p.images.forEach(src => { if (!list.includes(src) && TWINS[cp] !== src) list.push(src); });
  return list.slice(0, 4);
}
function openPopup(id, wantSize) {
  const p = BY_ID[id]; if (!p) return;
  const colours = coloursOf(p), picked = cardColour[id];
  pv = { p, colour: picked || colours[0] || "", size: "", name: "", letterColour: LETTER_COLOURS[0], style: p.styles ? p.styles[0] : "", note: "", occasion: "", qty: 1, tried: false,
    sStart: "", sStartCol: "Butter Yellow", sEnd: "", sEndCol: "Butter Yellow", charmCol: "",
    place: p.id === "classic-leashes" || (hasLeash(p) && !hasCollar(p)) ? "Add on Leash" : "Add on Collar",
    holderCol: HOLDER_COLOURS[0] };
  pv.img = picked ? primaryFor(p, picked) : p.images[0];
  const sizes = sizesOf(p);
  if (sizes.length === 1) pv.size = sizes[0];
  if (wantSize) {
    const want = sizes.includes(wantSize) ? wantSize : GROUPED[wantSize];
    if (want) {
      if (!sizeOk(p, pv.colour, want)) { const c = colours.find(c => sizeOk(p, c, want)); if (c) pv.colour = c; }
      if (sizeOk(p, pv.colour, want)) pv.size = want;
    }
  }
  renderPopup();
  openDialog(popDialog);
  popBody.scrollTop = 0;
}
const pvLetters = () => pv.name.length;
const pvUnit = () => pv.p.nameOnly ? LETTER_PRICE * pvLetters() : pv.p.price + (pv.p.letters ? LETTER_PRICE * pvCharms() : 0);

function renderPopup() {
  const p = pv.p, colours = coloursOf(p), sizes = sizesOf(p), showName = p.letters || p.nameOnly;
  popBody.innerHTML = `
    <button class="icon-btn pop-close" type="button" data-close aria-label="Close product details">${icon("close")}</button>
    <div class="pop-media">
      <svg class="deco deco-spark" aria-hidden="true"><use href="#s-sparkle"/></svg>
      <svg class="deco deco-cloud" aria-hidden="true"><use href="#s-cloud"/></svg>
      <div class="pop-gallery" id="popGallery"></div>
    </div>
    <div class="pop-info">
      <h2 id="popName">${esc(p.name)}</h2>
      <div class="pop-price" data-price-for="${p.id}" data-big>${priceHtml(p, true)}</div>
      <p class="pop-blurb">${esc(p.blurb)}</p>
      ${p.includes ? `<ul class="pop-includes">${p.includes.map(x => `<li>${icon("check")}${esc(x)}</li>`).join("")}</ul>` : ""}

      ${colours.length ? `<fieldset class="opt"><legend>Colour <b id="popColourName">${esc(pv.colour)}</b></legend>
        <div class="opt-row">${colours.map(c => `<button type="button" class="sw sw-lg" data-colour="${esc(c)}" aria-pressed="${c === pv.colour}" aria-label="${esc(c)}" title="${esc(c)}"><i style="${swatchStyle(c)}"></i></button>`).join("")}</div></fieldset>` : ""}

      ${sizes.length ? `<fieldset class="opt"><legend>${esc(p.sizeLabel || "Size")} <b>neck in cm</b>
        <button type="button" class="text-link" data-size-guide="${sizeGuidesFor(p).map(g => g.key).join(",")}">${icon("ruler")}Size Guide${sizeGuidesFor(p).length > 1 ? "s" : ""}</button></legend>
        <div class="opt-row">${sizes.map(s => `<button type="button" class="pill" data-size="${s}" aria-pressed="${s === pv.size}" aria-label="${s}, neck ${rangeText(s, " to ")} cm">${s}<small>${rangeText(s)} cm</small></button>`).join("")}</div>
        <p class="opt-help" id="popSizeHelp"></p></fieldset>` : ""}

      ${showName ? `<section class="c2d-box" aria-labelledby="popPrevTitle">
        <h3 id="popPrevTitle">Live name preview <b>AED ${LETTER_PRICE} per letter</b></h3>
        <div class="c2d" id="popPreview">${collarSvg("c2dLabel")}<p class="sr" id="c2dLabel" aria-live="polite"></p></div>
        <div class="opt">
          <label for="popPetName">${p.nameOnly ? "Pet name" : "Add their name (optional)"}</label>
          <div class="name-row">
            <input id="popPetName" name="pet-name" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done" placeholder="LUNA…" value="${esc(pv.name)}">
            <span class="name-count" id="popNameCount">0/${MAX_LETTERS}</span>
          </div>
        </div>
        <fieldset class="opt"><legend>${p.letters ? "Charm &amp; letter colour" : "Letter colour"} <b id="popLcName"></b></legend>
          <div class="opt-row lc-row">${LETTER_COLOURS.map(c => `<button type="button" class="pill pill-row" data-lc="${esc(c)}" aria-pressed="${c === pv.letterColour}"><i style="${swatchStyle(c)}"></i>${esc(c)}</button>`).join("")}</div></fieldset>
        ${p.letters ? `<div class="c2d-charms"><h4>Add a charm <small>optional · AED ${LETTER_PRICE} each · tap again to remove</small></h4>
          ${shapeSlotHtml("start", "Before the name")}${shapeSlotHtml("end", "After the name")}</div>` : ""}
        ${p.letters && hasLeash(p) ? `<fieldset class="opt c2d-place"><legend>Where do the name &amp; charms go?</legend>
          <div class="opt-row">${["Add on Collar", "Add on Leash"].map(x => `<button type="button" class="pill pill-row" data-place="${x}" aria-pressed="${x === pv.place}">${x}</button>`).join("")}</div></fieldset>` : ""}
        <p class="c2d-total"><small id="popLetterMath"></small><span id="popLetterTotal"></span></p>
      </section>` : ""}

      ${p.holderPick ? `<fieldset class="opt"><legend>Poop bag holder colour <b id="popHolderName">${esc(pv.holderCol)}</b></legend>
        <div class="opt-row">${HOLDER_COLOURS.map(c => `<button type="button" class="sw sw-lg" data-holder="${esc(c)}" aria-pressed="${c === pv.holderCol}" aria-label="${esc(c)}" title="${esc(c)}"><i style="${swatchStyle(c)}"></i></button>`).join("")}</div></fieldset>` : ""}

      ${p.styles ? `<fieldset class="opt"><legend>Charm style</legend>
        <div class="opt-row">${p.styles.map(s => `<button type="button" class="pill" data-style="${esc(s)}" aria-pressed="${s === pv.style}">${esc(s)}</button>`).join("")}</div></fieldset>` : ""}

      ${p.giftNote ? `<div class="opt"><label for="popOccasion">Choose occasion type</label>
        <select id="popOccasion" name="gift-occasion" class="gift-select"><option value="">Choose occasion type</option>${GIFT_OCCASIONS.map(o => `<option${o === pv.occasion ? " selected" : ""}>${esc(o)}</option>`).join("")}</select></div>
      <div class="opt"><label for="popGift">Gift note / thank-you card message (optional)</label>
        <textarea id="popGift" name="gift-message" rows="3" maxlength="200" autocomplete="off" placeholder="Write the message for the thank-you card…"></textarea></div>` : ""}

      <p class="pop-error" id="popError" role="alert" hidden></p>
      <div class="pop-foot">
        <div class="pop-buy">
          <div class="qty" role="group" aria-label="Quantity">
            <button type="button" data-qty="-1" aria-label="Decrease quantity">${icon("minus")}</button>
            <output id="popQty" aria-live="polite">${pv.qty}</output>
            <button type="button" data-qty="1" aria-label="Increase quantity">${icon("plus")}</button>
          </div>
          <button type="button" class="btn btn-blue btn-lg" id="popAdd">Add to Bag <span id="popTotal"></span></button>
        </div>
        <p class="pop-ship">${icon("truck")}UAE delivery AED 20, free from AED 150 (3 to 5 business days)</p>
      </div>
    </div>`;
  const nameInput = $("#popPetName", popBody);
  if (nameInput) {
    const onType = e => {
      const v = cleanName(nameInput.value);
      if (!(e && e.isComposing) && v !== nameInput.value) nameInput.value = v;
      pv.name = v; updatePopup(true);
    };
    nameInput.addEventListener("input", onType);
    nameInput.addEventListener("compositionend", onType);
    nameInput.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); nameInput.blur(); } });
  }
  const gift = $("#popGift", popBody);
  if (gift) gift.addEventListener("input", () => { pv.note = gift.value; });
  const occ = $("#popOccasion", popBody);
  if (occ) occ.addEventListener("change", () => { pv.occasion = occ.value; });
  $("#popAdd", popBody).addEventListener("click", submitPopup);
  c2dShown = "";
  updatePopup(false);
}

function updatePopup(typed) {
  const p = pv.p, n = pvLetters(), total = pvUnit() * pv.qty, nSh = p.letters ? pvShapeCount() : 0, nAll = n + nSh;
  if (p.variants && pv.size && !sizeOk(p, pv.colour, pv.size)) pv.size = "";
  /* gallery: the whole photo is always visible */
  const gal = galleryOf(p, pv.colour);
  if (!gal.includes(pv.img)) pv.img = gal[0];
  const d = dim(pv.img), host = $("#popGallery", popBody), key = gal.join("|") + "#" + pv.img;
  if (host.dataset.key !== key) {
    host.dataset.key = key;
    host.innerHTML = `<div class="pop-main"><img src="${pv.img}" alt="${esc(pv.img === p.images[1] ? (p.alt2 || p.alt) : pv.img === p.images[2] ? (p.alt3 || p.alt) : p.alt)}" width="${d[0]}" height="${d[1]}"></div>` +
      (gal.length > 1 ? `<div class="pop-thumbs" role="group" aria-label="Product photos">${gal.map((src, i) => `<button type="button" data-img="${src}" aria-pressed="${src === pv.img}" aria-label="Photo ${i + 1} of ${gal.length}"><img src="${src}" alt="" width="96" height="96"></button>`).join("")}</div>` : "");
  }
  $$(".sw", popBody).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.colour === pv.colour)));
  const cn = $("#popColourName", popBody); if (cn) cn.textContent = pv.colour;
  $$("[data-size]", popBody).forEach(b => { b.disabled = !sizeOk(p, pv.colour, b.dataset.size); b.setAttribute("aria-pressed", String(b.dataset.size === pv.size)); });
  $$("[data-style]", popBody).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.style === pv.style)));
  $$("[data-holder]", popBody).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.holder === pv.holderCol)));
  const hn = $("#popHolderName", popBody); if (hn) hn.textContent = pv.holderCol;
  $$("[data-lc]", popBody).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.lc === pv.letterColour)));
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
    if (p.catNote) bits.push("XS and S also fit cats.");
    sh.textContent = bits.join(" ");
  }
  if ($("#popPreview", popBody)) {
    setStrapColour(HEX[pv.colour] || HEX["Cornflower Blue"]);
    syncLetters(pv.name, pv.letterColour, !!typed, p.letters ? pvShapes() : null);
    $("#c2dLabel", popBody).textContent = nAll ? `Preview with ${n ? "the name " + pv.name + " in " + pv.letterColour + " letters" : ""}${n && nSh ? " and " : ""}${nSh ? plural(nSh, "shape charm") : ""}` : "Preview. Type a name to see the letters.";
    ["start", "end"].forEach(slot => {
      const cur = slot === "start" ? pv.sStart : pv.sEnd, col = slot === "start" ? pv.sStartCol : pv.sEndCol;
      $$(`.shape-btn[data-slot="${slot}"]`, popBody).forEach(b => { b.setAttribute("aria-pressed", String(b.dataset.shape === cur)); if (b.dataset.shape && b.dataset.shape === cur) b.style.setProperty("--c", charmHex(col)); });
      const cols = $(`.c2d-slot[data-slot="${slot}"] [data-slot-cols]`, popBody); if (cols) cols.hidden = !cur;
      $$(`.cdot[data-slot="${slot}"]`, popBody).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.shapeCol === col)));
      const v = $(`.c2d-slot[data-slot="${slot}"] [data-slot-v]`, popBody); if (v) v.textContent = cur ? shapeName(cur, col) : "None";
    });
    $$("[data-place]", popBody).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.place === pv.place)));
    $("#popLcName", popBody).textContent = pv.letterColour;
    $("#popNameCount", popBody).textContent = `${n}/${MAX_LETTERS}`;
    const bits = []; if (n) bits.push(`${plural(n, "letter")} x AED ${LETTER_PRICE}`); if (nSh) bits.push(`${plural(nSh, "shape charm")} x AED ${LETTER_PRICE}`);
    $("#popLetterMath", popBody).textContent = nAll
      ? (p.nameOnly ? bits.join(" + ") : `${aed(p.price)} + ${bits.join(" + ")}`)
      : (p.letters ? "Letters A to Z, up to 10. Letter and shape charms are AED 5 each, never discounted." : "Letters A to Z, up to 10. Letter charms are never discounted.");
    $("#popLetterTotal", popBody).textContent = nAll || !p.nameOnly ? aed(pvUnit()) : "";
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
  const shapes = p.letters ? [pv.sStart ? ["start", pv.sStart, pv.sStartCol] : null, pv.sEnd ? ["end", pv.sEnd, pv.sEndCol] : null].filter(Boolean) : [];
  const nSh = shapes.length, custom = hasName || nSh > 0;
  const summaryLines = [];
  if (nSh) summaryLines.push("Charms: " + shapes.map(x => shapeName(x[1], x[2]) + (x[0] === "start" ? " before the name" : " after the name")).join(", "));
  if (custom && p.letters && hasLeash(p)) summaryLines.push("Name & charms: " + pv.place);
  if (p.holderPick) summaryLines.push("Poop bag holder colour: " + pv.holderCol);
  const item = {
    id: p.id, kind: p.kind || "", name: p.full, price: pvUnit(), qty: pv.qty, image: p.images[0],
    color: pv.colour, size: pv.size, style: pv.style, note: pv.note, occasion: p.giftNote ? (pv.occasion || "") : "",
    petName: hasName ? pv.name : "", letterStyle: custom && (hasName || nSh) ? pv.letterColour : "", letters: custom ? n + nSh : 0,
    summaryLines
  };
  item.key = [p.id, item.color, item.size, item.style, item.petName, item.letterStyle, item.note, item.occasion, summaryLines.join(";"), item.letters].join("|");
  closeDialog(popDialog);
  addToBag(item);
}
popBody.addEventListener("click", e => {
  if (!pv) return;
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.colour) { pv.colour = b.dataset.colour; pv.img = primaryFor(pv.p, pv.colour); setCardColour(pv.p.id, pv.colour); }
  else if (b.dataset.size) pv.size = b.dataset.size;
  else if (b.dataset.style) pv.style = b.dataset.style;
  else if (b.dataset.lc) {
    pv.letterColour = b.dataset.lc;
    /* picking one of the 4 charm colours also colours the shape charms that are on the strap */
    if (b.dataset.lc !== "Rainbow mix" && pv.p.letters) { pv.charmCol = b.dataset.lc; if (pv.sStart) pv.sStartCol = b.dataset.lc; if (pv.sEnd) pv.sEndCol = b.dataset.lc; }
  }
  else if (b.dataset.shape !== undefined) {
    const slot = b.dataset.slot, K = slot === "start" ? "sStart" : "sEnd", t = b.dataset.shape;
    if (!t || pv[K] === t) pv[K] = "";                       // None, or tap the chosen charm again to remove it
    else { pv[K] = t; if (!pv[K + "Set"]) pv[K + "Col"] = pv.charmCol || SHAPE_DEF_COL[t]; }
  }
  else if (b.dataset.shapeCol) { const slot = b.dataset.slot; pv[(slot === "start" ? "sStart" : "sEnd") + "Col"] = b.dataset.shapeCol; pv[(slot === "start" ? "sStart" : "sEnd") + "Set"] = true; }
  else if (b.dataset.place) pv.place = b.dataset.place;
  else if (b.dataset.holder) pv.holderCol = b.dataset.holder;
  else if (b.dataset.img) pv.img = b.dataset.img;
  else if (b.dataset.qty) pv.qty = Math.min(Math.max(pv.qty + Number(b.dataset.qty), 1), 20);
  else return;
  const keep = b.dataset.img ? `[data-img="${b.dataset.img}"]` : null;
  updatePopup(false);
  if (keep) { const again = $(keep, popBody); if (again) again.focus(); }
});

/* ------------------------------------------------------------------ bag drawer */
const bagItems = $("#bagItems"), bagUpsells = $("#bagUpsells"), bagBundle = $("#bagBundle");
function lineDetails(i) {
  const out = [];
  if (i.color) out.push("Colour: " + i.color);
  if (i.size) out.push("Size: " + i.size);
  if (i.style) out.push("Style: " + i.style);
  const nLet = i.petName ? cleanName(i.petName).length : 0, nSh = i.from3d ? 0 : Math.max(0, (i.letters || 0) - nLet);
  if (i.petName) out.push(`Pet name: ${i.petName}` + (i.letterStyle ? ` (${i.letterStyle} letters)` : "") + (nLet ? `, ${nLet} x AED ${LETTER_PRICE}` : ""));
  if (nSh && !i.petName && !i.summaryLines.some(t => /^Charms:/.test(t))) out.push(`Charms: ${nSh} x AED ${LETTER_PRICE}`);
  else if (nSh) out.push(`${plural(nSh, "shape charm")} x AED ${LETTER_PRICE}`);
  else if (!i.petName && i.letters && !i.summaryLines.some(t => /^Charms:/.test(t))) out.push(`Charms: ${i.letters} x AED ${LETTER_PRICE}`);
  else if (!i.petName && i.letters && i.from3d) out.push(`Charms: ${i.letters} x AED ${LETTER_PRICE}`);
  if (i.occasion) out.push("Occasion: " + i.occasion);
  if (i.note) out.push((i.id === GIFT_ID ? "Gift note: " : "Card message: ") + i.note);
  i.summaryLines.forEach(t => out.push(t));
  return out;
}
/* "add X for AED Y and unlock <bundle>" rows: one tap adds the matching single item */
function upsells() {
  const units = bagUnits();
  return PR.KINDS.map(k => PR.marginal(units, k)).filter(m => m.price < m.single && m.unlocks);
}
function matchFor(p) {              // colour and size borrowed from the gear already in the bag, where the product makes them
  const ref = [...bag].reverse().find(i => i.kind && i.color) || {};
  const colours = coloursOf(p), alias = { "Sky Blue": "Light Blue", "Lilac": "Lilac Dream", "Cornflower Blue": "Light Blue", "Sunshine Yellow": "Light Blue" };
  let colour = colours.includes(ref.color) ? ref.color : (colours.includes(alias[ref.color]) ? alias[ref.color] : colours[0] || "");
  const sizes = sizesOf(p);
  let size = "";
  if (sizes.length) {
    size = sizes.includes(ref.size) ? ref.size : (sizes.includes("M") ? "M" : sizes[0]);
    if (!sizeOk(p, colour, size)) { const c = colours.find(c => sizeOk(p, c, size)); if (c) colour = c; else size = (p.variants[colour] || sizes)[0]; }
  }
  return { colour, size };
}
function addUpsell(kind) {
  const p = BY_KIND[kind]; if (!p) return;
  const m = matchFor(p);
  addToBag({ key: [p.id, m.colour, m.size, "", "", "", ""].join("|"), id: p.id, kind, name: p.full, price: p.price, qty: 1, image: colourPhoto(p, m.colour) || p.images[0], color: m.colour, size: m.size }, { quiet: true });
  toast(`Added: ${p.full}${m.colour ? ", " + m.colour : ""}${m.size ? ", size " + m.size : ""}`);
}
function renderBag() {
  const count = bagCount(), math = bagMath();
  $$("[data-bag-count]").forEach(el => { el.textContent = count; el.hidden = count === 0; });
  $$("[data-bag-sr]").forEach(el => { el.textContent = `Bag, ${plural(count, "item")}`; });
  bagItems.textContent = "";
  bag.forEach(i => {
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
    if (i.from3d) { const t = document.createElement("li"); t.className = "tag3d"; t.textContent = "Designed in the 3D Studio"; specs.append(t); }
    lineDetails(i).filter(t => !(i.id === GIFT_ID && /^(Occasion|Gift note): /.test(t))).forEach(t => { const s = document.createElement("li"); s.textContent = t; specs.append(s); });
    if (i.id === GIFT_ID) {
      const ed = document.createElement("div"); ed.className = "line-gift";
      ed.innerHTML = `<label>Occasion type<select data-gift-occasion aria-label="Occasion type"><option value="">Choose occasion type</option>${GIFT_OCCASIONS.map(o => `<option${o === i.occasion ? " selected" : ""}>${esc(o)}</option>`).join("")}</select></label>` +
        `<label>Gift note / thank-you card message<textarea data-gift-note rows="2" maxlength="200" aria-label="Gift note / thank-you card message" placeholder="Write the message for the thank-you card…">${esc(i.note || "")}</textarea></label>`;
      $(".line-main", li).insertBefore(ed, $(".line-row", li));
    }
    li.dataset.key = i.key;
    bagItems.append(li);
  });
  const empty = bag.length === 0;
  $("#bagEmpty").hidden = !empty; $("#bagDelivery").hidden = empty; $("#bagFoot").hidden = empty;

  /* one-tap bundle upsells */
  const ups = empty ? [] : upsells();
  bagUpsells.hidden = !ups.length;
  bagUpsells.innerHTML = ups.length ? `<h3>${icon("gift")}Complete the set and save</h3>` + ups.map(m => `<div class="upsell" data-upsell="${m.kind}">
      <img src="${BY_KIND[m.kind].images[0]}" alt="" width="56" height="56" loading="lazy">
      <p>Add a <b>${esc(PR.LABELS[m.kind])}</b> for <s>${aed(m.single)}</s> <b>${aed(m.price)}</b> and unlock <b>${esc(m.unlocks.name)}</b></p>
      <button type="button" class="btn btn-butter btn-sm" data-upsell-add="${m.kind}" aria-label="Add a ${esc(PR.LABELS[m.kind])} for ${aed(m.price)}">${icon("plus")}Add</button>
    </div>`).join("") : "";

  /* auto-applied bundles, struck original sum, bundle total and saving */
  const hasDeal = math.saving > 0;
  bagBundle.hidden = !hasDeal;
  bagBundle.innerHTML = hasDeal ? `<p class="bundle-name">${icon("gift")}<span>Bundle applied: <b data-bundle-names>${esc(math.names.join(" + "))}</b></span></p>
    <p class="bundle-row"><span>Items at single prices</span><s>${aed(math.original)}</s></p>
    <p class="bundle-row bundle-save"><span>You save</span><b data-bag-saving>${aed(math.saving)}</b></p>` : "";
  const was = $("#bagWas"); was.hidden = !hasDeal; was.textContent = hasDeal ? aed(math.original) : "";
  $("#bagTotal").textContent = aed(math.total);
  $("#waCheckout").href = whatsappUrl();
  refreshPrices();
}
bagItems.addEventListener("click", e => {
  const li = e.target.closest(".line"); if (!li) return;
  const idx = bag.findIndex(i => i.key === li.dataset.key); if (idx < 0) return;
  const step = e.target.closest("[data-step]");
  if (step) {
    const dir = Number(step.dataset.step);
    bag[idx].qty = Math.min(Math.max(bag[idx].qty + dir, 1), 20);
    saveBag(); renderBag();
    const again = $$(".line", bagItems)[idx]; if (again) $(`[data-step="${dir}"]`, again).focus();
    return;
  }
  if (e.target.closest("[data-remove]")) {
    const [gone] = bag.splice(idx, 1);
    saveBag(); renderBag();
    toast(`Removed ${gone.name}`, { label: "Undo", fn: () => { bag.splice(Math.min(idx, bag.length), 0, gone); saveBag(); renderBag(); } });
    ($("[data-remove]", bagItems) || $("[data-close]", bagDialog)).focus();
  }
});
/* gift wrap: occasion + note stay editable in the bag (and so at checkout, which sits in the same drawer) */
function updateGift(el) {
  const li = el.closest(".line"); if (!li) return;
  const item = bag.find(i => i.key === li.dataset.key); if (!item) return;
  if (el.matches("[data-gift-occasion]")) item.occasion = clip(el.value, 40);
  if (el.matches("[data-gift-note]")) item.note = clip(el.value, 200);
  item.key = [item.id, item.color, item.size, item.style, item.petName, item.letterStyle, item.note, item.occasion || ""].join("|");
  li.dataset.key = item.key;
  saveBag();
}
bagItems.addEventListener("change", e => { if (e.target.matches("[data-gift-occasion]")) updateGift(e.target); });
bagItems.addEventListener("input", e => { if (e.target.matches("[data-gift-note]")) updateGift(e.target); });
bagUpsells.addEventListener("click", e => { const b = e.target.closest("[data-upsell-add]"); if (b) { addUpsell(b.dataset.upsellAdd); ($("[data-upsell-add]", bagUpsells) || $("#waCheckout")).focus(); } });
/* delivery details are collected by the checkout form (checkout.js) */

/* ------------------------------------------------------------------ WhatsApp order */
function orderText() {
  const math = bagMath();
  const L = ["Hi Pawstel! I would like to place this order:", ""];
  bag.forEach((i, n) => {
    L.push(`${n + 1}. ${i.name} x${i.qty}${i.from3d ? " (designed in the 3D Studio)" : ""}`);
    lineDetails(i).forEach(d => L.push("   " + d));
    L.push(`   Line total: ${aed(i.price * i.qty)}`);
    L.push("");
  });
  if (math.saving > 0) {
    L.push(`Items at single prices: ${aed(math.original)}`);
    math.bundles.forEach(b => L.push(`Bundle applied: ${PR.bundleLabel(b)} (${aed(b.price)}${b.count > 1 ? " each" : ""} instead of ${aed(b.was)})`));
    L.push(`You save: ${aed(math.saving)}`);
    L.push("");
  }
  L.push("Delivery emirate: " + (prefs.emirate || "to be confirmed"));
  if (prefs.note.trim()) L.push("Delivery note: " + clip(prefs.note, 300));
  const ship = math.total > 0 && math.total < 150 ? 20 : 0;
  if (ship) L.push(`Subtotal: ${aed(math.total)}`);
  L.push(ship ? "Delivery: AED 20" : "Shipping: Free");
  L.push(`Total: ${aed(math.total + ship)}`);
  return L.join("\n");
}
function whatsappUrl() {
  if (!bag.length) return WHATSAPP_FALLBACK;
  return `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(orderText())}`;
}
$("#waFallback").addEventListener("click", () => {
  // The fallback link cannot carry text, so put the order on the clipboard for pasting.
  if (bag.length && navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(orderText()).then(() => toast("Order copied. Paste it into the WhatsApp chat."), () => {});
  }
});
if (ZIINA_URL) {
  const a = document.createElement("a");
  a.className = "btn btn-butter btn-lg btn-block"; a.href = ZIINA_URL; a.target = "_blank"; a.rel = "noopener";
  a.textContent = "Pay Now with Ziina";
  $("#ziinaSlot").append(a);
}

/* ------------------------------------------------------------------ 3D studio embed */
const frame = $("#studioFrame");
let frameH = 0, frameT = 0;
const frameCap = () => window.matchMedia("(max-width: 860px)").matches
  ? Math.max(520, Math.min(window.innerHeight - 92, 760))       // leaves room for the header (the bottom nav steps aside while the studio is on screen)
  : Math.max(600, Math.min(window.innerHeight - 140, 860));     // the whole studio, with its Add to Bag bar, fits one screen
function setFrameHeight(h) {
  const next = Math.max(520, Math.min(Math.round(h) || 0, frameCap()));
  if (Math.abs(next - frameH) < 8) return;          // ignore jitter from the designer's observer
  frameH = next; frame.style.height = next + "px";
  queueFrame();
}
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { frame.src = frame.dataset.src; io.disconnect(); } }, { rootMargin: "900px 0px" });
  io.observe(frame);
} else frame.src = frame.dataset.src;

const STUDIO_COLOUR = { "Lilac Dream": "Lilac Dream", "Yellow": "Sunshine Yellow", "Blue": "Cornflower Blue" };
const STUDIO_SIZE = s => (String(s || "").trim().toUpperCase().match(/^(XS|XL|S|M|L)(?![A-Z])/) || [""])[0];
/* The studio posts its design as parts (collar, leash, harness, holder). Each part becomes a normal single line,
   so the bag prices studio designs and shop items together and finds the best bundle across both. */
function addStudioDesign(d) {
  const parts = Array.isArray(d.parts) ? d.parts.slice(0, 4) : [];
  if (d.checkoutHandoff) {                   // "Pay with Ziina" handoff: never add the same design twice
    const pet0 = cleanName(d.petName), size0 = STUDIO_SIZE(d.size), col0 = STUDIO_COLOUR[d.color] || clip(d.color, 40);
    const ct0 = clip(d.charmText, 110), ls0 = clip(d.letterStyle, 30), w0 = Array.isArray(d.parts) ? d.parts : [];
    const keys = w0.filter(pt => pt && BY_KIND[pt.kind]).map(pt => { const ch = Math.min(Math.max(Math.round(Number(pt.charms) || 0), 0), 12); const c = pt.kind === "holder" ? clip(pt.color, 40) : col0; return ["3d", pt.kind, c, pt.kind === "holder" ? "" : size0, ch ? pet0 + "/" + ct0 : "", ls0].join("|"); });
    if (keys.length && keys.every(k => bag.some(i => i.key === k))) { openDialog(bagDialog); return; }
  }
  const pet = cleanName(d.petName), size = STUDIO_SIZE(d.size), colour = STUDIO_COLOUR[d.color] || clip(d.color, 40);
  const charmText = clip(d.charmText, 110), letterStyle = clip(d.letterStyle, 30);
  let added = 0;
  parts.forEach(part => {
    const kind = part && part.kind, p = BY_KIND[kind]; if (!p) return;
    const charms = Math.min(Math.max(Math.round(Number(part.charms) || 0), 0), 12);
    const col = kind === "holder" ? clip(part.color, 40) : colour;
    addToBag({
      key: ["3d", kind, col, kind === "holder" ? "" : size, charms ? pet + "/" + charmText : "", letterStyle].join("|"),
      id: p.id, kind, name: p.full, qty: 1, from3d: true,
      image: colourPhoto(p, col) || p.images[0],
      color: col, size: kind === "holder" ? "" : size,
      petName: charms && pet ? pet : "", letterStyle: charms ? letterStyle : "", letters: charms,
      summaryLines: charms && charmText ? ["Charms: " + charmText] : []
    }, { quiet: true });
    added++;
  });
  if (added) openDialog(bagDialog);
}
window.addEventListener("message", e => {
  if (e.source !== frame.contentWindow) return;      // only the embedded designer may talk to the bag
  const d = e.data; if (!d || typeof d !== "object") return;
  if (d.type === "PAWSTEL_DESIGNER_HEIGHT") {
    clearTimeout(frameT); const h = Number(d.height);
    frameT = setTimeout(() => setFrameHeight(h), 120);
  }
  if (d.type === "PAWSTEL_ADD_TO_BAG" && d.item && typeof d.item === "object") addStudioDesign(d.item);
});
window.addEventListener("resize", () => { if (frameH) { const h = frameH; frameH = 0; setFrameHeight(Math.max(h, frameCap())); } });

/* ------------------------------------------------------------------ hero video */
/* Always plays by itself, with no button. When the browser refuses (iPhone Low Power Mode, for one),
   a light moving picture of the same clip stands in until a tap lets the real video start. */
const video = $("#heroVideo");
let heroStandIn = null;
function showHeroStandIn() {
  if (heroStandIn) return;
  const img = heroStandIn = new Image();
  img.className = "hero-video"; img.alt = ""; img.setAttribute("aria-hidden", "true");
  img.onload = () => { if (heroStandIn === img && video.paused) video.after(img); };
  img.onerror = () => { if (heroStandIn === img) heroStandIn = null; };
  img.src = video.clientWidth < video.clientHeight ? "assets/brand/hero-loop-phone.webp" : "assets/brand/hero-loop-wide.webp";
}
function playHero() {
  if (!video.paused || document.hidden) return;
  video.muted = true;
  const pr = video.play();
  if (pr && pr.catch) pr.catch(err => { if (err && err.name === "NotAllowedError") showHeroStandIn(); });
}
video.addEventListener("playing", () => { if (heroStandIn) { heroStandIn.remove(); heroStandIn = null; } });
video.addEventListener("canplay", playHero);
["touchend", "pointerup", "click", "keydown"].forEach(t => window.addEventListener(t, playHero, { passive: true, capture: true }));
document.addEventListener("visibilitychange", playHero);
window.addEventListener("pageshow", playHero);
playHero();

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

/* ------------------------------------------------------------------ lightbox: size guide + enlarged graphics (zoom, pan, Esc) */
const lbImg = $("#lbImg"), lbScroll = $("#lbScroll"), lbLevel = $("#lbLevel"), lbIn = $("#lbIn"), lbOut = $("#lbOut");
const LB_STEPS = [1, 1.5, 2, 3, 4];
let lbZoom = 1, lbBase = 0;
function lbFit() {
  const ref = lbImg.hidden && lbCharts.length ? lbCharts[0] : null;
  const nw = ref ? ref.w : Number(lbImg.getAttribute("width")) || lbImg.naturalWidth || 864, nh = ref ? ref.h : Number(lbImg.getAttribute("height")) || lbImg.naturalHeight || 1231;
  const cs = getComputedStyle(lbScroll);
  const availW = lbScroll.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const availH = lbScroll.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  lbBase = Math.max(160, Math.min(availW, Math.max(availH * nw / nh, Math.min(availW, 560)), nw * 1.5));
}
function lbApply(focus) {
  const before = lbImg.getBoundingClientRect();
  const fx = focus ? (focus.x - before.left) / before.width : .5, fy = focus ? (focus.y - before.top) / before.height : 0;
  lbImg.style.width = Math.round(lbBase * lbZoom) + "px";
  lbImg.classList.toggle("zoomed", lbZoom > 1);
  if (lbStack && !lbStack.hidden) $$("img", lbStack).forEach(im => { im.style.width = Math.round(lbBase * lbZoom) + "px"; im.classList.toggle("zoomed", lbZoom > 1); });
  lbLevel.textContent = Math.round(lbZoom * 100) + "%";
  lbOut.disabled = lbZoom <= LB_STEPS[0]; lbIn.disabled = lbZoom >= LB_STEPS[LB_STEPS.length - 1];
  if (!focus) return;
  const after = lbImg.getBoundingClientRect();
  lbScroll.scrollLeft += after.left + after.width * fx - focus.x;
  lbScroll.scrollTop += after.top + after.height * fy - focus.y;
}
function lbSet(z, focus) {
  if (!focus) { const box = lbScroll.getBoundingClientRect(); focus = { x: box.left + box.width / 2, y: box.top + box.height / 2 }; }
  lbZoom = Math.min(Math.max(z, LB_STEPS[0]), LB_STEPS[LB_STEPS.length - 1]); lbApply(focus);
}
function lbStep(dir, focus) {
  const i = LB_STEPS.findIndex(s => s >= lbZoom - .01);
  lbSet(LB_STEPS[Math.min(Math.max((i < 0 ? 0 : i) + dir, 0), LB_STEPS.length - 1)], focus);
}
/* size guide lightbox: one chart, or collar + harness charts stacked with jump tabs */
const lbTabs = $("#lbTabs"), lbStack = $("#lbStack");
let lbCharts = [];
function lbShowChart(g) {
  lbImg.src = g.src; lbImg.alt = g.alt || ""; lbImg.width = g.w; lbImg.height = g.h;
}
function openSizeGuide(keys) {
  const charts = (keys || "").split(",").map(k => k.trim() === "harness" ? HARNESS_CHART : k.trim() === "collar" ? COLLAR_CHART : null).filter(Boolean);
  const list = charts.length ? charts : [COLLAR_CHART, HARNESS_CHART];   // general links (nav, menu, FAQ, footer) show both
  lbCharts = list;
  const both = list.length > 1;
  lbTabs.hidden = !both; lbStack.hidden = !both; lbImg.hidden = both;
  if (both) {
    lbStack.innerHTML = list.map(g => `<figure class="lb-fig" id="lbFig-${g.key}"><figcaption>${g.label}</figcaption><img src="${g.src}" alt="${g.alt}" width="${g.w}" height="${g.h}" decoding="async"></figure>`).join("");
    lbTabs.innerHTML = list.map((g, i) => `<button type="button" role="tab" data-lb-jump="${g.key}" aria-selected="${i === 0}">${g.label}</button>`).join("");
  } else lbShowChart(list[0]);
  if (menuDialog.open) closeDialog(menuDialog);
  openDialog(lbDialog, { stack: true });
  $("#lbTitle").textContent = both ? "Size Guides" : list[0].label;
  $("#lbTip").hidden = false;
  $("#lbTip span").textContent = list.length === 1 && list[0] === HARNESS_CHART
    ? "Use a soft tape measure around the neck and the widest part of the chest. In between two sizes? Size up for the most comfort."
    : "Measure their neck with a soft tape and keep two fingers between the tape and the neck. In between two sizes? Take the larger one.";
  lbDialog.classList.toggle("lb-multi", both);
  lbZoom = 1; lbFit(); lbApply(); lbScroll.scrollTop = 0; lbScroll.scrollLeft = 0;
}
function openLightbox({ src, alt, w, h, title, tip }) {
  lbCharts = []; lbTabs.hidden = true; lbStack.hidden = true; lbStack.innerHTML = ""; lbImg.hidden = false; lbDialog.classList.remove("lb-multi");
  $("#lbTip span").textContent = "Measure their neck with a soft tape and keep two fingers between the tape and the neck. In between two sizes? Take the larger one.";
  lbImg.src = src; lbImg.alt = alt || ""; lbImg.width = w; lbImg.height = h;
  $("#lbTitle").textContent = title || "Image viewer";
  $("#lbTip").hidden = !tip;
  if (menuDialog.open) closeDialog(menuDialog);
  openDialog(lbDialog, { stack: true });
  lbZoom = 1; lbFit(); lbApply(); lbScroll.scrollTop = 0; lbScroll.scrollLeft = 0;
}
document.addEventListener("click", e => {
  if (e.target.closest("[data-size-guide]")) {
    e.preventDefault();
    return openSizeGuide(e.target.closest("[data-size-guide]").getAttribute("data-size-guide"));
  }
  if (e.target.closest("[data-about]")) {
    e.preventDefault();
    const fromMenu = menuDialog.open && menuDialog.contains(e.target.closest("[data-about]"));
    if (fromMenu) openers.set(menuDialog, openers.get(menuDialog) || menuDialog);   // after closing About Us, focus returns to the menu button
    if (menuDialog.open) closeDialog(menuDialog);
    if (aboutDialog && !aboutDialog.open) { openDialog(aboutDialog); aboutDialog.querySelector(".about-scroll").scrollTop = 0; }
    return;
  }
  const b = e.target.closest("[data-lightbox]");
  if (b) openLightbox({ src: b.dataset.lightbox, alt: b.dataset.lightboxAlt, w: Number(b.dataset.lightboxW) || 1000, h: Number(b.dataset.lightboxH) || 1000, title: "Collar materials, up close" });
});
lbTabs.addEventListener("click", e => {
  const b = e.target.closest("[data-lb-jump]"); if (!b) return;
  $$("[data-lb-jump]", lbTabs).forEach(x => x.setAttribute("aria-selected", String(x === b)));
  const fig = $("#lbFig-" + b.dataset.lbJump, lbStack); if (!fig) return;
  lbScroll.scrollTo({ top: lbScroll.scrollTop + fig.getBoundingClientRect().top - lbScroll.getBoundingClientRect().top - 8, behavior: reducedMotion.matches ? "auto" : "smooth" });
});
lbIn.addEventListener("click", () => lbStep(1));
lbOut.addEventListener("click", () => lbStep(-1));
let lbDragged = false;
lbScroll.addEventListener("click", e => {
  if (lbDragged) { lbDragged = false; return; }
  if (e.target === lbImg || (lbStack && lbStack.contains(e.target) && e.target.tagName === "IMG")) lbSet(lbZoom > 1 ? 1 : 2, { x: e.clientX, y: e.clientY });   // tap the image to zoom in and out
  else closeDialog(lbDialog);                                                             // tap the dark area to close
});
lbScroll.addEventListener("wheel", e => {
  if (e.ctrlKey || e.metaKey) { e.preventDefault(); lbSet(lbZoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), { x: e.clientX, y: e.clientY }); }
}, { passive: false });
lbScroll.addEventListener("keydown", e => {
  if (e.key === "+" || e.key === "=") { e.preventDefault(); lbStep(1); }
  if (e.key === "-" || e.key === "_") { e.preventDefault(); lbStep(-1); }
  if (e.key === "0") { e.preventDefault(); lbSet(1); }
});
/* mouse drag to pan; two-finger pinch to zoom on touch */
let lbDrag = null; const lbTouches = new Map(); let lbPinch = null;
lbScroll.addEventListener("pointerdown", e => {
  if (e.pointerType === "mouse") { if (e.button === 0 && lbZoom > 1) lbDrag = { x: e.clientX, y: e.clientY, l: lbScroll.scrollLeft, t: lbScroll.scrollTop }; return; }
  lbTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (lbTouches.size === 2) { const [a, b] = [...lbTouches.values()]; lbPinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: lbZoom }; }
});
lbScroll.addEventListener("pointermove", e => {
  if (lbDrag) {
    const dx = e.clientX - lbDrag.x, dy = e.clientY - lbDrag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) lbDragged = true;
    lbScroll.scrollLeft = lbDrag.l - dx; lbScroll.scrollTop = lbDrag.t - dy; return;
  }
  if (!lbTouches.has(e.pointerId)) return;
  lbTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (lbPinch && lbTouches.size === 2) {
    const [a, b] = [...lbTouches.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
    lbDragged = true;
    lbSet(lbPinch.z * d / lbPinch.d, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  }
});
const lbEnd = e => { lbDrag = null; lbTouches.delete(e.pointerId); if (lbTouches.size < 2) lbPinch = null; if (e.pointerType !== "mouse") setTimeout(() => { lbDragged = false; }, 60); };
["pointerup", "pointercancel", "pointerleave"].forEach(t => lbScroll.addEventListener(t, lbEnd));
window.addEventListener("resize", () => { if (lbDialog.open) { lbFit(); lbApply(); } });

/* ------------------------------------------------------------------ header, stage pills, bottom nav */
const bar = $("#siteBar");
let ticking = false;
function onFrame() {
  ticking = false;
  bar.classList.toggle("scrolled", window.scrollY > 24);
  /* on phones the studio has its own order bar at the bottom, so the floating nav steps aside while the studio covers it */
  const r = frame.getBoundingClientRect();
  document.body.classList.toggle("in-studio", r.top < window.innerHeight - 170 && r.bottom > window.innerHeight - 86);
}
const queueFrame = () => { if (!ticking) { ticking = true; requestAnimationFrame(onFrame); } };
window.addEventListener("scroll", queueFrame, { passive: true });
window.addEventListener("resize", queueFrame, { passive: true });
onFrame();

if ("IntersectionObserver" in window) {
  /* which shop stage is on screen */
  const pills = $$("#stageNav a"), stageSeen = new Map();
  const po = new IntersectionObserver(es => {
    es.forEach(e => stageSeen.set(e.target.id, e.isIntersecting));
    let current = ""; STAGES.forEach(id => { if (stageSeen.get(id)) current = current || id; });
    pills.forEach(a => {
      const on = a.dataset.stage === current;
      if (on) { a.setAttribute("aria-current", "true"); const nav = a.parentElement; if (nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: a.offsetLeft - nav.clientWidth / 2 + a.offsetWidth / 2, behavior: reducedMotion.matches ? "auto" : "smooth" }); }
      else a.removeAttribute("aria-current");
    });
  }, { rootMargin: "-35% 0px -55% 0px" });
  STAGES.forEach(id => { const el = document.getElementById(id); if (el) po.observe(el); });

  const tabLinks = $$(".tabbar a[data-tab]"), seen = new Map(), ids = ["top", "shop", "studio"];
  const so = new IntersectionObserver(es => {
    es.forEach(e => seen.set(e.target.id, e.isIntersecting));
    let current = ""; ids.forEach(id => { if (seen.get(id)) current = id; });
    tabLinks.forEach(a => { if (a.dataset.tab === current) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
  }, { rootMargin: "-45% 0px -50% 0px" });
  ids.forEach(id => { const el = document.getElementById(id); if (el) so.observe(el); });
}

/* FAQ: one answer open at a time (for browsers without <details name>) */
$$(".acc details").forEach(d => d.addEventListener("toggle", () => { if (d.open) $$(".acc details").forEach(o => { if (o !== d) o.open = false; }); }));

$("#year").textContent = new Intl.DateTimeFormat("en", { year: "numeric" }).format(new Date());

/* ------------------------------------------------------------------ boot */
renderShop();
document.dispatchEvent(new Event("pawstel:shop"));
renderBag();
window.addEventListener("storage", e => { if (e.key === STORE_KEY) { bag = loadBag(); renderBag(); } });

/* small hooks for QA and for the console */
window.PawstelShop = { get bag() { return bag; }, bagMath, orderText, openPopup, addStudioDesign, openBag() { openDialog(bagDialog); }, clear() { bag = []; saveBag(); renderBag(); } };

/* pups marquee: load the whole rail (clones included) just before it scrolls into view, so no blank card ever slides in */
(() => {
  const rail = $(".pup-rail"); if (!rail) return;
  const wake = () => $$(".pup-rail img[loading=lazy]").forEach(i => { i.loading = "eager"; });
  if (!("IntersectionObserver" in window)) return wake();
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { wake(); io.disconnect(); } }, { rootMargin: "900px 0px" });
  $$(".pup-rail").forEach(r => io.observe(r));
})();

/* v13 pups marquees: on iPhone/iPad (incl. Instagram in-app browser) a CSS-transformed marquee track wider than the
   GPU texture limit (~8192 device px) can paint as a blank strip. There the loop runs on margin-left via rAF instead. */
(() => {
  const rails = $$(".pup-marquee"); if (!rails.length) return;
  rails.forEach(r => $$("img", r).forEach(i => { i.loading = "eager"; }));
  const ua = navigator.userAgent || "";
  const isIOS = /iP(hone|ad|od)/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (!isIOS) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  rails.forEach(rail => {
    const track = $(".pup-track", rail), first = $(".pup-set", rail);
    if (!track || !first) return;
    rail.classList.add("pup-js");
    let x = 0, last = 0, paused = false;
    const speed = 42; // px per second
    const step = t => {
      if (!last) last = t;
      const dt = Math.min(64, t - last); last = t;
      if (!paused && !reduced.matches && !rail.classList.contains("is-paused")) {
        x -= speed * dt / 1000;
        const w = first.getBoundingClientRect().width;
        if (w > 0 && -x >= w) x += w;
        track.style.marginLeft = x.toFixed(2) + "px";
      }
      requestAnimationFrame(step);
    };
    rail.addEventListener("touchstart", () => { paused = true; }, { passive: true });
    rail.addEventListener("touchend", () => { setTimeout(() => { paused = false; }, 1200); }, { passive: true });
    requestAnimationFrame(step);
  });
})();

/* customer reviews: swipe on a phone, arrows and dots elsewhere. It moves on by itself every 7 seconds while nobody
   points at it, and stops for good at the first touch, click, scroll or key, so no review moves away while it is read. */
(() => {
  const rail = $("#rvRail"), nav = $("#rvNav"), dots = $("#rvDots"); if (!rail || !nav || !dots) return;
  const cards = $$(".rv-card", rail); let at = 0, auto = !reducedMotion.matches, seen = false, over = false;
  const left = i => cards[i].offsetLeft - cards[0].offsetLeft;
  const stops = () => { const max = rail.scrollWidth - rail.clientWidth; let n = cards.findIndex((c, i) => left(i) >= max - 4); return n < 0 ? cards.length : n + 1; };
  const go = i => { const n = stops(); at = Math.min(Math.max(i, 0), n - 1); rail.scrollTo({ left: left(at), behavior: reducedMotion.matches ? "auto" : "smooth" }); };
  const paint = () => {
    const n = stops(), x = rail.scrollLeft; at = 0;
    for (let i = 1; i < n; i++) if (Math.abs(left(i) - x) < Math.abs(left(at) - x)) at = i;
    if (x >= rail.scrollWidth - rail.clientWidth - 4) at = n - 1;
    if (dots.childElementCount !== n) dots.innerHTML = Array.from({ length: n }, (_, i) => `<button type="button" data-dot="${i}" aria-label="Show review ${i + 1}"></button>`).join("");
    [...dots.children].forEach((b, i) => b.setAttribute("aria-current", String(i === at)));
    $("[data-rv='-1']", nav).disabled = at === 0; $("[data-rv='1']", nav).disabled = at === n - 1;
    nav.hidden = n < 2;
  };
  const stop = () => { auto = false; };
  nav.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return; stop();
    go(b.dataset.rv ? at + Number(b.dataset.rv) : Number(b.dataset.dot));
  });
  rail.addEventListener("keydown", e => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); stop(); go(at + (e.key === "ArrowRight" ? 1 : -1)); } });
  ["pointerdown", "touchstart", "wheel", "focusin"].forEach(t => rail.addEventListener(t, stop, { passive: true }));
  const box = rail.closest(".rv-box");
  box.addEventListener("pointerenter", () => { over = true; }); box.addEventListener("pointerleave", () => { over = false; });
  let raf = 0; rail.addEventListener("scroll", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); }, { passive: true });
  window.addEventListener("resize", paint); paint();
  if ("IntersectionObserver" in window) new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; }, { threshold: .6 }).observe(rail);
  setInterval(() => { if (auto && seen && !over && !document.hidden && !$("dialog[open]")) go(at === stops() - 1 ? 0 : at + 1); }, 7000);
})();
})();
