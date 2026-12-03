require('node:fs').mkdirSync('evidence', { recursive: true });
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict'),
  fs = require('fs');
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_BINARY,
    args: [
      '--no-sandbox',
      '--enable-unsafe-swiftshader',
      '--use-angle=swiftshader'
    ]
  });
  const ctx = await browser.newContext({
    viewport: { width: 1024, height: 768 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 1
  });
  const p = await ctx.newPage();
  let errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const cdp = await ctx.newCDPSession(p);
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
          settings: { override: true }
        })
      );
  });
  await p.goto(
    process.env.MOMO_URL || 'http://localhost:8159/daily-adventure/'
  );
  await p.locator('[data-value=house]').click();
  await p.waitForTimeout(1700);
  const snap = async (k) => p.screenshot({ path: 'evidence/' + k + '.png' });
  const read = (fn, arg) =>
    p.evaluate(
      async ([fn, arg]) => {
        const { studio: s } = await import('./js/app.js');
        return Function('s', 'a', 'return (' + fn + ')(s,a)')(s, arg);
      },
      [fn.toString(), arg]
    );
  const pt = (id, v) => read((s, [id, v]) => s.point(id, v), [id, v]);
  const data = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem('dailyAdventure.v3')));
  const send = async (type, o) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: o ? [{ x: o.x, y: o.y, id: 1 }] : []
    });
  const drag = async (a, b, opts = {}) => {
    await send('touchStart', a);
    if (opts.start) await snap(opts.start);
    for (let i = 1; i <= 5; i++)
      await send('touchMove', {
        x: a.x + ((b.x - a.x) * i) / 5,
        y: a.y + ((b.y - a.y) * i) / 5
      });
    if (opts.wait) await p.waitForTimeout(opts.wait);
    if (opts.held) await snap(opts.held);
    const state = await read((s) =>
      s.drag
        ? {
            kind: s.drag.kind,
            id: s.drag.id,
            moved: s.drag.moved,
            seat: s.drag.seat,
            paint: s.drag.paint?.side
          }
        : null
    );
    await send(opts.cancel ? 'touchCancel' : 'touchEnd');
    await p.waitForTimeout(80);
    return state;
  };
  const room = async (k) => {
    await p.locator('[data-act=room][data-value=' + k + ']').click();
    if (await p.locator('.hint').count()) await p.locator('.hint').click();
  };
  const add = (a, x, y) => ({ x: a.x + x, y: a.y + y });
  const results = {};
  const check = async (k, fn) => {
    try {
      await fn();
      results[k] = 'PASS';
    } catch (e) {
      results[k] = e.message;
    }
    console.log(k, results[k]);
    fs.writeFileSync(
      'evidence/extra.json',
      JSON.stringify({ results, errors }, null, 2)
    );
  };

  const performanceRows = [];
  async function frames(roomName) {
    await p.waitForTimeout(3700);
    const values = await read((s) =>
      [...s.frames].filter((x) => x > 0).sort((a, b) => a - b)
    );
    performanceRows.push({
      roomName,
      samples: values.length,
      median: values[Math.floor(values.length * 0.5)],
      p95: values[Math.floor(values.length * 0.95)]
    });
    fs.writeFileSync(
      'evidence/timing.json',
      JSON.stringify(performanceRows, null, 2)
    );
  }
  await room('living');
  await frames('living');
  await check('page', async () => {
    const a = await pt('page', [0.35, 0.06, 0.06]);
    await drag(a, add(a, -100, 0));
    assert.ok(await read((s) => s.room.nodes.page.rotation.z > 1));
  });
  await check('ball', async () => {
    const a = await pt('ball', [0, 0.04, 0.2]);
    await drag(a, add(a, -110, 0));
    assert.ok(await read((s) => s.room.nodes.ball.userData.roll));
  });
  await room('bath');
  await frames('bath');
  await check('bath-tools', async () => {
    const b = await pt('cream', [0, 0.73, 0.32]);
    for (const k of ['soap', 'shower', 'towel']) {
      const a = await pt(k, [0, 0.04, 0.06]);
      const result = await drag(a, b);
      assert.equal(result.id, k);
      if (k === 'soap')
        assert.ok(await read((s) => s.friends.cream.dirt?.length > 0));
    }
    assert.equal((await data()).friends.cream.stats[3], 86);
  });
  await room('wardrobe');
  await check('wand', async () => {
    const r = await drag(
      await pt('wand', [0, 0.04, -0.21]),
      await pt('cream', [0, 0.7, 0.29])
    );
    assert.equal(r.id, 'wand');
    assert.ok(
      await read((s) => s.room.nodes.wand.parent === s.friends.cream.hold)
    );
  });
  for (const costume of ['knit', 'uniform', 'pajama']) {
    await room('wardrobe');
    await check('fit-' + costume, async () => {
      for (const id of ['blue', 'gold', 'cream']) {
        const g = await pt(costume, [0, 0, 0.14]),
          b = await pt(id, [0, 0.67, 0.3]);
        const r = await drag(g, b);
        assert.equal(r.id, costume);
        const l = (await data()).friends[id].look;
        assert.ok(
          costume === 'knit'
            ? l.top === 'knit'
            : costume === 'uniform'
              ? l.outer === 'vest'
              : l.one === 'pajama',
          id
        );
      }
      async function orient(angle) {
        for (const id of ['cream', 'blue', 'gold']) {
          const f = await read((s, id) => s.friends[id].root.rotation.y, id),
            a = await pt(id, [0, 1.37, 0]);
          await drag(a, add(a, (angle - f) / 0.014, 0));
        }
      }
      await orient(0);
      await snap('fit-' + costume + '-front');
      await orient(Math.PI / 2);
      await snap('fit-' + costume + '-side');
      await orient(Math.PI);
      await snap('fit-' + costume + '-back');
      await orient(0);
    });
    await room('living');
    await check('poses-' + costume, async () => {
      for (const id of ['cream', 'blue', 'gold']) {
        const feet = await pt(id, [0, 0.54, 0.29]),
          dest = await pt('sofa', [0.24, 0.74, 0.3]);
        const r = await drag(feet, dest, {
          held: 'lift-' + costume + '-' + id
        });
        assert.equal(r.kind, 'friend');
        assert.equal(await read((s, id) => s.friends[id].pose, id), 'sofa');
        await snap('sit-' + costume + '-' + id);
        const orig = await pt(id, [0, 0.58, 0.28]);
        const out = await read(
          (s, id) =>
            s.project(
              s.room.nodes.sofa.position
                .clone()
                .set({ cream: 0, blue: -1.48, gold: 1.25 }[id], 0.11, 1.26)
            ),
          id
        );
        await drag(orig, out);
      }
    });
  }
  await room('wardrobe');
  await check('hair-edit', async () => {
    await p.locator('[data-act=quick-look]').click();await p.locator('[data-full]').click();
    await p.getByText('헤어와 화장', { exact: true }).click();
    await p.locator('[data-fit=hair]').selectOption('wave');
    await p.locator('[data-fit=hairColor]').fill('#925f57');
    await p.locator('[data-edit=save]').click();
    await p.locator('#dialog [data-act=close]').click();
    await snap('hair');
    assert.ok((await data()).friends[(await data()).selected].outfits.length);
  });
  console.log('ERRORS', errors);
  fs.writeFileSync(
    'evidence/extra.json',
    JSON.stringify({ results, errors }, null, 2)
  );
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
