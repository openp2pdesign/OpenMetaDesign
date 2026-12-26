// Calls every project method on a fresh project (as tester1, through the browser like the client does), then dumps the
// resulting documents with ids and dates normalised, so two runs (e.g. before/after a server refactor) can be diffed.
// Usage: (platform) tests/run methods-trace.js <out.json> [waitMs]   (waitMs: pause after each call, default 1500; the old callback-style
// methods finish their work after returning, so give them time)
const { chromium } = require('playwright-core');
const fs = require('fs');
const helpers = require('omp/helpers.js');
const { base, mongoUrl, loginWithPassword, mongodb } = helpers;
const { MongoClient } = mongodb();
const [out, waitArg] = process.argv.slice(2);
if (!out) { console.error('usage: (platform) tests/run methods-trace.js <out.json> [waitMs]'); process.exit(1); }
const WAIT = +(waitArg || 1500);
const errs = [];
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const p = await (await b.newContext()).newPage();
  p.on('pageerror', e => errs.push('pageerror: ' + (e.message || '').slice(0, 200)));
  // Not the "load" event: the icon font's CDN can stall it
  await p.goto(base + '/', { waitUntil: 'domcontentloaded' });
  // Until Meteor has started and is connected, however long the page takes to load
  await p.waitForFunction(() => window.Meteor && Meteor.status && Meteor.status().connected && (window.Package || {})['accounts-password'], null, { timeout: 60000 });
  await loginWithPassword(p);
  const results = []; global.__results = results;
  const call = async (name, ...args) => {
    const r = await p.evaluate(([n, a]) => new Promise(res => Meteor.apply(n, a, (e, x) => res(e ? { error: e.error, reason: e.reason, details: e.details } : { result: x === undefined ? '<undefined>' : x }))), [name, args]);
    await p.waitForTimeout(WAIT);
    results.push([name, r]); return r;
  };
  const c = await MongoClient.connect(mongoUrl); const db = c.db();
  const project = id => db.collection('projects').findOne({ _id: id });
  const activity = (proc, n, title) => ({
    processId: proc.id, processTitle: proc.title, title, description: 'd ' + title, id: 'newIdToBeReplaced', number: n,
    subject: { title: 'subject', description: 's ' + title, id: 'newIdToBeReplaced' }, object: { title: 'object', description: 'o ' + title, id: 'newIdToBeReplaced' },
    outcome: { title: 'outcome', description: 'u ' + title, id: 'newIdToBeReplaced' }, tools: { title: 'tools', description: 't ' + title, id: 'newIdToBeReplaced' },
    rules: { title: 'rules', description: 'r ' + title, id: 'newIdToBeReplaced' }, roles: { title: 'roles', description: 'ro ' + title, id: 'newIdToBeReplaced' },
    community: { title: 'community', description: 'c ' + title, id: 'newIdToBeReplaced' },
    time: { start: new Date('2026-01-01T10:00:00Z'), end: new Date('2026-01-02T10:00:00Z') }, participation: 'Shared control',
  });
  const pid = (await call('createProject')).result;
  await call('editProjectField', pid, 'title', 'Trace project');
  let pr = await project(pid); const [p0, p1] = pr.processes;
  await call('addActivity', pid, p0.id, activity(p0, undefined, 'A1'));
  await call('addActivity', pid, p0.id, activity(p0, undefined, 'A2'));
  pr = await project(pid);
  const [a1, a2] = pr.processes[0].activities;
  await call('editActivity', pid, p0.id, a1.id, { ...a1, title: 'A1 edited' });
  await call('editActivityNewProcess', pid, p0.id, p1.id, a2.id, { ...a2, processId: p1.id, processTitle: p1.title });
  await call('editActivityLocation', pid, p0.id, a1.id, { street: 'Via Roma', number: 1, postalcode: '09100', city: 'Cagliari', country: 'Italy', url: '' });
  await call('addFlow', pid, { title: 'F1', description: 'fd', resource: 'r', type: 'financial resources', weight: 2, firstNode: a1.id, secondNode: a2.id });
  pr = await project(pid); const f1 = pr.flows[0];
  await call('updateFlow', pid, f1.id, { ...f1, title: 'F1 edited' });
  await call('contradictionLevel', a1.subject.id, a1.object.id);
  await call('addContradiction', pid, { title: 'C1', description: 'cd', firstNode: a1.subject.id, secondNode: a2.object.id });
  pr = await project(pid); const c1 = pr.contradictions[0];
  await call('updateContradiction', pid, c1.id, { title: 'C1 edited', description: 'cd', firstNode: a1.subject.id, secondNode: a1.object.id, id: c1.id });
  const comment = (n, by) => ({ commentId: 'comment' + n, body: 'hello ' + n, createdBy: 'tester1', createdByID: by, createdAt: new Date('2026-01-03T10:00:00Z') });
  const me = await p.evaluate(() => Meteor.userId());
  await call('updateDiscussion', pid + '-' + a1.id, comment(1, me));
  await call('updateDiscussion', pid + '-' + a1.id, comment(2, me));
  await call('updateDiscussion', pid + '-' + f1.id, comment(3, me));
  await call('updateDiscussion', pid + '-description', comment(4, me));
  await call('updateInvitedUsersToProject', pid, ['regmx9jn84w']);
  await call('deleteFlow', f1.id, pid);
  await call('deleteContradiction', c1.id, pid);
  await call('deleteActivityButNotFlowsContradictions', pid, p1.id, a2.id);
  await call('addFlow', pid, { title: 'F2', description: 'fd', resource: 'r', type: 'financial resources', weight: 1, firstNode: a1.id, secondNode: a1.id });
  await call('deleteActivity', pid, p0.id, a1.id);
  await p.waitForTimeout(WAIT);
  // Dump everything about the project
  const q = { projectId: pid };
  const dump = {
    results,
    project: await project(pid),
    activities: await db.collection('activities').find(q).sort({ 'activityData.number': 1 }).toArray(),
    activityelements: await db.collection('activityelements').find(q).sort({ activityNumber: 1, 'activityElementData.title': 1 }).toArray(),
    flows: await db.collection('flows').find(q).sort({ 'flowData.title': 1 }).toArray(),
    contradictions: await db.collection('contradictions').find(q).sort({ 'contradictionData.title': 1 }).toArray(),
    discussions: await db.collection('discussions').find(q).sort({ attachedToDescription: 1 }).toArray(),
    editstats: await db.collection('editstats').countDocuments(q),
    commentstats: await db.collection('commentstats').countDocuments(q),
    projectstats: await db.collection('projectstats').findOne(q),
    invited: await db.collection('invited_users_to_projects').findOne(q),
  };
  await call('deleteProject', pid);
  const left = {};
  for (const col of ['projects', 'activities', 'activityelements', 'flows', 'contradictions', 'discussions', 'projectstats', 'editstats', 'commentstats', 'invited_users_to_projects'])
    left[col] = await db.collection(col).countDocuments(col === 'projects' ? { _id: pid } : q);
  dump.afterDeleteProject = left;
  dump.pageErrors = [...new Set(errs)];
  await c.close(); await b.close();
  // projectstats groups the counts in time buckets (10 minutes for a young project): a run that crosses a boundary
  // splits a count over two buckets. Keep only each topic's total, in one bucket, so runs compare whatever the clock.
  for (const t of (dump.projectstats && dump.projectstats.dataByTopic) || [])
    if (Array.isArray(t.dates)) t.dates = [{ value: t.dates.reduce((s, d) => s + (d.value || 0), 0), date: '<date>' }];
  // Normalise: Meteor ids -> <id N> in order of first appearance, dates -> <date>, projectstats dates -> counted
  let json = JSON.stringify(dump, null, 1);
  const ids = new Map();
  json = json.replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z/g, m => m.startsWith('2026-01-0') ? m : '<date>');
  json = json.replace(/\b[23456789ABCDEFGHJKLMNPQRSTWXYZabcdefghijkmnopqrstuvwxyz]{17}\b/g, m => { if (!ids.has(m)) ids.set(m, '<id' + ids.size + '>'); return ids.get(m); });
  fs.writeFileSync(out, json);
  console.log('wrote', out, '| calls:', results.map(([n, r]) => n + (r.error ? ' ERR(' + r.error + ': ' + r.reason + ')' : '=' + JSON.stringify(r.result).slice(0, 20))).join(', '));
  console.log('after deleteProject:', JSON.stringify(left), '| page errors:', JSON.stringify(dump.pageErrors));
})().catch(e => { console.error("FAIL", e.stack, JSON.stringify(global.__results)); process.exit(1); });
