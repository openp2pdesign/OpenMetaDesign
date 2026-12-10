// ActivityElements (branch fix/data-bugs): editActivity and editActivityNewProcess must update the copies of the
// activity's 7 elements in the ActivityElements collection (description; processId on a move), and touch only that
// activity's elements (an element id of another activity, sent in activityData, is not written). The unused
// autocompleteActivityElements publication and ActivityElementPill template no longer exist.
// Usage: (platform) tests/run activity-elements.js   (app on BASE, default :3000, dev DB, tester1 / Passw0rd!x)
const { chromium } = require('playwright-core');
const helpers = require('omp/helpers.js');
const { base, mongoUrl, loginWithPassword, mongodb } = helpers;
const { MongoClient } = mongodb();
const KINDS = ['subject', 'object', 'outcome', 'tools', 'rules', 'roles', 'community'];
const activity = (proc, title, suffix) => Object.assign({
  processId: proc.id, processTitle: proc.title, title, description: 'd', id: 'newIdToBeReplaced',
  time: { start: new Date('2026-01-01T10:00:00Z'), end: new Date('2026-01-02T10:00:00Z') }, participation: 'Shared control',
}, Object.fromEntries(KINDS.map(k => [k, { title: k, description: k + suffix, id: 'newIdToBeReplaced' }])));
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const p = await (await b.newContext()).newPage();
  await p.goto(base + '/'); await p.waitForTimeout(2500);
  await loginWithPassword(p);
  const call = (n, ...a) => p.evaluate(([n, a]) => new Promise(res => Meteor.apply(n, a, (e, x) => res(e ? { error: e.error, reason: e.reason } : { result: x }))), [n, a]);
  const db = (await MongoClient.connect(mongoUrl)).db();
  let failures = 0;
  const check = (what, got, want) => {
    const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) failures++;
    console.log((ok ? 'PASS ' : 'FAIL ') + what + ': ' + JSON.stringify(got) + (ok ? '' : ' (expected ' + JSON.stringify(want) + ')'));
  };
  const pid = (await call('createProject')).result;
  let pr = await db.collection('projects').findOne({ _id: pid }); const [p0, p1] = pr.processes;
  await call('addActivity', pid, p0.id, activity(p0, 'A', ' 1'));
  await call('addActivity', pid, p0.id, activity(p0, 'B', ' 1'));
  pr = await db.collection('projects').findOne({ _id: pid });
  const [A, B] = ['A', 'B'].map(t => pr.processes[0].activities.find(a => a.title === t));
  const elements = async id => (await db.collection('activityelements').find({ activityId: id }).toArray())
    .map(e => ({ kind: e.activityElementData.title, description: e.activityElementData.description, processId: e.processId, idOk: e._id === e.activityElementData.id }))
    .sort((x, y) => x.kind.localeCompare(y.kind));
  const want = (suffix, proc) => KINDS.map(k => ({ kind: k, description: k + suffix, processId: proc.id, idOk: true })).sort((x, y) => x.kind.localeCompare(y.kind));
  check('after add: A', await elements(A.id), want(' 1', p0));
  // editActivity: new descriptions for every element; B's subject id smuggled into A's "subject"
  const editA = Object.assign({}, A, Object.fromEntries(KINDS.map(k => [k, { title: k, description: k + ' 2', id: A[k].id }])));
  // (since platform 0.4 the methods return the item operation's result)
  check('editActivity', ((await call('editActivity', pid, p0.id, A.id, editA)).result || {}).status, 'ok');
  check('editActivity: A elements updated', await elements(A.id), want(' 2', p0));
  const spoof = Object.assign({}, editA, { subject: { title: 'subject', description: 'spoofed', id: B.subject.id } });
  await call('editActivity', pid, p0.id, A.id, spoof);
  check('editActivity: B untouched by an id of B in A', await elements(B.id), want(' 1', p0));
  // editActivityNewProcess: move A to p1 with new descriptions
  const moveA = Object.assign({}, editA, { processId: p1.id, processTitle: p1.title }, Object.fromEntries(KINDS.map(k => [k, { title: k, description: k + ' 3', id: A[k].id }])));
  check('editActivityNewProcess', ((await call('editActivityNewProcess', pid, p0.id, p1.id, A.id, moveA)).result || {}).status, 'ok');
  check('editActivityNewProcess: A elements updated and moved', await elements(A.id), want(' 3', p1));
  check('editActivityNewProcess: B untouched', await elements(B.id), want(' 1', p0));
  // The unused autocomplete publication and pill template are removed
  check('sub autocompleteActivityElements', await p.evaluate(() => new Promise(done => {
    Meteor.subscribe('autocompleteActivityElements', { 'activityElementData.title': { $regex: 's', $options: 'i' } }, { limit: 3 },
      { onReady: () => done('ready'), onStop: e => done(e ? 'error ' + e.error : 'stopped') });
  })), 'error 404');
  check('Template.ActivityElementPill', await p.evaluate(() => typeof Template.ActivityElementPill), 'undefined');
  await call('deleteProject', pid);
  console.log(failures ? failures + ' FAILURES' : 'ALL PASS');
  await b.close(); process.exit(0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
