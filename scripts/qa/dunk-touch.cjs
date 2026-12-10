// Claim Dunk with real touch input (CDP touch events → pointerType 'touch'): drag from a ball to its hoop, release.
module.exports = async (h) => {
  const { ev, log, tick, snap, page } = h; const { go, advance } = require('./_lib.cjs')(h);
  const cdp = await page.context().newCDPSession(page);
  const touch = async (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1, radiusX: 6, radiusY: 6, force: 1 }] });
  await ev(() => TrustArcade.start({ sound: false, consent: false })); await tick(2);
  await go('pit');
  const proj = (p) => ev(p => TrustArcade.project(p.x, p.y, p.z), p);
  const balls = await ev(() => TrustRides._pit.balls.map(b => ({ i: b.i, v: b.claim.v, x: b.mesh.position.x, y: b.mesh.position.y, z: b.mesh.position.z })));
  const hoops = await ev(() => Object.fromEntries(TrustRides._pit.hoops.map(h => [h.id, { x: h.c.x, y: h.c.y, z: h.c.z }])));
  for (const i of [2, 4]) {
    const b = balls[i], tgt = hoops[b.v];
    await ev(() => { TrustArcade.teleport(-0.9, -10.2, 0.3); TrustArcade.tick(3, 1 / 30, true); });
    await ev(([bx, by, bz]) => { TrustArcade.lookAt(bx, by, bz); TrustArcade.tick(3, 1 / 30, true); }, [b.x, b.y, b.z]);
    let p = await proj(b); await touch('touchStart', p.x, p.y); await touch('touchEnd'); await ev(() => TrustArcade.tick(3, 1 / 30, true));
    const held = await ev(() => TrustArcade.manip()); const mode = await ev(() => TrustRides.debug().dunk.mode);
    await ev(([hx, hy, hz]) => { TrustArcade.lookAt(hx, hy + .2, hz); TrustArcade.tick(3, 1 / 30, true); }, [tgt.x, tgt.y, tgt.z]);
    if (i === 2) await snap('dunk-touch-aim-mode');
    p = await proj(tgt); await touch('touchStart', p.x, p.y); await touch('touchEnd'); await advance(3.2);
    const s = await ev(() => TrustRides.debug().dunk); log('tap-turn-tap ball', i, b.v, 'held after tap:', JSON.stringify(held.held), 'mode', mode, '→ sorted', s.sorted, 'attempts', s.attempts);
  }
  for (const i of [0]) {
    const b = balls[i], tgt = hoops[b.v];
    await ev(() => { TrustArcade.teleport(-0.4, -9.4, 0.3); TrustArcade.tick(3, 1 / 30, true); });
    await ev(([bx, by, bz, hx, hy, hz]) => { TrustArcade.lookAt(bx * .5 + hx * .5, by * .5 + hy * .5, bz * .5 + hz * .5); TrustArcade.tick(3, 1 / 30, true); }, [b.x, b.y, b.z, tgt.x, tgt.y, tgt.z]);
    const pb = await proj(b), ph = await proj(tgt);
    if (!pb.on || !ph.on) { log('ball', i, 'off screen', JSON.stringify(pb), JSON.stringify(ph)); continue; }
    log('  at', Math.round(pb.x), Math.round(pb.y), 'element', await ev(p => { const e = document.elementFromPoint(p.x, p.y); return e ? (e.id || e.className || e.tagName) : null; }, pb), 'pick', JSON.stringify(await ev(p => TrustArcade.pickAt(p.x, p.y), pb)));
    await ev(() => { window.__pd = []; document.getElementById('c')?.addEventListener('pointerdown', e => window.__pd.push(e.pointerType), { once: true }); window.addEventListener('pointerdown', e => window.__pd.push('win:' + e.pointerType + ':' + (e.target.id || e.target.tagName)), { once: true, capture: true }); });
    await touch('touchStart', pb.x, pb.y); await ev(() => TrustArcade.tick(2, 1 / 30, true));
    log('  events', JSON.stringify(await ev(() => window.__pd)));
    log('  manip after touchStart', JSON.stringify(await ev(() => TrustArcade.manip())));
    for (let k = 1; k <= 6; k++) { await touch('touchMove', pb.x + (ph.x - pb.x) * k / 6, pb.y + (ph.y - pb.y) * k / 6); await ev(() => TrustArcade.tick(1, 1 / 30, true)); }
    if (i === 0) await snap('dunk-touch-aiming');
    await touch('touchEnd'); await advance(3.2);
    const s = await ev(() => TrustRides.debug().dunk); log('touch ball', i, b.v, '→ sorted', s.sorted, 'attempts', s.attempts, s.states.join(','));
  }
};
// Tap, turn, tap: the portrait-phone path when ball and hoop are not on screen together.
module.exports.tapTurnTap = true;
