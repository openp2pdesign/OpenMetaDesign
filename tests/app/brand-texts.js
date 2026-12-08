const helpers = require('omp/helpers.js');
const { base, mongoUrl } = helpers;
// The served page head (its tags, as a sorted list: their order may change) and every translation the client has
// (en and es, keys sorted: the order they were added in doesn't matter), plus the navbar logos and the document title. Usage: (platform) tests/run brand-texts.js <out.json>
const { chromium } = require('playwright-core');
(async () => {
  const html = await (await fetch(base + '/')).text();
  const head = html.slice(html.indexOf('<head>') + 6, html.indexOf('</head>'));
  const tags = (head.match(/<(title|meta|link)[^>]*>(?:[^<]*<\/title>)?/g) || []).filter(t => !/__meteor-css__/.test(t)).map(t => t.trim()).sort();
  const b = await chromium.launch({ channel: 'chrome' });
  const p = await b.newPage();
  await p.goto(base + '/'); await p.waitForTimeout(3000);
  const client = await p.evaluate(() => {
    const sorted = o => Object.fromEntries(Object.keys(o || {}).sort().map(k => [k, o[k]]));
    const { i18n } = Package['universe:i18n'];
    return { title: document.title, logos: [...document.querySelectorAll('.navbar-brand img')].map(i => i.getAttribute('src')),
      en: sorted(i18n._translations.en), es: sorted(i18n._translations.es) };
  });
  require('fs').writeFileSync(process.argv[2], JSON.stringify({ tags, ...client }, null, 1));
  console.log('head tags', tags.length, 'title', client.title, 'en', Object.keys(client.en || {}).length, 'es', Object.keys(client.es || {}).length);
  await b.close(); process.exit(0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
