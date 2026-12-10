// Screenshots of every tab of OMD's modals (activity, flow, contradiction; edit and add), for a pixel comparison of
// two versions of the code (the platform's tests/pixel-diff.js). Not a check: it only takes the pictures.
// Usage: tests/run modal-shots.js <output dir>   (BASE, MONGO_URL as for every script; tester1 must exist)
// or tests/run modal-shots.js <file>.json: the screenshots go to the folder modal-shots/ next to the file, which lists
// them and the page errors (so checkpoint.sh runs it as a trace: tests/app/suite.json; compare two runs' folders with
// tests/pixel-diff.js tests/traces/openmetadesign/<a>/modal-shots tests/traces/openmetadesign/<b>/modal-shots).
// The same data every run: a new project with two activities, a flow and a contradiction, fixed titles and dates,
// a 1400x2800 window, every modal without scrolling (the add forms show today's date: compare runs of the same day).
// (the chat column of the modals is outside .modal-content, which is what is photographed). Files: <modal>-<mode>-<tab>.png, and page-<modal>.png
// (the whole window, for a look).
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const { base, mongoUrl, mongodb, adminUser, password } = require('omp/helpers.js');
const { MongoClient } = mongodb();

const arg = path.resolve(process.argv[2] || 'modal-shots');
const traceFile = arg.endsWith('.json') ? arg : null;
const out = traceFile ? path.join(path.dirname(traceFile), 'modal-shots') : arg;
const callIn = (p, name, ...args) => p.evaluate(([n, a]) => new Promise(res => Meteor.apply(n, a, (e, x) =>
  res(e ? { error: e.error, reason: e.reason } : x === undefined ? null : x))), [name, args]);
const element = (title, description) => ({ title, description, id: 'newIdToBeReplaced' });
const activity = (proc, title, day) => ({
  processId: proc.id, processTitle: proc.title, title, description: 'What happens in ' + title.toLowerCase(), id: 'newIdToBeReplaced',
  subject: element('subject', 'The designers'), object: element('object', 'A shared service'),
  outcome: element('outcome', 'A tested prototype'), tools: element('tools', 'Workshops and sketches'),
  rules: element('rules', 'Open licences'), roles: element('roles', 'Facilitator and participants'),
  community: element('community', 'The neighbourhood'),
  time: { start: new Date(Date.UTC(2026, 2, day, 9)), end: new Date(Date.UTC(2026, 2, day + 2, 17)) }, participation: 'Shared control',
});

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ channel: 'chrome' });
  const client = await MongoClient.connect(mongoUrl); const db = client.db();
  const context = await b.newContext({ viewport: { width: 1400, height: 2800 } });
  const p = await context.newPage();
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.goto(base + '/login'); await p.waitForSelector('#at-field-username_and_email');
  await p.fill('#at-field-username_and_email', adminUser); await p.fill('#at-field-password', password);
  await p.click('#at-btn'); await p.waitForURL('**/me', { timeout: 20000 });

  // The project
  const created = await callIn(p, 'createProject');
  const pid = typeof created === 'string' ? created : created.result || created.projectId;
  await callIn(p, 'editProjectField', pid, 'title', 'Modal screenshots');
  let project = await db.collection('projects').findOne({ _id: pid });
  const p0 = project.processes[0];
  await callIn(p, 'addActivity', pid, p0.id, activity(p0, 'First activity', 2));
  await callIn(p, 'addActivity', pid, p0.id, activity(p0, 'Second activity', 12));
  project = await db.collection('projects').findOne({ _id: pid });
  const [a1, a2] = project.processes[0].activities;
  await callIn(p, 'addFlow', pid, { title: 'Prototypes', description: 'The prototypes go to the tests', resource: 'Prototypes', type: 'material resources', weight: 3, firstNode: a1.id, secondNode: a2.id });
  await callIn(p, 'addContradiction', pid, { title: 'Time', description: 'Not enough time for the tests', firstNode: a1.subject.id, secondNode: a2.object.id });
  project = await db.collection('projects').findOne({ _id: pid });
  const flow = project.flows[0], contradiction = project.contradictions[0];

  await p.goto(base + '/projects/' + pid);
  await p.waitForSelector('.activity-button[data-activity-mode="edit"]', { state: 'attached', timeout: 30000 });
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(2500);

  const modals = [
    ['activity-edit', 'OmdActivity', { project: pid, process: p0.id, activity: a1.id, mode: 'edit' }],
    ['activity-add', 'OmdActivity', { project: pid, process: p0.id, activity: undefined, mode: 'add' }],
    ['flow-edit', 'OmdFlow', { projectId: pid, flowId: flow.id, mode: 'edit' }],
    ['flow-add', 'OmdFlow', { projectId: pid, flowId: 'new flow', mode: 'add' }],
    ['contradiction-edit', 'OmdContradiction', { projectId: pid, contradictionId: contradiction.id, mode: 'edit' }],
    ['contradiction-add', 'OmdContradiction', { projectId: pid, contradictionId: 'new contradiction', mode: 'add' }],
  ];
  const files = [];
  for (const [name, template, data] of modals) {
    await p.evaluate(([t, d]) => Modal.show(t, function() { return d; }), [template, data]);
    await p.waitForSelector('.modal.show .modal-content'); await p.waitForTimeout(1500);
    const tabs = await p.$$eval('.modal.show .modal-content .nav-tabs a.nav-link', links => links.map(l => l.getAttribute('href')));
    for (const href of tabs) {
      await p.click(`.modal.show .modal-content .nav-tabs a[href="${href}"]`);
      await p.mouse.move(1, 1); await p.waitForTimeout(1200);
      const file = `${name}-${href.replace('#', '').replace(/-tab$/, '')}.png`;
      await p.locator('.modal.show .modal-content').screenshot({ path: path.join(out, file), animations: 'disabled' });
      files.push(file);
    }
    await p.screenshot({ path: path.join(out, 'page-' + name + '.png') });
    await p.evaluate(() => Modal.hide());
    await p.waitForSelector('.modal-backdrop', { state: 'detached' }); await p.waitForTimeout(800);
  }
  console.log('project', pid, '|', files.length, 'screenshots in', out);
  console.log(files.join('\n'));
  console.log('page errors', JSON.stringify(errors));
  if (traceFile) fs.writeFileSync(traceFile, JSON.stringify({ screenshots: files, pageErrors: errors }, null, 1) + '\n');
  await client.close(); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
