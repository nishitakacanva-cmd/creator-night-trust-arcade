// Claim Dunk with real mouse input: press on a ball, drag to its hoop on screen, release.
module.exports = async (h) => {
  const { ev, log, tick, snap, page } = h; const { go, advance } = require('./_lib.cjs')(h);
  await ev(() => TrustArcade.start({ sound: false, consent: false })); await tick(2);
  await go('pit');
  const proj = (p) => ev(p => TrustArcade.project(p.x, p.y, p.z), p);
  const st = () => ev(() => TrustRides.debug().dunk);
  const balls = await ev(() => TrustRides._pit.balls.map(b => ({ i: b.i, v: b.claim.v, x: b.mesh.position.x, y: b.mesh.position.y, z: b.mesh.position.z })));
  const hoops = await ev(() => Object.fromEntries(TrustRides._pit.hoops.map(h => [h.id, { x: h.c.x, y: h.c.y, z: h.c.z }])));
  const order = (process.env.ORDER || '0,1,2,3,4,5').split(',').map(Number);
  for (const i of order) {
    const b = balls[i], tgt = process.env.WRONG && i === 2 ? hoops.hype : hoops[b.v];
    await ev(() => { TrustArcade.teleport(-0.6, -9.6, 0.32); TrustArcade.tick(3, 1 / 30, true); });
    await ev(([bx, by, bz, hx, hy, hz]) => { TrustArcade.lookAt((bx * 0.55 + hx * 0.45), (by * 0.55 + hy * 0.45), (bz * 0.55 + hz * 0.45)); TrustArcade.tick(3, 1 / 30, true); }, [b.x, b.y, b.z, tgt.x, tgt.y, tgt.z]);
    const pb = await proj(b), ph = await proj(tgt);
    const pk = await ev(p => TrustArcade.pickAt(p.x, p.y), pb);
    if (!pb.on || !ph.on) { log('ball', i, 'off screen', JSON.stringify(pb), JSON.stringify(ph)); continue; }
    await page.mouse.move(pb.x, pb.y); await page.mouse.down();
    await ev(() => TrustArcade.tick(2, 1 / 30, true));
    for (let k = 1; k <= 6; k++) { await page.mouse.move(pb.x + (ph.x - pb.x) * k / 6, pb.y + (ph.y - pb.y) * k / 6); await ev(() => TrustArcade.tick(1, 1 / 30, true)); }
    if (i === order[0]) await snap('dunk-1-aiming');
    await page.mouse.up();
    await advance(3.2);
    const s = await st(); log('ball', i, b.v, 'pick:', pk && pk.cue && pk.cue.slice(0, 30), '→ sorted', s.sorted, 'first', s.firstTry, 'attempts', s.attempts, 'states', s.states.join(','));
  }
  await ev(() => { TrustArcade.teleport(-0.6, -9.6, 0.32); TrustArcade.lookAt(-2.05, 1.8, -12); TrustArcade.tick(3, 1 / 30, true); });
  await snap('dunk-2-board');
  log('final', JSON.stringify(await st()));
};
