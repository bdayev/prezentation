// Scans presentations/*.html and writes presentations.json
// Run: node scripts/build-manifest.js
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const root = path.join(__dirname, '..');
const dir = path.join(root, 'presentations');
fs.mkdirSync(dir, { recursive: true });

function titleOf(file) {
  const head = fs.readFileSync(path.join(dir, file), 'utf8').slice(0, 8192);
  const m = head.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return m && m[1].trim() ? m[1].trim() : file.replace(/\.html?$/i, '').replace(/[-_]+/g, ' ');
}

function addedOf(file) {
  try {
    const t = execSync(`git log --diff-filter=A --format=%ct -- "presentations/${file}"`, { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] })
      .toString().trim().split('\n').pop();
    if (t) return Number(t) * 1000;
  } catch {}
  return fs.statSync(path.join(dir, file)).mtimeMs;
}

const list = fs.readdirSync(dir)
  .filter(f => /\.html?$/i.test(f))
  .map(f => ({ file: f, title: titleOf(f), added: Math.round(addedOf(f)) }))
  .sort((a, b) => b.added - a.added);

fs.writeFileSync(path.join(root, 'presentations.json'), JSON.stringify(list, null, 2) + '\n');
console.log(`presentations.json: ${list.length} presentation(s)`);

fs.writeFileSync(path.join(root, 'presentations.js'), 'window.PRESENTATIONS = ' + JSON.stringify(list, null, 2) + ';\n');
