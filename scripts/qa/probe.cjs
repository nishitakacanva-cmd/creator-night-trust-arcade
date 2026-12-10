// Usage: node probe.cjs <steps.cjs> [outdir] [url]
// steps.cjs exports async (h) => {...} where h = { page, ev, snap, tick, log }
const path = require('path');
const { chromium } = require('/opt/node-tools/node_modules/playwright');
(async () => {
  const steps = require(path.resolve(process.argv[2]));
  const out = process.argv[3] || '/home/claude/cnqa/probe';
  const url = process.argv[4] || 'http://127.0.0.1:8130/';
  require('fs').mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({
    executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
    args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist'],
  });
  const vp = process.env.VP ? process.env.VP.split('x').map(Number) : [1280, 720];
  const page = await browser.newPage({ viewport: { width: vp[0], height: vp[1] }, hasTouch: !!process.env.TOUCH, isMobile: !!process.env.TOUCH });
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/net::ERR|Failed to load resource|google/i.test(m.text())) errors.push('console: ' + m.text()); if (process.env.LOG && m.type() === 'log') console.log('  [page]', m.text()); });
  const t0 = Date.now();
  const q = process.env.Q || 'medium';
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'test=1&q=' + q, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.TrustArcade && window.TrustArcade.ready, null, { timeout: 180000 });
  await page.evaluate(() => Promise.all([window.TrustArcade.modelsReady, window.brandArtReady].filter(Boolean)));
  console.log('ready in', ((Date.now() - t0) / 1000).toFixed(1), 's');
  const ev = (fn, arg) => page.evaluate(fn, arg);
  const tick = (n = 10) => ev(n => window.TrustArcade.tick(n, 1 / 30, true), n);
  const snap = async (name, opts = {}) => { await page.screenshot({ path: path.join(out, name + '.jpg'), type: 'jpeg', quality: 82, ...opts }); };
  const log = (...a) => console.log(...a);
  try { await steps({ page, ev, snap, tick, log, errors }); }
  catch (e) { console.log('STEP ERROR', e.message); }
  console.log(errors.length ? 'ERRORS:\n' + errors.slice(0, 20).join('\n') : 'no page errors');
  await browser.close();
})();
