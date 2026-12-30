/* the clips: two lit doorways in the dark hall */
(function () {
  'use strict';

  var films = window.cityClips, box = document.getElementById('clips'), vc = document.getElementById('vc');
  if (!films || !window.ResizeObserver || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (getComputedStyle(box.querySelector('.fc-turn')).position !== 'relative') return;      /* fx.css is not there */
  var all = function (s) { return [].slice.call(box.querySelectorAll(s)); };
  var has = function (el, c) { return el.classList.contains(c); };
  var one = function (v) { return Math.max(0, Math.min(1, v)); };
  var add = function (el, where, html) { el.insertAdjacentHTML(where, html); };
  var canvas = function (w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d'); };
  add(vc, 'beforebegin', '<div class="fc-hall" aria-hidden="true"><div class="fc-wall"><div class="fc-air"></div></div><i class="fc-line"></i></div>');
  add(all('.vdots')[0], 'beforeend', '<b class="fc-dot"></b>'); add(all('.vnav')[0], 'beforeend', '<span class="fc-names" aria-hidden="true"></span>');
  var figs = all('.vs'), turns = all('.fc-turn'), pics = all('.vbox'), hall = all('.fc-hall')[0], air = all('.fc-air')[0], dot = all('.fc-dot')[0], names = all('.fc-names')[0];
  var wide = matchMedia('(min-width: 900px)');

  /* the light of a film: 12 x 21 points of it. Its edges shine on the wall, its lower half on the floor. Enlarged by the browser it is soft */
  var W = 56, H = 61, CW = 24, CH = 43, TOP = 8, FLOOR = 51, PW = 12, PH = 21, mask = canvas(W, H), mix = canvas(PW, 1);
  (function () {      /* strong at the clip, then it falls off quickly */
    var px = mask.createImageData(W, H), x, y, d, t;
    var fall = function (far, half, end) { return Math.max(0, Math.exp(-far / half) - Math.exp(-end / half)); };
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      d = Math.abs(x + .5 - W / 2) - CW / 2; t = y + .5 - FLOOR;
      px.data[(y * W + x) * 4 + 3] = 255 * (t < 0 ? fall(Math.hypot(Math.max(0, d), 1.9 * Math.max(0, TOP - y - .5)), 4, 15.5) : .8 * fall(t, 3.4, H - FLOOR) * one((3 + 1.3 * t - d) / (4 + t)));
    }
    mask.putImageData(px, 0, 0);
  })();
  var lights = figs.map(function (f) {
    var g = canvas(W, H); g.canvas.className = 'fc-glow'; air.appendChild(g.canvas);
    return { g: g, css: g.canvas.style, t: canvas(PW, PH), img: f.querySelector('img'), power: 0, mix: 1 };
  });
  function shine(k) {
    var L = lights[k], g = L.g, p = L.t.canvas, v = films[k].back.el, i;
    if (!has(figs[k], 'is-on') || !v.getContext && v.readyState < 2) v = L.img;
    if (v === L.img && !v.naturalWidth) return;
    L.t.globalAlpha = L.mix; L.mix = .42;
    try { L.t.drawImage(v, 0, 0, PW, PH); } catch (e) { return; }
    g.globalCompositeOperation = 'copy'; g.drawImage(p, 12, 1, CW + 8, CH + 9);
    g.globalCompositeOperation = 'source-over';
    g.drawImage(p, 0, 0, 3, PH, 0, 1, 18, CH + 9); g.drawImage(p, PW - 3, 0, 3, PH, W - 18, 1, 18, CH + 9);
    for (i = 0; i < 4; i++) { mix.globalAlpha = 1 / (i + 1); mix.drawImage(p, 0, 11 + 3 * i, PW, 1, 0, 0, PW, 1); }
    g.drawImage(mix.canvas, 0, FLOOR, W, H - FLOOR);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = '#FFDCB0'; g.fillRect(0, 0, W, H);      /* the walls are black and gold */
    g.globalCompositeOperation = 'destination-in'; g.drawImage(mask.canvas, 0, 0);
  }

  /* one doorway, d pixels from the middle: turned, further back, darker. In the middle: no transform at all */
  var far = [], over = -1;
  function stand(k, d, deg, back, light, power) {
    var L = lights[k]; L.power = power;
    turns[k].style.transform = deg ? 'translateX(' + -d + 'px) perspective(' + (wide.matches ? 1500 : 700) + 'px) translate3d(' + d + 'px,0,' + -back + 'px) rotateY(' + (d > 0 ? -deg : deg) + 'deg)' : 'none';
    pics[k].style.opacity = light; L.css.transform = 'translate3d(' + d + 'px,0,0)';
    L.css.opacity = power * (has(figs[k], 'is-wait') ? .38 : 1);      /* on its way: little light */
  }
  function place() {
    var x = vc.scrollLeft, front = over, u;
    if (wide.matches) {      /* the one with sound or under the mouse comes to the front */
      if (front < 0) figs.forEach(function (f, k) { if (has(f, 'is-sound')) front = k; });
      figs.forEach(function (f, k) { stand(k, far[k], k === front ? 0 : front < 0 ? 13 : 24, front < 0 ? 40 : 130, 1, front < 0 || k === front ? 1 : .5); });
      return;
    }
    figs.forEach(function (f, k) { var d = far[k] - x; u = Math.min(1, Math.abs(d / (far[1] - far[0]))); if (u < .004) u = 0; stand(k, d, 48 * u, 110 * u, 1 - .5 * u, 1 - u); });
    u = one((x - far[0]) / (far[1] - far[0])); dot.style.transform = 'translateX(' + -15 * u + 'px) scaleX(' + (1 + .4 * Math.sin(u * Math.PI)) + ')';
  }
  function measure() {      /* only when the window changes */
    var at = function (el) { return el.getBoundingClientRect(); }, mid = function (el) { return at(el).left + at(el).width / 2; };
    var w = turns[0].offsetWidth, h = turns[0].offsetHeight, top = at(figs[0]).top - at(hall).top;
    far = figs.map(function (f) { return mid(f) - mid(vc) + (wide.matches ? 0 : vc.scrollLeft); });
    hall.style.setProperty('--fc-y', Math.round(top + h) + 'px');
    air.style.cssText = 'left:' + (mid(vc) - at(hall).left - w / 2) + 'px;top:' + top + 'px;width:' + w + 'px;height:' + h + 'px';
    place();
  }
  vc.addEventListener('scroll', place, { passive: true });

  /* tells the dust in the air that a light went on */
  function dust(k, power, y) {
    var r = figs[k].getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    document.dispatchEvent(new CustomEvent('city-light', { detail: { x: one((r.left + r.width / 2) / innerWidth), y: one((r.top + r.height * y) / innerHeight), power: power } }));
  }

  /* a name in letters of light; on a phone it stands still between the arrows */
  function letters(word) {
    var i = 0; return '<span class="fc-name" aria-hidden="true">' + word.replace(/\S/g, function (l) { return '<i style="--fc-i:' + i++ + '">' + l + '</i>'; }) + '</span>';
  }
  figs.forEach(function (f, k) {
    var cap = f.querySelector('figcaption'), word = cap.textContent, was = '', L = lights[k];
    cap.innerHTML = '<span class="fc-sr">' + word + '</span>' + letters(word); add(names, 'beforeend', letters(word));
    add(pics[k], 'beforebegin', '<i class="fc-lamp"></i><i class="fc-rim"><b><i></i></b><b><i></i></b></i><i class="fc-flash"></i><i class="fc-plate"></i>');
    add(f.querySelector('.vsnd'), 'beforeend', '<b class="fc-bars"><i></i><i></i><i></i><i></i></b>');
    function look() {
      if (f.className === was) return;
      names.children[k].classList.toggle('fc-now', has(f, 'on')); place();
      if (has(f, 'is-on') && !/is-on/.test(was)) { L.g.canvas.classList.add('fc-on'); dust(k, .8, .5); }      /* the film is here: its light goes on */
      was = f.className;
    }
    new MutationObserver(look).observe(f, { attributes: true, attributeFilter: ['class'] }); look();
    if (L.img.complete) shine(k); else L.img.addEventListener('load', function () { shine(k); });
    f.onpointermove = function (e) {      /* the light on the rim follows the mouse */
      if (e.pointerType !== 'mouse' || !wide.matches) return;
      var r = pics[k].getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5, m = Math.max(Math.abs(x), Math.abs(y), .01) / 500;
      turns[k].firstChild.style.transform = 'translate(' + x / m + '%,' + y / m + '%)';
      over = k; f.classList.add('fc-hand');
    };
    f.onpointerleave = function () { over = -1; f.classList.remove('fc-hand'); };
  });
  /* seven times a second, only while someone can see it, less often where it costs too much */
  var timer = 0, begun = false, next = 0, cost = 0;
  function beat() {
    var lit = [], t = performance.now(); lights.forEach(function (L, k) { if (L.power > .02) lit.push(k); });
    if (lit.length && !document.hidden && !has(document.documentElement, 'menu-open')) { shine(lit[++next % lit.length]); cost += (performance.now() - t - cost) * .2; }
    timer = setTimeout(beat, Math.max(145 / (lit.length || 1), cost * 40));
  }
  function see(on, part) {
    box.classList.toggle('fc-see', on); clearTimeout(timer); if (on) beat();
    if (!on || begun || part < .19) return; begun = true; if (!has(box, 'fc-dark')) return;
    box.classList.remove('fc-dark'); box.classList.add('fc-go'); dust(0, .5, .9);          /* the lights go on */
    setTimeout(function () { dust(0, 1, .8); }, 1200); setTimeout(function () { box.classList.remove('fc-go'); }, 3200);
  }
  var r = vc.getBoundingClientRect();
  box.classList.add('fc-js'); if (r.top > innerHeight || r.bottom < 0) box.classList.add('fc-dark');      /* who is already here keeps what he sees */
  measure(); new ResizeObserver(measure).observe(hall);
  new IntersectionObserver(function (e) { e = e[e.length - 1]; see(e.isIntersecting, e.intersectionRatio); }, { threshold: [0, .2] }).observe(hall);
})();
