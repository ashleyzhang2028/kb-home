const fs = require('fs');
const raw = fs.readFileSync('.impeccable/review/motion/theme-toggle-normal/report.json', 'utf8');
const r = JSON.parse(raw);
// Find the theme toggle button in each frame's element tree and report its label + geometry
const toLight = '\u5207\u6362\u5230\u6d45\u8272\u4e3b\u9898';
const toDark = '\u5207\u6362\u5230\u6df1\u8272\u4e3b\u9898';
for (const f of r.frames) {
  let found = null;
  const walk = (el) => {
    if (found) return;
    const c = el.content || '';
    if (c === toLight || c === toDark) { found = { label: c === toLight ? 'toLight' : 'toDark', box: el.box }; return; }
    for (const ch of el.children || []) walk(ch);
  };
  for (const root of f.elements || []) walk(root);
  // also check html/body background if present
  console.log(`frame #${f.index} phase=${f.phase} t=${Math.round(f.timeMs)} themeBtn=${found ? found.label + ' y=' + Math.round(found.box[1]) : 'NOT-IN-TREE'}`);
}
