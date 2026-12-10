/* Fitness, travel and education activities (shared helpers live in activities-niches.js). */
(() => {
  const A = window.TrustActivities, X = window.__OTF_NICHE_HELPERS; if (!A || !X) return;
  const { H, makeCard, saveCardBtn } = X;
  const cardVisual = card => card ? (x, X0, Y, W, Hh) => { const k = Math.min(W / card.width, Hh / card.height); x.drawImage(card, X0 + (W - card.width * k) / 2, Y, card.width * k, card.height * k); } : null;

  /* =========================== FITNESS · Big Claim Energy =========================== */
  const CLAIMS = {
    small: { en: 'PowerShake helped my recovery feel quicker after leg day.', w: 7 },
    big: { en: 'PowerShake builds visible muscle in 7 days.', w: 25 },
    all: { en: 'PowerShake burns belly fat for everyone.', w: 40 },
  };
  const PLATES = { log: { en: 'My 6-week training log', w: 5, col: '#4f7cff' }, coach: { en: 'Coach-checked technique and diet notes', w: 10, col: '#43d39e' }, study: { en: 'Independent study summary on protein and recovery', w: 15, col: '#FCAF45' }, photo: { en: 'One before/after photo (different lighting)', w: 2, col: '#e1306c' } };
  const REWRITES = [['scoped', 'Over six weeks of logged training, I felt less sore after leg day while using PowerShake.', 'small'], ['general', 'Protein after training can support recovery; PowerShake is one convenient source.', 'small'], ['keep', 'Keep it big: “' + CLAIMS.big.en + '”', null]];
  const load = st => st.plates.reduce((a, k) => a + PLATES[k].w, 0);
  A.define('fitness', {
    kicker: { en: 'Fitness pavilion · claim scope', hi: 'फ़िटनेस पवेलियन · दावे का दायरा' },
    title: { en: 'Big Claim Energy', hi: 'बिग क्लेम एनर्जी' },
    pitch: { en: 'The Claim Press only lifts what its evidence can carry. Pick a claim for a (fictional) protein shake, load the evidence plates, and lift. If the claim is too heavy, rewrite it.', hi: 'क्लेम प्रेस उतना ही उठाता है जितना सबूत संभाल सके। एक (काल्पनिक) प्रोटीन शेक का दावा चुनें, सबूत की प्लेटें लगाएँ और उठाएँ। दावा भारी हो तो उसे दोबारा लिखें।' },
    verb: { en: 'Step up to the Claim Press', hi: 'क्लेम प्रेस पर आएँ' },
    view: { lx: -.9, lz: 1.6, look: [0, 1.3, -2.9] }, focus: [0, 1.3, -2.9],
    board: { lx: 2.95, lz: .1, ry: -.95, w: 2.05, h: 1.24, y: 1.62 },
    init: () => ({ i: 0, claim: null, plates: [], tries: 0, lift: null, revised: null, table: false, ok: false }),
    build(c, P) {
      const h = H(c), T = c.THREE, g = new T.Group(); g.name = 'claim_press'; P.group.add(g); this.g = g;
      const steel = c.std('#c9ccd4', { roughness: .25, metalness: .9 }), ink = c.std('#18141e', { roughness: .5 });
      const bar = new T.Group(); bar.userData.dynamic = true; bar.position.set(0, 1.28, -3.1); g.add(bar); this.bar = bar;
      const rod = h.cyl(bar, .016, .016, 2.1, 0, 0, 0, steel, 12); rod.rotation.z = Math.PI / 2;
      for (const s of [-1, 1]) { const col = h.cyl(bar, .03, .03, .06, s * .74, 0, 0, steel, 12); col.rotation.z = Math.PI / 2; }
      this.barPlates = []; ['log', 'coach', 'study', 'photo'].forEach((k, j) => { for (const s of [-1, 1]) { const r = .12 + PLATES[k].w * .012, pl = h.cyl(bar, r, r, .035, s * (.8 + j * .045), 0, 0, c.std(PLATES[k].col, { roughness: .45 }), 28); pl.rotation.z = Math.PI / 2; pl.visible = false; this.barPlates.push({ k, m: pl }); } });
      // Plate tree with labelled evidence plates.
      const tree = new T.Group(); tree.position.set(-2.1, 0, -2.4); g.add(tree); h.cyl(tree, .03, .03, 1.5, 0, .75, 0, ink, 10); h.cyl(tree, .3, .32, .05, 0, .025, 0, ink, 24);
      this.treePlates = {};
      Object.entries(PLATES).forEach(([k, p], j) => { const pin = h.cyl(tree, .012, .012, .22, 0, .35 + j * .3, .1, steel, 8); pin.rotation.x = Math.PI / 2; const r = .1 + p.w * .01, pl = h.cyl(tree, r, r, .03, 0, .35 + j * .3, .2, c.std(p.col, { roughness: .45 }), 24); pl.rotation.x = Math.PI / 2; this.treePlates[k] = pl;
        h.label(tree, p.w + ' · ' + p.en.split(' ').slice(0, 3).join(' '), .7, .1, .62, .35 + j * .3, .2, { k: .5 });
        c.setInteractable(pl, { cue: () => 'Load: ' + p.en, onClick: () => { if (A.current() !== 'fitness') A.open('fitness'); A.choose('fitness', 'load', k); }, reach: 4 }); });
      // Gauge: evidence load vs claim weight.
      this.gauge = new c.CanvasScreen({ name: 'claim_gauge', w: .5, h: 1.3, ppm: 360, interactive: false, draw: (x, W, Hh) => { const st = A.state('fitness'), need = st.claim ? CLAIMS[st.revised || st.claim].w : 0, ld = load(st), max = 42; x.fillStyle = '#16121d'; x.fillRect(0, 0, W, Hh); c.txt(x, 'EVIDENCE', W / 2, 34, 22, { align: 'center', w: 800, color: '#FCAF45' }); const top = 60, bh = Hh - 140; x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(W / 2 - 30, top, 60, bh); const fy = top + bh * (1 - Math.min(1, ld / max)); x.fillStyle = ld >= need && need ? '#43d39e' : '#4f7cff'; x.fillRect(W / 2 - 30, fy, 60, top + bh - fy); if (need) { const ny = top + bh * (1 - need / max); x.fillStyle = '#ff6b7f'; x.fillRect(W / 2 - 52, ny - 3, 104, 6); c.txt(x, 'CLAIM ' + need, W / 2, ny - 10, 18, { align: 'center', w: 800, color: '#ff9aa8' }); } c.txt(x, String(ld), W / 2, Hh - 40, 40, { align: 'center', w: 800, d: true }); } });
      this.gauge.mesh.position.set(1.75, 1.45, -2.9); this.gauge.mesh.rotation.y = -.35; g.add(this.gauge.mesh);
      // Seated tabletop equivalent: a balance on the lectern.
      const lec = new T.Group(); lec.position.set(-1.25, 0, -.55); g.add(lec); h.box(lec, .7, .95, .45, 0, .48, 0, ink);
      this.card = new c.CanvasScreen({ name: 'claim_card', w: .62, h: .38, ppm: 520, interactive: false, lit: true, draw: (x, W, Hh) => { const st = A.state('fitness'); x.fillStyle = '#fff8ee'; x.fillRect(0, 0, W, Hh); c.txt(x, st.revised ? 'REVISED CLAIM' : 'CLAIM', 20, 34, 20, { w: 800, color: st.revised ? '#1f8a5b' : '#b8324f' }); x.font = c.F(23, 700); x.fillStyle = '#20151d'; c.wrapLines(x, st.claim ? (st.revised ? (REWRITES.find(r => r[0] === st.rewrite) || [0, CLAIMS[st.claim].en])[1] : CLAIMS[st.claim].en) : 'Pick a claim to test.', W - 40).slice(0, 5).forEach((ln, j) => x.fillText(ln, 20, 70 + j * 30)); } });
      this.card.mesh.position.set(0, .98, .05); this.card.mesh.rotation.x = -Math.PI / 2 + .45; lec.add(this.card.mesh);
      const bal = new T.Group(); bal.position.set(.62, .96, 0); lec.add(bal); h.cyl(bal, .01, .01, .3, 0, .15, 0, steel, 8); const beam = new T.Group(); beam.userData.dynamic = true; beam.position.y = .3; bal.add(beam); h.box(beam, .5, .015, .015, 0, 0, 0, steel, .004);
      this.pans = [-1, 1].map(s => { const pn = new T.Group(); pn.position.set(s * .24, 0, 0); beam.add(pn); h.cyl(pn, .07, .07, .01, 0, -.12, 0, steel, 18); return pn; }); this.beam = beam;
    },
    sync(st) { this.gauge.invalidate(); this.card.invalidate(); for (const p of this.barPlates) p.m.visible = st.plates.includes(p.k); for (const [k, m] of Object.entries(this.treePlates)) m.visible = !st.plates.includes(k); },
    tick(dt, st) {
      const L0 = st.lift; let y = 1.28, shake = 0;
      if (L0) { L0.t += dt; const k = Math.min(1, L0.t / 2.2);
        if (L0.ok) y = 1.28 + .5 * Math.sin(Math.min(1, k * 1.4) * Math.PI / 2) * (k < .8 ? 1 : (1 - (k - .8) / .2) * .9 + .1);
        else { y = 1.28 + .07 * Math.sin(Math.min(1, k * 2) * Math.PI); shake = k < .6 ? Math.sin(L0.t * 60) * .01 : 0; if (k > .6 && !L0.clank) { L0.clank = true; this._c?.Sound?.play?.('clank'); } }
        if (k >= 1) { st.lift = null; A.refresh('fitness'); } }
      this.bar.position.y = y; this.bar.position.x = shake; this.bar.rotation.z = shake * 2;
      const need = st.claim ? CLAIMS[st.revised || st.claim].w : 0, ld = load(st), tilt = Math.max(-.3, Math.min(.3, (need - ld) * .012)); this.beam.rotation.z += (tilt - this.beam.rotation.z) * Math.min(1, dt * 3); this.pans.forEach(p => { p.rotation.z = -this.beam.rotation.z; });
    },
    step(st, api) {
      const c = api.c; this._c = c; const n = 5, pr = i => [i, n], go = i => s => { s.i = i; };
      const trainer = { label: { en: 'Ask the trainer', hi: 'ट्रेनर से पूछें' }, onPick: s => { const m = c.PEOPLE_BY.mentor_fitness; const tip = !s.claim ? 'Start with what you actually observed.' : load(s) < CLAIMS[s.revised || s.claim].w ? 'That claim weighs ' + CLAIMS[s.revised || s.claim].w + '. Either load more relevant evidence or shrink the claim.' : 'Looks liftable. Keep the wording as small as your evidence.'; if (m && m.ok) { m.say(tip, 6); m.once('talk'); } api.say(tip); } };
      if (st.i === 0) return { key: 'claim', progress: pr(0), title: { en: 'Pick the claim for your post', hi: 'पोस्ट के लिए दावा चुनें' }, body: { en: 'Each claim has a weight: how much evidence it needs before the press will lift it.', hi: 'हर दावे का वज़न है: प्रेस उठाने से पहले कितने सबूत चाहिए।' }, extra: [trainer, { label: { en: st.table ? 'Use the rack view' : 'Seated tabletop mode' }, onPick: s => { s.table = !s.table; } }],
        options: Object.entries(CLAIMS).map(([k, cl]) => ({ label: { en: cl.en }, sub: { en: 'Claim weight ' + cl.w }, selected: st.claim === k, onPick: s => { s.claim = k; s.revised = null; s.rewrite = null; s.i = 1; } })) };
      if (st.i === 1) { const ld = load(st);
        return { key: 'load', progress: pr(1), title: { en: 'Load the evidence plates', hi: 'सबूत की प्लेटें लगाएँ' }, body: { en: 'Evidence load ' + ld + ' · claim weight ' + CLAIMS[st.claim].w + '. Add what you really have.', hi: 'सबूत ' + ld + ' · दावे का वज़न ' + CLAIMS[st.claim].w + '। जो सच में है वही जोड़ें।' }, multi: true, back: { onPick: go(0) }, extra: [trainer],
          options: Object.entries(PLATES).map(([k, p]) => ({ id: k, label: { en: p.en }, sub: { en: '+' + p.w + (k === 'photo' ? ' · lighting and angle differ, so it carries little' : '') }, selected: st.plates.includes(k), onPick: s => { s.plates = s.plates.includes(k) ? s.plates.filter(x => x !== k) : [...s.plates, k]; c.Sound?.play?.('clank'); } })),
          next: { label: { en: 'Lift', hi: 'उठाएँ' }, enabled: st.plates.length > 0, onPick: s => { const ok = load(s) >= CLAIMS[s.revised || s.claim].w; s.tries++; s.lift = { t: 0, ok }; s.ok = ok; s.i = ok ? 4 : 2; if (ok) finishFitness(c, s); } } }; }
      if (st.i === 2) return { key: 'fail', progress: pr(2), title: { en: 'The claim is heavier than the evidence', hi: 'दावा सबूत से भारी है' }, body: { en: 'The press strained and dropped back. “' + CLAIMS[st.claim].en + '” needs ' + CLAIMS[st.claim].w + '; your evidence carries ' + load(st) + '. Unsupported claims fail in public, too.', hi: 'प्रेस नहीं उठा। दावे को ' + CLAIMS[st.claim].w + ' चाहिए; आपके सबूत ' + load(st) + ' उठाते हैं।' }, extra: [trainer, { label: { en: 'Reset the bar' }, onPick: s => { s.plates = []; s.i = 1; } }],
        options: [{ label: { en: 'Rewrite the claim to fit the evidence' }, kind: 'pri', onPick: go(3) }, { label: { en: 'Go back and add plates' }, onPick: go(1) }] };
      if (st.i === 3) return { key: 'rewrite', progress: pr(3), title: { en: 'Rewrite the claim', hi: 'दावा दोबारा लिखें' }, body: { en: 'Smaller, specific wording is lighter. Pick the version your plates can carry.', hi: 'छोटा, सटीक दावा हल्का होता है। वह चुनें जिसे आपकी प्लेटें उठा सकें।' }, back: { onPick: go(2) },
        options: REWRITES.map(([k, t, w]) => ({ label: { en: t }, sub: { en: w ? 'Claim weight ' + CLAIMS[w].w : 'Claim weight ' + CLAIMS.big.w }, selected: st.rewrite === k, onPick: s => { s.rewrite = k; if (!w) { s.lift = { t: 0, ok: false }; s.tries++; return; } s.revised = w; const ok = load(s) >= CLAIMS[w].w; s.lift = { t: 0, ok }; s.tries++; s.ok = ok; if (ok) { s.i = 4; finishFitness(c, s); } } })),
        status: st.rewrite === 'keep' ? { en: 'Same weight, same evidence: the bar drops again.' } : st.rewrite && !st.ok ? { en: 'Still too heavy: load the plates you have, then lift.' } : null, tone: 'warn' };
      const card = A.defs.fitness._card;
      return { key: 'card', progress: [n, n], title: { en: 'Lifted. Your claim card', hi: 'उठ गया। आपका क्लेम कार्ड' }, body: { en: st.revised ? 'Original claim versus the revision your evidence can carry.' : 'Your evidence carried the claim as written. Keep the wording this small when you post.' },
        visual: cardVisual(card), visH: 640, extra: [trainer, ...(card ? [saveCardBtn(c, card, 'creator-night-claim-card.png')] : [])],
        options: [{ label: { en: 'Test another claim', hi: 'दूसरा दावा जाँचें' }, onPick: s => { Object.assign(s, { i: 0, claim: null, plates: [], tries: 0, lift: null, revised: null, rewrite: null, ok: false }); } }] };
    },
  });
  function finishFitness(c, st) {
    const orig = CLAIMS[st.claim].en, rev = st.revised ? (REWRITES.find(r => r[0] === st.rewrite) || [0, orig])[1] : orig;
    const card = makeCard(c, { kicker: 'Fitness · Claim card', title: st.revised ? 'Claim resized to fit' : 'Claim lifted as written', tone: 'pos',
      rows: [['Original claim', orig + ' (weight ' + CLAIMS[st.claim].w + ')'], ['Evidence loaded', st.plates.map(k => PLATES[k].en + ' +' + PLATES[k].w).join(' · ') + ' = ' + load(st)], ['Revised claim', rev], ['Lift attempts', String(st.tries)]],
      verdict: st.revised ? 'Smaller claim, solid lift' : 'Claim matches evidence', verdictSub: 'PowerShake is fictional · weights are a teaching device, not a score' });
    A.defs.fitness._card = card;
    A.complete('fitness', { title: 'Claim card · PowerShake', summary: 'Big Claim Energy: “' + orig + '” ' + (st.revised ? 'was too heavy for the evidence; revised to “' + rev + '”.' : 'was supported by the evidence loaded.'), verdict: 'pos', revised: !!st.revised, lines: [orig, rev] });
  }

  /* =========================== TRAVEL · POV: You Booked the Reel =========================== */
  const PERSONAS = { toddler: { en: 'Family with a toddler' }, wheel: { en: 'Wheelchair user' }, budget: { en: 'Budget backpacker' }, honey: { en: 'Honeymooners' } };
  const RECS = [['now', 'Book now — it looks perfect'], ['after', 'Book after the renovation ends'], ['queue', 'Book, but plan around the pool queue'], ['skip', 'Skip it — pool access is members only']];
  const recWhy = (p, r) => r === 'now' ? 'The reel hid the scaffolding, the queue and the members-only rule. “Perfect” is the crop talking.' : ({ toddler: { after: 'Building work and a toddler is a tough mix: waiting is fair.', queue: 'A 40-minute queue with a toddler is hard; say so if you recommend it.', skip: 'If the pool was the reason to go, skipping is honest.' }, wheel: { after: 'The renovation blocks the step-free path near the pool: waiting is the safe call.', queue: 'Check that the queue route is step-free before recommending it.', skip: 'Members-only access plus works on the path: an honest skip.' }, budget: { after: 'Waiting until the works end may also bring prices down.', queue: 'Fine if you plan the day around the queue.', skip: 'If the pool is paywalled, the price no longer matches the reel.' }, honey: { after: 'Scaffolding outside the room window is worth waiting out.', queue: 'Plan early swims to dodge the queue.', skip: 'If the pool is the point, the members-only rule changes the trip.' } }[p] || {})[r] || 'A recommendation that names the conditions helps your followers.';
  A.define('travel', {
    kicker: { en: 'Travel pavilion · what the crop leaves out', hi: 'ट्रैवल पवेलियन · क्रॉप में क्या छूटा' },
    title: { en: 'POV: You Booked the Reel', hi: 'POV: आपने रील बुक कर ली' },
    pitch: { en: 'Frame the dream resort shot through the phone rig, then step sideways and widen the frame. Decide what you would tell a real follower before they book.', hi: 'फ़ोन रिग से सपनों जैसा रिज़ॉर्ट शॉट लें, फिर बगल में हटें और फ़्रेम चौड़ा करें। तय करें कि बुकिंग से पहले असली फ़ॉलोअर को क्या बताएँगे।' },
    verb: { en: 'Pick up the phone rig', hi: 'फ़ोन रिग उठाएँ' },
    view: { lx: -.2, lz: 3.4, look: [0, 1.5, -3.5] }, focus: [0, 1.6, -3.6],
    board: { lx: 2.95, lz: 1.3, ry: -1.1, w: 2.05, h: 1.24, y: 1.62 },
    init: () => ({ i: 0, shots: {}, moves: [], persona: null, rec: null, cam: { x: -1.25, fov: 16 } }),
    build(c, P) {
      const h = H(c), T = c.THREE, g = new T.Group(); g.name = 'pov_reel'; P.group.add(g); this.g = g;
      const ink = c.std('#18141e', { roughness: .5 }), alu = c.MAT.alu;
      const tex = new T.TextureLoader().load('assets/gemini/travel_full_context.webp'); tex.colorSpace = T.SRGBColorSpace;
      c.mesh(new T.PlaneGeometry(6.4, 3.57), new T.MeshBasicMaterial({ map: tex, toneMapped: false }), g, 0, 1.95, -5.7);
      // 3D set pieces in front of the photo: loungers on the left, a members-only rope and a pool queue on the right.
      const wood = c.std('#a8673e', { roughness: .7 }), cushion = c.std('#e0895a', { roughness: .85 });
      for (const [x, z] of [[-2.1, -4.3], [-1.4, -4.1]]) { const l = new T.Group(); l.position.set(x, 0, z); l.rotation.y = .5; g.add(l); h.box(l, .55, .08, 1.5, 0, .32, 0, wood); h.box(l, .5, .06, 1.2, 0, .39, .1, cushion); const back = h.box(l, .5, .06, .55, 0, .58, -.62, cushion); back.rotation.x = -.9; }
      const rope = new T.Group(); rope.position.set(1.4, 0, -3.9); g.add(rope);
      for (const x of [-.6, .6]) { h.cyl(rope, .03, .03, .95, x, .48, 0, alu, 10); c.mesh(new T.SphereGeometry(.045, 12, 8), alu, rope, x, .97, 0); }
      const cord = h.cyl(rope, .015, .015, 1.2, 0, .88, 0, c.std('#8b1d3a', { roughness: .6 }), 8); cord.rotation.z = Math.PI / 2;
      h.label(rope, 'POOL · MEMBERS ONLY', .9, .22, 0, 1.25, .02, { k: .4, bg: '#f4efe6', color: '#5a1b2c' });
      const queue = new T.Group(); queue.position.set(2.2, 0, -3.1); g.add(queue);
      const sil = h.tex(128, 256, (x, W, Hh) => { x.fillStyle = '#2a2433'; x.beginPath(); x.arc(W / 2, 40, 28, 0, 7); x.fill(); x.beginPath(); x.moveTo(W / 2 - 40, 80); x.lineTo(W / 2 + 40, 80); x.lineTo(W / 2 + 30, 250); x.lineTo(W / 2 - 30, 250); x.closePath(); x.fill(); });
      for (let k = 0; k < 4; k++) { const p = c.mesh(new T.PlaneGeometry(.5, 1.6 - (k % 2) * .12), new T.MeshStandardMaterial({ map: sil, transparent: true, alphaTest: .4, roughness: .9 }), queue, k * .12, .8 - (k % 2) * .06, k * .45); p.rotation.y = -.4; }
      h.label(queue, 'POOL QUEUE · ~40 MIN', .95, .2, -.2, 1.95, -.2, { k: .42, bg: '#ffd84a', color: '#1e1a12' });
      h.label(g, 'RENOVATION · WORK ZONE', 1.2, .22, 1.55, 2.95, -5.62, { k: .42, bg: '#ff8a1f', color: '#1e1208' });
      // Phone rig on a rail in front of the portal; its camera renders the “phone view”.
      const rail = h.box(g, 3.3, .035, .12, 0, .14, .45, alu); rail.raycast = () => {};
      const phone = new T.Group(); phone.userData.dynamic = true; phone.position.set(-1.25, 0, .45); g.add(phone); this.phone = phone;
      h.box(phone, .3, .06, .2, 0, .17, 0, ink); h.cyl(phone, .025, .025, 1.1, 0, .75, 0, alu, 8);
      h.box(phone, .5, .92, .05, 0, 1.68, 0, ink, .06); this.phoneScr = c.mesh(c.boxGeo(.44, .84, .01), new T.MeshBasicMaterial({ color: '#0b0910' }), phone, 0, 1.68, -.03); this.phoneScr.rotation.y = Math.PI;
      this.lens = new T.PerspectiveCamera(16, 1, .05, 40);
    },
    sync(st) {},
    tick(dt, st) { this.phone.position.x += (st.cam.x - this.phone.position.x) * Math.min(1, dt * 3); },
    capture(c, st, key) {
      const P = c.REFS.pav.travel, ph = this.phone; ph.position.x = st.cam.x; ph.updateMatrixWorld(true);
      const eye = P.group.localToWorld(new c.THREE.Vector3(st.cam.x, 1.68, .3)), look = P.group.localToWorld(new c.THREE.Vector3(st.cam.x * .35 + (st.cam.fov < 30 ? -1.55 : 0), 1.55, -5.7));
      this.lens.fov = st.cam.fov; this.lens.position.copy(eye); this.lens.lookAt(look); this.lens.updateProjectionMatrix();
      try { (this._shots = this._shots || {})[key] = c.captureCamera(this.lens, 480); } catch (e) { /* capture unavailable */ }
      st.shots[key] = true; c.Sound?.play?.('shutter');
      const im = this._shots && this._shots[key]; if (im) { const t = new c.THREE.CanvasTexture(im); t.colorSpace = c.THREE.SRGBColorSpace; this.phoneScr.material.map = t; this.phoneScr.material.color.set('#ffffff'); this.phoneScr.material.needsUpdate = true; }
    },
    step(st, api) {
      const c = api.c, n = 5, pr = i => [i, n], go = i => s => { s.i = i; }, self = this;
      const view = key => (x, X0, Y, W, Hh) => { x.fillStyle = '#0d0a12'; x.fillRect(X0, Y, W, Hh); const im = self._shots && self._shots[key]; if (im) { const s = Math.min(W / im.width, Hh / im.height) * .96; x.drawImage(im, X0 + (W - im.width * s) / 2, Y + (Hh - im.height * s) / 2, im.width * s, im.height * s); } c.txt(x, key === 'dream' ? 'THE DREAM CROP' : 'THE WIDER FRAME', X0 + 18, Y + 30, 18, { w: 800, color: '#FCAF45' }); };
      if (st.i === 0) return { key: 'frame', progress: pr(0), title: { en: 'Frame the dream shot', hi: 'सपनों जैसा शॉट फ़्रेम करें' }, body: { en: 'Tight on the pool and palms, golden light. This is the reel your followers will see.', hi: 'पूल और पेड़ों पर टाइट, सुनहरी रोशनी। यही रील फ़ॉलोअर्स देखेंगे।' }, visual: st.shots.dream ? view('dream') : null,
        options: [{ label: { en: st.shots.dream ? '✓ Dream crop shot' : 'Shoot the dream crop' }, selected: !!st.shots.dream, onPick: s => { s.cam = { x: -1.25, fov: 16 }; self.capture(c, s, 'dream'); } }], next: { label: { en: 'Step out of the crop', hi: 'क्रॉप से बाहर आएँ' }, enabled: !!st.shots.dream, onPick: go(1) } };
      if (st.i === 1) { const found = { left: 'Loungers and the sea view are real', right: 'A 40-minute pool queue and a members-only rope', wide: 'Scaffolding and vans: the building is under renovation' };
        return { key: 'widen', progress: pr(1), title: { en: 'Step sideways and widen the frame', hi: 'बगल में हटें और फ़्रेम चौड़ा करें' }, body: { en: 'Move the phone rig along the rail. What was outside the crop?', hi: 'फ़ोन रिग को रेल पर खिसकाएँ। क्रॉप के बाहर क्या था?' }, multi: true, visual: view(st.shots.wide ? 'wide' : 'dream'), back: { onPick: go(0) },
          options: [['left', 'Step left', { x: -1.45, fov: 34 }], ['right', 'Step right', { x: 1.3, fov: 34 }], ['wide', 'Widen the frame', { x: 0, fov: 58 }]].map(([k, l, cam]) => ({ label: { en: l }, sub: st.moves.includes(k) ? { en: found[k] } : null, selected: st.moves.includes(k), onPick: s => { if (!s.moves.includes(k)) s.moves.push(k); s.cam = cam; self.capture(c, s, k === 'wide' ? 'wide' : k); if (k === 'wide') s.shots.wide = true; } })),
          next: { label: { en: 'Who is this for?', hi: 'यह किसके लिए है?' }, enabled: st.moves.includes('wide') && st.moves.length >= 2, onPick: go(2) } }; }
      if (st.i === 2) return { key: 'persona', progress: pr(2), title: { en: 'Pick a real follower', hi: 'एक असली फ़ॉलोअर चुनें' }, body: { en: 'Recommendations depend on who is booking.', hi: 'सलाह इस पर निर्भर है कि बुक कौन कर रहा है।' }, back: { onPick: go(1) },
        options: Object.entries(PERSONAS).map(([k, p]) => ({ label: p, selected: st.persona === k, onPick: s => { s.persona = k; s.i = 3; } })) };
      if (st.i === 3) return { key: 'recommend', progress: pr(3), title: { en: 'What do you tell them?', hi: 'आप उन्हें क्या बताएँगे?' }, body: { en: 'For: ' + PERSONAS[st.persona].en + '. You know about the renovation, the queue and the members-only pool.', hi: 'किसके लिए: ' + PERSONAS[st.persona].en + '। आपको रेनोवेशन, क़तार और मेंबर्स-ओनली पूल के बारे में पता है।' }, visual: view('wide'), back: { onPick: go(2) },
        options: RECS.map(([k, t]) => ({ label: { en: t }, selected: st.rec === k, onPick: s => { s.rec = k; if (k !== 'now') { s.i = 4; finishTravel(c, s, self); } } })),
        status: st.rec ? { en: recWhy(st.persona, st.rec) } : null, tone: st.rec === 'now' ? 'warn' : 'ok' };
      const card = A.defs.travel._card;
      return { key: 'card', progress: [n, n], title: { en: 'Your POV card', hi: 'आपका POV कार्ड' }, body: { en: recWhy(st.persona, st.rec) }, visual: cardVisual(card), visH: 640,
        options: [{ label: { en: 'Advise a different follower', hi: 'दूसरे फ़ॉलोअर को सलाह दें' }, onPick: s => { s.i = 2; s.rec = null; } }], extra: card ? [saveCardBtn(c, card, 'creator-night-pov-card.png')] : null };
    },
  });
  function finishTravel(c, st, def) {
    const pair = document.createElement('canvas'); pair.width = 960; pair.height = 480; const x = pair.getContext('2d'), sh = def._shots || {};
    [['dream', 'Reel crop'], ['wide', 'Wider frame']].forEach(([k, t], j) => { if (sh[k]) x.drawImage(sh[k], j * 480, 0, 480, 480); x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(j * 480, 430, 480, 50); c.txt(x, t, j * 480 + 240, 464, 26, { align: 'center', w: 700 }); });
    const card = makeCard(c, { kicker: 'Travel · POV card', title: 'The reel vs the resort', image: pair, tone: st.rec === 'skip' ? 'neg' : 'pos',
      rows: [['Outside the crop', 'Renovation scaffolding · ~40 min pool queue · members-only pool'], ['Follower', PERSONAS[st.persona].en], ['Recommendation', RECS.find(r => r[0] === st.rec)[1]], ['Why', recWhy(st.persona, st.rec)]],
      verdict: RECS.find(r => r[0] === st.rec)[1], verdictSub: 'Resort and conditions are fictional' });
    A.defs.travel._card = card;
    A.complete('travel', { title: 'POV card', summary: 'POV You Booked the Reel: widened the crop (renovation, queue, members-only pool) and advised a ' + PERSONAS[st.persona].en.toLowerCase() + ': “' + RECS.find(r => r[0] === st.rec)[1] + '”.', verdict: st.rec, revised: true, lines: st.moves });
  }

  /* =========================== EDUCATION · The Receipt Room =========================== */
  const CARDS = [
    { id: 'A', kind: 'Sponsored post', text: '“Got hired in 3 months after DataSprint!” — creator, paid partnership', origin: 'A' },
    { id: 'B', kind: 'Repost', text: '“3 months to a job!!” — fan page', origin: 'A' },
    { id: 'C', kind: 'Repost', text: '“This course = guaranteed job” — meme page', origin: 'A' },
    { id: 'D', kind: 'News blurb', text: 'Blog story quoting the creator’s video', origin: 'A' },
    { id: 'E', kind: 'Alumni forum', text: 'Mixed experiences; some found roles in 6–9 months', origin: 'E' },
    { id: 'F', kind: 'Placement report', text: '2025 cohort · 41% answered · self-reported outcomes', origin: 'F' },
  ];
  const ADVISER = [['survey', 'What share of the cohort answered the placement survey?', '41% answered, and outcomes are self-reported. That is a starting point, not a guarantee.'], ['paid', 'Who paid the creator?', 'The course’s partner agency. The post is a paid partnership.'], ['alumni', 'Can I talk to alumni who are not featured?', 'Yes: the forum has unfiltered threads, and you can ask for alumni contacts.'], ['guarantee', 'Is a job guaranteed?', 'No. The report shows a range of outcomes and timelines.']];
  const POS = { A: [.18, .28], B: [.44, .2], C: [.7, .26], D: [.32, .62], E: [.62, .66], F: [.86, .6] };
  A.define('education', {
    kicker: { en: 'Education pavilion · collab review studio', hi: 'एजुकेशन पवेलियन · कोलैब रिव्यू स्टूडियो' },
    title: { en: 'The Receipt Room', hi: 'द रसीद रूम' },
    pitch: { en: 'Six posts say a (fictional) bootcamp gets you hired. Trace each one back to where it came from on the evidence board, count the real sources, and ask the adviser before you decide.', hi: 'छह पोस्ट कहती हैं कि एक (काल्पनिक) बूटकैंप से नौकरी मिलती है। एविडेंस बोर्ड पर हर पोस्ट का स्रोत खोजें, असली स्रोत गिनें और फ़ैसले से पहले सलाहकार से पूछें।' },
    verb: { en: 'Open the evidence board', hi: 'एविडेंस बोर्ड खोलें' },
    fine: { en: 'Course, creators, posts and figures are fictional simulation content. Brand stalls elsewhere are student concepts, not partnerships.', hi: 'कोर्स, क्रिएटर, पोस्ट और आँकड़े काल्पनिक हैं।' },
    view: { lx: -.3, lz: 1.5, look: [.4, 1.7, -4.3] }, focus: [.4, 1.7, -4.3],
    board: { lx: 2.6, lz: 1.6, ry: -1.15, w: 2.05, h: 1.24, y: 1.62 },
    init: () => ({ i: 0, traced: {}, q: 0, count: null, indep: null, asked: [], decision: null }),
    build(c, P) {
      const h = H(c), T = c.THREE, g = new T.Group(); g.name = 'receipt_room'; P.group.add(g); this.g = g;
      const wood = c.std('#6b4a33', { roughness: .7 }), cork = c.std('#b98a5c', { roughness: .95 });
      const brd = new T.Group(); brd.position.set(.4, 0, -4.35); g.add(brd);
      h.box(brd, 3.1, 1.9, .06, 0, 1.75, -.03, wood); for (const x of [-1.45, 1.45]) h.box(brd, .08, 1.0, .08, x, .5, -.03, wood);
      this.cork = new c.CanvasScreen({ name: 'evidence_board', w: 2.96, h: 1.78, ppm: 300, interactive: false, lit: true, draw: (x, W, Hh) => drawCork(c, x, W, Hh, A.state('education')) });
      this.cork.mesh.position.set(0, 1.75, .005); brd.add(this.cork.mesh);
      for (const [k, [px, py]] of Object.entries(POS)) { const pin = c.mesh(new T.SphereGeometry(.022, 10, 8), c.std(k === 'E' ? '#43d39e' : k === 'F' ? '#4f7cff' : '#e1306c', { roughness: .4 }), brd, (px - .5) * 2.96, 1.75 + (.5 - py) * 1.78 + .14, .03); pin.raycast = () => {}; }
      // Newsroom laptop on the desk.
      const lap = new T.Group(); lap.position.set(-1.0, .87, -1.55); lap.rotation.y = .3; g.add(lap); h.box(lap, .36, .015, .25, 0, .008, 0, c.std('#2b2833', { metalness: .6, roughness: .3 }));
      const scr = new c.CanvasScreen({ name: 'newsroom_laptop', w: .34, h: .22, ppm: 600, interactive: false, draw: (x, W, Hh) => { x.fillStyle = '#101826'; x.fillRect(0, 0, W, Hh); c.txt(x, 'CREATOR NEWSROOM', 14, 26, 15, { w: 800, color: '#7fb3ff' }); ['Collab brief · DataSprint', 'Claim: “hired in 3 months”', 'Status: checking sources'].forEach((t, j) => c.txt(x, t, 14, 56 + j * 24, 13, { color: '#dfe7f5' })); } });
      scr.mesh.position.set(0, .12, -.12); scr.mesh.rotation.x = -.25; lap.add(scr.mesh);
    },
    sync(st) { this.cork.invalidate(); },
    step(st, api) {
      const c = api.c, n = 5, pr = i => [i, n], go = i => s => { s.i = i; }, vis = (x, X0, Y, W, Hh) => drawCork(c, x, W, Hh, st, X0, Y);
      if (st.i === 0) return { key: 'read', progress: pr(0), title: { en: 'Read the board', hi: 'बोर्ड पढ़ें' }, body: { en: 'Six posts about the DataSprint bootcamp. They feel like six endorsements.', hi: 'DataSprint बूटकैंप पर छह पोस्ट। ये छह अलग-अलग तारीफ़ें लगती हैं।' }, visual: vis, visAlt: 'Evidence board with six pinned posts',
        options: [{ label: { en: 'Start tracing sources' }, kind: 'pri', onPick: go(1) }] };
      if (st.i === 1) { const todo = ['B', 'C', 'D'].find(k => !st.traced[k]); const card = CARDS.find(x => x.id === todo);
        if (!todo) return { key: 'traced', progress: pr(1), title: { en: 'Every repost leads back to one video', hi: 'हर रीपोस्ट एक ही वीडियो तक जाती है' }, body: { en: 'B, C and D all repeat the sponsored creator post A.', hi: 'B, C और D तीनों स्पॉन्सर्ड पोस्ट A को दोहराते हैं।' }, visual: vis, next: { label: { en: 'Count the sources' }, onPick: go(2) } };
        return { key: 'trace', progress: pr(1), title: { en: 'Where does card ' + todo + ' come from?', hi: 'कार्ड ' + todo + ' कहाँ से आया?' }, body: { en: card.kind + ': ' + card.text, hi: card.kind + ': ' + card.text }, visual: vis,
          options: ['A', 'E', 'F', 'own'].map(o => ({ label: { en: o === 'own' ? 'Its own reporting' : 'Card ' + o + ' · ' + CARDS.find(x => x.id === o).kind }, onPick: s => { if (o === card.origin) { s.traced[todo] = o; s.miss = null; c.Sound?.play?.('stamp'); } else s.miss = todo + '→' + o; } })),
          status: st.miss && st.miss.startsWith(todo) ? { en: 'Look at the wording and the date: it repeats an earlier post rather than adding new evidence.' } : null, tone: 'warn' }; }
      if (st.i === 2) return { key: 'count', progress: pr(2), title: st.q === 0 ? { en: 'Six posts. How many separate origins?' } : { en: 'Which origin is independent of the course and its paid promoters?' }, body: { en: 'Reposts amplify; they do not add evidence.' }, visual: vis, back: { onPick: go(1) },
        options: st.q === 0 ? ['6', '3', '1'].map(v => ({ label: { en: v + ' origin' + (v === '1' ? '' : 's') }, selected: st.count === v, onPick: s => { s.count = v; if (v === '3') s.q = 1; } })) : ['A', 'E', 'F'].map(v => ({ label: { en: 'Card ' + v + ' · ' + CARDS.find(x => x.id === v).kind }, selected: st.indep === v, onPick: s => { s.indep = v; if (v === 'E') s.i = 3; } })),
        status: st.q === 0 && st.count && st.count !== '3' ? { en: 'Count the pins with nothing feeding into them: A, E and F.' } : st.q === 1 && st.indep && st.indep !== 'E' ? { en: st.indep === 'A' ? 'A is a paid partnership.' : 'F is published by the course itself: traceable, but not independent.' } : null, tone: 'warn' };
      if (st.i === 3) return { key: 'adviser', progress: pr(3), title: { en: 'Ask the adviser two questions', hi: 'सलाहकार से दो सवाल पूछें' }, body: { en: 'Arjun answers from the course documents.', hi: 'अर्जुन कोर्स के दस्तावेज़ों से जवाब देंगे।' }, multi: true, back: { onPick: go(2) },
        options: ADVISER.map(([k, q, a]) => ({ label: { en: q }, sub: st.asked.includes(k) ? { en: a } : null, selected: st.asked.includes(k), onPick: s => { if (!s.asked.includes(k)) s.asked.push(k); const m = c.PEOPLE_BY.mentor_education; if (m && m.ok) { m.say(a, 7); m.once('talk'); } } })),
        next: { label: { en: 'Make your decision' }, enabled: st.asked.length >= 2, onPick: go(4) } };
      if (st.i === 4) return { key: 'decide', progress: pr(4), title: { en: 'What will you do?', hi: 'आप क्या करेंगे?' }, body: { en: 'Any of these can be right for someone. What matters is that you know what the evidence is.', hi: 'इनमें से कोई भी किसी के लिए सही हो सकता है। ज़रूरी है कि आप सबूत जानें।' }, back: { onPick: go(3) },
        options: [['enrol', 'Enrol now, knowing the evidence is thin'], ['report', 'Ask for the full placement report first'], ['compare', 'Compare with another course and talk to alumni']].map(([k, t]) => ({ label: { en: t }, selected: st.decision === k, onPick: s => { s.decision = k; s.i = 5; finishEducation(c, s); } })) };
      const card = A.defs.education._card;
      return { key: 'card', progress: [n, n], title: { en: 'Your evidence map', hi: 'आपका एविडेंस मैप' }, body: { en: 'Six posts, three origins, one independent voice. Saved to your passport.' }, visual: cardVisual(card), visH: 640,
        options: [{ label: { en: 'Trace again', hi: 'फिर से खोजें' }, onPick: s => { Object.assign(s, { i: 0, traced: {}, q: 0, count: null, indep: null, asked: [], decision: null, miss: null }); } }], extra: card ? [saveCardBtn(c, card, 'creator-night-evidence-map.png')] : null };
    },
  });
  const CORK = new Image(); CORK.src = 'assets/visual-pack/cork_albedo.webp'; CORK.onload = () => { try { A.defs.education?.cork?.invalidate(); } catch (e) { /* ignore */ } };   // visual pack 26
  function drawCork(c, x, W, Hh, st, X0 = 0, Y0 = 0) {
    x.save(); x.translate(X0, Y0); x.fillStyle = '#c4945f'; x.fillRect(0, 0, W, Hh);
    if (CORK.complete && CORK.naturalWidth) { const pat = x.createPattern(CORK, 'repeat'); if (pat) { x.fillStyle = pat; x.fillRect(0, 0, W, Hh); x.fillStyle = 'rgba(70,40,20,.12)'; x.fillRect(0, 0, W, Hh); } } else for (let k = 0; k < 220; k++) { x.fillStyle = 'rgba(90,55,25,' + (.05 + (k % 5) * .02) + ')'; x.fillRect((k * 97) % W, (k * 53) % Hh, 3, 3); }
    x.lineWidth = Math.max(2, W * .004); x.strokeStyle = '#d62d4f';
    for (const [k, o] of Object.entries(st.traced)) { const [ax, ay] = POS[k], [bx, by] = POS[o]; x.beginPath(); x.moveTo(ax * W, ay * Hh); x.quadraticCurveTo((ax + bx) / 2 * W, Math.max(ay, by) * Hh + Hh * .08, bx * W, by * Hh); x.stroke(); }
    const cw = W * .2, ch = Hh * .26;
    for (const cd of CARDS) { const [px, py] = POS[cd.id], cx = px * W - cw / 2, cy = py * Hh - ch / 2, origin = cd.origin === cd.id;
      x.fillStyle = cd.id === 'E' ? '#eafff4' : cd.id === 'F' ? '#eaf0ff' : '#fffaf0'; x.fillRect(cx, cy, cw, ch); x.fillStyle = 'rgba(0,0,0,.15)'; x.fillRect(cx + 4, cy + ch, cw, 4);
      c.txt(x, cd.id + ' · ' + cd.kind.toUpperCase(), cx + 10, cy + ch * .2, ch * .12, { w: 800, color: cd.id === 'A' ? '#b8324f' : cd.id === 'E' ? '#1f8a5b' : cd.id === 'F' ? '#2f56c9' : '#6a5a4a', maxW: cw - 20 });
      x.font = c.F(ch * .105, 600); x.fillStyle = '#2a2016'; c.wrapLines(x, cd.text, cw - 20).slice(0, 4).forEach((ln, j) => x.fillText(ln, cx + 10, cy + ch * (.4 + j * .15)));
      if (origin) { x.fillStyle = '#1f8a5b'; c.txt(x, 'ORIGIN', cx + cw - 10, cy + ch - 10, ch * .1, { align: 'right', w: 800, color: '#1f8a5b' }); } }
    c.txt(x, 'DATASPRINT BOOTCAMP · FICTIONAL', W - 14, Hh - 12, Hh * .035, { align: 'right', w: 800, color: 'rgba(40,20,10,.6)' });
    x.restore();
  }
  function finishEducation(c, st) {
    const map = document.createElement('canvas'); map.width = 900; map.height = 540; drawCork(c, map.getContext('2d'), 900, 540, st);
    const dec = { enrol: 'Enrol now, knowing the evidence is thin', report: 'Ask for the full placement report first', compare: 'Compare with another course and talk to alumni' }[st.decision];
    const card = makeCard(c, { kicker: 'Education · Evidence map', title: '6 posts → 3 origins', image: map, tone: st.decision === 'enrol' ? 'unsure' : 'pos',
      rows: [['Reposts traced', 'B, C and D all lead back to sponsored post A'], ['Independent voice', 'E · alumni forum (mixed outcomes)'], ['Adviser answers', st.asked.map(k => ADVISER.find(a => a[0] === k)[2]).join(' ')], ['Next step', dec]],
      verdict: dec, verdictSub: 'DataSprint and all figures are fictional' });
    A.defs.education._card = card;
    A.complete('education', { title: 'Evidence map', summary: 'Receipt Room: traced six posts to three origins (one sponsored, one independent, one provider report); next step: ' + dec.toLowerCase() + '.', verdict: st.decision, revised: true, lines: st.asked });
  }
})();
