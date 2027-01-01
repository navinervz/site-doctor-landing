(function () {
  'use strict';

  var WEBHOOK = 'https://n8n.psygstore.shop/webhook/site-doctor-audit-v2';
  var LS = { lang: 'site_doctor_lang', dismissed: 'site_doctor_lang_dismissed' };

  // IP country -> suggested language (country comes from the hosting edge; see api/geo.js)
  var COUNTRY_LANG = {};
  function map(lang, list) { list.split(' ').forEach(function (c) { COUNTRY_LANG[c] = lang; }); }
  map('fa', 'IR AF TJ');
  map('ar', 'SA AE EG IQ JO KW LB LY MA DZ TN SY YE OM QA BH SD PS MR');
  map('es', 'ES MX AR CO CL PE VE EC GT CU BO DO HN PY SV NI CR PA UY PR GQ');
  map('fr', 'FR MC LU SN CI ML BF NE CD MG HT GA CG BJ TG GN');
  map('de', 'DE AT LI');
  map('tr', 'TR');
  map('ru', 'RU BY KZ KG');
  map('zh', 'CN TW HK MO');
  map('hi', 'IN');

  var LANGS = window.LANGS, I18N = window.I18N;
  var pageLang = (document.documentElement.getAttribute('data-page-lang') || 'en');
  var current = pageLang;
  var lastResult = null;

  function safeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function safeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function $(id) { return document.getElementById(id); }
  function track(name, params) { try { if (typeof window.gtag === 'function') window.gtag('event', name, params || {}); } catch (e) {} }
  // Each language has its own crawlable URL: / (en), /fa/, /es/ ...
  function langPath(lang) { return lang === 'en' ? '/' : '/' + lang + '/'; }
  function goLang(lang) {
    safeSet(LS.lang, lang);
    var p = new URLSearchParams(location.search); p.delete('lang');
    var qs = p.toString();
    location.href = langPath(lang) + (qs ? '?' + qs : '');
  }
  function supported(l) { return l && Object.prototype.hasOwnProperty.call(LANGS, l); }
  function t(key) { return (I18N[current] && I18N[current][key]) || I18N.en[key] || ''; }

  function normalize(code) {
    if (!code) return null;
    var base = String(code).toLowerCase().split(/[-_]/)[0];
    if (base === 'prs' || base === 'pes') base = 'fa';
    return supported(base) ? base : null;
  }

  // ---------- Applying a language
  // Faces not served from /assets/fonts (see the top of styles.css)
  var FONT_Q = { ar: 'family=IBM+Plex+Sans+Arabic:wght@400;500;600;700', zh: 'family=Noto+Sans+SC:wght@400;500;700', hi: 'family=Noto+Sans+Devanagari:wght@400;500;600;700' };
  function loadLangFont(lang) {
    var q = FONT_Q[lang];
    if (!q || document.getElementById('font-' + lang)) return;
    var l = document.createElement('link');
    l.id = 'font-' + lang; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?' + q + '&display=swap';
    document.head.appendChild(l);
  }
  function applyLang(lang, persist) {
    if (!supported(lang)) lang = 'en';
    current = lang;
    if (persist) safeSet(LS.lang, lang);
    var de = document.documentElement;
    de.lang = lang;
    loadLangFont(lang);
    de.dir = LANGS[lang].dir;
    document.title = t('title');
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute('content', t('desc'));
    var nodes = document.querySelectorAll('[data-i18n]');
    // The built page already has its own language, so only touch text that differs: rewriting it makes the browser paint it all again
    for (var i = 0; i < nodes.length; i++) {
      var str = t(nodes[i].getAttribute('data-i18n'));
      if (nodes[i].textContent !== str) nodes[i].textContent = str;
    }
    $('lang-select').value = lang;
    applyNiche();
    if (lastResult) renderResult(lastResult);
  }

  function applyNiche() {
    var h1 = $('hero-title'), lead = $('hero-lead'), badge = $('hero-badge');
    var niche = (new URLSearchParams(location.search).get('niche') || '').toLowerCase().trim();
    var cfg = window.NICHE_CONFIG && window.NICHE_CONFIG[current] && window.NICHE_CONFIG[current][niche];
    h1.classList.toggle('wide', !!cfg);
    if (cfg) {
      badge.textContent = cfg.badge;
      h1.textContent = cfg.title;
      lead.textContent = cfg.subtitle;
    }
  }

  // ---------- Language suggestion based on the visitor's IP country (+ browser language)
  function showGeoBanner(lang) {
    var d = I18N[lang];
    $('geo-text').textContent = d.geoText;
    var yes = $('geo-yes');
    yes.textContent = d.geoYes;
    yes.onclick = function () { hideGeo(true); goLang(lang); };
    $('geo-no').textContent = t('geoNo');
    $('geo-banner').classList.add('show');
    $('geo-banner').setAttribute('lang', lang);
    $('geo-banner').setAttribute('dir', LANGS[lang].dir);
  }
  function hideGeo(remember) {
    $('geo-banner').classList.remove('show');
    if (remember) safeSet(LS.dismissed, '1');
  }

  function suggestLanguage() {
    var fromBrowser = null;
    var nl = navigator.languages || [navigator.language];
    for (var i = 0; i < nl.length && !fromBrowser; i++) fromBrowser = normalize(nl[i]);

    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 2500) : null;
    fetch('/api/geo', { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .catch(function () { return {}; })
      .then(function (g) {
        if (timer) clearTimeout(timer);
        var byIp = g && g.country ? COUNTRY_LANG[String(g.country).toUpperCase()] : null;
        var pick = byIp || fromBrowser;
        if (pick && pick !== current && !safeGet(LS.dismissed)) showGeoBanner(pick);
      });
  }

  // ---------- Motion helpers
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function countTo(el, to) {
    var from = Number(el.textContent) || 0;
    if (from === to || reduced) { el.textContent = String(to); return; }
    var t0 = null;
    function step(ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / 1000), e = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(from + (to - from) * e));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function initMotion() {
    var header = document.querySelector('.site-header');
    if (header) {
      // A 1px sentinel at the top of the page: when it leaves the viewport the header gets its hairline
      var sentinel = document.createElement('div');
      sentinel.setAttribute('aria-hidden', 'true');
      sentinel.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:8px;pointer-events:none';
      document.body.prepend(sentinel);
      if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { header.classList.toggle('scrolled', !en[0].isIntersecting); }).observe(sentinel);
    }
    if (reduced || !('IntersectionObserver' in window)) return;
    var groups = document.querySelectorAll('.sec-head, .split-copy, .bento, .timeline, .statement, .faq, .rv-form, .cta-panel, .stage, .guide-tile');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    document.documentElement.classList.add('js');
    groups.forEach(function (g) {
      var kids = g.matches('.bento, .timeline, .faq') ? g.children : [g];
      for (var i = 0; i < kids.length; i++) { kids[i].classList.add('reveal'); kids[i].style.setProperty('--i', Math.min(i, 5)); io.observe(kids[i]); }
    });
  }

  // ---------- Result rendering
  function renderResult(r) {
    var score = Math.max(0, Math.min(100, Number(r.score) || 0));
    var color = score >= 80 ? 'var(--ok)' : score >= 65 ? 'var(--warn)' : 'var(--crit)';
    var C = 2 * Math.PI * 60;
    var val = $('gauge-val');
    val.setAttribute('stroke', color);
    val.setAttribute('stroke-dasharray', String(C));
    val.setAttribute('stroke-dashoffset', String(C * (1 - score / 100)));
    countTo($('gauge-score'), score);
    $('gauge-score').style.color = color;
    $('gauge-grade').textContent = String(r.grade || '');
    $('gauge-cap').textContent = t('score');

    var counts = r.counts || {};
    var chips = $('chips');
    chips.textContent = '';
    [['c', 'critical'], ['i', 'important'], ['m', 'minor']].forEach(function (p) {
      var s = document.createElement('span');
      s.className = 'chip ' + p[0];
      s.textContent = t(p[1]) + ' ' + (Number(counts[p[1]]) || 0);
      chips.appendChild(s);
    });
    if (typeof r.passed === 'number') {
      var ps = document.createElement('span');
      ps.className = 'chip p';
      ps.textContent = t('passed') + ' ' + r.passed;
      chips.appendChild(ps);
    }

    var ul = $('top');
    ul.textContent = '';
    (Array.isArray(r.top) ? r.top.slice(0, 5) : []).forEach(function (f) {
      var li = document.createElement('li');
      var dot = document.createElement('span');
      dot.className = 'dot ' + (f.sev === 'critical' ? 'critical' : f.sev === 'important' ? 'important' : '');
      var title = f.title && typeof f.title === 'object' ? (f.title[current] || f.title.en || '') : String(f.title || '');
      var tx = document.createElement('span');
      tx.textContent = title;
      li.appendChild(dot);
      li.appendChild(tx);
      ul.appendChild(li);
    });
    $('top-wrap').hidden = !ul.children.length;
  }

  // ---------- Form
  function showError(reason) {
    var key = 'e_' + reason;
    var msg = I18N.en[key] ? t(key) : (reason === 'http_429' ? t('e_rate_limited') : reason === 'http_400' ? t('e_invalid_url') : t('e_generic'));
    $('error-msg').textContent = msg;
    $('error-box').hidden = false;
  }

  function setLoading(on) {
    var b = $('submit-btn');
    b.disabled = on;
    $('btn-label').textContent = t(on ? 'btnLoading' : 'btn');
    $('btn-spin').hidden = !on;
  }

  // The result takes the form's place: bring its top into view unless the whole card is already visible
  function showResult() {
    var card = $('result').parentNode, r = card.getBoundingClientRect();
    $('result').focus({ preventScroll: true });
    if (r.top < 84 || r.bottom > window.innerHeight) card.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }

  function onSubmit(ev) {
    ev.preventDefault();
    $('error-box').hidden = true;
    var url = $('website_url').value.trim();
    var email = $('user_email').value.trim();
    var params = new URLSearchParams(location.search);
    var payload = {
      website_url: url,
      user_email: email,
      niche: params.get('niche') || 'general',
      lang: current,
      company_website: $('company_website').value || '',
      source: location.hostname,
      timestamp: new Date().toISOString()
    };
    track('audit_submit', { lang: current, niche: payload.niche });
    setLoading(true);
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 45000);
    var status = 0;
    fetch(WEBHOOK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: ctrl.signal })
      .then(function (res) { status = res.status; return res.json().catch(function () { return null; }).then(function (data) { return { res: res, data: data }; }); })
      .then(function (o) {
        if (!o.res.ok || (o.data && o.data.ok === false)) {
          var e = new Error('rejected');
          e.reason = (o.data && o.data.reason) || ('http_' + status);
          throw e;
        }
        var inst = o.data && (o.data.instant || (typeof o.data.score === 'number' ? o.data : null));
        lastResult = inst || null;
        $('res-domain').textContent = url.replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
        $('instant').hidden = !inst;
        if (inst) renderResult(inst);
        track('audit_complete', { lang: current, instant: !!inst });
        $('audit-form').hidden = true;
        $('result').hidden = false;
        showResult();
      })
      .catch(function (err) { showError(err && err.reason ? err.reason : 'generic'); })
      .then(function () { clearTimeout(timer); setLoading(false); });
  }

  function reset() {
    lastResult = null;
    $('result').hidden = true;
    $('audit-form').hidden = false;
    $('website_url').value = '';
    $('website_url').focus();
  }

  // ---------- Init
  function init() {
    var sel = $('lang-select');
    Object.keys(LANGS).forEach(function (code) {
      var o = document.createElement('option');
      o.value = code;
      o.textContent = LANGS[code].name;
      sel.appendChild(o);
    });
    sel.addEventListener('change', function () { hideGeo(true); if (sel.value === pageLang) { applyLang(sel.value, true); } else { goLang(sel.value); } });
    $('geo-no').addEventListener('click', function () { hideGeo(true); });
    Array.prototype.forEach.call(document.querySelectorAll('.foot-langs a[hreflang]'), function (a) {  // footer language links remember the choice like the menu does
      a.addEventListener('click', function () { safeSet(LS.lang, a.getAttribute('hreflang')); });
    });
    $('audit-form').addEventListener('submit', onSubmit);
    $('again').addEventListener('click', reset);
    var year = $('year'); if (year) year.textContent = String(new Date().getFullYear());

    var q = normalize(new URLSearchParams(location.search).get('lang'));
    var saved = normalize(safeGet(LS.lang));
    if (q && q !== pageLang) { goLang(q); return; }            // legacy ?lang=xx links
    if (q && q === pageLang && history.replaceState) {              // after the /?lang=xx redirect: drop the leftover ?lang from the address bar
      var sp = new URLSearchParams(location.search); sp.delete('lang');
      history.replaceState(null, '', location.pathname + (sp.toString() ? '?' + sp : '') + location.hash);
    }
    if (pageLang === 'en' && !q && saved && saved !== 'en') { goLang(saved); return; }  // returning visitor on the root page
    applyLang(pageLang, false);
    if (pageLang === 'en' && !saved) suggestLanguage();
    initReviews();
    initMotion();
    initConsent();
  }


  // ---------- Analytics consent (asked only in regions that require it; GA stays cookieless until the visitor agrees)
  function initConsent() {
    if (safeGet('sd_consent')) return;
    var regions = window.SD_CONSENT_REGIONS || [];
    var box = $('consent');
    if (!box || !window.sdConsent) return;
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 2500) : null;
    fetch('/api/geo', { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .catch(function () { return {}; })
      .then(function (g) {
        if (timer) clearTimeout(timer);
        var c = g && g.country ? String(g.country).toUpperCase() : '';
        if (c && regions.indexOf(c) === -1) return;
        box.hidden = false;
        $('consent-yes').addEventListener('click', function () { window.sdConsent(true); box.hidden = true; });
        $('consent-no').addEventListener('click', function () { window.sdConsent(false); box.hidden = true; });
      });
  }

  // ---------- Reviews (moderated: submissions are held until approved)
  var RV_BASE = 'https://n8n.psygstore.shop/webhook/';
  var rvRating = 0;
  function esc(x) { var d = document.createElement('div'); d.textContent = x; return d.innerHTML; }
  function stars(n) { var o = ''; for (var i = 1; i <= 5; i++) o += i <= n ? '\u2605' : '\u2606'; return o; }
  function loadReviews() {
    fetch(RV_BASE + 'site-doctor-reviews').then(function (r) { return r.json(); }).then(function (d) {
      var list = $('rv-list'), rows = (d && d.reviews) || [];
      list.innerHTML = rows.map(function (r) {
        return '<article class="rv-item"><div class="st" aria-label="' + esc(String(r.rating)) + ' ' + esc(t('rvStars')) + '">' + stars(Number(r.rating)) + '</div><p>' + esc(r.text) + '</p><b>' + esc(r.name) + '</b></article>';
      }).join('');
      $('rv-empty').hidden = rows.length > 0;
    }).catch(function () { $('rv-empty').hidden = false; });
  }
  function initReviews() {
    var box = $('rv-stars');
    for (var i = 1; i <= 5; i++) (function (n) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = '\u2605'; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', n + ' ' + t('rvStars'));
      b.addEventListener('click', function () {
        rvRating = n;
        var all = box.children; for (var k = 0; k < all.length; k++) all[k].classList.toggle('on', k < n);
      });
      box.appendChild(b);
    })(i);
    $('rv-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = $('rv-msg'), btn = $('rv-send');
      var body = { name: $('rv-name').value, text: $('rv-text').value, rating: rvRating, lang: current, company_website: $('rv-hp').value };
      btn.disabled = true;
      fetch(RV_BASE + 'site-doctor-review', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok && d.ok, d: d }; }); })
        .then(function (x) {
          msg.hidden = false; msg.className = 'rv-msg' + (x.ok ? '' : ' err');
          msg.textContent = x.ok ? t('rvThanks') : t('rvErr');
          if (x.ok) { track('review_submit', { lang: current, rating: rvRating }); $('rv-form').reset(); rvRating = 0; var all = box.children; for (var k = 0; k < all.length; k++) all[k].classList.remove('on'); }
        })
        .catch(function () { msg.hidden = false; msg.className = 'rv-msg err'; msg.textContent = t('rvErr'); })
        .then(function () { btn.disabled = false; });
    });
    loadReviews();
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href*="t.me/"]');
      if (a) track('contact_click', { channel: 'telegram', lang: current });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
