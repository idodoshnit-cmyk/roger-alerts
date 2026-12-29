/* סיטי הול */
(function () {
  'use strict';

  var root = document.documentElement;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var all = function (s, el) { return [].slice.call((el || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var watch = function (el, fn, opt) {
    if (!('IntersectionObserver' in window)) { fn(true, 1); return; }
    var see = function (e) { e = e[e.length - 1]; fn(e.isIntersecting, e.intersectionRatio); }, io;
    try { io = new IntersectionObserver(see, opt && opt.rootMargin ? { rootMargin: opt.rootMargin, root: document } : opt); }   /* inside another site's frame a margin counts only with a named root */
    catch (e) { io = new IntersectionObserver(see, opt); }
    io.observe(el);
  };
  $('#year').textContent = Math.max(2026, new Date().getFullYear());

  /* ---------- header ---------- */
  var hdr = $('#hdr');
  function bar() { hdr.classList.toggle('solid', (window.scrollY || 0) > 40); }
  addEventListener('scroll', bar, { passive: true }); bar();

  /* ---------- menu ---------- */
  var menu = $('#menu'), menuBtn = $('#menu-btn'), menuFns = [];
  function setMenu(open) {
    if (open === !menu.hidden) return;
    var inside = menu.contains(document.activeElement), w = root.clientWidth;
    menu.hidden = !open; root.classList.toggle('menu-open', open);
    hdr.style.right = open ? root.clientWidth - w + 'px' : '';                 /* the scrollbar goes away: the header stays where it was */
    menuBtn.setAttribute('aria-expanded', open); menuBtn.setAttribute('aria-label', open ? 'סגירת התפריט' : 'תפריט');
    $('.hide-m', menuBtn).textContent = open ? 'סגירה' : 'תפריט';
    all('main, footer').forEach(function (el) { el.inert = open; });
    if (!open && inside) menuBtn.focus({ preventScroll: true });
    menuFns.forEach(function (f) { f(); });
  }
  menuBtn.addEventListener('click', function () { setMenu(menu.hidden); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  all('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var to = document.getElementById(a.getAttribute('href').slice(1)); if (!to) return;
      e.preventDefault(); setMenu(false); to.tabIndex = -1; to.focus({ preventScroll: true });
      requestAnimationFrame(function () { to.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); });
    });
  });

  /* ---------- opening pictures: they start changing once all of them are here ---------- */
  var hero = $('.hero'), left = all('.hs img').map(function (im) { return im.decode ? im.decode().catch(function () {}) : 0; });
  Promise.all(left).then(function () { root.classList.add('hero-go'); });
  watch(hero, function (on) { root.classList.toggle('hero-off', !on); });

  /* ---------- things that come in while scrolling ---------- */
  all('.rv').forEach(function (el) { watch(el, function (on) { if (on) el.classList.add('in'); }, { rootMargin: '0px 0px -8% 0px' }); });
  all('.evt').forEach(function (el) { watch(el, function (on) { el.classList.toggle('act', on); }, { rootMargin: '-42% 0px -58% 0px' }); });

  /* the moving strip: enough copies for any screen */
  var mq = $('#mq'), one = mq.innerHTML; mq.innerHTML = one + one + one + one;

  /* ---------- row of pictures: moves by itself, and by hand ---------- */
  (function () {
    var sl = $('#sl'), track = $('.track', sl), n = track.children.length, x = 0, raf = 0, timer = 0, seen = false, down = null, keys = false;
    all('.card', track).forEach(function (c) { c = c.cloneNode(true); c.setAttribute('aria-hidden', 'true'); $('img', c).alt = ''; track.appendChild(c); });
    function step() { var c = track.children; return Math.abs(c[1].getBoundingClientRect().left - c[0].getBoundingClientRect().left); }
    function put() { x = ((x % n) + n) % n; track.style.transform = 'translate3d(' + (x * step()).toFixed(2) + 'px,0,0)'; }
    function stop() { cancelAnimationFrame(raf); raf = 0; clearTimeout(timer); }
    function glide(to, ms, ease) {
      stop(); var a = x, t0 = 0;
      raf = requestAnimationFrame(function f(t) {
        if (!t0) t0 = t; var p = Math.min(1, (t - t0) / ms), v = a + (to - a) * ease(p);
        var keep = v; x = v; put(); if (p < 1) { x = keep; raf = requestAnimationFrame(f); } else { raf = 0; rest(2000); }
      });
    }
    var soft = function (p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(2 - 2 * p, 3) / 2; }, out = function (p) { return 1 - Math.pow(1 - p, 3); };
    function rest(ms) { clearTimeout(timer); if (seen && !calm && !keys) timer = setTimeout(function () { if (!down) glide(Math.round(x) + 1, 1100, soft); }, ms); }
    sl.addEventListener('pointerdown', function (e) {
      if (e.button) return; stop(); down = { id: e.pointerId, x: e.clientX, y: e.clientY, from: x, step: step(), last: e.clientX, t: e.timeStamp, v: 0 };
    });
    sl.addEventListener('pointermove', function (e) {
      if (!down || e.pointerId !== down.id) return;
      if (e.pointerType === 'mouse' && !e.buttons) { up(e); return; }
      var dx = e.clientX - down.x, dt = e.timeStamp - down.t;
      if (!down.held && Math.abs(dx) > 5 && Math.abs(dx) > Math.abs(e.clientY - down.y)) { down.held = true; sl.classList.add('drag'); try { sl.setPointerCapture(e.pointerId); } catch (err) { /* gone */ } }
      if (dt > 0) { down.v = .7 * (e.clientX - down.last) / dt + .3 * down.v; down.last = e.clientX; down.t = e.timeStamp; }
      if (down.held) { x = down.from + dx / down.step; put(); }
    });
    function up(e) {
      if (!down || e.pointerId !== down.id) return;
      var d = down, v = e.type === 'pointerup' && e.timeStamp - d.t < 90 ? d.v : 0; down = null; sl.classList.remove('drag');
      if (!d.held) { glide(Math.round(x), 300, out); return; }
      var far = Math.round(x + v * 170 / d.step), to = v > .25 ? Math.max(Math.ceil(x), far) : v < -.25 ? Math.min(Math.floor(x), far) : Math.round(x);
      glide(Math.max(Math.floor(x) - 1, Math.min(Math.ceil(x) + 1, to)), 620, out);
    }
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    sl.addEventListener('scroll', function () { sl.scrollLeft = 0; });            /* only the track moves, never the box */
    var turned = -600, last = -600, size = 0;
    sl.addEventListener('wheel', function (e) {                                    /* two fingers sideways on a laptop: one picture */
      var d = Math.abs(e.deltaX); if (d <= Math.abs(e.deltaY)) return; e.preventDefault();
      var tail = e.timeStamp - last < 150 && d <= size + 2; last = e.timeStamp; size = d;   /* the swipe is running out, it is not a new one */
      if (tail || d < 8 || e.timeStamp - turned < 600) return;
      turned = e.timeStamp; glide(Math.round(x) + (e.deltaX < 0 ? 1 : -1), 620, out);
    }, { passive: false });
    watch(sl, function (on) { if (on) all('img', track).forEach(function (i) { i.loading = 'eager'; }); }, { rootMargin: '800px 0px' });   /* ready before they slide in */
    sl.tabIndex = 0; sl.setAttribute('role', 'group'); sl.setAttribute('aria-label', 'תמונות');
    sl.addEventListener('keydown', function (e) {                                  /* arrow keys; while they are used the row waits */
      var to = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0; if (!to) return;
      e.preventDefault(); keys = true; glide(Math.round(x) + to, calm ? 1 : 620, out);
    });
    sl.addEventListener('blur', function () { if (keys) { keys = false; rest(1600); } });
    addEventListener('resize', put);
    watch(sl, function (on) { seen = on; if (on) { if (!raf) rest(1600); } else if (!down) { stop(); x = Math.round(x); put(); } }, { threshold: .25 });
  })();

  /* ---------- the two clips ----------
     A muted <video> runs by itself while it is on the screen; the button gives it sound and takes it away.
     Where a <video> may not run by itself (battery saver, some in-app viewers) the same file is decoded
     frame by frame onto a canvas, and the sound comes from a plain <audio>. */
  var iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var canFrames = 'VideoDecoder' in window && 'EncodedVideoChunk' in window;
  var inline = !iOS || matchMedia('(-webkit-video-playable-inline)').matches;
  var force = (/[?&]clips=(video|frames)\b/.exec(location.search) || [])[1];
  var busy = 0, later = [];
  var ready = new Promise(function (go) { if (document.readyState === 'complete') go(); else addEventListener('load', go); });

  function VideoBack(src, on) {
    var v = document.createElement('video'), run = false, sound = false, heard = false, blob = false, moved = 0;
    v.muted = v.defaultMuted = v.loop = v.playsInline = true; v.preload = 'none';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
    v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; v.disablePictureInPicture = true; v.disableRemotePlayback = true;
    v.src = src + '.mp4';
    v.addEventListener('timeupdate', function () { if (!v.paused && v.currentTime > 0 && ++moved === 1) on.moving(); });
    v.addEventListener('playing', function () { if (v.readyState > 2) { moved++; on.moving(); } });
    v.addEventListener('webkitbeginfullscreen', function () { try { v.webkitExitFullscreen(); } catch (e) { /* already out */ } on.fail('full screen'); });
    v.addEventListener('error', function () { on.fail('error'); });
    v.addEventListener('pause', function () { if (run && !document.hidden) setTimeout(function () { if (!run || !v.paused || document.hidden) return; if (sound) { sound = false; on.refused(); } go(); }, 120); });
    function go() {
      v.muted = !sound; var p = v.play();
      if (p && p.catch) p.catch(function (e) {
        if (!run || !e || e.name === 'AbortError') return;
        if (sound) { sound = false; on.refused(); go(); }                     /* no sound right now: the picture goes on */
        else if (e.name === 'NotAllowedError') on.fail('not allowed');
      });
    }
    this.el = v; this.kind = 'video';
    this.load = function () { if (v.preload === 'none') v.preload = 'auto'; };
    this.play = function () { if (run && !v.paused) return; run = true; go(); };
    this.pause = function () { run = false; v.pause(); };
    this.unlock = function () { if (run) return; if (v.readyState) { v.muted = true; var p = v.play(); if (p && p.catch) p.catch(function () {}); v.pause(); } else v.load(); };
    this.sound = function (yes) {
      if (yes === sound) return; sound = yes;
      if (yes && !heard) { heard = true; if (v.readyState) try { v.currentTime = 0; } catch (e) { /* keeps its place */ } }
      if (yes) go(); else v.muted = true;
    };
    this.at = function () { return v.duration ? v.currentTime / v.duration : 0; };
    this.whole = function () {                         /* a host without byte ranges: take the whole file, then play it */
      if (blob) return false; blob = true; v.removeAttribute('src'); v.load();
      fetch(src + '.mp4').then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { v.src = URL.createObjectURL(b); if (run) go(); }).catch(function () { on.fail('no file'); });
      return true;
    };
  }

  /* where every frame of the picture sits inside the mp4 */
  function box(d, p, end, name) {
    while (p + 8 <= end) {
      var n = d.getUint32(p), t = d.getUint32(p + 4);
      if (n === 1) n = Number(d.getBigUint64(p + 8));
      if (n < 8) return null;
      if (t === name) return { p: p + 8, end: p + n };
      p += n;
    }
    return null;
  }
  var cc = function (s) { return (s.charCodeAt(0) << 24 | s.charCodeAt(1) << 16 | s.charCodeAt(2) << 8 | s.charCodeAt(3)) >>> 0; };
  function index(buf, moov) {
    var d = new DataView(buf.buffer, buf.byteOffset), p = moov.p, k;
    while ((k = box(d, p, moov.end, cc('trak')))) {
      p = k.end;
      var mdia = box(d, k.p, k.end, cc('mdia')), hdlr = box(d, mdia.p, mdia.end, cc('hdlr'));
      if (d.getUint32(hdlr.p + 8) !== cc('vide')) continue;
      var minf = box(d, mdia.p, mdia.end, cc('minf')), st = box(d, minf.p, minf.end, cc('stbl'));
      var g = function (n) { return box(d, st.p, st.end, cc(n)); };
      var stsd = g('stsd'), avc = { p: stsd.p + 8 + 8 + 78, end: stsd.end }, c = box(d, avc.p, avc.end, cc('avcC'));
      var conf = buf.slice(c.p, c.end), stsz = g('stsz'), stsc = g('stsc'), stco = g('stco'), co64 = g('co64'), stss = g('stss');
      var same = d.getUint32(stsz.p + 4), n = d.getUint32(stsz.p + 8), nc = d.getUint32((stco || co64).p + 4), ns = d.getUint32(stsc.p + 4);
      var keys = {}, i, j, s = 0, list = [];
      if (stss) for (i = 0; i < d.getUint32(stss.p + 4); i++) keys[d.getUint32(stss.p + 8 + i * 4) - 1] = 1;
      for (i = 0, j = 0; i < nc; i++) {
        while (j + 1 < ns && d.getUint32(stsc.p + 8 + (j + 1) * 12) <= i + 1) j++;
        var per = d.getUint32(stsc.p + 8 + j * 12 + 4), at = stco ? d.getUint32(stco.p + 8 + i * 4) : Number(d.getBigUint64(co64.p + 8 + i * 8));
        for (var q = 0; q < per && s < n; q++, s++) {
          var len = same || d.getUint32(stsz.p + 12 + s * 4);
          list.push({ at: at, len: len, key: !stss || !!keys[s] }); at += len;
        }
      }
      var hex = function (b) { return ('0' + b.toString(16)).slice(-2); };
      return { conf: conf, codec: 'avc1.' + hex(conf[1]) + hex(conf[2]) + hex(conf[3]), list: list };
    }
    return null;
  }

  function FrameBack(src, on) {
    var FPS = 30, cv = document.createElement('canvas'), ctx = cv.getContext('2d'), au = document.createElement('audio');
    cv.setAttribute('aria-hidden', 'true');
    au.preload = 'none'; au.src = src + '.mp3';
    var hold = false, mine = false, broken = false, info = null, data = null, got = 0, dec = null, asked = false, dead = false, run = false, raf = 0;
    var stale = false, tries = 0, from = 0, pend = 0, fed = 0, gen = 0, queue = [], shown = false, heard = false, sound = false, wait = false;
    var whole = false, base = 0, t0 = 0, aT = 0, aAt = 0;            /* silent clock; sound clock */

    function die(why) { if (dead) return; dead = true; run = false; free(); cancelAnimationFrame(raf); clear(); try { au.pause(); if (dec) dec.close(); } catch (e) { /* closed */ } on.fail(why || 'frames'); }
    function clear() { queue.forEach(function (f) { f.close(); }); queue = []; }
    function no(q) { return Math.round(q.timestamp * FPS / 1e6); }
    function open() {
      var g = ++gen, N = info.list.length; clear(); pend = 0; from = fed = base; while (!info.list[fed % N].key) fed--;
      if (dec && dec.state !== 'closed') { try { dec.close(); } catch (e) { /* closed */ } }
      dec = new VideoDecoder({ output: function (f) { if (dead || g !== gen) f.close(); else { pend--; tries = 0; if (no(f) < from) f.close(); else queue.push(f); } }, error: function () { if (g !== gen) return; if (++tries > 3) die(); else setTimeout(function () { if (g === gen && !dead) open(); }, 250); } });
      dec.configure({ codec: info.codec, description: info.conf, optimizeForLatency: true });
    }
    function free() { if (!mine) return; mine = false; busy--; while (!busy && later.length) later.shift()(); }
    function load(now) {
      if (asked) return; if (busy && now !== true) { later.push(load); return; }
      asked = mine = true; busy++; pull(0);
      setTimeout(function () { if (run && !shown) die('slow'); }, 15000);
    }
    function pull(n) {                                /* n: how often in a row nothing came */
      var was = got; broken = false;
      fetch(src + '.mp4', got ? { headers: { Range: 'bytes=' + got + '-' } } : {}).then(function (r) {
        if (!r.ok || !r.body) { die('no file'); return; }
        if (r.status !== 206) got = was = 0;
        var rd = r.body.getReader(); if (!data) data = new Uint8Array(+r.headers.get('content-length') || 1 << 20);
        return (function step() {
          return rd.read().then(function (x) {
            if (dead) { rd.cancel(); return; }
            if (x.done) { var z = info && info.list[info.list.length - 1]; if (!z || got < z.at + z.len) throw 0; free(); return; }
            if (got + x.value.length > data.length) { var b = new Uint8Array(Math.max(data.length * 2, got + x.value.length)); b.set(data.subarray(0, got)); data = b; }
            data.set(x.value, got); got += x.value.length;
            if (!info) {
              var m = box(new DataView(data.buffer), 0, got, cc('moov'));
              if (m && m.end <= got) { info = index(data, m); if (!info) throw 0; open(); }
            }
            return step();
          });
        })();
      }).catch(function () {
        if (dead) return; if (got > was) n = 0;
        if (n < (got ? 4 : self.origin === 'null' ? 0 : 2)) setTimeout(function () { if (!dead) pull(n + 1); }, 1000 << n); else if (info) { broken = true; free(); } else die('no file');
      });
    }
    function feed() {
      var N = info.list.length;
      while (dec.state === 'configured' && queue.length + pend < 8) {
        var s = info.list[fed % N]; if (s.at + s.len > got) return;
        try { dec.decode(new EncodedVideoChunk({ type: s.key ? 'key' : 'delta', timestamp: Math.round(fed * 1e6 / FPS), data: data.subarray(s.at, s.at + s.len) })); } catch (e) { die(); return; }
        fed++; pend++;
      }
    }
    function want(t) {                                /* the frame that should be on the screen now */
      if (wait) return base;
      if (sound) {
        var a = au.currentTime; if (a !== aT) { aT = a; aAt = t; }
        var est = aT + (au.paused ? 0 : Math.min((t - aAt) / 1000, .3));
        return Math.max(base, Math.min(info.list.length - 1, Math.floor(est * FPS)) + Math.floor(base / info.list.length) * info.list.length);
      }
      return base + Math.floor((t - t0) * FPS / 1000);
    }
    function tick(t) {
      if (!run || dead) return; raf = requestAnimationFrame(tick);
      if (!info) return;
      if (!t0) t0 = t - 4;
      feed(); var w = want(t), f = null;
      if (sound && !wait) {
        var N = info.list.length, e = info.list[hold ? Math.min(N - 1, fed % N + 60) : fed % N], here = e.at + e.len <= got;
        if (hold && here) { hold = false; au.play().catch(quiet); }
        else if (!hold && !here && !queue.length && !pend && w - base > 8) { hold = true; au.pause(); }
      }
      while (queue.length && no(queue[0]) <= w) { if (f) f.close(); f = queue.shift(); }
      if (!f) { if (!sound && !wait && !queue.length && w - fed > 8) { base = Math.max(base, fed); t0 = t - 4; } return; }   /* starved: the clock waits for the file */
      if (cv.width !== f.displayWidth) { cv.width = f.displayWidth; cv.height = f.displayHeight; }
      ctx.drawImage(f, 0, 0, cv.width, cv.height); base = no(f); if (!sound) t0 = t - ((w - base) > 3 ? 4 : (t - t0) % (1000 / FPS)); f.close();
      if (!shown) { shown = true; on.moving(); }
    }
    function quiet() { if (!sound) return; sound = false; wait = false; t0 = 0; on.refused(); }
    function again() {                                /* the sound came to its end: both start over */
      if (!sound) return; var N = info ? info.list.length : 1;
      base = (Math.floor(base / N) + 1) * N; aT = 0; aAt = performance.now(); au.currentTime = 0; au.play().catch(quiet);
    }
    au.addEventListener('pause', function () { if (sound && !hold && run && au.paused && !au.ended) quiet(); });
    au.addEventListener('playing', function () { if (!sound) { au.pause(); return; } wait = false; aT = au.currentTime; aAt = performance.now(); });
    au.addEventListener('error', function () {        /* a host without byte ranges: take the whole mp3 */
      if (!sound || whole) { quiet(); return; } whole = true; wait = true;
      fetch(src + '.mp3').then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) {
        au.src = URL.createObjectURL(b); if (!sound) return; if (info && base) au.currentTime = (base % info.list.length) / FPS; au.play().catch(quiet);
      }).catch(quiet);
    });
    au.addEventListener('ended', again);
    this.el = cv; this.kind = 'frames';
    this.load = load;
    this.play = function () {
      if (run || dead) return; load(true); if (broken) pull(0); if (stale) { stale = false; if (info) open(); }
      run = true; t0 = 0; raf = requestAnimationFrame(tick); if (sound) au.play().catch(quiet);
    };
    this.pause = function () { run = false; if (document.hidden) stale = true; cancelAnimationFrame(raf); au.pause(); };
    this.unlock = function () { if (!run && !au.readyState) au.load(); };
    this.sound = function (yes) {
      if (yes === sound) return; sound = yes; hold = false; t0 = 0;
      if (!yes) { wait = false; au.pause(); return; }
      wait = true; aT = 0; if (au.error) { au.load(); heard = false; }
      if (!heard) { heard = true; if (au.readyState) au.currentTime = 0; base = 0; fed = 0; if (info) open(); }
      else { try { au.currentTime = (base % info.list.length) / FPS; } catch (e) { /* keeps its own place */ } }
      var p = au.play(); if (p && p.catch) p.catch(function (e) { if (!e || e.name !== 'NotSupportedError') quiet(); });
    };
    this.at = function () { return info ? (base % info.list.length) / info.list.length : 0; };
    this.whole = function () { return false; };
  }

  (function () {
    var vc = $('#vc'), figs = all('.vs', vc), dots = all('.vdots i'), wide = matchMedia('(min-width: 900px)');
    var cur = 0, loud = false, near = false, raf = 0, lock = -1, lockT = 0, tick = 0;

    var clips = figs.map(function (fig, k) {
      var c = { back: null, tried: {} }, src = fig.getAttribute('data-src'), pic = $('img', fig), slow = 0;
      function mount(Kind) {
        var b, dead = false;
        b = new Kind(src, {
          moving: function () { if (dead) return; clearTimeout(slow); fig.classList.add('is-on'); fig.classList.remove('is-still'); },
          refused: function () { if (dead) return; if (k === cur) { loud = false; paint(); } },
          fail: function (why) { if (dead) return; dead = true; next(why); }
        });
        c.tried[b.kind] = true; fig.classList.remove('is-on');
        if (c.back && c.back.el.parentNode) c.back.el.parentNode.removeChild(c.back.el);
        c.back = b; pic.parentNode.insertBefore(b.el, pic.nextSibling); c.kind = b.kind;
      }
      function next(why) {                             /* this way of playing did not work here: take the other one */
        c.why = why; clearTimeout(slow); var old = c.back; old.sound(false); old.pause();
        if (old.kind === 'video') { old.el.removeAttribute('src'); old.el.load(); }
        if (!c.tried.frames && canFrames && force !== 'video') { mount(FrameBack); go(); sync(); return; }
        if (!c.tried.video) { mount(VideoBack); go(); sync(); return; }
        if (c.back.whole && (why === 'error' || why === 'no file') && !c.blob) { c.blob = true; mount(VideoBack); c.back.whole(); go(); sync(); return; }
        if (k === cur && loud) { loud = false; paint(); }
        fig.classList.remove('is-on'); fig.classList.add('is-still');
      }
      var live = false;
      function go() {
        if (!live) return; c.back.play(); clearTimeout(slow);
        if (c.back.kind === 'video' && canFrames && !c.tried.frames && !fig.classList.contains('is-on')) slow = setTimeout(function () { if (live && !document.hidden && !fig.classList.contains('is-on')) next('slow'); }, 7000);
      }
      if (calm) fig.classList.add('is-still');
      mount(force === 'frames' && canFrames ? FrameBack : force === 'video' ? VideoBack : inline || !canFrames ? VideoBack : FrameBack);
      c.run = function (yes) { if (yes === live) { if (yes) c.back.play(); return; } live = yes; if (yes) go(); else { clearTimeout(slow); c.back.pause(); } };
      c.tap = function () { if (!fig.classList.contains('is-still')) return false; fig.classList.remove('is-still'); c.asked = live = true; if (c.why) { c.tried = {}; c.blob = false; mount(VideoBack); } go(); return true; };
      return c;
    });

    function paint() {
      figs.forEach(function (f, k) {
        var on = loud && k === cur, b = $('.vsnd', f);
        f.classList.toggle('is-sound', on); $('span', b).textContent = on ? 'השתקה' : 'הפעלת קול';
      });
    }
    function sync() {
      var open = root.classList.contains('menu-open');
      clips.forEach(function (c, k) {
        var run = near && !document.hidden && (wide.matches || k === cur) && (!calm || c.asked);
        if (!run) c.back.sound(false);
        c.run(run);
        if (run) c.back.sound(loud && k === cur && !open);
      });
      paint();
    }
    function show(k) {
      cur = k;
      figs.forEach(function (f, i) { f.classList.toggle('on', i === k); });
      dots.forEach(function (d, i) { d.classList.toggle('on', i === k); });
      sync();
    }
    function mid(el) { var r = el.getBoundingClientRect(); return r.left + r.width / 2; }
    function goTo(k) {
      k = (k + figs.length) % figs.length; show(k); if (wide.matches) return;
      lock = k; clearTimeout(lockT); lockT = setTimeout(function () { lock = -1; vc.dispatchEvent(new Event('scroll')); }, 1000);
      vc.scrollBy({ left: mid(figs[k]) - mid(vc), behavior: calm ? 'auto' : 'smooth' });
    }
    vc.addEventListener('scroll', function () {
      if (tick || wide.matches) return;
      tick = requestAnimationFrame(function () {
        tick = 0; var c = mid(vc), best = 0, bd = Infinity;
        figs.forEach(function (f, k) { var d = Math.abs(mid(f) - c); if (d < bd) { bd = d; best = k; } });
        if (lock >= 0) { if (best === lock) lock = -1; return; }
        if (best !== cur) show(best);
      });
    }, { passive: true });
    all('.va').forEach(function (b) { b.addEventListener('click', function () { goTo(cur + Number(b.getAttribute('data-d'))); }); });

    figs.forEach(function (f, k) {
      $('.vbox', f).addEventListener('click', function (e) {
        if (!wide.matches && k !== cur) { goTo(k); return; }
        if (clips[k].tap() && !e.target.closest('.vsnd')) return;
        try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* older phones */ }
        var yes = !(loud && k === cur);
        if (yes) clips.forEach(function (c, i) { if (i !== k) { c.back.sound(false); c.back.unlock(); } });
        loud = yes; if (k !== cur) show(k); else sync();
      });
    });

    function line() {
      figs.forEach(function (f, k) { if (wide.matches || k === cur) $('.vbar i', f).style.transform = 'scaleX(' + Math.min(1, clips[k].back.at()).toFixed(4) + ')'; });
      raf = near ? requestAnimationFrame(line) : 0;
    }
    watch(vc, function (on, part) { near = on && part >= .3; if (near && !raf) raf = requestAnimationFrame(line); sync(); }, { threshold: [0, .3, .5] });
    watch(vc, function (on) { if (on) ready.then(function () { clips[0].back.load(); if (wide.matches) clips[1].back.load(); }); }, { rootMargin: '300px 0px' });
    menuFns.push(sync); document.addEventListener('visibilitychange', function () { if (document.hidden) { loud = false; clips.forEach(function (c) { c.back.pause(); }); } sync(); }); addEventListener('pageshow', sync);
    if (wide.addEventListener) wide.addEventListener('change', function () { sync(); if (!wide.matches) vc.scrollLeft += mid(figs[cur]) - mid(vc); });
    window.cityClips = clips;                          /* for tests */
  })();
  document.addEventListener('touchstart', function () {}, { passive: true });     /* lets Safari show the pressed look */
})();
