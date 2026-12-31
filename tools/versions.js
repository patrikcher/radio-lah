// Browsers keep old copies of our files for a while, and mixing old and new ones can break a page.
// Each page therefore links to its files with a fingerprint of their contents.
//   node tools/versions.js          update the links (run after editing docs/*.js or *.css)
//   node tools/versions.js --check  fail if a link is out of date
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const docs = path.join(__dirname, '..', 'docs');
let stale = false;
for (const page of fs.readdirSync(docs).filter(f => f.endsWith('.html'))) {
  const file = path.join(docs, page), before = fs.readFileSync(file, 'utf8');
  const after = before.replace(/(src|href)="([\w-]+\.(?:js|css))(?:\?v=\w+)?"/g, (m, attr, name) =>
    `${attr}="${name}?v=${crypto.createHash('sha256').update(fs.readFileSync(path.join(docs, name))).digest('hex').slice(0, 8)}"`);
  if (after === before) continue;
  if (process.argv.includes('--check')) { stale = true; console.log('FAIL ' + page + ' links to an old version. Run: node tools/versions.js'); }
  else { fs.writeFileSync(file, after); console.log('updated ' + page); }
}
if (!stale) console.log('ok   file versions are current');
process.exit(stale ? 1 : 0);
