/* Upright clips with a sound switch.
   <div class="reel" data-reel="media/barmitzva"> <img poster> <button data-sound>…</button> </div>

   The clip runs silently by itself. The switch turns the sound on (first time: from the start) and off.
   On iPhone and iPad a <video> will not start by itself in low power mode, and some in-app viewers throw it
   full screen. There the same mp4 is decoded frame by frame onto a canvas and the sound is a plain <audio>.
   Classes on the element: is-on (picture is moving), is-sound (sound is on), is-still (could not start, waits for a tap). */
(function () {
  'use strict';

  var iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var forced = /[?&]frames\b/.test(location.search);
  var reels = [], busy = 0, later = [];               /* clips that are downloading; clips that wait for their turn */
  var ready = new Promise(function (go) { if (document.readyState === 'complete') go(); else addEventListener('load', go); });   /* the page itself comes first */

  /* ---------- the usual way: a <video> ---------- */
  function VideoBack(src, poster, on) {
    var v = document.createElement('video');
    v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = 'none';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
    v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; v.disablePictureInPicture = true; v.disableRemotePlayback = true;
    if (poster) v.poster = poster;
    v.src = src + '.mp4';
    var heard = false, sound = false, live = false;
    v.addEventListener('playing', function () { on.moving(); });
    v.addEventListener('error', function () { if (sound) on.silent(); });
    v.addEventListener('pause', function () { if (sound && live && v.paused && !v.ended) on.silent(); });
    v.addEventListener('ended', function () { on.silent(); v.currentTime = 0; go(); });
    function go() {
      if (v.error) v.load();
      var p = v.play();
      if (p && p.catch) p.catch(function (e) { if (e && e.name === 'AbortError') return; if (sound) on.silent(); if (e && e.name === 'NotAllowedError') on.still(); });
    }
    this.el = v;
    this.load = function () { v.preload = 'auto'; };
    this.play = function () { live = true; go(); };
    this.pause = function () { live = false; v.pause(); };
    this.sound = function (yes) {
      sound = yes; v.muted = !yes; v.loop = !yes;
      if (yes) { if (!heard) { heard = true; try { v.currentTime = 0; } catch (e) { /* not loaded yet */ } } go(); }
      else if (live && v.paused) go();
    };
  }

  /* ---------- iPhone: frames on a canvas, sound from <audio> ---------- */
  function box(d, p, end, name) {                     /* find an mp4 box between p and end */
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
  function index(buf, moov) {                         /* where every frame of the picture track sits in the file */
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

  function FrameBack(src, poster, on, fail) {
    var FPS = 30, cv = document.createElement('canvas'), ctx = cv.getContext('2d'), au = document.createElement('audio');
    cv.setAttribute('aria-hidden', 'true');
    au.preload = 'none'; au.src = src + '.mp3';
    var hold = false, mine = false, broken = false, info = null, data = null, got = 0, dec = null, asked = false, dead = false, run = false, raf = 0;
    var stale = false, tries = 0, from = 0, pend = 0, fed = 0, gen = 0, queue = [], shown = false, heard = false, sound = false, wait = false;
    var base = 0, t0 = 0, aT = 0, aAt = 0;            /* silent clock; sound clock */

    function die() { if (dead) return; dead = true; run = false; free(); cancelAnimationFrame(raf); clear(); try { au.pause(); dec && dec.close(); } catch (e) { /* closed */ } fail(sound); }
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
      setTimeout(function () { if (run && !shown) die(); }, 15000);
    }
    function pull(n) {                                /* n: how often in a row nothing came */
      var was = got; broken = false;
      fetch(src + '.mp4', got ? { headers: { Range: 'bytes=' + got + '-' } } : {}).then(function (r) {
        if (!r.ok || !r.body) { die(); return; }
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
        if (n < 4) setTimeout(function () { if (!dead) pull(n + 1); }, 1000 << n); else if (info) { broken = true; free(); } else die();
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
    function want(t) {                                /* the frame that should be on screen now */
      if (wait) return base;
      if (sound) {
        var a = au.currentTime; if (a !== aT) { aT = a; aAt = t; }
        var est = aT + (au.paused ? 0 : Math.min((t - aAt) / 1000, .3));
        return Math.max(base, Math.floor(est * FPS) + Math.floor(base / info.list.length) * info.list.length);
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
        if (hold && here) { hold = false; au.play().catch(function () { on.silent(); }); }
        else if (!hold && !here && !queue.length && !pend && w - base > 8) { hold = true; au.pause(); }
      }
      while (queue.length && no(queue[0]) <= w) { if (f) f.close(); f = queue.shift(); }
      if (!f) { if (!sound && !wait && !queue.length && w - fed > 8) { base = Math.max(base, fed); t0 = t - 4; } return; }   /* starved: let the clock wait for the file */
      if (cv.width !== f.displayWidth) { cv.width = f.displayWidth; cv.height = f.displayHeight; }
      ctx.drawImage(f, 0, 0, cv.width, cv.height); base = no(f); if (!sound) t0 = t - ((w - base) > 3 ? 4 : (t - t0) % (1000 / FPS)); f.close();
      if (!shown) { shown = true; on.moving(); }
    }
    au.addEventListener('pause', function () { if (sound && !hold && run && au.paused && !au.ended) on.silent(); });
    au.addEventListener('playing', function () { if (!sound) { au.pause(); return; } wait = false; aT = au.currentTime; aAt = performance.now(); });
    au.addEventListener('error', function () { if (sound) on.silent(); });
    au.addEventListener('ended', function () { sound = false; t0 = 0; on.silent(); });
    this.el = cv;
    this.load = load;
    this.play = function () { load(true); if (broken) pull(0); if (stale) { stale = false; if (info) open(); } if (!run && !dead) { run = true; t0 = 0; raf = requestAnimationFrame(tick); } if (sound) au.play().catch(function () { on.silent(); }); };
    this.pause = function () { run = false; if (document.hidden) stale = true; cancelAnimationFrame(raf); au.pause(); };
    this.sound = function (yes) {
      if (yes === sound) return; sound = yes; hold = false; t0 = 0;
      if (!yes) { wait = false; au.pause(); return; }
      wait = true; aT = 0; if (au.error) { au.load(); heard = false; }
      if (!heard) { heard = true; au.currentTime = 0; base = 0; fed = 0; if (info) open(); }
      else { try { au.currentTime = (base % info.list.length) / FPS; } catch (e) { /* keep its own place */ } }
      var p = au.play(); if (p && p.catch) p.catch(function () { sound = false; wait = false; t0 = 0; on.silent(); });
      this.play();
    };
  }

  /* ---------- one clip on the page ---------- */
  function Reel(el) {
    var self = this, src = el.getAttribute('data-reel'), img = el.querySelector('img'), btn = el.querySelector('[data-sound]') || document.querySelector('[data-sound-for="' + el.id + '"]');
    var seen = false, back, on = {
      moving: function () { el.classList.add('is-on'); el.classList.remove('is-still'); },
      still: function () { el.classList.add('is-still'); },
      silent: function () { self.set(false); }
    };
    function mount(b) { if (back && back.el.parentNode) back.el.parentNode.removeChild(back.el); back = b; img.parentNode.insertBefore(b.el, img.nextSibling); }
    function video() { mount(new VideoBack(src, null, on)); }
    if ((iOS || forced) && 'VideoDecoder' in window) {
      mount(new FrameBack(src, null, on, function (wasOn) { video(); if (wasOn) self.set(false); if (seen) back.play(); }));
    } else video();
    this.on = false;
    this.set = function (yes) {
      if (yes === self.on) return; self.on = yes;
      if (yes) reels.forEach(function (r) { if (r !== self) r.set(false); });
      el.classList.toggle('is-sound', yes); if (btn) btn.setAttribute('aria-pressed', yes ? 'true' : 'false');
      back.sound(yes);
    };
    var flip = function (e) { e.preventDefault(); e.stopPropagation(); self.set(!self.on); };
    if (btn) btn.addEventListener('click', flip);
    el.addEventListener('click', flip);
    if ('IntersectionObserver' in window) {
      var load = function () { ready.then(function () { back.load(); }); };
      new IntersectionObserver(function (e) { if (e[e.length - 1].isIntersecting) load(); }, { rootMargin: '250px 0px' }).observe(el);
      new IntersectionObserver(function (e) {
        seen = e[e.length - 1].intersectionRatio >= .3;
        if (seen && !document.hidden) back.play(); else { self.set(false); back.pause(); }
      }, { threshold: [0, .3] }).observe(el);
      if (window !== window.top && !reels.length) load();       /* in a viewer's frame the margin above does not count */
    } else { seen = true; back.play(); }
    document.addEventListener('visibilitychange', function () { if (document.hidden) { self.set(false); back.pause(); } else if (seen) back.play(); });
    reels.push(this);
  }

  document.querySelectorAll('[data-reel]').forEach(function (el) { new Reel(el); });
})();
