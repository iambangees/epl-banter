# EPL Banter Naija — setup steps

Built complete locally 2026-12-18. Repo does not exist yet, so nothing is
pushed/deployed. Target: live before Liverpool v Tottenham, Sat 19 Dec
18:30 WAT.

## Abubakar does (in order)
1. Create empty public GitHub repo **`epl-banter`** (no README).
2. Create bot in BotFather — name **EPL Banter Naija**, suggested username
   **@EPLBanterNaijaBot** (fallbacks: @BanterBallNaijaBot, @EPLBanterNG_Bot).
   If taken, tell Muse the exact username.
   Set pfp from `bot-pfp.png`, description "Festive EPL predictions &
   banter cards. Pick your club, call the scores, climb the Naija league.",
   menu button label `⚽ Banter`, URL `https://iambangees.github.io/epl-banter/`.
3. In Cloudflare, set Worker secret himself: **BOT_TOKEN** (from BotFather,
   never paste in chat). SETUP_KEY + WEBHOOK_SECRET generated/set via
   browser with his go-ahead, like DataCheck.
4. /start test on his phone + predict Liverpool v Tottenham before 18:30 Sat.

## Muse does (after repo + bot exist)
1. Push main + gh-pages subtree; verify live site.
2. Cloudflare: create KV namespace `epl-banter-game`, fill id into
   wrangler.toml, Git-connect Worker `epl-banter-bot`
   (production branch **main**, root `/`, deploy `npx wrangler deploy`).
   NOTE: DataCheck push once failed to auto-build ("disconnected from Git
   account" warning) — manual Retry build fixed it; watch for same.
3. Vercel relay project `epl-banter-api` (root directory `proxy`,
   import via `/tree/main`) → https://epl-banter-api.vercel.app
4. Run `/setup?key=<SETUP_KEY>` — registers webhook (secret_token) + commands.
5. Hub entry (count 36 → 37) + services count update; app already carries
   the single "More projects by Bangees" footer link.
   Prepared hub entry: see hub-entry.json in this folder.

## Entering results (owner, after each full time)
Verify score from official/broadcast source, then:
`https://epl-banter-bot.iambangees.workers.dev/setup?key=<SETUP_KEY>&result=mw16-liv-tot:2-1`
Fixture ids are in site/data.js. Clear a mistake with `&result=<id>:clear`.
Leaderboard + full-time banter update immediately. Never enter a score
that has not been verified.
