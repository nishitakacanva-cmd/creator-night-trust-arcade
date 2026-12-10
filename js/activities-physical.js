/* Physical-first bindings for the six pavilions (v5).
   Each pavilion's own props perform the step options: the rail and fit-form test marks in Fashion, the cloches and
   flip cards in Food, the light rigs and diary in Beauty, the plate tree and bar in Fitness, the phone rig and rail
   stops in Travel, the evidence wall in Education. The coach panel keeps the decisions (what you would write or
   recommend) and explains the insight after the experience. Same option objects, same state, every input. */
(() => {
  const A = window.TrustActivities; if (!A) return; const D = A.defs;
  const glowDisc = (c, parent, color, r, x, y, z) => { const T = c.THREE, m = new T.Mesh(new T.CircleGeometry(r, 40), new T.MeshBasicMaterial({ color, transparent: true, opacity: .55, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); parent.add(m); return m; };
  const nextUnselected = (step) => (step.options || []).find(o => !o.selected && !o.disabled) || null;

  if (D.fashion) D.fashion.physical = function (c, P, bind) {
    const T = c.THREE;
    for (const [id, piece] of Object.entries(this.rail)) bind(piece, { rail: id }, { first: true, cue: { en: 'Rail', hi: 'रेल' } });
    // Inspection points on the dressed form: care label at the collar, the armhole seam, the hem lining.
    const pin = (k, x, y, z) => { const m = c.mesh(new T.SphereGeometry(.036, 14, 10), c.std('#fff0cf', { roughness: .4, emissive: '#ffb547', emissiveIntensity: .35 }), this.form, x, y, z); m.name = 'inspect_' + k; return m; };
    const spots = { label: pin('label', 0, 1.42, .235), seams: pin('seams', .265, 1.3, .05), lining: pin('lining', .1, .8, .245) };   // just outside the garment shell
    bind(spots.label, { inspect: 0 }, { cue: { en: 'Care label', hi: 'केयर लेबल' }, reach: 3.4 }); bind(spots.seams, { inspect: 1 }, { cue: { en: 'Seam', hi: 'सिलाई' }, reach: 3.4 }); bind(spots.lining, { inspect: 2 }, { cue: { en: 'Lining', hi: 'अस्तर' }, reach: 3.4 });
    // Reality tests: the runway mark (walk), a stool beside the form (sit), the camera flash (flash).
    const walk = new T.Group(); walk.position.set(0, .31, -2.6); this.g.add(walk); glowDisc(c, walk, '#7af0ff', .34, 0, .005, 0);
    const lbl = new c.CanvasScreen({ name: 'walk_mark', w: .5, h: .16, ppm: 500, interactive: false, draw: (x, W, H) => { x.fillStyle = '#7af0ff'; x.fillRect(0, 0, W, H); c.txt(x, 'WALK TEST', W / 2, H / 2 + 2, 44, { align: 'center', base: 'middle', w: 800, color: '#0e1a22' }); } }); lbl.mesh.rotation.x = -Math.PI / 2; lbl.mesh.position.set(0, .012, .44); walk.add(lbl.mesh);
    bind(walk, { tests: 0 }, { cue: { en: 'Runway', hi: 'रनवे' } });
    const stool = new T.Group(); stool.position.set(.72, .3, -1.05); this.g.add(stool);
    c.mesh(c.cylGeo(.17, .17, .05, 24), c.std('#c8a25e', { roughness: .35, metalness: .6 }), stool, 0, .47, 0); for (let k = 0; k < 3; k++) { const a = k * 2.094; c.mesh(c.cylGeo(.014, .014, .46, 8), c.std('#1b1622'), stool, Math.sin(a) * .11, .23, Math.cos(a) * .11); }
    bind(stool, { tests: 1 }, { cue: { en: 'Stool', hi: 'स्टूल' } });
    bind(this.camRig, { tests: 2 }, { cue: { en: 'Camera flash', hi: 'कैमरा फ़्लैश' } });
    const sync0 = this.sync; this.sync = function (st, api) { sync0.call(this, st, api); for (const m of Object.values(spots)) m.visible = st.i === 2; walk.visible = st.i === 4; stool.visible = true; };
  };

  if (D.food) D.food.physical = function (c, P, bind) {
    this.cloches.forEach((cl, k) => bind(cl, { taste: 'ABC'[k], prefer: k }, { first: k === 0, cue: { en: 'Dish ' + 'ABC'[k], hi: 'डिश ' + 'ABC'[k] }, reach: 3.2 }));
    this.flips.forEach((f, k) => bind(f.g, { reveal: k }, { cue: { en: 'Flip card', hi: 'कार्ड' }, reach: 4.2 }));
  };

  if (D.beauty) D.beauty.physical = function (c, P, bind) {
    // The three light rigs are switched by hand; find each rig by its lamp material.
    for (const k of ['ring', 'day', 'party']) {
      let lamp = null; this.g.traverse(o => { if (!lamp && o.isMesh && o.material === this.rigs[k]) lamp = o; });
      if (lamp) bind(lamp.parent && lamp.parent !== this.g ? lamp.parent : lamp, { ['shoot_' + k]: 0 }, { first: k === 'ring', cue: { en: k === 'ring' ? 'Ring light' : k === 'day' ? 'Daylight window' : 'Party light' } });
    }
    if (this.diary) bind(this.diary.mesh, { diary: nextUnselected }, { cue: { en: 'Use diary', hi: 'डायरी' }, reach: 3.2 });
  };

  if (D.fitness) D.fitness.physical = function (c, P, bind) {
    for (const [k, plate] of Object.entries(this.treePlates || {})) bind(plate, { load: k }, { cue: { en: 'Evidence plate', hi: 'सबूत प्लेट' }, reach: 4 });
    if (this.bar) bind(this.bar, { load: 'next' }, { cue: { en: 'Barbell', hi: 'बारबेल' }, reach: 4 });
  };

  if (D.travel) D.travel.physical = function (c, P, bind) {
    if (this.phone) bind(this.phone, { frame: 0, widen: 2 }, { first: true, cue: { en: 'Phone rig', hi: 'फ़ोन रिग' }, reach: 3.6 });
    // Rail stops either side of the phone: step left / step right.
    const T = c.THREE;
    [[-1, 0, -1.85], [1, 1, 1.62]].forEach(([s, idx, x]) => { const stop = new T.Group(); stop.position.set(x, 0, .45); this.g.add(stop); c.mesh(c.cylGeo(.05, .05, .9, 12), c.std('#c9a05a', { roughness: .3, metalness: .7 }), stop, 0, .45, 0); glowDisc(c, stop, '#7af0ff', .22, 0, .01, 0); bind(stop, { widen: idx }, { cue: { en: s < 0 ? 'Step left' : 'Step right', hi: s < 0 ? 'बाएँ' : 'दाएँ' } }); });
  };

  if (D.education) D.education.physical = function (c, P, bind) {
    if (this.cork) bind(this.cork.mesh, { read: 0 }, { first: true, cue: { en: 'Evidence wall', hi: 'सबूत दीवार' }, reach: 4.6, outline: false });
  };
})();
