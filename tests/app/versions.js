// Version numbering (branch fix/data-bugs). A fresh project (version 1) plus 19 sequential edits must have versions
// numbered exactly 1..20 and versionsCount 20. Then 5 edits in parallel, each on its own DDP connection (Meteor runs
// one connection's methods one at a time), 3 rounds, must add 15 distinct consecutive numbers 21..35, versionsCount 35.
// The edits go through editProjectField (the other methods use the same saveProjectChange).
// Usage: (platform) tests/run versions.js   (app on BASE, default :3000, dev DB, tester1 / Passw0rd!x)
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
  const db = (await MongoClient.connect(mongoUrl)).db();
  // Platform 0.4: the versions are in their own collection; read them into pr.versions, as before
  const project = async id => { const pr = await db.collection('projects').findOne({ _id: id }); if (pr) pr.versions = await db.collection('projectVersions').find({ projectId: id }).sort({ number: 1 }).toArray(); return pr; };
  const numbers = pr => pr.versions.map(v => v.number);
  const range = (a, z) => Array.from({ length: z - a + 1 }, (_, i) => a + i);
  let failures = 0;
  const check = (what, got, want) => {
    const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) failures++;
    console.log((ok ? 'PASS ' : 'FAIL ') + what + ': ' + JSON.stringify(got) + (ok ? '' : ' (expected ' + JSON.stringify(want) + ')'));
  };
  const pid = (await call('createProject')).result;
  for (let i = 1; i <= 19; i++) await call('editProjectField', pid, 'title', 'Sequential ' + i);
  let pr = await project(pid);
  check('sequential: numbers', numbers(pr), range(1, 20));
  check('sequential: versionsCount', pr.versionsCount, 20);
  // 3 rounds of 5 parallel edits, one DDP connection each (logged in with this page's token first, then all
  // five calls are sent together)
  const conns = await p.evaluate(() => Promise.all([1, 2, 3, 4, 5].map(i => new Promise(done => {
    const conn = DDP.connect(location.origin); (window.__conns = window.__conns || []).push(conn);
    conn.apply('login', [{ resume: Accounts._storedLoginToken() }], e => done(e ? 'login ' + e.message : 'OK'));
  }))));
  check('parallel: logins', conns, ['OK', 'OK', 'OK', 'OK', 'OK']);
  for (let round = 1; round <= 3; round++) {
    const parallel = await p.evaluate(([pid, round]) => Promise.all(window.__conns.map((conn, i) => new Promise(done => {
      const field = ['title', 'description', 'community', 'designers', 'release'][i];
      conn.apply('editProjectField', [pid, field, field === 'release' ? round + '.' + i : 'Parallel ' + round + '.' + i], e => done(e ? 'ERR ' + (e.error || e.message) : 'OK'));
    }))), [pid, round]);
    check('parallel round ' + round + ': calls', parallel, ['OK', 'OK', 'OK', 'OK', 'OK']);
  }
  await p.evaluate(() => window.__conns.forEach(c => c.disconnect()));
  pr = await project(pid);
  const added = numbers(pr).slice(20);
  check('parallel: new numbers (sorted)', [...added].sort((x, y) => x - y), range(21, 35));
  check('parallel: all distinct', new Set(numbers(pr)).size, pr.versions.length);
  check('parallel: versionsCount = versions.length', pr.versionsCount, pr.versions.length);
  check('parallel: users[] has the editor once', pr.users.length, 1);
  await call('deleteProject', pid);
  console.log(failures ? failures + ' FAILURES' : 'ALL PASS');
  await b.close(); process.exit(0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
