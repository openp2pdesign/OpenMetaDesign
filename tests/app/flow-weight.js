// The flow view's line (ui/modals/project/flow_view): its thickness is scaled by the weights of the flows of the
// flow's own project, not of every flow the browser has. A check: PASS/FAIL per case, ends with ALL PASS.
// The admin (tester1) receives every project's flows: project P has two flows, weights 1 and 3; project Q one flow,
// weight 100. P's flow of weight 3 is P's heaviest: the thickest line (20); its flow of weight 1 the thinnest (5).
// Before (all flows): weight 3 on a scale of 1 to 100 drew about 5.3, nearly as thin as weight 1.
// Usage: (platform) tests/run flow-weight.js   (BASE, MONGO_URL as for every script; dev DB, tester1 / Passw0rd!x)
const { chromium } = require('playwright-core');
const { base, mongoUrl, register, adminUser, loginWithPassword, mongodb } = require('omp/helpers.js');
const { MongoClient } = mongodb();

const callIn = (p, name, ...args) => p.evaluate(([n, a]) => new Promise(res => Meteor.apply(n, a, (e, x) =>
  res(e ? { error: e.error, reason: e.reason } : x === undefined ? null : x))), [name, args]);
const activity = (proc, title) => ({
  processId: proc.id, processTitle: proc.title, title, description: 'd ' + title,
  subject: { title: 'subject', description: 's', id: 'x' }, object: { title: 'object', description: 'o', id: 'x' },
  outcome: { title: 'outcome', description: 'u', id: 'x' }, tools: { title: 'tools', description: 't', id: 'x' },
  rules: { title: 'rules', description: 'r', id: 'x' }, roles: { title: 'roles', description: 'ro', id: 'x' },
  community: { title: 'community', description: 'c', id: 'x' },
  time: { start: new Date('2026-01-01T10:00:00Z'), end: new Date('2026-01-02T10:00:00Z') }, participation: 'Shared control',
});
const flow = (title, weight, a, b) => ({ title, description: 'fd', resource: 'r', type: 'financial resources', weight, firstNode: a, secondNode: b });

(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const client = await MongoClient.connect(mongoUrl); const db = client.db();
  let failures = 0;
  const check = (name, ok, now) => { if (!ok) failures++; console.log((ok ? 'PASS ' : 'FAIL ') + name + '\n     ' + JSON.stringify(now)); };
  if (!(await db.collection('users').findOne({ username: adminUser }))) await (await register(b, adminUser)).context().close();
  const p = await (await b.newContext({ viewport: { width: 1440, height: 1000 } })).newPage();
  const errors = [];
  p.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  await p.goto(base + '/'); await p.waitForTimeout(2500);
  await loginWithPassword(p);

  // Two projects, each with two activities and its flows
  const make = async (title, weights) => {
    const pid = await callIn(p, 'createProject');
    await callIn(p, 'editProjectField', pid, 'title', title);
    const p0 = (await db.collection('projects').findOne({ _id: pid })).processes[0];
    const a1 = (await callIn(p, 'addItem', pid, 'activities', activity(p0, 'A1'), { parentId: p0.id })).itemId;
    const a2 = (await callIn(p, 'addItem', pid, 'activities', activity(p0, 'A2'), { parentId: p0.id })).itemId;
    const flows = {};
    for (const w of weights) flows[w] = (await callIn(p, 'addFlow', pid, flow('W' + w, w, a1, a2))).itemId;
    return { pid, flows };
  };
  const P = await make('Flow weights P', [1, 3]);
  const Q = await make('Flow weights Q', [100]);

  await p.goto(base + '/projects/' + P.pid);
  await p.waitForSelector('.activity-button[data-activity-mode="edit"]', { state: 'attached', timeout: 30000 });
  await p.waitForTimeout(2000);
  // The line's stroke-width in the view tab of a flow of P
  const lineOf = async flowId => {
    await p.evaluate(d => Modal.show('OmdFlow', function() { return d; }), { projectId: P.pid, flowId, mode: 'edit' });
    await p.waitForSelector('.modal.show #flow-view-tab line[stroke="var(--omd-flow)"]', { state: 'attached', timeout: 15000 });
    await p.waitForTimeout(500);
    const width = Number(await p.$eval('.modal.show #flow-view-tab line[stroke="var(--omd-flow)"]', e => e.getAttribute('stroke-width')));
    await p.evaluate(() => Modal.hide());
    await p.waitForSelector('.modal-backdrop', { state: 'detached' }).catch(() => {}); await p.waitForTimeout(600);
    return width;
  };
  const heavy = await lineOf(P.flows[3]);
  const light = await lineOf(P.flows[1]);
  // The browser had Q's flow too (else the check would prove nothing)
  const clientHasQ = await p.evaluate(id => !!Meteor.connection._mongo_livedata_collections.flows.findOne({ _id: id }), Q.flows[100]);
  check('the browser has the other project\'s flow (weight 100)', clientHasQ, { clientHasQ });
  check('flow view: the heaviest flow of its project has the thickest line (20), the lightest the thinnest (5), whatever other projects\' flows weigh',
    heavy === 20 && light === 5, { weight3: heavy, weight1: light, before: { weight3: '≈5.3 (scale 1 to 100)', weight1: 5 } });
  check('no page errors', errors.length === 0, errors);

  for (const pid of [P.pid, Q.pid]) await callIn(p, 'deleteProject', pid);
  await client.close(); await b.close();
  console.log(failures ? failures + ' FAILED' : 'ALL PASS');
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error(e); console.log('FAILED (exception)'); process.exit(1); });
