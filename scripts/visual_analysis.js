const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const REPORTS = path.resolve(__dirname, '..', 'reports');
const SCREENSHOTS = path.join(REPORTS, 'screenshots');

async function captureAndAnalyze(page, slug) {
  const htmlPath = `file:///${path.resolve(__dirname, '..', 'public', 'samples', `${slug}.html`).replace(/\\/g, '/')}`;
  
  try {
    await page.goto(htmlPath, { waitUntil: 'domcontentloaded', timeout: 6000 });
    await new Promise(r => setTimeout(r, 1200));
    
    // Get page structure for analysis
    const structure = await page.evaluate(() => {
      const canvas = document.querySelectorAll('canvas');
      const buttons = document.querySelectorAll('button');
      const divs = document.querySelectorAll('div');
      const text = document.body.innerText;
      
      // Analyze colors if canvas exists
      let canvasInfo = null;
      if (canvas.length > 0) {
        const ctx = canvas[0].getContext('2d');
        const imageData = ctx.getImageData(0, 0, canvas[0].width, canvas[0].height);
        const data = imageData.data;
        
        // Sample colors
        const colors = new Set();
        for (let i = 0; i < data.length; i += 400) {
          const r = Math.floor(data[i] / 32) * 32;
          const g = Math.floor(data[i+1] / 32) * 32;
          const b = Math.floor(data[i+2] / 32) * 32;
          colors.add(`${r},${g},${b}`);
        }
        
        canvasInfo = {
          width: canvas[0].width,
          height: canvas[0].height,
          uniqueColors: colors.size,
          hasGradient: colors.size > 10,
        };
      }
      
      return {
        title: document.title,
        canvasCount: canvas.length,
        buttonCount: buttons.length,
        divCount: divs.length,
        hasText: text.length > 0,
        textPreview: text.substring(0, 150),
        canvasInfo,
        hasBackgroundImage: getComputedStyle(document.body).backgroundImage !== 'none',
        backgroundColor: getComputedStyle(document.body).backgroundColor,
      };
    });
    
    // Take screenshots
    const s1 = path.join(SCREENSHOTS, `${slug}_analysis.png`);
    await page.screenshot({ path: s1, type: 'png' });
    
    // Analyze visual complexity
    const analysis = {
      slug,
      title: structure.title,
      visualComplexity: structure.canvasInfo ? 
        (structure.canvasInfo.uniqueColors > 20 ? 'high' : 
         structure.canvasInfo.uniqueColors > 10 ? 'medium' : 'low') : 'unknown',
      hasUI: structure.buttonCount > 0,
      hasCanvas: structure.canvasCount > 0,
      textReadability: structure.textPreview.length > 10 ? 'good' : 'poor',
      recommendations: [],
    };
    
    // Generate recommendations
    if (structure.canvasInfo && structure.canvasInfo.uniqueColors > 30) {
      analysis.recommendations.push('Consider simplifying color palette for better visual clarity');
    }
    
    if (structure.buttonCount === 0 && structure.canvasCount > 0) {
      analysis.recommendations.push('Add visible UI controls for better user experience');
    }
    
    if (!structure.hasText || structure.textPreview.length < 20) {
      analysis.recommendations.push('Add instructions or text feedback for users');
    }
    
    if (structure.backgroundColor === 'rgba(0, 0, 0, 0)' && !structure.hasBackgroundImage) {
      analysis.recommendations.push('Consider adding a background color or image');
    }
    
    return { status: 'ok', slug, analysis, screenshot: s1 };
  } catch (e) {
    return { 
      status: 'error', 
      slug, 
      error: (e.message || '').substring(0, 80),
      analysis: { slug, visualComplexity: 'unknown', hasUI: false, hasCanvas: false, textReadability: 'poor', recommendations: ['Fix loading error'] }
    };
  }
}

async function main() {
  const games = require(path.resolve(__dirname, '..', 'data', 'games.json'));
  const batch = process.argv.length > 2
    ? process.argv.slice(2).map(s => {
        const idx = parseInt(s) - 1;
        return idx >= 0 && idx < games.length ? games[idx] : null;
      }).filter(Boolean)
    : games.slice(0, 10);
  
  console.log(`Analyzing ${batch.length} games...\n`);
  
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: true,
    args: ['--no-sandbox', '--disable-gpu'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 480, height: 800 });
  
  const results = [];
  for (let i = 0; i < batch.length; i++) {
    const game = batch[i];
    console.log(`Processing game ${i+1}:`, game);
    const r = await captureAndAnalyze(page, game.slug);
    results.push(r);
    
    const icon = r.status === 'ok' ? '✅' : '❌';
    const recs = r.analysis.recommendations.length;
    console.log(`[${i+1}/${batch.length}] ${icon} ${r.slug}: ${r.analysis.visualComplexity} complexity, ${recs} recommendations`);
  }
  
  await browser.close();
  
  // Generate report
  const report = {
    total: results.length,
    analyzed: results.filter(r => r.status === 'ok').length,
    summary: {
      highComplexity: results.filter(r => r.analysis.visualComplexity === 'high').length,
      mediumComplexity: results.filter(r => r.analysis.visualComplexity === 'medium').length,
      lowComplexity: results.filter(r => r.analysis.visualComplexity === 'low').length,
      withUI: results.filter(r => r.analysis.hasUI).length,
      withCanvas: results.filter(r => r.analysis.hasCanvas).length,
    },
    recommendations: results.flatMap(r => 
      r.analysis.recommendations.map(rec => ({ slug: r.slug, recommendation: rec }))
    ),
    details: results,
  };
  
  fs.writeFileSync(path.join(REPORTS, 'visual_analysis.json'), JSON.stringify(report, null, 2));
  
  console.log('\n=== Visual Analysis Summary ===');
  console.log(`Total analyzed: ${report.total}`);
  console.log(`High complexity: ${report.summary.highComplexity}`);
  console.log(`Medium complexity: ${report.summary.mediumComplexity}`);
  console.log(`Low complexity: ${report.summary.lowComplexity}`);
  console.log(`Games with UI: ${report.summary.withUI}`);
  console.log(`Games with Canvas: ${report.summary.withCanvas}`);
  
  if (report.recommendations.length > 0) {
    console.log('\nTop Recommendations:');
    report.recommendations.slice(0, 10).forEach(r => {
      console.log(`  ${r.slug}: ${r.recommendation}`);
    });
  }
}

main().catch(e => { console.error(e); process.exit(1); });
