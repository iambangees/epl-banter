# EPL Banter Naija ⚽

Telegram Mini App + bot for the Premier League festive run (Matchweeks
16–19, 19 Dec 2026 – 3 Jan 2027): pick your club, predict scores
(exact 5 pts · result 3 · +1 goal difference), banter cards in English
and Pidgin, festive leaderboard + club table, Festive Pass 50⭐/30 days
(predict all 40 games; free play covers 13 big games).

House pattern: static Mini App (`site/`) + Cloudflare Worker Git-connected
(`bot/worker.js`, KV `GAME_KV`) + Vercel relay (`proxy/`) + Telegram Stars.
Results are owner-entered from verified sources only — never invented.
Original club emblems in true colours + full club theming; no official crests (trademark).

Tests: `node test-unit.js` · `node bot/test-bot.js` · `node test-browser.js`
Setup: see BOT_SETUP.md · Fixture sources: SOURCES.md
