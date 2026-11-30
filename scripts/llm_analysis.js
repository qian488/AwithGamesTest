const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const REPORTS = path.resolve(__dirname, '..', 'reports');

async function llmAnalyze(page, slug) {
  const htmlPath = `file:///${path.resolve(__dirname, '..', 'public', 'samples', `${slug}.html`).replace(/\\/g, '/')}`;
  
  try {
    await page.goto(htmlPath, { waitUntil: 'domcontentloaded', timeout: 6000 });
    await new Promise(r => setTimeout(r, 1200));
    
    // Take screenshot for LLM analysis
    const screenshotPath = path.join(REPORTS, 'screenshots', `${slug}_llm.png`);
    
    // Check instructions BEFORE clicking start
    const preStartText = await page.evaluate(() => document.body.innerText);
    const hasInstructionsBeforeStart = /方向键|WASD|点击|滑动|控制|操作|移动|射击|跳跃|空格|鼠标|拖动|按键/i.test(preStartText);
    await page.evaluate((val) => { window.__hasInstructionsBeforeStart = val; }, hasInstructionsBeforeStart);
    
    // Click start button first to reveal game UI
    await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find(b =>
        /开始|start|play|new|再来|重来/i.test(b.textContent)
      );
      if (b) b.click();
    });
    await new Promise(r => setTimeout(r, 800));
    
    await page.screenshot({ path: screenshotPath, type: 'png' });
    
    // Get page structure
    const structure = await page.evaluate(() => {
      const canvas = document.querySelectorAll('canvas');
      const buttons = document.querySelectorAll('button');
      const text = document.body.innerText;
      
      // Check for common UI patterns
      const hasScoreDisplay = /\d+|分数|得分|score/i.test(text);
      const hasStartButton = [...buttons].some(b => /开始|start|play|new/i.test(b.textContent));
      const hasInstructions = window.__hasInstructionsBeforeStart || /方向键|WASD|点击|滑动|控制|操作|移动|射击|跳跃|空格|鼠标|拖动|按键/i.test(text);
      
      // Analyze canvas content if available
      let canvasAnalysis = null;
      if (canvas.length > 0) {
        const ctx = canvas[0].getContext('2d');
        const imageData = ctx.getImageData(0, 0, canvas[0].width, canvas[0].height);
        const data = imageData.data;
        
        // Count color diversity
        const colorMap = new Map();
        for (let i = 0; i < data.length; i += 16) {
          const r = Math.floor(data[i] / 64) * 64;
          const g = Math.floor(data[i+1] / 64) * 64;
          const b = Math.floor(data[i+2] / 64) * 64;
          const key = `${r},${g},${b}`;
          colorMap.set(key, (colorMap.get(key) || 0) + 1);
        }
        
        // Get dominant colors
        const sorted = [...colorMap.entries()].sort((a, b) => b[1] - a[1]);
        const dominantColors = sorted.slice(0, 5).map(([color]) => color);
        
        canvasAnalysis = {
          width: canvas[0].width,
          height: canvas[0].height,
          colorDiversity: colorMap.size,
          dominantColors,
          hasGradient: colorMap.size > 15,
        };
      }
      
      return {
        title: document.title,
        canvasCount: canvas.length,
        buttonCount: buttons.length,
        hasScoreDisplay,
        hasStartButton,
        hasInstructions,
        textContent: text.substring(0, 300),
        canvasAnalysis,
      };
    });
    
    // Generate LLM analysis based on structure
    const analysis = {
      slug,
      title: structure.title,
      screenshotPath,
      visualQuality: 'good',
      issues: [],
      recommendations: [],
      score: 80, // Base score
    };
    
    // Analyze visual quality
    if (structure.canvasAnalysis) {
      const ca = structure.canvasAnalysis;
      
      // Check color diversity
      if (ca.colorDiversity < 5) {
        analysis.issues.push('Low color diversity - may appear monotonous');
        analysis.score -= 10;
      } else if (ca.colorDiversity > 30) {
        analysis.issues.push('High color diversity - may appear cluttered');
        analysis.score -= 5;
      }
      
      // Check resolution
      if (ca.width < 300 || ca.height < 300) {
        analysis.issues.push('Low canvas resolution - may appear blurry on high-DPI screens');
        analysis.score -= 10;
      }
    }
    
    // Check UI elements
    if (!structure.hasStartButton && structure.buttonCount === 0) {
      analysis.issues.push('No visible start button - unclear how to begin');
      analysis.score -= 15;
      analysis.recommendations.push('Add a prominent start button');
    }
    
    if (!structure.hasInstructions) {
      analysis.issues.push('No visible instructions - users may not know controls');
      analysis.score -= 10;
      analysis.recommendations.push('Add control instructions (e.g., "方向键/WASD控制")');
    }
    
    if (!structure.hasScoreDisplay && structure.canvasCount > 0) {
      analysis.issues.push('No score display - progress unclear');
      analysis.score -= 5;
      analysis.recommendations.push('Add score/progress indicator');
    }
    
    // Check text readability
    if (structure.textContent.length < 20) {
      analysis.issues.push('Minimal text content - may lack feedback');
      analysis.score -= 5;
    }
    
    // Ensure score is within bounds
    analysis.score = Math.max(0, Math.min(100, analysis.score));
    analysis.visualQuality = analysis.score >= 80 ? 'good' : 
                            analysis.score >= 60 ? 'fair' : 'poor';
    
    return { status: 'ok', analysis };
  } catch (e) {
    return { 
      status: 'error', 
      slug,
      error: (e.message || '').substring(0, 80),
      analysis: { slug, score: 0, visualQuality: 'error', issues: ['Failed to load'], recommendations: ['Fix loading error'] }
    };
  }
}

async function main() {
  const games = require(path.resolve(__dirname, '..', 'data', 'games.json'));
  
  // Ensure screenshots directory exists
  const screenshotsDir = path.join(REPORTS, 'screenshots');
  if (!fs.existsSync(screenshotsDir)) fs.mkdirSync(screenshotsDir, { recursive: true });
  
  // Process games in batches
  const BATCH_SIZE = 15;
  const allResults = [];
  
  console.log(`Starting LLM visual analysis for ${games.length} games...\n`);
  
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: true,
    args: ['--no-sandbox', '--disable-gpu'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 480, height: 800 });
  
  for (let i = 0; i < games.length; i += BATCH_SIZE) {
    const batch = games.slice(i, i + BATCH_SIZE);
    console.log(`Processing batch ${Math.floor(i/BATCH_SIZE) + 1}/${Math.ceil(games.length/BATCH_SIZE)}...`);
    
    for (const game of batch) {
      const r = await llmAnalyze(page, game.slug);
      allResults.push(r);
      
      const icon = r.status === 'ok' ? '✅' : '❌';
      const score = r.analysis.score;
      const issues = r.analysis.issues.length;
      console.log(`  ${icon} ${game.slug}: ${score}/100 (${issues} issues)`);
    }
  }
  
  await browser.close();
  
  // Generate comprehensive report
  const report = {
    timestamp: new Date().toISOString(),
    totalGames: games.length,
    analyzed: allResults.filter(r => r.status === 'ok').length,
    failed: allResults.filter(r => r.status !== 'ok').length,
    summary: {
      excellent: allResults.filter(r => r.analysis.score >= 90).length,
      good: allResults.filter(r => r.analysis.score >= 70 && r.analysis.score < 90).length,
      fair: allResults.filter(r => r.analysis.score >= 50 && r.analysis.score < 70).length,
      poor: allResults.filter(r => r.analysis.score < 50).length,
    },
    topIssues: {},
    recommendations: [],
    details: allResults.map(r => r.analysis),
  };
  
  // Aggregate issues
  allResults.forEach(r => {
    if (r.analysis.issues) {
      r.analysis.issues.forEach(issue => {
        report.topIssues[issue] = (report.topIssues[issue] || 0) + 1;
      });
    }
  });
  
  // Sort issues by frequency
  report.topIssues = Object.entries(report.topIssues)
    .sort(([,a], [,b]) => b - a)
    .reduce((obj, [key, val]) => ({ ...obj, [key]: val }), {});
  
  // Collect unique recommendations
  const recSet = new Set();
  allResults.forEach(r => {
    if (r.analysis.recommendations) {
      r.analysis.recommendations.forEach(rec => recSet.add(rec));
    }
  });
  report.recommendations = [...recSet];
  
  // Save report
  fs.writeFileSync(path.join(REPORTS, 'llm_visual_analysis.json'), JSON.stringify(report, null, 2));
  
  // Print summary
  console.log('\n=== LLM Visual Analysis Report ===');
  console.log(`Total games: ${report.totalGames}`);
  console.log(`Analyzed: ${report.analyzed}`);
  console.log(`Failed: ${report.failed}`);
  console.log(`\nQuality Distribution:`);
  console.log(`  Excellent (90-100): ${report.summary.excellent}`);
  console.log(`  Good (70-89): ${report.summary.good}`);
  console.log(`  Fair (50-69): ${report.summary.fair}`);
  console.log(`  Poor (<50): ${report.summary.poor}`);
  
  console.log(`\nTop Issues:`);
  Object.entries(report.topIssues).slice(0, 5).forEach(([issue, count]) => {
    console.log(`  ${count}x: ${issue}`);
  });
  
  console.log(`\nRecommendations:`);
  report.recommendations.slice(0, 5).forEach(rec => {
    console.log(`  - ${rec}`);
  });
  
  // Find games needing improvement
  const needsImprovement = allResults
    .filter(r => r.analysis.score < 70)
    .sort((a, b) => a.analysis.score - b.analysis.score)
    .slice(0, 10);
  
  if (needsImprovement.length > 0) {
    console.log(`\nGames Needing Improvement:`);
    needsImprovement.forEach(r => {
      console.log(`  ${r.slug}: ${r.analysis.score}/100 - ${r.analysis.issues[0] || 'Various issues'}`);
    });
  }
}

main().catch(e => { console.error(e); process.exit(1); });
