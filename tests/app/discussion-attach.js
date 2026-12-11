// Discussions on an activity, a flow and a contradiction (branch platform-contract): once a discussion exists (its
// second comment), its id is recorded in the element's document of the same project (activities.activityData.discussion,
// flows.flowData.discussion, contradictions.contradictionData.discussion), and only in that one.
// Usage: (platform) tests/run discussion-attach.js [base URL]   (default http://localhost:3000; dev DB on port + 1)
const { chromium } = require('playwright-core');
const helpers = require('omp/helpers.js');
const { base: envBase, mongoUrl, loginWithPassword, mongodb } = helpers;
const { MongoClient } = mongodb();
const base = process.argv[2] || envBase;
// MONGO_URL (helpers' mongoUrl), unless a base URL is given: then its dev DB on port + 1
const mongo = process.argv[2] ? 'mongodb://127.0.0.1:' + (Number(new URL(base).port) + 1) + '/meteor' : mongoUrl;
const activity = (proc, title) => ({
  processId: proc.id, processTitle: proc.title, title, description: 'd', id: 'newIdToBeReplaced',
  ...Object.fromEntries(['subject', 'object', 'outcome', 'tools', 'rules', 'roles', 'community'].map(k => [k, { title: k, description: k, id: 'newIdToBeReplaced' }])),
  time: { start: new Date('2026-01-01T10:00:00Z'), end: new Date('2026-01-02T10:00:00Z') }, participation: 'Shared control',
});
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const p = await (await b.newContext()).newPage();
  await p.goto(base + '/'); await p.waitForTimeout(2500);
  await loginWithPassword(p);
  const call = (n, ...a) => p.evaluate(([n, a]) => new Promise(res => Meteor.apply(n, a, (e, x) => res(e ? { error: e.error } : x))), [n, a]);
  const db = (await MongoClient.connect(mongo)).db();
  let failures = 0;
  const check = (what, got, want) => {
    const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) failures++;
    console.log((ok ? 'PASS ' : 'FAIL ') + what + ': ' + JSON.stringify(got) + (ok ? '' : ' (expected ' + JSON.stringify(want) + ')'));
  };
  const pid = await call('createProject');
  let pr = await db.collection('projects').findOne({ _id: pid }); const [p0, p1] = pr.processes;
  await call('addActivity', pid, p0.id, activity(p0, 'A')); await call('addActivity', pid, p1.id, activity(p1, 'B'));
  pr = await db.collection('projects').findOne({ _id: pid });
  const [A] = pr.processes[0].activities, [B] = pr.processes[1].activities;
  await call('addFlow', pid, { title: 'F', description: 'fd', resource: 'r', type: 'financial resources', weight: 1, firstNode: A.id, secondNode: B.id });
  await call('addContradiction', pid, { title: 'K', description: 'cd', firstNode: A.subject.id, secondNode: B.object.id });
  const F = await db.collection('flows').findOne({ projectId: pid }), K = await db.collection('contradictions').findOne({ projectId: pid });
  const targets = [['activity', 'activities', A.id, 'activityData'], ['flow', 'flows', F._id, 'flowData'], ['contradiction', 'contradictions', K._id, 'contradictionData']];
  for (const [what, col, id] of targets) {
    for (const n of [1, 2]) await call('updateDiscussion', pid + '-' + id, { commentId: what + n, body: what + ' comment ' + n });
  }
  await p.waitForTimeout(1000);
  for (const [what, col, id, field] of targets) {
    const room = await db.collection('discussions').findOne({ roomId: pid + '-' + id });
    const doc = await db.collection(col).findOne({ _id: id });
    check(what + ': discussion id in its document', doc && doc[field].discussion, room && room._id);
  }
  // A room of another project that names this project's activity: the activity keeps its own discussion
  const pid2 = await call('createProject');
  for (const n of [1, 2]) await call('updateDiscussion', pid2 + '-' + A.id, { commentId: 'x' + n, body: 'other project ' + n });
  await p.waitForTimeout(500);
  const roomA = await db.collection('discussions').findOne({ roomId: pid + '-' + A.id });
  check('other project room: activity A unchanged', (await db.collection('activities').findOne({ _id: A.id })).activityData.discussion, roomA._id);
  await call('deleteProject', pid2);
  check('activity B: no discussion', (await db.collection('activities').findOne({ _id: B.id })).activityData.discussion, undefined);
  await call('deleteProject', pid);
  console.log(failures ? failures + ' FAILURES' : 'ALL PASS');
  await b.close(); process.exit(0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
