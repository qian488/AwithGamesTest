# Game Prototype Build Contract

You are building self-contained HTML5 game prototypes for a 4399-style casual-game portal.
Each game opens inside an `<iframe>` on its own detail page. Build genuinely playable games —
NO stubs, NO "TODO", NO placeholder logic. They must run without errors.

## READ THESE FIRST (exact style reference)
- `D:\projects\4399like\public\samples\whack.html`  — a working DOM game; match its structure/theme.
- `D:\projects\4399like\public\samples\whack.svg`   — cover style.
- `D:\projects\4399like\public\samples\minesweeper.svg` — cover style.

## RULES (follow exactly)
1. For each game write a standalone HTML file at `D:\projects\4399like\public\samples\<slug>.html`
   (use the EXACT slug given to you).
2. Also write a cover SVG at `D:\projects\4399like\public\samples\<slug>.svg` using EXACTLY this
   template (replace EMOJI with the one specified for the game):
   <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
     <defs><radialGradient id="g" cx="50%" cy="35%" r="75%"><stop offset="0%" stop-color="#4a4a55"/><stop offset="100%" stop-color="#26262e"/></radialGradient></defs>
     <circle cx="40" cy="40" r="40" fill="url(#g)"/>
     <text x="40" y="42" font-size="40" text-anchor="middle" dominant-baseline="central">EMOJI</text>
   </svg>
3. ZERO external dependencies: no CDN, no `<script src>`, no external images/fonts. Pure inline
   CSS + JS only. Canvas 2D or DOM only.
4. Dark theme: `html,body{background:#1e1e24;color:#eee;font-family:system-ui,sans-serif;}`.
   No horizontal scroll.
5. Layout: a centered flex column that fits the iframe. For canvas games set the `<canvas>` width/height
   attributes to a logical size (portrait 400x600 or landscape 600x400, choose per game) and CSS
   `width:100%;max-width:<W>px;height:auto;display:block;margin:0 auto;background:#15151a;border-radius:10px;`.
   For DOM games wrap content in a container with `max-width:min(94vw,480px)`.
6. Each game MUST have: a visible title, a Start/Restart button, a HUD (score/time/level as relevant),
   and clear win/lose or endless scoring.
7. Wrap JS in an IIFE `(function(){ ... })();`. No global leakage. Support mouse + touch (pointer
   events) where input matters. Use `requestAnimationFrame` for loops; stop loops cleanly on
   game over / restart to avoid leaks.
8. Must be bug-free: no undefined variables, no infinite loops, no runtime errors on load.
   After writing each file run this Node syntax check on its inline `<script>` and FIX every error:
   node -e "const fs=require('fs');const h=fs.readFileSync('D:\\projects\\4399like\\public\\samples\\<slug>.html','utf8');const m=h.match(/<script>([\s\S]*?)<\/script>/);if(!m){console.log('<slug>: NO SCRIPT');process.exit(1);} new Function(m[1]);console.log('<slug>: JS OK');"
9. Do NOT start any dev server. Do NOT edit `data/games.json`. Do NOT modify any existing files.
   Only create your assigned new HTML + new SVG files.

## Reporting
When done, report the 10 filenames you created and confirm all passed the JS syntax check.
Note any game you simplified and why.
