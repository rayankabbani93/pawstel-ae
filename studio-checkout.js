/* 3D Studio -> bag checkout handoff. "Pay with Ziina" in the studio order sheet puts the design in the shop bag,
   then opens the bag checkout (delivery form, CRM logging, Ziina with the exact total). Works embedded and full screen. */
(() => {
"use strict";
const PENDING = "pawstel.studio.pending.v1";
function designItem() {
  const X = window.Pawstel && window.Pawstel.studioExport ? window.Pawstel.studioExport() : null;
  if (!X) return null;
  const S = X.state, pr = X.price, where = pr.charms ? X.where : [];
  const charmsOn = k => where.indexOf(k) >= 0 ? pr.charms : 0;
  const parts = [{ kind: "collar", charms: charmsOn("collar") }];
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
function handoff() {
  const item = designItem();
  if (!item) return;
  if (window.self !== window.top) {
    window.parent.postMessage({ type: "PAWSTEL_ADD_TO_BAG", item }, "*");
    window.parent.postMessage({ type: "PAWSTEL_OPEN_CHECKOUT" }, "*");
    return;
  }
  try { localStorage.setItem(PENDING, JSON.stringify(item)); } catch (e) {}
  location.href = "index.html?checkout=1";
}
const btn = document.getElementById("sheetZiina");
if (btn) btn.addEventListener("click", handoff);
})();
