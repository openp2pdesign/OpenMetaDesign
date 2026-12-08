// Chat avatar (branch fix/data-bugs): the avatar of a chat message comes from the server (the Gravatar of the
// account's email, as sign-up stores it in profile.avatar), never from the arguments of SimpleChat.newMessage.
// Usage: (platform) tests/run chat-avatar.js   (app on BASE, default :3000, dev DB, tester1 / Passw0rd!x)
const { chromium } = require('playwright-core');
const helpers = require('omp/helpers.js');
const { base, mongoUrl, loginWithPassword, mongodb } = helpers;
const { MongoClient } = mongodb();
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const p = await (await b.newContext()).newPage();
  await p.goto(base + '/'); await p.waitForTimeout(2500);
  await loginWithPassword(p);
  await p.waitForTimeout(1000);
  const call = (n, ...a) => p.evaluate(([n, a]) => new Promise(res => Meteor.apply(n, a, (e, x) => res(e ? { error: e.error, reason: e.reason } : { result: x }))), [n, a]);
  const me = await p.evaluate(() => ({ username: Meteor.user().username,
    gravatar: Gravatar.imageUrl(Meteor.user().emails[0].address, { size: 34, default: 'identicon' }) }));
  const db = (await MongoClient.connect(mongoUrl)).db();
  let failures = 0;
  const check = (what, got, want) => {
    const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) failures++;
    console.log((ok ? 'PASS ' : 'FAIL ') + what + ': ' + JSON.stringify(got) + (ok ? '' : ' (expected ' + JSON.stringify(want) + ')'));
  };
  const pid = (await call('createProject')).result;
  const room = pid + '-description';
  for (const [what, avatar] of [['spoofed URL', 'https://example.org/spoofed.png'], ['empty', ''], ['none', null]]) {
    const text = 'avatar test ' + what + ' ' + Date.now();
    const r = await call('SimpleChat.newMessage', text, room, me.username, avatar, me.username, null);
    await p.waitForTimeout(500);
    const msg = await db.collection('simpleChats').findOne({ roomId: room, message: text });
    check('message (' + what + '): call', r.error ? 'ERR ' + r.error : 'OK', 'OK');
    check('message (' + what + '): avatar', msg && msg.avatar, me.gravatar);
  }
  await db.collection('simpleChats').deleteMany({ roomId: room });
  await call('deleteProject', pid);
  console.log(failures ? failures + ' FAILURES' : 'ALL PASS');
  await b.close(); process.exit(0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
