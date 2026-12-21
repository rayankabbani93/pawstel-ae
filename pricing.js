/* Pawstel shared pricing engine. Loaded by index.html and designer.html (classic script, no build step).
   One source of truth for single prices, bundle prices and the "cheapest way to price this bag" search. */
(function (root) {
  "use strict";

  var KINDS = ["collar", "leash", "harness", "holder"];
  var SINGLES = { collar: 105, leash: 79, harness: 130, holder: 59 };
  var LABELS = { collar: "Classic Collar", leash: "Classic Leash", harness: "Classic Dog Harness", holder: "Poop Bag Holder" };
  var LETTER = 5;                       // AED per letter charm. Never discounted, always added on top.

  /* units = [collar, leash, harness, holder] */
  var BUNDLES = [
    { id: "ultimate",    name: "Ultimate Full Set",            units: [1, 1, 1, 1], price: 335, product: "ultimate-pawstel-full-set-bundle-offer" },
    { id: "trio",        name: "Pawstel Trio Offer",           units: [1, 1, 1, 0], price: 290, product: "pawstel-trio-offer" },
    { id: "hlh-trio",    name: "Harness, Leash & Holder Trio", units: [0, 1, 1, 1], price: 239, product: "harness-leash-holder-set-trio-offer" },
    { id: "clh-trio",    name: "Collar, Leash & Holder Trio",  units: [1, 1, 0, 1], price: 209, product: "collar-leash-holder-set-trio-offer" },
    { id: "harness-duo", name: "Pawstel Harness Duo",          units: [0, 1, 1, 0], price: 195, product: "pawstel-harness-duo" },
    { id: "duo",         name: "Pawstel Duo Offer",            units: [1, 1, 0, 0], price: 160, product: "pawstel-duo-offer" },
    { id: "leash-holder",name: "Leash & Holder Duo",           units: [0, 1, 0, 1], price: 129, product: "leash-holder-set-duo-offer" }
  ];
  BUNDLES.forEach(function (b) {
    b.was = b.units.reduce(function (n, u, i) { return n + u * SINGLES[KINDS[i]]; }, 0);
    b.save = b.was - b.price;
  });
  var WAS_BY_PRODUCT = {};
  BUNDLES.forEach(function (b) { WAS_BY_PRODUCT[b.product] = b.was; });

  var CAP = 24;                         // units of one kind priced by the search; anything above is priced singly
  function norm(u) {
    u = u || {};
    return KINDS.map(function (k) { var n = Math.floor(Number(u[k]) || 0); return n > 0 ? n : 0; });
  }
  function listSum(c) { return c.reduce(function (n, v, i) { return n + v * SINGLES[KINDS[i]]; }, 0); }

  /* cheapest split of [c, l, h, o] into bundles + singles. Small memoised exhaustive search. */
  var memo = {};
  function solve(c) {
    var key = c.join(",");
    if (memo[key]) return memo[key];
    var bestCost = listSum(c), pick = -1;
    for (var i = 0; i < BUNDLES.length; i++) {
      var u = BUNDLES[i].units;
      if (c[0] < u[0] || c[1] < u[1] || c[2] < u[2] || c[3] < u[3]) continue;
      var sub = solve([c[0] - u[0], c[1] - u[1], c[2] - u[2], c[3] - u[3]]);
      var cost = BUNDLES[i].price + sub.cost;
      if (cost < bestCost) { bestCost = cost; pick = i; }
    }
    return (memo[key] = { cost: bestCost, pick: pick });
  }

  function best(units) {
    var c = norm(units), over = [0, 0, 0, 0], i;
    for (i = 0; i < 4; i++) if (c[i] > CAP) { over[i] = c[i] - CAP; c[i] = CAP; }
    var original = listSum(c) + listSum(over);
    var counts = {}, left = c.slice(), r = solve(left);
    var total = r.cost + listSum(over);
    while (r.pick >= 0) {
      var b = BUNDLES[r.pick];
      counts[b.id] = (counts[b.id] || 0) + 1;
      left = left.map(function (v, k) { return v - b.units[k]; });
      r = solve(left);
    }
    var bundles = BUNDLES.filter(function (b) { return counts[b.id]; }).map(function (b) {
      return { id: b.id, name: b.name, count: counts[b.id], price: b.price, was: b.was, save: b.save, units: b.units.slice(), product: b.product };
    });
    var singles = {};
    KINDS.forEach(function (k, n) { singles[k] = left[n] + over[n]; });
    return { total: total, original: original, saving: original - total, bundles: bundles, singles: singles };
  }

  /* What one more `kind` costs on top of what is already there, and which bundle it unlocks. */
  function marginal(units, kind) {
    var u = {}; KINDS.forEach(function (k) { u[k] = (units && Number(units[k])) || 0; });
    var before = best(u);
    u[kind] = u[kind] + 1;
    var after = best(u);
    var price = after.total - before.total, single = SINGLES[kind], unlocks = null;
    if (price < single) {
      var had = {}; before.bundles.forEach(function (b) { had[b.id] = b.count; });
      after.bundles.forEach(function (b) { if (!unlocks && b.count > (had[b.id] || 0)) unlocks = b; });
    }
    return { kind: kind, price: price, single: single, saving: single - price, unlocks: unlocks, after: after };
  }

  function bundleLabel(b) { return (b.count > 1 ? b.count + " x " : "") + b.name; }
  function describe(units) {
    var r = best(units);
    r.names = r.bundles.map(bundleLabel);
    return r;
  }

  root.PawstelPricing = {
    KINDS: KINDS, SINGLES: SINGLES, LABELS: LABELS, LETTER: LETTER, BUNDLES: BUNDLES, WAS_BY_PRODUCT: WAS_BY_PRODUCT,
    best: best, marginal: marginal, describe: describe, bundleLabel: bundleLabel
  };
})(typeof window !== "undefined" ? window : globalThis);
