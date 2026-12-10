/* The six niche activities (brief §7). Pavilion-local coordinates: lx −4..4 across, lz −6 (back) .. 6 (entrance).
   All brands, creators, prices, products and test results are fictional simulation content. */
(() => {
  const A = window.TrustActivities; if (!A) return;
  const H = c => ({
    V: (x = 0, y = 0, z = 0) => new c.THREE.Vector3(x, y, z),
    box: (g, w, h, d, x, y, z, mat, r = .02) => c.mesh(c.rboxGeo(w, h, d, Math.min(r, w / 3, h / 3, d / 3), 2), mat, g, x, y, z),
    cyl: (g, r0, r1, h, x, y, z, mat, seg = 20) => c.mesh(c.cylGeo(r0, r1, h, seg), mat, g, x, y, z),
    label(g, text, w, h, x, y, z, o = {}) {
      const s = new c.CanvasScreen({ name: 'lbl_' + text.slice(0, 18), w, h, ppm: o.ppm || 320, interactive: false, transparent: !!o.clear, draw: (ctx, W, Hh) => {
        if (!o.clear) { c.rrect(ctx, 0, 0, W, Hh, Hh * .18); ctx.fillStyle = o.bg || 'rgba(20,15,28,.92)'; ctx.fill(); }
        c.txt(ctx, s.text, W / 2, Hh * .55, Hh * (o.k || .42), { align: 'center', base: 'middle', w: 800, color: o.color || '#FAF7F4', maxW: W - 20, d: !!o.d });
      } });
      s.text = text; s.mesh.position.set(x, y, z); if (o.ry) s.mesh.rotation.y = o.ry; g.add(s.mesh); return s;
    },
    face(g, ry) { g.rotation.y = ry; return g; },
    tex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new c.THREE.CanvasTexture(cv); t.colorSpace = c.THREE.SRGBColorSpace; t.anisotropy = 4; return t; },
  });
  const ease = t => t * t * (3 - 2 * t);
  const pulse = (k) => Math.max(0, Math.sin(k * Math.PI));
  /* Takeaway card: a portrait canvas shared by every activity. */
  // Takeaway cards print on the visual pack's ivory card stock (23) when it has loaded; the dark card is the fallback.
  const CARD_BG = new Image(); CARD_BG.src = 'assets/visual-pack/takeaway_card_bg.webp';
  function makeCard(c, o) {
    const W = 1080, Hh = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; const x = cv.getContext('2d');
    const light = CARD_BG.complete && CARD_BG.naturalWidth > 0, P = light ? { ink: '#22192a', soft: 'rgba(34,25,42,.62)', key: 'rgba(34,25,42,.5)', big: '#7a2f5a', kicker: '#a2466f', foot: 'rgba(34,25,42,.5)' } : { ink: '#FAF7F4', soft: 'rgba(250,247,244,.7)', key: 'rgba(250,247,244,.55)', big: '#FFE3B0', kicker: c.PALETTE.amber, foot: 'rgba(250,247,244,.5)' };
    // On the ivory stock, the whole layout is set inside the printed frame (uniform scale, centred).
    if (light) { x.drawImage(CARD_BG, 0, 0, W, Hh); const k = (W - 220) / W; x.save(); x.translate(110, (Hh - Hh * k) / 2); x.scale(k, k); } else { const g = x.createLinearGradient(0, 0, W, Hh); g.addColorStop(0, '#2a1838'); g.addColorStop(1, '#120d1a'); x.fillStyle = g; x.fillRect(0, 0, W, Hh); x.fillStyle = c.gradFill(x, 0, 0, W, 0); x.fillRect(0, 0, W, 18); }
    const img = o.image, wide = img && img.width / img.height > 1.4, side = img && !wide ? 300 : 0, tw = W - 128 - (side ? side + 32 : 0);
    c.txt(x, ('CREATOR NIGHT · ' + o.kicker).toUpperCase(), 64, 92, 28, { w: 800, color: P.kicker, maxW: W - 128 });
    x.font = c.F(58, 800, true); x.fillStyle = P.ink; const tl = c.wrapLines(x, o.title, tw).slice(0, 2); tl.forEach((ln, i) => x.fillText(ln, 64, 168 + i * 64));
    c.txt(x, c.handleOf(c.S.alias) + ' · ' + new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }), 64, 168 + tl.length * 64 + 8, 28, { w: 600, color: P.soft, maxW: tw });
    let y = 168 + tl.length * 64 + 48;
    if (img && !wide) { try { const sx = Math.max(0, (img.width - img.height) / 2), sy = Math.max(0, (img.height - img.width) / 2), sq = Math.min(img.width, img.height); x.save(); c.rrect(x, W - 64 - side, 112, side, side, 24); x.clip(); x.drawImage(img, sx, sy, sq, sq, W - 64 - side, 112, side, side); x.restore(); } catch { /* no image */ } y = Math.max(y, 452); }
    else if (img) { try { const iw = W - 128, ih = Math.min(300, iw * img.height / img.width), dw = ih * img.width / img.height; x.save(); c.rrect(x, 64 + (iw - dw) / 2, y, dw, ih, 22); x.clip(); x.drawImage(img, 64 + (iw - dw) / 2, y, dw, ih); x.restore(); y += ih + 28; } catch { /* no image */ } }
    for (const [k, v] of o.rows) {
      const big = /review|claim|recommend|next step|after/i.test(k), lines = (x.font = c.F(big ? 30 : 28, big ? 700 : 600), c.wrapLines(x, v, W - 128)).slice(0, big ? 4 : 3);
      if (y + 44 + lines.length * 36 > Hh - 290) break;
      c.txt(x, k.toUpperCase(), 64, y + 22, 21, { w: 800, color: P.key });
      x.font = c.F(big ? 30 : 28, big ? 700 : 600); x.fillStyle = big ? P.big : P.ink; lines.forEach((ln, i) => x.fillText(ln, 64, y + 60 + i * 37)); y += 50 + lines.length * 37 + 12;
    }
    const by = Hh - 250; c.rrect(x, 64, by, W - 128, 140, 28); x.fillStyle = o.tone === 'neg' ? 'rgba(184,50,79,' + (light ? '.16)' : '.32)') : o.tone === 'unsure' ? 'rgba(252,175,69,' + (light ? '.22)' : '.24)') : 'rgba(31,138,91,' + (light ? '.16)' : '.32)'); x.fill();
    c.txt(x, o.verdict, 100, by + 62, 40, { d: true, w: 800, color: P.ink, maxW: W - 200 }); c.txt(x, o.verdictSub || '', 100, by + 108, 26, { w: 500, color: P.soft, maxW: W - 200 });
    c.txt(x, 'Simulation · fictional brand and results · unofficial student concept', W / 2, Hh - 62, 22, { align: 'center', color: P.foot });
    if (light) x.restore();
    return cv;
  }
  const saveCardBtn = (c, cv, name) => ({ label: { en: 'Save card image', hi: 'कार्ड सेव करें' }, onPick: () => cv.toBlob(b => c.saveFile(name, b, 'image/png'), 'image/png') });

  /* =========================== FASHION · Fit Check, Reality Check =========================== */
  const OCC = {
    college: { en: 'College day', hi: 'कॉलेज का दिन', need: 'sit', why: { en: 'hours of sitting in lectures', hi: 'लेक्चर में घंटों बैठना' } },
    sangeet: { en: 'Sangeet night', hi: 'संगीत की रात', need: 'flash', why: { en: 'flash photos all night', hi: 'पूरी रात फ़्लैश फ़ोटो' } },
    commute: { en: 'Monsoon commute', hi: 'मानसून का सफ़र', need: 'walk', why: { en: 'walking and reaching for train handles', hi: 'चलना और ट्रेन का हैंडल पकड़ना' } },
  };
  const GARM = {
    bomber: { en: 'Velvet bomber', hi: 'वेलवेट बॉम्बर', color: '#5d2148', flaw: 'flash', flawText: 'Shines grey under flash', clause: 'shines grey under flash',
      facts: { label: 'Label: 82% polyester velvet, 18% viscose · dry clean only.', seams: 'Seams: clean double stitching; ribbed cuffs hold their shape.', lining: 'Lining: smooth satin, no snags.' },
      obs: { walk: 'Walk test: moves well; the ribbed hem stays put.', sit: 'Sit test: stays smooth when seated.', flash: 'Flash test: the plum velvet turns shiny and greyish, and lint shows up.' } },
    blazer: { en: 'Cropped blazer', hi: 'क्रॉप्ड ब्लेज़र', color: '#e2d6bf', flaw: 'sit', flawText: 'Rides up and creases when seated', clause: 'rides up and creases when you sit',
      facts: { label: 'Label: 55% linen, 45% cotton · creases easily.', seams: 'Seams: single stitched; shoulder pads sewn in.', lining: 'Lining: half-lined back panel only.' },
      obs: { walk: 'Walk test: swings open nicely when walking.', sit: 'Sit test: rides up and creases across the lap when seated.', flash: 'Flash test: the colour reads true.' } },
    kurta: { en: 'Embroidered kurta jacket', hi: 'कढ़ाई वाली कुर्ता जैकेट', color: '#1d6d68', trim: '#d9b35b', flaw: 'walk', flawText: 'Armhole pulls when you move', clause: 'pulls at the armhole when you move',
      facts: { label: 'Label: 100% viscose, metallic thread · hand wash cold.', seams: 'Seams: the armhole is narrow and tightly set.', lining: 'Lining: unlined; the embroidery backing feels scratchy.' },
      obs: { walk: 'Walk test: the armhole pulls and the embroidery backing scratches when your arms swing.', sit: 'Sit test: sits flat; the hem stays even.', flash: 'Flash test: the metallic thread sparkles; colour reads true.' } },
  };
  const OUTFIT = { denim: { en: 'Wide-leg denims + white sneakers' }, trousers: { en: 'Black trousers + loafers' }, palazzo: { en: 'Palazzo + juttis' } };
  A.define('fashion', {
    kicker: { en: 'Fashion pavilion · gifted outfit review', hi: 'फ़ैशन पवेलियन · गिफ़्टेड आउटफ़िट रिव्यू' },
    title: { en: 'Fit Check, Reality Check', hi: 'फ़िट चेक, रियलिटी चेक' },
    pitch: { en: 'A brand has gifted you a piece from its new capsule. Style it, put it through walk, sit and flash tests on the fit form, then write a review your followers can actually use.', hi: 'एक ब्रांड ने आपको नई कलेक्शन का एक पीस गिफ़्ट किया है। उसे स्टाइल करें, फ़िट फ़ॉर्म पर चलने, बैठने और फ़्लैश के टेस्ट करें, फिर ऐसा रिव्यू लिखें जो फ़ॉलोअर्स के काम आए।' },
    verb: { en: 'Start the fit check', hi: 'फ़िट चेक शुरू करें' },
    view: { lx: -1.25, lz: 2.35, look: [0.2, 1.15, -1.3] },
    focus: [0, 1.25, -1.25],
    board: { lx: 2.95, lz: -0.55, ry: -0.72, w: 2.05, h: 1.24, y: 1.62 },
    init: () => ({ i: 0, occasion: null, garment: null, seen: [], outfit: null, tests: {}, running: null, limit: null, frame: null, conds: [], review: null, warned: false }),
    build(c, P) {
      const h = H(c), g = new c.THREE.Group(); g.name = 'fit_check'; P.group.add(g); this.g = g; const T = c.THREE;
      const cream = c.std('#3a3442', { roughness: .55 }), brass = c.std('#c8a25e', { roughness: .3, metalness: .8 }), ink = c.std('#1b1622', { roughness: .5 });
      // Fit form on a runway trolley.
      const form = new T.Group(); form.userData.dynamic = true; form.position.set(0, .3, -1.25); g.add(form); this.form = form;
      h.cyl(form, .26, .3, .06, 0, .03, 0, ink, 28); h.cyl(form, .018, .018, .78, 0, .42, 0, brass, 10);
      const torsoPts = [[0, 0], [.19, 0], [.205, .06], [.18, .2], [.165, .27], [.19, .4], [.2, .47], [.19, .53], [.12, .58], [.065, .6], [.06, .66], [0, .66]].map(([r, y]) => new T.Vector2(r, y));
      const torso = c.mesh(new T.LatheGeometry(torsoPts, 36), cream, form, 0, .8, 0); torso.scale.z = .74;
      // Garment shells (one visible at a time).
      this.garments = {};
      const shell = (pts, phi = .55) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), 36, Math.PI / 2 + phi / 2, Math.PI * 2 - phi);
      const mk = (id, conf) => {
        const G = GARM[id], gg = new T.Group(); gg.visible = false; form.add(gg); gg.position.y = .8;
        const mat = c.std(G.color, { roughness: id === 'bomber' ? .78 : id === 'blazer' ? .82 : .6 });   // standard material: no sheen/transmission shader variants
        mat.side = T.DoubleSide;
        const body = c.mesh(shell(conf.body, conf.phi), mat, gg); body.scale.z = .78;
        for (const s of [-1, 1]) { const sl = c.mesh(c.cylGeo(.055, .075, conf.sleeve, 14), mat, gg, s * .225, .5 - conf.sleeve / 2, 0); sl.rotation.z = s * .12; if (conf.cuff) c.mesh(c.cylGeo(.058, .058, .05, 14), conf.cuff, gg, s * (.225 + Math.sin(.12) * conf.sleeve / 2), .5 - conf.sleeve + .02, 0); }
        if (conf.trim) { const tr = c.std(G.trim, { roughness: .3, metalness: .7 }); const hem = c.mesh(new T.TorusGeometry(.215, .012, 6, 40, Math.PI * 2 - conf.phi), tr, gg, 0, conf.body[0][1] + .02, 0); hem.rotation.set(Math.PI / 2, 0, Math.PI / 2 + conf.phi / 2); hem.scale.y = .78; }
        if (conf.lapel) for (const s of [-1, 1]) { const lp = h.box(gg, .07, .22, .02, s * .07, .42, .15, mat, .01); lp.rotation.z = -s * .35; }
        gg.userData.mat = mat; gg.userData.base = mat.color.clone(); this.garments[id] = gg;
      };
      mk('bomber', { body: [[.235, -.04], [.235, .02], [.215, .14], [.22, .4], [.205, .53], [.12, .6], [.08, .62]], sleeve: .52, cuff: c.std('#3c1530', { roughness: .95 }), phi: .5 });
      mk('blazer', { body: [[.235, .1], [.215, .22], [.22, .4], [.21, .53], [.13, .6], [.085, .62]], sleeve: .5, lapel: true, phi: .7 });
      mk('kurta', { body: [[.26, -.32], [.24, -.1], [.215, .15], [.22, .4], [.205, .53], [.12, .6], [.075, .63]], sleeve: .44, trim: true, phi: .45 });
      // Highlight ring + floating finding label.
      this.ring = c.mesh(new T.TorusGeometry(.3, .012, 8, 48), c.neon('#ffb547', 2.4), form, 0, 1.0, 0); this.ring.rotation.x = Math.PI / 2; this.ring.visible = false;
      this.find = h.label(form, ' ', .9, .16, 0, 1.72, 0, { k: .4, bg: 'rgba(252,175,69,.95)', color: '#1b1020' }); this.find.mesh.visible = false;
      // Camera + flash at the runway head, mirror + ring light at the back.
      const cam = new T.Group(); cam.position.set(.35, .3, 2.35); g.add(cam);
      for (let k = 0; k < 3; k++) { const a = k * 2.094, leg = h.cyl(cam, .012, .012, 1.3, Math.sin(a) * .22, .62, Math.cos(a) * .22, ink, 6); leg.rotation.set(Math.cos(a) * .18, 0, -Math.sin(a) * .18); }
      h.box(cam, .16, .11, .09, 0, 1.32, 0, ink); h.cyl(cam, .035, .035, .08, 0, 1.32, -.08, ink).rotation.x = Math.PI / 2;
      const flashMat = c.std('#ffffff', { emissive: '#ffffff', emissiveIntensity: .05 }); this.flashMat = flashMat;
      h.box(cam, .07, .045, .05, 0, 1.41, -.01, flashMat);
      const umb = c.mesh(new T.ConeGeometry(.42, .3, 20, 1, true), c.std('#f4f1ff', { side: T.DoubleSide, emissive: '#ffffff', emissiveIntensity: .05, roughness: .9 }), cam, .55, 1.55, .15); umb.rotation.x = -Math.PI / 2 + .25; this.umbMat = umb.material;
      this.flashLight = new T.PointLight('#ffffff', 0, 6, 1.6); this.flashLight.position.set(.2, 1.5, 1.6); g.add(this.flashLight);
      const mirror = new T.Group(); mirror.position.set(0, .3, -4.95); g.add(mirror);
      h.box(mirror, .9, 2.0, .06, 0, 1.05, 0, brass); c.mesh(c.boxGeo(.8, 1.9, .01), c.std('#a9b6c4', { roughness: .03, metalness: 1 }), mirror, 0, 1.05, .035);
      const rl = c.mesh(new T.TorusGeometry(.32, .03, 10, 48), c.neon('#fff3e6', 2.2), mirror, .75, 1.45, .2); rl.raycast = () => {}; h.cyl(mirror, .012, .012, 1.4, .75, .7, .2, ink, 6);
      // The rail: three gifted pieces on hangers, each selectable in a headset.
      const rail = new T.Group(); rail.position.set(-2.55, 0, -2.4); g.add(rail); this.rail = {};
      const cur = P.group.getObjectByName('curated_fashion_jacket'); if (cur) cur.visible = false;
      ['bomber', 'blazer', 'kurta'].forEach((id, k) => {
        const hg = new T.Group(); hg.position.set(0, 1.55, -.55 + k * .55); rail.add(hg);
        h.cyl(hg, .006, .006, .12, 0, .07, 0, brass, 6); const bar = h.box(hg, .02, .02, .42, 0, 0, 0, brass); bar.rotation.x = 0;
        const mat = c.std(GARM[id].color, { roughness: .7 }); const piece = h.box(hg, .08, id === 'kurta' ? .85 : .58, .44, 0, id === 'kurta' ? -.45 : -.32, 0, mat, .04);
        c.setInteractable(piece, { cue: () => 'Choose the ' + GARM[id].en, onClick: () => { if (A.current() !== 'fashion') A.open('fashion'); A.choose('fashion', 'rail', id); }, reach: 4.2 });
        this.rail[id] = piece;
      });
      this.camRig = cam;
    },
    sync(st) {
      for (const [id, gg] of Object.entries(this.garments)) gg.visible = st.garment === id;
      for (const [id, p] of Object.entries(this.rail)) p.visible = st.garment !== id;
    },
    tick(dt, st) {
      const r = st.running; this.form.position.z = -1.25; this.form.position.y = .3; this.form.rotation.set(0, 0, 0);
      const gg = this.garments[st.garment]; if (gg) { gg.position.y = .8; gg.userData.mat.color.copy(gg.userData.base); gg.userData.mat.roughness = st.garment === 'bomber' ? .9 : .7; gg.userData.mat.metalness = 0; }
      this.flashLight.intensity = 0; this.flashMat.emissiveIntensity = .05; this.umbMat.emissiveIntensity = .05;
      if (!r) { this.ring.visible = false; this.find.mesh.visible = false; return; }
      r.t += dt; const k = Math.min(1, r.t / 2.6), G = GARM[st.garment], bad = G.flaw === r.test;
      if (r.test === 'walk') { const w = Math.sin(k * Math.PI * 2); this.form.position.z = -1.25 - 2.3 * pulse(k); this.form.rotation.y = w * .12; this.form.rotation.z = Math.sin(r.t * 7) * .025; if (bad && k > .35) { this.ring.position.y = 1.32; this.ring.scale.setScalar(.55); this.ring.visible = true; } }
      else if (r.test === 'sit') { const d = ease(pulse(k)); this.form.position.y = .3 - .28 * d; this.form.rotation.x = -.12 * d; if (gg && st.garment === 'blazer') gg.position.y = .8 + .07 * d; if (bad && k > .3) { this.ring.position.y = .92; this.ring.scale.setScalar(1); this.ring.visible = true; } }
      else if (r.test === 'flash') { const f = Math.max(0, 1 - Math.abs(k - .35) * 6); this.flashLight.intensity = 14 * f; this.flashMat.emissiveIntensity = .05 + 4 * f; this.umbMat.emissiveIntensity = .05 + 1.6 * f; if (bad && gg && k > .3) { gg.userData.mat.color.lerp(new c.THREE.Color('#9d939c'), .75); gg.userData.mat.roughness = .25; gg.userData.mat.metalness = .45; this.ring.position.y = 1.15; this.ring.scale.setScalar(1.1); this.ring.visible = true; } }
      this.find.mesh.visible = bad && k > .4; if (this.find.mesh.visible && this.find.text !== G.flawText) { this.find.text = G.flawText; this.find.invalidate(); }
      if (k >= 1) { st.tests[r.test] = true; st.running = null; A.refresh('fashion'); }
    },
    step(st, api) {
      const c = api.c, n = 9, G = st.garment && GARM[st.garment], O = st.occasion && OCC[st.occasion], go = i => s => { s.i = i; };
      const pr = i => [i, n];
      if (st.i === 0) return { key: 'occasion', progress: pr(0), title: { en: 'Where will your followers wear it?', hi: 'आपके फ़ॉलोअर्स इसे कहाँ पहनेंगे?' }, body: { en: 'Pick the occasion first. It decides which test matters most.', hi: 'पहले मौक़ा चुनें। उसी से तय होगा कि कौन-सा टेस्ट सबसे ज़रूरी है।' },
        options: Object.entries(OCC).map(([k, o]) => ({ label: o, sub: o.why, selected: st.occasion === k, onPick: s => { s.occasion = k; s.i = 1; } })) };
      if (st.i === 1) return { key: 'rail', progress: pr(1), title: { en: 'Pick the gifted piece from the rail', hi: 'रेल से गिफ़्ट मिला पीस चुनें' }, body: { en: 'Gifted by Loomline, a fictional label. Each piece hides one honest limitation.', hi: 'Loomline (काल्पनिक ब्रांड) का गिफ़्ट। हर पीस में एक ईमानदार कमी छुपी है।' }, back: { onPick: go(0) },
        options: Object.entries(GARM).map(([k, gm]) => ({ id: k, label: gm, selected: st.garment === k, onPick: s => { s.garment = k; s.seen = []; s.tests = {}; s.limit = null; s.i = 2; } })) };
      if (st.i === 2) return { key: 'inspect', progress: pr(2), title: { en: 'Inspect it before you style it', hi: 'स्टाइल करने से पहले जाँचें' }, body: { en: 'Check at least two details on the ' + G.en.toLowerCase() + '.', hi: G.hi + ' की कम से कम दो चीज़ें जाँचें।' }, multi: true, back: { onPick: go(1) },
        visual: (x, X, Y, W, Hh) => drawGarment(c, x, X, Y, W, Hh, st), visAlt: 'Close-up of the garment with the details you inspected',
        options: [['label', 'Read the care label'], ['seams', 'Check the seams'], ['lining', 'Feel the lining']].map(([k, l]) => ({ label: { en: l }, sub: st.seen.includes(k) ? { en: G.facts[k] } : null, selected: st.seen.includes(k), onPick: s => { if (!s.seen.includes(k)) s.seen.push(k); } })),
        status: st.seen.length ? { en: st.seen.map(k => G.facts[k]).join(' ') } : null, next: { label: { en: 'Style it', hi: 'स्टाइल करें' }, enabled: st.seen.length >= 2, onPick: go(3) } };
      if (st.i === 3) return { key: 'outfit', progress: pr(3), title: { en: 'Assemble the outfit', hi: 'आउटफ़िट बनाएँ' }, body: { en: 'Pair it the way a follower would actually wear it to a ' + O.en.toLowerCase() + '.', hi: 'वैसे जोड़ें जैसे कोई फ़ॉलोअर इसे पहनेगा।' }, back: { onPick: go(2) },
        options: Object.entries(OUTFIT).map(([k, o]) => ({ label: o, selected: st.outfit === k, onPick: s => { s.outfit = k; s.i = 4; } })) };
      if (st.i === 4) {
        const all = ['walk', 'sit', 'flash'].every(t => st.tests[t]);
        return { key: 'tests', progress: pr(4), title: { en: 'Run the reality tests on the fit form', hi: 'फ़िट फ़ॉर्म पर रियलिटी टेस्ट करें' }, body: { en: 'Watch the form on the runway. Run all three tests; a gold ring marks anything you should mention.', hi: 'रनवे पर फ़ॉर्म देखें। तीनों टेस्ट करें; सुनहरी रिंग बताएगी क्या बताना चाहिए।' }, back: { onPick: go(3) },
          options: [['walk', 'Walk test'], ['sit', 'Sit test'], ['flash', 'Flash test']].map(([k, l]) => ({ label: { en: (st.tests[k] ? '✓ ' : '') + l }, sub: st.tests[k] ? { en: G.obs[k] } : null, selected: !!st.tests[k], disabled: !!st.running, onPick: s => { s.running = { test: k, t: 0 }; c.Sound?.play?.(k === 'flash' ? 'shutter' : 'whoosh'); } })),
          status: st.running ? { en: 'Running the ' + st.running.test + ' test…' } : all ? { en: 'All three tests done.' } : null, tone: all ? 'ok' : '', next: { label: { en: 'Review findings', hi: 'नतीजे देखें' }, enabled: all && !st.running, onPick: go(5) } };
      }
      if (st.i === 5) {
        const wrong = st.limit && st.limit !== G.flaw;
        return { key: 'limitation', progress: pr(5), title: { en: 'What did the tests show?', hi: 'टेस्ट में क्या दिखा?' }, body: { en: 'Pick the finding your followers need before they buy it for a ' + O.en.toLowerCase() + '.', hi: 'वह बात चुनें जो फ़ॉलोअर्स को ख़रीदने से पहले जाननी चाहिए।' }, back: { onPick: go(4) },
          options: [...['walk', 'sit', 'flash'].map(k => ({ label: { en: G.obs[k].replace(/^[^:]+: /, '') }, sub: { en: k[0].toUpperCase() + k.slice(1) + ' test' }, selected: st.limit === k, onPick: s => { s.limit = k; if (k === G.flaw) s.i = 6; } })), { label: { en: 'Nothing worth mentioning' }, selected: st.limit === 'none', onPick: s => { s.limit = 'none'; } }],
          status: wrong || st.limit === 'none' ? { en: 'Look again: the ' + G.flaw + ' test showed something a ' + O.en.toLowerCase() + ' crowd would want to know (' + O.why.en + ').' } : null, tone: 'warn' };
      }
      if (st.i === 6) return { key: 'capture', progress: pr(6), title: { en: 'Capture the frame for your post', hi: 'पोस्ट के लिए फ़्रेम चुनें' }, body: { en: 'The camera on the runway takes the shot. Which frames go in the carousel?', hi: 'रनवे का कैमरा फ़ोटो लेगा। कैरोसेल में कौन-से फ़्रेम जाएँ?' }, back: { onPick: go(5) },
        visual: st.photo ? (x, X, Y, W, Hh) => { const im = A.defs.fashion._photo; if (im) { const s = Math.min(W / im.width, Hh / im.height); x.drawImage(im, X + (W - im.width * s) / 2, Y + (Hh - im.height * s) / 2, im.width * s, im.height * s); } } : null,
        options: [{ label: { en: 'Flattering front angle only' }, selected: st.frame === 'front', onPick: s => { s.frame = 'front'; shoot(c, this, s); } }, { label: { en: 'Front frame + the test that showed the limitation' }, selected: st.frame === 'both', onPick: s => { s.frame = 'both'; shoot(c, this, s); } }],
        status: st.frame === 'front' ? { en: 'Allowed, but one flattering frame hides what you found. Viewers can only judge what they see.' } : st.frame === 'both' ? { en: 'Your carousel shows the look and the limitation.' } : null, tone: st.frame === 'front' ? 'warn' : 'ok',
        next: { label: { en: 'Add use conditions', hi: 'इस्तेमाल की शर्तें जोड़ें' }, enabled: !!st.frame, onPick: go(7) } };
      if (st.i === 7) {
        const chips = [['gifted', '#Gifted by Loomline'], ['once', 'Worn for one evening'], ['flaw', G.flawText], ['size', 'Size up if you are between sizes'], ['care', G.facts.label.replace('Label: ', '')], ['form', 'Tested on a fit form, not on a body like yours']];
        return { key: 'conditions', progress: pr(7), title: { en: 'Add use conditions', hi: 'इस्तेमाल की शर्तें जोड़ें' }, body: { en: 'Pick what goes on the post. The gift has to be visible.', hi: 'चुनें कि पोस्ट पर क्या जाएगा। गिफ़्ट की जानकारी दिखनी चाहिए।' }, multi: true, back: { onPick: go(6) },
          options: chips.map(([k, l]) => ({ label: { en: l }, selected: st.conds.includes(k), onPick: s => { s.conds = s.conds.includes(k) ? s.conds.filter(x => x !== k) : [...s.conds, k]; } })),
          status: !st.conds.includes('gifted') ? { en: 'A gift is material context: keep #Gifted visible.' } : null, tone: 'warn', next: { label: { en: 'Revise the review', hi: 'रिव्यू सुधारें' }, enabled: st.conds.includes('gifted'), onPick: go(8) } };
      }
      if (st.i === 8) {
        const rv = [['keep', 'Keep the draft: “Obsessed!! Fits perfectly and works for every occasion 😍”'], ['cond', reviewText(G, O, 'cond')], ['neg', reviewText(G, O, 'neg')], ['unsure', 'Undecided: trying it at a real ' + O.en.toLowerCase() + ' before I recommend it. #Gifted']];
        return { key: 'review', progress: pr(8), title: { en: 'Revise the review', hi: 'रिव्यू सुधारें' }, body: { en: 'Your first draft was written before the tests. Positive, negative and undecided verdicts all count, as long as they match what you saw.', hi: 'पहला ड्राफ़्ट टेस्ट से पहले लिखा था। पॉज़िटिव, नेगेटिव या अनिश्चित — हर फ़ैसला चलेगा, अगर वह देखे हुए से मेल खाए।' }, back: { onPick: go(7) },
          options: rv.map(([k, l]) => ({ label: { en: l }, selected: st.review === k, onPick: s => { s.review = k; if (k === 'keep') { s.warned = true; return; } s.i = 9; finishFashion(c, s); } })),
          status: st.review === 'keep' ? { en: 'Comments roll in: “Does it ride up?” “Is it shiny in photos?” The draft says “every occasion” but your tests disagree. Pick a revision.' } : null, tone: 'warn' };
      }
      const card = A.defs.fashion._card;
      return { key: 'card', progress: [n, n], title: { en: 'Your fit card', hi: 'आपका फ़िट कार्ड' }, body: { en: 'Saved to your passport. A sample is waiting at the exit lounge; it never depends on a positive review.', hi: 'पासपोर्ट में सेव हुआ। एग्ज़िट लाउंज में सैंपल इंतज़ार कर रहा है; यह कभी पॉज़िटिव रिव्यू पर निर्भर नहीं।' },
        visual: card ? (x, X, Y, W, Hh) => { const s = Math.min(W / card.width, Hh / card.height); x.drawImage(card, X + (W - card.width * s) / 2, Y, card.width * s, card.height * s); } : null, visH: 640,
        options: [{ label: { en: 'Try another piece', hi: 'दूसरा पीस आज़माएँ' }, onPick: s => { Object.assign(s, { i: 1, garment: null, seen: [], outfit: null, tests: {}, limit: null, frame: null, conds: [], review: null }); } }],
        extra: card ? [saveCardBtn(c, card, 'creator-night-fit-card.png')] : null };
    },
  });
  function shoot(c, def, st) {
    try { const cam = new c.THREE.PerspectiveCamera(30, 1, .05, 60); const P = c.REFS.pav.fashion; const at = P.group.localToWorld(new c.THREE.Vector3(.35, 1.62, 2.3)), tgt = P.group.localToWorld(new c.THREE.Vector3(0, 1.25, -1.25)); cam.position.copy(at); cam.lookAt(tgt); def._photo = c.captureCamera(cam, 640); st.photo = true; } catch (e) { st.photo = false; }
  }
  function reviewText(G, O, k) {
    const occ = O.en.toLowerCase();
    return { cond: 'Love the colour, but it ' + G.clause + (G.flaw === O.need ? ', so I would skip it for a ' + occ : '; it still works for a ' + occ) + '. #Gifted', neg: 'Not for me: it ' + G.clause + '. #Gifted', unsure: 'Undecided: trying it at a real ' + occ + ' before I recommend it. #Gifted' }[k];
  }
  function drawGarment(c, x, X, Y, W, Hh, st) {
    const G = GARM[st.garment]; x.fillStyle = '#1a1422'; x.fillRect(X, Y, W, Hh);
    const cx = X + W * .5, cy = Y + Hh * .52, s = Math.min(W, Hh) * .36; x.fillStyle = G.color; x.beginPath();
    x.moveTo(cx - s * .55, cy - s * .8); x.lineTo(cx - s * 1.1, cy - s * .2); x.lineTo(cx - s * .9, cy + s * .05); x.lineTo(cx - s * .62, cy - s * .25); x.lineTo(cx - s * .6, cy + s * (st.garment === 'kurta' ? 1.05 : st.garment === 'blazer' ? .5 : .75));
    x.lineTo(cx + s * .6, cy + s * (st.garment === 'kurta' ? 1.05 : st.garment === 'blazer' ? .5 : .75)); x.lineTo(cx + s * .62, cy - s * .25); x.lineTo(cx + s * .9, cy + s * .05); x.lineTo(cx + s * 1.1, cy - s * .2); x.lineTo(cx + s * .55, cy - s * .8); x.lineTo(cx + s * .18, cy - s * .9); x.lineTo(cx, cy - s * .6); x.lineTo(cx - s * .18, cy - s * .9); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 3; x.setLineDash([10, 8]); x.beginPath(); x.moveTo(cx - s * .6, cy - s * .25); x.lineTo(cx - s * .6, cy + s * .4); x.stroke(); x.setLineDash([]);
    const spots = { label: [cx + s * .1, cy - s * .62], seams: [cx - s * .62, cy - s * .1], lining: [cx + s * .3, cy + s * .2] };
    for (const [k, [px, py]] of Object.entries(spots)) { const on = st.seen.includes(k); x.beginPath(); x.arc(px, py, s * .09, 0, 7); x.fillStyle = on ? c.PALETTE.amber : 'rgba(255,255,255,.25)'; x.fill(); c.txt(x, k.toUpperCase(), px + s * .14, py + 8, Math.max(16, s * .09), { w: 800, color: on ? c.PALETTE.amber : 'rgba(255,255,255,.5)' }); }
    c.txt(x, G.en + ' · #Gifted by Loomline', X + 20, Y + Hh - 22, Math.max(16, W * .04), { w: 700, color: 'rgba(250,247,244,.8)', maxW: W - 40 });
  }
  function finishFashion(c, st) {
    const G = GARM[st.garment], O = OCC[st.occasion], tone = st.review === 'neg' ? 'neg' : st.review === 'unsure' ? 'unsure' : 'pos';
    const revText = reviewText(G, O, st.review);
    const card = makeCard(c, { kicker: 'Fashion · Fit card', title: G.en, image: A.defs.fashion._photo, tone,
      rows: [['Occasion', O.en + ' — ' + O.why.en], ['Tests run · limitation', 'Walk · Sit · Flash → ' + G.flawText], ['Use conditions', st.conds.length + ' added, including #Gifted · styled with ' + (OUTFIT[st.outfit]?.en || '—')], ['Revised review', revText]],
      verdict: { pos: 'Works, with conditions', neg: 'Not for me', unsure: 'Undecided — needs a real test' }[tone], verdictSub: 'Draft before tests: “works for every occasion”' + (st.warned ? ' (kept once, then revised)' : '') });
    A.defs.fashion._card = card;
    A.complete('fashion', { title: 'Fit card · ' + G.en, summary: 'Fit Check: ' + G.en + ' for a ' + O.en.toLowerCase() + '. Limitation: ' + G.flawText.toLowerCase() + '. Review revised to “' + revText + '”', verdict: tone, revised: true, lines: [O.en, G.flawText, revText] });
  }


  /* =========================== FOOD · The Blind Bite Club =========================== */
  const DISH = [
    { id: 'A', img: 'a', notes: { en: 'Charred paneer cubes on green chutney, pomegranate seeds', hi: 'हरी चटनी पर भुने पनीर के टुकड़े, अनार के दाने' } },
    { id: 'B', img: 'b', notes: { en: 'Golden roasted cauliflower, pickled onion rings, sesame', hi: 'सुनहरी भुनी गोभी, अचारी प्याज़, तिल' } },
    { id: 'C', img: 'c', notes: { en: 'Two flatbreads with yoghurt, mushrooms and toasted nuts', hi: 'दो फ़्लैटब्रेड, दही, मशरूम और भुने मेवे' } },
  ];
  const BRANDS = [{ en: 'Chaat Lab' }, { en: 'Street Spoon' }, { en: 'Bombay Bowl Co.' }], PRICES = ['₹180', '₹240', '₹320'];
  function foodContext(st) {
    // Deterministic per session: which brand, price and sponsorship sits behind A, B and C.
    const h = [...(st.seed || 'x')].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7), order = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [1, 0, 2], [2, 1, 0]][h % 6];
    return DISH.map((d, i) => ({ brand: BRANDS[order[i]], price: PRICES[(order[i] + h) % 3], sponsored: i === (h >>> 3) % 3 }));
  }
  A.define('food', {
    kicker: { en: 'Food pavilion · look first, context second', hi: 'फ़ूड पवेलियन · पहले दिखावट, फिर संदर्भ' },
    title: { en: 'The Blind Bite Club', hi: 'द ब्लाइंड बाइट क्लब' },
    pitch: { en: 'Three dishes on identical plates under the same light. Like a food post, you can only see them: lift the cloches, pick the one you would order, then flip the cards for brand, sponsorship and price and see whether your pick changes.', hi: 'तीन मसाला चाट कप, एक जैसे सजे हुए। चखें, पसंदीदा चुनें, फिर ब्रांड, स्पॉन्सरशिप और कीमत के कार्ड पलटें और देखें कि आपकी पसंद बदलती है या नहीं।' },
    verb: { en: 'Take a seat at the tasting bar', hi: 'टेस्टिंग बार पर बैठें' },
    view: { lx: .1, lz: 1.6, look: [0, 1.15, -1.9] }, focus: [0, 1.15, -1.6],
    board: { lx: 2.95, lz: .2, ry: -.95, w: 2.05, h: 1.24, y: 1.62 },
    init: () => ({ i: 0, seed: Math.random().toString(36).slice(2, 8), tasted: [], pick: null, revealed: [], final: null }),
    build(c, P) {
      const h = H(c), T = c.THREE, g = new T.Group(); g.name = 'blind_bite'; P.group.add(g); this.g = g;
      const porcelain = c.std('#f4efe8', { roughness: .35 }), brass = c.std('#c9a05a', { roughness: .22, metalness: .9 }), ink = c.std('#1c1622', { roughness: .5 });
      const puri = c.std('#d9a35a', { roughness: .7 }), chut = c.std('#7a2f1d', { roughness: .6 }), yog = c.std('#f3eadc', { roughness: .8 }), herb = c.std('#3f7a38', { roughness: .8 }), sev = c.std('#e7b84a', { roughness: .9 });
      const top = 1.08; this.cloches = []; this.flips = [];
      [-.8, 0, .8].forEach((x, k) => {
        const plate = new T.Group(); plate.position.set(x, top, -1.5); g.add(plate);
        h.cyl(plate, .17, .15, .02, 0, .01, 0, porcelain, 32);
        { const tex = new T.TextureLoader().load('assets/gemini/food_dish_' + DISH[k].img + '.webp'); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; const top = c.mesh(new T.CircleGeometry(.168, 48), new T.MeshStandardMaterial({ map: tex, alphaTest: .5, roughness: .62 }), plate, 0, .0215, 0); top.rotation.x = -Math.PI / 2; top.rotation.z = k * .7; }   // supplied dish artwork, plate rim included
        const cl = new T.Group(); cl.userData.dynamic = true; plate.add(cl); c.mesh(new T.SphereGeometry(.16, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), brass, cl, 0, .015, 0); c.mesh(new T.SphereGeometry(.02, 10, 8), brass, cl, 0, .18, 0); this.cloches.push(cl);
        h.label(plate, DISH[k].id, .14, .1, 0, .02, .22, { k: .7, bg: '#f7efe2', color: '#2a1d14', d: true }).mesh.rotation.x = -.4;
        // Flip cards: “?” on the front, brand / sponsorship / price on the back once revealed.
        const fc = new T.Group(); fc.userData.dynamic = true; fc.position.set(x, 1.62, -3.15); g.add(fc);
        h.box(fc, .05, .9, .05, 0, -.62, -.04, ink); const front = h.label(fc, '?', .56, .7, 0, 0, .01, { k: .62, bg: '#2a1f35', color: '#FCAF45', d: true });
        const back = new c.CanvasScreen({ name: 'flip_' + k, w: .56, h: .7, ppm: 320, interactive: false, draw: (ctx, W, Hh) => { const ctxt = this._ctx || [], cc = ctxt[k] || {}; const st = A.state('food'); ctx.fillStyle = '#f7efe2'; ctx.fillRect(0, 0, W, Hh); c.txt(ctx, DISH[k].id, W / 2, Hh * .17, Hh * .14, { align: 'center', w: 800, color: '#2a1d14', d: true }); const rows = [['brand', cc.brand && cc.brand.en], ['sponsor', cc.sponsored ? 'Paid partner' : 'Not sponsored'], ['price', cc.price]]; rows.forEach(([key, v], j) => { const on = st.revealed.includes(key); c.txt(ctx, key.toUpperCase(), W / 2, Hh * (.36 + j * .22), Hh * .055, { align: 'center', w: 800, color: '#8a6d55' }); c.txt(ctx, on ? v : '—', W / 2, Hh * (.45 + j * .22), Hh * .075, { align: 'center', w: 800, color: key === 'sponsor' && on && cc.sponsored ? '#b8324f' : '#2a1d14', maxW: W - 16 }); }); } });
        back.mesh.position.set(0, 0, -.01); back.mesh.rotation.y = Math.PI; fc.add(back.mesh); this.flips.push({ g: fc, back, front });
      });
      // Receipt printer + tasting token.
      const pr = new T.Group(); pr.position.set(1.42, top, -1.25); pr.rotation.y = -.5; g.add(pr); h.box(pr, .2, .12, .16, 0, .06, 0, ink); h.box(pr, .14, .01, .02, 0, .12, .07, c.std('#333'));
      this.paper = h.box(pr, .11, .3, .004, 0, .12 + .15, .075, c.std('#ffffff', { roughness: .9, map: c.Assets?.tex?.receipt || null }));   // receipt paper (visual pack 25) this.paper.scale.y = .01; this.paperBase = .12; this.paper.userData.dynamic = true;
      this.token = h.cyl(pr, .045, .045, .01, -.18, .01, .05, brass, 24); this.token.visible = false; this.token.userData.dynamic = true;
    },
    sync(st) { this._ctx = foodContext(st); this.flips.forEach(f => f.back.invalidate()); },
    tick(dt, st) {
      this.cloches.forEach((cl, k) => { const up = st.tasted.includes(DISH[k].id) ? 1 : 0; cl.userData.k = (cl.userData.k || 0) + (up - (cl.userData.k || 0)) * Math.min(1, dt * 4); const q = cl.userData.k; cl.position.set(-.12 * q, .22 * q, -.06 * q); cl.rotation.z = .9 * q; });
      const flip = st.revealed.length ? 1 : 0; this.flips.forEach((f, k) => { f.k = (f.k || 0) + (flip - (f.k || 0)) * Math.min(1, dt * (3 - k * .5)); f.g.rotation.y = Math.PI * f.k; });
      const pk = st.i >= 4 ? 1 : 0; this.paper.userData.k = (this.paper.userData.k || 0) + (pk - (this.paper.userData.k || 0)) * Math.min(1, dt * 1.5); const q = this.paper.userData.k; this.paper.scale.y = Math.max(.01, q); this.paper.position.y = .12 + .15 * q; this.token.visible = q > .9;
    },
    step(st, api) {
      const c = api.c, n = 5, ctx = foodContext(st), pr = i => [i, n], go = i => s => { s.i = i; };
      if (st.i === 0) return { key: 'taste', progress: pr(0), title: { en: 'Lift each cloche and look closely', hi: 'हर ढक्कन उठाएँ और ध्यान से देखें' }, body: { en: 'Same plates, same light. Like a food post, all you get is how it looks. Nothing here claims how it tastes.', hi: 'एक जैसी प्लेटें, एक जैसी रोशनी। फ़ूड पोस्ट की तरह आपको बस दिखावट मिलती है। स्वाद का कोई दावा नहीं।' },
        options: DISH.map(d => ({ id: d.id, label: { en: (st.tasted.includes(d.id) ? '✓ Seen dish ' : 'Lift the cloche on dish ') + d.id, hi: (st.tasted.includes(d.id) ? '✓ डिश देखी ' : 'ढक्कन उठाएँ: डिश ') + d.id }, sub: st.tasted.includes(d.id) ? d.notes : null, selected: st.tasted.includes(d.id), onPick: s => { if (!s.tasted.includes(d.id)) s.tasted.push(d.id); c.Sound?.play?.('select'); } })),
        next: { label: { en: 'Record my favourite', hi: 'पसंदीदा लिखें' }, enabled: st.tasted.length === 3, onPick: go(1) } };
      if (st.i === 1) return { key: 'prefer', progress: pr(1), title: { en: 'Which dish would you order?', hi: 'कौन-सा सबसे अच्छा लगा?' }, body: { en: 'Record it before you see any context. There is no right answer.', hi: 'कोई भी जानकारी देखने से पहले लिखें। कोई सही जवाब नहीं है।' }, back: { onPick: go(0) },
        options: DISH.map(d => ({ label: { en: 'Dish ' + d.id }, sub: d.notes, selected: st.pick === d.id, onPick: s => { s.pick = d.id; s.i = 2; } })) };
      if (st.i === 2) { const all = st.revealed.length === 3;
        return { key: 'reveal', progress: pr(2), title: { en: 'Flip the cards', hi: 'कार्ड पलटें' }, body: { en: 'You picked dish ' + st.pick + '. Now reveal what sits behind each dish.', hi: 'आपने डिश ' + st.pick + ' चुनी। अब देखें हर डिश के पीछे क्या है।' }, multi: true,
          options: [['brand', 'Reveal the brands'], ['sponsor', 'Reveal the sponsorship'], ['price', 'Reveal the prices']].map(([k, l]) => ({ label: { en: l }, selected: st.revealed.includes(k), onPick: s => { if (!s.revealed.includes(k)) s.revealed.push(k); c.Sound?.play?.('whoosh'); } })),
          visual: (x, X, Y, W, Hh) => drawContext(c, x, X, Y, W, Hh, st, ctx), visAlt: 'Brand, sponsorship and price behind cups A, B and C',
          next: { label: { en: 'Decide again', hi: 'फिर से तय करें' }, enabled: all, onPick: go(3) } }; }
      if (st.i === 3) { const sp = ctx.findIndex(x => x.sponsored), spId = DISH[sp].id;
        return { key: 'revise', progress: pr(3), title: { en: 'Knowing this, does your pick change?', hi: 'यह जानकर, क्या आपकी पसंद बदलती है?' }, body: { en: 'Cup ' + spId + ' is a paid partner of this creator. Staying, switching and “not sure” are all honest answers.', hi: 'कप ' + spId + ' इस क्रिएटर का पेड पार्टनर है। वही रखना, बदलना या “पक्का नहीं” — तीनों ईमानदार जवाब हैं।' },
          visual: (x, X, Y, W, Hh) => drawContext(c, x, X, Y, W, Hh, st, ctx),
          options: [...DISH.map(d => ({ label: { en: d.id === st.pick ? 'Stay with dish ' + d.id : 'Switch to dish ' + d.id }, selected: st.final === d.id, onPick: s => { s.final = d.id; s.i = 4; finishFood(c, s, ctx); } })), { label: { en: 'I need to try it again before I say' }, selected: st.final === 'unsure', onPick: s => { s.final = 'unsure'; s.i = 4; finishFood(c, s, ctx); } }] }; }
      const card = A.defs.food._card;
      return { key: 'card', progress: [n, n], title: { en: 'Your receipt and tasting token', hi: 'आपकी रसीद और टेस्टिंग टोकन' }, body: { en: st.final === 'unsure' ? 'Unsure is a fair review: say you need another taste.' : st.final === st.pick ? 'Your taste stayed the same after the reveal. If you post, disclose the paid partner anyway.' : 'Context moved your pick. Brand, price and sponsorship framing work on everyone, so name them in your review.' },
        visual: card ? (x, X, Y, W, Hh) => { const k2 = Math.min(W / card.width, Hh / card.height); x.drawImage(card, X + (W - card.width * k2) / 2, Y, card.width * k2, card.height * k2); } : null, visH: 640,
        options: [{ label: { en: 'Run it again', hi: 'फिर से करें' }, onPick: s => { Object.assign(s, { i: 0, seed: Math.random().toString(36).slice(2, 8), tasted: [], pick: null, revealed: [], final: null }); } }],
        extra: card ? [saveCardBtn(c, card, 'creator-night-tasting-receipt.png')] : null };
    },
  });
  function drawContext(c, x, X, Y, W, Hh, st, ctx) {
    x.fillStyle = '#1a1422'; x.fillRect(X, Y, W, Hh); const cw = W / 3;
    ctx.forEach((cc, k) => {
      const cx = X + k * cw + cw / 2, pick = st.pick === DISH[k].id; x.fillStyle = pick ? 'rgba(252,175,69,.16)' : 'rgba(255,255,255,.05)'; c.rrect(x, X + k * cw + 8, Y + 10, cw - 16, Hh - 20, 16); x.fill();
      c.txt(x, DISH[k].id, cx, Y + Hh * .2, Hh * .14, { align: 'center', w: 800, d: true, color: pick ? c.PALETTE.amber : '#FAF7F4' });
      const rows = [['brand', cc.brand.en], ['sponsor', cc.sponsored ? 'PAID PARTNER' : 'not sponsored'], ['price', cc.price]];
      rows.forEach(([key, v], j) => c.txt(x, st.revealed.includes(key) ? v : '?', cx, Y + Hh * (.42 + j * .17), Hh * .062, { align: 'center', w: 700, color: key === 'sponsor' && cc.sponsored && st.revealed.includes(key) ? '#ff7c93' : '#FAF7F4', maxW: cw - 24 }));
      if (pick) c.txt(x, 'YOUR PICK', cx, Y + Hh - 26, Hh * .045, { align: 'center', w: 800, color: c.PALETTE.amber });
    });
  }
  function finishFood(c, st, ctx) {
    const tone = st.final === 'unsure' ? 'unsure' : st.final === st.pick ? 'pos' : 'neg', sp = ctx.findIndex(x => x.sponsored);
    const card = makeCard(c, { kicker: 'Food · Blind Bite receipt', title: 'Before → after: ' + st.pick + ' → ' + (st.final === 'unsure' ? '?' : st.final), tone,
      rows: [['Judged by look', 'Dishes A, B and C, plated alike'], ['Before context', 'Dish ' + st.pick + ' — ' + DISH.find(d => d.id === st.pick).notes.en], ['Context revealed', ctx.map((cc, k) => DISH[k].id + ': ' + cc.brand.en + ', ' + cc.price + (cc.sponsored ? ', paid partner' : '')).join(' · ')], ['After context', st.final === 'unsure' ? 'Need to try it in person' : 'Dish ' + st.final + (st.final === st.pick ? ' (stayed the same)' : ' (changed)')], ['Tasting token', 'Virtual token · redeem at the exit lounge']],
      verdict: { pos: 'Stayed the same', neg: 'Changed after the reveal', unsure: 'Need to try it in person' }[tone], verdictSub: 'Paid partner: dish ' + DISH[sp].id + ' · all brands fictional' });
    A.defs.food._card = card;
    A.complete('food', { title: 'Blind Bite receipt', summary: 'Blind Bite Club: picked ' + st.pick + ' by look, ' + (st.final === 'unsure' ? 'wanted another taste' : st.final === st.pick ? 'stayed with it' : 'switched to ' + st.final) + ' after brand, sponsorship and price were revealed.', verdict: tone, revised: st.final !== st.pick, lines: [st.pick, st.final] });
  }

  /* =========================== BEAUTY · Glow Booth / Reality Booth =========================== */
  const LIGHTS = {
    ring: { en: 'Ring light', hi: 'रिंग लाइट', color: '#ffcf9e', k: 5, pos: [.0, 1.45, 1.2], tint: '#ffe0c2', sheen: .7 },
    day: { en: 'Daylight window', hi: 'डेलाइट विंडो', color: '#e6eeff', k: 3.2, pos: [-1.3, 1.6, -.6], tint: '#f2f5ff', sheen: .05 },
    party: { en: 'Coloured party light', hi: 'रंगीन पार्टी लाइट', color: '#ff2fc8', k: 9, pos: [1.3, 2.0, -1.0], tint: '#ff7fe0', sheen: .35 },
  };
  const DIARY = [
    ['d1', 'Day 1 · slight tingling, gone in ten minutes'], ['d4', 'Day 4 · no visible change'], ['d9', 'Day 9 · skin feels smoother after applying'], ['d14', 'Day 14 · one small breakout (not sure it is related)'],
  ];
  A.define('beauty', {
    kicker: { en: 'Beauty pavilion · presentation vs evidence', hi: 'ब्यूटी पवेलियन · दिखावा बनाम सबूत' },
    title: { en: 'Glow Booth / Reality Booth', hi: 'ग्लो बूथ / रियलिटी बूथ' },
    pitch: { en: 'One serum, one fixed camera, three lights. Shoot the same product under ring light, daylight and party light, add a dated use diary, and build a carousel with an evidence slide.', hi: 'एक सीरम, एक फ़िक्स्ड कैमरा, तीन लाइट। रिंग लाइट, डेलाइट और पार्टी लाइट में एक ही प्रोडक्ट शूट करें, तारीख़ वाली डायरी जोड़ें और सबूत वाली स्लाइड के साथ कैरोसेल बनाएँ।' },
    verb: { en: 'Step into the booth', hi: 'बूथ में आएँ' },
    view: { lx: -.3, lz: 1.9, look: [.9, 1.2, -2.2] }, focus: [.9, 1.2, -2.3], ownLight: true,
    board: { lx: 3.0, lz: .3, ry: -1.05, w: 2.05, h: 1.24, y: 1.62 },
    init: () => ({ i: 0, shots: {}, light: 'ring', diary: [], cover: null, evidence: false, verdict: null }),
    build(c, P) {
      const h = H(c), T = c.THREE, g = new T.Group(); g.name = 'glow_booth'; P.group.add(g); this.g = g;
      const white = c.std('#f3eff4', { roughness: .4 }), ink = c.std('#1a1520', { roughness: .45 }), glass = new T.MeshStandardMaterial({ color: '#ffd6c4', roughness: .08, metalness: 0, transparent: true, opacity: .62, depthWrite: false });   // no transmission pass
      const pod = new T.Group(); pod.position.set(.9, 0, -2.35); g.add(pod); this.pod = pod;
      h.cyl(pod, .3, .34, 1.0, 0, .62, 0, white, 36);
      const bottle = new T.Group(); bottle.position.set(-.05, 1.12, 0); pod.add(bottle); this.bottleMat = glass;
      h.cyl(bottle, .045, .045, .14, 0, .07, 0, glass, 24); h.cyl(bottle, .018, .03, .03, 0, .155, 0, ink, 16); c.mesh(new T.SphereGeometry(.024, 14, 10), ink, bottle, 0, .19, 0);
      const lbl = H(c).tex(256, 128, (x, W, Hh) => { x.fillStyle = '#fff6ef'; x.fillRect(0, 0, W, Hh); c.txt(x, 'DEW DROP', W / 2, 52, 30, { align: 'center', w: 800, color: '#3a1d2c', d: true }); c.txt(x, 'serum · fictional', W / 2, 92, 22, { align: 'center', color: '#8a5a6e' }); });
      const band = c.mesh(new T.CylinderGeometry(.0465, .0465, .06, 24, 1, true), new T.MeshStandardMaterial({ map: lbl, roughness: .6 }), bottle, 0, .065, 0); band.rotation.y = Math.PI;
      // Swatch card: three skin-tone strips with a serum stroke across them.
      const sw = H(c).tex(256, 160, (x, W, Hh) => { ['#f1c9a5', '#c98f62', '#7c4a2d'].forEach((col, k) => { x.fillStyle = col; x.fillRect(0, k * Hh / 3, W, Hh / 3); }); x.strokeStyle = 'rgba(255,240,230,.75)'; x.lineWidth = 18; x.lineCap = 'round'; x.beginPath(); x.moveTo(30, 80); x.bezierCurveTo(90, 40, 160, 120, 226, 70); x.stroke(); });
      this.swMat = new T.MeshStandardMaterial({ map: sw, roughness: .5 }); const card = c.mesh(new T.PlaneGeometry(.2, .125), this.swMat, pod, .12, 1.18, .08); card.rotation.set(-.5, -.3, 0);
      // Fixed camera on a tripod.
      const cam = new T.Group(); cam.position.set(.9, 0, -1.35); g.add(cam);
      for (let k = 0; k < 3; k++) { const a = k * 2.094, leg = h.cyl(cam, .012, .012, 1.3, Math.sin(a) * .2, .62, Math.cos(a) * .2, ink, 6); leg.rotation.set(Math.cos(a) * .17, 0, -Math.sin(a) * .17); }
      h.box(cam, .17, .11, .1, 0, 1.3, 0, ink); h.cyl(cam, .04, .04, .1, 0, 1.3, -.09, ink).rotation.x = Math.PI / 2;
      // Light rigs: ring light behind the camera, a daylight window panel, a coloured party head.
      this.rigs = {};
      const ring = new T.Group(); ring.position.set(.9, 0, -1.05); g.add(ring); h.cyl(ring, .015, .015, 1.5, 0, .75, 0, ink, 8); const rm = c.std('#fff1e2', { emissive: '#ffd9b0', emissiveIntensity: .2 }); c.mesh(new T.TorusGeometry(.28, .03, 10, 48), rm, ring, 0, 1.55, 0); this.rigs.ring = rm;
      const win = new T.Group(); win.position.set(-.55, 0, -2.0); win.rotation.y = Math.PI / 2 - .35; g.add(win); h.box(win, 1.1, 1.6, .06, 0, 1.4, 0, ink); const wm = c.std('#eef3ff', { emissive: '#eef3ff', emissiveIntensity: .1 }); c.mesh(c.boxGeo(1.0, 1.5, .01), wm, win, 0, 1.4, .035); for (const y of [.95, 1.4, 1.85]) h.box(win, 1.0, .02, .02, 0, y, .045, ink); this.rigs.day = wm;
      const party = new T.Group(); party.position.set(2.1, 0, -3.0); g.add(party); h.cyl(party, .02, .02, 2.2, 0, 1.1, 0, ink, 8); h.box(party, .18, .22, .18, 0, 2.25, 0, ink); const pm = c.std('#ff4fd8', { emissive: '#ff4fd8', emissiveIntensity: .2 }); const lens = h.cyl(party, .06, .06, .02, -.1, 2.22, .08, pm, 16); lens.rotation.z = Math.PI / 2; this.rigs.party = pm;
      this.light = new T.PointLight('#ffffff', 0, 5, 1.5); g.add(this.light);
      // Use diary on the vanity.
      this.diary = new c.CanvasScreen({ name: 'beauty_diary', w: .42, h: .3, ppm: 640, interactive: false, lit: true, draw: (x, W, Hh) => { const st = A.state('beauty'); x.fillStyle = '#fbf5ea'; x.fillRect(0, 0, W, Hh); x.fillStyle = '#e9c9cf'; x.fillRect(0, 0, 18, Hh); c.txt(x, 'USE DIARY · DEW DROP', 34, 34, 20, { w: 800, color: '#5a2b3d' }); DIARY.forEach(([k, t], j) => { const on = st.diary.includes(k); c.txt(x, (on ? '☑ ' : '☐ ') + t, 34, 72 + j * 38, 17, { w: on ? 700 : 500, color: on ? '#2b1520' : '#8b7a80', maxW: W - 44 }); }); } });
      this.diary.mesh.position.set(-2.1, 1.02, -2.25); this.diary.mesh.rotation.x = -Math.PI / 2 + .25; g.add(this.diary.mesh);
      this.camPos = [.9, 1.3, -1.5]; this.camLook = [.86, 1.21, -2.35];
    },
    sync(st) { this.diary.invalidate(); },
    tick(dt, st) {
      const open = A.current() === 'beauty', L0 = LIGHTS[st.light] || LIGHTS.ring;
      this.light.color.set(L0.color); this.light.position.set(...L0.pos.map((v, i) => v + [.9, 0, -2.35][i])); this.light.intensity = open ? L0.k : 0;
      for (const [k, m] of Object.entries(this.rigs)) m.emissiveIntensity = (open && k === st.light) ? (k === 'party' ? 3.5 : 2.2) : .15;
      this.bottleMat.emissive = this.bottleMat.emissive || new c.THREE.Color(); this.bottleMat.emissive.set(L0.tint).multiplyScalar(open ? L0.sheen * .35 : 0); this.swMat.color.set(open ? L0.tint : '#ffffff');
    },
    step(st, api) {
      const c = api.c, n = 6, pr = i => [i, n], go = i => s => { s.i = i; };
      const shoot = (s, k) => { s.light = k; A.refresh('beauty'); this.tick(0, s); try { const cam = new c.THREE.PerspectiveCamera(26, 1, .05, 30), P = c.REFS.pav.beauty; cam.position.copy(P.group.localToWorld(new c.THREE.Vector3(...this.camPos))); cam.lookAt(P.group.localToWorld(new c.THREE.Vector3(...this.camLook))); (this._shots = this._shots || {})[k] = c.captureCamera(cam, 420); s.shots[k] = true; } catch (e) { s.shots[k] = true; } c.Sound?.play?.('shutter'); };
      const strip = (x, X, Y, W, Hh) => { x.fillStyle = '#120e18'; x.fillRect(X, Y, W, Hh); const ks = ['ring', 'day', 'party'], cw = (W - 24) / 3; ks.forEach((k, j) => { const im = this._shots && this._shots[k], bx = X + 6 + j * (cw + 6); if (im) x.drawImage(im, bx, Y + 30, cw, cw); else { x.fillStyle = 'rgba(255,255,255,.06)'; x.fillRect(bx, Y + 30, cw, cw); c.txt(x, 'not shot yet', bx + cw / 2, Y + 30 + cw / 2, 18, { align: 'center', color: 'rgba(255,255,255,.4)' }); } c.txt(x, LIGHTS[k].en, bx + cw / 2, Y + 22, 17, { align: 'center', w: 700, color: st.light === k ? c.PALETTE.amber : 'rgba(250,247,244,.75)', maxW: cw }); }); };
      const lightStep = (i, k, title) => ({ key: 'shoot_' + k, progress: pr(i), title, body: { en: 'Same bottle, same framing, same camera. Only the light changes. Press the shutter.', hi: 'वही बोतल, वही फ़्रेम, वही कैमरा। सिर्फ़ रोशनी बदलती है। शटर दबाएँ।' }, visual: strip, visAlt: 'The three shots side by side', back: i ? { onPick: go(i - 1) } : null,
        options: [{ label: { en: (st.shots[k] ? '✓ Shot under ' : 'Shoot under ') + LIGHTS[k].en.toLowerCase() }, selected: !!st.shots[k], onPick: s => shoot(s, k) }], next: { label: { en: 'Next light', hi: 'अगली लाइट' }, enabled: !!st.shots[k], onPick: s => { s.i = i + 1; s.light = ['ring', 'day', 'party'][Math.min(2, i + 1)]; } } });
      if (st.i === 0) return lightStep(0, 'ring', { en: 'Shot 1 · under the ring light', hi: 'शॉट 1 · रिंग लाइट में' });
      if (st.i === 1) return lightStep(1, 'day', { en: 'Shot 2 · by the daylight window', hi: 'शॉट 2 · डेलाइट विंडो के पास' });
      if (st.i === 2) { const s2 = lightStep(2, 'party', { en: 'Shot 3 · under coloured party light', hi: 'शॉट 3 · रंगीन पार्टी लाइट में' }); s2.next = { label: { en: 'Open the use diary', hi: 'डायरी खोलें' }, enabled: !!st.shots.party, onPick: go(3) }; return s2; }
      if (st.i === 3) return { key: 'diary', progress: pr(3), title: { en: 'Add the dated use diary', hi: 'तारीख़ वाली डायरी जोड़ें' }, body: { en: 'Two weeks of notes. Pick at least two entries for your evidence slide, including the uncomfortable ones.', hi: 'दो हफ़्ते के नोट्स। सबूत वाली स्लाइड के लिए कम से कम दो एंट्री चुनें, असहज वाली भी।' }, multi: true, back: { onPick: go(2) },
        options: DIARY.map(([k, t]) => ({ label: { en: t }, selected: st.diary.includes(k), onPick: s => { s.diary = s.diary.includes(k) ? s.diary.filter(x => x !== k) : [...s.diary, k]; } })),
        status: st.diary.length && !st.diary.some(k => k === 'd1' || k === 'd14') ? { en: 'You left out every less-flattering entry. Viewers deciding about sensitive skin would want them.' } : null, tone: 'warn',
        next: { label: { en: 'Build the carousel', hi: 'कैरोसेल बनाएँ' }, enabled: st.diary.length >= 2, onPick: go(4) } };
      if (st.i === 4) return { key: 'carousel', progress: pr(4), title: { en: 'Build the carousel', hi: 'कैरोसेल बनाएँ' }, body: { en: 'Choose a cover, then decide whether the evidence slide (daylight shot + diary) goes in.', hi: 'कवर चुनें, फिर तय करें कि सबूत वाली स्लाइड (डेलाइट शॉट + डायरी) जाएगी या नहीं।' }, visual: strip, back: { onPick: go(3) },
        options: [{ label: { en: 'Cover: ring-light glow' }, selected: st.cover === 'ring', onPick: s => { s.cover = 'ring'; } }, { label: { en: 'Cover: daylight' }, selected: st.cover === 'day', onPick: s => { s.cover = 'day'; } }, { label: { en: (st.evidence ? '✓ ' : '') + 'Include the evidence slide' }, selected: st.evidence, onPick: s => { s.evidence = !s.evidence; } }],
        status: st.cover && !st.evidence ? { en: 'Without the evidence slide, the carousel only shows the most flattering light.' } : st.cover ? { en: 'Cover plus evidence: viewers see the glow and the reality.' } : null, tone: st.evidence ? 'ok' : 'warn',
        next: { label: { en: 'Write the verdict', hi: 'फ़ैसला लिखें' }, enabled: !!st.cover && st.evidence, onPick: go(5) } };
      if (st.i === 5) return { key: 'verdict', progress: pr(5), title: { en: 'Write the caption verdict', hi: 'कैप्शन में फ़ैसला लिखें' }, body: { en: 'Critical and undecided verdicts are welcome. Medical claims are not: a two-week diary cannot support them.', hi: 'आलोचना या अनिश्चित फ़ैसला चलेगा। मेडिकल दावे नहीं: दो हफ़्ते की डायरी उन्हें साबित नहीं कर सकती।' }, back: { onPick: go(4) },
        options: [['pos', 'Works for me so far: smoother after two weeks, one breakout I can’t explain. #Gifted'], ['neg', 'Not for me: the tingling put me off. #Gifted'], ['unsure', 'Too early to say after two weeks. Will update. #Gifted'], ['med', 'This serum clears acne and heals sensitive skin!']].map(([k, t]) => ({ label: { en: t }, selected: st.verdict === k, onPick: s => { s.verdict = k; if (k !== 'med') { s.i = 6; finishBeauty(c, s, this); } } })),
        status: st.verdict === 'med' ? { en: 'That is a medical claim. Your diary records how it felt, not a treatment result. Pick another caption.' } : null, tone: 'warn' };
      const card = A.defs.beauty._card;
      return { key: 'card', progress: [n, n], title: { en: 'Your carousel card', hi: 'आपका कैरोसेल कार्ड' }, body: { en: 'Same product, three lights, one honest record. Saved to your passport.', hi: 'एक प्रोडक्ट, तीन रोशनी, एक ईमानदार रिकॉर्ड। पासपोर्ट में सेव।' },
        visual: card ? (x, X, Y, W, Hh) => { const k2 = Math.min(W / card.width, Hh / card.height); x.drawImage(card, X + (W - card.width * k2) / 2, Y, card.width * k2, card.height * k2); } : null, visH: 640,
        options: [{ label: { en: 'Reshoot the booth', hi: 'फिर से शूट करें' }, onPick: s => { Object.assign(s, { i: 0, shots: {}, light: 'ring', diary: [], cover: null, evidence: false, verdict: null }); } }],
        extra: card ? [saveCardBtn(c, card, 'creator-night-carousel-card.png')] : null };
    },
    onClose() { this.light.intensity = 0; },
  });
  function finishBeauty(c, st, def) {
    const shots = def._shots || {}, strip = document.createElement('canvas'); strip.width = 1260; strip.height = 420; const x = strip.getContext('2d');
    ['ring', 'day', 'party'].forEach((k, j) => { if (shots[k]) x.drawImage(shots[k], j * 420, 0, 420, 420); x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(j * 420, 370, 420, 50); c.txt(x, LIGHTS[k].en + (k === st.cover ? ' · cover' : k === 'day' && st.evidence ? ' · evidence' : ''), j * 420 + 210, 404, 24, { align: 'center', w: 700 }); });
    const tone = { pos: 'pos', neg: 'neg', unsure: 'unsure' }[st.verdict];
    const card = makeCard(c, { kicker: 'Beauty · Carousel card', title: 'Dew Drop serum', image: strip, tone,
      rows: [['Shot under', 'Ring light · daylight · party light, same camera'], ['Diary entries', DIARY.filter(([k]) => st.diary.includes(k)).map(([, t]) => t.split(' · ')[0]).join(', ')], ['Carousel', 'Cover: ' + (st.cover === 'ring' ? 'ring-light glow' : 'daylight') + ' + evidence slide'], ['Claims avoided', 'No medical or “works for everyone” claims']],
      verdict: { pos: 'Works for me so far', neg: 'Not for me', unsure: 'Too early to say' }[tone], verdictSub: 'Based on two weeks of personal use · fictional product' });
    A.defs.beauty._card = card;
    A.complete('beauty', { title: 'Carousel card · Dew Drop', summary: 'Glow Booth: same serum under three lights with a dated diary; verdict “' + { pos: 'works for me so far', neg: 'not for me', unsure: 'too early to say' }[tone] + '”, no medical claims.', verdict: tone, revised: true, lines: st.diary });
  }

  window.__OTF_NICHE_HELPERS = { H, makeCard, saveCardBtn, ease, pulse };
})();
