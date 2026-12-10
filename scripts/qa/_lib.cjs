// Shared helpers for probe steps (the page runs in ?test=1 mode: frames advance only via tick()).
module.exports = (h) => {
  const { ev } = h;
  const go = async (id) => ev(async id => {
    const T = window.TrustArcade; const p = TrustArcadeBridge.jumpToZone(id);
    for (let i = 0; i < 40; i++) { T.tick(3, 1 / 30, false); await new Promise(r => setTimeout(r, 25)); }
    await p; T.tick(4); return T.S.zone;
  }, id);
  const advance = async (sec, step = 1 / 30) => ev(([sec, step]) => { const n = Math.round(sec / step); TrustArcade.tick(Math.max(1, n - 1), step, false); TrustArcade.tick(1, step, true); }, [sec, step]);
  return { go, advance };
};
