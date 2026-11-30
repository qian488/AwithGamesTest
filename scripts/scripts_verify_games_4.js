// Round 4 verification: 222 games + new features (recent play, expand, leaderboard).
const fs = require("fs");
const path = require("path");

const NEW_SLUGS = [
  "cannon","wackabot","tunnelrun","cliffdrop","boulderdash",
  "tabletennis","curling","surfing","climbing","sumo",
  "reversi9","gomoku5","war","spider","klondyke",
  "binarypuzzle","bridges","shikaku","fillomino","yajilin",
  "tamadra","matchbubble","merge2048","towerstack","parkour",
  "hangmanword","boggle","palindrome","cipher","poetry",
  "battleships","hexwar","squadtactics","resource","dungeon",
  "rhythm","longjump","bobsled","waterski","trampoline",
  "paintball","yoyo","kite","origami","musicbox",
  "lava","meteorshower","dartshooting","macaron","kanji",
];

(async () => {
  const base = "http://localhost:3001";
  const issues = [];
  let ok = 0;

  // 1) /api/games count
  const games = await (await fetch(`${base}/api/games`)).json();
  console.log("api_count:", games.length);
  if (games.length !== 222) issues.push("api count != 222");

  const apiSlugs = new Set(games.map((g) => g.slug));
  for (const s of NEW_SLUGS) {
    if (!apiSlugs.has(s)) issues.push(`api missing slug ${s}`);
  }

  // 2) homepage: confirm "展开" appears (since 222 >= 11) + recent-play logic
  const home = await (await fetch(`${base}/`)).text();
  if (!home.includes("展开")) issues.push("homepage missing 展开 button");
  // 222 games with no recents → should show 9 newest
  if (!home.includes("最近")) issues.push("homepage missing '最近' header");

  // 3) categories page: confirm 9 categories
  const cats = await (await fetch(`${base}/categories`)).text();
  for (const c of ["休闲","益智","街机","体育","棋牌","文字","动作","策略","桌游"]) {
    if (!cats.includes(c)) issues.push(`categories missing ${c}`);
  }

  // 4) leaderboard page: returns 200 (empty state ok)
  const lb = await (await fetch(`${base}/leaderboard`)).text();
  if (!lb.includes("排行榜") && !lb.includes("分数")) {
    issues.push("leaderboard page content missing");
  }

  // 5) per-game HTTP 200 for new 50 (detail, svg, html)
  for (const s of NEW_SLUGS) {
    for (const [path_, label] of [
      [`/game/${s}`, "detail"],
      [`/samples/${s}.svg`, "svg"],
      [`/samples/${s}.html`, "html"],
    ]) {
      const r = await fetch(base + path_);
      if (r.status !== 200) issues.push(`${s} ${label}: ${r.status}`);
      else ok++;
      // Drain body to free socket.
      await r.text();
    }
  }

  // 6) homepage unique covers/links count via raw HTML count.
  //    In collapsed state with 222 games (no recents), homepage should render:
  //      - 9 game covers (top 9 by created_at)
  //      - 9 links to /game/<slug>
  //      - 1 expand button (no cover, no /game/ link — just an aria-expanded button with text "展开")
  const covers = (home.match(/src="\/samples\/[a-z0-9_-]+\.svg"/g) || []).length;
  const links = (home.match(/href="\/game\/[a-z0-9_-]+"/g) || []).length;
  const expandBtns = (home.match(/aria-expanded="false"/g) || []).length;
  console.log("homepage_covers:", covers, "homepage_links:", links, "expand_button:", expandBtns);
  if (covers !== 9) issues.push(`homepage covers != 9 (got ${covers})`);
  if (links !== 9) issues.push(`homepage links != 9 (got ${links})`);
  if (expandBtns !== 1) issues.push(`homepage expand button != 1 (got ${expandBtns})`);

  console.log("per_game_ok:", ok);
  if (issues.length === 0) {
    console.log("ALL PASS");
  } else {
    console.log("FAILURES:");
    for (const i of issues) console.log("  -", i);
    process.exit(1);
  }
})().catch((e) => {
  console.error("fatal:", e);
  process.exit(1);
});
