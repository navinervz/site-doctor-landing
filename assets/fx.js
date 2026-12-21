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
      closeTimer = setTimeout(function () { if (!open) menu.hidden = true; }, reduce ? 160 : 300);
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

  // ---------- Hero headline: rotating questions, typed with a natural rhythm.
  // Each sentence marks its key phrase with *stars*: it types in the accent colour and gets an underline stroke.
  // Joined scripts (Arabic, Persian) are typed into one text node per word so letters keep their joined shapes.
  function initTyping() {
    var h1 = document.getElementById('hero-title'), box = document.getElementById('h1-type'), hero = document.getElementById('audit');
    if (!h1 || !box || !hero || !window.I18N) return;
    var text = box.querySelector('.tw-text'), caret = box.querySelector('.tw-caret');
    var seg = window.Intl && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
    var graphemes = function (s) { return seg ? Array.from(seg.segment(s), function (x) { return x.segment; }) : Array.from(s); };
    var timer = 0, run = 0, visible = true, lines = [], idx = 0;
    var wait = function (ms) { return new Promise(function (r) { timer = setTimeout(r, ms); }); };
    var joined = function () { return /^(fa|ar)$/.test(document.documentElement.lang); };
    var plain = function (s) { return s.replace(/\*/g, ''); };

    function sentences() {
      var d = window.I18N[document.documentElement.lang] || window.I18N.en;
      if (!d.h1Lines || h1.textContent.trim() !== (d.h1 || '').trim()) return null; // niche pages keep their own headline
      return d.h1Lines;
    }
    // "Why isn't your website *selling*?" -> words: [{t:'Why', hl:false}, ' ', ..., {t:'selling', hl:true}, {t:'?'}]
    function words(line) {
      var out = [], hl = false;
      line.split(/(\*)/).forEach(function (part) {
        if (part === '*') { hl = !hl; return; }
        part.split(/(\s+)/).forEach(function (w) { if (w) out.push({ t: w, hl: hl, sp: /^\s+$/.test(w) }); });
      });
      return out;
    }
    function reserve() { // hold the tallest sentence's height so the page below never jumps
      var keep = Array.from(text.childNodes), max = 0;
      box.style.minHeight = '';
      lines.forEach(function (l) { text.textContent = plain(l); max = Math.max(max, box.offsetHeight); });
      text.textContent = ''; keep.forEach(function (n) { text.appendChild(n); });
      box.style.minHeight = max + 'px';
    }
    function delay(ch, next) { // human rhythm: quick letters, a beat after spaces and punctuation
      var d = 26 + Math.random() * 30;
      if (/\s/.test(ch)) d += 40 + Math.random() * 40;
      if (/[,،，、;:]/.test(ch)) d += 140;
      if (/[?？!.。]/.test(ch)) d += 60;
      if (next && next.hl) d += 90; // tiny hesitation before the key phrase
      return d;
    }
    async function type(line, my) {
      text.textContent = '';
      var list = words(line), join = joined();
      for (var w = 0; w < list.length && my === run; w++) {
        var item = list[w];
        if (item.sp) { text.appendChild(document.createTextNode(item.t)); await wait(delay(' ', list[w + 1])); continue; }
        var span = document.createElement('span');
        span.className = 'tw-w' + (item.hl ? ' hl' : '');
        text.appendChild(span);
        var g = graphemes(item.t);
        if (join) { // one text node, grown letter by letter: shaping stays correct
          var node = document.createTextNode(''); span.appendChild(node);
          for (var i = 0; i < g.length && my === run; i++) { node.data += g[i]; await wait(delay(g[i])); }
        } else {
          for (var j = 0; j < g.length && my === run; j++) {
            var c = document.createElement('span'); c.className = 'tw-c'; c.textContent = g[j];
            span.appendChild(c); await wait(delay(g[j]));
          }
        }
        if (item.hl) span.classList.add('drawn');
      }
    }
    async function leave(my) { // words lift and blur away one after another, last word first
      var ws = text.querySelectorAll('.tw-w');
      for (var i = 0; i < ws.length; i++) ws[i].style.transitionDelay = ((ws.length - 1 - i) * 28) + 'ms';
      box.classList.add('out');
      await wait(300 + ws.length * 28);
      if (my !== run) return;
      text.textContent = ''; box.classList.remove('out');
    }
    async function loop(my) {
      while (my === run) {
        var line = lines[idx];
        if (reduce) {
          text.textContent = plain(line);
        } else {
          box.classList.add('typing');
          await type(line, my);
          box.classList.remove('typing');
        }
        await wait(2800);
        while ((!visible || document.hidden) && my === run) await wait(500);
        if (my !== run) return;
        if (reduce) { box.classList.add('out'); await wait(400); box.classList.remove('out'); }
        else { await leave(my); await wait(260); }
        idx = (idx + 1) % lines.length;
      }
    }
    function start() {
      clearTimeout(timer); run++;
      lines = sentences();
      if (!lines || lines.length < 2) { hero.classList.remove('tw-on'); box.hidden = true; return; }
      idx = 0; box.hidden = false; hero.classList.add('tw-on');
      reserve(); text.textContent = '';
      wait(reduce ? 0 : 350).then(function () { loop(run); });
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
