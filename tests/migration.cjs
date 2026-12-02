require('node:fs').mkdirSync('evidence', { recursive: true });
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('fs'),
  assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_BINARY,
    args: [
      '--no-sandbox',
      '--enable-unsafe-swiftshader',
      '--use-angle=swiftshader'
    ]
  });
  const summary = {};
  for (const [version, points] of [
    [1, 300],
    [2, 600]
  ]) {
    const c = await b.newContext({
      viewport: { width: 1024, height: 768 },
      hasTouch: true
    });
    const p = await c.newPage();
    p.on('dialog', (d) => d.accept());
    p.on('pageerror', (e) => console.log('ERROR', e.message));
    await p.addInitScript(
      ([version, points]) => {
        const Native = Date;
        const today = sessionStorage.getItem('phase') === 'evening' ? 19 : 9;
        window.Date = class extends Native {
          constructor(...a) {
            super(...(a.length ? a : [2026, 11, 2, today]));
          }
          static now() {
            return new Native(2026, 11, 2, today).getTime();
          }
        };
        if (localStorage.length) return;
        const morning = [{ id: 'a', name: '세수', icon: '☀' }],
          evening = [{ id: 'b', name: '양치' }],
          earned = Array.from({ length: points / 10 }, (_, i) => 'q' + i);
        const old = {
          morning,
          evening,
          days: {
            '2026-12-01': { morning, evening, done: earned, earned, bonus: [] }
          },
          events: {
            '2026-12-02': [{ id: 'e', name: '피아노', time: '10:30' }]
          },
          orders: [
            { id: 'o', name: '보드게임', cost: 20, status: '승인 대기' }
          ],
          pet: {
            stats: [64, 65, 66, 67, 68, 69],
            look: {
              style: 'dress',
              hat: 'bow',
              extra: '👜',
              dress: '#aabbcc',
              blush: '#ddaaaa'
            },
            outfits: [{ style: 'shirt', hat: 'crown', dress: '#bbbbbb' }],
            coins: 4,
            flowers: 1,
            gifts: ['꽃']
          }
        };
        if (version === 2) {
          old.pet.inventory = ['민트 소파'];
          old.pet.furniture = { living: [{ key: 'sofa', x: 0.55, y: 0.8 }] };
          old.pet.garden = { 0: { water: 2, mature: false } };
          old.pet.spent = 12;
          old.pet.look.decor = [
            { key: 'bow', x: 0.2, y: -0.2, size: 0.23, angle: 5 }
          ];
        }
        localStorage.setItem('dailyAdventure.v' + version, JSON.stringify(old));
      },
      [version, points]
    );
    await p.goto(
      process.env.MOMO_URL || 'http://localhost:8159/daily-adventure/'
    );
    const d = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem('dailyAdventure.v3')));
    const nav = (k) => p.locator('#nav [data-value=' + k + ']').click();
    const click = (k) =>
      p.getByRole('button', { name: k, exact: true }).click();
    await p.waitForSelector('.quest');
    let initial = await d();
    assert.equal(Object.keys(initial.friends).length, version + 1);
    assert.equal(initial.friends.cream.stats[0], 64);
    assert.equal(initial.friends.cream.outfits.length, 1);
    assert.equal(initial.events['2026-12-02'][0].name, '피아노');
    assert.equal(initial.orders[0].cost, 20);
    assert.ok(
      (await p.locator('#progress').innerText()).includes(
        points - 20 - (version === 2 ? 12 : 0) + ' 별'
      )
    );
    if (version === 2)
      assert.deepEqual(initial.pet.furniture.living, [
        { key: 'sofa', x: 0.55, y: 0.8 }
      ]);
    await p.reload();
    await p.waitForSelector('.quest');
    assert.deepEqual((await d()).friends, initial.friends);
    await nav('house');
    assert.equal(await p.locator('.roomtabs').count(), 0);
    await p.locator('.quest').first().click();
    await click('집으로 가기');
    await p.locator('.roomtabs').waitFor();
    await nav('settings');
    const dl = p.waitForEvent('download');
    await click('백업 저장');
    const file = await dl;
    await file.saveAs('/tmp/momo-save-' + version + '.json');
    const backup = JSON.parse(
      fs.readFileSync('/tmp/momo-save-' + version + '.json')
    );
    assert.equal(backup.version, 3);
    await click('데이터 초기화');
    await nav('settings');
    await p
      .locator('#restore-input')
      .setInputFiles('/tmp/momo-save-' + version + '.json');
    await p.locator('.quest').first().waitFor();
    assert.deepEqual((await d()).friends, backup.friends);
    await p.evaluate(() => sessionStorage.setItem('phase', 'evening'));
    await p.reload();
    await p.waitForSelector('.quest');
    await nav('house');
    assert.equal(await p.locator('.roomtabs').count(), 0);
    await click('아침 보기');
    await nav('house');
    assert.equal(await p.locator('.roomtabs').count(), 0);
    await p.evaluate(() => {
      localStorage.setItem(
        'dailyAdventure.v3.previous',
        localStorage.getItem('dailyAdventure.v3')
      );
      localStorage.setItem('dailyAdventure.v3', 'bad');
    });
    await p.reload();
    await p.waitForSelector('.quest');
    assert.equal((await d()).events['2026-12-02'][0].name, '피아노');
    assert.equal(
      await p.evaluate(() => localStorage.getItem('dailyAdventure.v3.damaged')),
      'bad'
    );
    summary['v' + version] = {
      xp: points,
      stars: points - 20 - (version === 2 ? 12 : 0),
      friends: version + 1,
      migration: 'pass',
      idempotence: 'pass',
      morningEveningLock: 'pass',
      backupRestore: 'pass',
      recovery: 'pass'
    };
    fs.writeFileSync(
      'evidence/migration.json',
      JSON.stringify(summary, null, 2)
    );
    await c.close();
  }
  await b.close();
  console.log(summary);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
