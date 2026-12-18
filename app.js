/* Pawstel flagship storefront (pawstel.ae) v2. Static, zero build step. */
(() => {
"use strict";

/* ------------------------------------------------------------------ config */
const WHATSAPP_PHONE = "971543444881";
const WHATSAPP_FALLBACK = "https://wa.me/message/GEXG6PBFNRE2K1";
const ZIINA_URL = "";            // Paste the Ziina payment link here to show a "Pay Now with Ziina" button in the bag.
const LETTER_PRICE = 5;          // AED per letter charm, never discounted
const MAX_LETTERS = 10;          // same cap as the 3D studio
const STORE_KEY = "pawstel.bag.v1";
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

/* ------------------------------------------------------------------ colours */
const HEX = {
  "Lilac Dream": "#B39CCB", "Sunshine Yellow": "#EEC632", "Cornflower Blue": "#8A93D2",
  "Pastel Green": "#BCE3CF", "Light Blue": "#B5D9F3", "Baby Blue": "#B5D9F3",
  "Lilac": "#B39CCB", "Butter Yellow": "#F6E299", "Blush Pink": "#E5A7B6"
};
const LETTER_COLOURS = ["Rainbow mix", "Lilac", "Baby Blue", "Butter Yellow", "Blush Pink"];
const RAINBOW = ["#E5A7B6", "#F6E299", "#B5D9F3", "#B39CCB"];
const swatchStyle = c => c === "Rainbow mix"
  ? "background:conic-gradient(#E5A7B6 0 25%,#F6E299 0 50%,#B5D9F3 0 75%,#B39CCB 0)"
  : `background:${HEX[c] || "#ddd"}`;

/* ------------------------------------------------------------------ catalog */
const S5 = ["XS", "S", "M", "L", "XL"], S4 = ["XS", "S", "M", "L"], S3 = ["XS", "S/M", "L/XL"];
const CLASSIC = { "Lilac Dream": S4, "Sunshine Yellow": S4, "Cornflower Blue": S5 };   // XL is made in Cornflower Blue
const ALL5 = { "Lilac Dream": S5, "Sunshine Yellow": S5, "Cornflower Blue": S5 };

const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "collars", label: "Collars & Sets" },
  { id: "harness", label: "Harnesses & Leashes" },
  { id: "holders", label: "Poop Bag Holders" },
  { id: "bundles", label: "Bundles & Save" },
  { id: "charms", label: "Charms & Gifts" }
];

const PRODUCTS = [
  { id: "classic-collars", name: "Classic Collars", price: 105, cats: ["collars"],
    images: ["assets/products/classic-collars-1.jpg", "assets/products/classic-collars-2.jpg"],
    alt: "Three Pawstel collars in yellow, lilac and blue covered in water droplets",
    blurb: "Waterproof silicone-coated collar with a strong nylon core. Add their name in letter charms.",
    variants: CLASSIC, letters: true, catNote: true },
  { id: "pawstel-duo-offer", name: "Pawstel Duo Offer", price: 160, was: 184, cats: ["collars", "bundles"],
    images: ["assets/products/pawstel-duo-offer-1.jpg"],
    alt: "A dog on a beach rock wearing a name collar and matching lilac leash",
    blurb: "Collar and matching leash together.", includes: ["Classic collar", "Classic leash"],
    variants: CLASSIC, letters: true, catNote: true },
  { id: "classic-leashes", name: "Classic Leashes", price: 79, cats: ["harness"],
    images: ["assets/products/classic-leashes-1.jpg", "assets/products/classic-leashes-2.jpg"],
    alt: "Three Pawstel leashes hanging in yellow, lilac and blue",
    blurb: "Waterproof silicone-coated leash that rinses clean after the beach or pool.",
    variants: ALL5, letters: true, catNote: true },
  { id: "classic-dog-harness", name: "Classic Dog Harness", price: 130, cats: ["harness"],
    images: ["assets/products/classic-dog-harness-1.jpg", "assets/products/classic-dog-harness-2.jpg"],
    alt: "A white dog wearing a lilac Pawstel harness",
    blurb: "Waterproof silicone-coated harness with a strong nylon core.",
    variants: CLASSIC, catNote: true },
  { id: "pawstel-trio-offer", name: "Pawstel Trio Offer", price: 290, was: 314, cats: ["collars", "harness", "bundles"],
    images: ["assets/products/pawstel-trio-offer-1.jpg", "assets/products/pawstel-trio-offer-2.jpg"],
    alt: "A dog on a striped cushion wearing a yellow collar, harness and leash",
    blurb: "The full walk set in one colour.", includes: ["Classic collar", "Classic harness", "Classic leash"],
    variants: CLASSIC, letters: true, catNote: true },
  { id: "pawstel-harness-duo", name: "Pawstel Harness Duo (Harness + Leash)", price: 195, cats: ["harness", "bundles"],
    images: ["assets/products/classic-dog-harness-1.jpg", "assets/products/classic-leashes-1.jpg"],
    alt: "A white dog wearing a lilac Pawstel harness",
    blurb: "Harness and matching leash together.", includes: ["Classic harness", "Classic leash"],
    variants: CLASSIC, letters: true },
  { id: "ultimate-pawstel-full-set-bundle-offer", name: "Ultimate Pawstel Full Set - Bundle Offer", price: 335, was: 349, cats: ["collars", "harness", "holders", "bundles"],
    images: ["assets/products/ultimate-pawstel-full-set-bundle-offer-1.jpg", "assets/products/ultimate-pawstel-full-set-bundle-offer-2.jpg"],
    alt: "A blue collar, harness, leash and bone-shaped poop bag holder laid flat",
    blurb: "Everything for the walk, matched.", includes: ["Classic collar", "Classic harness", "Classic leash", "Poop bag holder", "2 free charms"],
    variants: { "Lilac Dream": S4, "Sunshine Yellow": S4, "Cornflower Blue": S5, "Baby Blue": S4 }, letters: true, freeCharms: true, catNote: true },
  { id: "collar-leash-holder-set-trio-offer", name: "Collar, Leash & Holder set - Trio Offer", price: 209, was: 219, cats: ["collars", "holders", "bundles"],
    images: ["assets/products/collar-leash-holder-set-trio-offer-1.jpg", "assets/products/collar-leash-holder-set-trio-offer-2.jpg"],
    alt: "A lilac collar and leash with a pink bone-shaped poop bag holder laid flat",
    blurb: "Collar, leash and a squishy poop bag holder.", includes: ["Classic collar", "Classic leash", "Poop bag holder", "2 free charms"],
    variants: CLASSIC, letters: true, freeCharms: true, catNote: true },
  { id: "harness-leash-holder-set-trio-offer", name: "Harness, Leash & Holder set - Trio Offer", price: 239, was: 254, cats: ["harness", "holders", "bundles"],
    images: ["assets/products/harness-leash-holder-set-trio-offer-1.jpg", "assets/products/harness-leash-holder-set-trio-offer-2.jpg"],
    alt: "A yellow harness and leash with a green bone-shaped poop bag holder laid flat",
    blurb: "Harness, leash and a squishy poop bag holder.", includes: ["Classic harness", "Classic leash", "Poop bag holder", "2 free charms"],
    variants: CLASSIC, letters: true, freeCharms: true },
  { id: "leash-holder-set-duo-offer", name: "Leash & Holder Set- Duo Offer", price: 129, was: 138, cats: ["harness", "holders", "bundles"],
    images: ["assets/products/leash-holder-set-duo-offer-1.jpg", "assets/products/leash-holder-set-duo-offer-2.jpg"],
    alt: "A blue leash with a blue bone-shaped poop bag holder laid flat",
    blurb: "Leash and a squishy poop bag holder.", includes: ["Classic leash", "Poop bag holder", "2 free charms"],
    variants: { "Lilac Dream": S3, "Sunshine Yellow": S3, "Cornflower Blue": S3 }, letters: true, freeCharms: true },
  { id: "bone-shaped-squishy-poop-bag-holders", name: "Bone-Shaped Squishy Poop Bag Holders", price: 59, cats: ["holders"],
    images: ["assets/products/bone-shaped-squishy-poop-bag-holders-1.jpg", "assets/products/bone-shaped-squishy-poop-bag-holders-2.jpg"],
    alt: "Bone-shaped silicone poop bag holders in blue, lilac and green decorated with cartoon charms",
    blurb: "Bone-shaped squishy silicone poop bag holder. Includes 2 free charms.", includes: ["Poop bag holder", "2 free charms"],
    colours: ["Pastel Green", "Light Blue", "Lilac Dream"], freeCharms: true },
  { id: "pawstel-duo-bundle-charmed-collar-leash-set", name: "Pawstel Duo Bundle - Charmed Collar & Leash set", price: 140, cats: ["collars", "bundles"],
    images: ["assets/products/pawstel-duo-bundle-charmed-collar-leash-set-1.jpg", "assets/products/pawstel-duo-bundle-charmed-collar-leash-set-2.jpg"],
    alt: "A dog wearing a blue collar and leash decorated with cartoon charms",
    blurb: "Collar and leash dressed with cartoon charms. Made in size M, Cornflower Blue.", includes: ["Charmed collar", "Charmed leash"],
    variants: { "Cornflower Blue": ["M"] } },
  { id: "personalized-pet-name", name: "Personalized Pet Name", price: 5, unit: "per letter", cats: ["charms"],
    images: ["assets/products/personalized-pet-name-1.jpg", "assets/products/personalized-pet-name-2.jpg"],
    alt: "A hand holding two Pawstel collars with names in letter charms by the sea",
    blurb: "Letter charms that spell their name. AED 5 per letter, never discounted.",
    nameOnly: true, sizes: S3, sizeLabel: "Letter size (match your gear)" },
  { id: "add-on-charms-collection", name: "Add-on Charms Collection", price: 3, unit: "each", cats: ["charms"],
    images: ["assets/products/add-on-charms-collection-1.jpg", "assets/products/add-on-charms-collection-2.jpg"],
    alt: "A smiling white cloud cartoon charm",
    blurb: "Cartoon and shape charms to add to your Pawstel gear.",
    styles: ["Checkered Heart", "Bone", "Rainbow Love", "Kawaii Cloud", "Strawberry Donut"] },
  { id: "festive-gift-box", name: "Festive Gift Box", price: 7, cats: ["charms"],
    images: ["assets/products/festive-gift-box-1.jpg"],
    alt: "A dog sniffing a festive gift box with a Pawstel collar inside",
    blurb: "Add a festive gift box to your order, with an optional message on the card.",
    giftNote: true }
];
const BY_ID = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
const coloursOf = p => p.variants ? Object.keys(p.variants) : (p.colours || []);
const sizesOf = p => p.variants ? [...new Set(Object.values(p.variants).flat())].sort((a, b) => S5.concat(S3).indexOf(a) - S5.concat(S3).indexOf(b)) : (p.sizes || []);
const sizeOk = (p, colour, size) => !p.variants || (p.variants[colour] || []).includes(size);
const saving = p => p.was ? p.was - p.price : 0;
const needsOptions = p => !!(p.variants || p.sizes || p.nameOnly);

/* ------------------------------------------------------------------ sizing (neck circumference, cm; exact ranges from the breed sizing chart) */
const SIZE_INFO = {
  XS: { min: 22, max: 27, group: "small cats and toy breeds", breeds: ["Cat", "Havanese", "Yorkshire Terrier", "Toy Poodle", "Pomeranian", "Maltese", "Chihuahua", "Miniature Dachshund"] },
  S:  { min: 26, max: 32, group: "medium-small breeds", breeds: ["Pug", "Cavalier King Charles Spaniel", "Yorkshire Terrier", "Miniature Pinscher", "Miniature Schnauzer", "Border Terrier", "Shih Tzu"] },
  M:  { min: 31, max: 40, group: "medium breeds", breeds: ["Welsh Corgi", "Cocker Spaniel", "Bichon Frise", "French Bulldog", "Boston Terrier", "Standard Dachshund", "Beagle"] },
  L:  { min: 39, max: 55, group: "large breeds", breeds: ["Afghan Hound", "Golden Retriever", "Basset Hound", "Beagle (large type)", "Irish Terrier", "Greyhound", "Schnauzer", "Weimaraner"] },
  XL: { min: 46, max: 66, group: "extra-large breeds", breeds: ["German Shepherd", "Doberman Pinscher", "Alaskan Malamute", "Rhodesian Ridgeback", "Great Dane", "Chow Chow", "Rottweiler", "English Bulldog"] }
};
const SIZE_SPAN = { "S/M": ["S", "M"], "L/XL": ["L", "XL"] };     // grouped sizes on some bundles show the combined range
function rangeOf(size) {
  const g = SIZE_SPAN[size];
  if (g) return [SIZE_INFO[g[0]].min, SIZE_INFO[g[1]].max];
  return SIZE_INFO[size] ? [SIZE_INFO[size].min, SIZE_INFO[size].max] : null;
}
const rangeText = (size, sep = "-") => { const r = rangeOf(size); return r ? r[0] + sep + r[1] : ""; };

/* ------------------------------------------------------------------ bag state */
function sanitizeItem(raw) {
  if (!raw || typeof raw !== "object") return null;
  const price = Number(raw.price), qty = Math.round(Number(raw.qty) || 1);
  if (!isFinite(price) || price < 0 || price > 5000) return null;
  const img = typeof raw.image === "string" && /^assets\/(products|gallery)\/[\w.-]+\.jpg$/.test(raw.image) ? raw.image : "assets/gallery/01.jpg";
  const item = {
    key: clip(raw.key || raw.id || "item", 200), id: clip(raw.id, 80), name: clip(raw.name, 90) || "Pawstel item",
    price, qty: Math.min(Math.max(qty, 1), 20), image: img,
    color: clip(raw.color, 40), size: clip(raw.size, 12), petName: clip(raw.petName, 24), letterStyle: clip(raw.letterStyle, 30),
    style: clip(raw.style, 40), note: clip(raw.note, 200), letters: Math.min(Math.max(Math.round(Number(raw.letters) || 0), 0), 40),
    addons: Array.isArray(raw.addons) ? raw.addons.slice(0, 6).map(a => clip(a, 40)).filter(Boolean) : [],
    summaryLines: Array.isArray(raw.summaryLines) ? raw.summaryLines.slice(0, 12).map(a => clip(a, 90).replace(/([^\s(])AED/g, "$1 AED").replace(/(\d)([A-Za-z])/g, "$1 $2")).filter(Boolean) : [],
    isCustom3D: !!raw.isCustom3D
  };
  return item;
}
function loadBag() {
  try { const a = JSON.parse(localStorage.getItem(STORE_KEY) || "[]"); return Array.isArray(a) ? a.map(sanitizeItem).filter(Boolean) : []; }
  catch (e) { return []; }
}
let bag = loadBag();
let prefs = (() => { try { const p = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}"); return { emirate: clip(p.emirate, 30), note: clip(p.note, 300) }; } catch (e) { return { emirate: "", note: "" }; } })();
const saveBag = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(bag)); } catch (e) { /* private mode: bag lives for this visit only */ } };
const savePrefs = () => { try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) {} };
const bagCount = () => bag.reduce((n, i) => n + i.qty, 0);
const bagTotal = () => bag.reduce((n, i) => n + i.price * i.qty, 0);

function addToBag(raw, { open = true } = {}) {
  const item = sanitizeItem(raw);
  if (!item) return;
  const found = bag.find(i => i.key === item.key);
  if (found) found.qty = Math.min(found.qty + item.qty, 20); else bag.push(item);
  saveBag(); renderBag();
  if (open) openDialog(bagDialog); else toast(`Added to bag: ${item.name}`, { label: "View Bag", fn: () => openDialog(bagDialog) });
}

/* ------------------------------------------------------------------ dialogs */
const bagDialog = $("#bagDialog"), qvDialog = $("#qvDialog"), menuDialog = $("#menuDialog"), lbDialog = $("#lbDialog");
function openDialog(d) {
  if (!d || d.open) return;
  $$("dialog[open]").forEach(o => { if (o !== d) { o.classList.remove("is-closing"); o.close(); } });
  d.classList.remove("is-closing");
  d.showModal();
  document.documentElement.classList.add("lock");
}
function closeDialog(d) {
  if (!d || !d.open || d.classList.contains("is-closing")) return;
  const done = () => { d.classList.remove("is-closing"); if (d.open) d.close(); };
  if (reducedMotion.matches) return done();
  d.classList.add("is-closing");
  setTimeout(done, 240);
}
[bagDialog, qvDialog, menuDialog, lbDialog].forEach(d => {
  d.addEventListener("cancel", e => { e.preventDefault(); closeDialog(d); });
  d.addEventListener("close", () => { if (!$("dialog[open]")) document.documentElement.classList.remove("lock"); });
  d.addEventListener("click", e => {
    if (e.target === d) return closeDialog(d);                    // backdrop
    if (e.target.closest("[data-close]")) closeDialog(d);         // close buttons and in-sheet links
  });
});
document.addEventListener("click", e => {
  if (e.target.closest("[data-open-bag]")) { e.preventDefault(); openDialog(bagDialog); }
  if (e.target.closest("[data-open-menu]")) { e.preventDefault(); openDialog(menuDialog); }
});
$("#menuBtn").addEventListener("click", () => openDialog(menuDialog));
$$("a", menuDialog).forEach(a => a.addEventListener("click", () => closeDialog(menuDialog)));

/* ------------------------------------------------------------------ toast */
const toastEl = $("#toast"); let toastTimer;
function toast(msg, action) {
  toastEl.textContent = "";
  const s = document.createElement("span"); s.textContent = msg; toastEl.append(s);
  if (action) { const b = document.createElement("button"); b.type = "button"; b.textContent = action.label; b.addEventListener("click", () => { toastEl.classList.remove("show"); action.fn(); }); toastEl.append(b); }
  toastEl.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove("show"), action ? 5200 : 2600);
}

/* ------------------------------------------------------------------ shop grid */
const grid = $("#productGrid"), tabs = $("#catTabs"), sortSel = $("#sortSel"), searchInput = $("#shopSearch");
const params = new URLSearchParams(location.search);
const view = {
  cat: CATEGORIES.some(c => c.id === params.get("cat")) ? params.get("cat") : "all",
  sort: ["featured", "low", "high", "value"].includes(params.get("sort")) ? params.get("sort") : "featured",
  q: clip(params.get("q") || "", 40)
};
const cardColour = {};   // product id -> colour picked on the card

tabs.innerHTML = CATEGORIES.map(c => `<button type="button" class="tab" data-cat="${c.id}" aria-pressed="false">${esc(c.label)}</button>`).join("");
sortSel.value = view.sort; searchInput.value = view.q;

function syncUrl() {
  const u = new URLSearchParams();
  if (view.cat !== "all") u.set("cat", view.cat);
  if (view.sort !== "featured") u.set("sort", view.sort);
  if (view.q) u.set("q", view.q);
  const qs = u.toString();
  try { history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash); } catch (e) {}
}

function visibleProducts() {
  let list = PRODUCTS.filter(p => view.cat === "all" || p.cats.includes(view.cat));
  const q = view.q.toLowerCase();
  if (q) list = list.filter(p => (p.name + " " + p.blurb + " " + (p.includes || []).join(" ") + " " + coloursOf(p).join(" ")).toLowerCase().includes(q));
  if (view.sort === "low") list = [...list].sort((a, b) => a.price - b.price);
  if (view.sort === "high") list = [...list].sort((a, b) => b.price - a.price);
  if (view.sort === "value") list = [...list].sort((a, b) => (saving(b) - saving(a)) || (b.cats.includes("bundles") - a.cats.includes("bundles")) || (b.price - a.price));
  return list;
}

const addLabel = p => p.nameOnly ? "Spell a Name" : needsOptions(p) ? "Choose Size" : p.styles ? "Choose Style" : p.giftNote ? "Add a Message" : "Add to Bag";
function cardHtml(p, i) {
  const colours = coloursOf(p), picked = cardColour[p.id];
  const note = p.includes ? p.includes.filter(x => !/free charms/.test(x)).join(" + ") : "";
  const badge = p.was ? `<span class="badge badge-save">Save ${aed(saving(p))}</span>` : (p.freeCharms ? `<span class="badge">2 free charms</span>` : "");
  const label = addLabel(p);
  return `<article class="card" data-id="${p.id}" style="--i:${i}">
    <div class="card-media">
      <button type="button" class="card-open" data-qv="${p.id}" aria-label="Quick view: ${esc(p.name)}">
        <img src="${p.images[0]}" alt="${esc(p.alt)}" width="800" height="1000" loading="lazy" decoding="async">
        ${p.images[1] ? `<img class="alt-img" src="${p.images[1]}" alt="" width="800" height="1000" loading="lazy" decoding="async">` : ""}
      </button>
      ${badge}
      <button type="button" class="card-add" data-add="${p.id}" aria-label="${esc(label)}: ${esc(p.name)}">${icon("plus")}<span>${esc(label)}</span></button>
    </div>
    <div class="card-body">
      <div class="card-row">
        <h3 class="card-name"><button type="button" data-qv="${p.id}">${esc(p.name)}</button></h3>
        <p class="price"><span>${aed(p.price)}</span>${p.was ? ` <s><span class="sr">was </span>${aed(p.was)}</s>` : ""}${p.unit ? ` <small>${esc(p.unit)}</small>` : ""}</p>
      </div>
      ${note ? `<p class="card-note">${esc(note)}</p>` : ""}
      ${colours.length ? `<div class="swatches" role="group" aria-label="Colour for ${esc(p.name)}">${colours.map(c =>
        `<button type="button" class="sw" data-colour="${esc(c)}" aria-pressed="${picked === c}" aria-label="${esc(c)}" title="${esc(c)}"><i style="${swatchStyle(c)}"></i></button>`).join("")}</div>` : ""}
    </div>
  </article>`;
}

function renderShop() {
  $$(".tab", tabs).forEach(t => t.setAttribute("aria-pressed", String(t.dataset.cat === view.cat)));
  const list = visibleProducts();
  grid.innerHTML = list.map((p, i) => cardHtml(p, i)).join("");
  $("#shopEmpty").hidden = list.length > 0;
  $("#resultCount").textContent = list.length === 1 ? "1 product" : `${list.length} products`;
}
function setCategory(cat, scroll) {
  view.cat = cat; renderShop(); syncUrl();
  const active = $(`.tab[data-cat="${cat}"]`, tabs);
  if (active && active.scrollIntoView) active.scrollIntoView({ block: "nearest", inline: "center", behavior: reducedMotion.matches ? "auto" : "smooth" });
  if (scroll) $("#shop").scrollIntoView();
}
tabs.addEventListener("click", e => { const t = e.target.closest(".tab"); if (t) setCategory(t.dataset.cat); });
sortSel.addEventListener("change", () => { view.sort = sortSel.value; renderShop(); syncUrl(); });
searchInput.addEventListener("input", () => { view.q = clip(searchInput.value, 40); renderShop(); syncUrl(); });
$("#clearSearch").addEventListener("click", () => { view.q = ""; searchInput.value = ""; view.cat = "all"; renderShop(); syncUrl(); });
document.addEventListener("click", e => {
  const l = e.target.closest("[data-cat-link]");
  if (l) { if (view.q) { view.q = ""; searchInput.value = ""; } setCategory(l.dataset.catLink); }
});

grid.addEventListener("click", e => {
  const sw = e.target.closest(".sw");
  if (sw) {
    const card = sw.closest(".card"); cardColour[card.dataset.id] = sw.dataset.colour;
    $$(".sw", card).forEach(b => b.setAttribute("aria-pressed", String(b === sw)));
    return;
  }
  const qv = e.target.closest("[data-qv]");
  if (qv) return openQuickView(qv.dataset.qv);
  const add = e.target.closest("[data-add]");
  if (add) {
    const p = BY_ID[add.dataset.add];
    if (needsOptions(p)) return openQuickView(p.id);
    if (p.styles || p.giftNote) return openQuickView(p.id);
    const colour = cardColour[p.id] || coloursOf(p)[0] || "";
    addToBag({ key: p.id + "|" + colour, id: p.id, name: p.name, price: p.price, qty: 1, image: p.images[0], color: colour }, { open: false });
  }
});

/* ------------------------------------------------------------------ quick view */
const qvBody = $("#qvBody");
let qv = null;   // { p, colour, size, name, letterColour, style, note, qty, img }

function openQuickView(id) {
  const p = BY_ID[id]; if (!p) return;
  const colours = coloursOf(p);
  qv = { p, colour: cardColour[id] || colours[0] || "", size: "", name: "", letterColour: LETTER_COLOURS[0], style: p.styles ? p.styles[0] : "", note: "", qty: 1, img: 0, tried: false };
  const sizes = sizesOf(p);
  if (sizes.length === 1) qv.size = sizes[0];
  renderQuickView();
  openDialog(qvDialog);
}
const qvLetters = () => qv.name.length;
const qvUnit = () => qv.p.nameOnly ? LETTER_PRICE * qvLetters() : qv.p.price + (qv.p.letters ? LETTER_PRICE * qvLetters() : 0);

function renderQuickView() {
  const p = qv.p, colours = coloursOf(p), sizes = sizesOf(p), showName = p.letters || p.nameOnly;
  qvBody.innerHTML = `
    <button class="icon-btn qv-close" type="button" data-close aria-label="Close quick view">${icon("close")}</button>
    <div class="qv-media">
      <img id="qvImg" src="${p.images[qv.img]}" alt="${esc(p.alt)}" width="800" height="1000">
      ${p.images.length > 1 ? `<div class="qv-thumbs" role="group" aria-label="Product photos">${p.images.map((src, i) =>
        `<button type="button" data-img="${i}" aria-pressed="${i === qv.img}" aria-label="Photo ${i + 1}"><img src="${src}" alt="" width="80" height="100"></button>`).join("")}</div>` : ""}
    </div>
    <div class="qv-info">
      <h2 id="qvName">${esc(p.name)}</h2>
      <p class="price price-lg"><span>${aed(p.price)}</span>${p.was ? ` <s><span class="sr">was </span>${aed(p.was)}</s> <em class="save">Save ${aed(saving(p))}</em>` : ""}${p.unit ? ` <small>${esc(p.unit)}</small>` : ""}</p>
      <p class="qv-blurb">${esc(p.blurb)}</p>
      ${p.includes ? `<ul class="qv-includes">${p.includes.map(x => `<li>${icon("check")}${esc(x)}</li>`).join("")}</ul>` : ""}

      ${colours.length ? `<fieldset class="opt"><legend>Colour <b id="qvColourName">${esc(qv.colour)}</b></legend>
        <div class="opt-row swatches-row">${colours.map(c => `<button type="button" class="sw sw-lg" data-colour="${esc(c)}" aria-pressed="${c === qv.colour}" aria-label="${esc(c)}" title="${esc(c)}"><i style="${swatchStyle(c)}"></i></button>`).join("")}</div></fieldset>` : ""}

      ${sizes.length ? `<fieldset class="opt"><legend>${esc(p.sizeLabel || "Size")} <b>neck in cm</b> <a class="text-link" href="#size-guide" data-close>Size guide</a></legend>
        <div class="opt-row">${sizes.map(s => { const ok = sizeOk(p, qv.colour, s); return `<button type="button" class="size-btn" data-size="${s}" aria-pressed="${s === qv.size}" aria-label="${s}, neck ${rangeText(s, " to ")} cm" ${ok ? "" : "disabled"}>${s}<small>${rangeText(s)} cm</small></button>`; }).join("")}</div>
        <p class="opt-help" id="qvSizeHelp"></p></fieldset>` : ""}

      ${p.styles ? `<fieldset class="opt"><legend>Charm style</legend>
        <div class="opt-row">${p.styles.map(s => `<button type="button" class="size-btn size-btn-wide" data-style="${esc(s)}" aria-pressed="${s === qv.style}">${esc(s)}</button>`).join("")}</div></fieldset>` : ""}

      ${showName ? `<div class="opt opt-name">
        <label for="qvPetName">${p.nameOnly ? "Pet name" : "Add their name (optional)"} <b>AED ${LETTER_PRICE} per letter</b></label>
        <div class="name-row">
          <input id="qvPetName" name="pet-name" type="text" inputmode="text" maxlength="${MAX_LETTERS}" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="MOCHI…" value="${esc(qv.name)}" aria-describedby="qvNameHelp">
          <span class="name-count" id="qvNameCount">0/${MAX_LETTERS}</span>
        </div>
        <p class="opt-help" id="qvNameHelp"></p>
        <div class="letter-colours" id="qvLetterColours" role="group" aria-label="Letter colour">${LETTER_COLOURS.map(c =>
          `<button type="button" class="lc" data-lc="${esc(c)}" aria-pressed="${c === qv.letterColour}"><i style="${swatchStyle(c)}"></i>${esc(c)}</button>`).join("")}</div>
      </div>` : ""}

      ${p.giftNote ? `<div class="opt"><label for="qvGift">Message on the card (optional)</label>
        <textarea id="qvGift" name="gift-message" rows="2" maxlength="160" autocomplete="off" placeholder="Happy birthday, Luna…"></textarea></div>` : ""}

      <p class="qv-error" id="qvError" role="alert" hidden></p>
      <div class="qv-foot">
        <div class="qv-buy">
          <div class="qty" role="group" aria-label="Quantity">
            <button type="button" data-qty="-1" aria-label="Decrease quantity">${icon("minus")}</button>
            <output id="qvQty" aria-live="polite">${qv.qty}</output>
            <button type="button" data-qty="1" aria-label="Increase quantity">${icon("plus")}</button>
          </div>
          <button type="button" class="btn btn-ink" id="qvAdd">Add to Bag <span id="qvTotal"></span></button>
        </div>
        <p class="qv-ship">${icon("truck")}Free UAE delivery in 3 to 5 business days</p>
      </div>
    </div>`;
  const nameInput = $("#qvPetName", qvBody);
  if (nameInput) nameInput.addEventListener("input", () => {
    const v = cleanName(nameInput.value); if (v !== nameInput.value) nameInput.value = v;
    qv.name = v; updateQuickView();
  });
  const gift = $("#qvGift", qvBody);
  if (gift) gift.addEventListener("input", () => { qv.note = gift.value; });
  $("#qvAdd", qvBody).addEventListener("click", submitQuickView);
  updateQuickView();
}

function updateQuickView() {
  const p = qv.p, n = qvLetters(), total = qvUnit() * qv.qty;
  if (p.variants && qv.size && !sizeOk(p, qv.colour, qv.size)) qv.size = "";
  $$(".sw", qvBody).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.colour === qv.colour)));
  const cn = $("#qvColourName", qvBody); if (cn) cn.textContent = qv.colour;
  $$("[data-size]", qvBody).forEach(b => { const ok = sizeOk(p, qv.colour, b.dataset.size); b.disabled = !ok; b.setAttribute("aria-pressed", String(b.dataset.size === qv.size)); });
  $$("[data-style]", qvBody).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.style === qv.style)));
  $$("[data-lc]", qvBody).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.lc === qv.letterColour)));
  $$("[data-img]", qvBody).forEach(b => b.setAttribute("aria-pressed", String(Number(b.dataset.img) === qv.img)));
  const img = $("#qvImg", qvBody); if (img && !img.src.endsWith(p.images[qv.img])) img.src = p.images[qv.img];
  const sh = $("#qvSizeHelp", qvBody);
  if (sh) {
    const bits = [];
    if (p.variants && sizesOf(p).some(s => !sizeOk(p, qv.colour, s))) {
      const missing = sizesOf(p).filter(s => !sizeOk(p, qv.colour, s));
      const where = Object.keys(p.variants).filter(c => missing.every(s => p.variants[c].includes(s)));
      bits.push(`${missing.join(", ")} comes in ${where.join(" and ")} only.`);
    }
    if (p.catNote) bits.push("XS also fits cats.");
    sh.textContent = bits.join(" ");
  }
  const nh = $("#qvNameHelp", qvBody), nc = $("#qvNameCount", qvBody);
  if (nc) nc.textContent = `${n}/${MAX_LETTERS}`;
  if (nh) nh.textContent = n
    ? (p.nameOnly ? `${n} ${n === 1 ? "letter" : "letters"} × AED ${LETTER_PRICE} = ${aed(n * LETTER_PRICE)}` : `+ AED ${LETTER_PRICE} × ${n} ${n === 1 ? "letter" : "letters"} = ${aed(n * LETTER_PRICE)}`)
    : "Letters A to Z, up to 10. Letter charms are never discounted.";
  $("#qvQty", qvBody).textContent = qv.qty;
  $("#qvTotal", qvBody).textContent = total ? aed(total) : "";
  if (qv.tried) validateQuickView();
}
function validateQuickView() {
  const p = qv.p, err = $("#qvError", qvBody); let msg = "", focus = null;
  if (sizesOf(p).length && !qv.size) { msg = "Choose a size to continue."; focus = $("[data-size]:not([disabled])", qvBody); }
  else if (p.nameOnly && !qvLetters()) { msg = "Type the name you want in letter charms."; focus = $("#qvPetName", qvBody); }
  err.textContent = msg; err.hidden = !msg;
  return { ok: !msg, focus };
}
function submitQuickView() {
  qv.tried = true;
  const v = validateQuickView();
  if (!v.ok) { if (v.focus) v.focus.focus(); return; }
  const p = qv.p, n = qvLetters(), hasName = (p.letters || p.nameOnly) && n > 0;
  const item = {
    id: p.id, name: p.name, price: qvUnit(), qty: qv.qty, image: p.images[0],
    color: qv.colour, size: qv.size, style: qv.style, note: qv.note,
    petName: hasName ? qv.name : "", letterStyle: hasName ? qv.letterColour : "", letters: hasName ? n : 0
  };
  item.key = [p.id, item.color, item.size, item.style, item.petName, item.letterStyle, item.note].join("|");
  closeDialog(qvDialog);
  setTimeout(() => addToBag(item), reducedMotion.matches ? 0 : 250);
}
qvBody.addEventListener("click", e => {
  if (!qv) return;
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.colour) { qv.colour = b.dataset.colour; cardColour[qv.p.id] = qv.colour; }
  else if (b.dataset.size) qv.size = b.dataset.size;
  else if (b.dataset.style) qv.style = b.dataset.style;
  else if (b.dataset.lc) qv.letterColour = b.dataset.lc;
  else if (b.dataset.img) qv.img = Number(b.dataset.img);
  else if (b.dataset.qty) qv.qty = Math.min(Math.max(qv.qty + Number(b.dataset.qty), 1), 20);
  else return;
  updateQuickView();
});

/* ------------------------------------------------------------------ bag drawer */
const bagItems = $("#bagItems");
function lineDetails(i) {
  const out = [];
  if (i.color) out.push("Colour: " + i.color);
  if (i.size) out.push("Size: " + i.size);
  if (i.style) out.push("Style: " + i.style);
  if (i.petName) out.push(`Pet name: ${i.petName}` + (i.letterStyle ? ` (${i.letterStyle} letters)` : "") + (i.letters && !i.isCustom3D ? `, ${i.letters} × AED ${LETTER_PRICE}` : ""));
  if (i.addons.length) out.push("Add-ons: " + i.addons.join(", "));
  if (i.note) out.push("Card message: " + i.note);
  if (i.isCustom3D) i.summaryLines.forEach(t => out.push(t));   // the studio's own price rows
  return out;
}
function renderBag() {
  const count = bagCount();
  $$("[data-bag-count]").forEach(el => { el.textContent = count; el.hidden = count === 0; });
  $$("[data-bag-sr]").forEach(el => { el.textContent = `Bag, ${count} ${count === 1 ? "item" : "items"}`; });
  bagItems.textContent = "";
  bag.forEach(i => {
    const li = document.createElement("li"); li.className = "line";
    li.innerHTML = `<img src="${esc(i.image)}" alt="" width="72" height="90" loading="lazy">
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
      <button type="button" class="icon-btn line-remove" data-remove aria-label="Remove item">${icon("trash")}</button>`;
    $(".line-name", li).textContent = i.name;
    $("[data-remove]", li).setAttribute("aria-label", "Remove " + i.name);
    const specs = $(".line-specs", li);
    if (i.isCustom3D) { const t = document.createElement("li"); t.className = "tag3d"; t.textContent = "Designed in the 3D studio"; specs.append(t); }
    lineDetails(i).forEach(t => { const s = document.createElement("li"); s.textContent = t; specs.append(s); });
    li.dataset.key = i.key;
    bagItems.append(li);
  });
  const empty = bag.length === 0;
  $("#bagEmpty").hidden = !empty; $("#bagDelivery").hidden = empty; $("#bagFoot").hidden = empty;
  $("#bagSubtotal").textContent = aed(bagTotal());
  $("#waCheckout").href = whatsappUrl();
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
const emirateSel = $("#bagEmirate"), noteArea = $("#bagNote");
if ([...emirateSel.options].some(o => o.value === prefs.emirate || o.text === prefs.emirate)) emirateSel.value = prefs.emirate;
noteArea.value = prefs.note;
emirateSel.addEventListener("change", () => { prefs.emirate = emirateSel.value; savePrefs(); $("#waCheckout").href = whatsappUrl(); });
noteArea.addEventListener("input", () => { prefs.note = noteArea.value.slice(0, 300); savePrefs(); $("#waCheckout").href = whatsappUrl(); });

/* ------------------------------------------------------------------ WhatsApp order */
function orderText() {
  const L = ["Hi Pawstel! I would like to place this order:", ""];
  bag.forEach((i, n) => {
    L.push(`${n + 1}. ${i.name} x${i.qty}`);
    lineDetails(i).forEach(d => L.push("   " + d));
    L.push(`   Line total: ${aed(i.price * i.qty)}`);
    L.push("");
  });
  L.push("Delivery emirate: " + (prefs.emirate || "to be confirmed"));
  if (prefs.note.trim()) L.push("Delivery note: " + clip(prefs.note, 300));
  L.push("Delivery: Free UAE delivery (3-5 business days)");
  L.push(`Total: ${aed(bagTotal())}`);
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
  a.className = "btn btn-line btn-big"; a.href = ZIINA_URL; a.target = "_blank"; a.rel = "noopener";
  a.textContent = "Pay Now with Ziina";
  $("#ziinaSlot").append(a);
}

/* ------------------------------------------------------------------ 3D studio embed */
const frame = $("#studioFrame");
let frameH = 0, frameT = 0;
const frameCap = () => window.matchMedia("(max-width: 860px)").matches
  ? Math.max(480, Math.min(window.innerHeight - 170, 720))      // leaves room for the header and the floating bottom nav
  : Math.max(560, Math.min(window.innerHeight - 130, 820));     // the whole studio, with its Add to Bag bar, fits one screen
function setFrameHeight(h) {
  const next = Math.max(480, Math.min(Math.round(h) || 0, frameCap()));
  if (Math.abs(next - frameH) < 8) return;          // ignore jitter from the designer's observer
  frameH = next; frame.style.height = next + "px";
}
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { frame.src = frame.dataset.src; io.disconnect(); } }, { rootMargin: "900px 0px" });
  io.observe(frame);
} else frame.src = frame.dataset.src;

window.addEventListener("message", e => {
  if (e.source !== frame.contentWindow) return;      // only the embedded designer may talk to the bag
  const d = e.data; if (!d || typeof d !== "object") return;
  if (d.type === "PAWSTEL_DESIGNER_HEIGHT") {
    clearTimeout(frameT); const h = Number(d.height);
    frameT = setTimeout(() => setFrameHeight(h), 120);
  }
  if (d.type === "PAWSTEL_ADD_TO_BAG" && d.item && typeof d.item === "object") {
    const it = d.item, pet = cleanName(it.petName === "No name" ? "" : it.petName);
    addToBag({
      key: clip(it.id, 60) || "custom-3d-" + Date.now(), id: "custom-3d",
      name: pet ? `Custom 3D Collar: ${pet}` : "Custom 3D Pawstel Collar",
      price: Number(it.price), qty: 1, image: "assets/gallery/01.jpg",
      color: clip(it.color, 40), size: (String(it.size || "").trim().toUpperCase().match(/^(XS|XL|S|M|L)(?![A-Z])/) || [""])[0],
      petName: pet, letterStyle: clip(it.letterStyle, 30),
      addons: Array.isArray(it.addons) ? it.addons : [], summaryLines: Array.isArray(it.summaryLines) ? it.summaryLines : [],
      isCustom3D: true
    });
  }
});
window.addEventListener("resize", () => { if (frameH) { const h = frameH; frameH = 0; setFrameHeight(Math.max(h, frameCap())); } });

/* ------------------------------------------------------------------ name preview strap */
const namerInput = $("#namerInput"), namerLetters = $("#namerLetters"), namerPrice = $("#namerPrice"), namerColours = $("#namerColours"), strap = $("#namerStrap");
const STRAPS = { "Rainbow mix": "#8A93D2", "Lilac": "#8A93D2", "Baby Blue": "#EEC632", "Butter Yellow": "#8A93D2", "Blush Pink": "#B39CCB" };
let namerColour = "Rainbow mix";
namerColours.innerHTML = LETTER_COLOURS.map(c => `<button type="button" class="lc" data-lc="${esc(c)}" aria-pressed="${c === namerColour}"><i style="${swatchStyle(c)}"></i>${esc(c)}</button>`).join("");
function renderNamer() {
  const typed = cleanName(namerInput.value), shown = typed || "MOCHI";
  namerLetters.textContent = "";
  [...shown].forEach((ch, i) => {
    const s = document.createElement("span"); s.textContent = ch;
    s.style.setProperty("--c", namerColour === "Rainbow mix" ? RAINBOW[i % RAINBOW.length] : HEX[namerColour]);
    namerLetters.append(s);
  });
  namerLetters.style.setProperty("--n", shown.length);
  strap.style.setProperty("--strap", STRAPS[namerColour]);
  namerPrice.textContent = `Collar AED 105 + ${shown.length} ${shown.length === 1 ? "letter" : "letters"} × AED ${LETTER_PRICE} = ${aed(105 + shown.length * LETTER_PRICE)}`;
  $$(".lc", namerColours).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.lc === namerColour)));
}
namerInput.addEventListener("input", () => { const v = cleanName(namerInput.value); if (v !== namerInput.value) namerInput.value = v; renderNamer(); });
namerColours.addEventListener("click", e => { const b = e.target.closest(".lc"); if (b) { namerColour = b.dataset.lc; renderNamer(); } });
renderNamer();

/* ------------------------------------------------------------------ size guide */
const sizePicker = $("#sizePicker"), sizePanel = $("#sizePanel");
let sizePick = "M";
sizePicker.innerHTML = S5.map(s => `<button type="button" class="size-pill" data-size="${s}" aria-pressed="false" aria-label="${s}, neck ${rangeText(s, " to ")} cm">${s}<small>${rangeText(s)} cm</small></button>`).join("");
const GROUPED = { S: "S/M", M: "S/M", L: "L/XL", XL: "L/XL" };
function renderSizePanel() {
  $$(".size-pill", sizePicker).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.size === sizePick)));
  const rows = PRODUCTS.filter(p => p.variants).map(p => {
    const cols = Object.keys(p.variants).filter(c => p.variants[c].includes(sizePick) || p.variants[c].includes(GROUPED[sizePick]));
    return cols.length ? { p, cols, grouped: !Object.values(p.variants).flat().includes(sizePick) } : null;
  }).filter(Boolean);
  sizePanel.innerHTML = `
    <h4>Available in ${sizePick}, for necks ${rangeText(sizePick, " to ")} cm</h4>
    ${sizePick === "XS" ? `<p class="panel-note">XS is our smallest size. The XS collar also fits cats.</p>` : ""}
    ${sizePick === "XL" ? `<p class="panel-note">XL collars and harnesses are made in Cornflower Blue. XL leashes come in all three colours.</p>` : ""}
    <table class="size-table">
      <thead><tr><th scope="col">Product</th><th scope="col">Colours</th><th scope="col">Price</th></tr></thead>
      <tbody>${rows.map(r => `<tr>
        <th scope="row"><button type="button" class="row-link" data-qv="${r.p.id}">${esc(r.p.name)}</button>${r.grouped ? `<small>sold as ${GROUPED[sizePick]}, ${rangeText(GROUPED[sizePick])} cm</small>` : ""}</th>
        <td><span class="dots-row">${r.cols.map(c => `<i title="${esc(c)}" style="${swatchStyle(c)}"></i>`).join("")}<span class="sr">${esc(r.cols.join(", "))}</span></span></td>
        <td>${aed(r.p.price)}</td></tr>`).join("")}</tbody>
    </table>`;
}
function openWithSize(id, size) {
  openQuickView(id);
  if (!qv || qv.p.id !== id || !size) return;
  const want = sizesOf(qv.p).includes(size) ? size : GROUPED[size];
  if (!want) return;
  if (!sizeOk(qv.p, qv.colour, want)) { const c = coloursOf(qv.p).find(c => sizeOk(qv.p, c, want)); if (c) qv.colour = c; }
  if (sizeOk(qv.p, qv.colour, want)) { qv.size = want; updateQuickView(); }
}
sizePicker.addEventListener("click", e => { const b = e.target.closest(".size-pill"); if (b) { sizePick = b.dataset.size; renderSizePanel(); } });
sizePanel.addEventListener("click", e => { const b = e.target.closest("[data-qv]"); if (b) openWithSize(b.dataset.qv, sizePick); });
renderSizePanel();

/* neck recommender: exact ranges from the Pawstel breed sizing chart */
const rangeRows = $("#rangeRows"), neckInput = $("#neckInput"), neckResult = $("#neckResult");
rangeRows.innerHTML = S5.map(s => `<tr data-size-row="${s}"><th scope="row">${s}</th><td>${rangeText(s)} cm</td><td>${esc(SIZE_INFO[s].breeds.join(", "))}</td></tr>`).join("");
function sizesForNeck(cm) { return S5.filter(s => cm >= SIZE_INFO[s].min && cm <= SIZE_INFO[s].max); }
function askSizeUrl(cm) { return `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(`Hi Pawstel! Can you help me pick the right size?\nNeck: ${cm} cm`)}`; }
function renderNeck() {
  const raw = neckInput.value.trim().replace(",", "."), cm = Number(raw);
  $$("tr", rangeRows).forEach(r => r.classList.remove("hit"));
  if (!raw) { neckResult.innerHTML = `<p class="neck-idle">Type a neck measurement in centimetres to see the size we recommend.</p>`; return; }
  if (!isFinite(cm) || cm <= 0) { neckResult.innerHTML = `<p class="neck-idle">Enter the neck measurement as a number in centimetres, for example 34.</p>`; return; }
  const shown = nf.format(cm), ask = `<a class="btn btn-wa" href="${askSizeUrl(shown)}" target="_blank" rel="noopener">${icon("whatsapp")}Ask Us on WhatsApp</a>`;
  if (cm < SIZE_INFO.XS.min) {
    neckResult.innerHTML = `<p class="neck-say">${shown} cm is below our smallest size. XS starts at ${SIZE_INFO.XS.min} cm, so it may be too big.</p><p class="neck-breeds">Message us and we will check the fit with you.</p>${ask}`;
    return;
  }
  if (cm > SIZE_INFO.XL.max) {
    neckResult.innerHTML = `<p class="neck-say">${shown} cm is above our largest size. XL fits up to ${SIZE_INFO.XL.max} cm.</p><p class="neck-breeds">Message us on WhatsApp and we will help.</p>${ask}`;
    return;
  }
  const hits = sizesForNeck(cm);
  hits.forEach(s => { const r = $(`[data-size-row="${s}"]`, rangeRows); if (r) r.classList.add("hit"); });
  const pills = hits.map(s => `<span class="neck-size">${s}</span>`).join(`<span class="neck-or">or</span>`);
  const say = hits.length > 1
    ? `${shown} cm fits both ${hits[0]} and ${hits[1]}. Size up to ${hits[1]} for a comfier fit.`
    : `${shown} cm is a size ${hits[0]} (${rangeText(hits[0], " to ")} cm).`;
  const breeds = hits.map(s => `${s}: ${SIZE_INFO[s].group}, like ${SIZE_INFO[s].breeds.slice(0, 4).join(", ")}.`).join(" ");
  const best = hits[hits.length - 1];
  neckResult.innerHTML = `<div class="neck-sizes">${pills}</div><p class="neck-say">${esc(say)}</p><p class="neck-breeds">${esc(breeds)}</p>
    <button type="button" class="btn btn-ink" data-neck-shop="${best}">Shop Collars in ${best}</button>`;
  sizePick = best; renderSizePanel();
}
neckInput.addEventListener("input", renderNeck);
$("#neckForm").addEventListener("submit", e => { e.preventDefault(); renderNeck(); });
neckResult.addEventListener("click", e => { const b = e.target.closest("[data-neck-shop]"); if (b) openWithSize("classic-collars", b.dataset.neckShop); });
document.addEventListener("click", e => {
  const b = e.target.closest("[data-qv][data-qv-size]");
  if (b) openWithSize(b.dataset.qv, b.dataset.qvSize);
});

const fitForm = $("#fitForm");
fitForm.addEventListener("submit", e => {
  e.preventDefault();
  const f = new FormData(fitForm), breed = clip(f.get("breed"), 80), neck = clip(f.get("neck"), 6), chest = clip(f.get("chest"), 6), weight = clip(f.get("weight"), 6);
  const err = $("#fitError");
  if (!breed && !neck && !chest && !weight) { err.hidden = false; fitForm.elements.breed.focus(); return; }
  err.hidden = true;
  const L = ["Hi Pawstel! Can you help me pick the right size?"];
  if (breed) L.push("Pet: " + breed);
  if (neck) L.push(`Neck: ${neck} cm`);
  if (chest) L.push(`Chest: ${chest} cm`);
  if (weight) L.push(`Weight: ${weight} kg`);
  window.open(`https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(L.join("\n"))}`, "_blank", "noopener");
});

/* ------------------------------------------------------------------ hero video */
const video = $("#heroVideo"), vToggle = $("#heroToggle");
function setVideoUi() {
  const paused = video.paused;
  vToggle.setAttribute("aria-pressed", String(paused));
  vToggle.setAttribute("aria-label", paused ? "Play video" : "Pause video");
  $("use", vToggle).setAttribute("href", paused ? "#i-play" : "#i-pause");
}
if (reducedMotion.matches) { video.removeAttribute("autoplay"); video.pause(); }
else { const p = video.play(); if (p && p.catch) p.catch(() => {}); }
vToggle.addEventListener("click", () => { if (video.paused) { const p = video.play(); if (p && p.catch) p.catch(() => {}); } else video.pause(); });
video.addEventListener("play", setVideoUi); video.addEventListener("pause", setVideoUi);
setVideoUi();

/* ------------------------------------------------------------------ material layers */
const layerStage = $("#layerStage");
$$("[data-layer-btn]").forEach(b => b.addEventListener("click", () => {
  const which = b.dataset.layerBtn;
  layerStage.dataset.layer = which;
  $$("[data-layer-btn]").forEach(o => o.setAttribute("aria-pressed", String(o === b)));
  $$("[data-layer-panel]").forEach(p => { p.hidden = p.dataset.layerPanel !== which; });
}));

/* ------------------------------------------------------------------ lightbox (tap to zoom) */
const lbImg = $("#lbImg"), lbScroll = $("#lbScroll"), lbLevel = $("#lbLevel"), lbIn = $("#lbIn"), lbOut = $("#lbOut");
const LB_STEPS = [1, 1.5, 2, 3, 4];
let lbZoom = 1, lbBase = 0, lbOpener = null;
function lbFit() {
  const nw = lbImg.naturalWidth || 864, nh = lbImg.naturalHeight || 1231;
  const cs = getComputedStyle(lbScroll);
  const availW = lbScroll.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const availH = lbScroll.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  lbBase = Math.max(120, Math.min(availW, availH * nw / nh, nw * 1.5));
}
function lbApply(focus) {
  const before = lbImg.getBoundingClientRect();
  const fx = focus ? (focus.x - before.left) / before.width : .5, fy = focus ? (focus.y - before.top) / before.height : .5;
  lbImg.style.width = Math.round(lbBase * lbZoom) + "px";
  lbImg.classList.toggle("zoomed", lbZoom > 1);
  lbLevel.textContent = Math.round(lbZoom * 100) + "%";
  lbOut.disabled = lbZoom <= LB_STEPS[0]; lbIn.disabled = lbZoom >= LB_STEPS[LB_STEPS.length - 1];
  const after = lbImg.getBoundingClientRect(), box = lbScroll.getBoundingClientRect();
  const px = focus ? focus.x : box.left + box.width / 2, py = focus ? focus.y : box.top + box.height / 2;
  lbScroll.scrollLeft += after.left + after.width * fx - px;
  lbScroll.scrollTop += after.top + after.height * fy - py;
}
function lbSet(z, focus) { lbZoom = Math.min(Math.max(z, LB_STEPS[0]), LB_STEPS[LB_STEPS.length - 1]); lbApply(focus); }
function lbStep(dir, focus) {
  const i = LB_STEPS.findIndex(s => s >= lbZoom - .01);
  lbSet(LB_STEPS[Math.min(Math.max((i < 0 ? 0 : i) + dir, 0), LB_STEPS.length - 1)], focus);
}
function openLightbox(btn) {
  lbOpener = btn;
  lbImg.src = btn.dataset.lightbox; lbImg.alt = btn.dataset.lightboxAlt || "";
  const inner = $("img", btn);
  if (inner) { lbImg.width = inner.getAttribute("width"); lbImg.height = inner.getAttribute("height"); }
  openDialog(lbDialog);
  lbZoom = 1; lbFit(); lbApply();
  if (!lbImg.complete) lbImg.addEventListener("load", () => { lbFit(); lbApply(); }, { once: true });
}
document.addEventListener("click", e => { const b = e.target.closest("[data-lightbox]"); if (b) openLightbox(b); });
lbIn.addEventListener("click", () => lbStep(1));
lbOut.addEventListener("click", () => lbStep(-1));
let lbDragged = false;
lbScroll.addEventListener("click", e => {
  if (lbDragged) { lbDragged = false; return; }
  if (e.target === lbImg) lbSet(lbZoom > 1 ? 1 : 2, { x: e.clientX, y: e.clientY });   // tap the image to zoom in and out
  else closeDialog(lbDialog);                                                             // tap the dark area to close
});
lbScroll.addEventListener("wheel", e => {
  if (!e.ctrlKey && !e.metaKey && lbZoom === 1 && lbScroll.scrollHeight <= lbScroll.clientHeight + 1) { e.preventDefault(); lbStep(e.deltaY < 0 ? 1 : -1, { x: e.clientX, y: e.clientY }); return; }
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
lbDialog.addEventListener("close", () => { if (lbOpener && lbOpener.focus) lbOpener.focus({ preventScroll: true }); lbOpener = null; });
window.addEventListener("resize", () => { if (lbDialog.open) { lbFit(); lbApply(); } });

/* ------------------------------------------------------------------ reveal, parallax, active tab, header */
const revealEls = $$("[data-reveal]");
if ("IntersectionObserver" in window && !reducedMotion.matches) {
  const ro = new IntersectionObserver(es => {
    es.filter(e => e.isIntersecting).forEach((e, i) => { e.target.style.setProperty("--d", (i * 0.09) + "s"); e.target.classList.add("in"); ro.unobserve(e.target); });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
  revealEls.forEach(el => ro.observe(el));
} else revealEls.forEach(el => el.classList.add("in"));

const parallaxEls = $$("[data-parallax]");
const head = $("#siteHead");
let ticking = false;
function onFrame() {
  ticking = false;
  head.classList.toggle("scrolled", window.scrollY > Math.min(window.innerHeight * 0.55, 420));
  if (reducedMotion.matches) return;
  const vh = window.innerHeight;
  parallaxEls.forEach(el => {
    const r = el.parentElement.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) return;
    const mid = (r.top + r.height / 2 - vh / 2) / vh;
    el.style.transform = `translate3d(0, ${(mid * Number(el.dataset.parallax) * -100).toFixed(2)}%, 0) scale(1.06)`;
  });
}
const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(onFrame); } };
window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", onScroll, { passive: true });
onFrame();

if ("IntersectionObserver" in window) {
  const tabLinks = $$(".tabbar a[data-tab]"), seen = new Map(), ids = ["top", "shop", "studio"];
  const so = new IntersectionObserver(es => {
    es.forEach(e => seen.set(e.target.id, e.isIntersecting));
    let current = "";
    ids.forEach(id => { if (seen.get(id)) current = id; });
    tabLinks.forEach(a => { if (a.dataset.tab === current) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
  }, { rootMargin: "-45% 0px -50% 0px" });
  ids.forEach(id => { const el = document.getElementById(id); if (el) so.observe(el); });
}

$("#year").textContent = new Intl.DateTimeFormat("en", { year: "numeric" }).format(new Date());

/* ------------------------------------------------------------------ boot */
renderShop();
renderBag();
window.addEventListener("storage", e => { if (e.key === STORE_KEY) { bag = loadBag(); renderBag(); } });
})();
