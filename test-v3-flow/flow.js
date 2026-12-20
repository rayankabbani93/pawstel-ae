/* Pawstel v3 scroll flow: motion only. Lenis smooth scroll + GSAP ScrollTrigger choreography.
   If GSAP or ScrollTrigger did not load, or the visitor prefers reduced motion, this file does nothing
   and the page stays exactly as the static v3. A missing Lenis only falls back to native scrolling. */
(() => {
"use strict";
const root = document.documentElement;
const gsap = window.gsap, ST = window.ScrollTrigger;
if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !gsap || !ST) return;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const bar = $("#siteBar"), hero = $(".hero");
if (!bar || !hero) return;
const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

gsap.registerPlugin(ST);
ST.config({ ignoreMobileResize: true });
root.classList.add("flow");                                         // from here on, flow CSS applies

/* ------------------------------------------------------------------ 1. smooth scroll (Lenis, driven by the GSAP ticker) */
let lenis = null;
if (typeof window.Lenis === "function") {
  try {
    lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true, syncTouch: false, autoRaf: false });   // touch keeps native scrolling
    lenis.on("scroll", ST.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  } catch (err) { lenis = null; }
}
const dialogs = $$("dialog");
const syncLock = () => { if (lenis) { if (dialogs.some(d => d.open)) lenis.stop(); else lenis.start(); } };
const lockWatch = new MutationObserver(syncLock);
dialogs.forEach(d => lockWatch.observe(d, { attributes: true, attributeFilter: ["open"] }));

const maxScroll = () => Math.max(0, root.scrollHeight - window.innerHeight);
const padTop = () => parseFloat(getComputedStyle(root).scrollPaddingTop) || bar.offsetHeight + 14;
const easeOut = t => 1 - Math.pow(1 - t, 4);
function scrollToY(y, immediate) {
  y = clamp(Math.round(y), 0, maxScroll());
  if (lenis) lenis.scrollTo(y, immediate ? { immediate: true, force: true } : { duration: 1.25, easing: easeOut, force: true });
  else window.scrollTo({ top: y, behavior: immediate ? "instant" : "smooth" });
}
const targetY = el => el.id === "top" ? 0 : el.getBoundingClientRect().top + window.scrollY - padTop();
const hashTarget = () => { try { const id = decodeURIComponent(location.hash.slice(1)); return id ? document.getElementById(id) : null; } catch (err) { return null; } };

/* anchor links land below the sticky bar */
document.addEventListener("click", e => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest && e.target.closest('a[href^="#"]');
  if (!a || a.classList.contains("skip")) return;
  const id = decodeURIComponent(a.getAttribute("href").slice(1)), el = id && document.getElementById(id);
  if (!el) return;
  e.preventDefault();
  syncLock();                                                       // a link inside the cart closes the dialog first
  scrollToY(targetY(el));
  if (location.hash !== "#" + id) history.pushState(null, "", "#" + id);
  if (!el.matches("a, button, input, select, textarea, [tabindex]")) el.setAttribute("tabindex", "-1");
  el.focus({ preventScroll: true });
});

/* ------------------------------------------------------------------ 2. hero: scrubbed recede, parallax, short desktop pin */
const film = $(".hero-film"), clip = $(".hero-clip"), video = $("#heroVideo"), copy = $(".hero-copy"), scallops = $(".scallops", hero);
const mm = gsap.matchMedia();
mm.add({ desk: "(min-width: 961px) and (hover: hover) and (pointer: fine)", lite: "(max-width: 960px), (hover: none), (pointer: coarse)" }, ctx => {
  const desk = ctx.conditions.desk;
  const heroH = () => hero.offsetHeight;
  gsap.set(copy, { xPercent: -50, x: 0 });                          // the card is centred with translateX(-50%); keep that while it drifts
  /* desktop: the hero holds still under the bar (no extra spacing, so the page length is unchanged) while Best Sellers slides over it */
  if (desk) ST.create({ trigger: hero, start: 0, end: () => heroH(), pin: true, pinSpacing: false, invalidateOnRefresh: true });
  const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { start: 0, end: () => heroH(), scrub: desk ? 0.5 : true, invalidateOnRefresh: true } });
  const B = 1;
  if (desk) {
    tl.to(clip, { scale: 0.8, y: -14, borderRadius: 44, boxShadow: "0 0 0 2.5px #3B2822, 10px 12px 0 0 rgba(59,40,34,.18)", duration: B, ease: "power1.out" }, 0)
      .to(video, { scale: 1.16, yPercent: 5, duration: B }, 0)
      .to(copy, { y: () => -heroH() * 0.2, scale: 0.96, duration: B * 0.5 }, 0)
      .to(copy, { opacity: 0, duration: B * 0.22, ease: "power1.in" }, B * 0.06)   // gone before the Best Sellers scallops reach the card
      .to(scallops, { scaleY: 1.9, duration: B * 0.5, ease: "sine.out" }, 0)
      .to(".hero-cloud-a", { x: -46, y: -18, duration: B }, 0)
      .to(".hero-spark-a", { rotation: 120, y: -30, scale: 1.25, duration: B }, 0)
      .to(".hero-spark-b", { rotation: -90, y: 26, duration: B }, 0);
  } else {
    tl.to(clip, { scale: 0.93, borderRadius: 26, duration: B }, 0)
      .to(video, { scale: 1.1, yPercent: 4, duration: B }, 0)
      .to(copy, { y: -22, duration: B }, 0)
      .to(copy, { opacity: 0, duration: B * 0.3, ease: "power1.in" }, B * 0.3)
      .to(film, { "--sc-s": 1.5, duration: B * 0.5 }, 0)
      .to(film, { "--sc-s": 1, duration: B * 0.5 }, B * 0.5)
      .to(".hero-spark-a", { rotation: 90, y: -14, duration: B }, 0);
  }
});

/* ------------------------------------------------------------------ 3. reveal registry (nothing may stay hidden) */
const reveals = [];
function reveal(trigger, build, start = "top 88%") {
  const tween = build(); tween.pause(0);
  const r = { trigger, done: false, play() { if (r.done) return; r.done = true; tween.play(); } };
  ST.create({ trigger, start, once: true, onEnter: r.play });
  reveals.push(r);
}
const pending = new Set();
function springIn(batch) {
  batch = batch.filter(el => pending.delete(el));
  if (!batch.length) return;
  /* anything already scrolled past (deep link, reload mid-page, fast jump) snaps to its resting state; only what is on screen springs */
  const past = batch.filter(el => !el.isConnected || el.getBoundingClientRect().bottom < 0);
  if (past.length) { gsap.killTweensOf(past); gsap.set(past, { clearProps: "opacity,transform" }); }
  batch = batch.filter(el => !past.includes(el));
  if (!batch.length) return;
  gsap.to(batch, { opacity: 1, duration: 0.4, ease: "power1.out", stagger: 0.07, overwrite: "auto", clearProps: "opacity" });
  gsap.to(batch, { y: 0, scale: 1, rotation: 0, duration: 1.05, ease: "elastic.out(1, 0.72)", stagger: 0.07, overwrite: "auto", clearProps: "transform" });
}
function cards(els, { y = 56, scale = 0.9, rot = 2.5, start = "top 94%" } = {}) {
  if (!els.length) return;
  els.forEach((el, i) => { gsap.set(el, { opacity: 0, y, scale, rotation: i % 2 ? rot : -rot }); pending.add(el); });
  ST.batch(els, { start, once: true, onEnter: springIn });
}
/* safety net: anything that is on screen (or above it) after a jump, resize or history move is played at once */
function settle() {
  const vh = window.innerHeight;
  reveals.forEach(r => { if (!r.done && r.trigger.getBoundingClientRect().top < vh) r.play(); });
  if (pending.size) springIn([...pending].filter(el => !el.isConnected || el.getBoundingClientRect().top < vh));
}

/* ------------------------------------------------------------------ 4. headline reveals: words rise out of masks */
function split(h) {
  const text = h.textContent.replace(/\s+/g, " ").trim(), words = [];
  h.setAttribute("aria-label", text);                               // screen readers get the plain heading
  h.textContent = "";
  text.split(" ").forEach((w, i, all) => {
    const mask = document.createElement("span"), word = document.createElement("span");
    mask.className = "fx-mask"; mask.setAttribute("aria-hidden", "true");
    word.className = "fx-word"; word.textContent = w;
    mask.append(word); h.append(mask);
    if (i < all.length - 1) h.append(" ");
    words.push(word);
  });
  return words;
}
$$("main h1, main .sec-head h2").forEach(h => {
  const words = split(h), isH1 = h.tagName === "H1";
  const extra = isH1 ? $$(".hero-sub, .hero-cta .btn", hero) : $$("p", h.parentElement);
  reveal(isH1 ? hero : h, () => {
    const tl = gsap.timeline({ delay: isH1 ? 0.15 : 0, onComplete: () => h.classList.add("fx-in") });
    tl.fromTo(words, { yPercent: 135, rotation: 7, transformOrigin: "0% 100%" }, { yPercent: 0, rotation: 0, duration: 0.95, ease: "back.out(1.6)", stagger: isH1 ? 0.085 : 0.07, clearProps: "transform" }, 0);
    if (extra.length) tl.fromTo(extra, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.7, ease: "power3.out", stagger: 0.09, clearProps: "opacity,transform" }, isH1 ? 0.45 : 0.25);
    return tl;
  }, isH1 ? "top bottom" : "top 90%");
});
$$(".cat-head, .upsell > h3, .upsell > p").forEach(el => reveal(el, () =>
  gsap.fromTo(el, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.75, ease: "power3.out", clearProps: "opacity,transform" }), "top 92%"));

/* ------------------------------------------------------------------ 5. staggered spring entrances */
$$("#bestGrid, .cat-row, #upsellGrid").forEach(g => cards(Array.from(g.children)));
cards($$(".cat-chips a"), { y: 30, scale: 0.6, rot: 8 });
cards($$(".acc details"), { y: 34, scale: 0.96, rot: 0.8 });
cards($$(".studio-opts, .studio-total"), { y: 44, scale: 0.96, rot: 0 });
reveal($(".orbit"), () => gsap.fromTo(".orbit", { opacity: 0, scale: 0.82, rotation: -8 }, { opacity: 1, scale: 1, rotation: 0, duration: 1.2, ease: "elastic.out(1, 0.75)", clearProps: "opacity,transform" }), "top 86%");

/* ------------------------------------------------------------------ 6. Why Choose Us: rows arrive one by one, scrubbed */
(() => {
  const card = $(".cmp-card"), rows = $$("#cmpRows tr"); if (!card || !rows.length) return;
  const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: card, start: "top 92%", end: "bottom 92%", scrub: 0.5 } });
  tl.fromTo(card, { y: 60, scale: 0.96 }, { y: 0, scale: 1, duration: 1.2, ease: "power2.out" }, 0);
  rows.forEach((row, i) => {
    const at = 0.5 + i * 0.75;
    tl.fromTo(row, { opacity: 0 }, { opacity: 1, duration: 0.7 }, at)
      .fromTo(Array.from(row.children), { y: 26 }, { y: 0, duration: 0.9, ease: "power2.out" }, at)
      .fromTo($$(".mark", row), { scale: 0, rotation: -90 }, { scale: 1, rotation: 0, duration: 0.9, ease: "back.out(2.2)", stagger: 0.18 }, at + 0.2);
  });
})();

/* ------------------------------------------------------------------ 7. Materials: callouts and badge rings, scrubbed */
(() => {
  const grid = $(".tech-grid"), fig = $(".tech-figure"), items = $$(".callouts li"), badges = $$(".badges li");
  if (!grid) return;
  gsap.fromTo(fig, { "--fr": "-9deg", "--fs": 0.84 }, { "--fr": "-1.5deg", "--fs": 1, ease: "power2.out", scrollTrigger: { trigger: fig, start: "top 96%", end: "top 55%", scrub: 0.5 } });
  const side = () => window.innerWidth > 960;
  const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: $(".callouts"), start: "top 94%", end: "bottom 88%", scrub: 0.5, invalidateOnRefresh: true } });
  items.forEach((li, i) => {
    const at = i * 0.8;
    tl.fromTo(li, { opacity: 0, x: () => side() ? 90 : 0, y: () => side() ? 0 : 40 }, { opacity: 1, x: 0, y: 0, duration: 1, ease: "power2.out" }, at)
      .fromTo($(".pin", li), { scale: 0, rotation: -120 }, { scale: 1, rotation: 0, duration: 1, ease: "back.out(2)" }, at + 0.25);
  });
  if (badges.length) {
    const bt = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: $(".badges"), start: "top 98%", end: "top 72%", scrub: 0.5 } });
    badges.forEach((li, i) => {
      bt.fromTo(li, { opacity: 0, y: 36 }, { opacity: 1, y: 0, duration: 1, ease: "power2.out" }, i * 0.45)
        .fromTo($(".badge-ring", li), { scale: 0.2, rotation: -160 }, { scale: 1, rotation: 0, duration: 1.2, ease: "back.out(1.8)" }, i * 0.45);
    });
  }
})();

/* ------------------------------------------------------------------ 8. floating pastel decor (parallax, behind the content) */
const SVGNS = "http://www.w3.org/2000/svg";
const RATIO = { "s-cloud": 1.5, "s-sparkle": 1, "d-paw": 1, "d-bone": 2, "d-dog": 1, "d-cat": 1, "d-collar": 1, "d-leash": 1, "d-harness": 1, "d-gift": 1 };
const floats = [];
/* item: [symbol, colour, x (css), y (css), width px, speed, spin deg per 1000px, desktop only] */
function decor(section, items) {
  if (!section) return;
  const layer = document.createElement("div");
  layer.className = "fx-decor"; layer.setAttribute("aria-hidden", "true");
  items.forEach(([sym, colour, x, y, w, speed, spin = 0, wide = false]) => {
    const svg = document.createElementNS(SVGNS, "svg"), use = document.createElementNS(SVGNS, "use");
    use.setAttribute("href", "#" + sym); svg.append(use);
    svg.setAttribute("class", "fx-float" + (sym[0] === "d" ? " doodle" : "") + (wide ? " fx-wide" : ""));
    svg.setAttribute("focusable", "false");
    const mobile = window.innerWidth <= 760, size = mobile ? Math.round(w * 0.62) : w;
    svg.style.cssText = `${x};${y};width:${size}px;height:${Math.round(size / RATIO[sym])}px;color:${colour}`;
    layer.append(svg);
    floats.push({ el: svg, speed, spin, cy: 0, setY: gsap.quickSetter(svg, "y", "px"), setR: gsap.quickSetter(svg, "rotation", "deg") });
  });
  section.prepend(layer);
}
const SKY = "var(--sky)", BUTTER = "var(--butter)", LAV = "var(--lav)", BLUSH = "var(--blush)", CREAM = "var(--cream)", WHITE = "var(--white)", LAV2 = "#CDBDF6", BLUSH2 = "#F2B8E7", BUTTER2 = "#F3D777";
decor($(".best"), [
  ["s-cloud", LAV, "left:-38px", "top:120px", 150, 0.22],
  ["s-cloud", BUTTER, "right:-44px", "top:46px", 170, -0.14],
  ["s-sparkle", BLUSH2, "left:5%", "top:44px", 34, 0.34, 60],
  ["s-sparkle", SKY, "right:7%", "top:210px", 26, -0.26, -80, true],
  ["d-paw", LAV2, "right:1.2%", "bottom:120px", 54, 0.18, 24, true],
  ["d-bone", BUTTER2, "left:1%", "bottom:60px", 64, -0.2, -30, true]
]);
decor($(".cats"), [
  ["s-cloud", SKY, "left:-50px", "top:60px", 180, 0.2],
  ["s-cloud", BLUSH, "right:-40px", "top:170px", 140, -0.16],
  ["s-sparkle", BUTTER2, "right:9%", "top:70px", 32, 0.3, 70],
  ["d-collar", LAV2, "left:1%", "top:16%", 58, 0.16, 18, true],
  ["s-cloud", BUTTER, "right:-46px", "top:27%", 150, 0.24, 0, true],
  ["d-leash", BLUSH2, "right:1.2%", "top:38%", 56, -0.18, -20, true],
  ["s-cloud", LAV, "left:-44px", "top:47%", 160, -0.2, 0, true],
  ["s-sparkle", SKY, "left:2.4%", "top:58%", 30, 0.32, 90, true],
  ["d-harness", BUTTER2, "left:1%", "top:67%", 56, 0.18, 16, true],
  ["s-cloud", BLUSH, "right:-40px", "top:70%", 150, 0.22, 0, true]
]);
decor($(".why"), [
  ["s-cloud", CREAM, "left:-40px", "top:70px", 180, 0.24],
  ["s-cloud", WHITE, "right:-50px", "bottom:90px", 200, -0.18],
  ["s-sparkle", WHITE, "right:8%", "top:60px", 36, 0.34, 80],
  ["s-sparkle", BUTTER, "left:6%", "bottom:120px", 28, -0.28, -70],
  ["d-dog", LAV2, "left:2%", "top:46%", 72, 0.16, 10, true],
  ["d-cat", LAV2, "right:2%", "top:36%", 68, -0.14, -10, true]
]);
decor($(".tech"), [
  ["s-cloud", SKY, "right:-46px", "top:80px", 170, 0.22],
  ["s-cloud", BLUSH, "left:-50px", "top:44%", 160, -0.18],
  ["s-sparkle", BUTTER2, "left:7%", "top:70px", 34, 0.32, 80],
  ["s-sparkle", LAV2, "right:5%", "bottom:210px", 28, -0.3, -60],
  ["d-paw", "var(--sky)", "right:1.4%", "top:52%", 52, 0.2, 30, true],
  ["s-cloud", BUTTER, "right:-40px", "bottom:60px", 150, 0.26, 0, true]
]);
decor($(".qa"), [
  ["s-cloud", LAV, "left:-46px", "top:90px", 170, 0.2],
  ["s-cloud", SKY, "right:-44px", "bottom:110px", 160, -0.18],
  ["s-sparkle", BLUSH2, "right:9%", "top:70px", 32, 0.3, 70],
  ["d-bone", BUTTER2, "left:2%", "bottom:70px", 64, -0.2, -24, true],
  ["d-paw", LAV2, "right:2%", "top:44%", 50, 0.18, 26, true]
]);
/* the two sparkles that already sit beside the 3D collar join in */
$$(".orbit-spark-a, .orbit-spark-b").forEach((el, i) => floats.push({ el, speed: i ? -0.12 : 0.16, spin: i ? -70 : 90, cy: 0, setY: gsap.quickSetter(el, "y", "px"), setR: gsap.quickSetter(el, "rotation", "deg") }));

function measureFloats() {
  floats.forEach(f => f.setY(0));
  const sy = window.scrollY;
  floats.forEach(f => { const r = f.el.getBoundingClientRect(); f.cy = r.top + sy + r.height / 2; });
}
function moveFloats() {
  const vh = window.innerHeight, mid = window.scrollY + vh / 2;
  for (const f of floats) {
    const d = f.cy - mid;
    if (d > vh * 1.3 || d < -vh * 1.3) continue;
    f.setY(-d * f.speed); f.setR(d * f.spin / 1000);
  }
}

/* ------------------------------------------------------------------ 9. scroll progress line on the sticky bar */
const prog = document.createElement("span");
prog.className = "fx-progress"; prog.setAttribute("aria-hidden", "true");
bar.append(prog);
const setProg = gsap.quickSetter(prog, "scaleX");
ST.create({ start: 0, end: "max", onUpdate: self => { setProg(self.progress); moveFloats(); } });

/* ------------------------------------------------------------------ 10. Start Designing Here: scroll turns the collar until the visitor takes over */
(() => {
  const orbit = $(".orbit"), canvas = $("#orbitCanvas"); if (!orbit || !canvas) return;
  const TURN = Math.PI * 1.7;                                        // total orbit while the collar crosses the viewport
  let taken = false, last = null, owed = 0;
  const take = () => { taken = true; owed = 0; };
  canvas.addEventListener("pointerdown", () => { take(); canvas.setAttribute("data-lenis-prevent-wheel", ""); });   // wheel now zooms the collar, as in v3
  canvas.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") canvas.removeAttribute("data-lenis-prevent-wheel"); });
  canvas.addEventListener("keydown", e => { if (/^Arrow|^[+=-]$/.test(e.key)) take(); });
  ST.create({ trigger: orbit, start: "top bottom", end: "bottom top", onUpdate: self => {
    if (taken) return;
    if (last !== null && window.__pawstelStudio) owed += (self.progress - last) * TURN;
    last = self.progress;
  } });
  gsap.ticker.add(() => {
    if (taken || Math.abs(owed) < 0.0004) return;
    const s = window.__pawstelStudio; if (!s || !s.camera || !s.controls) return;
    const step = owed * 0.12; owed -= step;
    const p = s.camera.position, t = s.controls.target, dx = p.x - t.x, dz = p.z - t.z, a = -step, cos = Math.cos(a), sin = Math.sin(a);
    p.x = t.x + dx * cos + dz * sin;                                 // azimuth only: distance and height stay as they are
    p.z = t.z - dx * sin + dz * cos;
  });
})();

/* ------------------------------------------------------------------ 11. pointer extras (mouse only): card tilt, magnetic pills */
if (fine.matches) {
  root.classList.add("flow-fine");
  let card = null, btn = null;
  const dropCard = el => gsap.to(el, { "--rx": "0deg", "--ry": "0deg", duration: 0.7, ease: "elastic.out(1, 0.6)", overwrite: "auto", onComplete: () => { if (el !== card) el.classList.remove("fx-tilt"); } });
  const dropBtn = el => gsap.to(el, { "--mx": "0px", "--my": "0px", duration: 0.7, ease: "elastic.out(1, 0.5)", overwrite: "auto" });
  const clear = () => { if (card) { const c = card; card = null; dropCard(c); } if (btn) { const b = btn; btn = null; dropBtn(b); } };
  document.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse" || !(e.target instanceof Element)) return;
    const c = e.target.closest(".pcard, .bcard, .ucard"), b = e.target.closest(".btn:not(:disabled)");
    if (c !== card) {
      if (card) { const old = card; card = null; dropCard(old); }
      if (c && !pending.has(c) && !gsap.isTweening(c)) { card = c; gsap.set(c, { "--rx": "0deg", "--ry": "0deg" }); c.classList.add("fx-tilt"); }
    }
    if (card) {
      const r = card.getBoundingClientRect(), px = clamp((e.clientX - r.left) / r.width, 0, 1) - 0.5, py = clamp((e.clientY - r.top) / r.height, 0, 1) - 0.5;
      gsap.to(card, { "--rx": (-py * 7).toFixed(2) + "deg", "--ry": (px * 8).toFixed(2) + "deg", duration: 0.4, ease: "power2.out", overwrite: "auto" });
    }
    if (b !== btn) {
      if (btn) dropBtn(btn);
      btn = b; if (b) gsap.set(b, { "--mx": "0px", "--my": "0px" });
    }
    if (btn) {
      const r = btn.getBoundingClientRect();
      const dx = clamp((e.clientX - (r.left + r.width / 2)) * 0.24, -10, 10), dy = clamp((e.clientY - (r.top + r.height / 2)) * 0.34, -7, 7);
      gsap.to(btn, { "--mx": dx.toFixed(1) + "px", "--my": dy.toFixed(1) + "px", duration: 0.35, ease: "power2.out", overwrite: "auto" });
    }
  }, { passive: true });
  root.addEventListener("pointerleave", clear);
  window.addEventListener("blur", clear);
}

/* ------------------------------------------------------------------ 12. keep everything in sync */
let touched = false;                                                // once the visitor scrolls, never re-jump to the hash
["wheel", "touchstart", "keydown", "pointerdown"].forEach(t => window.addEventListener(t, () => { touched = true; }, { passive: true, once: true }));
const toHash = () => { const el = hashTarget(); if (el && !touched) scrollToY(targetY(el), true); };
ST.addEventListener("refresh", () => { measureFloats(); moveFloats(); settle(); });
ST.addEventListener("scrollEnd", settle);
window.addEventListener("resize", () => requestAnimationFrame(settle));
const resync = () => { if (lenis) lenis.resize(); ST.refresh(); toHash(); settle(); };
const later = () => { ST.update(); requestAnimationFrame(settle); };
window.addEventListener("hashchange", later);
window.addEventListener("popstate", later);
window.addEventListener("pageshow", e => { if (e.persisted) { syncLock(); resync(); } });
if (document.readyState === "complete") resync(); else window.addEventListener("load", resync);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(resync);
ST.refresh(); toHash(); settle(); syncLock();

window.__pawstelFlow = {
  lenis,
  refresh: resync,
  settle,
  scrollTo: scrollToY,
  center(el) { const r = el.getBoundingClientRect(); scrollToY(r.top + window.scrollY - (window.innerHeight - r.height) / 2); }
};
})();
