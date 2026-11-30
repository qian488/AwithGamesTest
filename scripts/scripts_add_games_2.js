const fs = require('fs');
const path = require('path');

const file = path.join('data', 'games.json');
const games = JSON.parse(fs.readFileSync(file, 'utf8'));

// 50 NEW games (slugs avoid the existing 72). [slug, title, category]
const NEW = [
  // Batch A — 街机
  ['asteroids', '小行星', '街机'],
  ['frogger', '青蛙过河', '街机'],
  ['digdug', '挖地道', '街机'],
  ['centipede', '蜈蚣', '街机'],
  ['defender', '星际防御', '街机'],
  // Batch B — 街机
  ['galaga', '大蜜蜂', '街机'],
  ['arkanoid', '打砖块', '街机'],
  ['qbert', '立体跳格', '街机'],
  ['snakebattle', '贪吃蛇对战', '街机'],
  ['shootemup', '弹幕射击', '街机'],
  // Batch C — 体育
  ['soccer', '足球射门', '体育'],
  ['tennis', '网球', '体育'],
  ['baseball', '棒球', '体育'],
  ['volleyball', '排球', '体育'],
  ['skiing', '滑雪', '体育'],
  // Batch D — 体育
  ['boxing', '拳击', '体育'],
  ['moto', '摩托越野', '体育'],
  ['horse', '赛马', '体育'],
  ['snooker', '斯诺克', '体育'],
  ['skate', '滑板', '体育'],
  // Batch E — 棋牌
  ['mahjong', '麻将接龙', '棋牌'],
  ['chess', '国际象棋', '棋牌'],
  ['go', '围棋', '棋牌'],
  ['backgammon', '西洋双陆', '棋牌'],
  ['domino', '多米诺', '棋牌'],
  // Batch F — 棋牌
  ['poker', '德州扑克', '棋牌'],
  ['uno', '桌游UNO', '棋牌'],
  ['spades', '黑桃', '棋牌'],
  ['rummy', '拉米纸牌', '棋牌'],
  ['bridge', '桥牌', '棋牌'],
  // Batch G — 益智
  ['slidepuzzle', '数字华容道', '益智'],
  ['lightsout', '关灯游戏', '益智'],
  ['jigsaw', '拼图', '益智'],
  ['klotski', '滑块华容道', '益智'],
  ['bejeweled', '宝石迷阵', '益智'],
  // Batch H — 益智 + 休闲
  ['puyo', '噗哟噗哟', '益智'],
  ['columns', '宝石方块', '益智'],
  ['samegame', '同色消除', '益智'],
  ['cooking', '烹饪大师', '休闲'],
  ['farming', '农场经营', '休闲'],
  // Batch I — 休闲 + 文字
  ['dressup', '换装达人', '休闲'],
  ['pet', '宠物养成', '休闲'],
  ['idleclicker', '放置点击', '休闲'],
  ['gardening', '种花', '休闲'],
  ['crossword', '填字游戏', '文字'],
  // Batch J — 文字 + 动作 + 策略
  ['anagram', '拼字游戏', '文字'],
  ['wordsearch', '单词搜索', '文字'],
  ['runner', '酷跑', '动作'],
  ['scrabble', '拼词游戏', '文字'],
  ['risk', '大陆争霸', '策略'],
];

const startId = 73;
let idNum = startId;
const base = new Date('2026-08-16T15:30:00.000Z').getTime();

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
