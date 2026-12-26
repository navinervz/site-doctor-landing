// Generates the guide pages: node scripts/build-guides.js   (English at /guides/<slug>/, Persian at /fa/guides/<slug>/)
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const ORIGIN = 'https://sitedoctor.parsmedia.ca';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = (s) => esc(s).replace(/"/g, '&quot;');

const G = {
  slug: 'meta-description',
  date: '2026-12-09',
  en: {
    lang: 'en', dir: 'ltr', home: '/', prefix: '',
    title: 'What is a meta description? How to write one that gets clicks',
    desc: 'What a meta description is, the right length, how Google uses it, and how to write one that earns clicks. With examples and a free site check.',
    h1: 'What is a meta description, and how do you write a good one?',
    tldr: ['Short answer', 'A meta description is a one or two sentence summary of a page, written in the page\'s HTML. Search engines often show it under your title in results. It does not directly raise your rankings, but a clear one makes more people click. Aim for roughly 120 to 155 characters, give every page its own, and describe what the page really offers.'],
    sections: [
      ['What it looks like', ['It is a single tag in the <code>&lt;head&gt;</code> of the page:', {code: '<meta name="description" content="Fresh sourdough and pastries baked daily in Vancouver. Order online for same-day pickup.">'}, 'Visitors never see the tag on the page itself. They see its text as the grey snippet under your blue title in search results.']],
      ['Does it help your ranking?', ['Google has said it does not use the meta description as a ranking signal. It matters for a different reason: the snippet is your advert in the results page. Two pages ranked next to each other can get very different click rates depending on how convincing the snippet is.', 'Google also rewrites snippets. When it decides another part of your page answers the search better, it shows that instead. A good description raises the chance that yours is used, but it is never guaranteed.']],
      ['How long should it be?', ['There is no official character limit. Results are cut off by width in pixels, so the safe range changes by device. As a rule of thumb, keep it around 120 to 155 characters: long enough to say something useful, short enough that the ending is not cut off. Put the most important words first.']],
      ['How to write a good one', [{list: ['Describe the page, not the whole site. A visitor should know what they will get after the click.', 'Lead with the benefit or the answer, then add a reason to click such as a price, a time frame, or a next step.', 'Use the words people actually search for, once and naturally. Search engines bold the words that match the query.', 'Make every page different. Copy-pasting one description across pages gives you no reason to be chosen on any of them.', 'Write for a person, in plain words. Skip keyword lists and all-caps.']}]],
      ['Example: weak and strong', ['Weak: <code>Home page. Welcome to our website. We offer many products and services at good prices.</code>', 'Strong: <code>Fresh sourdough and pastries baked daily in Vancouver. Order online for same-day pickup or visit us on Main Street.</code>', 'The strong version says what is sold, where, and what to do next, in about 115 characters. (The bakery is an invented example.)']],
      ['Common mistakes', [{list: ['No description at all, so the search engine picks random text from the page.', 'The same description on every page.', 'A description that does not match the page, which makes visitors leave at once.', 'Stuffing keywords or using quotation marks, which can cut the snippet short.', 'Writing it once and never updating it when the page changes.']}]],
      ['How to add or change it', [{list: ['<strong>Plain HTML:</strong> add the <code>&lt;meta name="description"&gt;</code> tag inside <code>&lt;head&gt;</code>.', '<strong>WordPress:</strong> an SEO plugin such as Yoast or Rank Math adds a snippet editor under each page or post.', '<strong>Shopify:</strong> open the page, product or collection and edit the "Search engine listing" section.', '<strong>Other website builders:</strong> look for "SEO settings" on each page.']}]],
      ['How to check yours', ['Open your page, right-click, choose "View page source", and search for <code>name="description"</code>. If it is missing, empty, or identical on every page, fix it first.', 'Or let Site Doctor look at the real page for you. It is free and also checks indexing, speed, security and email trust.']]
    ],
    cta: ['Check my website for free', '/#audit'],
    ctaCard: ['See what your site really says to Google', 'Paste your address. In about a minute you get a plain-language report on indexing, speed, security, email trust and your meta descriptions, with the evidence for each finding.', ['Free, no sign-up', 'Real checks, not guesses', 'Report by email'], 'On this page'],
    faqH: 'Quick answers',
    faq: [
      ['Is a meta description required?', 'No. A page works without one, but then the search engine chooses the snippet text itself, which is often less persuasive.'],
      ['Why does Google show a different description than mine?', 'Google picks the snippet that best matches each search. If your description does not fit the query, it may show text from the page instead.'],
      ['Should I include my keyword?', 'Yes, once and naturally. It helps people see the page is relevant, and matching words are shown in bold.']
    ],
    other: ['Read in Persian', '/fa/guides/meta-description/'],
    nav: 'Site Doctor', byline: 'By the Site Doctor team · Updated December 9, 2026', foot: ['Privacy', 'Terms']
  },
  fa: {
    lang: 'fa', dir: 'rtl', home: '/fa/', prefix: '/fa',
    title: 'متا دیسکریپشن چیست و چطور یکی بنویسیم که کلیک بگیره',
    desc: 'متا دیسکریپشن چیه، چقدر باید باشه، گوگل باهاش چی کار می‌کنه و چطور بنویسیش که کلیک بگیره. با مثال و معاینه‌ی رایگان سایت',
    h1: 'متا دیسکریپشن چیست و چطور یه خوبش رو بنویسیم؟',
    tldr: ['جواب کوتاه', 'متا دیسکریپشن یه خلاصه‌ی یکی دو جمله‌ای از صفحه‌ست که تو کد HTML نوشته می‌شه و موتورهای جستجو خیلی وقت‌ها زیر عنوان صفحه نشونش می‌دن. مستقیم رتبه‌ت رو بالا نمی‌بره، ولی وقتی روشن باشه آدمای بیشتری کلیک می‌کنن. حدود ۱۲۰ تا ۱۵۵ کاراکتر بنویس، برای هر صفحه جدا، و دقیق بگو تو اون صفحه چی هست'],
    sections: [
      ['چه شکلیه؟', ['فقط یه تگ تو بخش <code>&lt;head&gt;</code> صفحه‌ست:', {code: '<meta name="description" content="Fresh sourdough and pastries baked daily in Vancouver. Order online for same-day pickup.">'}, 'بازدیدکننده این تگ رو تو خود صفحه نمی‌بینه. متنش رو تو نتایج جستجو می‌بینه، همون خط خاکستری زیر عنوان آبی']],
      ['روی رتبه اثر داره؟', ['گوگل گفته متا دیسکریپشن رو برای رتبه‌بندی حساب نمی‌کنه. ولی این متن آگهی تو توی صفحه‌ی نتایجه. دو تا نتیجه‌ی کنار هم، بسته به اینکه این متنشون چقدر آدم رو قانع کنه، می‌تونن نرخ کلیک خیلی متفاوتی بگیرن.', 'گوگل بعضی وقت‌ها خودش متن رو عوض می‌کنه. اگه یه تیکه‌ی دیگه از صفحه‌ت رو برای اون جستجو مناسب‌تر بدونه، همون رو نشون می‌ده. متن خوب شانست رو بیشتر می‌کنه ولی تضمینی نیست']],
      ['چقدر باید باشه؟', ['حد رسمی برای تعداد کاراکتر نداریم. گوگل متن رو از روی عرضش (پیکسل) می‌بره و جای برش تو هر دستگاه فرق می‌کنه. حدودی بخوای حساب کنی، ۱۲۰ تا ۱۵۵ کاراکتر خوبه: جا داری یه حرف به‌دردبخور بزنی و تهش هم بریده نمی‌شه. مهم‌ترین کلمه‌ها رو اول بیار']],
      ['چطور خوب بنویسیمش؟', [{list: ['درباره‌ی همون صفحه بنویس، نه کل سایت. طرف باید بدونه بعد از کلیک چی گیرش میاد', 'با فایده‌ش یا جواب سؤال شروع کن، بعد یه دلیل برای کلیک بده، مثل قیمت، زمان یا قدم بعدی', 'کلمه‌هایی که مردم واقعا جستجو می‌کنن رو یه بار و طبیعی بیار. موتور جستجو کلمه‌هایی که با جستجو می‌خونن رو پررنگ نشون می‌ده', 'برای هر صفحه یه متن جدا بنویس. وقتی همه‌ی صفحه‌ها یه متن دارن، کسی دلیلی نداره یکیشون رو انتخاب کنه', 'ساده و برای آدم بنویس. کلیدواژه پشت سر هم ردیف نکن']}]],
      ['یه مثال ضعیف، یه مثال قوی', ['ضعیف: <code>صفحه اصلی. به سایت ما خوش آمدید. ما محصولات و خدمات زیادی با قیمت مناسب ارائه می‌دهیم.</code>', 'قوی: <code>نون خمیرترش و شیرینی تازه‌ی هر روز تو ونکوور. آنلاین سفارش بده و همون روز تحویل بگیر.</code>', 'تو نسخه‌ی قوی معلومه چی می‌فروشن، کجان و قدم بعدی چیه. (این نونوایی یه مثال ساختگیه)']],
      ['اشتباه‌هایی که زیاد می‌بینیم', [{list: ['اصلا توضیحی ننوشتن و موتور جستجو یه تیکه متن تصادفی از صفحه برمی‌داره', 'همه‌ی صفحه‌ها یه متن دارن', 'متن با صفحه نمی‌خونه و بازدیدکننده همون اول می‌ره', 'متن رو پر از کلیدواژه کردن، یا توش گیومه‌ی انگلیسی گذاشتن که می‌تونه متن رو نصفه ببره', 'یه بار نوشتن و بعد که صفحه عوض شده دیگه بهش دست نزدن']}]],
      ['چطور اضافه یا عوضش کنیم؟', [{list: ['<strong>HTML ساده:</strong> تگ <code>&lt;meta name="description"&gt;</code> رو بذار تو <code>&lt;head&gt;</code>', '<strong>وردپرس:</strong> افزونه‌های سئو مثل Yoast یا Rank Math زیر هر برگه و نوشته یه جا برای ویرایش این متن دارن', '<strong>شاپیفای:</strong> صفحه، محصول یا مجموعه رو باز کن و بخش «Search engine listing» رو ویرایش کن', '<strong>سایت‌سازهای دیگه:</strong> تو هر صفحه دنبال «تنظیمات سئو» بگرد']}]],
      ['سایت خودت رو چطور چک کنی؟', ['صفحه رو باز کن، راست‌کلیک کن، «View page source» رو بزن و دنبال <code>name="description"</code> بگرد. اگه نبود، خالی بود یا تو همه‌ی صفحه‌ها یکی بود، اول همین رو درست کن', 'یا بسپارش به سایت دکتر که خود صفحه‌ت رو نگاه کنه. رایگانه و ایندکس، سرعت، امنیت و اعتبار ایمیل رو هم چک می‌کنه']]
    ],
    cta: ['سایتم رو رایگان معاینه کن', '/fa/#audit'],
    ctaCard: ['ببین سایتت واقعا به گوگل چی می‌گه', 'آدرس سایتت رو بزن. نتیجه‌ی اولیه چند ثانیه بعد میاد و چند دقیقه بعد یه گزارش ساده از ایندکس، سرعت، امنیت، اعتبار ایمیل و متا دیسکریپشنت تو ایمیلته، با مدرک هر ایراد.', ['رایگان و بدون ثبت‌نام', 'از رو حدس چیزی نمی‌گیم', 'گزارش میاد تو ایمیلت'], 'تو این صفحه'],
    faqH: 'جواب‌های کوتاه',
    faq: [
      ['متا دیسکریپشن اجباریه؟', 'نه. صفحه بدون اونم کار می‌کنه، ولی اون‌وقت موتور جستجو خودش یه متن انتخاب می‌کنه که خیلی وقت‌ها کمتر کلیک می‌گیره'],
      ['چرا گوگل یه متن دیگه به جای متن من نشون می‌ده؟', 'گوگل برای هر جستجو متنی رو برمی‌داره که بیشتر بهش بخوره. اگه توضیحت با جستجو نخونه، ممکنه یه تیکه از خود صفحه رو نشون بده'],
      ['باید کلیدواژه رو توش بیارم؟', 'آره، یه بار و طبیعی. آدما می‌فهمن صفحه به کارشون میاد و کلمه‌هایی که با جستجو می‌خونن پررنگ می‌شن']
    ],
    other: ['Read in English', '/guides/meta-description/'],
    nav: 'سایت دکتر', byline: 'تیم سایت دکتر · به‌روزرسانی ۱۸ آذر ۱۴۰۵', foot: ['حریم خصوصی', 'شرایط استفاده']
  }
};

function render(c) {
  const url = ORIGIN + c.prefix + '/guides/' + G.slug + '/';
  const altEn = ORIGIN + '/guides/' + G.slug + '/', altFa = ORIGIN + '/fa/guides/' + G.slug + '/';
  const body = c.sections.map(([h, parts], i) => '    <h2 id="s' + (i + 1) + '">' + esc(h) + '</h2>\n' + parts.map((p) => {
    if (typeof p === 'string') return '    <p>' + p + '</p>';
    if (p.code) return '    <pre dir="ltr"><code>' + esc(p.code) + '</code></pre>';
    if (p.list) return '    <ul>\n' + p.list.map((i) => '      <li>' + i + '</li>').join('\n') + '\n    </ul>';
  }).join('\n')).join('\n');
  const toc = '    <nav class="toc" aria-label="' + attr(c.ctaCard[3]) + '"><strong>' + esc(c.ctaCard[3]) + '</strong><ol>' + c.sections.map(([h], i) => '<li><a href="#s' + (i + 1) + '">' + esc(h) + '</a></li>').join('') + '</ol></nav>';
  const card = '    <aside class="cta-card"><h2>' + esc(c.ctaCard[0]) + '</h2><p>' + esc(c.ctaCard[1]) + '</p><ul>' + c.ctaCard[2].map((t) => '<li>' + esc(t) + '</li>').join('') + '</ul><a class="btn btn-primary" data-guide-cta href="' + c.cta[1] + '">' + esc(c.cta[0]) + '</a></aside>';
  const faq = c.faq.map(([q, a]) => '    <details><summary>' + esc(q) + '</summary><p>' + esc(a) + '</p></details>').join('\n');
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Article', headline: c.h1, description: c.desc, inLanguage: c.lang, datePublished: G.date, dateModified: G.date, mainEntityOfPage: url,
      author: { '@type': 'Organization', name: 'Site Doctor', url: ORIGIN + '/' },
      publisher: { '@type': 'Organization', name: 'Site Doctor', url: ORIGIN + '/', logo: { '@type': 'ImageObject', url: ORIGIN + '/favicon.svg' } },
      image: ORIGIN + '/og.png' },
    { '@type': 'FAQPage', mainEntity: c.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }
  ] };
  const fontLink = c.lang === 'fa' ? '\n  <link rel="preload" as="font" type="font/woff2" href="/assets/fonts/vazirmatn-v16-arabic.woff2" crossorigin>' : '';
  return `<!DOCTYPE html>
<html lang="${c.lang}" dir="${c.dir}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
  <title>${esc(c.title)} — Site Doctor</title>
  <meta name="description" content="${attr(c.desc)}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
  <meta name="theme-color" content="#f5f7fc">
  <meta name="color-scheme" content="light">
  <script src="/assets/theme.js"></script>
  <script src="/assets/analytics.js"></script>
  <link rel="canonical" href="${url}">
  <link rel="alternate" hreflang="en" href="${altEn}">
  <link rel="alternate" hreflang="fa" href="${altFa}">
  <link rel="alternate" hreflang="x-default" href="${altEn}">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg?v=3">
  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png?v=3">
  <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48.png?v=3">
  <link rel="icon" type="image/png" sizes="96x96" href="/favicon-96.png?v=3">
  <link rel="icon" type="image/png" sizes="192x192" href="/favicon-192.png?v=3">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=3">
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="Site Doctor">
  <meta property="og:title" content="${attr(c.title)}">
  <meta property="og:description" content="${attr(c.desc)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${ORIGIN}/og.png">
  <meta name="twitter:card" content="summary_large_image">${fontLink}
  <link rel="stylesheet" href="/assets/styles.css">
  <style>
    .legal { max-width: 760px; margin: 0 auto; padding: 40px 16px 24px; line-height: 1.8; }
    .legal h1 { font-size: clamp(28px, 5vw, 40px); line-height: 1.25; margin: 0 0 8px; }
    .legal h2 { font-size: 22px; margin: 36px 0 8px; }
    .legal p, .legal li { color: var(--muted); }
    .legal a { color: var(--accent); }
    .legal .upd { font-size: 14px; opacity: .8; margin-bottom: 24px; }
    .legal .tldr { border: 1px solid var(--accent-line); border-radius: 14px; padding: 16px 18px; background: var(--accent-soft); margin: 20px 0 8px; }
    .legal .tldr strong { color: var(--text); display: block; margin-bottom: 4px; }
    .legal .tldr p { margin: 0; color: var(--text); }
    .legal pre { overflow-x: auto; background: var(--surface-2); border: 1px solid var(--line); border-radius: 12px; padding: 14px; font-size: 14px; direction: ltr; text-align: left; }
    .legal code { font-family: var(--font-mono); font-size: .92em; }
    .legal p code, .legal li code { background: var(--surface-2); padding: 2px 6px; border-radius: 6px; direction: ltr; unicode-bidi: embed; }
    .legal summary { cursor: pointer; font-weight: 600; color: var(--text); }
    .legal a.btn-primary { color: var(--accent-ink); text-decoration: none; display: inline-flex; justify-content: center; }
    .legal h2[id] { scroll-margin-top: 16px; }
    .legal .toc { margin: 20px 0 4px; padding: 14px 18px; border: 1px solid var(--line); border-radius: 14px; background: var(--surface); }
    .legal .toc strong { color: var(--text); font-size: 14px; }
    .legal .toc ol { margin: 6px 0 0; padding-inline-start: 20px; }
    .legal .toc li { margin: 2px 0; font-size: 15px; }
    .legal .toc a { text-decoration: none; }
    .legal .toc a:hover { text-decoration: underline; }
    .legal .cta-card { margin: 40px 0 8px; padding: 26px 24px; border-radius: 18px; border: 1px solid var(--line); background: var(--surface); box-shadow: var(--shadow-panel); text-align: center; }
    .legal .cta-card h2 { margin: 0 0 8px; font-size: 24px; color: var(--text); }
    .legal .cta-card p { margin: 0 auto 14px; max-width: 560px; }
    .legal .cta-card ul { list-style: none; display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 18px; margin: 0 0 18px; padding: 0; font-size: 14px; }
    .legal .cta-card li::before { content: "✓"; color: var(--accent); margin-inline-end: 6px; font-weight: 700; }
    .legal .cta-card .btn { padding: 14px 26px; font-size: 16px; }
    .legal details { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 14px 16px; margin: 10px 0; }
    .legal details[open] summary { margin-bottom: 8px; }
    .legal details p { margin: 0; }
    .legal summary:focus-visible, .legal a:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; border-radius: 6px; }
    .legal-top { padding: 20px 16px 0; max-width: 760px; margin: 0 auto; display: flex; justify-content: space-between; gap: 12px; }
    .legal-top a { color: var(--accent); text-decoration: none; }
  </style>
  <script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
  <div class="legal-top"><a href="${c.home}">&larr; ${esc(c.nav)}</a><a href="${c.other[1]}" hreflang="${c.lang === 'en' ? 'fa' : 'en'}">${esc(c.other[0])}</a></div>
  <main class="legal">
    <h1>${esc(c.h1)}</h1>
    <p class="upd">${esc(c.byline)}</p>
    <div class="tldr"><strong>${esc(c.tldr[0])}</strong><p>${esc(c.tldr[1])}</p></div>
${toc}
${body}
${card}
    <h2>${esc(c.faqH)}</h2>
${faq}
  </main>
  <footer class="site-footer"><div class="wrap"><div><a href="/privacy/">${esc(c.foot[0])}</a> &middot; <a href="/terms/">${esc(c.foot[1])}</a></div><div>&copy; Pars Media &middot; <a href="mailto:info@parsmedia.ca">info@parsmedia.ca</a></div></div></footer>
  <script>document.querySelectorAll('[data-guide-cta]').forEach(function(a){a.addEventListener('click',function(){try{window.gtag&&gtag('event','guide_cta_click',{guide:'meta-description',lang:document.documentElement.lang})}catch(e){}})})</script>
</body>
</html>
`;
}
for (const k of ['en', 'fa']) {
  const dir = path.join(ROOT, G[k].prefix.replace(/^\//, ''), 'guides', G.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), render(G[k]));
  console.log(k, 'desc chars:', G[k].desc.length);
}
