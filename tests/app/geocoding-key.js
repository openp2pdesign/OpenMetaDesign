// OpenMetaDesign's geocoding reads the Google API key (its secret setting GoogleMapsAPIkey) on the server: with a
// made-up key, editActivityLocation sends it to Google, which says it is invalid, and the method returns a handled
// Meteor.Error('geocoding-failed') with Google's answer (since fix/geocoding-errors). Needs the network.
// With SERVER_LOG=<meteor run's output file>: no exception in the server log.
// The settings are restored at the end, straight in MongoDB.
// (Moved out of the platform's settings.js, which checks only who receives and saves the settings fields.)
// Usage: OpenMetaPlatform/tests/run geocoding-key.js [out.json]   (dev user tester1 / Passw0rd!x)
const { chromium } = require('playwright-core');
const fs = require('fs');
const helpers = require('omp/helpers.js');
const { mongoUrl, adminUser, login, mongodb } = helpers;
const { MongoClient } = mongodb();
const out = process.argv[2];

let failures = 0; const report = {};
const check = (what, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) failures++;
  report[what] = (ok ? 'PASS ' : 'FAIL ') + JSON.stringify(got) + (ok ? '' : ' (expected ' + JSON.stringify(want) + ')');
  console.log(what + ': ' + report[what]);
};
const callIn = (p, name, ...args) => p.evaluate(([n, a]) => new Promise(res => Meteor.apply(n, a, (e, x) =>
  res(e ? { error: String(e.error), reason: e.reason } : { result: x === undefined ? null : x }))), [name, args]);

(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const mc = await MongoClient.connect(mongoUrl); const settings = mc.db().collection('settings');
  const original = await settings.findOne();
  const t = Date.now().toString(36);
  try {
    const admin = await login(b, adminUser);
    const pid = (await callIn(admin, 'createProject')).result;
    const pr = await mc.db().collection('projects').findOne({ _id: pid }); const p0 = pr.processes[0];
    const el = n => ({ title: n, description: n, id: 'newIdToBeReplaced' });
    await callIn(admin, 'addActivity', pid, p0.id, { processId: p0.id, processTitle: p0.title, title: 'Geo', description: 'g', id: 'newIdToBeReplaced',
      subject: el('subject'), object: el('object'), outcome: el('outcome'), tools: el('tools'), rules: el('rules'), roles: el('roles'), community: el('community'),
      time: { start: new Date('2026-01-01T10:00:00Z'), end: new Date('2026-01-02T10:00:00Z') }, participation: 'Shared control' });
    const a1 = (await mc.db().collection('projects').findOne({ _id: pid })).processes[0].activities[0];
    const loc = { street: 'Via Roma', number: 1, postalcode: '09100', city: 'Cagliari', country: 'Italy', url: '' };
    await settings.updateOne({ _id: original._id }, { $set: { GoogleMapsAPIkey: 'made-up-key-' + t } });
    const log = process.env.SERVER_LOG; const logSize = log ? fs.statSync(log).size : 0;
    const r = await callIn(admin, 'editActivityLocation', pid, p0.id, a1.id, loc);
    report.geocodingAnswer = r;
    check('geocoding: handled error geocoding-failed', r.error, 'geocoding-failed');
    check('geocoding: Google says the key the server sent is invalid', /API key is invalid/.test(r.reason || ''), true);
    if (log) {
      await new Promise(z => setTimeout(z, 1000));
      const fd = fs.openSync(log, 'r'); const buf = Buffer.alloc(fs.statSync(log).size - logSize); fs.readSync(fd, buf, 0, buf.length, logSize); fs.closeSync(fd);
      check('geocoding: no exception in the server log', buf.toString().split('\n').filter(l => /Exception|editActivityLocation/.test(l)), []);
    } else console.log('geocoding: server log not checked (set SERVER_LOG to the meteor run log)');
    await callIn(admin, 'deleteProject', pid);
  } finally {
    // The key as it was (or no key)
    await settings.updateOne({ _id: original._id }, 'GoogleMapsAPIkey' in original ?
      { $set: { GoogleMapsAPIkey: original.GoogleMapsAPIkey } } : { $unset: { GoogleMapsAPIkey: '' } });
    check('restored', JSON.stringify(await settings.findOne()) === JSON.stringify(original), true);
    await mc.close(); await b.close();
  }
  if (out) fs.writeFileSync(out, JSON.stringify(report, null, 1));
  console.log(failures ? failures + ' FAILURES' : 'ALL PASS');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
