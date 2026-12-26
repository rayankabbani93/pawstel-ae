/* Pawstel legal + accessibility helpers. Loaded on every page (index and policy pages). No tracking, no network calls.
   1) Storage notice: tells visitors what the site keeps on their device. It is a notice, not a consent wall, because the
      site sets no advertising or analytics cookies.
   2) "Clear what Pawstel saved on this device" buttons (Cookies and Your data pages).
   3) Your data page: builds a ready-to-send request for WhatsApp or email. Nothing is sent by the page itself.
   4) Pause / play buttons for the moving photo strips (keyboard and touch users cannot hover to pause). */
(() => {
"use strict";

const NOTICE_KEY = "pawstel.notice.v1";
const WHATSAPP_PHONE = "971543444881";
const EMAIL = "hello@pawstel.ae";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
};

/* ------------------------------------------------------------------ 1) storage notice */
function showNotice() {
  if (store.get(NOTICE_KEY)) return;
  const el = document.createElement("div");
  el.className = "notice"; el.id = "storageNotice";
  el.setAttribute("role", "region"); el.setAttribute("aria-label", "Privacy notice");
  el.innerHTML = '<p>Pawstel only saves what the shop needs on your device, like your bag. No ad or tracking cookies. ' +
    '<a href="cookies.html">Cookies and storage</a></p>' +
    '<button type="button" class="btn btn-butter btn-sm" id="noticeOk">OK</button>';
  document.body.append(el);
  $("#noticeOk", el).addEventListener("click", () => { store.set(NOTICE_KEY, "ok"); el.hidden = true; });
}

/* ------------------------------------------------------------------ 2) clear what the site saved on this device */
function clearSaved() {
  let n = 0;
  [() => localStorage, () => sessionStorage].forEach(get => {
    try {
      const s = get(), keys = [];
      for (let i = 0; i < s.length; i++) { const k = s.key(i); if (k && k.indexOf("pawstel.") === 0) keys.push(k); }
      keys.forEach(k => { s.removeItem(k); n++; });
    } catch (e) {}
  });
  return n;
}
function wireClear() {
  $$("[data-clear-saved]").forEach(btn => btn.addEventListener("click", () => {
    const n = clearSaved();
    const out = document.getElementById(btn.getAttribute("aria-describedby") || "") || btn.nextElementSibling;
    if (out) out.textContent = n ? "Done. Your bag, saved delivery details and other Pawstel items were removed from this device." : "Nothing from Pawstel is saved on this device.";
  }));
}

/* ------------------------------------------------------------------ 3) Your data page: request builder */
const KINDS = {
  delete: "Delete my personal information",
  copy: "Send me a copy of my personal information",
  fix: "Correct my personal information",
  stop: "Stop Pawstel marketing emails and messages"
};
function requestText(f) {
  const kind = (f.querySelector('input[name="kind"]:checked') || {}).value || "";
  const v = id => ((f.querySelector("#" + id) || {}).value || "").trim();
  const L = ["Hi Pawstel, this is a personal data request.", "", "Request: " + (KINDS[kind] || "")];
  if (v("reqName")) L.push("Name: " + v("reqName"));
  if (v("reqContact")) L.push("Mobile or email used with Pawstel: " + v("reqContact"));
  if (v("reqOrder")) L.push("Order number: " + v("reqOrder"));
  if (v("reqNote")) L.push("Details: " + v("reqNote"));
  return { kind, contact: v("reqContact"), text: L.join("\n") };
}
function wireRequest() {
  const f = $("#reqForm"); if (!f) return;
  const out = $("#reqOut"), msg = $("#reqMsg");
  const say = (t, bad) => { msg.textContent = t; msg.classList.toggle("bad", !!bad); };
  const build = () => {
    const r = requestText(f);
    if (!r.kind) { say("Choose what you would like us to do.", true); const first = f.querySelector('input[name="kind"]'); if (first) first.focus(); return null; }
    if (!r.contact) { say("Add the mobile number or email you used with Pawstel, so we can find your details.", true); $("#reqContact", f).focus(); return null; }
    out.hidden = false; out.textContent = r.text;
    return r;
  };
  f.addEventListener("submit", e => e.preventDefault());
  $("#reqWa").addEventListener("click", e => {
    const r = build(); if (!r) { e.preventDefault(); return; }
    e.currentTarget.href = "https://wa.me/" + WHATSAPP_PHONE + "?text=" + encodeURIComponent(r.text);
    say("WhatsApp opens with your request typed in. Tap Send there to send it.");
  });
  $("#reqMail").addEventListener("click", e => {
    const r = build(); if (!r) { e.preventDefault(); return; }
    e.currentTarget.href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent("Personal data request") + "&body=" + encodeURIComponent(r.text);
    say("Your email app opens with your request typed in. Send it from there. If nothing opens, copy the request and email it to " + EMAIL + ".");
  });
  $("#reqCopy").addEventListener("click", async () => {
    const r = build(); if (!r) return;
    try { await navigator.clipboard.writeText(r.text); say("Copied. Paste it into WhatsApp or an email to " + EMAIL + "."); }
    catch (e) { say("Select the text below and copy it, then send it to us on WhatsApp or by email."); }
  });
}

/* ------------------------------------------------------------------ 4) moving photo strips: pause / play */
function wireMarquees() {
  const rails = $$(".pup-marquee"); if (!rails.length) return;
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduced && reduced.matches) return;                  // already still: nothing to pause
  rails.forEach(rail => {
    const ctl = document.createElement("div"); ctl.className = "wrap pup-ctl";
    const b = document.createElement("button");
    b.type = "button"; b.className = "btn btn-white btn-sm"; b.setAttribute("aria-pressed", "false"); b.textContent = "Pause photos";
    b.addEventListener("click", () => {
      const paused = rail.classList.toggle("is-paused");
      b.setAttribute("aria-pressed", String(paused)); b.textContent = paused ? "Play photos" : "Pause photos";
    });
    ctl.append(b); rail.parentNode.insertBefore(ctl, rail);
  });
}

function boot() { showNotice(); wireClear(); wireRequest(); wireMarquees(); }
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
window.PawstelLegal = { clearSaved, requestText };
})();
