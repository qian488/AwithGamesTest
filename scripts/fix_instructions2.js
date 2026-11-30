const fs = require('fs');
const path = require('path');

const SAMPLES_DIR = path.resolve(__dirname, '..', 'public', 'samples');
const report = require(path.resolve(__dirname, '..', 'reports', 'llm_visual_analysis.json'));

// Games that still need instructions
const gamesNeedingInstructions = report.details
  .filter(d => d.issues.some(i => i.includes('instructions')))
  .map(d => d.slug);

console.log(`Found ${gamesNeedingInstructions.length} games still needing instructions\n`);

// More comprehensive instruction map
const instructionMap = {
  'minesweeper': '左键揭开 右键标旗',
  'xiangqi': '点击选择棋子 点击目标位置移动',
  'wordle': '输入字母猜测单词 回车确认',
  'typing': '键盘输入显示的文字',
  'race': '← → 或 A/D 变道 避开来车',
  'golf': '调整角度和力量后击球',
  'roulette': '点击选择筹码 下注',
  'qbert': '方向键移动跳格',
  'lightsout': '点击翻转灯和相邻灯',
  'columns': '← → 移动 ↑ 旋转',
  'pet': '点击照顾宠物',
  'wordsearch': '拖动选择单词',
  'risk': '点击选择部队和攻击目标',
  'elevator': '↑ ↓ 控制电梯楼层',
  'crazyeights': '点击出牌 匹配花色或数字',
  'cribbage': '点击出牌',
  'towerofhanoi': '点击移动圆盘',
  'aquarium': '点击喂食和清洁',
  'zoo': '点击管理动物',
  'hair': '点击选择发型工具',
  'spa': '点击服务顾客',
  'flower': '点击种植花卉',
  'makeup': '点击选择化妆品',
  'bakery': '点击制作面包',
  'cafe': '点击制作咖啡',
  'barber': '点击理发',
  'garden': '点击种植和浇水',
  'restaurant': '点击服务顾客',
  'cooking': '点击烹饪食材',
  'farming': '点击种植和收获',
  'dressup': '点击选择服装',
  'idleclicker': '点击获取金币',
  'gardening': '点击种植花卉',
  'crossword': '点击填入单词',
  'anagram': '点击排列字母',
  'scrabble': '拖动放置字母',
  'boggle': '点击连接字母',
  'spelling': '输入正确拼写',
  'wordchain': '输入下一个单词',
  'wordguess': '输入猜测的单词',
  'wordbuild': '构建单词',
  'wordhunt': '搜索单词',
  'wordlink': '连接相关单词',
  'anagramx': '重排字母',
  'wordmix': '混合字母',
  'wordrace': '竞速拼词',
  'letterfall': '接住下落字母',
  'worddrop': '放置字母方块',
  'crosswordx': '填写纵横字谜',
  'ninety9': '出牌凑99点',
  'skat': '出牌',
  'fanorama': '翻牌配对',
  'dominox': '出多米诺骨牌',
  'haiku': '输入俳句',
  'proverb': '补全谚语',
  'tongue': '绕口令挑战',
  'riddle': '猜谜语',
  'palindrome': '判断回文',
  'cipher': '解密密码',
  'poetry': '创作诗歌',
  'boggle': '连接字母',
  'hangmanword': '猜测字母',
  'conquest': '点击选择和移动部队',
  'nomad': '点击管理资源',
  'mythos': '点击做出选择',
  'tavern': '点击经营酒馆',
  'goblin': '点击管理部落',
  'nova-defense': '点击放置防御塔',
  'ballistic': '调整角度发射',
  'cardforge': '点击选择和打出卡牌',
  'cratepush': '方向键推箱子',
  'pulsebeat': '按节奏点击',
  'gemfall': '交换宝石消除',
  'granary': '点击管理粮仓',
  'lever': '拖动杠杆平衡',
  'textadv': '点击做出选择',
  'catfish': '点击放置防御塔',
};

// Default instruction
const defaultInstruction = '方向键/WASD控制 空格键/点击操作';

function addInstructions(slug) {
  const filePath = path.join(SAMPLES_DIR, `${slug}.html`);
  
  if (!fs.existsSync(filePath)) {
    console.log(`  ⚠️  ${slug}.html not found, skipping`);
    return false;
  }
  
  let content = fs.readFileSync(filePath, 'utf8');
  
  // Check if instructions already exist (broader pattern)
  const hasInstructions = /方向键|WASD|点击|滑动|控制|操作|移动|射击|跳跃|空格|鼠标|拖动|按键|←|→|↑|↓|变道|出牌|落子|发射|推|拾取|收集|种植|喂食|清洁|烹饪|服务|理发|化妆|拼写|输入|猜测|连接|选择|移动|跳跃|旋转|加速|瞄准|击球|投篮|射击/i.test(content);
  if (hasInstructions) {
    console.log(`  ✓ ${slug} already has instructions`);
    return false;
  }
  
  // Get appropriate instruction
  const instruction = instructionMap[slug] || defaultInstruction;
  
  // Try to add instructions near the end of the body
  const insertPatterns = [
    { pattern: /(<div[^>]*id="msg"[^>]*>.*?<\/div>)/i, replace: `$1\n<div style="text-align:center;color:#888;font-size:12px;margin-top:8px;">${instruction}</div>` },
    { pattern: /(<div[^>]*id="hint"[^>]*>.*?<\/div>)/i, replace: `$1\n<div style="text-align:center;color:#888;font-size:12px;margin-top:8px;">${instruction}</div>` },
    { pattern: /(<\/canvas>)/i, replace: `$1\n<div style="text-align:center;color:#888;font-size:12px;margin-top:8px;">${instruction}</div>` },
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
