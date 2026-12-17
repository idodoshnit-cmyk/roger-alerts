/* נרקיס, מרקוס – משרד עורכי דין ונוטריון | site.js
   No third-party scripts, no tracking. Accessibility preferences are kept in localStorage only. */
(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.add('js');

  /* ---------- Accessibility preferences (applied ASAP) ---------- */
  var A11Y_KEY = 'nm-a11y';
  var prefs = {};
  try { prefs = JSON.parse(localStorage.getItem(A11Y_KEY) || '{}') || {}; } catch (e) { prefs = {}; }
  var TOGGLES = ['contrast', 'gray', 'links', 'readable', 'spacing', 'cursor', 'headings', 'nomotion'];
  function applyPrefs() {
    TOGGLES.forEach(function (k) { doc.classList.toggle('a11y-' + k, !!prefs[k]); });
    doc.classList.remove('a11y-fs-1', 'a11y-fs-2', 'a11y-fs-3');
    if (prefs.fs) doc.classList.add('a11y-fs-' + prefs.fs);
  }
  function savePrefs() { try { localStorage.setItem(A11Y_KEY, JSON.stringify(prefs)); } catch (e) {} }
  applyPrefs();

  function ready(fn) { if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }

  ready(function () {
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function motionOff() { return reduce || doc.classList.contains('a11y-nomotion'); }

    /* ---------- Header state, reading progress, quick bar ---------- */
    var header = document.querySelector('.site-header');
    var hero = document.querySelector('.hero, .page-hero');
    var progress = document.querySelector('.progress');
    var quickbar = document.querySelector('.quickbar');
    var ticking = false;
    function onScroll() {
      ticking = false;
      var y = window.scrollY || window.pageYOffset;
      if (header) {
        var heroEnd = hero ? hero.offsetTop + hero.offsetHeight - header.offsetHeight : 0;
        var past = !hero || y >= heroEnd;
        header.classList.toggle('is-light', past);
        header.classList.toggle('is-dark', !past && y > 10);
      }
      if (progress) {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.setProperty('--p', max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
      }
      if (quickbar) quickbar.classList.toggle('is-shown', y > window.innerHeight * 0.6);
      /* Decorative elements that turn with the scroll (beige version's seal); never on their own */
      for (var s = 0; s < spins.length; s++) spins[s].style.setProperty('--r', motionOff() ? '0deg' : (y * 0.12).toFixed(1) + 'deg');
    }
    var spins = document.querySelectorAll('[data-spin]');
    function requestScroll() { if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); } }
    onScroll();
    window.addEventListener('scroll', requestScroll, { passive: true });
    window.addEventListener('resize', requestScroll);

    /* ---------- Full-screen menu (modal dialog) ---------- */
    var menu = document.getElementById('site-menu');
    var opener = document.querySelector('.site-header .menu-btn');
    var closer = menu ? menu.querySelector('.menu-close') : null;
    var closeTimer;
    function focusables() {
      return Array.prototype.filter.call(menu.querySelectorAll('a[href],button:not([disabled])'), function (el) { return el.offsetParent !== null; });
    }
    function setBackgroundInert(on) {
      Array.prototype.forEach.call(document.body.children, function (el) {
        if (el === menu || el.tagName === 'SCRIPT') return;
        if (on) { el.setAttribute('inert', ''); } else { el.removeAttribute('inert'); }
      });
    }
    function setMenu(open, returnFocus) {
      if (!menu || !opener) return;
      clearTimeout(closeTimer);
      opener.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.classList.toggle('menu-open', open);
      setBackgroundInert(open);
      if (open) {
        menu.hidden = false;
        void menu.offsetWidth; // let the closed clip-path paint before opening
        menu.classList.add('is-open');
        var current = menu.querySelector('.menu-nav [aria-current]') || menu.querySelector('.menu-nav a');
        if (current) current.focus({ preventScroll: true });
      } else {
        menu.classList.remove('is-open');
        if (motionOff()) menu.hidden = true;
        else closeTimer = setTimeout(function () { menu.hidden = true; }, 850);
        if (returnFocus) opener.focus({ preventScroll: true });
      }
    }
    if (menu && opener) {
      opener.addEventListener('click', function () { setMenu(true); });
      if (closer) closer.addEventListener('click', function () { setMenu(false, true); });
      menu.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { e.preventDefault(); setMenu(false, true); return; }
        if (e.key !== 'Tab') return;
        var items = focusables(); if (!items.length) return;
        var first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      });
      /* Same-page links (e.g. "#areas") close the menu before scrolling */
      menu.addEventListener('click', function (e) {
        var a = e.target.closest('a[href*="#"]');
        if (a && a.pathname === location.pathname) setMenu(false);
      });
    }

    /* ---------- Intro overlay (home, once per visit) ---------- */
    var intro = document.querySelector('.intro');
    if (intro) {
      if (doc.classList.contains('has-intro')) setTimeout(function () { intro.remove(); }, 2700);
      else intro.remove();
    }

    /* ---------- Books strip: drag, buttons, progress ---------- */
    document.querySelectorAll('[data-strip]').forEach(function (strip) {
      var ui = strip.nextElementSibling && strip.nextElementSibling.querySelector('.strip-ui');
      var bar = ui ? ui.querySelector('.strip-bar') : null;
      var prev = ui ? ui.querySelector('[data-strip-prev]') : null;
      var next = ui ? ui.querySelector('[data-strip-next]') : null;
      var rtl = getComputedStyle(strip).direction === 'rtl';
      function pos() { return Math.abs(strip.scrollLeft); }
      function maxPos() { return Math.max(0, strip.scrollWidth - strip.clientWidth); }
      function update() {
        var m = maxPos(), p = pos();
        var view = strip.scrollWidth ? strip.clientWidth / strip.scrollWidth : 1;
        if (bar) bar.style.setProperty('--p', m > 0 ? (view + (1 - view) * (p / m)).toFixed(4) : 1);
        if (prev) prev.disabled = p <= 2;
        if (next) next.disabled = p >= m - 2;
      }
      function step(dir) {
        var card = strip.querySelector('.book');
        var gap = parseFloat(getComputedStyle(strip).columnGap) || 0;
        var w = card ? card.getBoundingClientRect().width + gap : strip.clientWidth * 0.8;
        var by = Math.max(w, Math.floor(strip.clientWidth / w) * w) * dir;
        strip.scrollBy({ left: rtl ? -by : by, behavior: motionOff() ? 'auto' : 'smooth' });
      }
      if (prev) prev.addEventListener('click', function () { step(-1); });
      if (next) next.addEventListener('click', function () { step(1); });
      strip.addEventListener('scroll', function () { window.requestAnimationFrame(update); }, { passive: true });
      window.addEventListener('resize', update);
      update();
      /* Mouse drag (touch and trackpads scroll natively) */
      var down = false, moved = false, startX = 0, startLeft = 0;
      strip.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        down = true; moved = false; startX = e.clientX; startLeft = strip.scrollLeft;
      });
      window.addEventListener('pointermove', function (e) {
        if (!down) return;
        var dx = e.clientX - startX;
        if (!moved && Math.abs(dx) > 6) { moved = true; strip.classList.add('is-dragging'); }
        if (moved) { e.preventDefault(); strip.scrollLeft = startLeft - dx; }
      });
      window.addEventListener('pointerup', function () {
        if (!down) return; down = false;
        if (moved) setTimeout(function () { strip.classList.remove('is-dragging'); }, 0);
      });
      strip.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    });

    /* ---------- Reveal on scroll ---------- */
    var reveals = document.querySelectorAll('.reveal');
    if (!reduce && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); } });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      reveals.forEach(function (el) { io.observe(el); });
    } else {
      reveals.forEach(function (el) { el.classList.add('is-visible'); });
    }

    /* ---------- Accessibility widget ---------- */
    var aBtn = document.querySelector('.a11y-toggle');
    var panel = document.getElementById('a11y-panel');
    function openPanel(open) {
      if (!aBtn || !panel) return;
      panel.hidden = !open;
      aBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) { var h = panel.querySelector('h2'); if (h) h.focus(); } else aBtn.focus();
    }
    function syncButtons() {
      if (!panel) return;
      panel.querySelectorAll('[data-a11y]').forEach(function (b) {
        var k = b.getAttribute('data-a11y');
        if (TOGGLES.indexOf(k) > -1) b.setAttribute('aria-pressed', prefs[k] ? 'true' : 'false');
      });
      var fsState = panel.querySelector('[data-fs-state]');
      if (fsState) fsState.textContent = ['100%', '112%', '125%', '144%'][prefs.fs || 0];
    }
    if (aBtn && panel) {
      aBtn.addEventListener('click', function () { openPanel(panel.hidden); });
      panel.querySelector('.a11y-close').addEventListener('click', function () { openPanel(false); });
      panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); openPanel(false); } });
      panel.addEventListener('click', function (e) {
        var b = e.target.closest('[data-a11y]'); if (!b) return;
        var k = b.getAttribute('data-a11y');
        if (k === 'fs-up') prefs.fs = Math.min(3, (prefs.fs || 0) + 1);
        else if (k === 'fs-down') prefs.fs = Math.max(0, (prefs.fs || 0) - 1);
        else if (k === 'reset') prefs = {};
        else prefs[k] = !prefs[k];
        applyPrefs(); savePrefs(); syncButtons();
        var live = document.getElementById('a11y-live');
        if (live) live.textContent = k === 'reset' ? 'הגדרות הנגישות אופסו' : 'ההגדרה עודכנה';
      });
      syncButtons();
    }

    /* ---------- Knowledge center: filter + search ---------- */
    var list = document.querySelector('[data-articles]');
    if (list) {
      var items = Array.prototype.slice.call(list.querySelectorAll('li'));
      var chips = document.querySelectorAll('[data-filter]');
      var q = document.getElementById('article-search');
      var status = document.getElementById('results-status');
      var empty = document.getElementById('no-results');
      var current = 'all';
      var params = new URLSearchParams(location.search);
      if (params.get('cat')) current = params.get('cat');
      if (params.get('q') && q) q.value = params.get('q');
      var norm = function (s) { return (s || '').replace(/[\u0591-\u05C7"'״׳\-–]/g, '').replace(/\s+/g, ' ').trim().toLowerCase(); };
      function run() {
        var term = norm(q ? q.value : '');
        var n = 0;
        items.forEach(function (li) {
          var okCat = current === 'all' || li.getAttribute('data-cat') === current;
          var okQ = !term || norm(li.textContent).indexOf(term) > -1;
          var show = okCat && okQ; li.hidden = !show; if (show) n++;
        });
        chips.forEach(function (c) { c.setAttribute('aria-pressed', c.getAttribute('data-filter') === current ? 'true' : 'false'); });
        if (status) status.textContent = n === 1 ? 'נמצא מאמר אחד' : 'נמצאו ' + n + ' מאמרים';
        if (empty) empty.hidden = n !== 0;
      }
      chips.forEach(function (c) { c.addEventListener('click', function () { current = c.getAttribute('data-filter'); run(); }); });
      if (q) {
        var t; q.addEventListener('input', function () { clearTimeout(t); t = setTimeout(run, 180); });
        q.closest('form') && q.closest('form').addEventListener('submit', function (e) { e.preventDefault(); run(); });
      }
      run();
    }

    /* ---------- Print / share on article pages ---------- */
    document.querySelectorAll('[data-print]').forEach(function (b) { b.addEventListener('click', function () { window.print(); }); });
    document.querySelectorAll('[data-share]').forEach(function (b) {
      b.addEventListener('click', function () {
        var data = { title: document.title, url: location.href };
        if (navigator.share) { navigator.share(data).catch(function () {}); }
        else if (navigator.clipboard) {
          navigator.clipboard.writeText(location.href).then(function () {
            var s = b.querySelector('span'); if (s) { var o = s.textContent; s.textContent = 'הקישור הועתק'; setTimeout(function () { s.textContent = o; }, 2200); }
          });
        }
      });
    });

    /* ---------- Contact form ---------- */
    document.querySelectorAll('form[data-contact]').forEach(function (form) {
      var statusEl = form.querySelector('.form-status');
      var messages = {
        valueMissing: 'שדה חובה – נא למלא',
        typeMismatch: 'נא להזין כתובת דואר אלקטרוני תקינה',
        patternMismatch: 'נא להזין מספר טלפון תקין (ספרות בלבד, 9–10 ספרות)',
        consent: 'יש לאשר את מדיניות הפרטיות כדי שנוכל לחזור אליך'
      };
      function fieldError(input) {
        var err = document.getElementById(input.getAttribute('aria-describedby').split(' ').filter(function (id) { return /-err$/.test(id); })[0]);
        var v = input.validity, msg = '';
        if (!v.valid) {
          if (input.type === 'checkbox') msg = messages.consent;
          else if (v.valueMissing) msg = messages.valueMissing;
          else if (v.typeMismatch) msg = messages.typeMismatch;
          else if (v.patternMismatch) msg = messages.patternMismatch;
          else msg = 'ערך לא תקין';
        }
        input.setAttribute('aria-invalid', msg ? 'true' : 'false');
        if (err) err.textContent = msg;
        return !msg;
      }
      var inputs = form.querySelectorAll('input[aria-describedby],textarea[aria-describedby],select[aria-describedby]');
      inputs.forEach(function (i) {
        i.addEventListener('blur', function () { if (i.value || i.type === 'checkbox') fieldError(i); });
        i.addEventListener('input', function () { if (i.getAttribute('aria-invalid') === 'true') fieldError(i); });
        i.addEventListener('change', function () { if (i.type === 'checkbox') fieldError(i); });
      });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var firstBad = null;
        inputs.forEach(function (i) { if (!fieldError(i) && !firstBad) firstBad = i; });
        statusEl.className = 'form-status';
        if (firstBad) {
          statusEl.classList.add('err');
          statusEl.textContent = 'לא ניתן לשלוח את הטופס: יש לתקן את השדות המסומנים.';
          firstBad.focus();
          return;
        }
        if (form.querySelector('.hp input') && form.querySelector('.hp input').value) return; // spam trap
        var fd = new FormData(form);
        var endpoint = form.getAttribute('data-endpoint');
        var btn = form.querySelector('button[type="submit"]');
        btn.disabled = true; btn.setAttribute('aria-busy', 'true');
        function done(ok) {
          btn.disabled = false; btn.removeAttribute('aria-busy');
          statusEl.classList.add(ok ? 'ok' : 'err');
          statusEl.textContent = ok
            ? 'תודה, פנייתך התקבלה. נחזור אליך בהקדם האפשרי.'
            : 'אירעה תקלה בשליחה. נשמח אם תפנו אלינו בטלפון 03-5753430 או בדוא"ל shlomi@shlomi-narkis.co.il';
          statusEl.focus();
          if (ok) form.reset();
        }
        if (endpoint) {
          fetch(endpoint, { method: 'POST', body: fd, headers: { 'Accept': 'application/json' } })
            .then(function (r) { done(r.ok); }).catch(function () { done(false); });
        } else {
          /* No server endpoint configured yet: open the visitor's mail client with the details pre-filled. */
          var body = 'שם: ' + (fd.get('name') || '') + '\nטלפון: ' + (fd.get('phone') || '') + '\nדוא"ל: ' + (fd.get('email') || '') +
            '\nנושא: ' + (fd.get('topic') || '') + '\n\n' + (fd.get('message') || '');
          location.href = 'mailto:shlomi@shlomi-narkis.co.il?subject=' + encodeURIComponent('פנייה מהאתר – ' + (fd.get('name') || '')) + '&body=' + encodeURIComponent(body);
          btn.disabled = false; btn.removeAttribute('aria-busy');
          statusEl.classList.add('ok');
          statusEl.textContent = 'נפתחה תוכנת הדואר שלך עם פרטי הפנייה – יש ללחוץ "שליחה" כדי להשלים.';
          statusEl.focus();
        }
      });
    });

    /* ---------- Footer year ---------- */
    document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
  });
})();
