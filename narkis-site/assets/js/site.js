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
    updateCompact();
  }
  /* Drawer navigation below 1180px, scaled by the chosen text size (root font-size does not move media queries) */
  var FS_SCALE = [1, 1.125, 1.25, 1.4375];
  function updateCompact() {
    doc.classList.toggle('nav-compact', window.innerWidth <= 1180 * (FS_SCALE[prefs.fs || 0] || 1));
  }
  function savePrefs() { try { localStorage.setItem(A11Y_KEY, JSON.stringify(prefs)); } catch (e) {} }
  applyPrefs();

  function ready(fn) { if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }

  ready(function () {
    /* ---------- Header state ---------- */
    var header = document.querySelector('.site-header');
    var onScroll = function () { if (header) header.classList.toggle('is-scrolled', window.scrollY > 8); };
    onScroll(); window.addEventListener('scroll', onScroll, { passive: true });

    /* ---------- Mobile navigation ---------- */
    var toggle = document.querySelector('.menu-toggle');
    var nav = document.getElementById('site-nav');
    var backdrop = document.querySelector('.nav-backdrop');
    function setNav(open, returnFocus) {
      if (!toggle || !nav) return;
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'סגירת תפריט הניווט' : 'פתיחת תפריט הניווט');
      nav.classList.toggle('is-open', open);
      if (backdrop) backdrop.classList.toggle('is-open', open);
      document.body.classList.toggle('nav-open', open);
      if (open) { var first = nav.querySelector('a'); if (first) first.focus(); }
      else if (returnFocus) toggle.focus();
    }
    if (toggle && nav) {
      toggle.addEventListener('click', function () { setNav(toggle.getAttribute('aria-expanded') !== 'true'); });
      if (backdrop) backdrop.addEventListener('click', function () { setNav(false, true); });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') setNav(false, true);
      });
      nav.addEventListener('keydown', function (e) {
        if (e.key !== 'Tab' || toggle.getAttribute('aria-expanded') !== 'true') return;
        var items = nav.querySelectorAll('a,button');
        var first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); toggle.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); toggle.focus(); }
      });
      window.addEventListener('resize', function () { updateCompact(); if (!doc.classList.contains('nav-compact')) setNav(false); });
    }

    /* ---------- Reveal on scroll ---------- */
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
