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
      'evidence/checks.json',
      JSON.stringify({ results, errors }, null, 2)
    );
  };
  await room('living');
  await snap('01-living');
  await check('sofa', async () => {
    let r = await drag(
      await pt('cream', [0, 0.6, 0.34]),
      await pt('sofa', [0, 0.74, 0.28]),
      { start: 'seat-1', held: 'seat-2' }
    );
    console.log(r);
    assert.equal(await read((s) => s.friends.cream.pose), 'sofa');
    await snap('seat-3');
  });
  await check('bear', async () => {
    const a = await pt('lid', [0.12, 0.05, 0.52]);
    console.log(await drag(a, add(a, 2, -86)));
    assert.ok(await read((s) => s.room.nodes.bear.visible));
    await snap('bear-1');
    const r = await drag(
      await pt('bear', [0, 0.3, 0.14]),
      await pt('gold', [0, 0.69, 0.29]),
      { held: 'bear-2' }
    );
    console.log(r);
    assert.equal(await read((s) => s.room.nodes.bear.userData.owner), 'gold');
    await snap('bear-3');
    await drag(await pt('bear', [0, 0.29, 0.14]), { x: 840, y: 540 });
    assert.equal(
      await read((s) => s.room.nodes.bear.userData.owner),
      undefined
    );
  });
  await room('kitchen');
  await check('berry', async () => {
    const a = await pt('door', [1.1, 0.12, 0.19]);
    console.log(await drag(a, add(a, 128, 0)));
    assert.ok(await read((s) => s.room.nodes.berry.visible));
    await drag(
      await pt('berry', [0, 0, 0.14]),
      await pt('cream', [0, 1.19, 0.47])
    );
    assert.equal((await data()).friends.cream.stats[0], 92);
  });
  await check('pour', async () => {
    const a = await pt('pitcher', [0, 0.24, 0.12]),
      cup = await pt('cup', [0, 0.26, 0]);
    await drag(a, add(a, -55, -45), { wait: 750 });
    assert.equal(await read((s) => s.water), 0);
    await snap('pour-1');
    // The spout is above and left of the grab point after tilting.
    const dest = add(cup, 56, -42);
    console.log(await drag(a, dest, { wait: 1600, held: 'pour-2' }));
    console.log('water', await read((s) => s.water));
    assert.ok(await read((s) => s.water >= 0.65));
    await snap('pour-3');
    await drag(
      await pt('cup', [0, 0.14, 0.1]),
      await pt('cream', [0, 1.19, 0.47])
    );
    assert.equal((await data()).friends.cream.stats[1], 94);
    await snap('pour-4');
  });
  await room('wardrobe');
  await check('uniform', async () => {
    console.log(
      await drag(
        await pt('uniform', [0, 0, 0.12]),
        await pt('cream', [0, 0.7, 0.3])
      )
    );
    assert.equal((await data()).friends.cream.look.outer, 'vest');
    await snap('uniform-front');
  });
  await check('makeup', async () => {
    const a = await pt('rouge', [0, 0.34, 0.03]),
      b = await pt('cream', [-0.334, 1.19, 0.43]);
    console.log(await drag(a, b));
    let f = (await data()).friends.cream;
    assert.ok(f.look.left > f.look.right);
    await snap('makeup');
    const head = await pt('cream', [0, 1.38, 0.42]);
    await drag(head, add(head, 110, 0));
    await snap('uniform-side');
    assert.ok(await read((s) => s.friends.cream.root.rotation.y > 1));
  });
  for (const [key, seat] of [
    ['bedroom', 'bed'],
    ['bath', 'tub'],
    ['garden', 'swing']
  ]) {
    await room(key);
    await check(seat, async () => {
      let a = await pt('cream', [0, 0.65, 0.34]);
      let b = await read((s, id) => s.project(s.room.seats[id]), seat);
      await drag(a, b, { cancel: true });
      assert.equal(await read((s) => s.friends.cream.pose), 'stand');
      await drag(a, b);
      assert.equal(await read((s) => s.friends.cream.pose), seat);
      await snap(key);
    });
  }
  await room('living');
  await check('offline', async () => {
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.reload();
    await p.waitForSelector('[data-value=house]');
    await ctx.setOffline(true);
    await p.reload();
    await p.locator('[data-value=house]').click();
    assert.equal(Object.keys((await data()).friends).length, 3);
    await ctx.setOffline(false);
  });
  for (const [name, w, h] of [
    ['phone', 390, 844],
    ['phone-landscape', 844, 390],
    ['desktop', 1366, 800]
  ]) {
    await p.setViewportSize({ width: w, height: h });
    await p.waitForTimeout(450);
    await snap(name);
    await check(name, async () =>
      assert.ok(
        await p.evaluate(
          () =>
            document.documentElement.scrollWidth === innerWidth &&
            document.documentElement.scrollHeight === innerHeight
        )
      )
    );
  }
  console.log('ERRORS', errors);
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
