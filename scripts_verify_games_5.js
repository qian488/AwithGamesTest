// End-to-end verification for round 5 (100 new games): seed-223..seed-322.
// Checks: /api/games == 322, all 100 new slugs present, 3 endpoints per game
// return 200, homepage shows 11 covers + 1 expand button.

const fs = require("fs");
const path = require("path");
const BASE = "http://localhost:3001";

const games = JSON.parse(
  fs.readFileSync(path.join(__dirname, "data", "games.json"), "utf8")
);
const newGames = games.filter((g) => {
  const m = /^seed-(\d+)$/.exec(g.id);
  if (!m) return false;
  const n = parseInt(m[1], 10);
  return n >= 223 && n <= 322;
});
const newSlugs = newGames.map((g) => g.slug);

if (newSlugs.length !== 100) {
  console.error("expected 100 new slugs, got", newSlugs.length);
  process.exit(1);
}

async function head(url) {
  try {
    const r = await fetch(url, { method: "GET" });
    return r.status;
  } catch (e) {
    return -1;
  }
}

(async () => {
  let pass = true;

  // 1) API count
  const apiRes = await fetch(`${BASE}/api/games`);
  const apiJson = await apiRes.json();
  const apiCount = Array.isArray(apiJson) ? apiJson.length : (apiJson.games || []).length;
  const apiOk = apiCount === 322;
  console.log(`api_count: ${apiCount} (expect 322) -> ${apiOk ? "PASS" : "FAIL"}`);
  pass = pass && apiOk;

  // 2) all 100 slugs present in API
  const apiSlugs = new Set(
    Array.isArray(apiJson) ? apiJson.map((g) => g.slug) : (apiJson.games || []).map((g) => g.slug)
  );
  const missing = newSlugs.filter((s) => !apiSlugs.has(s));
  console.log(`slugs_present: ${100 - missing.length}/100 -> ${missing.length === 0 ? "PASS" : "FAIL"}`);
  if (missing.length) console.log("  missing:", missing.join(", "));
  pass = pass && missing.length === 0;

  // 3) per-game 3 endpoints
  let perGameOk = 0;
  const bad = [];
  for (const slug of newSlugs) {
    const s1 = await head(`${BASE}/game/${slug}`);
    const s2 = await head(`${BASE}/samples/${slug}.html`);
    const s3 = await head(`${BASE}/samples/${slug}.svg`);
    if (s1 === 200 && s2 === 200 && s3 === 200) {
      perGameOk++;
    } else {
      bad.push({ slug, s1, s2, s3 });
    }
  }
  console.log(`per_game_ok: ${perGameOk}/100 (3 endpoints each) -> ${perGameOk === 100 ? "PASS" : "FAIL"}`);
  if (bad.length) console.log("  bad:", JSON.stringify(bad));
  pass = pass && perGameOk === 100;

  // 4) homepage: 11 covers + 1 expand button + header text
  const home = await (await fetch(`${BASE}/`)).text();
  const covers = (home.match(/src="\/samples\/[^"]+\.svg"/g) || []).length;
  const expand = (home.match(/展开/g) || []).length;
  const headerOk = /最近\s*11\s*\/\s*共\s*322\s*款/.test(home);
  const coversOk = covers === 11;
  const expandOk = expand === 1;
  console.log(`home_covers: ${covers} (expect 11) -> ${coversOk ? "PASS" : "FAIL"}`);
  console.log(`home_expand_button: ${expand} (expect 1) -> ${expandOk ? "PASS" : "FAIL"}`);
  console.log(`home_header: ${headerOk ? "PASS" : "FAIL"}`);
  pass = pass && coversOk && expandOk && headerOk;

  console.log(pass ? "\nALL CHECKS PASS" : "\nSOME CHECKS FAILED");
  process.exit(pass ? 0 : 1);
})();
