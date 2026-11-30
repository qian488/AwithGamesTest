const fs = require('fs');
const path = require('path');

const file = path.join('data', 'games.json');
const games = JSON.parse(fs.readFileSync(file, 'utf8'));

const NEW = [
  ['solitaire','纸牌接龙','休闲'],
  ['pool','桌球','体育'],
  ['goldminer','黄金矿工','街机'],
  ['maze','迷宫','益智'],
  ['othello','黑白棋','棋牌'],
  ['zuma','祖玛','街机'],
  ['sheep','羊了个羊','休闲'],
  ['pong','乒乓球','体育'],
  ['pinball','弹球','街机'],
  ['xiangqi','中国象棋','棋牌'],
  ['ludo','飞行棋','桌游'],
  ['monopoly','大富翁','桌游'],
  ['wordle','猜单词','文字'],
  ['guess','猜数字','益智'],
  ['sudoku','数独','益智'],
  ['coinpusher','推金币','街机'],
  ['fishing','钓鱼','休闲'],
  ['bomberman','炸弹人','街机'],
  ['pacman','吃豆人','街机'],
  ['invaders','太空侵略者','街机'],
  ['tank','坦克大战','街机'],
  ['spot','找不同','益智'],
  ['checkers','国际跳棋','棋牌'],
  ['battleship','海战棋','棋牌'],
  ['hangman','猜词游戏','文字'],
  ['simon','西蒙节奏','休闲'],
  ['typing','打字达人','文字'],
  ['race','极速赛车','体育'],
  ['dodge','陨石闪避','街机'],
  ['tower100','下100层','动作'],
  ['blockpuzzle','1010方块','益智'],
  ['nonogram','数织','益智'],
  ['flow','水管连线','益智'],
  ['unblock','汽车解谜','益智'],
  ['connect4','四子棋','棋牌'],
  ['yahtzee','快艇骰子','桌游'],
  ['blackjack','21点','桌游'],
  ['slot','老虎机','休闲'],
  ['bowling','保龄球','体育'],
  ['archery','射箭','体育'],
  ['basketball','投篮大赛','体育'],
  ['darts','飞镖','体育'],
  ['towerdefense','塔防','策略'],
  ['airhockey','空气曲棍球','体育'],
  ['golf','迷你高尔夫','体育'],
  ['pegsolitaire','孔明棋','棋牌'],
  ['bingo','宾果','休闲'],
  ['roulette','轮盘赌','休闲'],
  ['reaction','反应力测试','休闲'],
  ['stacking','叠叠乐','休闲'],
];

let idNum = 23;
const base = new Date('2026-08-16T14:05:00.000Z').getTime();
for (const [slug, title, category] of NEW) {
  const created = new Date(base + (idNum - 23) * 60000).toISOString();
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
console.log('Last id:', games[games.length - 1].id, 'slug:', games[games.length - 1].slug);
