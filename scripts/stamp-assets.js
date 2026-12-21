// Adds a content hash to every /assets/*.css and /assets/*.js reference in the built HTML pages,
// so browsers fetch the new file as soon as it changes (assets are cached for an hour by vercel.json).
// Run last, after build-langs.js and build-guides.js:  node scripts/stamp-assets.js
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const hash = {};
for (const f of fs.readdirSync(path.join(ROOT, 'assets'))) {
  if (/\.(css|js)$/.test(f)) hash[f] = crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT, 'assets', f))).digest('hex').slice(0, 8);
}
function walk(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}
let n = 0;
for (const file of walk(ROOT, [])) {
  const src = fs.readFileSync(file, 'utf8');
  const out = src.replace(/\/assets\/([\w-]+\.(?:css|js))(?:\?v=[\w]+)?/g, (m, f) => hash[f] ? `/assets/${f}?v=${hash[f]}` : m);
  if (out !== src) { fs.writeFileSync(file, out); n++; }
}
console.log('stamped', n, 'pages');
