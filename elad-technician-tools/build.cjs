#!/usr/bin/env node
/* Writes the job cards into ../elad-technician/index.html and makes the single-file copy for sharing.

     node build.cjs                 rebuild index.html from gallery/jobs.json
     node build.cjs --share [file]  also write one self-contained file (photos inside it) that can be sent
                                    on WhatsApp and opened on its own. Default: dist/elad-preview.html

   Why: the page works with scripts off (for example inside WhatsApp's file preview), so the cards have to be
   real HTML in the file. They are produced by the page's own renderJobs() function, taken from index.html,
   so the static copy and the live page can never drift apart. No dependencies, Node only. */
const fs = require('fs');
const path = require('path');

const SITE = path.join(__dirname, '..', 'elad-technician');
const PAGE = path.join(SITE, 'index.html');

function between(text, a, b) {
  const i = text.indexOf(a), j = text.indexOf(b, i + a.length);
  if (i < 0 || j < 0) throw new Error('marker not found: ' + a + ' ... ' + b);
  return [i + a.length, j];
}
function replaceBetween(text, a, b, value) {
  const [i, j] = between(text, a, b);
  return text.slice(0, i) + value + text.slice(j);
}

let html = fs.readFileSync(PAGE, 'utf8');
const data = JSON.parse(fs.readFileSync(path.join(SITE, 'gallery', 'jobs.json'), 'utf8'));
if (!data || !Array.isArray(data.jobs)) throw new Error('gallery/jobs.json must look like { "jobs": [ ... ] }');

// every photo named in the list must exist
const missing = [];
for (const j of data.jobs) for (const p of j.photos || []) for (const k of ['src', 'thumb']) {
  if (p[k] && !fs.existsSync(path.join(SITE, String(p[k]).replace(/^\//, '')))) missing.push(p[k]);
}
if (missing.length) throw new Error('photos listed in jobs.json but not found:\n  ' + missing.join('\n  '));

// the page's own renderer
const [ri, rj] = between(html, '/*JOBS-RENDER:START*/', '/*JOBS-RENDER:END*/');
const renderJobs = new Function(html.slice(ri, rj) + '\nreturn renderJobs;')();
const cards = renderJobs(data.jobs);

html = replaceBetween(html, '<!--JOBS:START-->', '<!--JOBS:END-->', '\n' + cards + '\n');
// "<" is escaped so the JSON can never close the script element early
html = replaceBetween(html, '<script type="application/json" id="jobsData">', '</script>',
  JSON.stringify({ jobs: data.jobs }).replace(/</g, '\\u003c'));
// the "years in the trade" number is counted by the script; this keeps the scripts-off copy right as years pass
html = html.replace(/(<div class="num" id="years">)\d+(<\/div>)/, '$1' + (new Date().getFullYear() - 2000) + '$2');
fs.writeFileSync(PAGE, html);
const n =(cards.match(/<li class="case/g) || []).length;
console.log('index.html: ' + n + ' job cards, ' + (cards.match(/<img /g) || []).length + ' photos');

const si = process.argv.indexOf('--share');
if (si >= 0) {
  const out = process.argv[si + 1] && !process.argv[si + 1].startsWith('--') ? path.resolve(process.argv[si + 1]) : path.join(__dirname, 'dist', 'elad-preview.html');
  // one file: every gallery photo goes inside it (the small version)
  const cache = {};
  const uri = (ref) => {
    let f = ref.replace(/^\//, '');
    const small = f.replace(/\.webp$/, '-640.webp');
    if (!/-640\.webp$/.test(f) && fs.existsSync(path.join(SITE, small))) f = small;
    if (!cache[f]) cache[f] = 'data:image/webp;base64,' + fs.readFileSync(path.join(SITE, f)).toString('base64');
    return cache[f];
  };
  let one = html
    .replace(/ srcset="[^"]*" sizes="[^"]*"/g, '')
    .replace(/ data-full="[^"]*"/g, '')
    .replace(/(src=")(\/?gallery\/[^"]+\.webp)(")/g, (m, a, ref, c) => a + uri(ref) + c);
  // the list is not embedded twice: the cards already carry everything the viewer needs
  one = replaceBetween(one, '<script type="application/json" id="jobsData">', '</script>', '{"jobs":[]}');
  // the shared file never reaches for gallery/jobs.json, even if someone uploads it somewhere
  one = one.replace('if(!/^https?:$/.test(location.protocol) || !window.fetch) return;', 'return;');
  if (/(src|href)="\/?gallery\//.test(one)) throw new Error('a gallery reference was left in the single-file copy');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, one);
  // a copy that is kept in the repository: the public preview link loads it from GitHub
  fs.mkdirSync(path.join(__dirname, 'share'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, 'share', 'elad-preview.html'), one);
  console.log('single file: ' + out + '  ' + (fs.statSync(out).size / 1048576).toFixed(2) + ' MB, ' + Object.keys(cache).length + ' photos inside');
}
