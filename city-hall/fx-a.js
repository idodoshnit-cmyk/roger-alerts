/* the name goes into the header, a gleam on the gold, dust in the light */
(function () {
  'use strict';
  var d = document, root = d.documentElement, cl = root.classList, $ = function (s, el) { return (el || d).querySelector(s); };
  addEventListener('pagehide', function () { try { sessionStorage.setItem('fa-y', scrollY); } catch (e) {} });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var hero = $('.hero'), film = $('.fa-film'), night = $('.fa-night'), name = $('.fa-name'), logo = $('.logo'), cv = $('.fa-dust');
  if (!hero || !film || !name || !logo || !cv || getComputedStyle(name).position !== 'relative') return;      /* fx.css is not there */
  var W = 0, H = 0, tall = 0, way = 0, at, fly, y = -1, raf = 0;
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; }, soft = function (v) { v = clamp(v); return v * v * (3 - 2 * v); };
  function light(x, y, p) { d.dispatchEvent(new CustomEvent('city-light', { detail: { x: x, y: y, power: p } })); }

  /* --- scrolling away: the film sinks, both words fly into the logo --- */
  var halo = d.createElement('i'), h1 = $('.fa-name > h1'), words = [1, 2, 3].map(function (n) {     /* the name, the second word, its lines */
    var c = d.createElement('div'); c.className = 'h1 serif fa-w fa-w' + n; c.setAttribute('aria-hidden', 'true'); c.innerHTML = h1.innerHTML; return name.appendChild(c);
  });
  halo.className = 'fa-halo'; logo.parentNode.insertBefore(halo, logo);
  function mid(t, i, n) {                               /* middle and width of some letters */
    var r = d.createRange(), q; r.setStart(t, i); r.setEnd(t, i + n); q = r.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2, w: q.width };
  }
  function measure() {
    var box = name.getBoundingClientRect(), g = [$('.gold', h1).firstChild, $('.h1-s', h1).childNodes[1]], n = g[0].length, s = scrollY;
    W = root.clientWidth; H = innerHeight; tall = hero.offsetHeight;
    var to = [mid(logo.firstChild, 0, n), mid(logo.firstChild, n + 1, g[1].length)];
    fly = words.map(function (w, i) {
      i = i ? 1 : 0; var a = mid(g[i], 0, g[i].length), b = to[i]; w.style.transformOrigin = (a.x - box.left) + 'px ' + (a.y - box.top) + 'px';
      return { x: b.x - a.x, up: a.y + s - b.y, k: b.w / a.w };
    });
    way = Math.min(Math.max(fly[0].up, 150), 420); at = { x: to[0].x / W, y: to[0].y / H }; y = -1; place();
  }
  function place() {
    var s = Math.max(0, scrollY), was = y; if (s === y || !fly) return; y = s;
    var p = s / way, away = s > tall, e = soft(p), side = soft(p * 1.5), rise = soft((p - .4) / .6);
    cl.toggle('fa-fly', s > 0); cl.toggle('fa-away', away);
    if (away && was > tall) return;
    film.style.transform = 'translate3d(0,' + (Math.min(s, tall) * .24).toFixed(1) + 'px,0)';
    night.style.opacity = Math.min(.86, s / tall * 1.2).toFixed(3);
    fly.forEach(function (f, i) {                       /* the page itself carries them up */
      var up = i ? rise : e; words[i].style.transform = 'translate3d(' + (f.x * (i ? side : e)).toFixed(2) + 'px,' + ((way - f.up) * up + Math.max(0, s - way)).toFixed(2) + 'px,0) scale(' + (1 + (f.k - 1) * e).toFixed(4) + ')';
      words[i].style.opacity = !s ? 0 : i > 1 ? 1 - soft(p / .3) : 1 - clamp((p - 1.03) / .04);
    });
    logo.style.opacity = !s ? '' : p < .5 ? 1 - soft((p - .04) / .3) : clamp((p - 1) / .03);
    halo.style.opacity = (p < 1 ? soft((p - .78) / .22) : 1 - soft((p - 1) / .7)).toFixed(3);
    if (was >= 0 && was < way && s >= way) light(at.x, at.y, .6);
  }

  /* --- the gleam: every six seconds, while the name can be seen --- */
  var gl = d.createElement('div'); gl.className = 'fa-gleam h1 serif'; gl.setAttribute('aria-hidden', 'true');
  gl.innerHTML = '<span class="gold">' + $('.gold', h1).textContent + '</span>'; name.appendChild(gl);
  setInterval(function () {
    if (d.hidden || cl.contains('fa-on') || cl.contains('menu-open') || y > 60 || !gl.animate) return;
    gl.firstChild.animate({ backgroundPosition: ['0% 0', '100% 0'] }, { duration: 2100, easing: 'cubic-bezier(.45,.05,.4,1)' });
  }, 6000);

  /* --- dust, not on weak devices --- */
  var dusty = (navigator.hardwareConcurrency || 8) > 3 || /iP(hone|ad)/.test(navigator.userAgent), cx = dusty && cv.getContext('2d'), specks = [], pics, slow = 0, last = 0, beam = 0, slit = cl.contains('fa-on') ? 1 : 0, q = 1;
  function dot(rgb, disc) {                             /* a grain, or one out of focus */
    var c = d.createElement('canvas'), g = c.getContext('2d'), f; c.width = c.height = 48; f = g.createRadialGradient(24, 24, 0, 24, 24, 24);
    (disc ? [[0, .5], [.6, .62], [.8, .46], [1, 0]] : [[0, 1], [.2, .95], [.36, .42], [.6, .13], [1, 0]]).forEach(function (s) { f.addColorStop(s[0], 'rgba(' + rgb + ',' + s[1] + ')'); });
    g.fillStyle = f; g.fillRect(0, 0, 48, 48); return c;
  }
  function size() {
    if (!cx) return; var w = cv.clientWidth, h = cv.clientHeight; if (!w || (w === cv.fw && Math.abs(h - cv.fh) < 90)) return;
    q = Math.min(1.5, devicePixelRatio || 1, Math.sqrt(13e5 / (w * h))); cv.width = Math.round(w * q); cv.height = Math.round(h * q);
    var n = Math.max(40, Math.min(45, Math.round(w * h / 9000))), R = Math.random;
    if (!cv.fw) for (var i = 0; i < n; i++) {
      var near = i % 7 === 0, z = near ? .8 + R() * .2 : Math.pow(R(), 1.5) * .7;
      specks.push({ x: R(), y: R(), z: z, r: near ? 8 + R() * 9 : 3.6 + z * 5.4, a: near ? .16 + R() * .14 : .62 + R() * .38, f: R() * 6.3, w: .5 + R() * 1.5, c: near ? 3 : i % 3, vx: 0, vy: 0, g: 0, u: R() * 6.3 });
    }
    cv.fw = w; cv.fh = h;
  }
  function draw(t, dt) {
    var w = cv.fw, h = cv.fh, s = Math.max(0, scrollY), ds, i, o, shut = cl.contains('fa-on') && !cl.contains('fa-go');
    ds = (s - slow) * (1 - Math.pow(.0025, dt)); slow += ds; if (Math.abs(ds) > h) ds = 0;            /* it follows a little late */
    beam += dt; slit += ((shut ? 1 : 0) - slit) * Math.min(1, dt * 3);
    var an = .67 + Math.sin(beam * .12) * .05, nx = Math.cos(an), ny = -Math.sin(an), wide = Math.min(w, h) * .46, calm = .55 + .45 * clamp(1 - s / tall), low = clamp(s / tall * 1.6 - .4);
    cx.setTransform(q, 0, 0, q, 0, 0); cx.clearRect(0, 0, w, h);
    for (i = 0; i < specks.length; i++) {
      o = specks[i]; o.u += dt * (.2 + o.z * .25);
      var k = Math.pow(.18, dt); o.vx *= k; o.vy *= k; o.g *= Math.pow(.3, dt);
      o.x += ((Math.sin(o.u) * 7 + Math.sin(o.u * 2.3 + o.f) * 4) * (.4 + o.z) + o.vx) * dt / w;
      o.y += ((Math.cos(o.u * .8 + o.f) * 5 - 3.5) * (.4 + o.z) + o.vy) * dt / h - ds * (.1 + o.z * .4) / h;
      o.x -= Math.floor((o.x + .03) / 1.06) * 1.06; o.y -= Math.floor((o.y + .03) / 1.06) * 1.06;
      var X = o.x * w, Y = o.y * h, e = ((X - w * .42) * nx + (Y - h * .4) * ny) / wide, b = Math.exp(-e * e), m = (X - w / 2) / (w * .17), c = (X - w / 2) / (w * .36), hush = 1 - low * .8 * Math.exp(-c * c * c * c);      /* a grain beside a letter would look like a dot of the letter */
      b = b * (1 - slit) + Math.exp(-m * m) * slit;
      var tw = .5 + .5 * Math.sin(o.f + t * .001 * o.w * 2), al = o.a * (.14 - .13 * slit + .86 * b) * (.38 + .62 * tw * tw) * calm * hush + o.g * (o.c === 3 ? .3 : .9) * (.35 + .65 * hush);
      if (o.c === 3) al *= 1 - low; if (al < .015) continue;
      cx.globalAlpha = al > 1 ? 1 : al; var r = o.r * (1 + o.g * .5); cx.drawImage(pics[o.c], X - r, Y - r, r * 2, r * 2);
    }
  }
  d.addEventListener('city-light', function (ev) {      /* a light goes on: the grains near it shine, and drift away */
    if (!specks.length) return; var e = ev.detail || {}, p = e.power == null ? 1 : e.power, w = cv.fw, h = cv.fh, R = Math.max(w, h) * (.2 + .24 * p);
    specks.forEach(function (o) {
      var dx = o.x * w - e.x * w, dy = o.y * h - e.y * h, l = Math.sqrt(dx * dx + dy * dy) || 1, f = p * Math.exp(-l * l / (R * R));
      o.g = Math.min(1, o.g + f); o.vx += dx / l * f * (110 + 190 * o.z); o.vy += dy / l * f * (70 + 120 * o.z);
    });
    if (p >= 1) cl.add('fa-lite');                      /* the doors are open: under the letters */
  });

  /* --- one loop: every frame while the page moves, else 30 times a second --- */
  var run = false, nap = 0;
  function ask() { if (!raf) raf = requestAnimationFrame(tick); }
  function tick(t) {
    raf = 0; place(); if (!cx || !run) return;
    if (t - last > 28) { draw(t, Math.min(.05, (t - last) / 1000)); last = t; }
    clearTimeout(nap); nap = setTimeout(ask, 26);
  }
  function sync() { run = !d.hidden && !cl.contains('menu-open'); if (run) ask(); else clearTimeout(nap); }
  addEventListener('scroll', ask, { passive: true });
  if (cx) { cl.add('fa-dusty'); pics = [dot('255,246,224'), dot('242,217,166'), dot('255,236,196'), dot('242,217,166', true)]; size(); slow = scrollY; }
  measure(); sync(); d.addEventListener('visibilitychange', sync); addEventListener('pageshow', sync);
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['class'] });
  var wait = 0; addEventListener('resize', function () { clearTimeout(wait); wait = setTimeout(function () { size(); if (root.clientWidth !== W || Math.abs(innerHeight - H) > 90) measure(); }, 160); });
  if (d.fonts) d.fonts.ready.then(measure);
})();
