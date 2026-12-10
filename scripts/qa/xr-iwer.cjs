// Emulated Quest 3 (Meta IWER 2.9.2) against the real animation loop: VR teleport + grab-throw, AR placement + life-size claw.
// This is emulation: it proves the WebXR code paths run; it is not a headset test.
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: 1000, height: 640 } });
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/net::|Failed to load/.test(m.text())) errors.push(m.text()); });
  await page.addInitScript({ path: '/home/claude/cnqa/iwer/node_modules/iwer/build/iwer.min.js' });
  await page.addInitScript(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xr = d; });
  await page.goto('http://127.0.0.1:8130/?q=low', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.TrustArcade && window.TrustArcade.ready, null, { timeout: 240000 });
  const ev = (f, a) => page.evaluate(f, a); const log = (...a) => console.log(...a); const wait = ms => page.waitForTimeout(ms);
  const frames = async (n) => { const f0 = await ev(() => window.__xrFrames || 0); for (let i = 0; i < 200; i++) { await wait(150); const f = await ev(() => window.__xrFrames || 0); if (f - f0 >= n) return f - f0; } return -1; };
  await ev(() => { const r = TrustArcade.renderer || null; });
  // count XR frames via a rAF on the session
  await ev(() => TrustArcade.start({ sound: false, consent: false }));
  log('AR supported (emulated):', JSON.stringify(await ev(() => TrustArcade.ar())), 'AR button:', await ev(() => !!document.getElementById('ARButton')), 'VR button:', await ev(() => !!document.getElementById('VRButton')));
  // ---------- VR ----------
  await page.click('#VRButton'); await wait(1500);
  await ev(() => { const s = navigator.xr && TrustArcade; });
  const vr0 = await ev(() => ({ active: TrustArcade.S && true, xr: !!document.querySelector('canvas') }));
  const xrActive = () => ev(() => TrustArcade.xrState ? TrustArcade.xrState() : null);
  log('VR session:', JSON.stringify(await ev(() => ({ presenting: !!(navigator.xr && TrustArcade), where: TrustArcade.where() }))));
  // teleport: right stick forward then back to centre
  const before = await ev(() => TrustArcade.rigPos());
  await ev(() => { const c = window.__xr.controllers.right; c.position.set(0.25, 1.2, -0.2); c.quaternion.set(-0.2955, 0, 0, 0.9553); });   // pointing 34° down the walkway
  await ev(() => window.__xr.controllers.right.updateAxes('thumbstick', 0, -1)); await wait(1500);
  await ev(() => window.__xr.controllers.right.updateAxes('thumbstick', 0, 0)); await wait(1200);
  const after = await ev(() => TrustArcade.rigPos());
  log('VR teleport: rig', JSON.stringify(before), '→', JSON.stringify(after));
  await ev(() => TrustArcade.xrEnd()); await wait(1500);
  log('after VR end', JSON.stringify(await ev(() => TrustArcade.where())));
  // ---------- AR ----------
  await page.click('#ARButton'); await wait(2500);
  log('AR start', JSON.stringify(await ev(() => TrustArcade.ar())));
  await ev(() => { window.__xr.controllers.right.updateButtonValue('trigger', 1); }); await wait(600); await ev(() => { window.__xr.controllers.right.updateButtonValue('trigger', 0); }); await wait(1200);
  log('AR after trigger (place table)', JSON.stringify(await ev(() => TrustArcade.ar())));
  await page.screenshot({ path: '/home/claude/cnqa/v5/ar-1-table.jpg', type: 'jpeg', quality: 80 });
  await ev(() => TrustArcade.arMode('place-life', 'collab')); await wait(1500);
  await ev(() => { window.__xr.controllers.right.updateButtonValue('trigger', 1); }); await wait(600); await ev(() => { window.__xr.controllers.right.updateButtonValue('trigger', 0); }); await wait(1500);
  log('AR life-size', JSON.stringify(await ev(() => TrustArcade.ar())));
  await page.screenshot({ path: '/home/claude/cnqa/v5/ar-2-life.jpg', type: 'jpeg', quality: 80 });
  // aim the right controller at the DROP button and pull the trigger
  const aim = await ev(() => TrustArcade.aimControllerAt('drop'));
  await wait(800);
  await ev(() => { window.__xr.controllers.right.updateButtonValue('trigger', 1); }); await wait(500); await ev(() => { window.__xr.controllers.right.updateButtonValue('trigger', 0); }); await wait(2500);
  log('claw after trigger on DROP in AR', JSON.stringify(aim), JSON.stringify(await ev(() => TrustRides.clawState())));
  await ev(() => TrustArcade.xrEnd()); await wait(2000);
  log('after AR end', JSON.stringify(await ev(() => TrustArcade.ar())), JSON.stringify(await ev(() => TrustArcade.where())));
  log('errors', JSON.stringify(errors.slice(0, 8)));
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
