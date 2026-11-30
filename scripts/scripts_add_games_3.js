const fs = require('fs');
const path = require('path');

const file = path.join('data', 'games.json');
const games = JSON.parse(fs.readFileSync(file, 'utf8'));

// 50 NEW games (slugs avoid the existing 122). [slug, title, category]
const NEW = [
  // Batch A — 街机/动作
  ['missile', '导弹指挥官', '街机'],
  ['joust', '长矛对决', '街机'],
  ['robotron', '机器人战争', '街机'],
  ['spyhunter', '间谍猎车', '街机'],
  ['lightbike', '光轮飞驰', '街机'],
  // Batch B — 街机/动作
  ['fruitninja', '水果忍者', '动作'],
  ['ninja', '忍者跳跃', '动作'],
  ['jetpack', '喷射背包', '动作'],
  ['plumber', '水管工', '动作'],
  ['elevator', '电梯行动', '街机'],
  // Batch C — 体育
  ['cricket', '板球', '体育'],
  ['rugby', '橄榄球', '体育'],
  ['hockey', '冰球', '体育'],
  ['badminton', '羽毛球', '体育'],
  ['cycling', '自行车', '体育'],
  // Batch D — 棋牌
  ['mancala', '非洲棋', '棋牌'],
  ['shogi', '将棋', '棋牌'],
  ['hearts', '红心', '棋牌'],
  ['crazyeights', '八号疯', '棋牌'],
  ['cribbage', '克里比奇', '棋牌'],
  // Batch E — 益智
  ['tangram', '七巧板', '益智'],
  ['kakuro', '数和', '益智'],
  ['towerofhanoi', '汉诺塔', '益智'],
  ['hitori', '涂格游戏', '益智'],
  ['hexpuzzle', '六边形拼图', '益智'],
  // Batch F — 休闲
  ['cookie', '饼干点击', '休闲'],
  ['cafe', '咖啡店', '休闲'],
  ['aquarium', '水族馆', '休闲'],
  ['zoo', '动物园', '休闲'],
  ['bakery', '面包店', '休闲'],
  // Batch G — 休闲
  ['hair', '美发沙龙', '休闲'],
  ['spa', '水疗馆', '休闲'],
  ['flower', '花店', '休闲'],
  ['makeup', '化妆游戏', '休闲'],
  ['restaurant', '餐厅经营', '休闲'],
  // Batch H — 文字
  ['spelling', '拼写蜜蜂', '文字'],
  ['wordchain', '词语接龙', '文字'],
  ['wordguess', '你画我猜猜词', '文字'],
  ['wordbuild', '组词达人', '文字'],
  ['wordhunt', '字母猎人', '文字'],
  // Batch I — 策略
  ['civilization', '文明崛起', '策略'],
  ['galcon', '星系争夺', '策略'],
  ['ageofwar', '战争年代', '策略'],
  ['stronghold', '要塞攻防', '策略'],
  ['empire', '帝国扩张', '策略'],
  // Batch J — 动作/益智/休闲
  ['pinata', '彩罐狂欢', '休闲'],
  ['marble', '弹珠迷宫', '益智'],
  ['knight', '骑士征程', '动作'],
  ['bartender', '调酒师', '休闲'],
  ['zombie', '僵尸围城', '动作'],
];

const startId = 123;
let idNum = startId;
const base = new Date('2026-08-17T09:00:00.000Z').getTime();

const slugsBefore = new Set(games.map((g) => g.slug));
for (const [slug, title, category] of NEW) {
  if (slugsBefore.has(slug)) {
    console.error('DUPLICATE slug skipped:', slug);
    continue;
  }
  const created = new Date(base + (idNum - startId) * 60000).toISOString();
  games.push({
    id: 'seed-' + idNum,
    slug,
    title,
    cover_url: '/samples/' + slug + '.svg',
    game_url: '/samples/' + slug + '.html',
    category,
    status: 'published',
    created_at: created,
  });
  idNum++;
}

fs.writeFileSync(file, JSON.stringify(games, null, 2) + '\n');
console.log('Total games now:', games.length);
const slugs = games.map((g) => g.slug);
const uniq = new Set(slugs);
console.log('Unique slugs:', uniq.size, '(dupes:', slugs.length - uniq.size, ')');
console.log('Last id:', games[games.length - 1].id, 'slug:', games[games.length - 1].slug);
