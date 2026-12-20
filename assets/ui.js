/* Concept D interactions: the example scan and the checks tabs. No libraries. */
(function () {
  'use strict';
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Example scan: runs once when it comes into view, can be replayed
  var scan = document.querySelector('.scan');
  if (scan) {
    document.documentElement.classList.add('js');
    var num = scan.querySelector('.num b');
    var target = Number(num.getAttribute('data-to')) || 0;
    var countTimer = null;
    function count() {
      if (reduced) { num.textContent = String(target); return; }
      clearTimeout(countTimer);
      countTimer = setTimeout(function () {
        num.textContent = '0';
        var t0 = null;
        function step(ts) {
          if (t0 === null) t0 = ts;
          var p = Math.min(1, (ts - t0) / 900), e = 1 - Math.pow(1 - p, 4);
          num.textContent = String(Math.round(target * e));
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
        setTimeout(function () { num.textContent = String(target); }, 1000);
      }, 2400);
    }
    function run() { scan.classList.add('run'); count(); }
    function replay() {
      scan.classList.remove('run');
      void scan.offsetWidth; // apply the reset state before running again
      requestAnimationFrame(run);
    }
    if (reduced || !('IntersectionObserver' in window)) { scan.classList.add('run'); }
    else {
      var io = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { run(); io.disconnect(); }
      }, { threshold: 0.4 });
      io.observe(scan);
    }
    var btn = scan.querySelector('.replay');
    if (btn) btn.addEventListener('click', replay);
  }

  // ---------- Tabs: pointer moves the indicator with a short ease-out; keyboard moves it instantly
  var tabsEl = document.querySelector('.tabs');
  if (tabsEl) {
    var list = tabsEl.querySelector('.tablist');
    var ind = tabsEl.querySelector('.tab-ind');
    var tabs = Array.prototype.slice.call(tabsEl.querySelectorAll('[role="tab"]'));
    var horizontal = function () { return getComputedStyle(list).flexDirection === 'row'; };
    function place(tab) {
      if (horizontal()) {
        ind.style.width = tab.offsetWidth + 'px';
        ind.style.height = '';
        ind.style.transform = 'translateX(' + tab.offsetLeft + 'px)';
      } else {
        ind.style.width = '';
        ind.style.height = tab.offsetHeight + 'px';
        ind.style.transform = 'translateY(' + tab.offsetTop + 'px)';
      }
    }
    function select(tab, viaKeyboard) {
      if (viaKeyboard) tabsEl.setAttribute('data-instant', ''); else tabsEl.removeAttribute('data-instant');
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
      place(tab);
      if (viaKeyboard) tab.focus();
      if (horizontal()) tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function (e) { select(t, e.detail === 0); });
      t.addEventListener('keydown', function (e) {
        var rtl = document.documentElement.dir === 'rtl';
        var next = { ArrowDown: 1, ArrowRight: rtl ? -1 : 1, ArrowUp: -1, ArrowLeft: rtl ? 1 : -1 }[e.key];
        if (e.key === 'Home') next = -i; if (e.key === 'End') next = tabs.length - 1 - i;
        if (next === undefined) return;
        e.preventDefault();
        select(tabs[(i + next + tabs.length) % tabs.length], true);
      });
    });
    tabsEl.setAttribute('data-instant', '');
    var start = function () { place(tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || tabs[0]); };
    start();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(start);
    window.addEventListener('resize', function () { tabsEl.setAttribute('data-instant', ''); start(); });
  }
})();
