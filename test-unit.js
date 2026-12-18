const D = require("./site/data.js");
const H = require("./site/helpers.js");
const E = require("./site/emblems.js");
let pass = 0, fail = 0;
function ok(name, cond) { if (cond) { pass++; console.log("PASS —", name); }
  else { fail++; console.log("FAIL —", name); } }

/* data integrity */
ok("20 clubs", D.CLUBS.length === 20);
ok("unique club ids", new Set(D.CLUBS.map(c => c.id)).size === 20);
ok("every club has colours+initials", D.CLUBS.every(c => c.primary && c.secondary && c.initials.length >= 3));
ok("rivals reference real clubs", D.CLUBS.every(c => !c.rival || D.CLUBS.some(x => x.id === c.rival)));
ok("40 festive fixtures", D.FIXTURES.length === 40);
ok("unique fixture ids", new Set(D.FIXTURES.map(f => f.id)).size === 40);
ok("10 fixtures per matchweek 16-19", [16,17,18,19].every(mw =>
  D.FIXTURES.filter(f => f.mw === mw).length === 10));
ok("every club plays 4 festive games", D.CLUBS.every(c =>
  D.FIXTURES.filter(f => f.home === c.id || f.away === c.id).length === 4));
ok("no club plays itself", D.FIXTURES.every(f => f.home !== f.away));
ok("fixtures reference real clubs", D.FIXTURES.every(f =>
  D.CLUBS.some(c => c.id === f.home) && D.CLUBS.some(c => c.id === f.away)));
ok("kickoffs parse + sorted", D.FIXTURES.every((f, i) =>
  !isNaN(Date.parse(f.kickoff)) && (i === 0 || Date.parse(f.kickoff) >= Date.parse(D.FIXTURES[i-1].kickoff))));
ok("Liverpool v Tottenham Sat 19 Dec 18:30 WAT", (() => {
  const f = D.FIXTURES.find(x => x.id === "mw16-liv-tot");
  return f && H.watLabel(f.kickoff) === "Sat 19 Dec · 18:30 WAT" && f.big;
})());
ok("Arsenal v Man United Sun 20 Dec 17:30 WAT", (() => {
  const f = D.FIXTURES.find(x => x.id === "mw16-ars-mun");
  return f && H.watLabel(f.kickoff) === "Sun 20 Dec · 17:30 WAT" && f.big;
})());
ok("Chelsea v Villa Mon 21 Dec 21:00 WAT", (() => {
  const f = D.FIXTURES.find(x => x.id === "mw16-che-avl");
  return f && H.watLabel(f.kickoff) === "Mon 21 Dec · 21:00 WAT";
})());
ok("last game Man City v Spurs 3 Jan", (() => {
  const f = D.FIXTURES[D.FIXTURES.length - 1];
  return f.id === "mw19-mci-tot" && H.watLabel(f.kickoff) === "Sun 3 Jan · 17:30 WAT";
})());
ok("big games count 13", D.FIXTURES.filter(f => f.big).length === 13);
ok("pass price 50 stars / 30 days", D.PASS_STARS === 50 && D.PASS_DAYS === 30);

/* scoring rules: exact 5, result 3, +1 goal diff */
ok("exact score = 5", H.scorePrediction({h:2,a:1},{h:2,a:1}) === 5);
ok("exact draw = 5", H.scorePrediction({h:1,a:1},{h:1,a:1}) === 5);
ok("result + goal diff = 4", H.scorePrediction({h:3,a:1},{h:2,a:0}) === 4);
ok("result only = 3", H.scorePrediction({h:1,a:0},{h:3,a:0}) === 3);
ok("draw result, wrong score = 4 (gd 0)", H.scorePrediction({h:2,a:2},{h:0,a:0}) === 4);
ok("wrong result = 0", H.scorePrediction({h:2,a:0},{h:0,a:1}) === 0);
ok("wrong result same gd sign flip = 0", H.scorePrediction({h:0,a:2},{h:2,a:0}) === 0);
ok("invalid pred = null", H.scorePrediction({h:-1,a:0},{h:1,a:0}) === null);
ok("missing result = null", H.scorePrediction({h:1,a:0}, null) === null);

/* locking + pass gating */
const big = D.FIXTURES.find(f => f.big), small = D.FIXTURES.find(f => !f.big);
const before = Date.parse(big.kickoff) - 60000, after = Date.parse(big.kickoff) + 60000;
ok("big game open before kickoff, no pass", H.canPredict(big, false, before).ok);
ok("big game locked after kickoff", !H.canPredict(big, true, after).ok &&
  H.canPredict(big, true, after).reason === "locked");
ok("small game needs pass", !H.canPredict(small, false, Date.parse(small.kickoff) - 60000).ok);
ok("small game open with pass", H.canPredict(small, true, Date.parse(small.kickoff) - 60000).ok);

/* banter */
ok("banter packs present en+pidgin", ["prematch","prematchPidgin","taunt","tauntPidgin",
  "win","winPidgin","loss","draw","pass","passPidgin"].every(k => D.BANTER[k] && D.BANTER[k].length >= 3));
ok("fillLine substitutes", H.fillLine("{club} v {opp}, {rival} watch {score}",
  {club:"Arsenal",opp:"Spurs",rival:"Spurs",score:"2-0"}) === "Arsenal v Spurs, Spurs watch 2-0");
ok("pickLine deterministic", H.pickLine(D.BANTER.prematch, "seed1") === H.pickLine(D.BANTER.prematch, "seed1"));
ok("category win/loss/draw", (() => {
  const f = { home: "ars", away: "mun" };
  return H.banterCategory({h:2,a:0}, "ars", f) === "win" &&
    H.banterCategory({h:2,a:0}, "mun", f) === "loss" &&
    H.banterCategory({h:1,a:1}, "ars", f) === "draw" &&
    H.banterCategory(null, "ars", f) === "prematch";
})());

/* league aggregation */
const agg = H.aggregateLeague([
  { userId: "1", name: "Ada", club: "ars", points: 12, exact: 1, predictions: 4 },
  { userId: "2", name: "Bola", club: "ars", points: 4, exact: 0, predictions: 4 },
  { userId: "3", name: "Chidi", club: "mun", points: 9, exact: 1, predictions: 4 }
]);
ok("leaderboard sorted by points", agg.leaderboard[0].name === "Ada" && agg.leaderboard[2].name === "Bola");
ok("club table by average", agg.clubTable[0].club === "mun" && agg.clubTable[0].avg === 9 &&
  agg.clubTable[1].avg === 8 && agg.clubTable[1].fans === 2);

/* emblems + themes */
ok("every club has founded year 1865-1919", D.CLUBS.every(c => c.founded >= 1865 && c.founded <= 1919));
ok("known years: Forest 1865, Villa 1874, Arsenal 1886, Leeds 1919", (() => {
  const y = id => D.CLUBS.find(c => c.id === id).founded;
  return y("nfo") === 1865 && y("avl") === 1874 && y("ars") === 1886 && y("lee") === 1919 && y("liv") === 1892;
})());
ok("every club has pattern/shape/motif/accent", D.CLUBS.every(c =>
  ["stripes","halves","sash","hoops","chevron","band"].includes(c.pattern) &&
  ["shield","roundel","hex"].includes(c.shape) && c.motif && c.accent));
ok("emblem designs are distinct combos", new Set(D.CLUBS.map(c =>
  [c.primary, c.secondary, c.pattern, c.shape, c.motif].join("|"))).size === 20);
ok("emblem SVG renders per club with year, no initials text", D.CLUBS.every(c => {
  const svg = E.emblemSVG(c, 76);
  return svg.startsWith("<svg") && svg.includes(String(c.founded)) &&
    !svg.includes(">" + c.initials + "<") && svg.includes(c.primary);
}));
ok("small emblem hides year", !E.emblemSVG(D.CLUBS[0], 30).includes("1886"));
ok("canvas drawEmblem runs", (() => {
  const calls = [];
  const ctx = new Proxy({}, { get: (t, k) => (...a) => calls.push(k), set: () => true });
  E.drawEmblem(ctx, D.CLUBS[0], 0, 0, 150);
  return calls.length > 10;
})());

ok("all 20 clubs have bundled crest images", D.CLUBS.every(c=>/^crests\/[a-z]{3}\.png$/.test(c.crest)));
ok("crestHTML img over emblem fallback with onerror", D.CLUBS.every(c=>{const h=E.crestHTML(c,54);return h.includes('<img class="crest"')&&h.includes('onerror')&&h.includes('<svg');}));

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);

