require('node:fs').mkdirSync('evidence', { recursive: true });
const fs = require('node:fs');
const { chromium, devices } = require(
  process.env.PLAYWRIGHT_MODULE || 'playwright'
);
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_BINARY,
    args: [
      '--no-sandbox',
      '--enable-unsafe-swiftshader',
      '--use-angle=swiftshader'
    ]
  });
  const context = await browser.newContext({
    ...devices['iPad (gen 7) landscape']
  });
  await context.addInitScript(() => {
    const native = window.requestAnimationFrame.bind(window);
    window.frameJump = 0;
    window.requestAnimationFrame = (fn) =>
      native((t) => fn(t + window.frameJump));
    localStorage.setItem(
      'dailyAdventure.v2',
      JSON.stringify({
        morning: [],
        evening: [],
        days: {},
        settings: { override: true }
      })
    );
  });
  const p = await context.newPage(),
    errors = [];
  p.on('pageerror', (e) => {
    console.log('PAGEERROR', e.message);
    errors.push(e.message);
  });
  p.on('console', (m) => {
    if (m.type() === 'error') console.log('CONSOLE', m.text());
  });
  await p.goto(
    process.env.MOMO_URL || 'http://localhost:8159/daily-adventure/'
  );
  const click = (name) => p.getByRole('button', { name, exact: true }).click();
  await click('친구들의 집');
  for (const [i, name] of [
    '별 받기',
    '나비 잡기',
    '비눗방울 놀이',
    '짝 맞추기',
    '팬케이크 꾸미기',
    '리듬 놀이'
  ].entries()) {
    await click('놀이');
    await click(name);
    await click('시작');
    await p.waitForTimeout(1800);
    console.log('mini', await p.locator('#screen').innerText());
    await p.waitForFunction(() =>
      document.querySelector('#mini-score')?.textContent.includes('점')
    );
    const { width: w, height: h } = await p
      .locator('#world canvas')
      .boundingBox();
    if (i === 0) await p.screenshot({ path: 'evidence/mini.png' });
    if (i === 4) {
      await p.mouse.click(w * 0.5, h * 0.56);
      await p.waitForTimeout(2850);
      await p.mouse.click(w * 0.5, h * 0.56);
      await p.waitForFunction(() =>
        document.querySelector('#mini-score').textContent.includes('4점')
      );
      for (let q = 0; q < 4; q++)
        await p.mouse.click(w * 0.47 + q * 12, h * 0.53);
    } else {
      await p.evaluate(() => (window.frameJump += 102000));
    }
    await p.getByRole('heading', { name: '놀이 결과' }).waitFor();
    console.log('결과', i);
    if (i === 4)
      assert.match(await p.locator('#dialog-content').innerText(), /12점/);
    await click('집으로 돌아가기');
  }
  const records = await p.evaluate(
    () => JSON.parse(localStorage.getItem('dailyAdventure.v3')).pet.records
  );
  assert.equal(Object.keys(records).length, 6);
  assert.equal(records[4], 12);
  assert.deepEqual(errors, []);
  console.log(
    'Six minigames reach results and persist records; pancake completion scores 12'
  );
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
