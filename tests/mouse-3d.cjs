require('node:fs').mkdirSync('evidence', { recursive: true });
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs'),
  assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_BINARY,
    args: [
      '--no-sandbox',
      '--enable-unsafe-swiftshader',
      '--use-angle=swiftshader'
    ]
  });
  const p = await browser.newPage({ viewport: { width: 1366, height: 800 } });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300));
  });
  await p.addInitScript(() => {
    if (!localStorage.length)
      localStorage.setItem(
        'dailyAdventure.v2',
        JSON.stringify({
          morning: [],
          evening: [],
          days: {},
          settings: {
            override: true,
            seen: { living: true, garden: true, kitchen: true }
          }
        })
      );
  });
  await p.goto(
    process.env.MOMO_URL || 'http://localhost:8159/daily-adventure/'
  );
  await p.locator('[data-value=house]').click();
  const get = (fn, args) =>
    p.evaluate(
      async ([s, a]) => {
        const { studio } = await import('./js/app.js');
        return new Function('studio', 'a', 'return (' + s + ')(studio,a)')(
          studio,
          a
        );
      },
      [fn.toString(), args]
    );
  const point = (id, local) => get((s, a) => s.point(...a), [id, local]);
  const m = p.mouse,
    results = {};
  const check = async (k, run) => {
    try {
      await run();
      results[k] = 'PASS';
    } catch (e) {
      results[k] = e.message;
    }
    console.log(results);
    fs.writeFileSync(
      'evidence/mouse.json',
      JSON.stringify({ results, errors }, null, 2)
    );
  };
  const grab = async (o) => {
    await m.move(o.x, o.y);
    await m.down();
  };
  const drag = async (a, b) => {
    await grab(a);
    await m.move(b.x, b.y, { steps: 3 });
    await m.up();
  };
  await check('mouse drag and drop', async () => {
    await drag(
      await point('cream', [0, 0.6, 0.34]),
      await point('sofa', [0, 0.74, 0.28])
    );
    assert.equal(await get((s) => s.current().pose), 'sofa');
  });
  await check('room change while dragging', async () => {
    const before = await get((s) => s.current().root.position.toArray());
    await grab(await point('cream', [0, 0.65, 0.3]));
    await m.move(690, 480, { steps: 3 });
    assert.ok(await get((s) => !!s.drag));
    await p
      .locator('[data-act=room][data-value=kitchen]')
      .evaluate((el) => el.click());
    await m.up();
    assert.equal(await get((s) => s.drag ?? null), null);
    await p.locator('[data-act=room][data-value=living]').click();
    assert.deepEqual(
      await get((s) => s.current().root.position.toArray()),
      before
    );
  });
  await check('garden plant and water', async () => {
    await p.locator('[data-act=room][data-value=garden]').click();
    await drag(
      await point('seed', [0, 0.025, 0.095]),
      await point('plot0', [0, 0.08, 0.2])
    );
    const getGarden = () =>
      p.evaluate(
        () => JSON.parse(localStorage.getItem('dailyAdventure.v3')).pet.garden
      );
    assert.equal((await getGarden())[0]?.water, 0);
    for (let i = 0; i < 3; i++)
      await drag(
        await point('can', [0, 0.05, 0.14]),
        await point('plot0', [0, 0.08, 0.2])
      );
    assert.equal((await getGarden())[0]?.mature, true);
  });
  assert.deepEqual(errors, []);
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
