/* Bot tests: mock KV + Telegram fetch, exercise worker handlers directly. */
import worker, { _test } from "./worker.js";
import crypto from "crypto";

let pass = 0, fail = 0;
function ok(name, cond) { if (cond) { pass++; console.log("PASS —", name); }
  else { fail++; console.log("FAIL —", name); } }

function mockKV() {
  const store = new Map();
  return { store,
    async get(k) { return store.has(k) ? store.get(k) : null; },
    async put(k, v) { store.set(k, String(v)); },
    async delete(k) { store.delete(k); },
    async list({ prefix }) {
      return { keys: [...store.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name })) };
    } };
}
const sent = [];
global.fetch = async (url, opts) => {
  const body = JSON.parse(opts.body);
  sent.push({ url, body });
  if (url.includes("createInvoiceLink"))
    return { json: async () => ({ ok: true, result: "https://t.me/invoice/test" }) };
  return { json: async () => ({ ok: true, result: true }) };
};
function env(kv) { return { BOT_TOKEN: "test-token", SETUP_KEY: "setup123",
  WEBHOOK_SECRET: "hooksecret", GAME_KV: kv }; }
function initData(user) {
  const params = new URLSearchParams({
    auth_date: String(Math.floor(Date.now() / 1000)),
    query_id: "AAEtest", user: JSON.stringify(user) });
  const check = [...params.entries()].sort((a, b) => a[0].localeCompare(b[0]))
    .map(([k, v]) => k + "=" + v).join("\n");
  const secret = crypto.createHmac("sha256", "WebAppData").update("test-token").digest();
  const hash = crypto.createHmac("sha256", secret).update(check).digest("hex");
  params.set("hash", hash);
  return params.toString();
}
const req = (path, body, headers) => new Request("https://worker.test" + path, {
  method: body ? "POST" : "GET",
  headers: Object.assign({ "content-type": "application/json" }, headers || {}),
  body: body ? JSON.stringify(body) : undefined });

/* fixture snapshot sanity */
ok("40 fixtures in worker", Object.keys(_test.FIXTURES).length === 40);
ok("13 big games in worker", Object.values(_test.FIXTURES).filter(f => f[1]).length === 13);
ok("20 clubs in worker", Object.keys(_test.CLUBS).length === 20);
ok("scoring exact/result/gd", _test.scorePrediction({h:2,a:1},{h:2,a:1}) === 5 &&
  _test.scorePrediction({h:3,a:1},{h:2,a:0}) === 4 &&
  _test.scorePrediction({h:1,a:0},{h:0,a:2}) === 0);

/* commands */
{
  const e = env(mockKV()); sent.length = 0;
  await _test.handleMessage(e, { chat: { id: 1 }, text: "/start" });
  ok("/start replies with app button", sent.length === 1 &&
    sent[0].body.text.includes("EPL Banter Naija") &&
    sent[0].body.reply_markup.inline_keyboard[0][0].web_app.url.includes("epl-banter"));
  sent.length = 0;
  await _test.handleMessage(e, { chat: { id: 1 }, text: "/fixtures" });
  ok("/fixtures lists games or honest empty", sent[0].body.text.length > 10);
  sent.length = 0;
  await _test.handleMessage(e, { chat: { id: 1 }, text: "/league" });
  ok("/league empty state honest", sent[0].body.text.includes("No points"));
  sent.length = 0;
  await _test.handleMessage(e, { chat: { id: 1 }, text: "/pass" });
  ok("/pass states 50 stars", sent[0].body.text.includes("50"));
}

/* initData validation */
{
  const e = env(mockKV());
  const good = await _test.validateInitData(e, initData({ id: 42, first_name: "Ada" }));
  ok("valid initData accepted", good && good.id === 42);
  const bad = await _test.validateInitData(e, initData({ id: 42 }) + "x");
  ok("tampered initData rejected", bad === null);
}

/* predict flow: big free, small gated, lock enforced */
{
  const kv = mockKV(), e = env(kv);
  const ada = initData({ id: 42, first_name: "Ada" });
  let r = await worker.fetch(req("/api/predict",
    { initData: ada, fixtureId: "mw16-liv-tot", h: 2, a: 1, club: "liv" }), e);
  let j = await r.json();
  /* mw16-liv-tot kickoff 2026-12-19 — before that this passes; after, locked.
     Assert whichever honest branch applies at run time. */
  const locked = Date.now() >= _test.FIXTURES["mw16-liv-tot"][0];
  ok("big-game predict " + (locked ? "locked after kickoff" : "accepted free"),
    locked ? (r.status === 403) : (j.ok === true));
  r = await worker.fetch(req("/api/predict",
    { initData: ada, fixtureId: "mw19-sun-hul", h: 1, a: 0, club: "liv" }), e);
  j = await r.json();
  ok("small game gated without pass", r.status === 403 && j.error.includes("Pass"));
  r = await worker.fetch(req("/api/predict",
    { initData: ada, fixtureId: "nope", h: 1, a: 0 }), e);
  ok("unknown fixture rejected", r.status === 400);
  r = await worker.fetch(req("/api/predict",
    { initData: ada, fixtureId: "mw19-mci-tot", h: -1, a: 0 }), e);
  ok("negative score rejected", r.status === 400);
  r = await worker.fetch(req("/api/predict", { fixtureId: "mw19-mci-tot", h: 1, a: 0 }), e);
  ok("no initData rejected", r.status === 401);
}

/* pass grant + dedupe + unlock */
{
  const kv = mockKV(), e = env(kv);
  const g1 = await _test.grantPass(e, "42", "charge1");
  const g2 = await _test.grantPass(e, "42", "charge1");
  ok("pass granted once, replay deduped", g1 === true && g2 === false);
  const ada = initData({ id: 42, first_name: "Ada" });
  const r = await worker.fetch(req("/api/predict",
    { initData: ada, fixtureId: "mw19-sun-hul", h: 1, a: 0, club: "sun" }), e);
  const j = await r.json();
  const locked = Date.now() >= _test.FIXTURES["mw19-sun-hul"][0];
  ok("pass unlocks small game", locked ? r.status === 403 : j.ok === true);
  const ri = await worker.fetch(req("/api/invoice", { initData: ada }), e);
  const ji = await ri.json();
  ok("invoice link created", ji.ok && ji.link.includes("invoice"));
}

/* results entry + league scoring */
{
  const kv = mockKV(), e = env(kv);
  await kv.put("user:42", JSON.stringify({ name: "Ada", club: "liv" }));
  await kv.put("user:43", JSON.stringify({ name: "Bola", club: "tot" }));
  await kv.put("pred:42:mw16-liv-tot", JSON.stringify({ h: 2, a: 1 })); /* exact */
  await kv.put("pred:43:mw16-liv-tot", JSON.stringify({ h: 0, a: 2 })); /* wrong */
  let r = await worker.fetch(req("/setup?key=wrong&result=mw16-liv-tot:2-1"), e);
  ok("result entry needs setup key", r.status === 403);
  r = await worker.fetch(req("/setup?key=setup123&result=mw16-liv-tot:2-1"), e);
  ok("owner result saved", r.status === 200 && (await r.text()).includes("saved"));
  r = await worker.fetch(req("/setup?key=setup123&result=fake-id:2-1"), e);
  ok("fake fixture result rejected", r.status === 400);
  r = await worker.fetch(req("/api/leaderboard"), e);
  const j = await r.json();
  ok("leaderboard scores exact=5 wrong=0", j.ok &&
    j.leaderboard[0].name === "Ada" && j.leaderboard[0].points === 5 &&
    j.leaderboard[0].exact === 1 && j.leaderboard[1].points === 0);
  ok("club table present", j.clubTable.length === 2 && j.clubTable[0].club === "liv");
  r = await worker.fetch(req("/api/results"), e);
  const jr = await r.json();
  ok("results endpoint", jr.results["mw16-liv-tot"].h === 2);
}

/* webhook secret + payment update */
{
  const kv = mockKV(), e = env(kv);
  let r = await worker.fetch(req("/webhook", { message: { chat: { id: 1 }, text: "/start" } },
    { "x-telegram-bot-api-secret-token": "wrong" }), e);
  ok("webhook rejects wrong secret", r.status === 404);
  sent.length = 0;
  await _test.handleUpdate(e, { message: { chat: { id: 9 },
    successful_payment: { invoice_payload: "v1:42:festivepass:abc",
      telegram_payment_charge_id: "ch9", currency: "XTR", total_amount: 50 } } });
  ok("payment grants + confirms", sent.some(s => s.body.text && s.body.text.includes("Festive Pass active")));
  sent.length = 0;
  await _test.handleUpdate(e, { pre_checkout_query: { id: "q1",
    invoice_payload: "v1:42:festivepass:abc", currency: "XTR", total_amount: 50 } });
  ok("pre-checkout ok for 50 XTR", sent[0].body.ok === true);
  sent.length = 0;
  await _test.handleUpdate(e, { pre_checkout_query: { id: "q2",
    invoice_payload: "v1:42:festivepass:abc", currency: "XTR", total_amount: 10 } });
  ok("pre-checkout rejects wrong amount", sent[0].body.ok === false);
}


/* owner /result command */
{
  const kv = mockKV(), e = env(kv);
  const owner = { chat: { id: 7 }, from: { username: "iambangees" } };
  const fan = { chat: { id: 8 }, from: { username: "somefan" } };
  sent.length = 0;
  await _test.handleMessage(e, Object.assign({}, fan, { text: "/result mw16-liv-tot 9-9" }));
  ok("non-owner /result refused", sent[0].body.text.includes("owner only") &&
    !(await kv.get("result:mw16-liv-tot")));
  sent.length = 0;
  await _test.handleMessage(e, Object.assign({}, owner, { text: "/result" }));
  ok("owner /result lists fixture ids", sent[0].body.text.includes("mw16-"));
  sent.length = 0;
  await _test.handleMessage(e, Object.assign({}, owner, { text: "/result mw16-liv-tot 2-1" }));
  ok("owner /result saves score", sent[0].body.text.includes("Liverpool 2-1 Tottenham") &&
    JSON.parse(await kv.get("result:mw16-liv-tot")).h === 2);
  sent.length = 0;
  await _test.handleMessage(e, Object.assign({}, owner, { text: "/result fake-id 1-0" }));
  ok("owner /result rejects fake fixture", sent[0].body.text.includes("Unknown fixture"));
  sent.length = 0;
  await _test.handleMessage(e, Object.assign({}, owner, { text: "/result mw16-liv-tot clear" }));
  ok("owner /result clear works", sent[0].body.text.includes("Cleared") &&
    !(await kv.get("result:mw16-liv-tot")));
}

/* auto-entry sync rules (mock PL feed) */
{
  const BRE = _test.FIXTURES["mw16-bre-new"], LIV = _test.FIXTURES["mw16-liv-tot"];
  const game = (f, status, phase, h, a, home, away) => ({ status, phase,
    kickoff: { millis: f[0] },
    teams: [{ team: { club: { abbr: home || f[2].toUpperCase() } }, score: h },
            { team: { club: { abbr: away || f[3].toUpperCase() } }, score: a }] });
  const feedOf = games => async () => ({ ok: true, json: async () => ({ content: games }) });
  const afterFT = BRE[0] + 3 * 3600000; /* bre-new done, liv-tot not kicked off yet... */
  const now = LIV[0] + 3 * 3600000;     /* ...so use after both for write tests */

  /* FT writes, live/upcoming don't */
  let kv = mockKV(), e = env(kv);
  let r = await _test.syncResults(e, { now, fetchFn: feedOf([
    game(BRE, "C", "F", 2, 1), game(LIV, "L", "2", 3, 0)]) });
  ok("sync writes FT only, live ignored", r.written.length === 1 &&
    r.written[0] === "mw16-bre-new" &&
    JSON.parse(await kv.get("result:mw16-bre-new")).source === "auto" &&
    !(await kv.get("result:mw16-liv-tot")));
  r = await _test.syncResults(e, { now: now + 3600000, fetchFn: feedOf([
    game(LIV, "U", "0", null, null)]) });
  ok("sync ignores upcoming game", r.written.length === 0 &&
    !(await kv.get("result:mw16-liv-tot")));

  /* owner override never overwritten */
  kv = mockKV(); e = env(kv);
  await kv.put("result:mw16-bre-new", JSON.stringify({ h: 9, a: 9, source: "owner" }));
  r = await _test.syncResults(e, { now, fetchFn: feedOf([game(BRE, "C", "F", 2, 1)]) });
  ok("sync never overwrites owner result", !r.written.includes("mw16-bre-new") &&
    JSON.parse(await kv.get("result:mw16-bre-new")).h === 9);

  /* mismatch refused: wrong clubs / wrong kickoff / non-integer score */
  kv = mockKV(); e = env(kv);
  const wrongKickoff = game(BRE, "C", "F", 2, 1); wrongKickoff.kickoff.millis += 3600000;
  r = await _test.syncResults(e, { now, fetchFn: feedOf([
    game(BRE, "C", "F", 2, 1, "ARS", "NEW"), wrongKickoff,
    game(LIV, "C", "F", 1.5, 0)]) });
  ok("sync refuses club/kickoff/score mismatch", r.written.length === 0 &&
    !(await kv.get("result:mw16-bre-new")) && !(await kv.get("result:mw16-liv-tot")));

  /* throttle: second sync within 10 min does not fetch */
  kv = mockKV(); e = env(kv);
  let fetches = 0;
  const counting = async () => { fetches++;
    return { ok: true, json: async () => ({ content: [] }) }; };
  await _test.syncResults(e, { now, fetchFn: counting });
  r = await _test.syncResults(e, { now: now + 5 * 60000, fetchFn: counting });
  ok("sync throttled to 10 min", fetches === 1 && r.skipped === "throttled");
  r = await _test.syncResults(e, { now: now + 11 * 60000, fetchFn: counting });
  ok("sync runs again after throttle", fetches === 2);

  /* outside festive window: no-op, no fetch */
  kv = mockKV(); e = env(kv); fetches = 0;
  r = await _test.syncResults(e, { now: Date.UTC(2026, 11, 1), fetchFn: counting });
  ok("sync no-ops before window", r.skipped === "outside-window" && fetches === 0);
  r = await _test.syncResults(e, { now: Date.UTC(2027, 0, 10), fetchFn: counting });
  ok("sync no-ops after window", r.skipped === "outside-window" && fetches === 0);

  /* feed failure is silent, writes nothing */
  kv = mockKV(); e = env(kv);
  r = await _test.syncResults(e, { now, fetchFn: async () => { throw new Error("down"); } });
  ok("sync survives feed failure", r.written.length === 0 &&
    !(await kv.get("result:mw16-bre-new")));
}

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
