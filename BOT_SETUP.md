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

Note: the "disconnected from your Git account" banner was root-caused
2026-12-18: epl-banter was not selected in Cloudflare's GitHub App
("Only select repositories"). Repo added, banner gone, pushes to main
auto-deploy again. (data-check repo may still be unselected.)

## Entering results (after each full time)
**Auto-entry (built 2026-12-19, owner approved):** the Worker syncs
full-time scores from the Premier League's own feed
(footballapi.pulselive.com, compSeason 841 — all 40 fixtures verified
exact match 2026-12-19 morning). Rules: writes `result:<fid>`
(source "auto") only when status C + phase F + exact kickoff and both
clubs match; never overwrites an existing result. Runs on a 15-min
cron trigger (`wrangler.toml`), plus throttled (10 min) background sync
on `/api/results` + `/api/leaderboard`; no-ops outside
19 Dec 2026 – 4 Jan 2027.
Muse's scheduled matchday checks remain as verification/reporting.
Override path — owner `/result` command in Telegram (deployed
2026-12-18, restricted to @iambangees, which Telegram attests in the
webhook; non-owners are refused):
- `/result` alone lists upcoming fixture ids.
- `/result mw16-liv-tot 2-1` saves a verified full-time score.
- `/result mw16-liv-tot clear` undoes a mistake.
Setup-link path still works:
`https://epl-banter-bot.iambangees.workers.dev/setup?key=<SETUP_KEY>&result=mw16-liv-tot:2-1`
(`&result=<id>:clear` to clear.) Fixture ids are in site/data.js.
Leaderboard + full-time banter update immediately. Never enter a score
that has not been verified.
