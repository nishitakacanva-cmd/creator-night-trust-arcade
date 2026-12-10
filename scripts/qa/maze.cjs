// Trust Maze with real input: click barrier signs (wrong first at fork 1), use the guide's labelled next action, walk through.
module.exports = async (h) => {
  const { ev, log, tick, snap, page } = h; const { go, advance } = require('./_lib.cjs')(h);
  await ev(() => TrustArcade.start({ sound: false, consent: false })); await tick(2);
  await ev(() => { TrustArcade.teleport(0, 25.2, 0); TrustArcade.tick(6, 1 / 30, true); });
  await snap('maze-0-entry');
  const M = () => ev(() => TrustArcade.maze());
  log('entry', JSON.stringify(await M()));
  for (const [i, id] of ['core1', 'core2', 'core3'].entries()) {
    const gt = await ev(id => { const g = { core1: 20.6, core2: 17.5, core3: 14.4 }[id]; return g; }, id);
    await ev(at => { TrustArcade.teleport(0, at + 2.4, 0); TrustArcade.tick(6, 1 / 30, true); }, gt);
    const m = await M(); log(id, 'guide visible', m.guide, '|', (m.guideText || '').replace(/\n/g, ' / ').slice(0, 120));
    const booms = await ev(id => TrustArcade._boomScreens(id), id);
    const wrong = booms.find(b => !b.good), right = booms.find(b => b.good);
    if (i === 0) { // wrong answer first, by clicking the barrier sign with the mouse
      log('  booms on screen', JSON.stringify(booms.map(b => ({ g: b.good, x: Math.round(b.x), y: Math.round(b.y) }))), 'pickWrong', JSON.stringify(await ev(p => TrustArcade.pickAt(p.x, p.y), wrong)), 'el', await ev(p => { const e = document.elementFromPoint(p.x, p.y); return e && (e.id || e.className || e.tagName); }, wrong));
      await page.mouse.click(wrong.x, wrong.y); await advance(.6);
      const mw = await M(); log('  wrong click → passed', mw.gates[id].passed, 'wrong', mw.gates[id].wrong, 'feedback', JSON.stringify(mw.feedback), 'blocking', JSON.stringify(mw.gates[id].booms));
      await snap('maze-1-wrong');
      await page.click('#mazeGuide .btn.pri'); await advance(.3);   // "Choose again"
    }
    const r2 = await ev(id => TrustArcade._boomScreens(id), id); const rr = r2.find(b => b.good);
    await page.mouse.click(rr.x, rr.y); await advance(1.4);
    const mc = await M(); log('  right click → passed', mc.gates[id].passed, 'booms', JSON.stringify(mc.gates[id].booms));
    if (i === 0) await snap('maze-2-open');
    await page.click('#mazeGuide .btn.pri'); for (let k = 0; k < 10; k++) await advance(.3);
    const pos = await ev(() => ({ x: +TrustArcade.S ? 0 : 0, p: TrustArcade.playerPos ? TrustArcade.playerPos() : null }));
    log('  after walk-through', JSON.stringify((await M()).walking), JSON.stringify(await ev(() => TrustArcade.where && TrustArcade.where())));
  }
  await ev(() => { TrustArcade.teleport(0, 9.5, 0); TrustArcade.tick(10, 1 / 30, true); });
  log('hub', JSON.stringify(await M()));
  await snap('maze-3-hub');
};
