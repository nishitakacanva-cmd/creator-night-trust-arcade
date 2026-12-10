// Pavilions, physical-first: at each step click a marked prop (real mouse) when one is live; otherwise act on the coach
// panel (Next if enabled, else the first unselected option). Reports which steps were physical.
module.exports = async (h) => {
  const { ev, log, tick, snap, page } = h; const { go, advance } = require('./_lib.cjs')(h);
  await ev(() => TrustArcade.start({ sound: false, consent: false })); await tick(2);
  const clickProp = async (name) => {
    // Walk up to the prop like a visitor would (an unblocked spot ~1.4 m away with a clear line of sight), look at it, click it.
    const p0 = await ev(n => TrustArcade.propAt(null, n), name); if (!p0) return false;
    const ok = await ev(([n, w]) => {
      const me = TrustArcade.where(); let best = null;
      for (let k = 0; k < 16; k++) { const a = Math.atan2(me.x - w[0], me.z - w[2]) + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.39; for (const r of [1.3, 1.8, 2.4]) { const x = w[0] + Math.sin(a) * r, z = w[2] + Math.cos(a) * r; if (TrustArcade.blocked(x, z)) continue;
        TrustArcade.teleport(x, z, 0); TrustArcade.lookAt(w[0], w[1], w[2]); TrustArcade.tick(1, 1 / 30, false); const q = TrustArcade.propAt(null, n); if (!q || !q.on) continue; const pk = TrustArcade.pickAt(q.x, q.y); if (pk && !pk.tooFar && pk.name === n) { best = { x, z }; break; } } if (best) break; }
      if (!best) return false; TrustArcade.tick(2, 1 / 30, true); return true; }, [name, p0.w]);
    if (!ok) return false;
    const q = await ev(n => TrustArcade.propAt(null, n), name);
    await page.mouse.click(q.x, q.y); await advance(.25); return true;
  };
  const panelAct = id => ev(id => { const A = TrustActivities, st = A.state(id), k0 = A.stepKey(id); let k = A.pick(id, 'next'); if (k !== k0) return 'next'; const opts = A.defs[id].step(st, { c: null }); return 'opt'; }, id);
  for (const id of (process.env.NICHES || 'fashion,food,beauty,fitness,travel,education').split(',')) {
    await go(id); await advance(.5);
    const trail = []; let props = await ev(id => TrustActivities.props().filter(p => p.id === id && p.live), id);
    if (props.length && await clickProp(props[0].name)) trail.push('open:prop'); else { await ev(id => TrustActivities.open(id), id); trail.push('open:board'); }
    await advance(1.0);
    let last = '', same = 0;
    for (let n = 0; n < 22; n++) {
      const key = await ev(id => TrustActivities.stepKey(id), id); if (key === 'card') { trail.push('card'); break; }
      same = key === last ? same + 1 : 0; last = key;
      props = await ev(id => TrustActivities.props().filter(p => p.id === id && p.live), id);
      if (props.length && same < 4) { const pr = props[n % props.length]; const ok = await clickProp(pr.name); trail.push(key + (ok ? ':P' : ':P?')); }
      else {
        const r = await ev(id => { const A = TrustActivities, k0 = A.stepKey(id); const k1 = A.pick(id, 'next'); if (k1 !== k0) return 'next'; for (let i = 0; i < 6; i++) { const k2 = A.pick(id, i); if (k2 !== k0) return 'opt' + i; } return 'stuck'; }, id);
        trail.push(key + ':panel(' + r + ')');
      }
      await advance(key === 'tests' || key === 'load' || key === 'fail' ? 3.0 : .5);
    }
    const done = await ev(id => !!TrustArcade.S.stamps[id], id);
    const physical = trail.filter(t => t.endsWith(':P')).length;
    log(id, done ? 'DONE' : 'NOT DONE', '| physical steps', physical, '|', trail.join(' '));
    await snap('act-' + id); await ev(() => TrustActivities.close(true)); await advance(.2);
  }
};
