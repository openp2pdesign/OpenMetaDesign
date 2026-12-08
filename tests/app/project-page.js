// The project page as the product draws it (platform split): one activity, flow and contradiction, then on
// /projects/<id>: the tabs (titles, in order), the rows and action buttons of the activities, flows, contradictions
// and discussions tables, the timeline's SVG elements, the locations map, and the Blaze templates registered.
// Prints a JSON summary; compare it before and after a change. Usage: (platform) tests/run project-page.js <out.json>
const { chromium } = require('playwright-core');
const helpers = require('omp/helpers.js');
const { base, mongoUrl, loginWithPassword } = helpers;
const activity = (proc, title) => ({
  processId: proc.id, processTitle: proc.title, title, description: 'd', id: 'newIdToBeReplaced',
  ...Object.fromEntries(['subject', 'object', 'outcome', 'tools', 'rules', 'roles', 'community'].map(k => [k, { title: k, description: k, id: 'newIdToBeReplaced' }])),
  time: { start: new Date('2026-01-01T10:00:00Z'), end: new Date('2026-01-02T10:00:00Z') }, participation: 'Shared control',
});
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const p = await (await b.newContext({ viewport: { width: 1400, height: 1000 } })).newPage();
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/unload is not allowed/.test(m.text())) errors.push(m.text()); });
  await p.goto(base + '/'); await p.waitForTimeout(2500);
  await loginWithPassword(p);
  const call = (n, ...a) => p.evaluate(([n, a]) => new Promise(res => Meteor.apply(n, a, (e, x) => res(e ? { error: e.error } : x))), [n, a]);
  const pid = await call('createProject');
  const project = await p.evaluate(pid => new Promise(r => Meteor.subscribe('projects', { onReady: () => r(require('/lib/collections/projects.js').Projects.findOne(pid)) })), pid);
  const [p0, p1] = project.processes;
  await call('addActivity', pid, p0.id, activity(p0, 'A')); await call('addActivity', pid, p1.id, activity(p1, 'B'));
  const pr2 = await p.evaluate(pid => require('/lib/collections/projects.js').Projects.findOne(pid), pid);
  const [A] = pr2.processes[0].activities, [B] = pr2.processes[1].activities;
  await call('addFlow', pid, { title: 'F', description: 'fd', resource: 'r', type: 'financial resources', weight: 1, firstNode: A.id, secondNode: B.id });
  await call('addContradiction', pid, { title: 'K', description: 'cd', firstNode: A.subject.id, secondNode: B.object.id });
  await call('updateDiscussion', pid + '-' + A.id, { commentId: 'c1', body: 'hello' });
  await p.goto(base + '/projects/' + pid); await p.waitForTimeout(5000);
  const tabs = await p.$$eval('.viz ul.nav-tabs a.nav-link', as => as.map(a => (a.getAttribute('href') + ' ' + (a.getAttribute('title') || a.getAttribute('data-bs-original-title') || '') + ' ' + a.className).trim()));
  const panes = await p.$$eval('.viz .tab-content > .tab-pane', ds => ds.map(d => d.id + ' ' + d.className));
  const tables = {};
  for (const id of ['view-activities', 'view-flows', 'view-contradictions', 'view-discussions']) {
    await p.click(`a[href="#${id}"]`); await p.waitForTimeout(1200);
    tables[id] = await p.$$eval(`#${id} table tbody tr`, trs => trs.map(tr => ({ cells: tr.cells.length, buttons: [...tr.querySelectorAll('button')].map(b => b.className) })));
  }
  await p.click('a[href="#view-locations"]'); await p.waitForTimeout(1500);
  const summary = {
    tabs, panes, tables,
    timeline: await p.evaluate(() => { const s = document.querySelectorAll('svg'); const c = {}; s.forEach(svg => svg.querySelectorAll('*').forEach(e => { c[e.tagName] = (c[e.tagName] || 0) + 1; })); return c; }),
    map: await p.evaluate(() => document.querySelectorAll('.leaflet-container').length),
    templates: await p.evaluate(() => Object.keys(Template).filter(k => Template[k] instanceof Template).sort()),
    errors,
  };
  require('fs').writeFileSync(process.argv[2], JSON.stringify(summary, null, 1));
  const missing = Object.entries(tables).filter(([k, rows]) => !rows.length || (k !== 'view-discussions' && rows.some(r => !r.buttons.length))).map(([k]) => k);
  console.log(JSON.stringify({ tabs: tabs.length, rows: Object.fromEntries(Object.entries(tables).map(([k, v]) => [k, v.length])), tablesWithoutButtons: missing, templates: summary.templates.length, errors: errors.length }));
  await call('deleteProject', pid);
  await b.close(); process.exit(0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
