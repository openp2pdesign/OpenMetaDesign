// The timeline (ui/projects/viz_visualization) on the platform's redrawFrom (platform 0.4): two users, A (the owner,
// looking at the timeline) and B (invited, editing). A check: PASS/FAIL per case, ends with ALL PASS.
// Usage: tests/run timeline-redraw.js   (BASE, MONGO_URL as for every script; a dev database: it signs users up)
// - B changes an activity's time: A's timeline shows it, redrawn once, and A's zoom and pan stay as they were;
// - B changes the project's description (not drawn by the timeline): no redraw;
// - after three visits of the project page (client-side routing), a remote edit redraws once, not once per visit, and
//   leaving the page leaves no redraw running (before 0.4 a Tracker.autorun went on redrawing every visited page);
// - in the platform's shell only the open view is in the page: one redraw running, the timeline's or the map's;
// - the map (ui/projects/viz_locations, also on redrawFrom): B gives the activity a place: A's map redraws once, with
//   one marker; after the visits still one marker (before: each change added every marker again, and every visited
//   page's map went on adding them); the timeline's resize listener is removed with the page (a window resize
//   after leaving it redraws nothing) and a resize on the page redraws the timeline once.
// Screenshots: timeline-zoom-before.png, timeline-zoom-after.png (tests/traces/screenshots/ or SCREENSHOTS).
const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');
const { base, mongoUrl, register, adminUser, mongodb, screenshotsDir } = require('omp/helpers.js');
const { MongoClient } = mongodb();

const callIn = (p, name, ...args) => p.evaluate(([n, a]) => new Promise(res => Meteor.apply(n, a, (e, x) =>
  res(e ? { error: e.error, reason: e.reason } : x === undefined ? null : x))), [name, args]);
const wait = ms => new Promise(r => setTimeout(r, ms));
const stats = p => p.evaluate(() => require('/client/lib/redraw.js').redrawStats());
const transformOf = p => p.$eval('#sectionsSVG', e => e.getAttribute('transform'));
const activity = (proc, title) => ({
  processId: proc.id, processTitle: proc.title, title, description: 'd ' + title,
  subject: { title: 'subject', description: 's', id: 'x' }, object: { title: 'object', description: 'o', id: 'x' },
  outcome: { title: 'outcome', description: 'u', id: 'x' }, tools: { title: 'tools', description: 't', id: 'x' },
  rules: { title: 'rules', description: 'r', id: 'x' }, roles: { title: 'roles', description: 'ro', id: 'x' },
  community: { title: 'community', description: 'c', id: 'x' },
  time: { start: new Date('2026-01-01T10:00:00Z'), end: new Date('2026-01-02T10:00:00Z') }, participation: 'Shared control',
});

(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const client = await MongoClient.connect(mongoUrl); const db = client.db();
  fs.mkdirSync(screenshotsDir, { recursive: true });
  let failures = 0;
  const check = (name, ok, now) => { if (!ok) failures++; console.log((ok ? 'PASS ' : 'FAIL ') + name + '\n     ' + JSON.stringify(now)); };

  if (!(await db.collection('users').findOne({ username: adminUser }))) await (await register(b, adminUser)).context().close();
  const t = Date.now().toString(36);
  const nameA = 'tla' + t, nameB = 'tlb' + t;
  const A = await register(b, nameA), B = await register(b, nameB);
  const pageErrors = [];
  A.on('pageerror', e => pageErrors.push(String(e).slice(0, 200)));
  A.on('console', m => { if (/^Exception/.test(m.text())) pageErrors.push(m.text().slice(0, 200)); });
  await A.setViewportSize({ width: 1440, height: 1000 });
  const pid = await callIn(A, 'createProject');
  await callIn(A, 'updateInvitedUsersToProject', pid, [nameB]);
  const project = await db.collection('projects').findOne({ _id: pid });
  const added = await callIn(A, 'addItem', pid, 'activities', activity(project.processes[0], 'First title'), { parentId: project.processes[0].id });
  const itemId = added.id || added.itemId;
  await A.goto(base + '/projects/' + pid);
  await A.waitForSelector('#sectionsSVG', { timeout: 30000 });
  await A.waitForTimeout(1500);
  await B.goto(base + '/projects/' + pid);
  await B.waitForSelector('#sectionsSVG', { timeout: 30000 });
  console.log('project ' + pid + ', activity ' + itemId + ', A ' + nameA + ', B ' + nameB);

  // A zooms and pans
  await A.evaluate(() => document.querySelector('#d3-container').scrollIntoView()); await A.waitForTimeout(500);
  const bb = await A.locator('#d3-container').boundingBox();
  const box = { x: bb.x + bb.width / 2, y: bb.y + bb.height / 2 };
  await A.mouse.move(box.x, box.y); await A.mouse.wheel(0, -300); await wait(500);
  await A.mouse.down(); await A.mouse.move(box.x + 120, box.y + 60, { steps: 5 }); await A.mouse.up();
  await wait(500);
  const zoomed = await transformOf(A);
  await A.screenshot({ path: path.join(screenshotsDir, 'timeline-zoom-before.png') });
  const s0 = await stats(A);

  // What B changes is drawn: the activity's time (its bar)
  const timeFrom = { start: new Date('2026-01-01T10:00:00Z'), end: new Date('2026-01-02T10:00:00Z') };
  const timeTo = { start: new Date('2026-01-01T10:00:00Z'), end: new Date('2026-01-03T10:00:00Z') };
  {
    const html0 = await A.$eval('#sectionsSVG', e => e.innerHTML);
    const r = await callIn(B, 'updateItem', pid, 'activities', itemId, { time: { from: timeFrom, to: timeTo } });
    let drawn = false;
    for (let i = 0; i < 25 && !drawn; i++) { await wait(200); drawn = (await stats(A)).draws > s0.draws; }
    await wait(500);
    const s1 = await stats(A);
    const after = await transformOf(A);
    const changed = (await A.$eval('#sectionsSVG', e => e.innerHTML)) !== html0;
    await A.screenshot({ path: path.join(screenshotsDir, 'timeline-zoom-after.png') });
    check('B changes an activity\'s time: A\'s timeline is redrawn once, with the change, zoom and pan kept', r.status === 'ok' && changed && s1.draws - s0.draws === 1 && after === zoomed && zoomed !== 'translate(110,15) scale(1)',
      { status: r.status, changed, draws: s1.draws - s0.draws, zoomed, after });
  }
  {
    const s1 = await stats(A);
    const p = await db.collection('projects').findOne({ _id: pid });
    const r = await callIn(B, 'updateProjectFields', pid, { description: { from: p.description, to: 'A description the timeline does not draw' } });
    await wait(1500);
    const s2 = await stats(A);
    check('B changes the description (not drawn): no redraw', r.status === 'ok' && s2.draws === s1.draws, { status: r.status, draws: s2.draws - s1.draws });
  }
  const view = async id => { await A.click(`.omp-shell-views [data-view$=view-${id}]`); await A.waitForSelector(`section[id$=view-${id}]`); await wait(1500); };
  // The map: B gives the activity a place (written directly: geocoding needs a key)
  const markers = () => A.$$eval('#locationsMap .leaflet-marker-icon', e => e.length);
  {
    await view('locations');
    const s1 = await stats(A);
    const m0 = await markers();
    const r = await callIn(B, 'updateItem', pid, 'activities', itemId, { location: { from: null, to: { latitude: 45.46, longitude: 9.19, address: 'Milan' } } });
    let m1 = 0;
    for (let i = 0; i < 25 && m1 !== 1; i++) { await wait(200); m1 = await markers(); }
    await wait(500);
    const s2 = await stats(A);
    check('B gives the activity a place: A\'s map shows one marker, redrawn once, and the timeline is not in the page',
      r.status === 'ok' && m0 === 0 && m1 === 1 && s2.draws - s1.draws === 1 && s2.active === 1, { status: r.status, markers: [m0, m1], draws: s2.draws - s1.draws, views: s2.active });
    const r2 = await callIn(B, 'updateItem', pid, 'activities', itemId, { title: { from: 'First title', to: 'Retitled' } });
    await wait(1500);
    check('B changes the title (the map draws it): still one marker', r2.status === 'ok' && (await markers()) === 1, { markers: await markers() });
  }
  {
    // A resize redraws the timeline once (its layout follows the container)
    await view('timeline');
    const s1 = await stats(A);
    await A.setViewportSize({ width: 1300, height: 1000 }); await wait(1200);
    const s2 = await stats(A);
    await A.setViewportSize({ width: 1440, height: 1000 }); await wait(1200);
    check('a window resize redraws the timeline once', s2.draws - s1.draws === 1, { draws: s2.draws - s1.draws });
  }
  {
    // Three more visits of the page, with client-side routing
    for (let i = 0; i < 3; i++) {
      await A.evaluate(() => Router.go('/projects'));
      await A.waitForTimeout(800);
      await A.evaluate(pid => Router.go('/projects/' + pid), pid);
      await A.waitForSelector('#sectionsSVG', { timeout: 20000 });
      await A.waitForTimeout(800);
    }
    const s1 = await stats(A);
    await callIn(B, 'updateItem', pid, 'activities', itemId, { time: { from: timeTo, to: timeFrom } });
    await wait(2000);
    const s2 = await stats(A);
    await view('locations');
    const m = await markers(), s2b = await stats(A);
    await view('timeline');
    await A.evaluate(() => Router.go('/projects'));
    await A.waitForTimeout(1000);
    const s3 = await stats(A);
    await A.setViewportSize({ width: 1300, height: 1000 }); await wait(1200);
    const s4 = await stats(A);
    check('after three visits: one view on the page (the timeline, or the map with one marker), one remote edit redraws once; leaving the page leaves no redraw running, and a resize then redraws nothing',
      s1.active === 1 && s2.draws - s1.draws === 1 && m === 1 && s2b.active === 1 && s3.active === 0 && s4.draws === s3.draws,
      { activeOnPage: s1.active, draws: s2.draws - s1.draws, markers: m, activeAfterLeaving: s3.active, drawsOnResizeAfterLeaving: s4.draws - s3.draws });
  }

  check('no page errors', pageErrors.length === 0, pageErrors.slice(0, 5));
  await client.close(); await b.close();
  console.log(failures ? failures + ' FAILED' : 'ALL PASS');
})().catch(e => { console.error(e); console.log('ERROR'); process.exit(1); });
