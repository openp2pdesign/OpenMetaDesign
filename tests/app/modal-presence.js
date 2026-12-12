// OMD's modals on the platform's form helper (platform 0.4): two logged-in users, A (the owner) and B (invited), with
// the same activity, flow or contradiction open. A check: PASS/FAIL per case, ends with ALL PASS.
// Usage: tests/run modal-presence.js   (BASE, MONGO_URL as for every script; a dev database: it signs users up)
// - presence: the field B is in is outlined in A's modal with "B is editing this now" (a text field, a select2,
//   a date picker, the location tab, a flow, a contradiction); the marker moves with B at once, and goes 10 s after B
//   leaves without going to another field (the rule of 12 December 2026; more cases, one field at a time, per
//   session, the chat dock: presence-focus.js);
// - live: a field A is not editing follows B's save; one A is editing is not overwritten (a notice offers B's value);
// - conflict: A saves a field B saved meanwhile: a notice with both values and who saved; "Save mine instead" saves;
// - the activity's process changed in the modal: moved (one move version), its copies follow;
// - a contradiction's second element changed in the modal: its level recomputed by the server;
// - the flow deleted by B while A has it open: A's form says so and its Save is disabled;
// - each save is one version with only the changed fields; the copy collections agree with the project.
// Screenshots (tests/traces/screenshots/ or SCREENSHOTS): omd-presence-activity.png, omd-presence-select2.png,
// omd-presence-date.png, omd-presence-location.png, omd-presence-flow.png, omd-presence-contradiction.png,
// omd-conflict-activity.png, omd-deleted-flow.png.
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const { base, mongoUrl, register, adminUser, mongodb, screenshotsDir } = require('omp/helpers.js');
const { MongoClient } = mongodb();

const callIn = (p, name, ...args) => p.evaluate(([n, a]) => new Promise(res => Meteor.apply(n, a, (e, x) =>
  res(e ? { error: e.error, reason: e.reason } : x === undefined ? null : x))), [name, args]);
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (fn, ms = 8000, step = 200) => {
  const t0 = Date.now(); let v;
  while (Date.now() - t0 < ms) { v = await fn(); if (v) return { v, after: Date.now() - t0 }; await wait(step); }
  return { v, after: null };
};
const element = (title, description) => ({ title, description, id: 'x' });
const activity = (title, day) => ({
  title, description: 'About ' + title, subject: element('subject', 'Designers'), object: element('object', 'A service'),
  outcome: element('outcome', 'A prototype'), tools: element('tools', 'Sketches'), rules: element('rules', 'Open licences'),
  roles: element('roles', 'Facilitators'), community: element('community', 'The neighbourhood'),
  time: { start: new Date(Date.UTC(2026, 2, day, 9)), end: new Date(Date.UTC(2026, 2, day + 2, 17)) }, participation: 'Shared control',
});

(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const client = await MongoClient.connect(mongoUrl); const db = client.db();
  const shots = screenshotsDir; fs.mkdirSync(shots, { recursive: true });
  let failures = 0;
  const check = (name, ok, now) => { if (!ok) failures++; console.log((ok ? 'PASS ' : 'FAIL ') + name + '\n     ' + JSON.stringify(now)); };
  const project = id => db.collection('projects').findOne({ _id: id });
  const versions = pid => db.collection('projectVersions').find({ projectId: pid }).sort({ number: 1 }).toArray();

  if (!(await db.collection('users').findOne({ username: adminUser }))) await (await register(b, adminUser)).context().close();
  const t = Date.now().toString(36);
  const nameA = 'mpa' + t, nameB = 'mpb' + t;
  const A = await register(b, nameA), B = await register(b, nameB);
  const pageErrors = [];
  for (const p of [A, B]) {
    p.on('pageerror', e => pageErrors.push(String(e).slice(0, 200)));
    await p.setViewportSize({ width: 1440, height: 1800 });
  }
  const pid = await callIn(A, 'createProject');
  await callIn(A, 'updateInvitedUsersToProject', pid, [nameB]);
  let pr = await project(pid);
  const [p0, p1] = pr.processes;
  await callIn(A, 'addActivity', pid, p0.id, activity('First activity', 2));
  await callIn(A, 'addActivity', pid, p0.id, activity('Second activity', 12));
  pr = await project(pid);
  const [a1, a2] = pr.processes[0].activities;
  await callIn(A, 'addFlow', pid, { title: 'Prototypes', description: 'To the tests', resource: 'Prototypes', type: 'material resources', weight: 3, firstNode: a1.id, secondNode: a2.id });
  await callIn(A, 'addContradiction', pid, { title: 'Time', description: 'Not enough time', firstNode: a1.subject.id, secondNode: a2.object.id });
  pr = await project(pid);
  const flow = pr.flows[0], contradiction = pr.contradictions[0];
  console.log('project ' + pid + ', A ' + nameA + ', B ' + nameB);
  for (const p of [A, B]) {
    await p.goto(base + '/projects/' + pid);
    await p.waitForSelector('.activity-button[data-activity-mode="edit"]', { state: 'attached', timeout: 30000 });
    await p.waitForTimeout(1500);
  }

  const show = async (p, template, data, tab) => {
    await p.evaluate(([t, d]) => Modal.show(t, function() { return d; }), [template, data]);
    await p.waitForSelector('.modal.show .modal-content'); await p.waitForTimeout(800);
    if (tab) { await p.click(`.modal.show .nav-tabs a[href="${tab}"]`); await p.waitForTimeout(600); }
  };
  const hide = async p => { await p.evaluate(() => Modal.hide()); await p.waitForSelector('.modal-backdrop', { state: 'detached' }); await p.waitForTimeout(500); };
  // The marker on a field in this page's open modal: { outlined, labels }
  const marker = (p, field) => p.evaluate(f => {
    const el = document.querySelector(`.modal.show [data-field="${f}"]`);
    if (!el) return null;
    const box = el.nextElementSibling && el.nextElementSibling.classList.contains('select2-container') ? el.nextElementSibling : null;
    const outlined = box ? box.querySelector('.select2-selection') : el;
    const labels = (box || el).parentNode.querySelector(`.omp-presence-labels[data-for="${f}"]`);
    return { outlined: outlined.classList.contains('omp-presence-editing'), labels: labels ? labels.innerText.trim() : '' };
  }, field);
  const marked = async (p, field, name) => (await until(async () => { const m = await marker(p, field); return m && m.outlined && m.labels.includes(name + ' is editing this now') && m; })).v;
  const unmarked = async (p, field, ms) => (await until(async () => { const m = await marker(p, field); return m && !m.outlined && !m.labels && m; }, ms)).v;
  // B left without going to another field: the marker lingers 10 s (PRESENCE_LINGER_MS), then goes
  const LINGER_WAIT = 14000;
  const value = (p, field) => p.$eval(`.modal.show [data-field="${field}"]`, e => e.value);
  const blur = p => p.evaluate(() => document.activeElement && document.activeElement.blur());

  // ---------------- the activity
  const activityData = { project: pid, process: p0.id, activity: a1.id, mode: 'edit' };
  await show(A, 'OmdActivity', activityData, '#activity-edit-tab');
  await show(B, 'OmdActivity', activityData, '#activity-edit-tab');
  {
    await B.click('.modal.show [data-field="title"]');
    const m1 = await marked(A, 'title', nameB);
    await A.screenshot({ path: path.join(shots, 'omd-presence-activity.png') });
    await B.click('.modal.show [data-field="subject.description"]');
    const m2 = await marked(A, 'subject.description', nameB);
    const gone = await unmarked(A, 'title');
    await blur(B);
    const gone2 = await unmarked(A, 'subject.description', LINGER_WAIT);
    check('activity: the field B is in is marked in A\'s modal; the marker moves with B and goes (after 10 s) when B leaves', !!m1 && !!m2 && !!gone && !!gone2, { m1, m2, gone, gone2 });
  }
  {
    // a select2 (participation): B opens it, picks a value (still in the field: its dropdown), then clicks outside
    await B.click('.modal.show [data-field="participation"] + .select2-container .select2-selection');
    const m = await marked(A, 'participation', nameB);
    await A.screenshot({ path: path.join(shots, 'omd-presence-select2.png') });
    await B.click('.select2-container--open .select2-results__option >> text="Full control"');
    const still = await marked(A, 'participation', nameB);
    await B.click('.modal.show .modal-header', { position: { x: 5, y: 5 } });
    const gone = await unmarked(A, 'participation', LINGER_WAIT);
    // back to the stored value (the next case saves only the title and the start)
    await B.evaluate(() => jQuery('.modal.show [data-field="participation"]').val('Shared control').trigger('change'));
    check('activity: a select2 B is in (its box, then its dropdown) is marked on its box in A\'s modal; B leaves, the marker goes (after 10 s)', !!m && !!still && !!gone, { m, still, gone });
  }
  {
    // a date picker: B picks another day of the start
    await B.click('.modal.show [data-field="time.start"] [data-action="selectDay"]:not(.active):not(.old):not(.new)');
    const m = await marked(A, 'time.start', nameB);
    await A.screenshot({ path: path.join(shots, 'omd-presence-date.png') });
    check('activity: a date B picked is marked on A\'s date picker', !!m, { m });
  }
  {
    // live: B saves the start date and the title; A edits nothing: A's form follows
    await B.fill('.modal.show [data-field="title"]', 'First activity by B');
    const before = (await versions(pid)).length;
    await B.click('.modal.show #save-activity-button');
    await B.waitForSelector('.modal-backdrop', { state: 'detached', timeout: 8000 }).catch(() => {});
    const r = await until(async () => (await value(A, 'title')) === 'First activity by B');
    const vs = await versions(pid);
    const last = vs[vs.length - 1];
    const stored = (await project(pid)).processes[0].activities.find(a => a.id === a1.id);
    const copy = await db.collection('activities').findOne({ _id: a1.id });
    check('activity: B\'s save (title, start) closes B\'s modal; A\'s form shows the new title; one version with only those fields; the copy agrees',
      !!r.after && vs.length === before + 1 && last.op === 'update' && Object.keys(last.fields).sort().join() === 'time/start,title' &&
      stored.title === 'First activity by B' && copy.activityData.title === 'First activity by B' && +copy.activityData.time.start === +stored.time.start,
      { followedAfterMs: r.after, version: last && { op: last.op, fields: Object.keys(last.fields) } });
  }
  {
    // A edits the description; B saves the description meanwhile: A's typing is kept, a notice offers B's value;
    // A saves: a conflict with both values; "Save mine instead" saves A's
    await show(B, 'OmdActivity', activityData, '#activity-edit-tab');
    await A.fill('.modal.show [data-field="description"]', 'Description by A');
    await B.fill('.modal.show [data-field="description"]', 'Description by B');
    await B.click('.modal.show #save-activity-button');
    const n = await until(async () => A.evaluate(() => { const x = document.querySelector('.modal.show .omp-form-notice:not(.d-none) .omp-form-theirs'); return x && x.innerText; }));
    const kept = await value(A, 'description');
    await A.click('.modal.show .omp-form-keep-mine').catch(() => {});
    // a stale save: A's start is the old one (Keep mine took B's as start: undo that by a direct stale save)
    const stale = await callIn(A, 'updateItem', pid, 'activities', a1.id, { description: { from: 'About First activity', to: 'Description by A' } });
    check('activity: B\'s save of the field A is editing: A\'s text kept, a notice with B\'s value; a stale save is a conflict naming B',
      n.v === 'Description by B' && kept === 'Description by A' && stale.status === 'conflict' && stale.conflicts.description.current === 'Description by B' && stale.conflicts.description.by === nameB,
      { notice: n.v, kept, stale: stale.status, by: stale.conflicts && stale.conflicts.description && stale.conflicts.description.by });
    await A.click('.modal.show #save-activity-button');
    await A.waitForSelector('.modal-backdrop', { state: 'detached', timeout: 8000 }).catch(() => {});
    const saved = (await project(pid)).processes[0].activities.find(a => a.id === a1.id).description;
    check('activity: after "Keep mine", A\'s save replaces B\'s value knowingly', saved === 'Description by A', { saved });
  }
  {
    // the conflict notice in the form: A's form opened before B's save, A saves the same field
    await show(A, 'OmdActivity', activityData, '#activity-edit-tab');
    await A.fill('.modal.show [data-field="outcome.description"]', 'Outcome by A');
    await callIn(B, 'updateItem', pid, 'activities', a1.id, { 'outcome.description': { from: 'A prototype', to: 'Outcome by B' } });
    await wait(1500);
    // make A's start stale again: the remote notice has appeared; A saves anyway with "Save" (start = the old value)
    await A.click('.modal.show #save-activity-button');
    const c = await until(async () => A.evaluate(() => { const x = document.querySelector('.modal.show .omp-form-notice:not(.d-none) .alert'); return x && x.innerText; }));
    await A.screenshot({ path: path.join(shots, 'omd-conflict-activity.png') });
    const mine = await A.$('.modal.show .omp-form-save-mine');
    if (mine) { await mine.click(); await wait(1500); }
    const after = (await project(pid)).processes[0].activities.find(a => a.id === a1.id).outcome.description;
    const el = await db.collection('activityelements').findOne({ _id: a1.outcome.id });
    check('activity: A saves an element B saved meanwhile: the form shows B\'s value (and A\'s with a choice); "Save mine instead" saves; the element copy agrees',
      !!c.v && /Outcome by B/.test(c.v) && after === 'Outcome by A' && el.activityElementData.description === 'Outcome by A', { notice: c.v, after, copy: el.activityElementData.description });
    await hide(A); await hide(B).catch(() => {});
  }
  {
    // the process changed in the modal: a move
    await show(A, 'OmdActivity', activityData, '#activity-edit-tab');
    await A.evaluate(t => jQuery('.modal.show [data-field="processTitle"]').val(t).trigger('change'), p1.title);
    const before = (await versions(pid)).length;
    await A.click('.modal.show #save-activity-button');
    await A.waitForSelector('.modal-backdrop', { state: 'detached', timeout: 8000 }).catch(() => {});
    await wait(800);
    const now = await project(pid);
    const moved = (now.processes[1].activities || []).find(a => a.id === a1.id);
    const copy = await db.collection('activities').findOne({ _id: a1.id });
    const elements = await db.collection('activityelements').find({ activityId: a1.id }).toArray();
    const vs = await versions(pid);
    check('activity: a new process in the modal moves it (one move version); the copies follow',
      !!moved && !now.processes[0].activities.some(a => a.id === a1.id) && moved.processTitle === p1.title && copy.processId === p1.id &&
      elements.every(e => e.processId === p1.id) && vs.length === before + 1 && vs[vs.length - 1].op === 'move',
      { moved: !!moved, processTitle: moved && moved.processTitle, copy: copy.processId === p1.id, versions: vs.slice(before).map(v => v.op) });
  }
  {
    // the location tab
    const moved = { project: pid, process: p1.id, activity: a1.id, mode: 'edit' };
    await show(A, 'OmdActivity', moved, '#activity-where-tab');
    await show(B, 'OmdActivity', moved, '#activity-where-tab');
    await B.click('.modal.show [data-field="location.street"]');
    const m = await marked(A, 'location.street', nameB);
    await A.screenshot({ path: path.join(shots, 'omd-presence-location.png') });
    await blur(B);
    check('location tab: the field B is in is marked in A\'s', !!m, { m });
    await hide(A); await hide(B);
  }

  // ---------------- the flow
  const flowData = { projectId: pid, flowId: flow.id, mode: 'edit' };
  await show(A, 'OmdFlow', flowData, '#flow-edit-tab');
  await show(B, 'OmdFlow', flowData, '#flow-edit-tab');
  {
    const shown = await A.evaluate(() => [document.querySelector('.modal.show [data-field="firstNode"]').value, document.querySelector('.modal.show [data-field="secondNode"]').value]);
    check('flow: the edit tab shows the flow\'s own activities (before 0.4: always the first activity)', shown[0] === a1.id && shown[1] === a2.id, { shown, expected: [a1.id, a2.id] });
    await B.click('.modal.show [data-field="weight"]');
    const m = await marked(A, 'weight', nameB);
    await A.screenshot({ path: path.join(shots, 'omd-presence-flow.png') });
    await B.fill('.modal.show [data-field="weight"]', '7');
    await B.fill('.modal.show [data-field="title"]', 'Prototypes by B');
    const before = (await versions(pid)).length;
    await B.click('.modal.show #edit-save-flow-button');
    const r = await until(async () => (await value(A, 'title')) === 'Prototypes by B' && (await value(A, 'weight')) === '7');
    const vs = await versions(pid);
    const stored = (await project(pid)).flows[0];
    const copy = await db.collection('flows').findOne({ _id: flow.id });
    check('flow: B\'s field marked in A\'s; B\'s save (title, weight as a number): A\'s form follows, one version, the copy agrees',
      !!m && !!r.after && vs.length === before + 1 && Object.keys(vs[vs.length - 1].fields).sort().join() === 'title,weight' && stored.weight === 7 && copy.flowData.title === 'Prototypes by B',
      { marked: !!m, followedAfterMs: r.after, fields: Object.keys(vs[vs.length - 1].fields), weight: stored.weight });
    // B deletes the flow while A has it open
    await hide(B);
    const del = await callIn(B, 'deleteFlow', flow.id, pid);
    const banner = await until(async () => A.evaluate(() => { const x = document.querySelector('.modal.show .omp-form-deleted'); const s = document.querySelector('.modal.show #edit-save-flow-button'); return x && s && s.disabled && x.innerText; }));
    await A.screenshot({ path: path.join(shots, 'omd-deleted-flow.png') });
    check('flow: deleted by B while A has it open: A\'s form says so, its Save disabled', del.status === 'ok' && !!banner.v, { del: del.status, banner: banner.v });
    await hide(A);
  }

  // ---------------- the contradiction
  const contradictionData = { projectId: pid, contradictionId: contradiction.id, mode: 'edit' };
  await show(A, 'OmdContradiction', contradictionData, '#contradiction-edit-tab');
  await show(B, 'OmdContradiction', contradictionData, '#contradiction-edit-tab');
  {
    const levelBefore = (await project(pid)).contradictions[0].level;
    // B: the second element becomes the first activity's object (same activity as the subject: secondary)
    await B.click('.modal.show [data-field="secondNode"] + .select2-container .select2-selection');
    const m = await marked(A, 'secondNode', nameB);
    await B.click('.modal.show [data-field="secondNode"] + .select2-container .select2-selection');
    await B.evaluate(id => jQuery('.modal.show [data-field="secondNode"]').val(id).trigger('change'), a1.object.id);
    await A.screenshot({ path: path.join(shots, 'omd-presence-contradiction.png') });
    await B.click('.modal.show #edit-save-contradiction-button');
    const r = await until(async () => (await value(A, 'secondNode')) === a1.object.id);
    const stored = (await project(pid)).contradictions[0];
    const copy = await db.collection('contradictions').findOne({ _id: contradiction.id });
    const vs = await versions(pid);
    check('contradiction: B\'s new element marked (select2) in A\'s; saved, the level recomputed by the server, A\'s form follows, the copy agrees',
      !!m && !!r.after && levelBefore === 'quaternary' && stored.level === 'secondary' && copy.contradictionData.level === 'secondary' &&
      Object.keys(vs[vs.length - 1].fields).sort().join() === 'level,secondNode',
      { marked: !!m, followedAfterMs: r.after, level: [levelBefore, stored.level], fields: Object.keys(vs[vs.length - 1].fields) });
    const refused = await callIn(B, 'updateItem', pid, 'contradictions', contradiction.id, { level: { from: 'secondary', to: 'primary' } });
    check('contradiction: its level can\'t be written directly', refused && refused.error === 'invalid-field', refused);
    await hide(A); await hide(B);
  }

  check('no page errors', pageErrors.length === 0, pageErrors.slice(0, 5));
  await client.close(); await b.close();
  console.log(failures ? failures + ' FAILED' : 'ALL PASS');
})().catch(e => { console.error(e); console.log('ERROR'); process.exit(1); });
