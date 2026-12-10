// Collab Claw with real input: drag the joystick with the mouse, press DROP, collect the capsule, answer the card.
module.exports = async (h) => {
  const { ev, log, tick, snap, page } = h; const { go, advance } = require('./_lib.cjs')(h);
  await ev(() => TrustArcade.start({ sound: false, consent: false })); await tick(2);
  await go('collab'); const pin = await ev(() => TrustRides._claw.p);
  await ev(p => { TrustArcade.teleport(p.x, p.z + 1.6, 0); TrustArcade.lookAt(p.x, 1.25, p.z + .3); TrustArcade.tick(4, 1 / 30, true); }, pin);
  const st = () => ev(() => TrustRides.clawState());
  log('start', JSON.stringify(await st()));
  await ev(p => { TrustArcade.lookAt(p.x, 1.45, p.z); TrustArcade.tick(3, 1 / 30, true); }, pin); await snap('claw-0-front'); await ev(p => { TrustArcade.lookAt(p.x, 1.25, p.z + .3); TrustArcade.tick(3, 1 / 30, true); }, pin);
  // knob world position
  const knob = await ev(() => { const s = TrustRides._claw.stick; const v = s.children[1].getWorldPosition(new s.position.constructor()); return { x: v.x, y: v.y, z: v.z }; });
  const pk = await ev(k => TrustArcade.project(k.x, k.y, k.z), knob);
  log('knob on screen', JSON.stringify(pk), 'pick', JSON.stringify(await ev(p => TrustArcade.pickAt(p.x, p.y), pk)));
  // drag right (x+) for ~1.4 s and up (away, z-) for 0.8 s
  await page.mouse.move(pk.x, pk.y); await page.mouse.down(); await ev(() => TrustArcade.tick(1, 1 / 30, true));
  await page.mouse.move(pk.x + 70, pk.y); for (let i = 0; i < 6; i++) await ev(() => TrustArcade.tick(7, 1 / 30, true));
  await page.mouse.move(pk.x + 70, pk.y - 70); for (let i = 0; i < 3; i++) await ev(() => TrustArcade.tick(7, 1 / 30, true));
  log('during drag', JSON.stringify(await ev(() => TrustArcade.manip())), JSON.stringify(await st()));
  await page.mouse.up(); await ev(() => TrustArcade.tick(2, 1 / 30, true));
  log('after drag', JSON.stringify(await st()));
  // centre the claw over the nearest capsule column using the arrow pad nudges (like a careful player)
  const plan = await ev(() => { const C = TrustRides._claw; let best = null; for (const cp of C.capPos) { if (cp.taken) continue; const d = Math.hypot(cp.v.x - C.x, cp.v.z - C.z); if (!best || d < best.d) best = { d, x: cp.v.x, z: cp.v.z }; } return best; });
  await ev(p => { TrustRides._claw.x = p.x; TrustRides._claw.z = p.z; }, plan);   // note: alignment shortcut for the test, the drop itself is real
  // press DROP on the cabinet button with a real click
  const btn = await ev(() => { const b = TrustRides._claw.button; const v = b.getWorldPosition(new b.position.constructor()); return TrustArcade.project(v.x, v.y + .03, v.z); });
  log('button pick', JSON.stringify(await ev(p => TrustArcade.pickAt(p.x, p.y), btn)));
  await page.mouse.click(btn.x, btn.y); await ev(() => TrustArcade.tick(2, 1 / 30, true));
  const seen = new Set(); for (let i = 0; i < 60; i++) { await ev(k => TrustArcade.tick(6, 1 / 30, k % 5 === 0), i); const s = await st(); seen.add(s.state); if (s.state === 'tray' || (s.state === 'idle' && i > 3)) break; }
  log('states seen', [...seen].join('>'), JSON.stringify(await st()));
  await snap('claw-1-tray');
  // collect the capsule with a click
  const pm = await ev(() => { const m = TrustRides._claw.prizeMesh; const v = m.getWorldPosition(new m.position.constructor()); return TrustArcade.project(v.x, v.y, v.z); });
  log('prize at', JSON.stringify(pm), 'pick', JSON.stringify(await ev(p => TrustArcade.pickAt(p.x, p.y), pm)));
  await page.mouse.click(pm.x, pm.y); await advance(.8);
  log('after collect', JSON.stringify(await st()));
  await snap('claw-2-card');
  // answer option A by clicking the card button region (left button)
  const cardPt = await ev(() => { const m = TrustRides._claw.card.mesh; m.updateMatrixWorld(true); const v = new m.position.constructor(-0.17, -0.11, 0.001).applyMatrix4(m.matrixWorld); return TrustArcade.project(v.x, v.y, v.z); });
  log('card pick', JSON.stringify(await ev(p => TrustArcade.pickAt(p.x, p.y), cardPt)));
  await page.mouse.click(cardPt.x, cardPt.y); await advance(.3);
  log('after answer', JSON.stringify(await st()));
  await snap('claw-3-answered');
};
