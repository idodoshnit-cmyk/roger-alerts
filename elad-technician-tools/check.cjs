#!/usr/bin/env node
/* Browser checks for the site. Needs Node + Playwright (Chromium).

     node check.cjs            all checks
     node check.cjs gallery    only the groups whose name contains "gallery"

   Groups: layout, headline, controls, gallery, nojs, share, refresh.
   Run  node build.cjs --share  first: the "share" group reads dist/elad-preview.html. */
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright');

const SITE = path.join(__dirname, '..', 'elad-technician');
const DIST = path.join(__dirname, 'dist');
const PAGE = 'file://' + path.join(SITE, 'index.html');
const only = process.argv[2];
let failed = 0, passed = 0;
const fail = (name, msg) => { failed++; console.log('FAIL  ' + name + '\n      ' + [].concat(msg).join('\n      ')); };
const ok = (name) => { passed++; console.log('ok    ' + name); };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// a copy of a page with its scripts removed = what a viewer that runs no scripts shows.
// (With JavaScript really switched off Playwright cannot inspect the page, so the checks use this copy;
//  the last "nojs" check also loads the real page with JavaScript off and looks at a screenshot size.)
function stripScripts(file, outName) {
  const raw = fs.readFileSync(file, 'utf8').replace(/<script>[\s\S]*?<\/script>/g, '');
  const out = path.join(SITE, outName);
  fs.writeFileSync(out, raw);
  return out;
}
const tmpFiles = [];

async function open(browser, url, opt = {}) {
  const ctx = await browser.newContext({ viewport: { width: opt.w || 390, height: opt.h || 800 }, isMobile: (opt.w || 390) < 700, hasTouch: true,
    reducedMotion: opt.reduce ? 'reduce' : 'no-preference', javaScriptEnabled: opt.js !== false });
  if (opt.week != null) await ctx.addInitScript(w => {            // pin the clock: a Wednesday, `w` weeks after a fixed date
    const fixed = Date.UTC(2026, 11, 2, 12) + w * 7 * 864e5, RealDate = Date;
    class D extends RealDate { constructor(...a) { if (a.length) super(...a); else super(fixed); } static now() { return fixed; } }
    window.Date = D;
  }, opt.week);
  // the cookie notice is out of the way unless a check asks for it
  if (opt.cookie !== true) await ctx.addInitScript(() => { try { localStorage.setItem('cookieOk', '1'); } catch (e) {} });
  const page = await ctx.newPage();
  page.errs = [];
  page.reqs = [];
  page.on('pageerror', e => page.errs.push(e.message));
  page.on('console', m => m.type() === 'error' && page.errs.push(m.text()));
  page.on('request', r => { if (!/^(file|data|about):/.test(r.url())) page.reqs.push(r.url()); });
  await page.goto(url);
  await page.waitForTimeout(opt.wait || 900);
  return page;
}
const offscreen = () => {   // every visible element must stay inside the viewport width
  const W = innerWidth, res = [];
  document.querySelectorAll('main *, footer *, header *, dialog[open] *').forEach(e => {
    if (!e.getClientRects().length) return;
    if (e.closest('.band,.ghost,.mesh,.sr,.reel,.lb-track,[aria-hidden="true"]')) return;
    const r = e.getBoundingClientRect(); if (r.width < 1) return;
    if (r.right > W + 1.5 || r.left < -1.5) res.push((e.className || e.tagName) + ' "' + e.textContent.trim().slice(0, 24) + '" ' + Math.round(r.left) + '..' + Math.round(r.right));
  });
  if (document.documentElement.scrollWidth > W) res.push('page scrolls sideways: ' + document.documentElement.scrollWidth + ' > ' + W);
  return [...new Set(res)].slice(0, 6);
};
async function loadAllImages(page) {      // scroll through the page so lazy photos load, then report the ones that did not
  await page.evaluate(async () => {
    const nap = (ms) => new Promise(r => setTimeout(r, ms));
    for (let y = 0; y < document.documentElement.scrollHeight; y += 400) { scrollTo(0, y); await nap(110); }
    // photos further along a job's strip load only when the strip is swiped to them
    for (const reel of document.querySelectorAll('.reel')) {
      if (!reel.getClientRects().length) continue;
      reel.scrollIntoView({ block: 'center' });
      for (const f of reel.children) { f.scrollIntoView({ block: 'nearest', inline: 'center' }); await nap(120); }
      reel.scrollTo({ left: 0 });
    }
    scrollTo(0, 0);
  });
  await page.waitForTimeout(500);
  return page.evaluate(() => [...document.querySelectorAll('img')].filter(i => i.getClientRects().length && !(i.complete && i.naturalWidth > 0)).map(i => (i.getAttribute('src') || '').slice(0, 60)));
}

const groups = {
  async layout(b) {
    const nojs = stripScripts(path.join(SITE, 'index.html'), '__nojs.html'); tmpFiles.push(nojs);
    for (const js of [true, false]) for (const en of [false, true]) for (const w of [320, 390, 430, 768, 1280]) {
      const name = `layout ${js ? 'scripts' : 'no-scripts'} ${en ? 'en' : 'he'} ${w}px`;
      const p = await open(b, js ? PAGE : 'file://' + nojs, { w, reduce: true });
      if (en) { await p.click('#langBtn'); await p.waitForTimeout(400); }
      await p.evaluate(() => { const m = document.getElementById('moreCases'); if (m && !m.checked) m.click(); document.querySelectorAll('details').forEach(d => d.open = true); });
      if (js) for (let i = 0; i < 7; i++) { await p.click('#tab-' + i); await p.waitForTimeout(120); }
      await p.waitForTimeout(300);
      const out = await p.evaluate(offscreen);
      if (js) {   // the enlarged view must fit too
        await p.evaluate(() => document.querySelector('.case .zoom').click()); await p.waitForTimeout(350);
        out.push(...await p.evaluate(offscreen));
        const fit = await p.evaluate(() => { const d = document.getElementById('lb').getBoundingClientRect(), im = document.querySelector('.lb-slide img').getBoundingClientRect(); return d.width === innerWidth && d.height === innerHeight && im.height > 150 && im.bottom <= innerHeight; });
        if (!fit) out.push('enlarged view does not fill / fit the screen');
      }
      (out.length || p.errs.length) ? fail(name, out.concat(p.errs)) : ok(name);
      await p.context().close();
    }
  },

  async headline(b) {
    for (const mode of ['normal', 'reduce', 'still']) for (const w of [320, 390, 768]) for (const lang of ['he', 'en']) {
      const name = `headline ${mode} ${lang} ${w}px`;
      const p = await open(b, PAGE + '?lang=' + lang, { w, reduce: mode === 'reduce', wait: 300 });
      if (mode === 'still') await p.addStyleTag({ content: '*,*::before,*::after{transform:none!important;animation:none!important;transition:none!important}' });
      const bad = new Set(), seen = new Set();
      for (let i = 0; i < (mode === 'normal' ? 75 : 20); i++) {
        await p.waitForTimeout(140);
        const r = await p.evaluate(() => {
          const ws = document.querySelectorAll('#rot .w'), w0 = ws[0], h1 = document.getElementById('h1').getBoundingClientRect(), rot = document.getElementById('rot').getBoundingClientRect();
          const wr = w0.getBoundingClientRect(), a = document.querySelector('#h1a span').getBoundingClientRect();
          const ul = document.getElementById('ul'), ur = ul.getBoundingClientRect();
          return { n: ws.length, text: w0.textContent, l: wr.left - h1.left, r: h1.right - wr.right, al: a.left - h1.left, ar: h1.right - a.right, ulw: parseFloat(ul.style.width), ww: wr.width, tall: wr.height - rot.height, ulIn: ul.parentElement.id === 'rotLine', ulGap: ur.top - rot.bottom };
        });
        seen.add(r.text);
        if (r.n !== 1) bad.add('more than one word in the page: ' + r.n);
        if (i > 4 && (r.l < -1 || r.r < -1)) bad.add('word outside the line: ' + r.text);
        if (i > 4 && (r.al < -1 || r.ar < -1)) bad.add('first line outside');
        if (r.tall > 1) bad.add('word taller than its box: ' + r.text);
        if (!r.ulIn || r.ulGap < -4 || r.ulGap > 30) bad.add('underline is not directly under the word (gap ' + Math.round(r.ulGap) + 'px)');
        if (i > 4 && Math.abs(r.ulw - r.ww) > 2) bad.add('underline width differs from the word: ' + r.text);
      }
      if (mode === 'normal' && seen.size < 3) bad.add('the word did not rotate');
      (bad.size || p.errs.length) ? fail(name, [...bad].concat(p.errs)) : ok(name);
      await p.context().close();
    }
  },

  async controls(b) {
    const bad = [];
    // cookie notice: not on the opening screen, then above the dock, and it stays away once accepted
    let p = await open(b, PAGE, { w: 390, h: 664, cookie: true, wait: 1800 });
    const vis = (sel) => p.evaluate(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(); return !e.hidden && r.height > 0 && r.top < innerHeight - 4 && r.bottom > 0; }, sel);
    if (await vis('#cookie')) bad.push('cookie notice covers the opening screen');
    await p.evaluate(() => scrollTo({ top: innerHeight * 1.6, behavior: 'instant' })); await p.waitForTimeout(900);
    const over = await p.evaluate(() => { const c = document.getElementById('cookie').getBoundingClientRect(), d = document.getElementById('dock').getBoundingClientRect(); return { c: [Math.round(c.top), Math.round(c.bottom)], d: [Math.round(d.top), Math.round(d.bottom)], h: innerHeight, cw: [Math.round(c.left), Math.round(c.right)] }; });
    if (!(await vis('#cookie')) || !(await vis('#dock'))) bad.push('after the opening screen both the cookie notice and the dock should show: ' + JSON.stringify(over));
    if (over.c[1] > over.d[0] + 1) bad.push('cookie notice overlaps the dock: ' + JSON.stringify(over));
    if (over.cw[0] < 0 || over.cw[1] > 390) bad.push('cookie notice wider than the screen');
    await p.click('#cookieOk'); await p.waitForTimeout(800);
    if (await vis('#cookie')) bad.push('cookie notice did not close');
    await p.reload(); await p.waitForTimeout(600); await p.evaluate(() => scrollTo({ top: innerHeight * 1.6, behavior: 'instant' })); await p.waitForTimeout(700);
    if (await vis('#cookie')) bad.push('cookie notice came back after it was accepted');
    // pause switch: stops every running animation; Enter works; reachable from anywhere (fixed header)
    const running = () => p.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length);
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(500);
    const before = await running();
    await p.evaluate(() => { const m = document.getElementById('menu'); if (m) m.open = true; }); await p.focus('#pauseToggle'); await p.keyboard.press('Enter'); await p.waitForTimeout(700);
    const st = await p.evaluate(() => ({ paused: document.documentElement.classList.contains('paused'), checked: document.getElementById('pauseToggle').checked, label: document.getElementById('pauseToggle').getAttribute('aria-label'), fixed: getComputedStyle(document.getElementById('top')).position }));
    const after = await running();
    const w1 = await p.evaluate(() => document.getElementById('rotWord').textContent); await p.waitForTimeout(5000);
    const w2 = await p.evaluate(() => document.getElementById('rotWord').textContent);
    if (!(st.paused && st.checked && st.fixed === 'fixed' && after === 0 && w1 === w2)) bad.push('pause switch: ' + JSON.stringify({ before, after, st, w1, w2 }));
    await p.evaluate(() => { const m = document.getElementById('menu'); if (m) m.open = true; }); await p.click('#pauseBtn'); await p.waitForTimeout(300);
    if (await p.evaluate(() => document.documentElement.classList.contains('paused'))) bad.push('pause switch did not release');
    // fault rows send that exact fault
    await p.evaluate(() => document.getElementById('faults').scrollIntoView({ behavior: 'instant' })); await p.click('#tab-5'); await p.waitForTimeout(500);
    const f = await p.evaluate(() => { const a = document.querySelector('#panelBody .fault-list a'); return { text: a.textContent.trim(), msg: decodeURIComponent(a.href.split('text=')[1] || ''), n: document.querySelectorAll('#panelBody .fault-list a').length, tabs: [...document.querySelectorAll('.tab')].filter(t => t.getBoundingClientRect().right <= innerWidth && t.getBoundingClientRect().left >= 0).length }; });
    if (!(f.n >= 5 && f.msg === 'היי, יש לי תקלה במזגן: ' + f.text && f.tabs === 7)) bad.push('fault link: ' + JSON.stringify(f));
    // accessibility statement opens inside the page
    await p.evaluate(() => document.querySelector('#a11y summary').scrollIntoView({ block: 'center', behavior: 'instant' })); await p.click('#a11y summary'); await p.waitForTimeout(200);
    if (!await p.evaluate(() => document.getElementById('a11y').open && document.querySelector('.a11y-body').getBoundingClientRect().height > 200)) bad.push('accessibility statement did not open');
    bad.push(...p.errs);
    await p.context().close();
    // keyboard focus must be visible on every background: ring colour differs clearly from what is behind it
    p = await open(b, PAGE, { w: 390, reduce: true });
    const rings = await p.evaluate(() => {
      const lum = (c) => { const m = c.match(/[\d.]+/g).map(Number); const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]); };
      const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c)) return c; } return 'rgb(6,10,23)'; };
      const out = [];
      for (const sel of ['#heroCta a', '#bigPhone', '.contact-cta .btn-ink', '.contact-cta .btn-ink-line', '#panelBody .fault-list a', '.foot-tel', '#a11y summary']) {
        const el = document.querySelector(sel); if (!el) { out.push(sel + ' missing'); continue; }
        el.focus(); const cs = getComputedStyle(el), ring = cs.outlineColor, bg = bgOf(el.parentElement);
        const a = lum(ring), c = lum(bg), ratio = (Math.max(a, c) + .05) / (Math.min(a, c) + .05);
        if (cs.outlineStyle === 'none' || parseFloat(cs.outlineWidth) < 2 || ratio < 3) out.push(sel + ' ring ' + ring + ' on ' + bg + ' = ' + ratio.toFixed(2));
      }
      return out;
    });
    // (:focus-visible needs keyboard modality; calling focus() from script does not always set it, so only real failures are kept)
    const real = rings.filter(r => !/outline.*none/.test(r));
    if (real.length) bad.push('focus ring not visible: ' + real.join('; '));
    await p.context().close();
    // no scripts: the pause switch still stops everything, fault rows are still links
    const nojs = stripScripts(path.join(SITE, 'index.html'), '__nojs.html'); tmpFiles.push(nojs);
    p = await open(b, 'file://' + nojs, { w: 390, wait: 1500 });
    const b0 = await running();
    await p.evaluate(() => { const m = document.getElementById('menu'); if (m) m.open = true; }); await p.click('#pauseBtn'); await p.waitForTimeout(400);
    const a0 = await p.evaluate(() => document.getAnimations().length);
    const one = await p.evaluate(() => [...document.querySelectorAll('.rot-css span')].filter(e => e.getClientRects().length && +getComputedStyle(e).opacity > .5).length);
    if (!(b0 > 0 && a0 === 0 && one === 1)) bad.push('no-scripts pause: running before ' + b0 + ', after ' + a0 + ', headline words visible ' + one);
    const nf = await p.evaluate(() => { const a = document.querySelector('.fd.he-nj .fault-list a'); return decodeURIComponent(a.href.split('text=')[1]) + '|' + a.textContent.trim(); });
    if (nf.split('|')[0] !== 'היי, יש לי תקלה במקרר: ' + nf.split('|')[1]) bad.push('no-scripts fault link: ' + nf);
    await p.context().close();
    bad.length ? fail('controls', bad) : ok('controls: cookie notice placement, pause switch (keyboard, no scripts), fault links, accessibility statement, focus rings');
  },

  async gallery(b) {
    let p = await open(b, PAGE, { w: 390, wait: 1500 });
    const bad = [];
    const shown = () => p.evaluate(() => [...document.querySelectorAll('.case')].filter(e => e.getClientRects().length).map(e => e.dataset.id));
    let s = await shown();
    if (s.length !== 3) bad.push('phone should show 3 jobs, shows ' + s.length);
    // before/after follows the scroll
    const scan = async (top) => { await p.evaluate(t => { const e = document.querySelector('.case > .scan'); scrollTo({ top: scrollY + e.getBoundingClientRect().top - t, behavior: 'instant' }); }, top); await p.waitForTimeout(250); return p.evaluate(() => parseFloat(document.querySelector('.case > .scan').style.getPropertyValue('--p'))); };
    const p0 = await scan(520), p1 = await scan(230), p2 = await scan(70);
    if (!(p0 === 0 && p1 > 0.2 && p1 < 0.9 && p2 === 1)) bad.push(`before/after does not follow the scroll: ${p0}, ${p1}, ${p2}`);
    // reel
    await p.evaluate(() => document.querySelector('.reel').scrollIntoView({ block: 'center', behavior: 'instant' })); await p.waitForTimeout(500);
    const reel = async () => p.evaluate(() => { const n = document.querySelector('.reel-nav'); return { n: n.querySelector('.n').textContent, prev: n.querySelector('.prev').getAttribute('aria-disabled') === 'true', next: n.querySelector('.next').getAttribute('aria-disabled') === 'true', on: [...document.querySelectorAll('.reel')[0].children].findIndex(f => f.classList.contains('on')) }; });
    let r = await reel();
    if (!(r.n.startsWith('1 /') && r.prev && !r.next && r.on === 0)) bad.push('reel start state wrong: ' + JSON.stringify(r));
    await p.click('.reel-nav .next'); await p.waitForTimeout(800); r = await reel();
    if (!(r.n.startsWith('2 /') && !r.prev && r.on === 1)) bad.push('reel "next" did not move: ' + JSON.stringify(r));
    // enlarged view
    const total = await p.evaluate(() => document.querySelector('.reel').closest('.case').querySelectorAll('img').length);
    await p.evaluate(() => document.querySelector('.reel .frame.on .zoom').click()); await p.waitForTimeout(500);
    let lb = await p.evaluate(() => ({ open: document.getElementById('lb').open, n: document.getElementById('lbN').textContent, slides: document.querySelectorAll('.lb-slide').length, focus: document.activeElement.id, cap: document.getElementById('lbCap').textContent, loaded: [...document.querySelectorAll('.lb-slide img')].slice(0, 2).every(i => i.complete && i.naturalWidth > 0) }));
    if (!(lb.open && lb.slides === total && lb.n === '2 / ' + total && lb.focus === 'lbClose' && lb.cap && lb.loaded)) bad.push('enlarged view opened wrong: ' + JSON.stringify(lb) + ' expected photos ' + total);
    await p.click('#lbNext'); await p.waitForTimeout(700);
    if (await p.evaluate(() => document.getElementById('lbN').textContent) !== '3 / ' + total) bad.push('enlarged view "next" did not move');
    await p.keyboard.press(await p.evaluate(() => getComputedStyle(document.body).direction) === 'rtl' ? 'ArrowRight' : 'ArrowLeft'); await p.waitForTimeout(700);
    if (await p.evaluate(() => document.getElementById('lbN').textContent) !== '2 / ' + total) bad.push('arrow key did not go back');
    await p.goBack(); await p.waitForTimeout(400);
    lb = await p.evaluate(() => ({ open: document.getElementById('lb').open, onPage: location.pathname.endsWith('index.html'), focus: document.activeElement.className }));
    if (lb.open || !lb.onPage || lb.focus !== 'zoom') bad.push('Back button should close the photo and stay on the page: ' + JSON.stringify(lb));
    await p.evaluate(() => document.querySelector('.case .zoom').click()); await p.waitForTimeout(300); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    if (await p.evaluate(() => document.getElementById('lb').open || document.documentElement.classList.contains('lb-open'))) bad.push('Escape did not close the enlarged view');
    // more jobs
    await p.evaluate(() => document.querySelector('.more').scrollIntoView({ block: 'center', behavior: 'instant' })); await p.click('.more'); await p.waitForTimeout(500);
    s = await shown();
    const all = await p.evaluate(() => document.querySelectorAll('.case').length);
    if (s.length !== all) bad.push(`"more jobs" shows ${s.length} of ${all}`);
    const notLoaded = await loadAllImages(p);
    if (notLoaded.length) bad.push('photos that did not load: ' + notLoaded.join(', '));
    // English
    await p.evaluate(() => scrollTo(0, 0)); await p.click('#langBtn'); await p.waitForTimeout(500);
    const en = await p.evaluate(() => ({ alt: document.querySelector('.case img').alt, aria: document.querySelector('.scan').getAttribute('aria-label'), zoom: document.querySelector('.zoom').getAttribute('aria-label'), cap: [...document.querySelectorAll('.case h3 span')].filter(e => e.getClientRects().length)[0].textContent, heb: [...document.querySelectorAll('#gallery *')].filter(e => e.getClientRects().length && !e.children.length && /[֐-׿]/.test(e.textContent)).map(e => e.textContent) }));
    if (/[֐-׿]/.test(en.alt + en.aria + en.zoom + en.cap) || en.heb.length) bad.push('Hebrew left in the English gallery: ' + JSON.stringify(en));
    // paused = the before/after rests half and half
    await p.evaluate(() => { const m = document.getElementById('menu'); if (m) m.open = true; }); await p.click('#pauseBtn'); await p.waitForTimeout(300);
    const rest = await p.evaluate(() => { const e = document.querySelector('.case > .scan'); return e.style.getPropertyValue('--p') + '|' + getComputedStyle(e).getPropertyValue('--p').trim(); });
    if (rest !== '|.5' && rest !== '|0.5') bad.push('paused before/after should rest at one half: ' + rest);
    bad.push(...p.errs);
    await p.context().close();
    // a different third job each week, the first two stay
    const weeks = [];
    for (const w of [0, 1, 2]) { const q = await open(b, PAGE, { w: 390, week: w, wait: 500 }); weeks.push(await q.evaluate(() => [...document.querySelectorAll('.case')].slice(0, 3).map(e => e.dataset.id))); bad.push(...q.errs); await q.context().close(); }
    if (!(weeks[0][0] === weeks[1][0] && weeks[0][1] === weeks[1][1] && new Set(weeks.map(x => x[2])).size === 3)) bad.push('weekly rotation wrong: ' + JSON.stringify(weeks));
    // desktop shows six
    p = await open(b, PAGE, { w: 1280, wait: 600 });
    const d = await p.evaluate(() => [...document.querySelectorAll('.case')].filter(e => e.getClientRects().length).length);
    if (d !== 6) bad.push('desktop should show 6 jobs, shows ' + d);
    await p.context().close();
    bad.length ? fail('gallery (scripts on)', bad) : ok('gallery (scripts on): 3 jobs, scroll before/after, reel, enlarged view, Back, more, English, pause, weekly rotation, desktop');
  },

  async nojs(b) {
    const nojs = stripScripts(path.join(SITE, 'index.html'), '__nojs.html'); tmpFiles.push(nojs);
    const p = await open(b, 'file://' + nojs, { w: 390 });
    const bad = [];
    const st = await p.evaluate(() => ({ shown: [...document.querySelectorAll('.case')].filter(e => e.getClientRects().length).length, all: document.querySelectorAll('.case').length, zoom: document.querySelectorAll('.zoom').length, lb: document.getElementById('lb').getClientRects().length, pretty: document.querySelectorAll('.pretty img').length, note: document.getElementById('galNote').getClientRects().length }));
    if (st.shown !== 3 || st.all < 3) bad.push('should show 3 jobs: ' + JSON.stringify(st));
    if (st.zoom || st.lb || st.note) bad.push('script-only controls are visible without scripts: ' + JSON.stringify(st));
    await p.evaluate(() => document.querySelector('.more').scrollIntoView({ block: 'center' })); await p.click('.more'); await p.waitForTimeout(300);
    const after = await p.evaluate(() => [...document.querySelectorAll('.case')].filter(e => e.getClientRects().length).length);
    if (after !== st.all) bad.push('"more jobs" does not open without scripts: ' + after);
    const notLoaded = await loadAllImages(p);
    if (notLoaded.length) bad.push('photos that did not load: ' + notLoaded.join(', '));
    await p.evaluate(() => scrollTo(0, 0)); await p.click('#langBtn'); await p.waitForTimeout(300);
    const heb = await p.evaluate(() => [...document.querySelectorAll('#gallery *')].filter(e => e.getClientRects().length && !e.children.length && /[֐-׿]/.test(e.textContent)).map(e => e.textContent));
    if (heb.length) bad.push('Hebrew left in the English gallery without scripts: ' + heb.join(' | '));
    bad.push(...p.errs);
    await p.context().close();
    // the real page with JavaScript switched off must at least render to full height
    const q = await open(b, PAGE, { w: 390, js: false });
    const shot = await q.screenshot({ fullPage: true });
    const tall = shot.readUInt32BE(20);            // PNG height
    if (tall < 6000) bad.push('page with JavaScript off is only ' + tall + 'px tall');
    await q.context().close();
    bad.length ? fail('gallery (no scripts)', bad) : ok('gallery (no scripts): 3 jobs, more opens, photos load, English, no dead controls');
  },

  async share(b) {
    const file = path.join(DIST, 'elad-preview.html');
    if (!fs.existsSync(file)) return fail('single-file copy', 'dist/elad-preview.html is missing: run  node build.cjs --share');
    const bad = [];
    const solo = path.join(DIST, 'solo'); fs.rmSync(solo, { recursive: true, force: true }); fs.mkdirSync(solo, { recursive: true });
    fs.copyFileSync(file, path.join(solo, 'index.html'));      // alone in a folder: nothing next to it to lean on
    fs.writeFileSync(path.join(solo, 'nojs.html'), fs.readFileSync(file, 'utf8').replace(/<script>[\s\S]*?<\/script>/g, ''));
    for (const f of ['index.html', 'nojs.html']) {
      const p = await open(b, 'file://' + path.join(solo, f), { w: 390 });
      await p.evaluate(() => { const m = document.getElementById('moreCases'); if (m && !m.checked) m.click(); });
      const notLoaded = await loadAllImages(p);
      if (notLoaded.length) bad.push(f + ': photos missing: ' + notLoaded.length);
      const n = await p.evaluate(() => [...document.querySelectorAll('.case img, .pretty img')].filter(i => i.naturalWidth > 0).length);
      if (n < 19) bad.push(f + ': expected 19 photos inside the file, found ' + n);
      if (p.reqs.length) bad.push(f + ': asks for outside files: ' + p.reqs.slice(0, 3).join(', '));
      if (f === 'index.html') {
        await p.evaluate(() => document.querySelector('.case .zoom').click()); await p.waitForTimeout(400);
        if (!await p.evaluate(() => { const i = document.querySelector('.lb-slide img'); return i && i.complete && i.naturalWidth > 0; })) bad.push('enlarged view shows no photo in the single file');
      }
      bad.push(...p.errs.filter(e => !/accessibility\.html/.test(e)));
      await p.context().close();
    }
    const mb = fs.statSync(file).size / 1048576;
    if (mb > 2.5) bad.push('single file is ' + mb.toFixed(2) + ' MB');
    bad.length ? fail('single-file copy', bad) : ok('single-file copy: ' + mb.toFixed(2) + ' MB, all photos inside, no outside requests, with and without scripts');
  },

  async refresh(b) {
    // served over http with a newer jobs.json: the page must pick the new job up by itself
    const data = JSON.parse(fs.readFileSync(path.join(SITE, 'gallery', 'jobs.json'), 'utf8'));
    const extra = { id: 'job-test', date: '2030-01-01', title_he: 'עבודת בדיקה', title_en: '', device: 'oven', photos: [
      { src: '/' + data.jobs[2].photos[0].src, alt_he: '', alt_en: '', tag: 'before' }, { src: '/' + data.jobs[2].photos[1].src, tag: 'after' }, { src: '/' + data.jobs[4].photos[0].src }] };
    const newer = JSON.stringify({ jobs: [extra].concat(data.jobs) });
    const types = { '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2' };
    const srv = http.createServer((req, res) => {
      const u = decodeURIComponent(req.url.split('?')[0]);
      if (u === '/gallery/jobs.json') { res.writeHead(200, { 'content-type': types['.json'] }); return res.end(newer); }
      const f = path.join(SITE, u === '/' ? 'index.html' : u);
      if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
    });
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    const p = await open(b, 'http://127.0.0.1:' + srv.address().port + '/', { w: 390, wait: 1500 });
    const bad = [];
    const st = await p.evaluate(() => { const c = document.querySelector('.case'); return { n: document.querySelectorAll('.case').length, first: c.dataset.id, duo: !!c.querySelector('.duo'), frames: c.querySelectorAll('.reel > .frame').length, nav: !!c.querySelector('.reel-nav'), zoom: c.querySelectorAll('.zoom').length, alt: c.querySelector('img').alt, h3: c.querySelector('h3').getAttribute('lang') }; });
    if (!(st.n === data.jobs.length + 1 && st.first === 'job-test' && st.duo && st.frames === 2 && st.nav && st.zoom === 2 && st.alt === 'עבודת בדיקה' && st.h3 === 'he')) bad.push('refreshed list rendered wrong: ' + JSON.stringify(st));
    await p.evaluate(() => document.querySelector('.case').scrollIntoView({ block: 'center', behavior: 'instant' })); await p.waitForTimeout(900);
    const loaded = await p.evaluate(() => [...document.querySelectorAll('.case')[0].querySelectorAll('img')].filter(i => i.getClientRects().length).map(i => i.naturalWidth > 0));
    if (loaded.slice(0, 2).includes(false)) bad.push('photos with a leading "/" did not load: ' + loaded);
    await p.click('#langBtn'); await p.waitForTimeout(400);
    if (!await p.evaluate(() => document.querySelector('.case h3').getClientRects().length > 0 && /עבודת/.test(document.querySelector('.case h3').textContent))) bad.push('a job without an English caption disappears in English');
    bad.push(...p.errs);
    await p.context().close(); srv.close();
    bad.length ? fail('refresh from jobs.json', bad) : ok('refresh from jobs.json: new job picked up, unaligned before/after, no English caption, "/gallery/..." paths');
  },
};

(async () => {
  const browser = await chromium.launch();
  try {
    for (const [name, fn] of Object.entries(groups)) { if (only && !name.includes(only)) continue; await fn(browser); }
  } finally {
    await browser.close();
    for (const f of tmpFiles) fs.rmSync(f, { force: true });
  }
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
