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
      requestAnimationFrame(function () { scrollTo({ top: to.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(to).scrollMarginTop) || 0), behavior: calm ? 'auto' : 'smooth' }); });
    });
  });

  /* ---------- prices: "see more" opens what is included ---------- */
  all('.pc').forEach(function (pc) {
    var b = $('.more', pc), tx = $('span', b), name = $('h3', pc), box = $('.pd', pc).firstElementChild;
    function set(open) {
      var top = name.getBoundingClientRect().top - hdr.offsetHeight - 20, need = b.getBoundingClientRect().bottom + box.scrollHeight + 70 - innerHeight;
      var by = !open ? Math.min(0, top) : need > 0 && top > 0 ? (innerWidth < 700 ? top : Math.min(top, need)) : 0;
      pc.classList.toggle('is-open', open); b.setAttribute('aria-expanded', open);
      tx.textContent = open ? 'ראה פחות' : 'ראה עוד'; b.setAttribute('aria-label', tx.textContent + ', ' + name.textContent);
      if (by) scrollBy({ top: by, behavior: calm ? 'auto' : 'smooth' });          /* what opened is seen whole; what closed stays in sight */
    }
    [b, name].forEach(function (el) { el.addEventListener('click', function () { set(!pc.classList.contains('is-open')); }); });
  });

  /* ---------- leaving details: the lines become a message, and WhatsApp opens with it ---------- */
  (function () {
    var f = $('#lead'), lines = $('.fls', f), boxes = all('input, textarea', f), msg = $('textarea', f), said = $('.said', f), wa = $('.wa'), busy = false;
    var go = document.createElement('a'), b = $('.send', f);      /* the button becomes a real link: a press on it goes to WhatsApp just as from the green button, also inside another site's frame, where forms may be shut */
    go.className = b.className; go.innerHTML = b.innerHTML; go.href = f.action; go.target = '_blank'; go.rel = 'noopener'; b.replaceWith(go);
    function name(el) { return $('label', el.parentNode).textContent; }
    function check(el) {                                  /* what is missing is written under its own line */
      if (!el.required) return true;
      var v = el.value.trim(), n = v.replace(/\D/g, '').length, no = !v ? 'חסר ' + name(el) : el.type === 'tel' && (n < 9 || n > 15) ? 'מספר לא תקין' : '';
      $('.er', el.parentNode).textContent = no; el.setAttribute('aria-invalid', !!no); return !no;
    }
    boxes.forEach(function (el, i) {
      el.addEventListener('input', function () { said.textContent = ''; if (el.getAttribute('aria-invalid') === 'true') check(el); });
      if (el !== msg) el.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); boxes[i + 1].focus(); } });      /* "next" on the phone's keyboard */
    });
    msg.addEventListener('input', function () { msg.style.height = ''; msg.style.height = Math.max(msg.offsetHeight, msg.scrollHeight + 1) + 'px'; });      /* the line makes room for what is written */
    go.addEventListener('click', function (e) {
      var bad = boxes.filter(function (el) { return !check(el); })[0]; if (bad) { e.preventDefault(); bad.focus(); return; }
      var t = boxes.filter(function (el) { return el.value.trim(); }).map(function (el) { return name(el) + ': ' + el.value.trim(); });
      go.href = f.action + '?text=' + encodeURIComponent('שלום, הגעתי מהאתר.\n' + t.join('\n')); said.textContent = 'נשאר ללחוץ שליחה בוואטסאפ'; way();
    });
    /* on a phone the green button makes way for the lines when they reach it, and for whoever writes on them */
    function way() {
      var w = wa.getBoundingClientRect();
      wa.classList.toggle('away', busy || [lines, go, said].some(function (el) { var r = el.getBoundingClientRect(); return r.right > w.left - 12 && r.top < w.bottom + 12 && r.bottom > w.top - 12; }));
    }
    f.addEventListener('focusin', function (e) { busy = e.target !== go; way(); }); f.addEventListener('focusout', function () { busy = false; way(); });
    addEventListener('scroll', way, { passive: true }); addEventListener('resize', way); way();
  })();

  /* ---------- things that come in while scrolling ---------- */
  (function () {
    var list = all('.rv'), io;
    if (!('IntersectionObserver' in window)) { list.forEach(function (el) { el.classList.remove('rv'); }); return; }
    function come(el, n) {
      el.style.setProperty('--d', Math.min(n, 5) * .07 + 's'); el.classList.add('in');                 /* lines that arrive together follow one another */
      el.addEventListener('transitionend', function done(e) {
        if (e.target !== el || e.propertyName !== 'transform') return;
        el.removeEventListener('transitionend', done); el.classList.remove('rv', 'in'); el.style.removeProperty('--d');
      });
    }
    io = new IntersectionObserver(function (es) {
      var n = 0;
      es.forEach(function (e) {
        if (e.isIntersecting) come(e.target, n++); else if (e.boundingClientRect.bottom < 0) e.target.classList.remove('rv'); else return;      /* already passed: it simply stands there */
        io.unobserve(e.target);
      });
    });
    list.forEach(function (el) { io.observe(el); });
  })();

  /* ---------- moving pictures ----------
     A muted <video> runs by itself while it is on the screen; on the clips a button gives it sound and takes it away.
     Where a <video> may not run by itself (battery saver, some in-app viewers) the same file is decoded
     frame by frame onto a canvas, and the sound comes from a plain <audio>. */
  var iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var phone = iOS || /Android/.test(navigator.userAgent);
  var canFrames = 'VideoDecoder' in window && 'EncodedVideoChunk' in window;
  var inline = !iOS || matchMedia('(-webkit-video-playable-inline)').matches;
  var force = (/[?&]clips=(video|frames)\b/.exec(location.search) || [])[1];
  var busy = 0, later = [];

  /* every film is here in its best quality and three times light; the little script at the top of the page (cityKinds) knows which ones play here.
     The best one plays as long as the line carries it, otherwise the light one goes on from the same place */
  var kinds = window.cityKinds || ['.mp4'], from = 0, thin = 0, BEST = '.best.mp4';  /* from: the first one that has not failed. thin: 1 while the line does not carry the best one */
  var apple = 'webkitSupportsPresentationMode' in document.createElement('video');   /* there a film tells only every two seconds how much of it has come */
  var barred = false; document.addEventListener('securitypolicyviolation', function (e) { if (e.effectiveDirective === 'connect-src') barred = true; });      /* a host that lets the page play files, but not ask about them */

  function VideoBack(src, on, el) {
    var v = el || document.createElement('video'), ext = kinds[from], run = false, sound = false, heard = false, blob = false, free = false, gone = false, shown = false, asks = false, t1 = -1, came = 0, again = 0, rests = 0, goal = 0, low = 0, place = 0, sent = 0, p0 = 0, off = 0, last, kept;
    v.muted = v.defaultMuted = v.loop = v.playsInline = true;
    if (!el) {
      v.preload = 'none'; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
      v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; v.disablePictureInPicture = true; v.disableRemotePlayback = true;
      v.src = src + ext;
    } else if (el.cityExt) ext = el.cityExt;
    /* only a picture that really is on the screen counts: until then the still stays */
    function look() {
      if (shown || !run || gone) return; var t = v.currentTime, f = !!v.requestVideoFrameCallback;
      if (f && !asks) { asks = true; v.requestVideoFrameCallback(function (n, m) { asks = false; if (m.mediaTime < goal - .6) look(); else if (run) seen(); }); }      /* a new file may show its beginning before it is at its place */
      if (t1 < 0 || t < t1) t1 = t; else if (!v.paused && t - t1 > (f ? .6 : .1)) { if (v.videoWidth) seen(); else other(); }
    }
    function seen() { if (shown) return; shown = true; goal = 0; on.moving(); if (kept) { var k = kept; kept = null; setTimeout(function () { if (k.parentNode) k.parentNode.removeChild(k); }, 80); } }
    function keep() {                                  /* the picture that stands on the screen stays there until the next file shows one */
      if (!shown || kept || !v.videoWidth || !v.parentNode) return;
      try {
        var c = document.createElement('canvas'), k = Math.min(1, 1080 / v.videoWidth); c.width = v.videoWidth * k; c.height = v.videoHeight * k;
        c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); c.setAttribute('aria-hidden', 'true'); v.parentNode.insertBefore(c, v.nextSibling); kept = c;
      } catch (e) { /* then the still shows for a moment */ }
    }
    v.addEventListener('playing', look); v.addEventListener('timeupdate', look);
    v.addEventListener('progress', function () {
      came = Date.now(); if (thin && ext !== BEST && me.end() - p0 > (came - sent) / 250) thin = 0;      /* a light file that comes four times faster than it plays: the next films may begin with their best one again */
    });
    v.addEventListener('webkitbeginfullscreen', function () { try { v.webkitExitFullscreen(); } catch (e) { /* already out */ } on.fail('full screen'); });
    function other() {                                 /* this file did not work here: the next one, from now on */
      if (gone) return; var n = Math.max(kinds.indexOf(ext) + 1, from);
      if (n >= kinds.length || blob) { on.fail('error'); return; }
      from = n; take(v.currentTime); if (run) go(); else if (v.preload === 'auto') me.unlock(true);      /* and on from the same place */
    }
    function take(t) { keep(); shown = false; ext = kinds[Math.max(from, low, thin)]; asks = false; t1 = -1; rests = 0; sent = Date.now(); v.src = src + ext; p0 = goal = t || 0; if (t) v.currentTime = t; }
    v.addEventListener('loadedmetadata', function () { off = 0; if (goal > .6 && Math.abs(v.currentTime - goal) > .6) v.currentTime = goal; });      /* some phones forget the place in a new file */
    var me = this;
    function retry(ms) {                               /* the line broke off: the same file again, from the same place */
      setTimeout(function () { if (gone || !v.error) return; take(v.currentTime || goal); if (run) go(); else if (v.preload === 'auto') me.unlock(true); }, ms);
    }
    function wrong() {
      if (!v.error || gone) return; if (v.error.code === 2 && !blob && ++again < 5) { retry(700 * again); return; }
      if (blob || self.origin === 'null') other();     /* could it not be played, or not be fetched? Without a line the other files would not come either */
      else fetch(src + ext, { method: 'HEAD' }).then(function () { off = 0; if (v.error) other(); }, function () { if (barred || ++off > 40) { off = 0; other(); } else retry(1500); });
    }
    v.addEventListener('error', wrong); if (el && v.error) setTimeout(wrong);
    v.addEventListener('loadeddata', function () {     /* sound without a picture? some browsers know the size only a moment later */
      var f = v.currentSrc; if (!v.videoWidth) setTimeout(function () { if (!v.videoWidth && v.readyState > 1 && v.currentSrc === f) other(); }, 600);
    });
    v.addEventListener('pause', function () { if (run && !document.hidden) setTimeout(function () { if (!run || !v.paused || document.hidden) return; if (sound) { sound = false; on.refused(); } go(); }, 120); });
    function go() {
      if (!v.readyState && !blob && kinds.indexOf(ext) < Math.max(from, thin)) take(goal);      /* another film has already found out that this kind does not play here, or that the line is too weak for it */
      v.muted = !sound; var p = v.play();
      if (p && p.catch) p.catch(function (e) {
        if (!run || !e || e.name === 'AbortError' || e.name === 'NotSupportedError') return;      /* a file that does not play: other() sees to it, and the sound stays asked for */
        if (sound) { sound = false; on.refused(); go(); }                     /* no sound right now: the picture goes on */
        else if (e.name === 'NotAllowedError') on.fail('not allowed');
      });
    }
    this.el = v; this.kind = 'video';
    this.load = function () { if (v.preload === 'none') v.preload = 'auto'; };
    this.play = function () { if (run && !v.paused) return; run = true; if (rests) take(rests); go(); look(); };
    this.pause = function () { run = false; v.pause(); };
    this.rest = function () {                          /* out of sight on a thin line: it stops arriving, the line is for the others. Later it goes on from the same place */
      if (run || gone || blob || rests || !v.currentSrc || me.all()) return false;
      rests = v.currentTime || .01; shown = asks = false; v.removeAttribute('src'); v.load(); return true;
    };
    /* a silent start that stops by itself. Ahead of time it brings the first seconds in (a phone fetches nothing before a start);
       inside a tap it also lets a later swipe bring the clip in with its sound */
    this.unlock = function (early) {
      if (run || (free && !early)) return; if (early) v.preload = 'auto';
      if (early && !blob && (rests || (!v.readyState && kinds.indexOf(ext) < Math.max(from, thin)))) take(rests);
      if (!phone) return;                              /* a computer needs neither */
      if (!early) free = true; v.muted = true; var p = v.play();
      if (p && p.then) p.then(function () { if (!run) v.pause(); }, function (e) { if (!early) free = false; else if (!run && e && e.name === 'NotAllowedError') on.fail('not allowed'); }); else v.pause();
    };
    this.got = function () {                           /* 0..1: how much of the first three seconds from here has come */
      if (v.readyState > 3) return 1;
      for (var i = 0, t = v.currentTime, b = v.buffered; i < b.length; i++) if (b.start(i) <= t + .1 && b.end(i) > t) return Math.min(1, (b.end(i) - t) / 3);
      return 0;
    };
    this.all = function () { var b = v.buffered; return !!v.duration && b.length > 0 && b.end(b.length - 1) > v.duration - .4; };
    this.sound = function (yes) {
      if (yes === sound) return; sound = yes;
      if (yes && !heard) { heard = true; if (v.readyState) try { v.currentTime = goal = 0; } catch (e) { /* keeps its place */ } }
      if (yes) go(); else v.muted = true;
    };
    this.at = function () { if (v.duration) place = v.currentTime / v.duration; return place; };
    this.end = function () {                           /* so far the film is here, counted from the place it is at */
      for (var i = 0, t = v.currentTime, b = v.buffered; i < b.length; i++) if (b.start(i) <= t + .1 && b.end(i) > t) return b.end(i);
      return t;
    };
    this.dry = function () { return !shown || (run && v.readyState < 3); };      /* nothing new to show right now */
    this.best = function () { return ext === BEST && !blob && !gone; };
    this.lighter = function (onScreen, all) {          /* the line does not carry the best file: the light one goes on from the same place. all: and the other films begin with theirs */
      if (low || !me.best() || kinds.length < 2) return;
      low = 1; if (all) thin = 1; again = 0; if (onScreen) keep();
      setTimeout(function () { if (rests || !me.best()) return; shown = false; take(v.currentTime); if (run) go(); else if (v.preload === 'auto') me.unlock(true); }, kept ? 80 : 0);      /* first the frozen picture has to be on the screen */
    };
    this.coming = function () {                        /* is anything still arriving? */
      var b = v.buffered, m = v.readyState + ':' + (b.length ? b.end(b.length - 1) : 0) + ':' + v.currentTime, yes = m !== last || Date.now() - came < 4500 || (off > 0 && Date.now() - sent < 3e4); last = m; return yes;
    };
    this.leave = function () { gone = true; run = false; if (kept && kept.parentNode) kept.parentNode.removeChild(kept); v.removeAttribute('src'); v.load(); };
    this.whole = function () {                         /* a host without byte ranges: take the whole file, then play it */
      if (blob) return false; blob = true; v.removeAttribute('src'); v.load();
      fetch(src + ext).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { v.src = URL.createObjectURL(b); if (run) go(); }).catch(function () { on.fail('no file'); });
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
      late(2);
    }
    function late(n) {                                /* nothing to see yet: keep waiting while the file is still on its way */
      var was = got;
      setTimeout(function () { if (!run || shown || dead) return; if (n && (!info || got > was)) late(n - 1); else die('slow'); }, 15000);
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
      ctx.drawImage(f, 0, 0, cv.width, cv.height); base = Math.max(base, no(f)); if (!sound) t0 = t - ((w - base) > 3 ? 4 : (t - t0) % (1000 / FPS)); f.close();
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
    this.unlock = function (early) { if (early) load(true); else if (!run && !au.readyState) au.load(); };
    this.got = function () { return !info ? 0 : Math.min(1, (function (n) { while (n < info.list.length && info.list[n].at + info.list[n].len <= got) n++; return n - base % info.list.length; })(base % info.list.length) / 15); };
    this.all = function () { return !!info && !mine; };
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

  /* one box that moves: tries one way of playing, then the other */
  function player(fig, on, el) {
    var c = { back: null, tried: {}, asked: false }, src = fig.getAttribute('data-src'), pic = $('picture', fig) || $('img', fig), slow = 0, live = false, look = 0, soon = 0;
    var eye = 0, fine = false, moves = false;
    /* on its way and not here yet: the frame shows it (--load goes from 0 to 1) */
    function waits(yes) {
      clearInterval(look); clearTimeout(soon); look = 0;
      if (!yes) { fig.classList.remove('is-wait'); return; }
      soon = setTimeout(function () { fig.classList.add('is-wait'); }, 260);                  /* a blink is not worth a light */
      look = setInterval(function () { fig.style.setProperty('--load', c.back.got().toFixed(3)); }, 120);
    }
    function show() { clearTimeout(slow); waits(false); fig.classList.add('is-on'); fig.classList.remove('is-still'); if (on.moving) on.moving(); }
    /* the best file: does the line carry it? The still gives way to it only once it arrives faster than it plays, and later on it has to stay so.
       When it does not, the other films keep off the line first; if that is not enough, the light file goes on from the same place */
    function guard() {
      clearInterval(eye); var b = c.back, v = b.el; if (!b.best || !b.best()) return;
      var t0 = live && !moves && v.cityT || performance.now(), t1 = 0, e0 = v.cityT && !moves ? 0 : b.end(), was = e0, idle = 0, dry = 0, log = [], n = apple ? 20 : 11; v.cityT = 0;      /* the first request counts once: later on the film is sent for anew */
      function look() {
        if (b !== c.back || !b.best() || (b.all() && fine)) { clearInterval(eye); return; }
        var now = performance.now(), end = b.end(), more = end - v.currentTime, s, rate;
        if (document.hidden) { t0 = now; t1 = 0; e0 = end; log = []; dry = 0; return; }
        idle = more > 0 && end > was + .01 ? 0 : idle + 1; was = end;           /* only what has just been told counts */
        if (!live && idle > 5) { t1 = 0; e0 = end; if (more < 3) return; }       /* a film that stands still may stop arriving: that says nothing about the line */
        if (!t1 && end > e0 + .05) { t1 = now; e0 = end; }                      /* the first of it is here: from now on the line is measured */
        s = t1 ? (now - t1) / 1000 : 0; rate = s > .45 ? (end - e0) / s : 9;
        if (!fine) {
          if (b.all() || (apple && v.readyState > 3) || (Math.max(more, end - e0) > 1.5 && rate > 1.35) || more > 4) { fine = true; if (moves) show(); }
          else if (t1 ? (s > .7 && !idle && rate < (live ? 1.35 : .6)) || (live && s > (apple ? 3 : 2.5)) : live && now - t0 > 2500) b.lighter(false, live || !t1 || rate < .8);       /* ahead of time it shares the line with another film */
          return;
        }
        if (!live) return;
        dry = b.dry() ? dry + 1 : Math.max(0, dry - .1);
        if (idle > n - 2) { dry = 0; log = []; return; }                        /* nothing at all comes: the line is off, a light file would not come either. This one goes on when the line is back */
        if (log.length && end < log[0]) log = []; log.push(end); if (log.length > n) log.shift();
        s = log.length === n ? (end - log[0]) / (n - 1) * 8 : 9;                /* seconds of film that one second brings (looked at for a second and a quarter, on Apple two and a half) */
        if (more < 3 && s < 1.6 && on.thin) on.thin();
        if ((apple || idle < 2) && (dry > 5 || (more < 1 && s < .88))) b.lighter(true, s < .8);
      }
      eye = setInterval(look, 125); look();
    }
    function mount(Kind, el) {
      var dead = false, b = new Kind(src, {
        moving: function () { if (dead) return; moves = true; if (fine || !c.back.best || !c.back.best()) show(); },
        refused: function () { if (!dead) on.quiet(); },
        fail: function (why) { if (dead) return; dead = true; next(why); }
      }, el);
      c.tried[b.kind] = true; fig.classList.remove('is-on');
      if (c.back && c.back.el.parentNode) c.back.el.parentNode.removeChild(c.back.el);
      c.back = b; if (!el) pic.parentNode.insertBefore(b.el, pic.nextSibling); c.kind = b.kind;
    }
    function next(why) {                               /* this way of playing did not work here: take the other one */
      c.why = why; clearTimeout(slow); var old = c.back; old.sound(false); old.pause();
      if (old.leave) old.leave();
      if (!c.tried.frames && canFrames && force !== 'video') { mount(FrameBack); go(); on.changed(); return; }
      if (!c.tried.video) { mount(VideoBack); go(); on.changed(); return; }
      if (c.back.whole && (why === 'error' || why === 'no file') && !c.blob) { c.blob = true; mount(VideoBack); c.back.whole(); go(); on.changed(); return; }
      on.quiet(); waits(false); fig.classList.remove('is-on'); fig.classList.add('is-still');
    }
    function wait(ms) {                                /* a slow line is no reason to begin again with another file; nothing at all is */
      clearTimeout(slow);
      slow = setTimeout(function () {
        if (!live || document.hidden || fig.classList.contains('is-on')) return;
        if (c.back.coming && c.back.coming()) wait(5000); else next('slow');
      }, ms);
    }
    function go() {
      if (!live) { if (!calm && early) { c.back.unlock(true); guard(); } return; }
      c.back.play(); guard(); clearTimeout(slow); if (fig.classList.contains('is-on')) return;
      waits(true); if (c.back.kind === 'video' && canFrames && !c.tried.frames) wait(9000);
    }
    var early = false;
    if (calm) fig.classList.add('is-still');
    mount(force === 'frames' && canFrames ? FrameBack : force === 'video' ? VideoBack : inline || !canFrames ? VideoBack : FrameBack, force === 'frames' ? null : el);
    if (c.kind !== 'video' && el && el.parentNode) { el.removeAttribute('src'); el.load(); el.parentNode.removeChild(el); }
    c.rest = function () { if (live || !c.back.rest || !c.back.rest()) return; early = fine = moves = false; clearInterval(eye); fig.classList.remove('is-on'); };
    c.easy = function () {                             /* enough of it is here: the line is free for the others */
      var b = c.back; return b.all() || (b.end ? b.end() - b.el.currentTime > (b.best() ? 8 : 5) : b.got() >= 1);
    };
    c.early = function () { if (early || live || calm) return; early = true; c.back.unlock(true); guard(); };      /* the first seconds, before anyone looks */
    c.run = function (yes) { if (yes === live) { if (yes) c.back.play(); return; } live = yes; if (yes) go(); else { clearTimeout(slow); clearInterval(eye); waits(false); c.back.pause(); } };
    c.tap = function () { if (!fig.classList.contains('is-still')) return false; fig.classList.remove('is-still'); c.asked = live = true; if (c.why) { c.tried = {}; c.blob = false; mount(VideoBack); } go(); return true; };
    return c;
  }

  /* ---------- the opening: the hall, slowly ---------- */
  (function () {
    if (calm) return;
    var box = $('#open'), seen = true, none = function () {}, film;
    if (matchMedia('(min-aspect-ratio: 1001/1000)').matches) box.setAttribute('data-src', box.getAttribute('data-src') + '-wide');
    film = player(box, { changed: none, quiet: none, thin: function () { if (window.cityThin) cityThin(); } }, window.cityOpen);       /* the page itself has already sent for it */
    function sync() { film.run(seen && !document.hidden && !root.classList.contains('menu-open')); }
    sync(); watch($('.hero'), function (on) { seen = on; sync(); }, { rootMargin: '-90px 0px 0px' });      /* under the header nobody sees it */
    menuFns.push(sync); document.addEventListener('visibilitychange', sync); addEventListener('pageshow', sync);
    window.cityFilm = film;                            /* for tests */
  })();

  /* ---------- the clips ---------- */
  (function () {
    var vc = $('#vc'), figs = all('.vs', vc), dots = all('.vdots i'), light = all('.amb i'), wide = matchMedia('(min-width: 700px)');
    var cur = 0, loud = false, near = false, heard = false, raf = 0, lock = -1, lockT = 0, tick = 0;

    var clips = figs.map(function (fig, k) {
      return player(fig, {
        changed: function () { sync(); },
        quiet: function () { if (k === cur && loud) { loud = false; paint(); } },
        thin: function () { alone(true); }
      });
    });

    /* the film on the screen comes first: as long as it needs the line, the others keep off it. When enough of it is here, they come too */
    var tend = 0;
    function alone(now) {
      if (window.cityFilm && (now || !clips[cur].easy())) cityFilm.rest();
      if (!wide.matches && (now || clips[cur].back.got() < 1)) clips.forEach(function (c, k) { if (k !== cur) c.rest(); });
      clearInterval(tend); tend = setInterval(function () { if (!near || !clips[cur].easy()) return; clearInterval(tend); clips.forEach(function (c) { c.early(); }); }, 500);
    }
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
        if (run) c.back.sound(loud && heard && k === cur && !open);
      });
      paint();
    }
    function show(k) {
      if (calm && !clips[k].asked) loud = false;       /* with less motion a clip waits for a tap, so it is silent too */
      cur = k;
      figs.forEach(function (f, i) { f.classList.toggle('on', i === k); });
      dots.concat(light).forEach(function (d, i) { d.classList.toggle('on', i % figs.length === k); });
      sync(); if (near) alone();
    }
    function mid(el) { var r = el.getBoundingClientRect(); return r.left + r.width / 2; }
    function goTo(k) {
      k = (k + figs.length) % figs.length; show(k); if (wide.matches) return;
      lock = k; clearTimeout(lockT); lockT = setTimeout(function () { lock = -1; vc.dispatchEvent(new Event('scroll')); }, 1000);
      vc.scrollTo({ left: vc.scrollLeft + mid(figs[k]) - mid(vc), behavior: calm ? 'auto' : 'smooth' });   /* scrollBy would stop at the clip in between */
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
        if (yes && !heard) heard = asked = true; loud = yes; if (k !== cur) show(k); else sync();
      });
    });

    function line() {
      figs.forEach(function (f, k) { if (wide.matches || k === cur) $('.vbar i', f).style.transform = 'scaleX(' + Math.min(1, clips[k].back.at()).toFixed(4) + ')'; });
      raf = near ? requestAnimationFrame(line) : 0;
    }
    var steps = [], told = false, asked = false; for (var q = 0; q < 51; q++) steps.push(q / 50);
    watch(vc, function (on, part) {                    /* what counts is the picture itself, as much of it as the bar above does not cover */
      var r = $('.vbox', figs[cur]).getBoundingClientRect(), top = hdr.offsetHeight, low = r.bottom - top, was = near, full = part === 1;
      var n = on && part >= .06 && (full || low > r.height * .06), much = full || Math.min(low, innerHeight - r.top, innerHeight - top) > Math.min(r.height * .25, innerHeight * .3);
      if (!n || much) asked = false;
      if (told && n === near && heard === (n && (much || asked))) return;
      told = true; near = n; heard = n && (much || asked);                      /* the voice needs more of it than a strip at the edge, unless that strip itself was tapped */
      if (near && !raf) raf = requestAnimationFrame(line); sync(); if (near && !was) alone();
    }, { threshold: steps });
    /* the first seconds of both clips come in ahead of time: the first as soon as the opening runs well or the visitor sets off, the second after it */
    var off = 0, first = $('#open img');
    function stills() { all('.vbox img').forEach(function (i) { i.loading = 'eager'; }); }       /* the pictures of the page: right after the big one */
    if (first && !first.complete) first.addEventListener('load', stills); else stills();
    function ahead() {
      if (off) return; off = 1; stills(); clips[cur].early();
      var n = 0, was = -1, still = 0, t = setInterval(function () {
        var b = clips[cur].back, end = b.end ? b.end() : 0; still = end > was + .01 ? 0 : still + 1; was = end;
        if (near || clips[cur].easy() || (b.got() >= 1 && still > 5) || ++n > 40) { clearInterval(t); if (!near) clips.forEach(function (c) { c.early(); }); }
      }, 250);
    }
    function look(n, was) {
      var f = window.cityFilm, b = !!(f && f.back.best && f.back.best()); if (off) return;
      if (was && !b) n = Math.min(n, 4);                                        /* the light one has begun just now: it comes first */
      if (!f || (b ? f.easy() || n > 24 : f.back.all() || n > 8)) ahead(); else setTimeout(look, 250, f.back.got() >= 1 ? n + 1 : n + .5, b);
    }
    look(0);
    window.cityThin = function () {                    /* the opening film runs short: the clips keep off the line until it has enough again */
      var some = false; if (near || !off) return;
      clips.forEach(function (c) { if (!c.easy()) { c.rest(); some = true; } });
      if (some) { off = 0; look(0); }
    };
    addEventListener('scroll', function go() { if (scrollY > innerHeight * .25) { removeEventListener('scroll', go); ahead(); } }, { passive: true });
    menuFns.push(sync); document.addEventListener('visibilitychange', function () { if (document.hidden) { loud = false; clips.forEach(function (c) { c.back.pause(); }); } sync(); }); addEventListener('pageshow', sync);
    if (wide.addEventListener) wide.addEventListener('change', function () { sync(); if (!wide.matches) vc.scrollLeft += mid(figs[cur]) - mid(vc); });
    window.cityClips = clips;                          /* for tests */
  })();
  document.addEventListener('touchstart', function () {}, { passive: true });     /* lets Safari show the pressed look */
})();
