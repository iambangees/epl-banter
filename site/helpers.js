/* EPL Banter Naija — pure helpers (UMD, unit-tested). */
(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) module.exports = factory();
  else root.BanterHelpers = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  /* Scoring: exact score 5 · correct result 3 · +1 if goal difference
     also correct (result must be right; exact already includes it). */
  function scorePrediction(pred, result) {
    if (!pred || !result) return null;
    var ph = pred.h, pa = pred.a, rh = result.h, ra = result.a;
    if ([ph, pa, rh, ra].some(function (n) { return !Number.isInteger(n) || n < 0 || n > 15; })) return null;
    if (ph === rh && pa === ra) return 5;
    var ps = Math.sign(ph - pa), rs = Math.sign(rh - ra);
    if (ps !== rs) return 0;
    return 3 + ((ph - pa) === (rh - ra) ? 1 : 0);
  }
  function isLocked(fixture, nowMs) {
    return nowMs >= Date.parse(fixture.kickoff);
  }
  function canPredict(fixture, hasPass, nowMs) {
    if (isLocked(fixture, nowMs)) return { ok: false, reason: "locked" };
    if (!fixture.big && !hasPass) return { ok: false, reason: "pass" };
    return { ok: true };
  }
  function clubById(clubs, id) {
    for (var i = 0; i < clubs.length; i++) if (clubs[i].id === id) return clubs[i];
    return null;
  }
  function fillLine(tpl, ctx) {
    return tpl.replace(/\{club\}/g, ctx.club || "my club")
      .replace(/\{opp\}/g, ctx.opp || "the opposition")
      .replace(/\{rival\}/g, ctx.rival || "rival")
      .replace(/\{score\}/g, ctx.score || "");
  }
  /* Deterministic pick so a card is stable for a given seed. */
  function pickLine(lines, seed) {
    if (!lines || !lines.length) return "";
    var h = 0, s = String(seed);
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return lines[h % lines.length];
  }
  function banterCategory(result, clubId, fixture) {
    if (!result) return "prematch";
    var clubGoals = fixture.home === clubId ? result.h : result.a;
    var oppGoals = fixture.home === clubId ? result.a : result.h;
    if (clubGoals > oppGoals) return "win";
    if (clubGoals < oppGoals) return "loss";
    return "draw";
  }
  function aggregateLeague(rows) {
    /* rows: [{userId,name,club,points,exact,predictions}] → sorted + club table */
    var sorted = rows.slice().sort(function (a, b) {
      return b.points - a.points || b.exact - a.exact || a.name.localeCompare(b.name);
    });
    var clubs = {};
    rows.forEach(function (r) {
      if (!r.club) return;
      if (!clubs[r.club]) clubs[r.club] = { club: r.club, fans: 0, points: 0, exact: 0 };
      clubs[r.club].fans++; clubs[r.club].points += r.points; clubs[r.club].exact += r.exact;
    });
    var clubTable = Object.values(clubs).map(function (c) {
      c.avg = c.fans ? Math.round((c.points / c.fans) * 10) / 10 : 0; return c;
    }).sort(function (a, b) { return b.avg - a.avg || b.points - a.points; });
    return { leaderboard: sorted, clubTable: clubTable };
  }
  function watLabel(iso) {
    var d = new Date(Date.parse(iso) + 3600000); /* WAT = UTC+1 */
    var days = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
    var months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    var hh = String(d.getUTCHours()).padStart(2, "0");
    var mm = String(d.getUTCMinutes()).padStart(2, "0");
    return days[d.getUTCDay()] + " " + d.getUTCDate() + " " + months[d.getUTCMonth()] + " · " + hh + ":" + mm + " WAT";
  }
  return { scorePrediction: scorePrediction, isLocked: isLocked, canPredict: canPredict,
    clubById: clubById, fillLine: fillLine, pickLine: pickLine,
    banterCategory: banterCategory, aggregateLeague: aggregateLeague, watLabel: watLabel };
});
