/* Theme (light / dark) and copy guard. Loaded in <head> without defer so the saved theme applies before first paint.
   The choice is kept in localStorage ("sd-theme"); with no choice the page follows the system setting. */
(function () {
  var root = document.documentElement, KEY = 'sd-theme', saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  if (saved !== 'dark' && saved !== 'light') saved = null;
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var LABEL = { en: 'Dark mode', fa: 'حالت تیره', ar: 'الوضع الداكن', es: 'Modo oscuro', fr: 'Mode sombre', de: 'Dunkelmodus', tr: 'Karanlık mod', ru: 'Тёмная тема', zh: '深色模式', hi: 'डार्क मोड' };

  function current() { return saved || (mq && mq.matches ? 'dark' : 'light'); }
  function apply() {
    var t = current();
    root.setAttribute('data-theme', t);
    var tc = document.querySelector('meta[name="theme-color"]');
    if (tc) tc.setAttribute('content', t === 'dark' ? '#0a1020' : '#f5f7fc');
    var cs = document.querySelector('meta[name="color-scheme"]');
    if (cs) cs.setAttribute('content', t);
    var b = document.getElementById('theme-btn');
    if (b) {
      b.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false');
      var l = LABEL[(root.getAttribute('lang') || 'en').slice(0, 2)] || LABEL.en;
      b.setAttribute('aria-label', l); b.title = l;
    }
  }
  apply();
  if (mq) {
    var onSys = function () { if (!saved) apply(); };
    if (mq.addEventListener) mq.addEventListener('change', onSys); else if (mq.addListener) mq.addListener(onSys);
  }

  function editable(el) {
    return el && el.closest && el.closest('input, textarea, select, [contenteditable="true"]');
  }
  function guard(e) { if (!editable(e.target)) e.preventDefault(); }
  document.addEventListener('copy', guard);
  document.addEventListener('cut', guard);
  document.addEventListener('dragstart', guard);

  /* Zoom lock. iOS Safari ignores user-scalable=no, so pinch (gesture* events, multi-touch moves)
     and double-tap zoom are cancelled here as well. */
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (ev) {
    document.addEventListener(ev, function (e) { e.preventDefault(); }, { passive: false });
  });
  document.addEventListener('touchmove', function (e) {
    if (e.touches.length > 1 || (typeof e.scale === 'number' && e.scale !== 1)) e.preventDefault();
  }, { passive: false });
  var lastTap = 0;
  document.addEventListener('touchend', function (e) {
    var now = Date.now();
    if (now - lastTap < 320 && e.touches.length === 0 && !editable(e.target) && !(e.target.closest && e.target.closest('a, button, label, [role="option"]'))) e.preventDefault();
    lastTap = now;
  }, { passive: false });
  document.addEventListener('wheel', function (e) { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && ['+', '-', '=', '0'].indexOf(e.key) !== -1) e.preventDefault();
  });

  document.addEventListener('DOMContentLoaded', function () {
    apply();
    new MutationObserver(apply).observe(root, { attributes: true, attributeFilter: ['lang'] });
    var b = document.getElementById('theme-btn');
    if (!b) return;
    b.hidden = false;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var timer;
    b.addEventListener('click', function () {
      saved = current() === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(KEY, saved); } catch (e) {}
      b.classList.remove('burst'); void b.offsetWidth; b.classList.add('burst');
      try { window.gtag && window.gtag('event', 'theme_toggle', { theme: saved }); } catch (e) {}
      if (reduce) { apply(); return; }
      /* Circular reveal from the button (View Transitions API). Older browsers get a colour crossfade. */
      if (document.startViewTransition) {
        var r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        var end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        root.classList.add('vt-theme');
        var vt = document.startViewTransition(function () { apply(); });
        vt.ready.then(function () {
          root.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + end + 'px at ' + x + 'px ' + y + 'px)'] },
            { duration: 720, easing: 'cubic-bezier(.7, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' });
          root.animate({ filter: ['brightness(1)', 'brightness(' + (saved === 'dark' ? .6 : 1.15) + ')'] },
            { duration: 720, easing: 'cubic-bezier(.7, 0, .2, 1)', pseudoElement: '::view-transition-old(root)' });
        }).catch(function () {});
        vt.finished.then(function () { root.classList.remove('vt-theme'); }, function () { root.classList.remove('vt-theme'); });
        return;
      }
      root.classList.add('theme-anim'); clearTimeout(timer);
      timer = setTimeout(function () { root.classList.remove('theme-anim'); }, 420);
      apply();
    });
  });
})();
