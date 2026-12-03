require('node:fs').mkdirSync('evidence', { recursive: true });
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs'),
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
  const p = await b.newPage({ viewport: { width: 768, height: 594 } });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(() => {
    if (!localStorage.length)
      localStorage.setItem(
        'dailyAdventure.v2',
        JSON.stringify({
          morning: [],
          evening: [],
          days: {
            old: {
              morning: [],
              evening: [],
              done: ['q'],
              earned: ['q'],
              bonus: [],
              values: { q: 600 }
            }
          },
          settings: {
            override: true,
            seen: { living: true, wardrobe: true, kitchen: true }
          }
        })
      );
  });
  await p.goto(
    process.env.MOMO_URL || 'http://localhost:8159/daily-adventure/'
  );
  const click = (k) => p.locator('[data-act=' + k + ']:visible').click();
  const action = (k, v) =>
    p.locator('[data-act=' + k + '][data-value=' + v + ']:visible').click();
  await action('nav', 'house');
  await action('room', 'wardrobe');
  await click('assist');
  await action('friend', 'blue');
  await click('quick-look');await p.locator('[data-full]').click();
  await p.locator('[data-edit=uniform]').click();
  await click('close');
  await action('room', 'kitchen');
  await click('assist');
  await action('friend', 'gold');
  await click('assist');
  await action('assist-action', 'water');
  const read = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem('dailyAdventure.v3')));
  let data = await read();
  assert.equal(data.friends.blue.look.outer, 'vest');
  assert.equal(data.friends.gold.look.outer, '');
  assert.equal(data.friends.gold.stats[1], 94);
  assert.equal(data.friends.cream.stats[1], 80);
  await p.reload();
  await action('nav', 'house');
  const second = await read();
  assert.deepEqual(Object.keys(second.friends), ['cream', 'blue', 'gold']);
  assert.deepEqual(second.friends, data.friends);
  assert.deepEqual(errors, []);
  fs.writeFileSync(
    'evidence/friend-state.json',
    JSON.stringify(
      {
        independentWardrobe: 'PASS',
        independentCare: 'PASS',
        reload: 'PASS',
        errors
      },
      null,
      2
    )
  );
  await b.close();
  console.log('Friend records are independent and persist');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
