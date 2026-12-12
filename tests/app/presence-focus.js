// "X is editing this now" in OMD's activity modal (platform 0.4 presence, the rule of 11 December 2026, refined on
// 12 December 2026): a session has at most one active field per open form, the one it is in; its marker goes at once
// when it goes to another field, closes the modal or the page; while it is in the chat dock the marker stays; after
// any other blur (a click outside, another tab or window) it lingers 10 s, and coming back to the field within that
// time keeps it; it also goes when the heartbeat expires; presence is per session (connection): another window of
// the same account is shown, the own session never.
// Users: A (the owner), B (invited) and B2 (B again, in another browser context: a second window of the same account),
// all with the same activity's edit tab open. A check: PASS/FAIL per case, ends with ALL PASS.
// Usage: tests/run presence-focus.js   (BASE, MONGO_URL as for every script; a dev database: it signs users up)
// Cases: (a) moving quickly from one field to another, also after typing in the first; (b) leaving without a new
// focus: a click outside, another tab (still marked at 5 s, gone by 12 s), also after typing; the modal closed (at
// once); a date picker then a text field; (c) the same account in two windows; (d) two users, both directions; (e) a
// reload with a field focused; (f) the presence swept (a laptop that slept), a slow connection, a heartbeat and a
// clear that arrive out of order; (g) the chat dock: typing in it keeps the marker (also past 10 s), another tab from
// it starts the 10 s; back into the field within 10 s keeps it; a click outside then another field, or the chat then
// another field: only the new one, at once.
const { chromium } = require('playwright-core');
const { base, mongoUrl, register, login, adminUser, mongodb } = require('omp/helpers.js');
const { MongoClient } = mongodb();

const callIn = (p, name, ...args) => p.evaluate(([n, a]) => new Promise(res => Meteor.apply(n, a, (e, x) =>
  res(e ? { error: e.error, reason: e.reason } : x === undefined ? null : x))), [name, args]);
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (fn, ms = 8000, step = 150) => {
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
  let failures = 0;
  const check = (name, ok, now) => { if (!ok) failures++; console.log((ok ? 'PASS ' : 'FAIL ') + name + '\n     ' + JSON.stringify(now)); };

  if (!(await db.collection('users').findOne({ username: adminUser }))) await (await register(b, adminUser)).context().close();
  const t = Date.now().toString(36);
  const nameA = 'pfa' + t, nameB = 'pfb' + t;
  const A = await register(b, nameA), B = await register(b, nameB);
  const B2 = await login(b, nameB);
  const pages = { A, B, B2 };
  const pageErrors = [];
  for (const p of Object.values(pages)) {
    p.on('pageerror', e => pageErrors.push(String(e).slice(0, 200)));
    await p.setViewportSize({ width: 1440, height: 1800 });
  }
  const pid = await callIn(A, 'createProject');
  await callIn(A, 'updateInvitedUsersToProject', pid, [nameB]);
  const p0 = (await db.collection('projects').findOne({ _id: pid })).processes[0];
  await callIn(A, 'addActivity', pid, p0.id, activity('First activity', 2));
  const a1 = (await db.collection('projects').findOne({ _id: pid })).processes[0].activities[0];
  const userB = (await db.collection('users').findOne({ username: nameB }))._id;
  console.log('project ' + pid + ', A ' + nameA + ', B ' + nameB + ' (twice: B and B2)');

  const open = async p => {
    await p.goto(base + '/projects/' + pid);
    await p.waitForSelector('.activity-button[data-activity-mode="edit"]', { state: 'attached', timeout: 30000 });
    await p.waitForTimeout(1200);
  };
  const activityData = { project: pid, process: p0.id, activity: a1.id, mode: 'edit' };
  const show = async p => {
    await p.evaluate(d => Modal.show('OmdActivity', function() { return d; }), activityData);
    await p.waitForSelector('.modal.show .modal-content'); await p.waitForTimeout(800);
    await p.click('.modal.show .nav-tabs a[href="#activity-edit-tab"]'); await p.waitForTimeout(500);
  };
  const hide = async p => { await p.evaluate(() => Modal.hide()); await p.waitForSelector('.modal-backdrop', { state: 'detached' }); await p.waitForTimeout(300); };
  // Every page has its modal open again, from the stored activity, no field focused
  const fresh = async (...ps) => {
    for (const p of Object.values(pages)) { if (await p.$('.modal.show')) await hide(p); }
    await until(async () => (await db.collection('projectPresence').countDocuments({ projectId: pid, 'editing.0': { $exists: true } })) === 0, 5000);
    for (const p of ps) await show(p);
  };
  // The markers in a page's open modal: ["field: label text", ...]
  const markers = p => p.evaluate(() => Array.from(document.querySelectorAll('.modal.show .omp-presence-labels'))
    .filter(l => l.innerText.trim()).map(l => l.getAttribute('data-for') + ': ' + l.innerText.trim().replace(/\s+/g, ' ')).sort());
  const fieldsOf = list => list.map(m => m.split(':')[0]);
  const is = (list, fields) => JSON.stringify(fieldsOf(list)) === JSON.stringify(fields.slice().sort());
  // Waits until p's markers are exactly `fields`, then checks they stay so for `stable` ms
  const settle = async (p, fields, ms = 6000, stable = 1500) => {
    const r = await until(async () => { const m = await markers(p); return is(m, fields) && m; }, ms);
    if (!r.after && r.after !== 0) return { ok: false, markers: await markers(p) };
    await wait(stable);
    const m = await markers(p);
    return { ok: is(m, fields), markers: m, afterMs: r.after };
  };
  const field = f => `.modal.show [data-field="${f}"]`;
  const chatInput = '.modal.show #omp-chat-dock-modal #simple-chat-message';
  // After a blur that is not another field (a click outside, another tab): A's markers at 5 s from t0 (still
  // `fields`), then how long until they are `then` (the 10 s linger: between 9 and 12.5 s from t0)
  const lingers = async (p, t0, fields, then = []) => {
    await wait(Math.max(0, t0 + 5000 - Date.now()));
    const at5 = await markers(p);
    const r = await until(async () => is(await markers(p), then), Math.max(0, t0 + 14000 - Date.now()), 100);
    const goneAt = r.after === null ? null : Date.now() - t0;
    return { ok: is(at5, fields) && goneAt !== null && goneAt >= 9000 && goneAt <= 12500, at5, goneAt };
  };
  // Another tab of p's window: focus really leaves p's page (Playwright otherwise keeps every page focused); returns
  // a function that comes back
  const toAnotherTab = async p => {
    const cdp = await p.context().newCDPSession(p);
    await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: false });
    const other = await p.context().newPage(); await other.bringToFront();
    const away = await p.evaluate(() => document.hasFocus());
    return async () => {
      await other.close(); await p.bringToFront();
      await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true }); await cdp.detach();
      return away;
    };
  };
  const editingOf = async userId => (await db.collection('projectPresence').find({ projectId: pid, userId }).toArray())
    .map(d => d.editing.map(e => e.field));

  for (const p of [A, B, B2]) await open(p);

  // (a) quickly from one field to another
  await fresh(A, B);
  {
    await B.click(field('subject.description'));
    await B.click(field('tools.description'));
    const r = await settle(A, ['tools.description']);
    check('(a) B goes quickly from Subject to Tools: A shows only Tools', r.ok, r);
  }
  await fresh(A, B);
  {
    await B.click(field('subject.description'));
    await B.type(field('subject.description'), ' typed');
    await B.click(field('tools.description'));
    const r = await settle(A, ['tools.description']);
    check('(a) B types in Subject (not saved), then goes to Tools: A shows only Tools', r.ok, { ...r, stored: await editingOf(userB) });
  }

  // (b) leaving without a new focus
  await fresh(A, B);
  {
    await B.click(field('title'));
    const on = await settle(A, ['title'], 6000, 0);
    await B.click('.modal.show .modal-header', { position: { x: 5, y: 5 } });
    const r = await lingers(A, Date.now(), ['title']);
    check('(b) B clicks outside any field: the marker lingers (there at 5 s), then goes (by 12 s)', on.ok && r.ok, { on: on.markers, after: r });
  }
  await fresh(A, B);
  {
    await B.click(field('title'));
    await B.type(field('title'), ' typed');
    await B.click('.modal.show .modal-header', { position: { x: 5, y: 5 } });
    const r = await lingers(A, Date.now(), ['title']);
    check('(b) B types in Title (not saved), then clicks outside: the marker lingers, then goes', r.ok, { ...r, stored: await editingOf(userB) });
  }
  await fresh(A, B);
  {
    await B.click(field('title'));
    const on = await settle(A, ['title'], 6000, 0);
    await hide(B);
    const r = await settle(A, []);
    check('(b) B closes the modal: the marker goes at once (within 2 s)', on.ok && r.ok && r.afterMs <= 2000, { on: on.markers, after: r });
  }
  await fresh(A, B);
  {
    await B.click(field('title'));
    await B.type(field('title'), ' typed');
    const on = await settle(A, ['title'], 6000, 0);
    const back = await toAnotherTab(B);
    const r = await lingers(A, Date.now(), ['title']);
    const away = await back();
    check('(b) B switches to another tab (or window) with Title focused and changed: the marker lingers (there at 5 s), then goes (by 12 s)', on.ok && !away && r.ok, { on: on.markers, pageFocused: away, after: r });
  }
  await fresh(A, B);
  {
    // a date picker (no focusable element: a click) then a text field
    await B.click('.modal.show [data-field="time.start"] [data-action="selectDay"]:not(.active):not(.old):not(.new)');
    const on = await settle(A, ['time.start'], 6000, 0);
    await B.click(field('title'));
    const r = await settle(A, ['title']);
    check('(b) B picks a start date, then goes to Title: A shows the date picker, then only Title', on.ok && r.ok, { on: on.markers, after: r });
  }

  // (c) the same account in two windows
  await fresh(A, B, B2);
  {
    await B.click(field('description'));
    const r2 = await settle(B2, ['description']);
    const rA = await settle(A, ['description'], 6000, 0);
    const own = await markers(B);
    check('(c) B edits Description: B\'s other window (B2) and A show it; B\'s own window shows no marker',
      r2.ok && rA.ok && own.length === 0, { B2: r2, A: rA.markers, ownWindow: own });
    // B leaves (its marker lingers 10 s: wait until it is gone), B2 goes to Roles
    await B.click('.modal.show .modal-header', { position: { x: 5, y: 5 } });
    await settle(A, [], 14000, 0);
    await B2.click(field('roles.description'));
    const r1 = await settle(B, ['roles.description']);
    const rA2 = await settle(A, ['roles.description'], 6000, 0);
    const own2 = await markers(B2);
    check('(c) B leaves, B2 goes to Roles: B shows it, A shows only Roles, B2 itself shows none', r1.ok && rA2.ok && own2.length === 0,
      { B: r1, A: rA2.markers, ownWindow: own2 });
  }

  // (d) two users, both directions
  await fresh(A, B);
  {
    await A.click(field('object.description'));
    const onB = await settle(B, ['object.description']);
    await B.click(field('outcome.description'));
    const onA = await settle(A, ['outcome.description']);
    const onB2 = await settle(B, ['object.description'], 3000, 0);
    check('(d) A in Object, B in Outcome: each shows only the other\'s field', onB.ok && onA.ok && onB2.ok,
      { onB: onB.markers, onA: onA.markers, onBAfter: onB2.markers });
  }

  // (e) a reload with a field focused
  await fresh(A, B);
  {
    await B.click(field('rules.description'));
    const on = await settle(A, ['rules.description'], 6000, 0);
    await B.reload();
    const r = await settle(A, [], 8000);
    check('(e) B reloads the page with Rules focused: the marker goes', on.ok && r.ok, { on: on.markers, after: r, stored: await editingOf(userB) });
    await B.waitForSelector('.activity-button[data-activity-mode="edit"]', { state: 'attached', timeout: 30000 });
    await B.waitForTimeout(1200);
  }

  // (f) the presence swept, a slow connection, a heartbeat and a clear out of order
  await fresh(A, B);
  {
    // B's presence swept (as after a sleep); B then goes to a field: the page subscribes again and says so at once
    await db.collection('projectPresence').deleteMany({ projectId: pid, userId: userB });
    await B.click(field('roles.description'));
    const r = await settle(A, ['roles.description'], 4000);
    check('(f) B\'s presence swept, then B goes to Roles: A shows it within 4 s', r.ok, r);
  }
  await fresh(A, B);
  {
    // every message B sends arrives 1.5 s late, in order
    await B.evaluate(() => {
      const c = Meteor.connection; window.__send = window.__send || c._send.bind(c);
      c._send = msg => setTimeout(() => window.__send(msg), 1500);
    });
    let most = 0; let sampling = true;
    const sampler = (async () => { while (sampling) { most = Math.max(most, (await markers(A)).length); await wait(100); } })();
    await B.click(field('title'));
    await B.click(field('community.description'));
    await B.click(field('subject.description'));
    const mid = await settle(A, ['subject.description'], 6000, 0);
    await B.click('.modal.show .modal-header', { position: { x: 5, y: 5 } });
    const r = await settle(A, [], 14000);
    sampling = false; await sampler;
    await B.evaluate(() => { Meteor.connection._send = window.__send; });
    check('(f) slow connection: A ends on Subject, then on nothing (after the 10 s linger); never two fields of B at once', mid.ok && r.ok && most <= 1, { mid: mid.markers, after: r, mostAtOnce: most });
  }
  await fresh(A, B);
  {
    // B's beat for Title leaves late, its clear on time: the server receives them in the wrong order
    await B.evaluate(() => {
      const c = Meteor.connection; window.__send = window.__send || c._send.bind(c);
      let first = true;
      c._send = function(msg) {
        if (msg.msg === 'method' && msg.method === 'presenceBeat' && first && msg.params[1].some(e => e.field === 'title')) { first = false; setTimeout(() => window.__send(msg), 1500); }
        else window.__send(msg);
      };
    });
    await B.click(field('title'));
    await B.waitForTimeout(150);
    // closing the modal clears at once (a click outside would linger 10 s, after the late beat)
    await hide(B);
    // One DDP connection runs its methods in order, so this can't happen in Meteor; if it does (injected here), the
    // next heartbeat (10 s) repairs it
    await wait(2000);
    const stale = await markers(A);
    const r = await settle(A, [], 12000);
    await B.evaluate(() => { Meteor.connection._send = window.__send; });
    check('(f) out of order: B\'s Title beat arrives after its clear: A shows nothing by the next heartbeat (12 s)', r.ok, { staleAfterLateBeat: stale, ...r, stored: await editingOf(userB) });
  }

  // (g) the chat dock, and coming back
  await fresh(A, B);
  {
    await B.click(field('title'));
    const on = await settle(A, ['title'], 6000, 0);
    await B.click(chatInput); await B.type(chatInput, 'B writes in the chat');
    const t0 = Date.now();
    await wait(2000); const at2 = await markers(A);
    await wait(Math.max(0, t0 + 12000 - Date.now())); const at12 = await markers(A);
    const stillTyping = await B.inputValue(chatInput);
    check('(g) B goes from Title into the chat and types: A still shows Title (at 2 s and at 12 s)',
      on.ok && is(at2, ['title']) && is(at12, ['title']) && stillTyping === 'B writes in the chat', { on: on.markers, at2, at12, chat: stillTyping });
    // from the chat to another tab: the 10 s start then
    const back = await toAnotherTab(B);
    const r = await lingers(A, Date.now(), ['title']);
    const away = await back();
    check('(g) from the chat B switches to another tab: Title lingers (there at 5 s), then goes (by 12 s)', !away && r.ok, { pageFocused: away, after: r });
    await B.fill(chatInput, '');
  }
  await fresh(A, B);
  {
    await B.click(field('title'));
    await settle(A, ['title'], 6000, 0);
    await B.click('.modal.show .modal-header', { position: { x: 5, y: 5 } });
    const t0 = Date.now();
    await wait(3000); const at3 = await markers(A);
    await B.click(field('title'));
    await wait(Math.max(0, t0 + 7000 - Date.now())); const at7 = await markers(A);
    await wait(Math.max(0, t0 + 14000 - Date.now())); const at14 = await markers(A);
    check('(g) B clicks outside, then back into Title at 3 s: A shows Title throughout (3, 7 and 14 s)',
      [at3, at7, at14].every(m => is(m, ['title'])), { at3, at7, at14 });
  }
  await fresh(A, B);
  {
    await B.click(field('title'));
    await settle(A, ['title'], 6000, 0);
    await B.click('.modal.show .modal-header', { position: { x: 5, y: 5 } });
    await wait(1000);
    await B.click(field('tools.description'));
    const r = await settle(A, ['tools.description']);
    await B.click(chatInput);
    await wait(1000);
    await B.click(field('subject.description'));
    const r2 = await settle(A, ['subject.description']);
    check('(g) B clicks outside then goes to Tools, then via the chat to Subject: A shows only the new field, at once (within 2 s)',
      r.ok && r.afterMs <= 2000 && r2.ok && r2.afterMs <= 2000, { tools: r, subject: r2 });
  }

  check('no page errors', pageErrors.length === 0, pageErrors.slice(0, 5));
  await client.close(); await b.close();
  console.log(failures ? failures + ' FAILED' : 'ALL PASS');
})().catch(e => { console.error(e); console.log('ERROR'); process.exit(1); });
