/* EPL Banter Naija — Mini App logic.
   Local-first: club + predictions persist on device; when opened inside
   Telegram they also sync to the Worker (leaderboard + Pass). */
(function () {
  "use strict";
  var D = window.BanterData, H = window.BanterHelpers, I = window.BanterIcons, E = window.BanterEmblems;
  var API_BASES = ["https://epl-banter-api.vercel.app",
    "https://epl-banter-bot.iambangees.workers.dev"];
  var tg = window.Telegram && window.Telegram.WebApp;
  var inTelegram = !!(tg && tg.initData);
  if (tg) { try { tg.ready(); tg.expand(); } catch (e) {} }

  var store = {
    get: function (k, fb) { try { var v = localStorage.getItem("eplbanter:" + k); return v ? JSON.parse(v) : fb; } catch (e) { return fb; } },
    set: function (k, v) { try { localStorage.setItem("eplbanter:" + k, JSON.stringify(v)); } catch (e) {} }
  };
  var state = {
    club: store.get("club", null),
    preds: store.get("preds", {}),       /* fid -> {h,a} */
    drafts: {},                          /* fid -> {h,a} unsaved */
    results: {},                         /* fid -> {h,a} verified only */
    passUntil: store.get("passUntil", 0),
    tone: "en", kind: "match", seed: 1,
    banterFid: null, leagueView: "people", league: null
  };
  function hasPass() { return state.passUntil > Date.now(); }
  function $(s) { return document.querySelector(s); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var toastTimer;
  function toast(msg) {
    var t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2600);
  }
  function club(id) { return H.clubById(D.CLUBS, id); }
  function tile(c, lg) { return E.crestHTML(c, lg ? 54 : 38); }
  function shade(hex, f) { /* f<1 darken, >1 lighten toward white */
    var n = parseInt(hex.slice(1), 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255;
    function ch(v) { return Math.max(0, Math.min(255, Math.round(f < 1 ? v * f : v + (255 - v) * (f - 1)))); }
    return "rgb(" + ch(r) + "," + ch(g) + "," + ch(b) + ")";
  }
  function applyTheme(c) {
    var root = document.documentElement.style;
    if (!c) return;
    root.setProperty("--club", c.primary);
    root.setProperty("--club2", c.secondary);
    root.setProperty("--accent", c.accent);
    root.setProperty("--onclub", c.onPrimary);
    root.setProperty("--club-dark", shade(c.primary, 0.32));
    root.setProperty("--club-deep", shade(c.primary, 0.16));
    root.setProperty("--club-soft", shade(c.primary, 1.55));
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", shade(c.primary, 0.3));
  }
  async function api(path, opts) {
    var lastErr;
    for (var i = 0; i < API_BASES.length; i++) {
      try {
        var r = await fetch(API_BASES[i] + path, opts);
        if (r.ok || r.status < 500) return r;
        lastErr = new Error("http " + r.status);
      } catch (e) { lastErr = e; }
    }
    throw lastErr || new Error("offline");
  }
  function apiPost(path, body) {
    return api(path, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify(Object.assign({ initData: tg ? tg.initData : "" }, body)) });
  }

  /* ---------- club picker ---------- */
  function renderClubChip() {
    var chip = $("#clubChip");
    if (state.club) {
      var c = club(state.club);
      chip.innerHTML = tile(c) + "<span><b>" + esc(c.short) + "</b><small>" + esc(c.nickname) + "</small></span>";
      applyTheme(c);
    } else {
      chip.innerHTML = I.icon("shield", 18) + "<b>Pick club</b>";
    }
  }
  function renderClubGrid() {
    $("#clubGrid").innerHTML = D.CLUBS.map(function (c) {
      return '<button class="club-opt' + (state.club === c.id ? " sel" : "") + '" data-club="' + c.id +
        '" style="--opt:' + c.primary + ';--opt2:' + c.secondary + '">' + E.crestHTML(c, 76) +
        "<b>" + esc(c.name) + "</b><small>" + esc(c.nickname) + " · est. " + c.founded + "</small></button>";
    }).join("");
    document.querySelectorAll("[data-club]").forEach(function (b) {
      b.addEventListener("click", function () { setClub(b.getAttribute("data-club")); });
    });
  }
  function setClub(id) {
    state.club = id; store.set("club", id);
    renderClubChip(); renderClubGrid(); renderFixtures(); renderBanter();
    $("#clubModal").classList.remove("open");
    toast(club(id).name + " locked in. Banter loading.");
    if (inTelegram) apiPost("/api/club", { club: id }).catch(function () {});
  }

  /* ---------- fixtures + predictions ---------- */
  function fixtureCard(f) {
    var home = club(f.home), away = club(f.away), now = Date.now();
    var locked = H.isLocked(f, now), result = state.results[f.id];
    var pred = state.preds[f.id];
    var draft = state.drafts[f.id] || pred || { h: 1, a: 1 };
    var gate = H.canPredict(f, hasPass(), now);
    var html = '<article class="card' + (f.big ? " big" : "") + '" data-fid="' + f.id + '">';
    html += '<div class="meta">' + I.icon("calendar", 14) + H.watLabel(f.kickoff);
    if (f.big) html += '<span class="pill big">' + I.icon("flame", 12) + "Big game</span>";
    if (result) html += '<span class="pill lock">Full time</span>';
    else if (locked) html += '<span class="pill lock">' + I.icon("lock", 12) + "Locked</span>";
    else if (gate.ok) html += '<span class="pill open">Predictions open</span>';
    else html += '<span class="pill pass">' + I.icon("crown", 12) + "Pass game</span>";
    html += "</div>";
    html += '<div class="teams"><div class="team">' + tile(home, true) + "<b>" + esc(home.name) +
      '</b></div><span class="vs">VS</span><div class="team away">' + tile(away, true) +
      "<b>" + esc(away.name) + "</b></div></div>";
    if (result) {
      html += '<div class="result-line"><span class="score">' + result.h + " – " + result.a + "</span>" +
        "<span class='note'>verified result</span>";
      if (pred) {
        var pts = H.scorePrediction(pred, result);
        html += "<span class='note'>you called " + pred.h + "–" + pred.a + "</span>" +
          '<span class="pts">+' + pts + " pts</span>";
      } else html += "<span class='note'>no prediction from you</span>";
      html += "</div>";
    } else if (locked) {
      html += '<div class="result-line">' + (pred
        ? "<span class='saved-note'>" + I.icon("check", 15) + "Your call: " + pred.h + " – " + pred.a + "</span><span class='note'>awaiting verified result</span>"
        : "<span class='note'>Kickoff passed — predictions closed for this one.</span>") + "</div>";
    } else if (!gate.ok) {
      html += '<div class="result-line"><span class="note">Festive Pass holders predict every game.</span>' +
        '<button class="btn gold" data-gopass="1" style="margin-left:auto;padding:9px 14px">' +
        I.icon("crown", 15) + "Unlock</button></div>";
    } else {
      html += '<div class="predict">' +
        stepper(f.id, "h", draft.h) + '<span class="dash">–</span>' + stepper(f.id, "a", draft.a) +
        '<button class="save" data-save="' + f.id + '">' + (pred ? "Update" : "Lock it in") + "</button></div>";
      if (pred) html += '<div class="result-line"><span class="saved-note">' + I.icon("check", 15) +
        "Saved: " + pred.h + " – " + pred.a + "</span><span class='note'>editable until kickoff</span></div>";
    }
    return html + "</article>";
  }
  function stepper(fid, side, val) {
    return '<span class="stepper"><button data-step="' + fid + ":" + side + ':-1" aria-label="Decrease">' +
      I.icon("minus", 16) + '</button><output id="out-' + fid + "-" + side + '">' + val +
      '</output><button data-step="' + fid + ":" + side + ':1" aria-label="Increase">' +
      I.icon("plus", 16) + "</button></span>";
  }
  function renderFixtures() {
    var byMw = {};
    D.FIXTURES.forEach(function (f) { (byMw[f.mw] = byMw[f.mw] || []).push(f); });
    $("#fixtureList").innerHTML = Object.keys(byMw).sort().map(function (mw) {
      return '<h3 class="mw">Matchweek ' + mw + "</h3>" + byMw[mw].map(fixtureCard).join("");
    }).join("");
    $("#statBig").textContent = D.FIXTURES.filter(function (f) { return f.big; }).length;
    $("#statMine").textContent = Object.keys(state.preds).length;
    $("#fixturesNote").textContent = inTelegram
      ? "Predictions sync to the leaderboard automatically."
      : "You are browsing outside Telegram: predictions save on this device. Open the bot to join the leaderboard and buy the Pass.";
    document.querySelectorAll("[data-step]").forEach(function (b) {
      b.addEventListener("click", function () {
        var p = b.getAttribute("data-step").split(":");
        var fid = p[0], side = p[1], delta = parseInt(p[2], 10);
        var d = state.drafts[fid] || Object.assign({}, state.preds[fid] || { h: 1, a: 1 });
        d[side] = Math.max(0, Math.min(9, d[side] + delta));
        state.drafts[fid] = d;
        $("#out-" + fid + "-" + side).textContent = d[side];
      });
    });
    document.querySelectorAll("[data-save]").forEach(function (b) {
      b.addEventListener("click", function () { savePrediction(b.getAttribute("data-save")); });
    });
    document.querySelectorAll("[data-gopass]").forEach(function (b) {
      b.addEventListener("click", function () { switchTab("pass"); });
    });
  }
  async function savePrediction(fid) {
    var f = D.FIXTURES.filter(function (x) { return x.id === fid; })[0];
    var gate = H.canPredict(f, hasPass(), Date.now());
    if (!gate.ok) { toast(gate.reason === "locked" ? "Too late — kickoff don reach." : "That one needs the Festive Pass."); return; }
    var d = state.drafts[fid] || state.preds[fid] || { h: 1, a: 1 };
    state.preds[fid] = { h: d.h, a: d.a }; store.set("preds", state.preds);
    renderFixtures();
    toast("Prediction locked: " + club(f.home).short + " " + d.h + "–" + d.a + " " + club(f.away).short);
    if (inTelegram) {
      try {
        var r = await apiPost("/api/predict", { fixtureId: fid, h: d.h, a: d.a, club: state.club });
        var j = await r.json();
        if (!j.ok) toast(j.error || "Sync failed — saved on device.");
      } catch (e) { toast("Saved on device. Leaderboard sync will retry next open."); }
    }
  }

  /* ---------- banter studio ---------- */
  function banterFixture() {
    return D.FIXTURES.filter(function (f) { return f.id === state.banterFid; })[0] || D.FIXTURES[4];
  }
  function currentLine() {
    var f = banterFixture();
    var myClub = state.club ? club(state.club) : club(f.home);
    var oppId = f.home === myClub.id ? f.away : f.home;
    var opp = club(oppId);
    var rival = myClub.rival ? club(myClub.rival) : opp;
    var result = state.results[f.id];
    var cat, score = "";
    if (state.kind === "taunt") cat = "taunt";
    else if (result && (f.home === myClub.id || f.away === myClub.id)) {
      cat = H.banterCategory(result, myClub.id, f);
      score = club(f.home).short + " " + result.h + "–" + result.a + " " + club(f.away).short;
    } else cat = "prematch";
    var key = cat + (state.tone === "pidgin" ? "Pidgin" : "");
    var lines = (D.BANTER[key] || D.BANTER[cat] || []).slice();
    if (hasPass()) lines = lines.concat(D.BANTER["pass" + (state.tone === "pidgin" ? "Pidgin" : "")] || []);
    var tpl = H.pickLine(lines, f.id + ":" + cat + ":" + state.tone + ":" + state.seed);
    return { text: H.fillLine(tpl, { club: myClub.short, opp: opp.short, rival: rival.short, score: score }),
      fixture: f, myClub: myClub, cat: cat };
  }
  function renderBanter() {
    var sel = $("#banterFixture");
    if (!sel.options.length) {
      sel.innerHTML = D.FIXTURES.map(function (f) {
        return '<option value="' + f.id + '">MW' + f.mw + " · " + club(f.home).short + " v " +
          club(f.away).short + " · " + H.watLabel(f.kickoff) + "</option>";
      }).join("");
      var next = D.FIXTURES.filter(function (f) { return !H.isLocked(f, Date.now()); })[0] || D.FIXTURES[0];
      state.banterFid = next.id; sel.value = next.id;
    }
    var cur = currentLine(), f = cur.fixture;
    $("#banterCard").innerHTML =
      '<div class="banter-watermark">' + E.crestHTML(cur.myClub, 260) + "</div>" +
      '<div class="fixture-line">' + E.crestHTML(club(f.home), 52) + esc(club(f.home).short) +
      '<span class="vs">VS</span>' + E.crestHTML(club(f.away), 52) + esc(club(f.away).short) +
      '<span class="pill ' + (f.big ? "big" : "open") + '">' + (state.results[f.id] ? "Full time" : H.watLabel(f.kickoff)) + "</span></div>" +
      '<p class="banter-line">' + esc(cur.text) + "</p>" +
      '<div class="banter-foot"><span>EPL Banter Naija · ' + esc(cur.myClub.name) + " fan" +
      (hasPass() ? " · Pass holder" : "") + "</span><span>MW" + f.mw + " festive run</span></div>";
    $("#banterNote").textContent = state.results[f.id]
      ? "Full-time line from the verified result."
      : "Pre-match line. After full time, verified results unlock win / loss / draw cards.";
  }
  async function shareCard() {
    var cur = currentLine(), f = cur.fixture;
    var c = document.createElement("canvas"); c.width = 1080; c.height = 1080;
    var x = c.getContext("2d");
    var g = x.createLinearGradient(0, 0, 1080, 1080);
    g.addColorStop(0, cur.myClub.primary); g.addColorStop(0.45, "#0c2416"); g.addColorStop(1, "#07160e");
    x.fillStyle = g; x.fillRect(0, 0, 1080, 1080);
    x.strokeStyle = "rgba(182,240,156,.35)"; x.lineWidth = 3;
    x.beginPath(); x.arc(1080, 540, 300, 0, Math.PI * 2); x.stroke();
    x.beginPath(); x.moveTo(1080, 0); x.lineTo(1080, 1080); x.stroke();
    /* club-colour pattern stripes down the right edge */
    x.save(); x.globalAlpha = 0.5;
    for (var si = 0; si < 6; si++) {
      x.fillStyle = si % 2 ? cur.myClub.secondary : cur.myClub.primary;
      x.fillRect(960 + si * 20, 0, 20, 1080);
    }
    x.restore();
    var imgs = await Promise.all([E.loadCrest(club(f.home)), E.loadCrest(club(f.away))]);
    E.drawCrest(x, club(f.home), 70, 60, 150, imgs[0]);
    E.drawCrest(x, club(f.away), 250, 60, 150, imgs[1]);
    x.fillStyle = "#b6f09c"; x.font = "800 34px Inter, system-ui, sans-serif";
    x.fillText("EPL BANTER NAIJA", 440, 120);
    x.fillStyle = "#ffffff"; x.font = "800 44px Inter, system-ui, sans-serif";
    x.fillText(club(f.home).short + "  v  " + club(f.away).short, 440, 185);
    x.font = "600 30px Inter, system-ui, sans-serif"; x.fillStyle = "#a7c4ae";
    x.fillText(H.watLabel(f.kickoff) + " · Matchweek " + f.mw, 440, 240);
    x.fillStyle = "#ffffff"; x.font = "900 62px Inter, system-ui, sans-serif";
    wrapText(x, cur.text, 70, 420, 940, 78);
    x.font = "700 30px Inter, system-ui, sans-serif"; x.fillStyle = "#b6f09c";
    x.fillText(cur.myClub.name + " fan" + (hasPass() ? " · Festive Pass" : ""), 70, 990);
    var a = document.createElement("a");
    a.download = "epl-banter-" + f.id + ".png"; a.href = c.toDataURL("image/png");
    window.__lastShareCard = a.href; a.click();
    toast("Share card downloaded. Go and cause trouble.");
  }
  function wrapText(x, text, px, py, maxW, lh) {
    var words = text.split(" "), line = "", y = py;
    words.forEach(function (w) {
      if (x.measureText(line + w).width > maxW && line) { x.fillText(line, px, y); line = ""; y += lh; }
      line += w + " ";
    });
    if (line) x.fillText(line, px, y);
  }

  /* ---------- league ---------- */
  async function loadLeague() {
    var box = $("#leagueBox");
    box.innerHTML = '<div class="empty">' + I.icon("trophy", 34) + "<b>Loading the table…</b></div>";
    try {
      var r = await api("/api/leaderboard");
      var j = await r.json();
      if (!j.ok) throw new Error(j.error || "bad response");
      state.league = j; renderLeague();
    } catch (e) {
      box.innerHTML = '<div class="empty">' + I.icon("whistle", 34) +
        "<b>Leaderboard not reachable yet</b><span>The bot backend goes live with launch. " +
        "Your predictions on this device are safe.</span></div>";
    }
  }
  function renderLeague() {
    var box = $("#leagueBox"), j = state.league;
    if (!j) return;
    if (state.leagueView === "people") {
      if (!j.leaderboard.length) {
        box.innerHTML = '<div class="empty">' + I.icon("trophy", 34) +
          "<b>No points on the board yet</b><span>First verified results land after full time. " +
          "Predict the big games now to be first.</span></div>"; return;
      }
      box.innerHTML = "<table><thead><tr><th>#</th><th>Predictor</th><th>Club</th><th>Exact</th><th>Pts</th></tr></thead><tbody>" +
        j.leaderboard.map(function (r, i) {
          var c = r.club ? club(r.club) : null;
          return '<tr' + (r.me ? ' class="me"' : "") + '><td class="rank' + (i < 3 ? " top" : "") + '">' + (i + 1) +
            "</td><td><b>" + esc(r.name) + "</b></td><td>" + (c ? E.crestHTML(c, 30) + " " + esc(c.short) : "—") +
            "</td><td>" + r.exact + "</td><td><b>" + r.points + "</b></td></tr>";
        }).join("") + "</tbody></table>";
    } else {
      if (!j.clubTable.length) {
        box.innerHTML = '<div class="empty">' + I.icon("shield", 34) +
          "<b>Club table is empty</b><span>Pick a club and predict — your average carries your fanbase.</span></div>"; return;
      }
      box.innerHTML = "<table><thead><tr><th>#</th><th>Club</th><th>Fans</th><th>Avg pts</th><th>Total</th></tr></thead><tbody>" +
        j.clubTable.map(function (r, i) {
          var c = club(r.club);
          return "<tr><td class='rank" + (i < 3 ? " top" : "") + "'>" + (i + 1) + "</td><td>" +
            (c ? E.crestHTML(c, 34) + " " : "") + "<b>" + esc(c ? c.name : r.club) + "</b></td><td>" + r.fans + "</td><td><b>" + r.avg +
            "</b></td><td>" + r.points + "</td></tr>";
        }).join("") + "</tbody></table>";
    }
  }

  /* ---------- pass ---------- */
  function renderPass() {
    $("#buyLabel").textContent = hasPass() ? "Pass active — enjoy the run" : "Get Festive Pass · 50 Stars";
    $("#buyBtn").disabled = hasPass();
    $("#passNote").textContent = hasPass()
      ? "Active until " + new Date(state.passUntil).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" }) + ". All 40 games unlocked."
      : inTelegram ? "Tap to pay with Telegram Stars. Instant unlock."
        : "Open this inside the Telegram bot to buy with Stars.";
  }
  async function buyPass() {
    if (!inTelegram) { toast("Open the bot in Telegram to buy the Pass."); return; }
    try {
      var r = await apiPost("/api/invoice", {});
      var j = await r.json();
      if (!j.ok) { toast(j.error || "Could not create invoice."); return; }
      tg.openInvoice(j.link, function (status) {
        if (status === "paid") { toast("Pass paid. Unlocking…"); setTimeout(syncState, 1500); }
        else if (status === "failed") toast("Payment failed — no Stars taken.");
      });
    } catch (e) { toast("Backend not reachable yet. Try again after launch."); }
  }

  /* ---------- sync ---------- */
  async function syncState() {
    try {
      var r = await api("/api/results");
      var j = await r.json();
      if (j.ok) { state.results = j.results || {}; renderFixtures(); renderBanter(); }
    } catch (e) { /* pre-launch: no results, honest empty state */ }
    if (!inTelegram) return;
    try {
      var r2 = await apiPost("/api/state", {});
      var s = await r2.json();
      if (s.ok) {
        if (s.club && !state.club) { state.club = s.club; store.set("club", s.club); }
        if (s.preds) { state.preds = Object.assign({}, s.preds, state.preds); store.set("preds", state.preds); }
        if (s.passUntil) { state.passUntil = s.passUntil; store.set("passUntil", s.passUntil); }
        renderClubChip(); renderFixtures(); renderBanter(); renderPass();
      }
    } catch (e) {}
  }

  /* ---------- wiring ---------- */
  function switchTab(name) {
    document.querySelectorAll(".tab").forEach(function (t) {
      t.classList.toggle("active", t.getAttribute("data-tab") === name);
    });
    document.querySelectorAll("section").forEach(function (s) {
      s.classList.toggle("active", s.id === "tab-" + name);
    });
    if (name === "league" && !state.league) loadLeague();
  }
  document.querySelectorAll(".tab").forEach(function (t) {
    t.addEventListener("click", function () { switchTab(t.getAttribute("data-tab")); });
  });
  $("#clubChip").addEventListener("click", function () {
    renderClubGrid(); $("#clubModal").classList.add("open");
  });
  $("#clubModal").addEventListener("click", function (e) {
    if (e.target === this) this.classList.remove("open");
  });
  $("#banterFixture").addEventListener("change", function () {
    state.banterFid = this.value; state.seed = 1; renderBanter();
  });
  document.querySelectorAll("#toneChips .chip").forEach(function (chip) {
    chip.addEventListener("click", function () {
      if (chip.hasAttribute("data-tone")) {
        state.tone = chip.getAttribute("data-tone");
        document.querySelectorAll("[data-tone]").forEach(function (c) { c.classList.toggle("active", c === chip); });
      } else {
        state.kind = state.kind === "taunt" ? "match" : "taunt";
        chip.classList.toggle("active", state.kind === "taunt");
      }
      state.seed++; renderBanter();
    });
  });
  $("#shuffleBtn").addEventListener("click", function () { state.seed++; renderBanter(); });
  $("#copyBtn").addEventListener("click", async function () {
    var text = currentLine().text;
    try { await navigator.clipboard.writeText(text); toast("Banter copied. Paste am for group chat."); }
    catch (e) { toast(text); }
  });
  $("#shareBtn").addEventListener("click", shareCard);
  document.querySelectorAll("[data-league]").forEach(function (chip) {
    chip.addEventListener("click", function () {
      state.leagueView = chip.getAttribute("data-league");
      document.querySelectorAll("[data-league]").forEach(function (c) { c.classList.toggle("active", c === chip); });
      renderLeague();
    });
  });
  $("#leagueRefresh").addEventListener("click", loadLeague);
  $("#buyBtn").addEventListener("click", buyPass);

  I.hydrate(document);
  renderClubChip(); renderFixtures(); renderBanter(); renderPass();
  if (!state.club) { renderClubGrid(); $("#clubModal").classList.add("open"); }
  syncState();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(function () {});
})();
