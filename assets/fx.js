// Site Doctor interface effects: hero depth (pointer, touch, device tilt), header nav indicator, language menu.
// Plain JS, no dependencies. Everything here is decoration on top of working HTML: without it the page still works.
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v) { return Math.max(-1, Math.min(1, v)); };

  // ---------- Hero depth: layers move by their --d depth, the scene tilts toward the pointer
  function initDepth() {
    var scene = document.getElementById('scene'), hero = document.getElementById('audit');
    if (!scene || !hero || reduce) return;
    var tx = 0, ty = 0, x = 0, y = 0, raf = 0, visible = true, lastInput = 0;
    function aim(cx, cy) {
      var r = scene.getBoundingClientRect();
      tx = clamp((cx - (r.left + r.width / 2)) / (r.width / 1.6));
      ty = clamp((cy - (r.top + r.height / 2)) / (r.height / 1.6));
      lastInput = performance.now();
      run();
    }
    function frame(now) {
      raf = 0;
      if (now - lastInput > 2200) { // no input: a slow idle drift so the scene never looks pasted on
        tx = Math.sin(now / 2600) * 0.35;
        ty = Math.cos(now / 3400) * 0.25;
      }
      x += (tx - x) * 0.075; // critically damped follow: smooth, no overshoot
      y += (ty - y) * 0.075;
      scene.style.transform = 'perspective(1400px) rotateX(' + (y * -6).toFixed(3) + 'deg) rotateY(' + (x * 8).toFixed(3) + 'deg)';
      for (var i = 0; i < layers.length; i++) {
        var d = layers[i].d;
        layers[i].el.style.translate = (x * d * 22).toFixed(2) + 'px ' + (y * d * 16).toFixed(2) + 'px';
      }
      if (visible) run();
    }
    function run() { if (!raf && visible) raf = requestAnimationFrame(frame); }
    var layers = [].map.call(scene.querySelectorAll('.ly'), function (el) {
      return { el: el, d: parseFloat(getComputedStyle(el).getPropertyValue('--d')) || 1 };
    });
    hero.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' || e.pointerType === 'pen') aim(e.clientX, e.clientY); });
    hero.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { tx = 0; ty = 0; } });
    hero.addEventListener('touchstart', function (e) { var t = e.touches[0]; aim(t.clientX, t.clientY); }, { passive: true });
    hero.addEventListener('touchmove', function (e) { var t = e.touches[0]; aim(t.clientX, t.clientY); }, { passive: true });
    // Phones that report tilt without a permission prompt (most Android browsers): tilt the phone, the scene follows
    window.addEventListener('deviceorientation', function (e) {
      if (e.gamma == null || e.beta == null) return;
      tx = clamp(e.gamma / 22); ty = clamp((e.beta - 40) / 22);
      lastInput = performance.now(); run();
    }, { passive: true });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; run(); }).observe(scene);
    }
    run();
  }

  // ---------- Header: a pill that follows the hovered nav link
  function initNav() {
    var nav = document.querySelector('.nav'), ind = nav && nav.querySelector('.nav-ind');
    if (!nav || !ind) return;
    var links = nav.querySelectorAll('a');
    function place(a) {
      ind.style.width = a.offsetWidth + 'px';
      ind.style.transform = 'translateX(' + a.offsetLeft + 'px)';
    }
    [].forEach.call(links, function (a) {
      a.addEventListener('pointerenter', function () {
        if (!nav.classList.contains('hot')) { ind.style.transition = 'none'; place(a); ind.offsetWidth; ind.style.transition = ''; }
        nav.classList.add('hot'); place(a);
      });
      a.addEventListener('focus', function () { nav.classList.add('hot'); place(a); });
      a.addEventListener('blur', function () { nav.classList.remove('hot'); });
    });
    nav.addEventListener('pointerleave', function () { nav.classList.remove('hot'); });
  }

  // ---------- Language menu: a real listbox over the native select (which stays as the source of truth)
  function initLang() {
    var sel = document.getElementById('lang-select'), btn = document.getElementById('lang-btn'),
        menu = document.getElementById('lang-menu'), cur = document.getElementById('lang-cur');
    var LANGS = window.LANGS;
    if (!sel || !btn || !menu || !LANGS) return;
    var codes = Object.keys(LANGS), opts = [], open = false, closeTimer = 0;

    codes.forEach(function (code, i) {
      var li = document.createElement('li');
      li.id = 'lo-' + code; li.setAttribute('role', 'option'); li.tabIndex = -1; li.dataset.code = code;
      li.style.setProperty('--i', i);
      var n = document.createElement('span'); n.className = 'ln'; n.lang = code; n.dir = LANGS[code].dir; n.textContent = LANGS[code].name;
      var c = document.createElement('span'); c.className = 'lc'; c.textContent = code.toUpperCase(); c.setAttribute('aria-hidden', 'true');
      li.appendChild(n); li.appendChild(c);
      li.addEventListener('click', function () { choose(code); });
      menu.appendChild(li); opts.push(li);
    });
    sel.classList.add('sr-only'); sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
    btn.hidden = false;
    document.body.appendChild(menu); // out of the header's glass layer, so it can sit fixed to the viewport
    var narrow = window.matchMedia('(max-width: 640px)');
    function place() {
      if (narrow.matches) { menu.style.top = menu.style.left = menu.style.right = ''; return; }
      var r = btn.getBoundingClientRect(), rtl = document.documentElement.dir === 'rtl';
      menu.style.top = (r.bottom + 10) + 'px';
      if (rtl) { menu.style.left = r.left + 'px'; menu.style.right = 'auto'; }
      else { menu.style.right = (document.documentElement.clientWidth - r.right) + 'px'; menu.style.left = 'auto'; }
    }
    window.addEventListener('resize', function () { if (open) place(); });

    function sync() {
      var code = document.documentElement.lang || 'en';
      if (!LANGS[code]) code = 'en';
      cur.textContent = LANGS[code].name;
      btn.setAttribute('data-code', code.toUpperCase());
      opts.forEach(function (o) { o.setAttribute('aria-selected', String(o.dataset.code === code)); });
    }
    sync();
    new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

    function focusOpt(i) { i = (i + opts.length) % opts.length; opts[i].focus(); }
    function indexOfFocus() { return opts.indexOf(document.activeElement); }
    function show() {
      if (open) return;
      open = true; clearTimeout(closeTimer);
      place(); menu.hidden = false; menu.offsetWidth; // commit the closed state, then animate to open
      menu.classList.add('open'); btn.setAttribute('aria-expanded', 'true');
      var at = opts.findIndex(function (o) { return o.getAttribute('aria-selected') === 'true'; });
      focusOpt(at < 0 ? 0 : at);
      document.addEventListener('pointerdown', outside, true);
    }
    function hide(refocus) {
      if (!open) return;
      open = false; menu.classList.remove('open'); btn.setAttribute('aria-expanded', 'false');
      document.removeEventListener('pointerdown', outside, true);
      closeTimer = setTimeout(function () { if (!open) menu.hidden = true; }, reduce ? 0 : 180);
      if (refocus) btn.focus();
    }
    function outside(e) { if (!menu.contains(e.target) && !btn.contains(e.target)) hide(false); }
    function choose(code) {
      hide(true);
      if (sel.value === code) return;
      sel.value = code;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
    btn.addEventListener('click', function () { open ? hide(true) : show(); });
    btn.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); show(); }
    });
    menu.addEventListener('keydown', function (e) {
      var i = indexOfFocus(), cols = getComputedStyle(menu).gridTemplateColumns.split(' ').length || 1;
      var rtl = document.documentElement.dir === 'rtl';
      switch (e.key) {
        case 'ArrowDown': e.preventDefault(); focusOpt(i + cols); break;
        case 'ArrowUp': e.preventDefault(); focusOpt(i - cols); break;
        case 'ArrowRight': e.preventDefault(); focusOpt(i + (rtl ? -1 : 1)); break;
        case 'ArrowLeft': e.preventDefault(); focusOpt(i + (rtl ? 1 : -1)); break;
        case 'Home': e.preventDefault(); focusOpt(0); break;
        case 'End': e.preventDefault(); focusOpt(opts.length - 1); break;
        case 'Enter': case ' ': e.preventDefault(); if (i >= 0) choose(opts[i].dataset.code); break;
        case 'Escape': e.preventDefault(); hide(true); break;
        case 'Tab': hide(false); break;
      }
    });
  }

  // ---------- Hero headline: type the h1, hold, fade, type the next sentence; in every language
  function initTyping() {
    var h1 = document.getElementById('hero-title'), box = document.getElementById('h1-type'), hero = document.getElementById('audit');
    if (!h1 || !box || !hero || !window.I18N) return;
    var text = box.querySelector('.tw-text');
    var seg = window.Intl && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
    var split = function (s) { return seg ? Array.from(seg.segment(s), function (x) { return x.segment; }) : Array.from(s); };
    var timer = 0, run = 0, visible = true, lines = [], idx = 0;
    var wait = function (ms) { return new Promise(function (r) { timer = setTimeout(r, ms); }); };
    function sentences() {
      var lang = document.documentElement.lang, d = window.I18N[lang] || window.I18N.en;
      var first = h1.textContent.trim();
      if (first !== (d.h1 || '').trim()) return null; // a niche page set its own headline: leave it as a plain h1
      return [first].concat(d.h1More || []);
    }
    function reserve() { // hold the tallest sentence's height so nothing below the headline jumps
      var keep = text.textContent, max = 0;
      box.style.minHeight = '';
      lines.forEach(function (l) { text.textContent = l; max = Math.max(max, box.offsetHeight); });
      text.textContent = keep; box.style.minHeight = max + 'px';
    }
    async function loop(my) {
      while (my === run) {
        var g = split(lines[idx]);
        if (reduce) { text.textContent = lines[idx]; }
        else {
          box.classList.add('typing');
          for (var i = 1; i <= g.length && my === run; i++) {
            text.textContent = g.slice(0, i).join('');
            await wait(28 + Math.random() * 34 + (/[\s,.،？?]/.test(g[i - 1]) ? 50 : 0));
          }
          box.classList.remove('typing');
        }
        await wait(idx === 0 ? 3200 : 2400);
        while (!visible && my === run) await wait(400);
        if (my !== run) return;
        box.classList.add('out'); await wait(380);
        idx = (idx + 1) % lines.length; text.textContent = '';
        box.classList.remove('out'); await wait(reduce ? 0 : 160);
      }
    }
    function start() {
      clearTimeout(timer); run++;
      lines = sentences();
      if (!lines || lines.length < 2) { hero.classList.remove('tw-on'); box.hidden = true; return; }
      idx = 0; box.hidden = false; hero.classList.add('tw-on');
      reserve(); text.textContent = '';
      loop(run);
    }
    new MutationObserver(function () { start(); }).observe(h1, { childList: true, characterData: true, subtree: true });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(box);
    var rz = 0;
    window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { if (!box.hidden) reserve(); }, 150); });
    if (document.fonts) {
      if (document.fonts.ready) document.fonts.ready.then(function () { if (!box.hidden) reserve(); });
      if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', function () { if (!box.hidden) reserve(); });
    }
    start();
  }

  function init() { initDepth(); initNav(); initLang(); initTyping(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
