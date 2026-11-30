const fs = require('fs');
const path = require('path');

const SAMPLES_DIR = path.resolve(__dirname, '..', 'public', 'samples');
const report = require(path.resolve(__dirname, '..', 'reports', 'llm_visual_analysis.json'));

// Games that need instructions
const gamesNeedingInstructions = report.details
  .filter(d => d.issues.some(i => i.includes('instructions')))
  .map(d => d.slug);

console.log(`Found ${gamesNeedingInstructions.length} games needing instructions\n`);

// Common instructions by game type/category
const instructionMap = {
  // Arcade/Action games
  'shooter': '方向键/WASD移动 空格射击',
  'flappy': '点击/空格键 跳跃',
  'dino': '空格键/点击 跳跃',
  'invaders': '方向键移动 空格射击',
  'galaga': '方向键移动 空格射击',
  'asteroids': '方向键/WASD移动 空格射击',
  'frogger': '方向键/WASD移动',
  'pacman': '方向键/WASD移动',
  'tank': '方向键/WASD移动 空格射击',
  'defender': '方向键/WASD移动 空格射击',
  'centipede': '方向键/WASD移动 空格射击',
  'qbert': '方向键移动',
  'arkanoid': '鼠标/触控移动挡板',
  'breakout': '鼠标/触控移动挡板',
  'pinball': '鼠标/触控控制挡板',
  'pong': '鼠标/触控移动挡板',
  'airhockey': '鼠标/触控移动球拍',
  'rider': '方向键控制平衡',
  
  // Puzzle games
  'tetris': '← → 移动 ↑ 旋转 ↓ 加速',
  '2048': '方向键/滑动 合并方块',
  'sokoban': '方向键/WASD移动 推箱子',
  'puzzle': '点击方块移动',
  'klotski': '点击方块移动',
  'flow': '点击连接同色点',
  'unblock': '点击滑动木块',
  'nonogram': '点击/长按 填色',
  'minesweeper': '左键揭开 右键标旗',
  'sudoku': '点击填入数字',
  'lightsout': '点击翻转灯',
  'slidepuzzle': '点击滑动拼图',
  'jigsaw': '拖动拼图块',
  'connect4': '点击落子',
  'tictactoe': '点击落子',
  'gomoku': '点击落子',
  'othello': '点击落子',
  'checkers': '点击选择和移动棋子',
  'chess': '点击选择和移动棋子',
  'xiangqi': '点击选择和移动棋子',
  'go': '点击落子',
  'shogi': '点击选择和移动棋子',
  'backgammon': '点击掷骰和移动',
  
  // Card/Board games
  'solitaire': '拖动纸牌',
  'blackjack': '点击要牌/停牌',
  'poker': '点击选择和下注',
  'uno': '点击出牌',
  'spades': '点击出牌',
  'rummy': '点击出牌',
  'bridge': '点击出牌',
  'hearts': '点击出牌',
  'crazyeights': '点击出牌',
  'bingo': '点击呼叫号码',
  'yahtzee': '点击掷骰',
  'slot': '点击旋转',
  'roulette': '点击下注',
  'craps': '点击掷骰',
  
  // Sports games
  'soccer': '方向键/WASD移动',
  'tennis': '方向键/WASD移动',
  'baseball': '点击挥棒',
  'volleyball': '方向键/WASD移动',
  'boxing': '点击出拳',
  'bowling': '点击投球',
  'archery': '调整角度和力量后射击',
  'golf': '调整角度和力量后击球',
  'basketball': '调整角度和力量后投篮',
  'darts': '点击投掷',
  'skiing': '方向键/WASD控制',
  'skate': '方向键/WASD控制',
  'moto': '方向键/WASD控制',
  'cycling': '方向键/WASD控制',
  'horse': '方向键/WASD控制',
  'snooker': '鼠标瞄准 点击击球',
  'pool': '鼠标瞄准 点击击球',
  'badminton': '方向键/WASD移动',
  'tabletennis': '方向键/WASD移动',
  'cricket': '点击挥棒',
  'rugby': '方向键/WASD移动',
  'hockey': '方向键/WASD移动',
  
  // Simulation/Strategy
  'cooking': '点击烹饪',
  'farming': '点击种植和收获',
  'restaurant': '点击服务顾客',
  'bakery': '点击烘焙',
  'cafe': '点击制作咖啡',
  'barber': '点击理发',
  'pet': '点击照顾宠物',
  'garden': '点击种植',
  'aquarium': '点击喂食和清洁',
  'zoo': '点击管理动物',
  
  // Word games
  'wordle': '输入字母猜测单词',
  'hangman': '点击字母猜测',
  'typing': '键盘输入文字',
  'crossword': '点击填字',
  'anagram': '点击排列字母',
  'wordsearch': '拖动选择单词',
  'scrabble': '拖动放置字母',
  'boggle': '点击连接字母',
  
  // Misc
  'memory': '点击翻牌',
  'whack': '点击打地鼠',
  'simon': '记住并重复序列',
  'reaction': '看到绿色快速点击',
  'piano': '点击琴键',
  'maze': '方向键/WASD移动',
  'maze2': '方向键/WASD移动',
};

// Default instruction for games not in the map
const defaultInstruction = '方向键/WASD控制 空格键/点击操作';

function addInstructions(slug) {
  const filePath = path.join(SAMPLES_DIR, `${slug}.html`);
  
  if (!fs.existsSync(filePath)) {
    console.log(`  ⚠️  ${slug}.html not found, skipping`);
    return false;
  }
  
  let content = fs.readFileSync(filePath, 'utf8');
  
  // Check if instructions already exist
  const hasInstructions = /方向键|WASD|点击|滑动|控制|操作|移动|射击|跳跃/i.test(content);
  if (hasInstructions) {
    console.log(`  ✓ ${slug} already has instructions`);
    return false;
  }
  
  // Get appropriate instruction
  const instruction = instructionMap[slug] || defaultInstruction;
  
  // Try to add instructions near the end of the body, before </body>
  // Look for existing hint/msg/instructions div or create one
  const insertPatterns = [
    { pattern: /(<div[^>]*id="msg"[^>]*>.*?<\/div>)/i, replace: `$1\n<div style="text-align:center;color:#888;font-size:12px;margin-top:8px;">${instruction}</div>` },
    { pattern: /(<div[^>]*id="hint"[^>]*>.*?<\/div>)/i, replace: `$1\n<div style="text-align:center;color:#888;font-size:12px;margin-top:8px;">${instruction}</div>` },
    { pattern: /(<div[^>]*id="instructions"[^>]*>.*?<\/div>)/i, replace: `$1` }, // Already has instructions div
    { pattern: /(<\/body>)/i, replace: `<div style="text-align:center;color:#888;font-size:12px;margin-top:8px;">${instruction}</div>\n$1` },
  ];
  
  let modified = false;
  for (const { pattern, replace } of insertPatterns) {
    if (pattern.test(content)) {
      content = content.replace(pattern, replace);
      modified = true;
      break;
    }
  }
  
  if (modified) {
    try {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`  ✅ ${slug} - Added: "${instruction}"`);
      return true;
    } catch (e) {
      console.log(`  ❌ ${slug} - Write error: ${e.message}`);
      return 'error';
    }
  } else {
    console.log(`  ⚠️  ${slug} - Could not find insertion point`);
    return false;
  }
}

// Process all games
let fixed = 0;
let skipped = 0;
let failed = 0;
let writeErrors = 0;

for (const slug of gamesNeedingInstructions) {
  const result = addInstructions(slug);
  if (result === true) fixed++;
  else if (result === false) skipped++;
  else if (result === 'error') writeErrors++;
  else failed++;
}

console.log(`\n=== Summary ===`);
console.log(`Fixed: ${fixed}`);
console.log(`Skipped (already has instructions): ${skipped}`);
console.log(`Failed: ${failed}`);
console.log(`Write errors: ${writeErrors}`);
console.log(`Total processed: ${fixed + skipped + failed + writeErrors}`);
