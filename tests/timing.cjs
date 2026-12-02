require('node:fs').mkdirSync('evidence', { recursive: true });
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_BINARY,
    args: [
      '--no-sandbox',
      '--enable-unsafe-swiftshader',
      '--use-angle=swiftshader'
    ]
  });
  const p = await b.newPage({ viewport: { width: 1024, height: 768 } });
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
          settings: { override: true, seen: { living: true, bath: true } }
        })
      );
  });
  await p.goto(
    process.env.MOMO_URL || 'http://localhost:8159/daily-adventure/'
  );
  await p.locator('[data-value=house]').click();
  const output = [];
  const read = (fn, arg) =>
    p.evaluate(
      async ([f, a]) => {
        const { studio: s } = await import('./js/app.js');
        return Function('s', 'a', 'return (' + f + ')(s,a)')(s, a);
      },
      [fn.toString(), arg]
    );
  const measure = async (label) => {
    await p.waitForTimeout(2000);
    await read((s) => (s.frames.length = 0));
    await p.waitForTimeout(7000);
    output.push(
      await read((s, label) => {
        const ms = s.frames.slice().sort((a, b) => a - b);
        return {
          label,
          count: ms.length,
          medianMs: +ms[Math.floor(ms.length * 0.5)]?.toFixed(1),
          p95Ms: +ms[Math.floor(ms.length * 0.95)]?.toFixed(1),
          drawCalls: s.render.info.render.calls,
          triangles: s.render.info.render.triangles
        };
      }, label)
    );
  };
  await measure('living with three friends');
  await p.locator('[data-act=room][data-value=bath]').click();
  const a = await read((s) => s.point('soap', [0, 0.05, 0.08])),
    t = await read((s) => s.point('cream', [0, 0.73, 0.31]));
  await p.mouse.move(a.x, a.y);
  await p.mouse.down();
  await p.mouse.move(t.x, t.y, { steps: 4 });
  for (let i = 0; i < 18; i++)
    await p.mouse.move(t.x + (i % 2 ? 1 : -1) * 9, t.y);
  await p.mouse.up();
  await measure('bath with soap bubbles');
  fs.writeFileSync(
    'evidence/timing-final.json',
    JSON.stringify(
      {
        browser: await b.version(),
        graphics: 'SwiftShader CPU',
        viewport: [1024, 768],
        mayShareHostWithOtherBrowserRuns: true,
        results: output
      },
      null,
      2
    )
  );
  console.log(output);
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
