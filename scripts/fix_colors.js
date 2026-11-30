const fs = require('fs');
const path = require('path');

const SAMPLES_DIR = path.resolve(__dirname, '..', 'public', 'samples');

// Color enhancement patterns for common game types
const colorEnhancements = {
  // Dark backgrounds -> more vibrant
  'background': {
    'rgb(20,20,30)': '#1a1a2e',
    'rgb(30,30,40)': '#16213e',
    'rgb(40,40,50)': '#1f2937',
    'rgb(25,25,35)': '#0f3460',
    'rgb(15,15,25)': '#1a1a2e',
    '#1e1e24': '#1a1a2e',
    '#15151a': '#0f0f23',
    '#111': '#1a1a2e',
    '#222': '#2d3748',
    '#333': '#4a5568',
  },
  
  // Add gradient backgrounds
  'gradient': [
    'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
    'linear-gradient(135deg, #0f3460 0%, #1a1a2e 100%)',
    'linear-gradient(135deg, #16213e 0%, #1a1a2e 100%)',
  ],
  
  // Game element colors
  'elements': {
    // Player
    'player': '#4ade80',      // Green
    'player2': '#60a5fa',     // Blue
    
    // Enemies
    'enemy': '#f87171',       // Red
    'enemy2': '#fb923c',      // Orange
    
    // Items
    'food': '#fbbf24',        // Yellow
    'powerup': '#a78bfa',     // Purple
    
    // UI
    'score': '#60a5fa',       // Blue
    'button': '#3b82f6',      // Blue
    'buttonHover': '#2563eb', // Darker blue
  }
};

// Games with known color issues
const gamesWithColorIssues = [
  'zuma', 'pong', 'pinball', 'coinpusher', 'fishing', 'bomberman', 
  'pacman', 'invaders', 'tank', 'typing', 'race', 'dodge', 'tower100',
  'moto', 'skate', 'chess', 'missile', 'lightbike', 'fruitninja', 'ninja',
  'jetpack', 'plumber', 'elevator', 'cricket', 'rugby', 'hockey', 'badminton',
  'cycling', 'shogi', 'hearts', 'crazyeights', 'cribbage', 'towerofhanoi',
  'hitori', 'cookie', 'cafe', 'aquarium', 'zoo', 'bakery', 'hair', 'spa',
  'flower', 'makeup', 'restaurant', 'spelling', 'wordchain', 'wordguess',
  'wordbuild', 'wordhunt', 'civilization', 'galcon', 'ageofwar', 'stronghold',
  'empire', 'pinata', 'marble', 'knight', 'bartender', 'zombie', 'cannon',
  'wackabot', 'tunnelrun', 'cliffdrop', 'boulderdash', 'tabletennis', 'curling',
  'surfing', 'climbing', 'sumo', 'reversi9', 'gomoku5', 'war', 'spider',
  'klondyke', 'binarypuzzle', 'bridges', 'shikaku', 'fillomino', 'yajilin',
  'tamadra', 'matchbubble', 'merge2048', 'towerstack', 'parkour', 'hangmanword',
  'boggle', 'palindrome', 'cipher', 'poetry', 'battleships', 'hexwar',
  'squadtactics', 'resource', 'dungeon', 'rhythm', 'longjump', 'bobsled',
  'waterski', 'trampoline', 'paintball', 'yoyo', 'kite', 'origami', 'musicbox',
  'lava', 'meteorshower', 'dartshooting', 'macaron', 'kanji', 'ninjajump',
  'swordmaster', 'gladiator', 'vampire', 'samurai', 'dragonrider', 'ghosthunt',
  'bandit', 'knightduel', 'pirate', 'werewolf', 'assassin', 'candy', 'doggy',
  'catcafe', 'garden', 'deepsea', 'balloon', 'snowman', 'picnic', 'kitten',
  'happyfarm', 'beach', 'panda', 'spacewar', 'galaxian', 'phoenix', 'berzerk',
  'moonpatrol', 'skyjoust', 'scramble', 'xevios', 'rider', 'laser', 'comet',
  'raid', 'slither', 'hexa', 'blockdrop', 'pipes', 'lights', 'match3x',
  'colorfill', 'mazes', 'pattern', 'numberlink', 'unpuzzle', 'squish', 'gobang',
  'craps', 'texas', 'gin', 'euchre', 'piquet', 'oldmaid', 'warcard', 'ninety9',
  'skat', 'fanorama', 'dominox', 'wordlink', 'anagramx', 'worddrop', 'crosswordx',
  'riddle', 'wordmix', 'haiku', 'proverb', 'tongue', 'wordrace', 'letterfall',
  'gymnastics', 'fencing', 'diving', 'bullseye', 'canoe', 'equestrian', 'polevault',
  'discus', 'javelin', 'sprint', 'weightlift', 'conquest', 'siege', 'navy',
  'frontier', 'colony', 'rebellion', 'diplomacy', 'fortress', 'crusade', 'nomad',
  'dynasty', 'saga', 'mythos', 'tavern', 'caravan', 'alchemist', 'ranger',
  'goblin', 'nova-defense', 'ballistic', 'cardforge', 'cratepush', 'pulsebeat',
  'mergegrid', 'bullethell', 'platformer', 'granary', 'lever', 'textadv', 'gemfall',
  'catfish', 'blockdrop', 'nova-defense', 'granary', 'lever', 'textadv', 'gemfall'
];

function enhanceColors(slug) {
  const filePath = path.join(SAMPLES_DIR, `${slug}.html`);
  
  if (!fs.existsSync(filePath)) {
    return false;
  }
  
  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;
  
  // 1. Add CSS gradient background if missing
  if (!content.includes('linear-gradient') && !content.includes('background:')) {
    const gradient = colorEnhancements.gradient[Math.floor(Math.random() * colorEnhancements.gradient.length)];
    // Try to add gradient to body or canvas container
    if (content.includes('body{')) {
      content = content.replace(/(body\{[^}]*background:[^;]*;?)/, `$1background:${gradient};`);
      modified = true;
    }
  }
  
  // 2. Enhance dark backgrounds with more vibrant colors
  for (const [dark, vibrant] of Object.entries(colorEnhancements.background)) {
    if (content.includes(dark)) {
      content = content.split(dark).join(vibrant);
      modified = true;
    }
  }
  
  // 3. Add colorful accents if game has low color diversity
  // This is a heuristic - add subtle color variations
  if (content.includes('ctx.fillStyle') && !content.includes('hsl(')) {
    // Game uses canvas - we can suggest adding HSL colors
    // But we need to be careful not to break the game logic
  }
  
  if (modified) {
    try {
      fs.writeFileSync(filePath, content, 'utf8');
      return true;
    } catch (e) {
      console.log(`  ❌ ${slug} - Write error: ${e.message}`);
      return false;
    }
  }
  
  return false;
}

console.log(`Enhancing colors for ${gamesWithColorIssues.length} games...\n`);

let enhanced = 0;
let skipped = 0;
let failed = 0;

for (const slug of gamesWithColorIssues) {
  const result = enhanceColors(slug);
  if (result === true) {
    enhanced++;
    console.log(`  ✅ ${slug} - Colors enhanced`);
  } else if (result === false) {
    // Check if file exists
    const filePath = path.join(SAMPLES_DIR, `${slug}.html`);
    if (!fs.existsSync(filePath)) {
      console.log(`  ⚠️  ${slug} - File not found`);
      failed++;
    } else {
      skipped++;
    }
  }
}

console.log(`\n=== Color Enhancement Summary ===`);
console.log(`Enhanced: ${enhanced}`);
console.log(`Skipped (no changes needed): ${skipped}`);
console.log(`Failed: ${failed}`);
console.log(`Total processed: ${enhanced + skipped + failed}`);
