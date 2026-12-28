// Screenshots of every view of the project page, of every modal (OMD's, tab by tab, and the platform's), and of the
// platform's own pages, at 1440, 1024 and 390 px, for a pixel comparison of two versions of the code. Not a check: it
// only takes the pictures. Not in suite.json: run it by hand before and after a change of styles.
// Usage: (platform) tests/run view-shots.js <output dir>, then tests/run pixel-diff.js <dir before> <dir after>
// The same data every run: each width has its own user (shots1440...) and project, made the first time and then kept
// in the database (so ids and dates don't change: compare runs on the same database), and the browser's date is fixed.
// Take the reference twice: what differs between the two changes by itself (the text of the edits chart, by a pixel;
// the shade behind a modal, by 1 of 255: --tolerance 1).
// The map's tiles are not loaded. The views are opened by their address (?view=...), which this also tests.
// Files: <width>-<page, view or modal>[-<tab>].png, and shots.json (the list, the views of each width, the page errors).
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const H = require('omp/helpers.js');
const { MongoClient } = H.mongodb();

const out = path.resolve(process.argv[2] || 'view-shots');
const WIDTHS = [1440, 1024, 390];
const HEIGHT = 2400;                      // everything in the window: nothing to scroll
const NOW = '2027-01-15T12:00:00Z';       // after the projects are made, before the login tokens expire
const VIEWS = ['timeline', 'activities', 'locations', 'flows', 'contradictions', 'overview'];  // and the platform's others, read from the page

const callIn = (p, name, ...args) => p.evaluate(([n, a]) => new Promise((res, rej) => Meteor.apply(n, a, (e, x) =>
  e ? rej(new Error(n + ': ' + e.message)) : res(x === undefined ? null : x))), [name, args]);
const element = (title, description) => ({ title, description, id: 'newIdToBeReplaced' });
const activity = (proc, title, day) => ({
  processId: proc.id, processTitle: proc.title, title, description: 'What happens in ' + title.toLowerCase(), id: 'newIdToBeReplaced',
  subject: element('subject', 'The designers'), object: element('object', 'A shared service'),
  outcome: element('outcome', 'A tested prototype'), tools: element('tools', 'Workshops and sketches'),
  rules: element('rules', 'Open licences'), roles: element('roles', 'Facilitator and participants'),
  community: element('community', 'The neighbourhood'),
  time: { start: new Date(Date.UTC(2026, 2, day, 9)), end: new Date(Date.UTC(2026, 2, day + 2, 17)) }, participation: 'Shared control',
});

// The user and the project of a width: made once
async function prepare(b, db, name) {
  if (!await db.collection('users').findOne({ username: name })) await (await H.register(b, name)).context().close();
  const user = await db.collection('users').findOne({ username: name });
  const title = 'Screenshots ' + name;
  let project = await db.collection('projects').findOne({ title, createdByID: user._id });
  if (!project) {
    const p = await H.newPage(b);
    await p.goto(H.base + '/', H.DOM_READY); await H.loginWithPassword(p, name);
    const made = await callIn(p, 'createProject'); const pid = typeof made === 'string' ? made : made.result || made.projectId;
    const read = () => db.collection('projects').findOne({ _id: pid });
    const [p0, p1] = (await read()).processes;
    await callIn(p, 'addActivity', pid, p0.id, activity(p0, 'First activity', 2));
    await callIn(p, 'addActivity', pid, p0.id, activity(p0, 'Second activity', 12));
    await callIn(p, 'addActivity', pid, p1.id, activity(p1, 'Third activity', 6));
    const at = await read(); const [a1, a2] = at.processes[0].activities, [a3] = at.processes[1].activities;
    await callIn(p, 'addFlow', pid, { title: 'Prototypes', description: 'The prototypes go to the tests', resource: 'Prototypes', type: 'material resources', weight: 3, firstNode: a1.id, secondNode: a2.id });
    await callIn(p, 'addFlow', pid, { title: 'Money', description: 'The money for the tests', resource: 'Money', type: 'financial resources', weight: 60, firstNode: a3.id, secondNode: a1.id });
    await callIn(p, 'addContradiction', pid, { title: 'Time', description: 'Not enough time for the tests', firstNode: a1.subject.id, secondNode: a2.object.id });
    await callIn(p, 'updateDiscussion', pid + '-' + a1.id, { commentId: 'c1', body: 'A comment' });
    // A place, as the geocoding writes it: the project and OMD's copy
    const place = { street: 'Via Roma', number: 1, city: 'Cagliari', country: 'Italy', latitude: 39.2238, longitude: 9.1216 };
    await db.collection('projects').updateOne({ _id: pid }, { $set: { 'processes.0.activities.0.location': place } });
    await db.collection('activities').updateOne({ 'activityData.id': a1.id }, { $set: { 'activityData.location': place } });
    await callIn(p, 'editProjectField', pid, 'title', title);   // last: a project half made is made again
    await p.context().close(); project = await read();
  }
  return project;
}

// The admin is invited (the Invite modal shows a name) only while the pictures are taken: routes.js counts the admin's list
async function invite(b, name, project, users) {
  const p = await H.newPage(b);
  await p.goto(H.base + '/', H.DOM_READY); await H.loginWithPassword(p, name);
  await callIn(p, 'updateInvitedUsersToProject', project._id, users);
  await p.context().close();
}

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const only = (process.env.WIDTHS || WIDTHS.join(',')).split(',').map(Number);
  const b = await chromium.launch({ channel: 'chrome' });
  const client = await MongoClient.connect(H.mongoUrl); const db = client.db();
  const files = {}, errors = {}, views = {};
  const projects = {};
  for (const w of only) projects[w] = await prepare(b, db, 'shots' + w);
  const inviteAll = users => Promise.all(only.map(w => invite(b, 'shots' + w, projects[w], users)));
  await inviteAll([H.adminUser]);

  const width = async w => {
    const project = projects[w], pid = project._id;
    files[w] = []; errors[w] = [];
    const open = async user => {
      const context = await b.newContext({ viewport: { width: w, height: HEIGHT }, reducedMotion: 'reduce', timezoneId: 'Europe/Rome', locale: 'en-GB' });
      await context.route(/arcgisonline/, r => r.abort());
      const p = await context.newPage();
      p.on('pageerror', e => errors[w].push(e.message));
      // (Playwright's own clock stops the app from starting)
      await p.addInitScript(now => {
        const Real = Date;
        window.Date = new Proxy(Real, {
          construct: (t, args, target) => Reflect.construct(t, args.length ? args : [now], target),
          apply: () => new Real(now).toString(),
          get: (t, key) => key === 'now' ? () => now : Reflect.get(t, key),
        });
      }, Date.parse(NOW));
      // The timeline bends each line by a random number (in its draw function): always the same one here
      await p.addInitScript(() => {
        const random = Math.random; Error.stackTraceLimit = 50;
        Math.random = () => /\bdraw\b/.test(new Error().stack) ? 0.5 : random();
      });
      await p.goto(H.base + '/', H.DOM_READY); await H.ready(p);
      if (user) await H.loginWithPassword(p, user);
      return p;
    };
    const go = async (p, address, wait = 1800) => {
      await p.goto(H.base + address, H.DOM_READY); await H.ready(p);
      await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(wait);
    };
    const shot = async (p, name, { keepMouse, locator } = {}) => {
      if (!keepMouse) await p.mouse.move(1, 1);
      await p.evaluate(() => { if (document.activeElement) document.activeElement.blur(); });
      await p.waitForTimeout(500);
      const file = `${w}-${name}.png`;
      await (locator || p).screenshot({ path: path.join(out, file), animations: 'disabled', caret: 'hide' });
      files[w].push(file);
    };
    // A modal: each of its tabs (or the modal as it opens), with what `extra` adds
    const modal = async (p, name, show, extra) => {
      await show();
      await p.waitForSelector('.modal.show .modal-content', { timeout: 15000 }); await p.waitForTimeout(1500);
      const tabs = await p.$$eval('.modal.show .modal-content .nav-tabs a.nav-link', links => links.map(l => l.getAttribute('href')));
      if (!tabs.length) await shot(p, name);
      for (const href of tabs) {
        await p.click(`.modal.show .modal-content .nav-tabs a[href="${href}"]`); await p.waitForTimeout(700);
        await shot(p, name + '-' + href.replace('#', '').replace(/-tab$/, ''));
      }
      if (extra) await extra();
      await p.evaluate(() => Modal.hide());
      await p.waitForSelector('.modal-backdrop', { state: 'detached' }); await p.waitForTimeout(500);
    };
    const show = (p, template, data) => () => p.evaluate(([t, d]) => Modal.show(t, () => d), [template, data]);
    // The list of a select2, open (in the modal, or at the end of the page)
    const list = async (p, name, select) => {
      await p.evaluate(s => window.jQuery ? jQuery(s).select2('open') : $(s).select2('open'), select);
      await p.waitForSelector('.select2-container--open .select2-results__option'); await p.waitForTimeout(400);
      await p.mouse.move(1, 1);
      const file = `${w}-${name}.png`;
      await p.screenshot({ path: path.join(out, file), animations: 'disabled', caret: 'hide' }); files[w].push(file);
      await p.evaluate(s => $(s).select2('close'), select);
    };

    const projectShots = async () => {
      // The project
      const p = await open('shots' + w);
      await go(p, '/projects/' + pid, 3000); await shot(p, 'project-first-view');
      const slugs = await p.$$eval('.omp-shell-views a.omp-shell-view', as => as.map(a => new URLSearchParams(a.search).get('view')));
      views[w] = slugs;
      for (const v of VIEWS) if (!slugs.includes(v)) throw new Error('no view with the address ?view=' + v);
      for (const v of slugs) { await go(p, '/projects/' + pid + '?view=' + v, 3000); await shot(p, 'view-' + v); }
      // The tooltip of an activity without a place, at the end of the page
      await go(p, '/projects/' + pid + '?view=locations', 2500);
      await p.hover('img.activities-without-location'); await p.waitForTimeout(600); await shot(p, 'view-locations-tooltip', { keepMouse: true });

      // OMD's modals
      await go(p, '/projects/' + pid + '?view=timeline', 3000);
      const p0 = project.processes[0], [a1] = p0.activities, flow = project.flows[0], contradiction = project.contradictions[0];
      const tooltip = name => async () => {
        await p.hover('.modal.show .nav-tabs a.nav-link >> nth=1'); await p.waitForTimeout(600); await shot(p, name + '-tooltip', { keepMouse: true });
      };
      await modal(p, 'omd-activity-edit', show(p, 'OmdActivity', { project: pid, process: p0.id, activity: a1.id, mode: 'edit' }), tooltip('omd-activity-edit'));
      await modal(p, 'omd-activity-add', show(p, 'OmdActivity', { project: pid, process: p0.id, activity: undefined, mode: 'add' }));
      await modal(p, 'omd-flow-edit', show(p, 'OmdFlow', { projectId: pid, flowId: flow.id, mode: 'edit' }), async () => {
        await p.click('.modal.show .nav-tabs a[href="#flow-edit-tab"]'); await p.waitForTimeout(600);
        await list(p, 'omd-flow-edit-list', '#new-flow-first-node');
      });
      await modal(p, 'omd-flow-add', show(p, 'OmdFlow', { projectId: pid, flowId: 'new flow', mode: 'add' }));
      await modal(p, 'omd-contradiction-edit', show(p, 'OmdContradiction', { projectId: pid, contradictionId: contradiction.id, mode: 'edit' }), async () => {
        await p.click('.modal.show .nav-tabs a[href="#contradiction-edit-tab"]'); await p.waitForTimeout(600);
        await list(p, 'omd-contradiction-edit-list', '#new-contradiction-first-node');
      });
      await modal(p, 'omd-contradiction-add', show(p, 'OmdContradiction', { projectId: pid, contradictionId: 'new contradiction', mode: 'add' }));
      await modal(p, 'platform-edit-community', show(p, 'EditHtml', { project: pid, field: 'community', mode: 'edit' }));
      await modal(p, 'platform-edit-description', show(p, 'EditHtml', { project: pid, field: 'description', mode: 'edit' }));
      await p.context().close();
    };
    // Beside it: not in the project, so nobody more is present there
    const others = async () => {
      // Logged out
      let p = await open();
      for (const [name, address] of [['home-anonymous', '/'], ['login', '/login'], ['tos', '/tos']]) { await go(p, address); await shot(p, name); }
      await p.context().close();

      // The platform's pages and modals
      p = await open('shots' + w);
      await go(p, '/'); await shot(p, 'home');
      await go(p, '/help'); await shot(p, 'help');
      await go(p, '/projects/list', 2500); await shot(p, 'platform-list');
      await modal(p, 'platform-modal-invite', () => p.evaluate(() => document.querySelector('.invite-project').click()), () => list(p, 'platform-modal-invite-list', '#new-users-invited'));
      await modal(p, 'platform-modal-delete', () => p.evaluate(() => document.querySelector('.delete-project').click()));
      await go(p, '/me'); await shot(p, 'platform-me');
      await modal(p, 'platform-modal-password', () => p.evaluate(() => document.querySelector('.change-password').click()));
      await modal(p, 'platform-modal-profile', () => p.evaluate(() => Modal.show('MyProfileEdit', Meteor.user())));
      await p.context().close();

      // The Admin page: its settings (the tables of users and projects change with the database)
      p = await open(H.adminUser);
      await go(p, '/admin', 2500);
      await p.evaluate(() => document.querySelectorAll('.admin .row').forEach(r => { if (r.querySelector('table')) r.remove(); }));
      await shot(p, 'platform-admin');
      await modal(p, 'platform-modal-user-delete', () => p.evaluate(() => Modal.show('ConfirmUserDelete', Meteor.user())));
      await p.context().close();
    };
    await Promise.all([projectShots(), others()]);
  };
  await Promise.all(only.map(width));
  const all = only.flatMap(w => files[w].sort());
  fs.writeFileSync(path.join(out, 'shots.json'), JSON.stringify({ files: all, views, errors }, null, 1) + '\n');
  console.log(all.length, 'screenshots in', out, '| page errors', JSON.stringify(errors));
  await inviteAll([]);
  await client.close(); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
