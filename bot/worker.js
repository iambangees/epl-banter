/* EPL Banter Naija bot — Cloudflare Worker. House pattern (DataCheck/PrepNaija).
   Secrets: BOT_TOKEN, SETUP_KEY, WEBHOOK_SECRET. KV binding: GAME_KV.
   Results: auto-synced from the Premier League's own feed
   (footballapi.pulselive.com, compSeason 841) ONLY when a game is marked
   full-time (status C, phase F) and kickoff + both clubs match our fixture
   exactly. Owner /result in Telegram (restricted to the owner's @username,
   which Telegram itself attests in the webhook) or
   /setup?key=...&result=<fid>:<h>-<a> always overrides — sync never
   overwrites an existing result. Never invented. */
const APP_URL = "https://iambangees.github.io/epl-banter/";
const PASS_STARS = 50, PASS_DAYS = 30;
const OWNER_USERNAME = "iambangees"; /* only this Telegram account may /result */
/* fid -> [kickoffMs, big, home, away] — generated from site/data.js (verified 2026-12-18) */
const FIXTURES = {"mw16-bre-new":[1797683400000,0,"bre","new"],"mw16-bou-cov":[1797692400000,0,"bou","cov"],"mw16-lee-ful":[1797692400000,0,"lee","ful"],"mw16-mci-hul":[1797692400000,0,"mci","hul"],"mw16-liv-tot":[1797701400000,1,"liv","tot"],"mw16-bha-ips":[1797775200000,0,"bha","ips"],"mw16-sun-cry":[1797775200000,0,"sun","cry"],"mw16-nfo-eve":[1797775200000,0,"nfo","eve"],"mw16-ars-mun":[1797784200000,1,"ars","mun"],"mw16-che-avl":[1797883200000,1,"che","avl"],"mw17-avl-lee":[1798288200000,0,"avl","lee"],"mw17-eve-sun":[1798297200000,0,"eve","sun"],"mw17-ful-bha":[1798297200000,0,"ful","bha"],"mw17-ips-bre":[1798297200000,0,"ips","bre"],"mw17-tot-bou":[1798297200000,0,"tot","bou"],"mw17-hul-liv":[1798306200000,1,"hul","liv"],"mw17-new-mci":[1798315200000,1,"new","mci"],"mw17-cov-che":[1798380000000,0,"cov","che"],"mw17-mun-nfo":[1798389000000,1,"mun","nfo"],"mw17-cry-ars":[1798398000000,1,"cry","ars"],"mw18-hul-lee":[1798572600000,0,"hul","lee"],"mw18-tot-bha":[1798572600000,0,"tot","bha"],"mw18-eve-mci":[1798575300000,1,"eve","mci"],"mw18-cov-bre":[1798659000000,0,"cov","bre"],"mw18-cry-bou":[1798659000000,0,"cry","bou"],"mw18-ful-ars":[1798659000000,1,"ful","ars"],"mw18-mun-sun":[1798659000000,0,"mun","sun"],"mw18-new-nfo":[1798659000000,0,"new","nfo"],"mw18-avl-liv":[1798661700000,1,"avl","liv"],"mw18-ips-che":[1798661700000,0,"ips","che"],"mw19-lee-eve":[1798833600000,0,"lee","eve"],"mw19-bha-mun":[1798893000000,1,"bha","mun"],"mw19-ars-ips":[1798902000000,0,"ars","ips"],"mw19-bre-cry":[1798902000000,0,"bre","cry"],"mw19-liv-cov":[1798902000000,0,"liv","cov"],"mw19-nfo-ful":[1798902000000,0,"nfo","ful"],"mw19-sun-hul":[1798902000000,0,"sun","hul"],"mw19-bou-avl":[1798911000000,0,"bou","avl"],"mw19-che-new":[1798984800000,1,"che","new"],"mw19-mci-tot":[1798993800000,1,"mci","tot"]};
const CLUBS = { ars:"Arsenal", avl:"Aston Villa", bou:"Bournemouth", bre:"Brentford",
  bha:"Brighton", che:"Chelsea", cov:"Coventry City", cry:"Crystal Palace", eve:"Everton",
  ful:"Fulham", hul:"Hull City", ips:"Ipswich Town", lee:"Leeds United", liv:"Liverpool",
  mci:"Manchester City", mun:"Manchester United", new:"Newcastle United",
  nfo:"Nottingham Forest", sun:"Sunderland", tot:"Tottenham Hotspur" };
function json(o, status) {
  return new Response(JSON.stringify(o), { status: status || 200, headers: {
    "content-type": "application/json", "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "Content-Type" } });
}
async function tg(env, method, body) {
  const r = await fetch("https://api.telegram.org/bot" + env.BOT_TOKEN + "/" + method, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  return r.json();
}
function send(env, chatId, text, extra) {
  return tg(env, "sendMessage", Object.assign({ chat_id: chatId, text: text }, extra || {}));
}
function appButton() {
  return { reply_markup: { inline_keyboard: [[{ text: "⚽ Open EPL Banter Naija", web_app: { url: APP_URL } }]] } };
}
async function validateInitData(env, initData) {
  if (!initData || !env.BOT_TOKEN) return null;
  const p = new URLSearchParams(initData);
  const hash = p.get("hash"); if (!hash) return null;
  p.delete("hash");
  const check = [...p.entries()].sort((a, b) => a[0].localeCompare(b[0]))
    .map(([k, v]) => k + "=" + v).join("\n");
  const enc = new TextEncoder();
  const k1 = await crypto.subtle.importKey("raw", enc.encode("WebAppData"),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const secret = await crypto.subtle.sign("HMAC", k1, enc.encode(env.BOT_TOKEN));
  const k2 = await crypto.subtle.importKey("raw", secret,
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k2, enc.encode(check));
  const hex = [...new Uint8Array(sig)].map(x => x.toString(16).padStart(2, "0")).join("");
  if (hex !== hash) return null;
  if (Date.now() / 1000 - parseInt(p.get("auth_date") || "0", 10) > 86400) return null;
  try { return JSON.parse(p.get("user") || "null"); } catch { return null; }
}
function scorePrediction(pred, result) {
  if (pred.h === result.h && pred.a === result.a) return 5;
  if (Math.sign(pred.h - pred.a) !== Math.sign(result.h - result.a)) return 0;
  return 3 + ((pred.h - pred.a) === (result.h - result.a) ? 1 : 0);
}
function wat(ms) {
  const d = new Date(ms + 3600000);
  const days = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  return days[d.getUTCDay()] + " " + String(d.getUTCHours()).padStart(2, "0") + ":" +
    String(d.getUTCMinutes()).padStart(2, "0") + " WAT";
}
function nextFixtures(n, bigOnly) {
  const now = Date.now();
  return Object.entries(FIXTURES)
    .filter(([, f]) => f[0] > now && (!bigOnly || f[1]))
    .sort((a, b) => a[1][0] - b[1][0]).slice(0, n);
}
async function getResults(env) {
  const out = {};
  if (!env.GAME_KV) return out;
  const list = await env.GAME_KV.list({ prefix: "result:" });
  for (const k of list.keys) {
    const v = await env.GAME_KV.get(k.name);
    if (v) out[k.name.slice(7)] = JSON.parse(v);
  }
  return out;
}
/* --- Auto-entry: PL official feed sync (verified 2026-12-19, all 40 match) --- */
const PL_FEED = "https://footballapi.pulselive.com/football/fixtures" +
  "?comps=1&compSeasons=841&pageSize=500&sort=asc";
const SYNC_START = Date.UTC(2026, 11, 18, 23, 0); /* 19 Dec 2026 00:00 WAT */
const SYNC_END = Date.UTC(2027, 0, 4, 23, 0);     /* 5 Jan 2027 00:00 WAT */
const SYNC_THROTTLE_MS = 10 * 60 * 1000;
async function syncResults(env, opts) {
  opts = opts || {};
  const now = opts.now || Date.now();
  if (!env.GAME_KV) return { skipped: "no-kv" };
  if (now < SYNC_START || now > SYNC_END) return { skipped: "outside-window" };
  const existing = await getResults(env);
  const missing = Object.entries(FIXTURES)
    .filter(([fid, f]) => f[0] <= now && !existing[fid]);
  if (!missing.length) return { skipped: "nothing-missing", written: [] };
  if (!opts.force) {
    const last = parseInt((await env.GAME_KV.get("sync:last")) || "0", 10);
    if (now - last < SYNC_THROTTLE_MS) return { skipped: "throttled", written: [] };
  }
  await env.GAME_KV.put("sync:last", String(now));
  let feed;
  try {
    const r = await (opts.fetchFn || fetch)(PL_FEED, { headers: {
      "Origin": "https://www.premierleague.com",
      "Referer": "https://www.premierleague.com/" } });
    if (!r.ok) return { skipped: "feed-http-" + r.status, written: [] };
    const data = await r.json();
    feed = data && data.content;
    if (!Array.isArray(feed)) return { skipped: "feed-shape", written: [] };
  } catch (e) { return { skipped: "feed-error", written: [] }; }
  const written = [];
  for (const [fid, f] of missing) {
    const hit = feed.find(x => x && x.status === "C" && x.phase === "F" &&
      x.kickoff && x.kickoff.millis === f[0] &&
      x.teams && x.teams[0] && x.teams[1] &&
      x.teams[0].team && x.teams[0].team.club &&
      x.teams[1].team && x.teams[1].team.club &&
      String(x.teams[0].team.club.abbr || "").toLowerCase() === f[2] &&
      String(x.teams[1].team.club.abbr || "").toLowerCase() === f[3] &&
      Number.isInteger(x.teams[0].score) && Number.isInteger(x.teams[1].score));
    if (!hit) continue;
    /* Re-check right before writing: an owner /result may have landed
       while the feed was in flight, and it must never be overwritten. */
    if (await env.GAME_KV.get("result:" + fid)) continue;
    await env.GAME_KV.put("result:" + fid, JSON.stringify(
      { h: hit.teams[0].score, a: hit.teams[1].score, source: "auto" }));
    written.push(fid);
  }
  return { written };
}
async function buildLeague(env) {
  const results = await getResults(env);
  const users = {}, rows = {};
  if (!env.GAME_KV) return { leaderboard: [], clubTable: [], results };
  const ulist = await env.GAME_KV.list({ prefix: "user:" });
  for (const k of ulist.keys) {
    const v = await env.GAME_KV.get(k.name);
    if (v) users[k.name.slice(5)] = JSON.parse(v);
  }
  const plist = await env.GAME_KV.list({ prefix: "pred:" });
  for (const k of plist.keys) {
    const [, uid, fid] = k.name.split(":");
    const v = await env.GAME_KV.get(k.name);
    if (!v) continue;
    const pred = JSON.parse(v);
    if (!rows[uid]) rows[uid] = { userId: uid,
      name: (users[uid] && users[uid].name) || "Banter fan",
      club: (users[uid] && users[uid].club) || null,
      points: 0, exact: 0, predictions: 0 };
    rows[uid].predictions++;
    if (results[fid]) {
      const pts = scorePrediction(pred, results[fid]);
      rows[uid].points += pts;
      if (pts === 5) rows[uid].exact++;
    }
  }
  const leaderboard = Object.values(rows).sort((a, b) =>
    b.points - a.points || b.exact - a.exact || a.name.localeCompare(b.name)).slice(0, 50);
  const clubs = {};
  Object.values(rows).forEach(r => {
    if (!r.club) return;
    if (!clubs[r.club]) clubs[r.club] = { club: r.club, fans: 0, points: 0, exact: 0 };
    clubs[r.club].fans++; clubs[r.club].points += r.points; clubs[r.club].exact += r.exact;
  });
  const clubTable = Object.values(clubs)
    .map(c => Object.assign(c, { avg: c.fans ? Math.round(c.points / c.fans * 10) / 10 : 0 }))
    .sort((a, b) => b.avg - a.avg || b.points - a.points);
  return { leaderboard, clubTable, results };
}
async function grantPass(env, userId, chargeId) {
  if (!env.GAME_KV) return false;
  const dedupeKey = "pay:" + chargeId;
  if (await env.GAME_KV.get(dedupeKey)) return false;
  await env.GAME_KV.put(dedupeKey, "1", { expirationTtl: 60 * 60 * 24 * 90 });
  const cur = parseInt((await env.GAME_KV.get("pass:" + userId)) || "0", 10);
  const base = Math.max(cur, Date.now());
  await env.GAME_KV.put("pass:" + userId, String(base + PASS_DAYS * 86400000));
  return true;
}
async function handleMessage(env, msg) {
  const chatId = msg.chat.id;
  const text = (msg.text || "").trim();
  const cmd = text.split(/\s+/)[0].split("@")[0].toLowerCase();
  if (cmd === "/start" || cmd === "/help") {
    return send(env, chatId,
      "⚽ EPL Banter Naija\nFestive football, Naija style: pick your club, predict the big scores, send banter cards, climb the leaderboard.\n\n" +
      "Scoring: exact score 5 pts · correct result 3 · +1 if goal difference is right. Predictions lock at kickoff.\n\n" +
      "/fixtures — next big games\n/league — festive leaderboard\n/pass — Festive Pass (50⭐, predict all 40 games)",
      appButton());
  }
  if (cmd === "/fixtures") {
    const lines = nextFixtures(6, true).map(([, f]) =>
      "• " + CLUBS[f[2]] + " v " + CLUBS[f[3]] + " — " + wat(f[0]));
    return send(env, chatId, lines.length
      ? "Next big games (predict free):\n" + lines.join("\n")
      : "No big games left in the festive run. Check the app for the full list.", appButton());
  }
  if (cmd === "/league") {
    const { leaderboard } = await buildLeague(env);
    if (!leaderboard.length)
      return send(env, chatId, "No points on the board yet — first verified results land after full time. Predict now to be first.", appButton());
    const lines = leaderboard.slice(0, 10).map((r, i) =>
      (i + 1) + ". " + r.name + (r.club ? " (" + CLUBS[r.club] + ")" : "") + " — " + r.points + " pts");
    return send(env, chatId, "🏆 Festive leaderboard\n" + lines.join("\n"), appButton());
  }
  if (cmd === "/result") {
    const from = (msg.from && msg.from.username || "").toLowerCase();
    if (from !== OWNER_USERNAME)
      return send(env, chatId, "Results are entered by the owner only, after full time. Predict now, points land then.", appButton());
    const parts = text.split(/\s+/).slice(1);
    if (!parts.length) {
      const soon = Object.entries(FIXTURES)
        .filter(([, f]) => f[0] > Date.now() - 3 * 3600000)
        .sort((a, b) => a[1][0] - b[1][0]).slice(0, 8)
        .map(([fid, f]) => fid + "  " + CLUBS[f[2]] + " v " + CLUBS[f[3]] + " — " + wat(f[0]));
      return send(env, chatId,
        "Owner result entry:\n/result <fixture-id> <home>-<away>\ne.g. /result mw16-liv-tot 2-1\nClear a mistake: /result mw16-liv-tot clear\n\nNext fixtures:\n" + soon.join("\n"));
    }
    const fid = (parts[0] || "").toLowerCase(), score = (parts[1] || "").toLowerCase();
    if (!FIXTURES[fid])
      return send(env, chatId, "Unknown fixture id \"" + fid + "\". Send /result alone for the list.");
    if (score === "clear") {
      await env.GAME_KV.delete("result:" + fid);
      return send(env, chatId, "Cleared result for " + fid + ". Leaderboard recalculated.");
    }
    const m = score.match(/^(\d{1,2})-(\d{1,2})$/);
    if (!m) return send(env, chatId, "Score format: /result " + fid + " 2-1");
    await env.GAME_KV.put("result:" + fid,
      JSON.stringify({ h: parseInt(m[1], 10), a: parseInt(m[2], 10), source: "owner" }));
    const f = FIXTURES[fid];
    return send(env, chatId, "✅ " + CLUBS[f[2]] + " " + m[1] + "-" + m[2] + " " + CLUBS[f[3]] +
      " saved. Leaderboard updated — /league to see it.");
  }
  if (cmd === "/pass") {
    return send(env, chatId,
      "👑 Festive Pass — 50⭐ for 30 days.\nPredict ALL 40 festive games (free play = big games only) + extra banter pack. Open the app, Pass tab, to buy.",
      appButton());
  }
  return send(env, chatId, "Send /fixtures, /league or /pass — or open the app 👇", appButton());
}
async function handleUpdate(env, update) {
  if (update.message && update.message.successful_payment) {
    const sp = update.message.successful_payment;
    const parts = (sp.invoice_payload || "").split(":");
    const granted = await grantPass(env, parts[1], sp.telegram_payment_charge_id);
    if (granted) await send(env, update.message.chat.id,
      "✅ Festive Pass active for 30 days. All 40 games unlocked — go and collect points.");
    return;
  }
  if (update.pre_checkout_query) {
    const q = update.pre_checkout_query;
    const ok = (q.invoice_payload || "").startsWith("v1:") && q.currency === "XTR" &&
      q.total_amount === PASS_STARS;
    return tg(env, "answerPreCheckoutQuery", { pre_checkout_query_id: q.id, ok: !!ok,
      error_message: ok ? undefined : "Invalid invoice" });
  }
  if (update.message) return handleMessage(env, update.message);
}
export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(syncResults(env).catch(() => {}));
  },
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (req.method === "OPTIONS") return json({ ok: true });
    if (url.pathname === "/")
      return new Response("EPL Banter Naija bot is running (auto-entry v2). Open Telegram and send it /start.",
        { headers: { "content-type": "text/plain" } });
    if (url.pathname === "/setup") {
      if (!env.SETUP_KEY || url.searchParams.get("key") !== env.SETUP_KEY)
        return new Response("Forbidden — wrong or missing setup key.", { status: 403 });
      /* Owner-entered verified result: &result=mw16-liv-tot:2-1  (or :clear) */
      const resultParam = url.searchParams.get("result");
      if (resultParam) {
        const m = resultParam.match(/^([a-z0-9-]+):(\d{1,2})-(\d{1,2})$/);
        const clear = resultParam.match(/^([a-z0-9-]+):clear$/);
        if (clear && FIXTURES[clear[1]]) {
          await env.GAME_KV.delete("result:" + clear[1]);
          return new Response("Result cleared for " + clear[1] + ".", { headers: { "content-type": "text/plain" } });
        }
        if (!m || !FIXTURES[m[1]])
          return new Response("Bad result format. Use &result=mw16-liv-tot:2-1 with a real fixture id.",
            { status: 400, headers: { "content-type": "text/plain" } });
        await env.GAME_KV.put("result:" + m[1],
          JSON.stringify({ h: parseInt(m[2], 10), a: parseInt(m[3], 10), source: "owner" }));
        return new Response("Verified result saved: " + m[1] + " " + m[2] + "-" + m[3] +
          ". Leaderboard updated.", { headers: { "content-type": "text/plain" } });
      }
      const hook = await tg(env, "setWebhook", { url: url.origin + "/webhook",
        secret_token: env.WEBHOOK_SECRET, allowed_updates: ["message", "pre_checkout_query"] });
      const cmds = await tg(env, "setMyCommands", { commands: [
        { command: "start", description: "Open EPL Banter Naija" },
        { command: "fixtures", description: "Next big games" },
        { command: "league", description: "Festive leaderboard" },
        { command: "pass", description: "Festive Pass (50 Stars)" },
        { command: "help", description: "Help" } ] });
      return new Response("Setup complete. Webhook: " + (hook.ok ? "ok" : JSON.stringify(hook)) +
        ". Commands: " + (cmds.ok ? "ok" : "failed") +
        ". KV bound: " + (env.GAME_KV ? "yes" : "no") + ".",
        { headers: { "content-type": "text/plain" } });
    }
    if (url.pathname === "/webhook" && req.method === "POST") {
      if (env.WEBHOOK_SECRET &&
          req.headers.get("x-telegram-bot-api-secret-token") !== env.WEBHOOK_SECRET)
        return new Response("not found", { status: 404 });
      const update = await req.json().catch(() => null);
      if (update) await handleUpdate(env, update);
      return json({ ok: true });
    }
    if (url.pathname === "/api/results" && req.method === "GET") {
      if (ctx && ctx.waitUntil) ctx.waitUntil(syncResults(env).catch(() => {}));
      return json({ ok: true, results: await getResults(env) });
    }
    if (url.pathname === "/api/leaderboard" && req.method === "GET") {
      if (ctx && ctx.waitUntil) ctx.waitUntil(syncResults(env).catch(() => {}));
      const { leaderboard, clubTable } = await buildLeague(env);
      return json({ ok: true, leaderboard, clubTable });
    }
    if (url.pathname.startsWith("/api/") && req.method === "POST") {
      if (!env.GAME_KV) return json({ ok: false, error: "Storage unavailable." }, 503);
      const body = await req.json().catch(() => ({}));
      const user = await validateInitData(env, body.initData);
      if (!user) return json({ ok: false, error: "Open this inside Telegram." }, 401);
      const uid = String(user.id);
      const name = [user.first_name, user.last_name].filter(Boolean).join(" ") || "Banter fan";
      if (url.pathname === "/api/state") {
        const u = JSON.parse((await env.GAME_KV.get("user:" + uid)) || "{}");
        const preds = {};
        const list = await env.GAME_KV.list({ prefix: "pred:" + uid + ":" });
        for (const k of list.keys) {
          const v = await env.GAME_KV.get(k.name);
          if (v) preds[k.name.split(":")[2]] = JSON.parse(v);
        }
        const passUntil = parseInt((await env.GAME_KV.get("pass:" + uid)) || "0", 10);
        return json({ ok: true, club: u.club || null, preds, passUntil });
      }
      if (url.pathname === "/api/club") {
        if (!CLUBS[body.club]) return json({ ok: false, error: "Unknown club." }, 400);
        await env.GAME_KV.put("user:" + uid, JSON.stringify({ name, club: body.club }));
        return json({ ok: true });
      }
      if (url.pathname === "/api/predict") {
        const f = FIXTURES[body.fixtureId];
        if (!f) return json({ ok: false, error: "Unknown fixture." }, 400);
        if (Date.now() >= f[0])
          return json({ ok: false, error: "Locked — kickoff don reach." }, 403);
        const h = body.h, a = body.a;
        if (!Number.isInteger(h) || !Number.isInteger(a) || h < 0 || a < 0 || h > 15 || a > 15)
          return json({ ok: false, error: "Scores must be whole numbers 0–15." }, 400);
        if (!f[1]) {
          const passUntil = parseInt((await env.GAME_KV.get("pass:" + uid)) || "0", 10);
          if (passUntil <= Date.now())
            return json({ ok: false, error: "That game needs the Festive Pass." }, 403);
        }
        if (body.club && CLUBS[body.club])
          await env.GAME_KV.put("user:" + uid, JSON.stringify({ name, club: body.club }));
        else if (!(await env.GAME_KV.get("user:" + uid)))
          await env.GAME_KV.put("user:" + uid, JSON.stringify({ name, club: null }));
        await env.GAME_KV.put("pred:" + uid + ":" + body.fixtureId, JSON.stringify({ h, a }));
        return json({ ok: true });
      }
      if (url.pathname === "/api/invoice") {
        const payload = "v1:" + uid + ":festivepass:" + Math.random().toString(36).slice(2, 10);
        const r = await tg(env, "createInvoiceLink", {
          title: "EPL Banter Naija — Festive Pass",
          description: "30 days: predict all 40 festive games + extra banter pack.",
          payload, currency: "XTR",
          prices: [{ label: "Festive Pass (30 days)", amount: PASS_STARS }] });
        if (!r.ok) return json({ ok: false, error: "Could not create invoice." }, 502);
        return json({ ok: true, link: r.result });
      }
      if (url.pathname === "/api/entitlements") {
        const passUntil = parseInt((await env.GAME_KV.get("pass:" + uid)) || "0", 10);
        return json({ ok: true, passUntil, active: passUntil > Date.now() });
      }
    }
    return new Response("not found", { status: 404 });
  }
};
/* Exported for tests */
export const _test = { handleMessage, handleUpdate, validateInitData, grantPass,
  scorePrediction, buildLeague, syncResults, FIXTURES, CLUBS };
