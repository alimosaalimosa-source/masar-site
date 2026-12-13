/* Masar site logic: pricing (from config or Google Sheet API), calculator, lead form. */
(function () {
  "use strict";
  var CFG = window.MASAR_CONFIG || {};
  var P = CFG.PRICING;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var fmt = function (n) { return Math.round(n).toLocaleString("en-US") + " " + (P.currency || "ج.م"); };
  var isNum = function (v) { return typeof v === "number" && isFinite(v); };
  var pend = function (t) { return '<span class="pend">' + t + "</span>"; };

  if (CFG.REVIEW_MODE) document.body.classList.add("review");

  /* ---------------- nav ---------------- */
  var menuBtn = $(".menu-btn"), nav = $(".nav");
  menuBtn.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", open);
  });
  $$(".nav a").forEach(function (a) { a.addEventListener("click", function () { nav.classList.remove("open"); }); });

  /* ---------------- source tracking ---------------- */
  function detectSource() {
    var q = new URLSearchParams(location.search);
    var raw = (q.get("src") || q.get("utm_source") || "").toLowerCase();
    var map = { fb: "Facebook", facebook: "Facebook", ig: "Facebook", instagram: "Facebook", meta: "Facebook",
      tiktok: "TikTok", tt: "TikTok", group: "Groups", groups: "Groups", whatsapp: "WhatsApp" };
    var src = map[raw] || (raw ? raw : "");
    if (src) sessionStorage.setItem("masar_src", JSON.stringify({ source: src, campaign: q.get("utm_campaign") || "" }));
    var saved = sessionStorage.getItem("masar_src");
    return saved ? JSON.parse(saved) : { source: "Website", campaign: "" };
  }
  var SOURCE = detectSource();

  /* ---------------- WhatsApp ---------------- */
  function waLink(text) {
    if (!CFG.WHATSAPP_NUMBER) return null;
    return "https://wa.me/" + CFG.WHATSAPP_NUMBER + "?text=" + encodeURIComponent(text);
  }
  var waFloat = $("#waFloat");
  var floatLink = waLink("مرحباً، عايز أستفسر عن منظومة السباكة والصرف المتكاملة من مسار");
  if (floatLink) waFloat.href = floatLink; else waFloat.hidden = true;

  /* ---------------- static content from config ---------------- */
  function fillStatic() {
    var inc = P.base.includes || {};
    $$("[data-inc]").forEach(function (el) { el.textContent = inc[el.dataset.inc]; });
    $$("[data-area]").forEach(function (el) { el.textContent = "نخدم حالياً: " + (CFG.SERVICE_AREA || ""); });
    var W = CFG.WARRANTY || {};
    $$("[data-w]").forEach(function (el) {
      var v = W[el.dataset.w];
      el.innerHTML = v ? v : pend("يُحدد في العقد");
    });
    var promo = activePromo();
    $("#basePrice").innerHTML = isNum(P.base.price) ? fmt(promo ? promo.price : P.base.price) : pend("قيد الاعتماد");
    var pl = $("#promoLine");
    if (promo) {
      pl.hidden = false;
      pl.textContent = (promo.label || "عرض لفترة محدودة") + (promo.to ? " — حتى " + promo.to : "") + " (بدلاً من " + fmt(P.base.price) + ")";
    } else pl.hidden = true;
  }

  function activePromo() {
    var pr = P.promo;
    if (!pr || !pr.active || !isNum(pr.price)) return null;
    var today = new Date().toISOString().slice(0, 10);
    if (pr.from && today < pr.from) return null;
    if (pr.to && today > pr.to) return null;
    return pr;
  }

  /* ---------------- calculator ---------------- */
  var cf = $("#calcForm");
  function buildCalcControls() {
    var sel = $("#levelSel");
    sel.innerHTML = P.materialLevels.map(function (l) { return '<option value="' + l.id + '">' + l.label + "</option>"; }).join("");
    $("#addonsBox").innerHTML = P.addons.map(function (a) {
      return '<label class="addon"><input type="checkbox" value="' + a.id + '"> ' + a.label +
        "<em>" + (isNum(a.price) ? "+" + fmt(a.price) : "يتسعّر في المعاينة") + "</em></label>";
    }).join("");
  }

  function readCalc() {
    var n = function (name, d) { var v = parseInt(cf.elements[name].value, 10); return isFinite(v) && v > 0 ? v : d; };
    return {
      area: n("area", 0), baths: n("baths", 1), kitchens: n("kitchens", 1), points: n("points", 0),
      level: cf.elements.level.value,
      addons: $$("#addonsBox input:checked").map(function (i) { return i.value; })
    };
  }

  function estimate(x) {
    var promo = activePromo();
    var base = promo ? promo.price : P.base.price;
    var inc = P.base.includes, E = P.extras;
    var lines = [{ label: P.base.label + (promo ? " (عرض)" : ""), amount: base }], pending = [];
    function extra(key, qty, unitLabel) {
      if (qty <= 0) return;
      var e = E[key];
      if (isNum(e.price)) lines.push({ label: e.label + " × " + qty + (unitLabel || ""), amount: e.price * qty });
      else pending.push(e.label + " × " + qty);
    }
    extra("perExtraBath", x.baths - inc.maxBaths);
    extra("perExtraKitchen", x.kitchens - inc.maxKitchens);
    extra("perExtraPoint", x.points - inc.maxPoints);
    extra("perExtraSqm", x.area - inc.maxArea);
    var lvl = P.materialLevels.filter(function (l) { return l.id === x.level; })[0];
    if (lvl && lvl.add !== 0) {
      if (isNum(lvl.add)) lines.push({ label: "خامات " + lvl.label, amount: lvl.add });
      else pending.push("فرق خامات " + lvl.label);
    }
    x.addons.forEach(function (id) {
      var a = P.addons.filter(function (z) { return z.id === id; })[0];
      if (!a) return;
      if (isNum(a.price)) lines.push({ label: a.label, amount: a.price });
      else pending.push(a.label);
    });
    var subtotal = lines.reduce(function (s, l) { return s + (isNum(l.amount) ? l.amount : 0); }, 0);
    var disc = P.discountPercent > 0 ? subtotal * P.discountPercent / 100 : 0;
    if (disc) lines.push({ label: "خصم " + P.discountPercent + "%", amount: -disc });
    return { lines: lines, pending: pending, total: subtotal - disc, baseOk: isNum(base) };
  }

  var lastEstimate = null;
  function renderCalc() {
    var x = readCalc();
    var suggested = x.baths * 6 + x.kitchens * 3 + 2;
    $("#pointsHint").textContent = "تقدير تقريبي لعدد النقاط لشقة بـ " + x.baths + " حمام و" + x.kitchens + " مطبخ: حوالي " + suggested + " نقطة (حوض، دش، سيفون، شطاف، غسالة…).";
    var r = estimate(x);
    lastEstimate = { input: x, total: r.total, pending: r.pending };
    if (!r.baseOk) { $("#estTotal").innerHTML = pend("قيد الاعتماد"); }
    else $("#estTotal").textContent = (r.pending.length ? "من " : "") + fmt(r.total);
    $("#estBreak").innerHTML = r.lines.map(function (l) {
      return "<div><span>" + l.label + "</span><span>" + (isNum(l.amount) ? fmt(l.amount) : "—") + "</span></div>";
    }).join("");
    $("#estPending").innerHTML = r.pending.length
      ? "<b>بنود تتسعّر بعد المعاينة:</b><br>• " + r.pending.join("<br>• ")
      : "";
  }

  $("#calcToOrder").addEventListener("click", function () {
    var x = readCalc(), f = $("#leadForm").elements;
    if (x.area) f.area.value = x.area;
    f.baths.value = x.baths; f.kitchens.value = x.kitchens;
  });

  /* ---------------- lead form ---------------- */
  var form = $("#leadForm"), errBox = $("#formErr"), btn = $("#submitBtn");

  function normPhone(v) {
    v = String(v || "").replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); })
      .replace(/[۰-۹]/g, function (d) { return "۰۱۲۳۴۵۶۷۸۹".indexOf(d); })
      .replace(/[\s\-()]/g, "");
    v = v.replace(/^\+?0{0,2}20(?=1)/, "0");
    return v;
  }
  function newRequestId() {
    var d = new Date(), p = function (n) { return ("0" + n).slice(-2); };
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", rnd = "";
    var a = new Uint32Array(5); (window.crypto || window.msCrypto).getRandomValues(a);
    for (var i = 0; i < 5; i++) rnd += chars[a[i] % chars.length];
    return "MS-" + String(d.getFullYear()).slice(2) + p(d.getMonth() + 1) + p(d.getDate()) + "-" + rnd;
  }
  // One ID per form fill: retries / double clicks reuse the same ID so the backend can de-duplicate.
  function pendingId() {
    var id = sessionStorage.getItem("masar_rid_pending");
    if (!id) { id = newRequestId(); sessionStorage.setItem("masar_rid_pending", id); }
    return id;
  }

  function validate() {
    var f = form.elements, errs = [];
    $$(".bad", form).forEach(function (e) { e.classList.remove("bad"); });
    function bad(el, msg) { el.classList.add("bad"); errs.push(msg); }
    if (f.name.value.trim().length < 2) bad(f.name, "اكتب الاسم");
    var ph = normPhone(f.phone.value);
    if (!/^01[0125]\d{8}$/.test(ph)) bad(f.phone, "رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015");
    if (!f.stage.value) bad(f.stage, "اختار مرحلة الشقة");
    if (!f.plot.value.trim()) bad(f.plot, "اكتب رقم القطعة");
    if (!f.consent.checked) bad(f.consent, "لازم توافق على التواصل وسياسة الخصوصية");
    return { ok: !errs.length, errs: errs, phone: ph };
  }

  function showSuccess(rid, name, demo) {
    form.hidden = true;
    var s = $("#success"); s.hidden = false;
    $("#ridOut").textContent = rid;
    var link = waLink("مرحباً، أنا " + name + "، ورقم طلبي في مسار: " + rid);
    var wb = $("#waBtn");
    if (link) wb.href = link;
    else { wb.removeAttribute("href"); wb.textContent = "رقم WhatsApp لم يُضبط بعد"; wb.style.opacity = ".5"; }
    $("#demoNote").hidden = !demo;
    s.focus();
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    errBox.hidden = true;
    var v = validate();
    if (!v.ok) { errBox.innerHTML = v.errs.join("<br>"); errBox.hidden = false; return; }
    var f = form.elements, rid = pendingId();
    // Honeypot: bots fill the hidden field; fake success, send nothing.
    if (f.website.value) { showSuccess(rid, f.name.value.trim(), false); return; }
    var num = function (el) { var n = parseInt(el.value, 10); return isFinite(n) ? n : ""; };
    var payload = {
      requestId: rid, createdAt: new Date().toISOString(),
      name: f.name.value.trim(), phone: v.phone, stage: f.stage.value, plot: f.plot.value.trim(),
      area: num(f.area), baths: num(f.baths), kitchens: num(f.kitchens),
      service: f.service.value, timeline: f.timeline.value, consent: true,
      source: SOURCE.source, campaign: SOURCE.campaign,
      estimate: lastEstimate ? Math.round(lastEstimate.total) : "",
      estimatePending: lastEstimate ? lastEstimate.pending.join(" | ") : ""
    };
    btn.disabled = true; btn.textContent = "جاري الإرسال…";

    var done = function (demo, serverId) {
      // If the server matched an earlier request (same phone within 24h), show that original ID.
      if (serverId) rid = serverId;
      sessionStorage.removeItem("masar_rid_pending");
      localStorage.setItem("masar_last_request", rid);
      showSuccess(rid, payload.name, demo);
    };
    var fail = function (msg) {
      btn.disabled = false; btn.textContent = "إرسال الطلب";
      errBox.textContent = msg || "حصلت مشكلة في الإرسال. جرّب تاني، ورقم طلبك هيفضل زي ما هو فمش هيتسجل مرتين.";
      errBox.hidden = false;
    };

    if (!CFG.API_URL) {
      // Demo mode (before Phase 4): keep a local copy only so the flow can be reviewed.
      var demo = JSON.parse(localStorage.getItem("masar_demo_leads") || "[]");
      if (!demo.some(function (d) { return d.requestId === rid; })) demo.push(payload);
      localStorage.setItem("masar_demo_leads", JSON.stringify(demo));
      setTimeout(function () { done(true); }, 400);
      return;
    }
    // text/plain avoids a CORS preflight, which Apps Script web apps do not answer.
    fetch(CFG.API_URL, { method: "POST", body: JSON.stringify({ action: "lead", lead: payload }) })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (res && res.ok) done(false, res.requestId);
        else fail(res && res.error === "invalid" ? "في بيانات ناقصة أو غير صحيحة." : null);
      })
      .catch(function () { fail(); });
  });

  /* ---------------- pricing from Google Sheet (Phase 4) ---------------- */
  function loadRemotePricing() {
    if (!CFG.API_URL) return Promise.resolve();
    var ctrl = window.AbortController ? new AbortController() : null;
    var t = setTimeout(function () { if (ctrl) ctrl.abort(); }, 6000);
    return fetch(CFG.API_URL + "?action=pricing", ctrl ? { signal: ctrl.signal } : {})
      .then(function (r) { return r.json(); })
      .then(function (res) { if (res && res.ok && res.pricing) P = CFG.PRICING = res.pricing; })
      .catch(function () { /* keep local defaults */ })
      .then(function () { clearTimeout(t); });
  }

  function init() {
    fillStatic();
    buildCalcControls();
    renderCalc();
  }
  cf.addEventListener("input", renderCalc);
  cf.addEventListener("change", renderCalc);
  init();
  loadRemotePricing().then(function () { if (CFG.API_URL) init(); });
})();
