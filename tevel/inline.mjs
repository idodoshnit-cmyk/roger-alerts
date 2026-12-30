/* Puts the styles and the code inside index.html, so that the page needs one file to work and the
   clip can start without waiting for others. Run on a copy, just before publishing:
   node inline.mjs <folder with index.html and assets/> */
import { readFileSync, writeFileSync } from 'node:fs';
const dir = (process.argv[2] || '.').replace(/\/$/, '') + '/';
const read = (f) => readFileSync(dir + f, 'utf8');
let page = read('index.html');
const swap = (pattern, text) => {
  if ((page.match(new RegExp(pattern, 'g')) || []).length !== 1) throw new Error('expected once: ' + pattern);
  page = page.replace(new RegExp(pattern), () => text);
};
const css = read('assets/css/style.css').replaceAll('../fonts/', 'assets/fonts/');
swap('<link rel="stylesheet" href="assets/css/style\\.css[^"]*">', '<style>\n' + css + '</style>');
for (const f of ['main', 'fx']) {
  const code = read(`assets/js/${f}.js`);
  if (/<\/script/i.test(code)) throw new Error('closing script tag inside ' + f);
  swap(`<script src="assets/js/${f}\\.js[^"]*" defer></script>`, '<script>\n' + code + '</script>');
}
writeFileSync(dir + 'index.html', page);
console.log('one page,', Buffer.byteLength(page), 'bytes');
