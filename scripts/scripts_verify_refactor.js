// Regression verify the 24 refactored games: score broadcast present + clusters dispersed.
const fs = require('fs');
const path = require('path');
const root = 'D:/projects/4399like';
const samplesDir = path.join(root, 'public/samples');

const clusters = {
  '休闲-1': ['deepsea','balloon','picnic','beach'],
  '街机-2': ['galaxian','phoenix','skyjoust','moonpatrol'],
  '街机-3': ['scramble','xevios','comet','laser'],
  '休闲-4': ['cookie','aquarium','zoo'],
  '街机-5': ['joust','robotron','spyhunter'],
  '体育-6': ['polevault','discus','javelin'],
  '动作-7': ['gladiator','vampire','pirate'],
  '动作-8': ['ghosthunt','werewolf','assassin'],
};

function stripStrings(code){
  return code.replace(/`(?:\\.|[^`\\])*`/g,'""').replace(/'(?:\\.|[^'\\])*'/g,'""').replace(/"(?:\\.|[^"\\])*"/g,'""');
}
function tokens(code){
  const s=new Set();const m=code.match(/[A-Za-z_$][A-Za-z0-9_$]*/g);if(m)for(const t of m)s.add(t);return s;
}
function jaccard(a,b){if(!a.size||!b.size)return 0;let i=0;for(const x of a)if(b.has(x))i++;return i/(a.size+b.size-i);}

let allOk = true;
for (const [name, slugs] of Object.entries(clusters)) {
  const toks = {};
  let scoreOk = true;
  for (const s of slugs) {
    const f = path.join(samplesDir, s + '.html');
    if (!fs.existsSync(f)) { console.log(`  [${name}] MISSING ${s}`); allOk=false; continue; }
    const html = fs.readFileSync(f,'utf8');
    const m = html.match(/<script>([\s\S]*?)<\/script>/);
    if (!m) { console.log(`  [${name}] NO SCRIPT ${s}`); allOk=false; continue; }
    if (!/awith-score/i.test(m[1])) { console.log(`  [${name}] NO SCORE ${s}`); scoreOk=false; allOk=false; }
    toks[s] = tokens(stripStrings(m[1]));
  }
  let maxJ = 0, pair = '';
  for (let i=0;i<slugs.length;i++) for (let j=i+1;j<slugs.length;j++){
    if(!toks[slugs[i]]||!toks[slugs[j]])continue;
    const jj=jaccard(toks[slugs[i]],toks[slugs[j]]);
    if(jj>maxJ){maxJ=jj;pair=slugs[i]+'/'+slugs[j];}
  }
  const dispersed = maxJ < 0.62;
  if(!dispersed) allOk=false;
  console.log(`[${name}] maxPairJaccard=${maxJ.toFixed(2)} (${pair}) scoreBroadcast=${scoreOk?'OK':'MISSING'} => ${dispersed?'DISPERSED':'STILL SIMILAR'}`);
}
console.log(allOk ? '\nREGRESSION: ALL PASS' : '\nREGRESSION: ISSUES FOUND');
