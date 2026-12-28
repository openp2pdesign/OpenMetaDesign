const { chromium } = require('playwright-core');
const helpers = require('omp/helpers.js');
const { base, mongoUrl, screenshotsDir, password, adminUser } = helpers;
const S = screenshotsDir;
const res = {}; const errs = [];
const ok = (k, v, note = '') => { res[k] = (v ? 'OK' : 'BROKEN') + (note ? ' — ' + note : ''); console.log(k, res[k]); };
// Opens a view from the shell's sidebar
const view = async (p, id) => { await p.click(`.omp-shell-views [data-view$=view-${id}]`); await p.waitForSelector(`section[id$=view-${id}]`); await p.waitForTimeout(700); };
const coll = (p, name, sel) => p.evaluate(([n, s]) => Meteor.connection._mongo_livedata_collections[n].find(s).fetch(), [name, sel]);
let P; async function step(k, fn) { try { await fn(); } catch (e) { ok(k, false, e.message.split('\n').slice(0,3).join(' ')); try { await P.screenshot({ path: screenshotsDir + '/fail-' + k.split(' ')[0] + '.png' }); } catch (_) {} } }
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } });
  const p = await ctx.newPage(); P = p;
  // Blaze/Tracker report exceptions in template callbacks via console.log("Exception in ..."), so catch those too
  p.on('console', m => { if (m.type() === 'error' || /^Exception (in|from)/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  p.on('pageerror', e => errs.push('pageerror: ' + p.url() + ' ' + (e.stack || e.message).slice(0, 400)));
  const shot = n => p.screenshot({ path: `${S}/cl-${n}.png` });
  await step('1 home', async () => {
    await p.goto(base); await p.waitForSelector('nav'); await p.waitForTimeout(1500); await shot('home');
    const fa = await p.evaluate(() => getComputedStyle(document.querySelector('.fa')).fontFamily);
    ok('1 home', /FontAwesome/i.test(fa), 'fa font ' + fa);
  });
  const uname = 'cl' + Date.now().toString(36);
  await step('2 register/logout/login', async () => {
    await p.goto(base + '/login'); await p.click('#at-signUp'); await p.waitForSelector('#at-field-password_again');
    const labels = await p.$$eval('.at-form label, .at-form button', e => e.map(x => x.innerText.trim()).filter(Boolean));
    for (const id of await p.$$eval('.at-form input:not([type=hidden])', e => e.map(x => x.id))) {
      const f = id.replace('at-field-', '');
      await p.fill('#' + id, f.startsWith('password') ? password : f === 'email' ? uname + '@example.com' : f === 'username' ? uname : 'X');
    }
    await p.click('#at-btn'); await p.waitForURL('**/me', { timeout: 15000 });
    await p.evaluate(() => new Promise(r => Meteor.logout(r))); await p.waitForTimeout(1000);
    await p.goto(base + '/login'); await p.waitForSelector('#at-field-username_and_email');
    await p.fill('#at-field-username_and_email', adminUser); await p.fill('#at-field-password', password);
    await p.click('#at-btn'); await p.waitForURL('**/me', { timeout: 15000 });
    ok('2 register/logout/login', !labels.some(l => /^[a-z]+[A-Z][a-zA-Z]*$/.test(l)), `registered ${uname}, labels: ${labels.slice(0, 6).join(' / ')}`);
  });
  await step('3 /login redirect', async () => {
    await p.goto(base + '/login'); await p.waitForTimeout(3000); ok('3 /login redirect', p.url().endsWith('/me'), p.url());
  });
  await step('4 language', async () => {
    const t = () => p.evaluate(() => document.querySelector('nav').innerText);
    const en = await t();
    await p.evaluate(() => i18n.setLocale('es')); await p.waitForTimeout(800); const es = await t();
    await p.evaluate(() => i18n.setLocale('en')); await p.waitForTimeout(800); const en2 = await t();
    ok('4 language', en !== es && en === en2, `en "${en.replace(/\s+/g, ' ').slice(0, 40)}" es "${es.replace(/\s+/g, ' ').slice(0, 40)}"`);
  });
  let pid;
  await step('5 project + timeline', async () => {
    await p.goto(base + '/projects/list'); await p.click('#create-project-button');
    await p.waitForURL(u => /projects\/\w+$/.test(u) && !/list$/.test(u), { timeout: 20000 }); pid = p.url().split('/').pop();
    await p.waitForSelector('#sectionsSVG', { timeout: 20000 }); await p.waitForTimeout(2000); await shot('project');
    ok('5 project + timeline', !!(await p.$('#omd-view-timeline #sectionsSVG')), pid + ' opens on the timeline (zoom/pan tested in 6b)');
  });
  await step('5b community', async () => {
    // The Overview's button opens the platform's field editor
    await view(p, 'overview'); await p.click('[data-edit-field=community]');
    await p.waitForSelector('.modal.show [data-field=community]'); await p.waitForTimeout(600); await shot('community');
    await p.fill('.modal.show [data-field=community]', 'The neighbourhood'); await p.click('.modal.show [data-form-save]'); await p.waitForTimeout(2000);
    if (await p.$('.modal.show')) await p.keyboard.press('Escape'); await p.waitForSelector('.modal-backdrop', { state: 'detached' });
    const [project] = await coll(p, 'projects', { _id: pid }); const shown = await p.$eval('#view-overview', e => e.innerText.includes('The neighbourhood'));
    ok('5b community', project.community === 'The neighbourhood' && shown, `stored "${project.community}", shown ${shown}`);
    await view(p, 'timeline');
  });
  async function addActivity(title) {
    await p.click('#create-activity-button'); await p.waitForSelector('#activity-modal.show', { timeout: 10000 }); await p.waitForTimeout(800);
    await p.fill('#new-title', title); await p.fill('#new-description', 'd');
    for (const f of ['subject', 'object', 'outcome', 'tools', 'roles', 'rules', 'community']) await p.fill('#new-' + f, f + ' ' + title);
    await p.evaluate(() => {
      const po = $('#new-process-title option').filter((i, e) => e.value.trim()).first(); window.__proc = $('#new-process-title option').map((i,e)=>e.value).get(); $('#new-process-title').val(po.val()).trigger('change');
      const o = $('#new-participation option').filter((i, e) => e.value).last(); if (o.length) $('#new-participation').val(o.val()).trigger('change');
    });
    await p.click('#save-activity-button'); await p.waitForTimeout(2500);
    await p.keyboard.press('Escape'); await p.waitForTimeout(800);
  }
  await step('6 activity add/edit/delete', async () => {
    const acts = () => p.evaluate(pid => Meteor.connection._mongo_livedata_collections.activities.find({ projectId: pid }).fetch().map(a => JSON.stringify(a)), pid);
    const btn = async sel => { await p.waitForSelector('.modal-backdrop', { state: 'detached' }); await p.waitForTimeout(1000); return p.evaluate(s => { const els = document.querySelectorAll('.activity-button[data-activity-mode="edit"]'); const el = s === 'first' ? els[0] : [...els].find(e => s.includes('"' + e.getAttribute('data-activity-id') + '"')); el.dispatchEvent(new MouseEvent('click', { bubbles: true })); return els.length; }, sel); };
    const n0 = (await acts()).length;
    await addActivity('Act one'); await addActivity('Act two');
    const n2 = (await acts()).length;
    await btn('first'); await p.waitForSelector('#activity-modal.show'); await p.click('a[href="#activity-edit-tab"]'); await p.waitForTimeout(500);
    const pickers = await p.evaluate(() => [!!document.querySelector('#new-time-start .tempus-dominus-widget'), $('#new-process-title').hasClass('select2-hidden-accessible'), $('#new-participation').hasClass('select2-hidden-accessible')]);
    await p.fill('#new-title', 'Act one edited'); await p.click('#save-activity-button'); await p.waitForTimeout(2500);
    await p.keyboard.press('Escape'); await p.waitForTimeout(800);
    const edited = (await acts()).some(a => a.includes('Act one edited'));
    await addActivity('Act three'); await p.keyboard.press('Escape'); await p.waitForTimeout(800);
    const n3 = (await acts()).length;
    const nb = await btn((await acts()).find(a => a.includes('Act three'))); await p.waitForSelector('#activity-modal.show');
    await p.click('a[href="#activity-delete-tab"]'); await p.waitForSelector('#delete-activity-button', { state: 'visible' });
    await p.click('#delete-activity-button'); await p.waitForTimeout(2500);
    await p.keyboard.press('Escape'); await p.waitForTimeout(800);
    const after = await acts(); const n4 = after.length;
    await shot('activities');
    ok('6 activity add/edit/delete', n2 === n0 + 2 && edited && n4 === n3 - 1 && pickers.every(Boolean), `${n0}->${n2} added, edited ${edited}, ${n3}->${n4} after delete (${nb} buttons), datetimepicker/select2 ${pickers}`);
  });
  await step('6a tooltip', async () => {
    // Another view while a tooltip is shown: it goes (it is drawn at the end of the page, not in the view)
    await p.evaluate(() => { document.querySelector('.omp-shell-main').scrollTop = 0; });
    await p.mouse.move(5, 5);
    const at = await p.evaluate(() => { const m = document.querySelector('.omp-shell-main').getBoundingClientRect(); for (const e of document.querySelectorAll('#sectionsSVG [data-bs-toggle="tooltip"]')) { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = Math.max(r.top + 2, Math.min((r.top + r.bottom) / 2, m.bottom - 5)); if (x > m.left && x < m.right && y > m.top && y < m.bottom && e.contains(document.elementFromPoint(x, y))) return { x, y }; } return null; });
    let tips = 0; if (at) { await p.mouse.move(at.x, at.y, { steps: 4 }); await p.waitForTimeout(700); tips = await p.$$eval('.tooltip', e => e.length); }
    // (without moving the mouse: a move would hide the tooltip)
    await p.evaluate(() => document.querySelector('.omp-shell-views [data-view=omd-view-flows]').click()); await p.waitForSelector('#omd-view-flows'); await p.waitForTimeout(700);
    const left = await p.$$eval('.tooltip', e => e.length);
    await view(p, 'timeline');
    ok('6a tooltip', tips === 1 && !left, `shown ${tips}, in the next view ${left}`);
  });
  await step('6b zoom/pan', async () => {
    const t0 = await p.getAttribute('#sectionsSVG', 'transform');
    await p.evaluate(() => document.querySelector('#d3-container').scrollIntoView()); await p.waitForTimeout(500);
    const box = await p.locator('#d3-container').boundingBox(); console.log('box', JSON.stringify(box));
    await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.wheel(0, -300); await p.waitForTimeout(500);
    const t1 = await p.getAttribute('#sectionsSVG', 'transform');
    await p.mouse.down(); await p.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2 + 60, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(500);
    const t2 = await p.getAttribute('#sectionsSVG', 'transform');
    ok('6b zoom/pan', t0 !== t1 && t1 !== t2, `${pid}: ${t0} -> ${t1} -> ${t2}`);
  });
  await step('6c zoom kept', async () => {
    // Another view and back: the same zoom and position
    const t0 = await p.getAttribute('#sectionsSVG', 'transform');
    await view(p, 'flows');
    await view(p, 'timeline'); const t1 = await p.getAttribute('#sectionsSVG', 'transform');
    // The next gesture starts from there
    const box = await p.locator('#d3-container').boundingBox(); await p.mouse.move(box.x + box.width / 2, 400); await p.mouse.down(); await p.mouse.move(box.x + box.width / 2 + 10, 400, { steps: 3 }); await p.mouse.up(); await p.waitForTimeout(300);
    const t2 = await p.getAttribute('#sectionsSVG', 'transform'); const n = t => t.match(/-?[\d.]+/g).map(Number);
    ok('6c zoom kept', t0 === t1 && n(t2)[2] === n(t1)[2] && Math.abs(n(t2)[0] - n(t1)[0]) <= 11, `${t0} -> ${t1} -> ${t2}`);
  });
  await step('7 flow + contradiction', async () => {
    await view(p, 'flows');
    await p.click('#create-flow-button'); await p.waitForSelector('#flow-modal.show'); await p.waitForTimeout(800);
    await p.fill('#new-flow-title', 'Flow 1'); await p.fill('#new-flow-description', 'fd'); await p.fill('#new-flow-resource', 'res'); await p.fill('#new-flow-weight', '3');
    await p.evaluate(() => { for (const s of ['#new-flow-first-node', '#new-flow-second-node']) { const o = $(s + ' option'); $(s).val(o.eq(s.includes('first') ? 0 : o.length - 1).val()).trigger('change'); } const t = $('#new-flow-type option').filter((i, e) => e.value.trim()).last(); $('#new-flow-type').val(t.val()).trigger('change'); });
    await p.click('#edit-save-flow-button'); await p.waitForTimeout(2500);
    const flows = await coll(p, 'flows', { projectId: pid });
    await p.keyboard.press('Escape'); await p.waitForTimeout(800);
    const fRows = await p.$$eval('#omd-view-flows tbody tr', r => r.map(x => x.innerText).join('|')); await shot('flows');
    await view(p, 'contradictions');
    await p.click('#create-contradiction-button'); await p.waitForSelector('#contradiction-modal.show'); await p.waitForTimeout(800);
    await p.fill('#new-contradiction-title', 'Contr 1'); await p.fill('#new-contradiction-description', 'cd');
    await p.evaluate(() => { for (const s of ['#new-contradiction-first-node', '#new-contradiction-second-node']) { const o = $(s + ' option'); $(s).val(o.eq(s.includes('first') ? 0 : o.length - 1).val()).trigger('change'); } });
    await p.click('#edit-save-contradiction-button'); await p.waitForTimeout(2500);
    const cons = await coll(p, 'contradictions', { projectId: pid });
    await p.keyboard.press('Escape'); await p.waitForTimeout(800);
    const cRows = await p.$$eval('#omd-view-contradictions tbody tr', r => r.map(x => x.innerText).join('|'));
    await view(p, 'timeline'); const svg = await p.evaluate(() => document.querySelector('#sectionsSVG').closest('svg').innerHTML.length);
    ok('7 flow + contradiction', flows.length === 1 && cons.length === 1 && fRows.includes('Flow 1') && cRows.includes('Contr 1'), `flows ${flows.length}, contradictions ${cons.length}, in tables ${fRows.includes('Flow 1')}/${cRows.includes('Contr 1')}, svg ${svg}`);
  });
  await step('8 locations', async () => {
    await view(p, 'locations'); await p.waitForTimeout(800);
    ok('8 locations', await p.$$eval('#omd-view-locations .leaflet-container', e => e.length) > 0);
  });
  await step('8b locations opened directly', async () => {
    // Two activities with a place (written with the item operations: geocoding needs a key), then the address of the view
    const ids = await p.evaluate(pid => Meteor.connection._mongo_livedata_collections.activities.find({ projectId: pid }).fetch().map(a => a.activityData.id), pid);
    const places = [[45.46, 9.19], [41.38, 2.17]];
    for (const [i, id] of ids.slice(0, 2).entries()) await p.evaluate(a => Meteor.callAsync(...a), ['updateItem', pid, 'activities', id, { location: { from: null, to: { latitude: places[i][0], longitude: places[i][1], address: 'A place' } } }]);
    await p.goto(base + '/projects/' + pid + '?view=locations'); await p.waitForSelector('#locationsMap .leaflet-marker-icon', { timeout: 15000 }); await p.waitForTimeout(2500); await shot('locations');
    const seen = () => p.evaluate(() => { const m = document.querySelector('#locationsMap').getBoundingClientRect(); return [...document.querySelectorAll('#locationsMap .leaflet-marker-icon')].filter(e => { const r = e.getBoundingClientRect(); return r.left < m.right && r.right > m.left && r.top < m.bottom && r.bottom > m.top; }).length; });
    const markers = await seen();
    // Zoom, another view and back: the same place and zoom
    const where = () => p.evaluate(() => { let v = Blaze.getView(document.querySelector('.viz-locations')); while (v.name !== 'Template.OmdVizLocations') v = v.parentView; const map = v.templateInstance().locationsMap, c = map.getCenter(); return [map.getZoom(), c.lat.toFixed(3), c.lng.toFixed(3)].join(' '); });
    const w0 = await where(); await p.click('#locationsMap .leaflet-control-zoom-out'); await p.waitForTimeout(600);
    const map = await p.locator('#locationsMap').boundingBox(); await p.mouse.move(map.x + 60, map.y + 200); await p.mouse.down(); await p.mouse.move(map.x + 160, map.y + 240, { steps: 5 }); await p.waitForTimeout(200); await p.mouse.up(); await p.waitForTimeout(800);
    const w1 = await where(); await view(p, 'activities'); await view(p, 'locations'); await p.waitForTimeout(1500); const w2 = await where();
    ok('8b locations opened directly', markers === 2 && w1 !== w0 && w1 === w2, `markers in sight ${markers}; ${w0} -> ${w1} -> ${w2}`);
  });
  await step('9 chat', async () => {
    await view(p, 'timeline');
    await p.evaluate(() => { const el = document.querySelector('.activity-button[data-activity-mode="edit"]'); el.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
    await p.waitForSelector('#activity-modal.show'); await p.click('#discuss-tab-li a'); await p.waitForSelector('#simple-chat-message', { state: 'visible' });
    const msg = 'hello ' + uname;
    await p.fill('#simple-chat-message', msg); await p.click('#message-send'); await p.waitForTimeout(2000);
    const inChat = await p.evaluate(m => document.querySelector('#activity-modal').innerText.includes(m), msg);
    await p.keyboard.press('Escape'); await p.waitForTimeout(800);
    await view(p, 'discussions'); await p.waitForTimeout(800);
    const inTable = await p.evaluate(m => document.querySelector('#view-discussions').innerText.includes(m.slice(0, 20)) || document.querySelector('#view-discussions').innerText.length, msg);
    ok('9 chat', inChat, `in chat ${inChat}, discussions tab text: ${inTable}`);
  });
  await step('10 admin', async () => {
    await p.click('.omp-shell-account summary'); await p.click('.omp-shell-account a[href="/admin"]'); await p.waitForURL('**/admin'); await p.waitForTimeout(2500); await shot('admin');
    const tables = await p.$$eval('table.dataTable', t => t.map(x => x.querySelectorAll('tbody tr').length));
    const settings = await p.$$eval('form, input', e => e.length);
    ok('10 admin', tables.length >= 2 && tables.every(n => n > 0), `tables rows ${tables}, form inputs ${settings}`);
  });
  await step('11 me', async () => {
    await p.goto(base + '/me'); await p.waitForTimeout(2000); await shot('me');
    const grav = await p.$$eval('img[src*="gravatar"]', e => e.length);
    const btns = await p.$$eval('button', b => b.map(x => x.className + ':' + x.innerText.trim()));
    ok('11 me', grav > 0, `gravatar imgs ${grav}; buttons ${btns.join(', ').slice(0, 200)}`);
  });
  ok('12 console', errs.length === 0, JSON.stringify(errs));
  await b.close();
  // Items 1 to 11 (with 5b, 6a, 6b, 6c, 8b) must be OK (12, the console, is reported but not required, as in the checkpoint before the move)
  const broken = Object.keys(res).filter(k => !/^12 /.test(k) && !res[k].startsWith('OK'));
  const okCount = Object.keys(res).filter(k => res[k].startsWith('OK')).length;
  console.log(!broken.length && okCount >= 16 ? 'ALL PASS' : 'BROKEN: ' + (broken.join(', ') || 'only ' + okCount + ' items OK'));
})();
