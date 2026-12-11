// deleteActivity (branch fix/data-bugs): activities A, B, C, D; flow A-B, flow C-D; contradiction A-B
// (A's subject - B's object) and contradiction C-D; delete A. Expected: B, C, D stay; flow C-D and contradiction C-D
// stay (in the project and in their collections); flow A-B and contradiction A-B are gone everywhere; A's activity and
// activity elements are gone; one new version and one EditStats row, as on 0.3: since platform 0.4 the version is the
// activity's removal, with flow A-B and contradiction A-B in its cascade (removeItem's `with`).
// Usage: (platform) tests/run delete-activity.js   (app on BASE, default :3000, dev DB, tester1 / Passw0rd!x)
const { chromium } = require('playwright-core');
const helpers = require('omp/helpers.js');
const { base, mongoUrl, loginWithPassword, mongodb } = helpers;
const { MongoClient } = mongodb();
const activity = (proc, title) => ({
  processId: proc.id, processTitle: proc.title, title, description: 'd', id: 'newIdToBeReplaced',
  subject: { title: 'subject', description: 's', id: 'newIdToBeReplaced' }, object: { title: 'object', description: 'o', id: 'newIdToBeReplaced' },
  outcome: { title: 'outcome', description: 'u', id: 'newIdToBeReplaced' }, tools: { title: 'tools', description: 't', id: 'newIdToBeReplaced' },
  rules: { title: 'rules', description: 'r', id: 'newIdToBeReplaced' }, roles: { title: 'roles', description: 'ro', id: 'newIdToBeReplaced' },
  community: { title: 'community', description: 'c', id: 'newIdToBeReplaced' },
  time: { start: new Date('2026-01-01T10:00:00Z'), end: new Date('2026-01-02T10:00:00Z') }, participation: 'Shared control',
});
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const p = await (await b.newContext()).newPage();
  await p.goto(base + '/'); await p.waitForTimeout(2500);
  await loginWithPassword(p);
  const call = (n, ...a) => p.evaluate(([n, a]) => new Promise(res => Meteor.apply(n, a, (e, x) => res(e ? { error: e.error, reason: e.reason } : { result: x }))), [n, a]);
  const db = (await MongoClient.connect(mongoUrl)).db();
  // Platform 0.4: the versions are in their own collection; read them into pr.versions, as before
  const project = async id => { const pr = await db.collection('projects').findOne({ _id: id }); if (pr) pr.versions = await db.collection('projectVersions').find({ projectId: id }).sort({ number: 1 }).toArray(); return pr; };
  const pid = (await call('createProject')).result;
  let pr = await project(pid); const [p0, p1] = pr.processes;
  for (const [proc, t] of [[p0, 'A'], [p0, 'B'], [p1, 'C'], [p1, 'D']]) await call('addActivity', pid, proc.id, activity(proc, t));
  pr = await project(pid);
  const all = pr.processes.flatMap(x => x.activities); const act = t => all.find(a => a.title === t);
  const [A, B, C, D] = ['A', 'B', 'C', 'D'].map(act);
  const flow = (title, x, y) => ({ title, description: 'fd', resource: 'r', type: 'financial resources', weight: 1, firstNode: x.id, secondNode: y.id });
  await call('addFlow', pid, flow('F A-B', A, B));
  await call('addFlow', pid, flow('F C-D', C, D));
  await call('addContradiction', pid, { title: 'K A-B', description: 'cd', firstNode: A.subject.id, secondNode: B.object.id });
  await call('addContradiction', pid, { title: 'K C-D', description: 'cd', firstNode: C.subject.id, secondNode: D.object.id });
  pr = await project(pid);
  const versionsBefore = pr.versions.length, statsBefore = await db.collection('editstats').countDocuments({ projectId: pid });
  const r = await call('deleteActivity', pid, p0.id, A.id);
  await p.waitForTimeout(1500);
  pr = await project(pid);
  const q = { projectId: pid };
  const titles = docs => docs.map(d => d).sort();
  const got = {
    result: r.error ? 'ERR ' + r.error : 'OK',
    projectActivities: titles(pr.processes.flatMap(x => x.activities.map(a => a.title))),
    projectFlows: titles(pr.flows.map(f => f.title)),
    projectContradictions: titles(pr.contradictions.map(c => c.title)),
    activitiesCollection: titles((await db.collection('activities').find(q).toArray()).map(a => a.activityData.title)),
    activityElementsOfA: await db.collection('activityelements').countDocuments({ activityId: A.id }),
    activityElements: await db.collection('activityelements').countDocuments(q),
    flowsCollection: titles((await db.collection('flows').find(q).toArray()).map(f => f.flowData.title)),
    contradictionsCollection: titles((await db.collection('contradictions').find(q).toArray()).map(c => c.contradictionData.title)),
    newVersions: pr.versions.length - versionsBefore,
    version: (v => v && { op: v.op, kind: v.kind, item: v.item && v.item.title,
      cascade: (v.cascade || []).map(c => c.kind + ':' + c.item.title).sort() })(pr.versions[versionsBefore]),
    newEditStats: await db.collection('editstats').countDocuments(q) - statsBefore,
  };
  const want = {
    result: 'OK', projectActivities: ['B', 'C', 'D'], projectFlows: ['F C-D'], projectContradictions: ['K C-D'],
    activitiesCollection: ['B', 'C', 'D'], activityElementsOfA: 0, activityElements: 21, flowsCollection: ['F C-D'],
    contradictionsCollection: ['K C-D'], newVersions: 1,
    version: { op: 'remove', kind: 'activities', item: 'A', cascade: ['contradictions:K A-B', 'flows:F A-B'] }, newEditStats: 1,
  };
  let failures = 0;
  for (const k of Object.keys(want)) {
    const ok = JSON.stringify(got[k]) === JSON.stringify(want[k]); if (!ok) failures++;
    console.log((ok ? 'PASS ' : 'FAIL ') + k + ': ' + JSON.stringify(got[k]) + (ok ? '' : ' (expected ' + JSON.stringify(want[k]) + ')'));
  }
  await call('deleteProject', pid);
  console.log(failures ? failures + ' FAILURES' : 'ALL PASS');
  await b.close(); process.exit(0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
