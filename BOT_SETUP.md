# EPL Banter Naija — setup status

**Deployed 2026-12-18.** Live before Liverpool v Tottenham, Sat 19 Dec
18:30 WAT.

- Site: https://iambangees.github.io/epl-banter/
- Bot: [@EPLBanterNaijaBot](https://t.me/EPLBanterNaijaBot)
- Worker: `epl-banter-bot` (Git-connected, production branch **main**,
  deploy `npx wrangler deploy`) →
  https://epl-banter-bot.iambangees.workers.dev
- KV: `epl-banter-game` (binding `GAME_KV`, id in wrangler.toml)
- Relay: https://epl-banter-api.vercel.app (Vercel project
  `epl-banter-api`, root directory `proxy`)
- Secrets: BOT_TOKEN set by owner in Cloudflare; SETUP_KEY +
  WEBHOOK_SECRET set as encrypted Worker secrets (values never in chat
  or this repo).
- `/setup` run 2026-12-18: webhook ok, commands ok, KV bound.
  Relay API verified: leaderboard/results JSON ok.
- Hub entry added with bot link (37 projects).

Note: Cloudflare Build settings showed a "disconnected from your Git
account" banner despite the successful Git build (same as DataCheck) —
if a future push does not auto-deploy, use manual Retry build /
reconnect Git.

## Remaining owner steps
1. BotFather: set pfp from `bot-pfp.png`, description "Festive EPL
   predictions & banter cards. Pick your club, call the scores, climb
   the Naija league.", menu button label `⚽ Banter`, URL
   `https://iambangees.github.io/epl-banter/`.
2. /start test on his phone + predict Liverpool v Tottenham before
   18:30 Sat.

## Entering results (owner, after each full time)
Verify score from official/broadcast source, then:
`https://epl-banter-bot.iambangees.workers.dev/setup?key=<SETUP_KEY>&result=mw16-liv-tot:2-1`
Fixture ids are in site/data.js. Clear a mistake with `&result=<id>:clear`.
Leaderboard + full-time banter update immediately. Never enter a score
that has not been verified.
