require('node:fs').mkdirSync('evidence', { recursive: true });
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { createServer } = require('node:http'),
  fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict');
const project = path.resolve(__dirname, '..'),
  prefix = '/daily-adventure/';
(async () => {
  let release = 1;
  const server = createServer((req, res) => {
    const file = new URL(req.url, 'http://127.0.0.1').pathname;
    if (!file.startsWith(prefix)) {
      res.writeHead(404).end();
      return;
    }
    const local = path.join(project, file.slice(prefix.length) || 'index.html');
    const ext = path.extname(local);
    try {
      let data = fs.readFileSync(local);
      if (file.endsWith('service-worker.js'))
        data = String(data).replace(/preview\.1/, 'preview.' + release);
      if (ext === '.html')
        data = String(data).replace('<title>', '<title>v' + release + ' ');
      const mime = {
        '.html': 'text/html',
        '.css': 'text/css',
        '.js': 'text/javascript',
        '.webp': 'image/webp',
        '.png': 'image/png',
        '.webmanifest': 'application/manifest+json'
      };
      res
        .writeHead(200, {
          'Content-Type': mime[ext] || 'application/octet-stream',
          'Cache-Control': 'no-store'
        })
        .end(data);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((r) => server.listen(8180, '127.0.0.1', r));
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_BINARY,
    args: [
      '--no-sandbox',
      '--enable-unsafe-swiftshader',
      '--use-angle=swiftshader'
    ]
  });
  const ctx = await b.newContext({ viewport: { width: 480, height: 310 } });
  const url = 'http://127.0.0.1:8180' + prefix;
  let p = await ctx.newPage();
  await p.goto(url);
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.reload();
  assert.equal(
    await p.evaluate(() => !!navigator.serviceWorker.controller),
    true
  );
  assert.match(await p.title(), /^v1/);
  release = 2;
  await p.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    await reg.update();
  });
  await p.waitForFunction(
    async () => !!(await navigator.serviceWorker.getRegistration()).waiting
  );
  await p.reload();
  assert.match(await p.title(), /^v1/);
  await p.close();
  p = await ctx.newPage();
  await p.goto(url);
  await p.waitForFunction(
    async () => !(await navigator.serviceWorker.getRegistration()).waiting
  );
  assert.match(await p.title(), /^v2/);
  const caches = await p.evaluate(() => window.caches.keys());
  assert.deepEqual(caches, ['momo-studio-3.0.0-preview.2']);
  await ctx.setOffline(true);
  await p.reload();
  assert.match(await p.title(), /^v2/);
  fs.writeFileSync(
    'evidence/pwa.json',
    JSON.stringify(
      {
        waiting: 'PASS',
        previousPageCoherent: 'PASS',
        activationAfterAllTabsClose: 'PASS',
        offlineAfterUpdate: 'PASS',
        caches
      },
      null,
      2
    )
  );
  await b.close();
  await new Promise((r) => server.close(r));
  console.log('PWA update verified');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
