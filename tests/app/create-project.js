// createProject (branch fix/data-bugs): the creator is in users[], the creation is version 1 (with the diff from an
// empty project, as before) and the first edit in the statistics, and stays there after the next edit.
// Usage: (platform) tests/run create-project.js   (app on BASE, default :3000, dev DB, tester1 / Passw0rd!x)
const { chromium } = require('playwright-core');
const helpers = require('omp/helpers.js');
const { base, mongoUrl, loginWithPassword, mongodb } = helpers;
const { MongoClient } = mongodb();
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const p = await (await b.newContext()).newPage();
  await p.goto(base + '/'); await p.waitForTimeout(2500);
  await loginWithPassword(p);
  const call = (n, ...a) => p.evaluate(([n, a]) => new Promise(res => Meteor.apply(n, a, (e, x) => res(e ? { error: e.error, reason: e.reason } : { result: x }))), [n, a]);
  const me = await p.evaluate(() => ({ id: Meteor.userId(), username: Meteor.user().username }));
  const db = (await MongoClient.connect(mongoUrl)).db();
  let failures = 0;
  const check = (what, got, want) => {
    const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) failures++;
    console.log((ok ? 'PASS ' : 'FAIL ') + what + ': ' + JSON.stringify(got) + (ok ? '' : ' (expected ' + JSON.stringify(want) + ')'));
  };
  const total = s => s.dataByTopic[0].dates.reduce((a, d) => a + d.value, 0);
  const pid = (await call('createProject')).result;
  await p.waitForTimeout(1000);
  // Platform 0.4: the versions are in their own collection; read them into pr.versions, as before
  const project = async id => { const pr = await db.collection('projects').findOne({ _id: id }); if (pr) pr.versions = await db.collection('projectVersions').find({ projectId: id }).sort({ number: 1 }).toArray(); return pr; };
  let pr = await project(pid);
  check('users[] after creation', pr.users || [], [{ id: me.id, username: me.username }]);
  check('versions after creation', pr.versions.map(v => v.number), [1]);
  check('versionsCount after creation', pr.versionsCount, 1);
  const d1 = JSON.parse(pr.versions[0].diff);
  // As before: the diff from {} to the project as built by createProject (no _id, no autoValue fields)
  check('version 1 diff: paths', d1.map(x => x.path.join('.')).sort(),
    ['community', 'contradictions', 'description', 'designers', 'flows', 'license', 'processes', 'release', 'separators', 'title', 'versions']);
  check('version 1 by', pr.versions[0].updatedAtBy, me.username);
  check('editstats after creation', await db.collection('editstats').countDocuments({ projectId: pid }), 1);
  let stats = await db.collection('projectstats').findOne({ projectId: pid });
  check('chart edits after creation', total(stats), 1);
  await call('editProjectField', pid, 'title', 'Edited');
  await p.waitForTimeout(1000);
  stats = await db.collection('projectstats').findOne({ projectId: pid });
  check('editstats after one edit', await db.collection('editstats').countDocuments({ projectId: pid }), 2);
  check('chart edits after one edit (creation kept)', total(stats), 2);
  pr = await project(pid);
  check('versions after one edit', pr.versions.map(v => v.number), [1, 2]);
  await call('deleteProject', pid);
  console.log(failures ? failures + ' FAILURES' : 'ALL PASS');
  await b.close(); process.exit(0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
