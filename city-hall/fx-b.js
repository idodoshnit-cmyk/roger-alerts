/* the lights: prices, ribbon, last screen */
(function () {
  'use strict';

  var root = document.documentElement, body = document.body, M = Math;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var all = function (s, el) { return [].slice.call((el || document).querySelectorAll(s)); };
  var pr = $('#prices'), rib = $('.rib'), mq = $('#mq'), det = $('#contact'), h2 = $('.h2', det), phone = $('.phone', det);
  function make(tag, cls, host, first) { var e = document.createElement(tag); e.className = cls; e.setAttribute('aria-hidden', 'true'); return host.insertBefore(e, first ? host.firstChild : null); }
  function put(el, name, v) { el.style.setProperty('--fb-' + name, v); }
  function box(el) { return el.getBoundingClientRect(); }
  function later(s, fn) { setTimeout(fn, s * 1000); }
  if (!getComputedStyle(root).getPropertyValue('--fb-out')) return;     /* no fx.css, no lights */

  /* a picture of light, with grain so that no rings show: from a lamp, or out of the dark above */
  function light(c, lamp) {
    var s = document.createElement('canvas'), N = s.width = s.height = 144, g = s.getContext('2d'), im = g.createImageData(N, N), d = im.data, i = 0, from = lamp ? .125 : -.1, x, y;
    for (y = .5; y < N; y++) for (x = .5; x < N; x++) {
      var X = x / N - .5, Y = y / N - from, r = M.hypot(X, Y), u = M.atan2(X, Y) / (lamp ? .72 : .3);
      var a = M.exp(-M.pow(M.abs(u), 2.6)) * (1 + .06 * M.sin(u * 5 + 1) + .05 * M.sin(u * 11)) * M.pow(M.max(0, 1 - r / (1 - from)), 1.5);
      if (lamp) a = a * .062 / (.1 + r) + .16 * M.exp(-r * r / .003) + .8 * M.exp(-r * r / .0002);
      else a *= .55 / (.6 + r) * (1 - M.pow(1 - M.min(1, y / N / .3), 2));
      d[i++] = 201 + 100 * a; d[i++] = 174 + 110 * a; d[i++] = 124 + 130 * a; d[i++] = 255 * a + M.random() * 2 - 1;
    }
    g.putImageData(im, 0, 0); c.width = c.height = 3 * N; g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, 3 * N, 3 * N); return c;
  }
  var lists = all('.pc').map(function (el, k) {  /* on a phone the small diamonds are the lamps */
    return { el: el, cone: light(make('canvas', 'fb-cone', el, true), k && innerWidth < 700), spot: make('i', 'fb-spot', el, true), q: {} };
  });
  var beam = make('div', 'fb-beam', det, true); light(make('canvas', '', beam));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  /* tells the gold dust where a light goes on */
  function shine(el, up, power) { var r = box(el); document.dispatchEvent(new CustomEvent('city-light', { detail: { x: (r.left + r.right) / 2 / innerWidth, y: ((r.top + r.bottom) / 2 - up) / innerHeight, power: power } })); }

  /* the same letters again, each exactly on the real one */
  function letters(el, host, fn) {
    var t = el.firstChild, k = box(el), p = box(host), o = $('.fb-cells', host); if (o) o.remove(); o = make('span', 'fb-cells', host);
    o.style.cssText = 'left:' + (k.left - p.left) + 'px;top:' + (k.top - p.top) + 'px;width:' + k.width + 'px;height:' + k.height + 'px';
    t.data.split('').forEach(function (ch, n) {
      var r = document.createRange(), e = make('span', '', o); r.setStart(t, n); r.setEnd(t, n + 1); r = box(r);
      e.setAttribute('data-c', ch); e.style.left = r.left - k.left + 'px'; e.style.width = r.width + 'px'; put(e, 'n', n); if (fn) fn(e, ch, /\d/.test(ch));
    });
  }

  /* every light goes on once, when it comes onto the screen; those of one queue (q) follow each other, gap ms apart */
  var cues = [], free = 0, q1 = {}, q2 = {};
  function cue(el, q, gap, cls, s, end, fit) { cues.push({ el: el, q: q, gap: gap, cls: cls || 'fb-on', s: s || 1.4, end: end, fit: fit }); }
  function run(el, d, cls, s, end) { put(el, 'd', d + 's'); el.classList.add(cls); later(d + s, function () { el.classList.remove(cls, 'fb-dim'); if (end) end(); }); }
  cue($('.lbl', pr), lists[0].q, 70);
  lists.forEach(function (l) {
    var pp = $('.pp', l.el), b = $('b', pp), own = Object.create(l.q);     /* items never delay a number */
    cue(l.el, l.q, 60, 'fb-lamp', 1.2);
    cue(pp, l.q, 55, 'fb-go', .5 + .04 * b.textContent.length, function () { run(b, 0, 'fb-gleam', .9); shine(b, 0, .35); l.cone.animate({ opacity: [.8, 1, .8] }, 800); }, function () {
      letters(b, pp, function (e, ch, num) { for (var j = num ? 11 : 1; j--;) make('b', '', e, true).setAttribute('data-c', num ? (+ch + j) % 10 : ch); });
    });
    cue($('.pu', l.el), l.q, 55);
    all('.pi span', l.el).forEach(function (s) { cue(s, own, 50, 'fb-bulb', .75); });
  });
  cue(det, q1, 120, 'fb-lamp', 2);
  cue(h2, q1, 500, 'fb-go', 1.6, 0, function () { letters($('.gold', h2), h2); });
  cue(phone, q1, 0, 'fb-go', 1.5, function () {     /* a wave of light from the green sign */
    var sky = make('div', 'fb-sky', body); make('i', '', sky); shine($('.wa'), 0, 1); run(phone, .15, 'fb-gleam', 1.3); later(1.6, function () { sky.remove(); });
  }, function () {                   /* dialled by hand: a rest between the groups */
    var at = 0; letters(phone, phone, function (e, ch, num) { if (!num && ch !== '+') at += .1; put(e, 'n', at); if (num) at += .068; });
  });
  all('.area,.map,.foot').forEach(function (el) { cue(el, q2, 90); });

  /* where everything stands: never looked up while scrolling */
  var part;
  function measure() {
    var Y = scrollY; part = mq.scrollWidth / 4;
    lists.forEach(function (l) {
      var w; l.top = box(l.el).top + Y; l.rows = []; l.now = 0;
      all('h3,.pp,.pu,.pi span', l.el).forEach(function (e) {
        var t = e.offsetTop, h = e.offsetHeight / 2; e.classList.remove('fb-row');
        if (!w || w.t !== t) l.rows.push(w = { t: t, h: h, y: t + h, right: e.offsetLeft + e.offsetWidth, els: [] });
        w.els.push(e); w.left = e.offsetLeft;
      });
      l.rows.forEach(function (w) { w.els.forEach(function (e) { put(e, 'x', e.offsetLeft + (e.offsetWidth - w.left - w.right) / 2); }); });
    });
    cues.forEach(function (c) { var r = box(c.el); c.a = r.top + Y + M.min(56, r.height); c.z = r.bottom + Y; if (c.fit) c.fit(); });
  }

  /* a brighter ribbon shows through a small soft window */
  var copy = make('div', '', make('div', 'fb-win', rib)).appendChild(mq.cloneNode(true)); copy.id = ''; mq.classList.add('fb-run');

  /* the one loop, only while this is on the screen and the menu closed */
  var raf, last = 0, oldY, speed = 0, x = 0, push = 0;
  function wake() { raf = raf || requestAnimationFrame(frame); }
  function frame(t) {
    raf = (pr.fbSee || rib.fbSee || det.fbSee && cues.length) && !root.classList.contains('menu-open') ? requestAnimationFrame(frame) : last = 0; if (!raf) return;
    var y = scrollY, H = innerHeight, dt = M.min(60, t - last) || 1, soft = function (ms) { return 1 - M.exp(-dt / ms); };
    if (last) speed += ((y - oldY) / dt - speed) * soft(60); last = t; oldY = y;

    cues = cues.filter(function (c) {
      if (c.a > y + H || c.z < y + 90) { c.at = 0; return true; }
      c.at = c.at || t; if (M.abs(speed) > 2.4 && t - c.at < 230) return true;     /* flying past: wait */
      var lamp = c.cls === 'fb-lamp', at = M.max(t, c.q.t || 0, lamp && free), d = (at - t) / 1000;
      c.q.t = at + c.gap; run(c.el, d, c.cls, c.s, c.end); if (lamp) { free = at + 90; later(d, function () { shine($('h3,h2', c.el), 60, .8); }); }
    });

    if (pr.fbSee) lists.forEach(function (l) {     /* the row in the middle */
      var best = 0, d = 44; l.rows.forEach(function (r) { var f = M.abs(l.top + r.y - y - H / 2) - r.h; if (f < d) { d = f; best = r; } });
      if (best && best.els.slice(-1)[0].closest('.fb-dim')) best = 0; if (best === l.now) return;
      [l.now, best].forEach(function (r, on) { if (r) r.els.forEach(function (e) { e.classList.toggle('fb-row', on); }); });
      l.now = best; l.spot.classList.toggle('fb-lit', best); if (best) l.spot.style.transform = 'translateY(' + best.y + 'px)';
    });

    if (rib.fbSee) {
      push += (M.tanh(speed / 2) * 1.1 - push) * soft(M.abs(speed) > .1 ? 90 : 420); x = (x + (part / 22000 + push) * dt + part) % part;
      mq.style.transform = copy.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
    }
  }

  document.fonts.ready.then(function () {
    var p = performance.getEntriesByType('paint')[0], late = p && performance.now() - p.startTime > 400; measure();
    cues = cues.filter(function (c) {     /* what one reads already stays lit */
      var r = box(c.el), off = !late || r.top > innerHeight || r.bottom < 0; if (off) c.el.classList.add('fb-dim'); return off;
    });
    new ResizeObserver(measure).observe(body); new MutationObserver(wake).observe(root, { attributes: true });
    [pr, rib, det].forEach(function (el) { new IntersectionObserver(function (e) { el.classList.toggle('fb-see', el.fbSee = e.pop().isIntersecting); wake(); }).observe(el); });
    ['mousemove', 'touchmove', 'touchend'].forEach(function (n) { addEventListener(n, function (e) {     /* follows the finger */
      e = e.touches ? e.touches[0] : e; if (det.fbSee) beam.style.transform = 'rotate(' + (e ? (e.clientX / innerWidth - .5) * -15 : 0).toFixed(1) + 'deg)';
    }, { passive: true }); });
  });
})();
