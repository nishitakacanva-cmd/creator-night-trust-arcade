// Real-time profiler (animation loop running, no ?test). Usage: node prof.cjs <label> [q] [viewport WxH] [touch]
const { chromium } = require('/opt/node-tools/node_modules/playwright');
(async () => {
  const label = process.argv[2] || 'base', q = process.argv[3] || '', vp = (process.argv[4] || '1280x720').split('x').map(Number), touch = process.argv[5] === 'touch';
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required', '--enable-precise-memory-info'] });
  const page = await browser.newPage({ viewport: { width: vp[0], height: vp[1] }, isMobile: touch, hasTouch: touch });
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/net::|Failed to load/.test(m.text())) errors.push(m.text()); });
  await page.addInitScript(() => {
    window.__F = []; let last = 0; const tick = t => { if (last) window.__F.push(t - last); last = t; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    window.__LT = []; try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__LT.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: true }); } catch (e) {}
  });
  const t0 = Date.now();
  await page.goto('http://127.0.0.1:8130/' + (q ? '?q=' + q : ''), { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.TrustArcade && window.TrustArcade.ready, null, { timeout: 240000 });
  const tReady = Date.now() - t0;
  await page.evaluate(() => Promise.all([window.TrustArcade.modelsReady, window.brandArtReady].filter(Boolean)));
  const tModels = Date.now() - t0;
  const ev = (f, a) => page.evaluate(f, a);
  const take = async (name, ms) => {
    await ev(() => { window.__F = []; window.__LT = []; });
    const p0 = await ev(() => TrustArcade.stats().programs);
    await page.waitForTimeout(ms);
    return ev(([name, p0]) => { const f = window.__F.slice(1), s = TrustArcade.stats(), sorted = [...f].sort((a, b) => a - b); return { name, frames: f.length, avg: Math.round(f.reduce((a, b) => a + b, 0) / Math.max(1, f.length)), p95: Math.round(sorted[Math.floor(sorted.length * .95)] || 0), max: Math.round(Math.max(0, ...f)), longtasks: window.__LT.length, ltMax: Math.max(0, ...window.__LT), newPrograms: s.programs - p0, calls: s.calls, tris: Math.round(s.tris / 1000) + 'k', q: s.quality, post: s.post, heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null }; }, [name, p0]);
  };
  const rows = [];
  rows.push(await take('welcome', 3000));
  await ev(() => TrustArcade.start({ sound: true, consent: false }));
  rows.push(await take('start/entry', 4000));
  for (const z of ['maze', 'hub', 'fashion', 'food', 'beauty', 'lawn', 'stage', 'pit', 'coaster', 'market', 'chai', 'freebies', 'exit']) {
    await ev(z => TrustArcadeBridge.jumpToZone(z), z); rows.push(await take('go ' + z, 3500));
  }
  await ev(() => TrustArcadeBridge.jumpToZone('fashion')); await page.waitForTimeout(1500);
  await ev(() => TrustActivities.open('fashion')); rows.push(await take('open fashion activity', 3000));
  await ev(() => { TrustActivities.pick('fashion', 0); TrustActivities.pick('fashion', 0); }); rows.push(await take('fashion picks', 2500));
  await ev(() => TrustActivities.close());
  await ev(() => TrustArcadeBridge.jumpToZone('beauty')); await page.waitForTimeout(1500);
  await ev(() => { TrustActivities.open('beauty'); TrustActivities.pick('beauty', 0); }); rows.push(await take('beauty shot (capture)', 3000));
  await ev(() => TrustActivities.close());
  await ev(() => TrustArcadeBridge.jumpToZone('coaster')); await page.waitForTimeout(1500);
  await ev(() => { TrustRides.open('coaster'); document.getElementById('startCoaster').click(); }); rows.push(await take('coaster ride', 6000));
  await ev(() => TrustRides.stop());
  await ev(() => document.getElementById('btnFireworks')?.click()); rows.push(await take('fireworks', 5000));
  await ev(() => TrustRides.stop());
  await ev(() => { document.getElementById('btnDJ')?.click(); }); await page.waitForTimeout(500); await ev(() => document.getElementById('djPlayBtn')?.click()); rows.push(await take('dj playing', 4000));
  rows.push(await take('idle 10s', 10000));
  console.log(JSON.stringify({ label, tReady, tModels, rows, errors: errors.slice(0, 5) }, null, 0));
  require('fs').writeFileSync('/home/claude/cnqa/v5/prof-' + label + '.json', JSON.stringify({ label, q, vp, touch, tReady, tModels, rows, errors }, null, 1));
  await browser.close();
})();
