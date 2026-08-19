// Append 100 new entries (seed-223..seed-322) to data/games.json.
// Slugs are unique vs the existing 222 entries.

const fs = require("fs");
const path = require("path");

const DATA = path.join(__dirname, "data", "games.json");

const NEW = [
  // 动作 (12)
  ["ninjajump", "忍者跳跃", "动作", "🥷"],
  ["swordmaster", "剑术大师", "动作", "⚔️"],
  ["gladiator", "角斗士", "动作", "🛡️"],
  ["vampire", "吸血鬼猎手", "动作", "🧛"],
  ["samurai", "武士对决", "动作", "🗡️"],
  ["dragonrider", "驭龙者", "动作", "🐉"],
  ["ghosthunt", "幽灵猎手", "动作", "👻"],
  ["bandit", "西部枪手", "动作", "🤠"],
  ["knightduel", "骑士决斗", "动作", "🛡️"],
  ["pirate", "海盗冒险", "动作", "🏴‍☠️"],
  ["werewolf", "狼人猎手", "动作", "🐺"],
  ["assassin", "刺客信条", "动作", "🗡️"],

  // 休闲 (12)
  ["candy", "糖果消消", "休闲", "🍬"],
  ["doggy", "遛狗达人", "休闲", "🐶"],
  ["catcafe", "猫咪咖啡", "休闲", "🐱"],
  ["garden", "花园物语", "休闲", "🌷"],
  ["deepsea", "深海钓鱼", "休闲", "🎣"],
  ["balloon", "气球大作战", "休闲", "🎈"],
  ["snowman", "堆雪人", "休闲", "⛄"],
  ["picnic", "野餐时光", "休闲", "🧺"],
  ["kitten", "小猫护理", "休闲", "🐈"],
  ["happyfarm", "开心农场", "休闲", "🚜"],
  ["beach", "沙滩派对", "休闲", "🏖️"],
  ["panda", "熊猫乐园", "休闲", "🐼"],

  // 街机 (12)
  ["spacewar", "太空大战", "街机", "🚀"],
  ["galaxian", "银河战机", "街机", "🛸"],
  ["phoenix", "不死鸟", "街机", "🔥"],
  ["berzerk", "狂暴迷宫", "街机", "🤖"],
  ["moonpatrol", "月球巡逻", "街机", "🌕"],
  ["skyjoust", "空中长矛", "街机", "🐎"],
  ["scramble", "突击队", "街机", "🚁"],
  ["xevios", "洞穴射击", "街机", "🕳️"],
  ["rider", "极速摩托", "街机", "🏍️"],
  ["laser", "激光防线", "街机", "🔫"],
  ["comet", "彗星冲击", "街机", "☄️"],
  ["raid", "空袭警报", "街机", "💥"],

  // 益智 (12)
  ["slither", "贪吃蛇迷", "益智", "🐍"],
  ["hexa", "六角拼图", "益智", "⬡"],
  ["blockdrop", "落块消除", "益智", "🧱"],
  ["pipes", "接水管", "益智", "🔧"],
  ["lights", "点灯游戏", "益智", "💡"],
  ["match3x", "三消达人", "益智", "💎"],
  ["colorfill", "填色解谜", "益智", "🎨"],
  ["mazes", "迷宫探险", "益智", "🌀"],
  ["pattern", "图形规律", "益智", "🔷"],
  ["numberlink", "数字连线", "益智", "🔗"],
  ["unpuzzle", "拆弹解谜", "益智", "💣"],
  ["squish", "挤压方块", "益智", "🟦"],

  // 棋牌 (12)
  ["gobang", "连珠棋", "棋牌", "⚫"],
  ["craps", "骰子游戏", "棋牌", "🎲"],
  ["texas", "德州扑克", "棋牌", "🃏"],
  ["gin", "金拉米", "棋牌", "🃏"],
  ["euchre", "尤克牌", "棋牌", "🃏"],
  ["piquet", "皮克牌", "棋牌", "🃏"],
  ["oldmaid", "抽老千", "棋牌", "🃏"],
  ["warcard", "战争卡牌", "棋牌", "🎴"],
  ["ninety9", "99减法", "棋牌", "🔢"],
  ["skat", "斯卡特", "棋牌", "🃏"],
  ["fanorama", "扇形牌", "棋牌", "🃏"],
  ["dominox", "骨牌接龙", "棋牌", "🁢"],

  // 文字 (11)
  ["wordlink", "词语接龙", "文字", "🔗"],
  ["anagramx", "字母重组", "文字", "🔤"],
  ["worddrop", "落词拼字", "文字", "🔠"],
  ["crosswordx", "填字游戏", "文字", "📝"],
  ["riddle", "脑筋急转弯", "文字", "🤔"],
  ["wordmix", "字谜混合", "文字", "🔡"],
  ["haiku", "俳句创作", "文字", "🌸"],
  ["proverb", "成语接龙", "文字", "🀄"],
  ["tongue", "绕口令", "文字", "👅"],
  ["wordrace", "拼词竞速", "文字", "🏁"],
  ["letterfall", "字母坠落", "文字", "🔡"],

  // 体育 (11)
  ["gymnastics", "体操", "体育", "🤸"],
  ["fencing", "击剑", "体育", "🤺"],
  ["diving", "跳水", "体育", "🤿"],
  ["bullseye", "命中红心", "体育", "🎯"],
  ["canoe", "皮划艇", "体育", "🛶"],
  ["equestrian", "马术", "体育", "🐎"],
  ["polevault", "撑杆跳", "体育", "🥖"],
  ["discus", "铁饼", "体育", "🥏"],
  ["javelin", "标枪", "体育", "🗡️"],
  ["sprint", "百米冲刺", "体育", "🏃"],
  ["weightlift", "举重", "体育", "🏋️"],

  // 策略 (11)
  ["conquest", "征服大陆", "策略", "🌍"],
  ["siege", "攻城战", "策略", "🏰"],
  ["navy", "海战棋", "策略", "⚓"],
  ["frontier", "边境开拓", "策略", "🏕️"],
  ["colony", "殖民星球", "策略", "🪐"],
  ["rebellion", "起义军", "策略", "✊"],
  ["diplomacy", "外交博弈", "策略", "🤝"],
  ["fortress", "要塞防御", "策略", "🏯"],
  ["crusade", "十字军", "策略", "⚔️"],
  ["nomad", "游牧部落", "策略", "🐪"],
  ["dynasty", "王朝霸业", "策略", "👑"],

  // 桌游 (7)
  ["saga", "北欧传说", "桌游", "🪓"],
  ["mythos", "神话大陆", "桌游", "🔮"],
  ["tavern", "酒馆斗殴", "桌游", "🍺"],
  ["caravan", "商队远征", "桌游", "🐫"],
  ["alchemist", "炼金术士", "桌游", "⚗️"],
  ["ranger", "游侠传说", "桌游", "🏹"],
  ["goblin", "哥布林巢穴", "桌游", "👺"],
];

if (NEW.length !== 100) {
  console.error("expected 100 entries, got", NEW.length);
  process.exit(1);
}

// sanity: no duplicate slug inside NEW itself
const localSeen = new Set();
for (const [slug] of NEW) {
  if (localSeen.has(slug)) {
    console.error("duplicate slug within NEW:", slug);
    process.exit(1);
  }
  localSeen.add(slug);
}

const games = JSON.parse(fs.readFileSync(DATA, "utf8"));

const existingSlugs = new Set(games.map((g) => g.slug));
for (const [slug] of NEW) {
  if (existingSlugs.has(slug)) {
    console.error("duplicate slug vs existing:", slug);
    process.exit(1);
  }
}

const baseTime = new Date("2026-08-16T20:00:00.000Z").getTime();
for (let i = 0; i < NEW.length; i++) {
  const [slug, title, category] = NEW[i];
  const id = "seed-" + (223 + i);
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
