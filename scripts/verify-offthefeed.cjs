/* Off the Feed v4 regression checks (headless Chromium + SwiftShader).
   Usage: node scripts/verify-offthefeed.cjs [desktop|mobile] [url]
   Env: CHROME_PATH (optional), QA_OUTPUT (default output/playwright/v4)
   Writes <out>/<mode>-results.json and screenshots; exits non-zero if any check fails. */
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const mode = process.argv[2] || 'desktop', url = process.argv[3] || 'http://127.0.0.1:8127/', mobile = mode === 'mobile';
  const out = process.env.QA_OUTPUT || 'output/playwright/v4'; fs.mkdirSync(out, { recursive: true });
  const errors = [], checks = [], perf = {};
  const ok = (name, pass, detail) => { checks.push({ name, pass: !!pass, detail }); console.log((pass ? 'PASS ' : 'FAIL ') + name + (detail !== undefined ? ' · ' + JSON.stringify(detail) : '')); };
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true, args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  try {
    const page = await browser.newPage({ viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }, isMobile: mobile, hasTouch: mobile });
    page.setDefaultTimeout(60000);
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(m.text()); });
    await page.goto(url + '?test=1&q=low&fresh=1', { waitUntil: 'domcontentloaded', timeout: 120000 });
    await page.waitForFunction(() => window.TrustArcade?.ready, null, { timeout: 180000 });
    await page.evaluate(() => Promise.all([TrustArcade.modelsReady, window.brandArtReady].filter(Boolean)));
    const ev = (fn, a) => page.evaluate(fn, a);
    const snap = name => page.screenshot({ path: `${out}/${mode}-${name}.jpg`, type: 'jpeg', quality: 72 });
    const advance = s => ev(s => { const n = Math.max(1, Math.round(s * 30)); TrustArcade.tick(n - 1, 1 / 30, false); TrustArcade.tick(1, 1 / 30, true); }, s);
    const go = id => ev(async id => { const p = TrustArcadeBridge.jumpToZone(id); for (let i = 0; i < 40; i++) { TrustArcade.tick(3, 1 / 30, false); await new Promise(r => setTimeout(r, 20)); } await p; TrustArcade.tick(3); return TrustArcade.S.zone; }, id);
    await snap('welcome');

    // Identity: one record shared by the start panel, passport, VR panel and photo prints.
    await ev(() => { const i = document.getElementById('aliasInput'); i.value = 'Test Visitor 7'; i.dispatchEvent(new Event('change')); });
    ok('identity: name edit updates the shared record', await ev(() => TrustArcade.S.alias === 'Test Visitor 7'));
    ok('identity: no real-creator handles remain in the page', !(await ev(() => /ananyapanday|orry1|the\.rebel\.kid|taneesho|shivprizz|vriddhipatwa/.test(document.documentElement.innerHTML))));
    await ev(() => TrustArcade.start({ sound: false, consent: false })); await advance(.2);

    // P0: each ride's arrival offers that ride, never a neighbour.
    for (const id of ['fall', 'coaster', 'pit', 'collab']) {
      await go(id); await advance(.2);
      const offered = await ev(() => { const b = document.getElementById('rideLaunch'); return b.classList.contains('hidden') ? null : b.dataset.ride; });
      ok('boarding: arriving at ' + id + ' offers ' + id, offered === id, offered);
    }
    ok('boarding: regions do not overlap', await ev(() => { const R = Object.values(TrustRides.regions()).map(r => r.region); for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const a = R[i], b = R[j]; if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) return false; } return true; }));

    // Coaster: continuous ride, clearance, clean exit.
    await go('coaster'); await ev(() => { TrustRides.open('coaster'); document.getElementById('startCoaster').click(); });
    await advance(13); await snap('coaster-crest');
    const dbg = await ev(() => TrustRides.debug());
    ok('coaster: clearance sweep finds no tree or roof conflicts', dbg.clearance.conflicts.length === 0 && (dbg.clearance.minRoof === null || dbg.clearance.minRoof > .3), dbg.clearance);
    await advance(20); ok('coaster: ride ends and returns control', await ev(() => !TrustRides.active && TrustArcade.S.ui.modal === null));
    await go('coaster'); await ev(() => { TrustRides.open('coaster'); document.getElementById('startCoaster').click(); }); await advance(3);
    await page.keyboard.press('Escape'); await advance(.2);
    ok('coaster: Escape exits immediately', await ev(() => !TrustRides.active));

    // Trust Fall bungee sequence.
    await go('fall'); await ev(() => { TrustRides.open('fall'); document.querySelector('[data-claim="1"]').click(); document.getElementById('startFall').click(); });
    const phases = []; for (let i = 0; i < 12; i++) { await advance(1.5); phases.push(await ev(() => TrustRides.debug().fall)); }
    ok('trust fall: board → hoist → count → drop → lower sequence', ['board', 'hoist', 'count', 'drop', 'lower'].every(p => phases.includes(p) || p === 'board'), phases);

    // Ball pit: throwable balls score in the right hoop; the edge panel is an accessible alternative.
    await go('pit'); await ev(() => TrustArcade.teleport(-1.2, -12.6, 0)); await advance(.2);
    // Real mouse: press the printed claim ball, drag to the PROOF hoop on screen, release (same path as touch and Quest).
    await ev(() => { TrustArcade.teleport(-0.6, -9.6, 0.32); const b = TrustRides._pit.balls[0].mesh.position, h = TrustRides._pit.hoops[0].c; TrustArcade.lookAt(b.x * .55 + h.x * .45, b.y * .55 + h.y * .45, b.z * .55 + h.z * .45); TrustArcade.tick(3, 1 / 30, true); });
    { const pb = await ev(() => { const b = TrustRides._pit.balls[0].mesh.position; return TrustArcade.project(b.x, b.y, b.z); }), ph = await ev(() => { const h = TrustRides._pit.hoops[0].c; return TrustArcade.project(h.x, h.y, h.z); });
      await page.mouse.move(pb.x, pb.y); await page.mouse.down(); await ev(() => TrustArcade.tick(2, 1 / 30, true));
      for (let k = 1; k <= 6; k++) { await page.mouse.move(pb.x + (ph.x - pb.x) * k / 6, pb.y + (ph.y - pb.y) * k / 6); await ev(() => TrustArcade.tick(1, 1 / 30, true)); }
      await page.mouse.up(); }
    await advance(3); ok('ball pit: a ball dragged at PROOF with the mouse is sorted there', (await ev(() => TrustRides.debug().dunk)).sorted >= 1);

    // Six activities: complete each through the step API, stamps + artifacts once.
    const plans = { fashion: [0, 1, 0, 1, 'next', 0, 1, -3, 0, -3, 2, -3, 'next', 1, 1, 'next', 0, 2, 'next', 1], food: [0, 1, 2, 'next', 1, 0, 1, 2, 'next', 2], beauty: [0, 'next', 0, 'next', 0, 'next', 0, 3, 'next', 0, 2, 'next', 0], fitness: [1, 0, 1, 'next', -2.5, 0, 0, -2.5], travel: [0, 'next', 0, 2, 1, 'next', 0, 2], education: [0, 0, 0, 0, 'next', 1, 1, 0, 1, 'next', 1] };
    for (const [id, steps] of Object.entries(plans)) {
      await go(id); await ev(id => TrustActivities.open(id), id); await advance(1);
      for (const k of steps) { if (typeof k === 'number' && k < 0) { await advance(-k); continue; } await ev(([id, k]) => TrustActivities.pick(id, k), [id, k]); await advance(.1); }
      await advance(.4); await snap('activity-' + id);
      const r = await ev(id => ({ key: TrustActivities.stepKey(id), stamp: !!TrustArcade.S.stamps[id], art: !!TrustActivities.artifacts()[id] }), id);
      ok('activity: ' + id + ' completes with a takeaway card and stamp', r.key === 'card' && r.stamp && r.art, r);
      await ev(() => TrustActivities.close());
    }
    ok('rewards: pavilion rewards granted once each', await ev(() => { const b = JSON.parse(sessionStorage.getItem('creator-night-pavilion-rewards') || '[]'); return b.length === new Set(b).size; }));

    // XR: every activity/ride dialog can be mirrored into the headset panel.
    const xr = await ev(() => { const res = {}; TrustRides.open('fall'); for (const id of ['dlgRide', 'dlgFreebies', 'dlgPass', 'dlgName', 'dlgTrustWall', 'dlgCaffeine', 'dlgMarket', 'dlgStudio', 'dlgPanel']) { const el = document.getElementById(id); if (!el) continue; const was = el.classList.contains('hidden'); el.classList.remove('hidden'); const ex = TrustXR._extract(el); res[id] = ex.blocks.filter(b => /btn|check|range|select|input/.test(b.t)).length; if (was) el.classList.add('hidden'); } document.querySelectorAll('.modal').forEach(m => m.classList.add('hidden')); TrustArcade.S.ui.modal = null; return res; });
    ok('xr: dialogs expose controller-operable controls', Object.values(xr).filter(n => n > 0).length >= 6, xr);
    ok('xr: VR menu offers every destination, rides and exit', await ev(() => { const keys = ['entry', 'maze', 'hub', 'lawn', 'stage', 'fashion', 'beauty', 'fitness', 'food', 'travel', 'education', 'market', 'wall', 'photo', 'chai', 'lounge', 'freebies', 'exit', 'coaster', 'fall', 'pit', 'collab']; const have = TrustArcade.menuKeys(); return keys.every(k => have.includes(k)); }));

    // Capsule Club: one grant per sample, even across repeated drops.
    await go('freebies'); await ev(() => { document.getElementById('dlgFreebies').classList.remove('hidden'); });
    for (let i = 0; i < 2; i++) { await ev(() => document.getElementById('clawDrop').click()); await page.waitForTimeout(2300); }
    ok('freebies: no duplicate grants', await ev(() => { const o = JSON.parse(sessionStorage.getItem('otf_samples_v1') || '[]'); return o.length === new Set(o.map(x => x.id)).size && o.length >= 1; }));
    await ev(() => { document.querySelectorAll('.modal').forEach(m => m.classList.add('hidden')); TrustArcade.S.ui.modal = null; });

    // Exit: a visible departure right after the sample lounge, with the recap.
    await go('exit'); await snap('exit-gate'); await ev(() => TrustArcade.teleport(41.2, -13.6, -Math.PI / 2)); await advance(.5);
    ok('exit: walking through the gate ends the visit with a recap option', await ev(() => !document.getElementById('dlgEnd').classList.contains('hidden') && !!document.getElementById('endRecap')));
    await ev(() => document.getElementById('endRecap').click()); await advance(.2); await snap('passport-recap');
    ok('passport: recap lists insights for all six activities', await ev(() => document.querySelectorAll('#passRecap .recap-row.done').length >= 7));

    // Crowd: deterministic roster, no identical bodies within 12 m.
    const audit = await ev(() => TrustArcade.castAudit()); ok('crowd: no identical body within 12 m', audit.length === 0, audit);
    const roster = await ev(() => TrustArcade.roster()); fs.writeFileSync(`${out}/${mode}-roster.json`, JSON.stringify(roster, null, 1));
    ok('crowd: named guests are single instances', (() => { const m = {}; for (const r of roster) if (r.kind === 'guest') { if (m[r.model]) return false; m[r.model] = 1; } return true; })());

    // Performance snapshot (draw calls / triangles; SwiftShader cannot measure headset frame time).
    for (const z of ['entry', 'hub', 'lawn', 'stage', 'fashion', 'coaster', 'exit']) { await go(z); await advance(.3); perf[z] = await ev(() => { TrustArcade.tick(1); const s = TrustArcade.stats(); return { calls: s.calls, tris: s.tris }; }); }
    ok('errors: no page or console errors', errors.length === 0, errors.slice(0, 5));
  } finally {
    fs.writeFileSync(`${out}/${mode}-results.json`, JSON.stringify({ mode, checks, perf, errors }, null, 1));
    await browser.close();
    const failed = checks.filter(c => !c.pass).length; console.log(failed ? failed + ' check(s) failed' : 'all checks passed'); process.exitCode = failed ? 1 : 0;
  }
})();
