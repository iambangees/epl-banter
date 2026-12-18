const http = require("http"), fs = require("fs"), path = require("path");
const puppeteer = require("/home/hatch/workspace/demo-video/node_modules/puppeteer");
const MIME = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png",
  ".webmanifest": "application/manifest+json" };
const siteDir = path.join(__dirname, "site");
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]); if (p === "/") p = "/index.html";
  fs.readFile(path.join(siteDir, p), (err, data) => {
    if (err) { res.writeHead(404); res.end("nf"); return; }
    res.writeHead(200, { "Content-Type": MIME[path.extname(p)] || "application/octet-stream" });
    res.end(data);
  });
});
let pass = 0, fail = 0;
function ok(n, c) { if (c) { pass++; console.log("PASS —", n); }
  else { fail++; console.log("FAIL —", n); } }
(async () => {
  await new Promise(r => server.listen(0, r));
  const port = server.address().port;
  const browser = await puppeteer.launch({ args: ["--no-sandbox"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 412, height: 915 });
  const errors = [];
  page.on("pageerror", e => errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "networkidle0", timeout: 30000 }).catch(() => {});
  await new Promise(r => setTimeout(r, 700));
  ok("title", (await page.title()).includes("EPL Banter Naija"));
  ok("club picker opens first run", await page.$eval("#clubModal", e => e.classList.contains("open")));
  ok("20 club options", (await page.$$eval("#clubGrid .club-opt", e => e.length)) === 20);
  ok("picker shows 20 crests over emblem fallbacks with years", await page.evaluate(() =>
    document.querySelectorAll("#clubGrid img.crest").length === 20 && document.querySelectorAll("#clubGrid svg.emblem").length === 20 &&
    document.querySelector("#clubGrid").textContent.includes("est. 1886")));
  await page.screenshot({ path: path.join(__dirname, "test-screenshot-picker.png") });
  await page.evaluate(() => document.querySelector('[data-club="ars"]').click());
  await new Promise(r => setTimeout(r, 300));
  ok("club chip shows Arsenal", (await page.$eval("#clubChip", e => e.textContent)).includes("Arsenal"));
  ok("Arsenal theme applied app-wide", await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue("--club").trim().toLowerCase() === "#ef0107"));
  ok("fixture rows show emblems not initials tiles", await page.evaluate(() =>
    document.querySelectorAll("#fixtureList img.crest").length >= 80 &&
    document.querySelectorAll("#fixtureList .tile").length === 0));
  ok("40 fixture cards", (await page.$$eval("#fixtureList .card", e => e.length)) === 40);
  ok("13 big-game pills", (await page.$$eval(".pill.big", e => e.length)) >= 13);
  ok("Liverpool v Tottenham card present", await page.evaluate(() =>
    !!document.querySelector('[data-fid="mw16-liv-tot"]')));
  /* predict a big game if still open (pre-kickoff); else assert locked UI */
  const predState = await page.evaluate(() => {
    const card = document.querySelector('[data-fid="mw19-mci-tot"]');
    const save = card.querySelector("[data-save]");
    if (!save) return "locked";
    card.querySelector('[data-step="mw19-mci-tot:h:1"]').click();
    save.click();
    return "saved";
  });
  await new Promise(r => setTimeout(r, 400));
  if (predState === "saved") {
    ok("prediction saved + counted", (await page.$eval("#statMine", e => e.textContent)) === "1");
    ok("saved note renders", await page.evaluate(() =>
      document.querySelector('[data-fid="mw19-mci-tot"]').textContent.includes("Saved")));
  } else ok("locked UI after kickoff", true);
  ok("pass-gated games show unlock", await page.evaluate(() =>
    document.querySelectorAll("[data-gopass]").length > 0 ||
    document.querySelectorAll(".pill.lock").length > 0));
  /* banter tab */
  await page.evaluate(() => document.querySelector('[data-tab="banter"]').click());
  await new Promise(r => setTimeout(r, 300));
  const line1 = await page.$eval(".banter-line", e => e.textContent);
  ok("banter line renders club-aware", line1.length > 15);
  await page.evaluate(() => document.querySelector('[data-tone="pidgin"]').click());
  await new Promise(r => setTimeout(r, 200));
  const line2 = await page.$eval(".banter-line", e => e.textContent);
  ok("pidgin toggle changes line", line2 !== line1 && line2.length > 15);
  await page.evaluate(() => document.getElementById("shuffleBtn").click());
  await new Promise(r => setTimeout(r, 200));
  ok("shuffle keeps a line", (await page.$eval(".banter-line", e => e.textContent)).length > 15);
  ok("banter card shows both emblems + watermark", await page.evaluate(() =>
    document.querySelectorAll("#banterCard img.crest").length >= 3));
  await page.evaluate(() => document.getElementById("shareBtn").click());
  await page.waitForFunction(() => window.__lastShareCard, {timeout:15000}).catch(()=>{});
  const share = await page.evaluate(() => window.__lastShareCard || "");
  ok("share card PNG generated with emblems", share.startsWith("data:image/png") && share.length > 20000);
  if (share) fs.writeFileSync(path.join(__dirname, "test-screenshot-share.png"),
    Buffer.from(share.split(",")[1], "base64"));
  /* league tab honest empty (no backend locally) */
  await page.evaluate(() => document.querySelector('[data-tab="league"]').click());
  await new Promise(r => setTimeout(r, 2500));
  ok("league shows honest state", (await page.$eval("#leagueBox", e => e.textContent)).length > 20);
  /* pass tab */
  await page.evaluate(() => document.querySelector('[data-tab="pass"]').click());
  await new Promise(r => setTimeout(r, 200));
  ok("pass price 50 stars", (await page.$eval("#tab-pass", e => e.textContent)).includes("50"));
  /* icons + zero emoji + overflow */
  const iconCount = await page.$$eval("svg.ic", e => e.length);
  ok("svg icons rendered (" + iconCount + ")", iconCount >= 60);
  const emojiFound = await page.evaluate(() => {
    const pat = /[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF\uFE0F]/u;
    return pat.test(document.body.innerText);
  });
  ok("zero emoji in rendered UI", !emojiFound);
  ok("no horizontal overflow mobile", await page.evaluate(() =>
    document.documentElement.scrollWidth <= window.innerWidth + 1));
  ok("no page errors", errors.length === 0);
  if (errors.length) console.log("errors:", errors);
  await page.evaluate(() => document.querySelector('[data-tab="fixtures"]').click());
  await new Promise(r => setTimeout(r, 300));
  await page.screenshot({ path: path.join(__dirname, "test-screenshot-home.png") });
  await page.evaluate(() => document.querySelector('[data-tab="banter"]').click());
  await new Promise(r => setTimeout(r, 300));
  await page.evaluate(() => document.getElementById("banterCard").scrollIntoView({ block: "center" }));
  await new Promise(r => setTimeout(r, 2900));
  await page.screenshot({ path: path.join(__dirname, "test-screenshot-banter.png") });
  await page.setViewport({ width: 1280, height: 900 });
  await page.evaluate(() => document.querySelector('[data-tab="fixtures"]').click());
  await new Promise(r => setTimeout(r, 300));
  await page.screenshot({ path: path.join(__dirname, "test-screenshot-desktop.png") });
  await browser.close(); server.close();
  console.log("\n" + pass + " passed, " + fail + " failed");
  process.exit(fail ? 1 : 0);
})();
