const fs = require('fs');
const dirs = fs.readdirSync('.impeccable/review/motion');
for (const d of dirs) {
  const r = JSON.parse(fs.readFileSync(`.impeccable/review/motion/${d}/report.json`, 'utf8'));
  const frames = (r.frames || r.captures || []).map(f => ({
    i: f.index, phase: f.phase, t: Math.round(f.timeMs || 0),
    vt: f.viewTransition ? 'VT' : '',
    tg: Array.isArray(f.transitionGroups) ? f.transitionGroups.length : (f.transitionGroups ? 1 : 0),
  }));
  const steps = r.steps || r.request?.steps || null;
  console.log(`\n=== ${d} ===`);
  console.log('reducedMotion:', r.reducedMotion, '| steps:', JSON.stringify(steps));
  console.log('frames:', frames.map(f => `#${f.i} ${f.phase} t=${f.t} ${f.vt}${f.tg ? '+tg' + f.tg : ''}`).join(' | '));
  const kinds = {};
  for (const f of r.findings || []) kinds[f.kind] = (kinds[f.kind] || 0) + 1;
  console.log('findings:', JSON.stringify(kinds));
  for (const f of (r.findings || []).filter(x => x.kind !== 'start-jump').slice(0, 6)) {
    console.log(`  [${f.kind}] frame=${f.frameIndex} ${String(f.message || f.detail || '').slice(0, 140)}`);
  }
}
