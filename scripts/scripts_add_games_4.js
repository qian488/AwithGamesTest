// Append seed-173..seed-222 (50 new entries) to data/games.json.
// Avoids any slug collision with the existing 172 entries.

const fs = require("fs");
const path = require("path");

const DATA = path.join(__dirname, "data", "games.json");

const NEW = [
  // 街机 / 动作 — new wave (5)
  ["cannon", "加农炮", "街机", "�"],
  ["wackabot", "机器人瓦克", "街机", "🤖"],
  ["tunnelrun", "隧道狂奔", "动作", "🚇"],
  ["cliffdrop", "悬崖速降", "动作", "🧗"],
  ["boulderdash", "推石块", "益智", "🪨"],

  // 体育 (5)
  ["tabletennis", "桌面乒乓", "体育", "🏓"],
  ["curling", "冰壶", "体育", "🥌"],
  ["surfing", "冲浪", "体育", "🏄"],
  ["climbing", "攀岩", "体育", "🧗‍♂️"],
  ["sumo", "相扑", "体育", "🥋"],

  // 棋牌 — card/board variants (5)
  ["reversi9", "九路黑白棋", "棋牌", "⚫"],
  ["gomoku5", "五子棋", "棋牌", "✳️"],
  ["war", "战争纸牌", "棋牌", "🎴"],
  ["spider", "蜘蛛纸牌", "棋牌", "�️"],
  ["klondyke", "克朗代克", "棋牌", "�"],

  // 益智 — logic (5)
  ["binarypuzzle", "二值逻辑", "益智", "0️⃣"],
  ["bridges", "筑桥专家", "益智", "🌉"],
  ["shikaku", "数方块", "益智", "⬜"],
  ["fillomino", "填数字", "益智", "🔢"],
  ["yajilin", "数回", "益智", "🌀"],

  // 休闲 — pet / life sim (5)
  ["tamadra", "电子宠物", "休闲", "🐣"],
  ["matchbubble", "泡泡龙", "休闲", "🫧"],
  ["merge2048", "合并2048", "休闲", "🔀"],
  ["towerstack", "叠塔", "动作", "�"],
  ["parkour", "跑酷王者", "动作", "🏃"],

  // 文字 (5)
  ["hangmanword", "单词吊吊", "文字", "📖"],
  ["boggle", "字母骰子", "文字", "🎲"],
  ["palindrome", "回文挑战", "文字", "↔️"],
  ["cipher", "密码破译", "文字", "🔐"],
  ["poetry", "藏头诗", "文字", "📜"],

  // 策略 (5)
  ["battleships", "潜艇棋", "策略", "🛥️"],
  ["hexwar", "六角争霸", "策略", "⬡"],
  ["squadtactics", "小队战术", "策略", "🪖"],
  ["resource", "资源管理", "策略", "�"],
  ["dungeon", "地牢探险", "策略", "🗝️"],

  // 动作 / 街机 — final batch (5)
  ["rhythm", "节奏大师", "动作", "🎵"],
  ["longjump", "跳远", "体育", "🦘"],
  ["bobsled", "雪橇", "体育", "�"],
  ["waterski", "滑水", "体育", "🎿"],
  ["trampoline", "蹦床", "体育", "🤸"],

  // 混合 (5)
  ["paintball", "彩弹射击", "动作", "🎨"],
  ["yoyo", "悠悠球", "休闲", "🪀"],
  ["kite", "放风筝", "休闲", "🪁"],
  ["origami", "折纸工坊", "休闲", "🦢"],
  ["musicbox", "音乐盒", "休闲", "🎶"],

  // 补齐 5 个 (50 total)
  ["lava", "岩浆跳跃", "动作", "🌋"],
  ["meteorshower", "流星雨", "街机", "☄️"],
  ["dartshooting", "飞镖射手", "体育", "🎯"],
  ["macaron", "马卡龙", "休闲", "🍡"],
  ["kanji", "汉字连连看", "文字", "�"],
];

if (NEW.length !== 50) {
  console.error("expected 50 entries, got", NEW.length);
  process.exit(1);
}

const games = JSON.parse(fs.readFileSync(DATA, "utf8"));

const existingSlugs = new Set(games.map((g) => g.slug));
for (const [slug] of NEW) {
  if (existingSlugs.has(slug)) {
    console.error("duplicate slug:", slug);
    process.exit(1);
  }
}

const baseTime = new Date("2026-08-15T20:00:00.000Z").getTime();
for (let i = 0; i < NEW.length; i++) {
  const [slug, title, category] = NEW[i];
  const id = "seed-" + (173 + i);
  const created = new Date(baseTime + i * 60_000).toISOString();
  games.push({
    id,
    slug,
    title,
    cover_url: `/samples/${slug}.svg`,
    game_url: `/samples/${slug}.html`,
    category,
    status: "published",
    created_at: created,
  });
}

fs.writeFileSync(DATA, JSON.stringify(games, null, 2), "utf8");
console.log("appended", NEW.length, "games; total =", games.length);
const seen = new Set();
for (const g of games) {
  if (seen.has(g.slug)) {
    console.error("dup after append:", g.slug);
    process.exit(1);
  }
  seen.add(g.slug);
}
console.log("slug uniqueness: OK");
