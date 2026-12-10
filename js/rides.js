/* Rides v4 — one boarding region per attraction, a raised Hype Coaster station with a continuous
   ride (board → restraint → lift → crest → drop → return → disembark), a Trust Fall bungee drop with
   anchored cords, a playable Claim Dunk ball pit and a Collab Claw whose prize matches its grab.
   Desktop rides move the camera; headset rides move the XR rig so head tracking is never overridden. */
(() => {
  let c, clock = 0, active = null, lastFocus, ambientT = 18;
  const $ = id => document.getElementById(id);
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isXR = () => !!(c && c.XRS && c.XRS.active);
  const V3 = (x = 0, y = 0, z = 0) => new c.THREE.Vector3(x, y, z);
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  /* Boarding regions never overlap, and each arrival point sits inside its own region. [x0, z0, x1, z1] */
  const RIDES = {
    coaster: { label: 'Hype Coaster', hi: 'हाइप कोस्टर', file: 'trust_coaster', poster: 'poster_hype_coaster',
      region: [-27.8, -24.6, -22.1, -20.6], arrive: { x: -26.7, z: -22.6, yaw: -Math.PI / 2 }, pin: { x: -21, z: -22.2 },
      launch: { en: 'Board the Hype Coaster', hi: 'हाइप कोस्टर पर बैठें' } },
    fall: { label: 'Trust Fall', hi: 'ट्रस्ट फ़ॉल', file: 'trust_fall_bungee', poster: 'poster_trust_fall',
      region: [-19.6, -26.3, -13.6, -20.9], arrive: { x: -17, z: -23.2, yaw: 0 }, pin: { x: -17, z: -28.6 },
      launch: { en: 'Take the Trust Fall bungee drop', hi: 'ट्रस्ट फ़ॉल बंजी ड्रॉप लें' } },
    pit: { label: 'Claim Dunk', hi: 'क्लेम डंक', file: 'ball_pit_dunk', poster: 'poster_ball_pit_dunk',
      region: [-5.4, -21.4, 5.4, -10.6], arrive: { x: 0, z: -10.95, yaw: 0 }, pin: { x: 0, z: -16 },
      launch: { en: 'Claim Dunk · sort at the edge', hi: 'क्लेम डंक · किनारे से खेलें' } },
    collab: { label: 'Collab Claw', hi: 'कोलैब क्लॉ', file: 'entry_collab_claw', poster: 'poster_collab_claw',
      region: [8.2, 26.4, 12.8, 32.9], arrive: { x: 10.5, z: 32.4, yaw: 0 }, pin: { x: 10.5, z: 29 },
      launch: { en: 'Play the Collab Claw', hi: 'कोलैब क्लॉ खेलें' } },
  };
  const inRegion = (r, x, z) => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3];
  const regionAt = (x, z) => { for (const [id, r] of Object.entries(RIDES)) if (inRegion(r.region, x, z)) return id; return null; };

  const claims = [
    { short: '21-day diary', text: 'I used it for 21 days. Here is my diary, the ingredient list and the irritation I noticed.', proof: true, why: 'A bounded observation with a visible method and limitation helps viewers judge fit.' },
    { short: 'Miracle overnight', text: 'Miracle overnight results. Works for absolutely everyone.', proof: false, why: 'A universal result needs evidence across people. An enthusiastic caption cannot supply it.' },
    { short: '6 reposts · 1 source', text: 'The creator, brand and five repost accounts repeat the same statistic.', proof: false, why: 'Six repetitions can come from one source. Check independent evidence origins.' },
    { short: 'Dated batch report', text: 'A dated batch report supports the amount printed on this label.', proof: true, why: 'A traceable report can support this label fact. It does not establish every health benefit.' },
  ];
  const DILEMMAS = [
    { name: '#Gifted?', color: '#9B4FD1', q: 'A brand asks you to hide #Gifted.', a: 'Keep the disclosure visible', b: 'Pass on the collaboration', why: 'A gift is material context. Keep it clear, or decline the brief.' },
    { name: 'Paid praise?', color: '#F77737', q: 'A brand offers a bonus for a positive review before you try the product.', a: 'Ask for time to test it', b: 'Decline the promised praise', why: 'A fee can pay for your work. Your conclusion still needs your own experience.' },
    { name: 'Cropped context?', color: '#23B5A6', q: 'A travel brand wants the renovation removed from your review.', a: 'Show the full context', b: 'Pass on this brief', why: 'Viewers need the conditions that could change their decision.' },
  ];
  const note = (id, text) => (window.TrustLabs?.recordNote || window.TrustLabs?.saveNote)?.(id, text);
  let lastSay = '';
  const say = text => { if (text === lastSay) return; lastSay = text; if (isXR()) c.VRPanel?.toast?.(text); const cap = $('rideCaption'); if (cap) cap.textContent = text; };

  /* ---------- small geometry helpers ---------- */
  function group(name, x = 0, z = 0, parent) { const g = new c.THREE.Group(); g.name = name; g.position.set(x, 0, z); (parent || c.WORLD).add(g); return g; }
  function solid(g, w, h, d, x, y, z, mat = c.MAT.metal) { return c.mesh(c.rboxGeo(w, h, d, Math.min(.05, w / 3, h / 3, d / 3), 2), mat, g, x, y, z); }
  function tube(g, r, h, x, y, z, mat = c.MAT.alu) { return c.mesh(c.cylGeo(r, r, h, 12), mat, g, x, y, z); }
  function bar(g, a, b, r, mat = c.MAT.alu) {
    const T = c.THREE, dir = new T.Vector3().subVectors(b, a), o = c.mesh(c.cylGeo(r, r, dir.length(), 10), mat, g);
    o.position.copy(a).add(b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()); return o;
  }
  function setBar(o, a, b) { const d = new c.THREE.Vector3().subVectors(b, a), L = d.length(); o.position.copy(a).add(b).multiplyScalar(.5); o.scale.set(1, Math.max(.001, L), 1); o.quaternion.setFromUnitVectors(new c.THREE.Vector3(0, 1, 0), d.normalize()); }
  const palette = ['#833AB4', '#E1306C', '#ed896f', '#FCAF45'];
  function sign(g, text, w, y, z, onClick, x = 0, sub) {
    const s = new c.CanvasScreen({ name: 'ride_' + text, w, h: .48, ppm: 250, interactive: false, draw: (ctx, W, H) => {
      ctx.fillStyle = '#211b29'; ctx.fillRect(0, 0, W, H);
      const gr = ctx.createLinearGradient(0, 0, W, 0); palette.forEach((col, i) => gr.addColorStop(i / 3, col)); ctx.fillStyle = gr; ctx.fillRect(0, H - 5, W, 5);
      c.txt(ctx, text, W / 2, H * (sub ? .45 : .53), H * (sub ? .34 : .40), { align: 'center', base: 'middle', w: 700, maxW: W - 24 });
      if (sub) c.txt(ctx, sub, W / 2, H * .8, H * .17, { align: 'center', base: 'middle', w: 600, color: '#f1c9d9', maxW: W - 24 });
    } });
    s.mesh.position.set(x, y, z); g.add(s.mesh);
    if (onClick) { s.mesh.raycast = c.THREE.Mesh.prototype.raycast; c.setInteractable(s.mesh, { cue: () => text, onClick, reach: 6, outline: false }); }
    return s.mesh;
  }
  function plaque(g, id, x, z, ry = 0) {
    const p = RIDES[id], tex = new c.THREE.TextureLoader().load('assets/rides/' + p.poster + '.webp'); tex.colorSpace = c.THREE.SRGBColorSpace;
    const holder = new c.THREE.Group(); holder.position.set(x, 0, z); holder.rotation.y = ry; g.add(holder);
    const art = c.mesh(new c.THREE.PlaneGeometry(1.5, .837), new c.THREE.MeshBasicMaterial({ map: tex }), holder, 0, 1.18, 0);
    solid(holder, 1.57, .91, .06, 0, 1.18, -.04); tube(holder, .026, .85, 0, .56, -.03);
    c.setInteractable(art, { cue: () => p.label, onClick: () => open(id), reach: 4.6, outline: false });
    return holder;
  }

  /* ======================= HYPE COASTER ======================= */
  // Raised station on the open side of the arcade tent; the lift swings over the tent roof to clear the tower.
  const TRACK = [[-19.65, 2.75, -19.6], [-19.65, 2.75, -22.2], [-19.7, 2.85, -24.6], [-20.7, 5.0, -26.9], [-21.6, 8.6, -29.4], [-20.4, 13.6, -32.5],
    [-14, 20.5, -34.2], [-5, 23.4, -34.4], [1.5, 23.2, -34.4], [7, 19.5, -34.2], [13, 11, -33.2], [19.5, 6, -30], [22, 6.4, -25],
    [15.5, 12, -22.2], [6, 17, -20.4], [-5, 16, -20.4], [-12, 10, -18], [-16.6, 5.6, -16.4], [-19.0, 3.4, -17.2]];
  const CO = { curve: null, L: 0, uStation: 0, table: null, T: 0, pod: null, bar: null, s: 0, parked: true, run: null };
  function coasterTable(xrMode) {
    // Speed profile sampled from the station: dispatch roll, chain lift, slow crest, energy-based drop, brake run.
    const N = 900, L = CO.L, pts = [], g = 9.81; let yPeak = -1, sPeak = 0;
    for (let i = 0; i <= N; i++) { const s = L * i / N, p = CO.curve.getPointAt(((CO.uStation + s / L) % 1 + 1) % 1); pts.push({ s, y: p.y }); if (p.y > yPeak) { yPeak = p.y; sPeak = s; } }
    const vmax = xrMode ? 9 : 15.5; let t = 0; const out = [];
    for (let i = 0; i <= N; i++) {
      const { s, y } = pts[i]; let v;
      if (s < 4) v = 1.2 + s * .35;                         // dispatch roll-out
      else if (s < sPeak - 3) v = 3.6;                       // chain lift
      else if (s < sPeak + 3) v = 2.6;                       // crest: hold the view
      else v = Math.min(vmax, Math.sqrt(2.6 * 2.6 + 2 * g * .8 * Math.max(0, yPeak - y)));
      v = Math.min(v, .55 + (L - s) * .62);                 // brake run into the station
      if (i > 0) t += (s - out[i - 1].s) / Math.max(.35, (v + out[i - 1].v) / 2);
      out.push({ s, v, t, y });
    }
    return { rows: out, T: t, sPeak };
  }
  function sAtTime(tab, t) {
    const r = tab.rows; if (t <= 0) return 0; if (t >= tab.T) return CO.L;
    let lo = 0, hi = r.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (r[m].t < t) lo = m; else hi = m; }
    const a = r[lo], b = r[hi], k = (t - a.t) / Math.max(1e-6, b.t - a.t); return a.s + (b.s - a.s) * k;
  }
  function podPose(s) {
    const L = CO.L, u = ((CO.uStation + s / L) % 1 + 1) % 1, p = CO.curve.getPointAt(u), q = CO.curve.getPointAt((u + .004) % 1);
    return { p, q, u };
  }
  function buildCoaster() {
    const T = c.THREE, g = group('ride_coaster');
    CO.curve = new T.CatmullRomCurve3(TRACK.map(p => new T.Vector3(...p)), true, 'centripetal');
    CO.L = CO.curve.getLength();
    // Station parameter: nearest arc sample to the boarding point.
    let best = 1e9; for (let i = 0; i < 2000; i++) { const u = i / 2000, d = CO.curve.getPointAt(u).distanceTo(V3(...TRACK[1])); if (d < best) { best = d; CO.uStation = u; } }
    const metal = c.std('#8c8c99', { roughness: .32, metalness: .8 }), accent = c.std('#b85297', { emissive: '#d76aaa', emissiveIntensity: .55, roughness: .4 });
    for (const off of [-.38, .38]) {
      const rail = new T.CatmullRomCurve3(CO.curve.getSpacedPoints(420).map((p, i, arr) => { const n = arr[(i + 1) % arr.length].clone().sub(p).setY(0).normalize(); return p.clone().add(V3(-n.z * off, 0, n.x * off)); }), true);
      c.mesh(new T.TubeGeometry(rail, 420, .055, 7, true), metal, g);
    }
    const spine = new T.CatmullRomCurve3(CO.curve.getSpacedPoints(420).map(p => p.clone().add(V3(0, -.16, 0))), true);
    c.mesh(new T.TubeGeometry(spine, 420, .11, 8, true), metal, g);
    const glow = new T.CatmullRomCurve3(CO.curve.getSpacedPoints(420).map(p => p.clone().add(V3(0, -.03, 0))), true);
    c.mesh(new T.TubeGeometry(glow, 420, .018, 5, true), accent, g);
    // Supports: only where they stand clear of walkways, the tent and the tower.
    for (const [x, y, z] of TRACK) {
      if (y < 4.2 || (x < -21 && z < -24) || (Math.abs(x) < 12 && z > -22)) continue;
      tube(g, .085, y - .2, x, (y - .2) / 2, z, metal); solid(g, .7, .14, .7, x, .07, z, c.MAT.concrete); c.colCircle(x, z, .3, 'coasterFoot');
    }
    // Car (local +z = travel direction, local −x = rider's right): low nose so the seated eye line clears the shell.
    // The rider sits in the right-hand seat, which faces the festival along the crest.
    const pod = new T.Group(); pod.name = 'coasterPod'; pod.userData.dynamic = true; g.add(pod); CO.pod = pod;
    const shell = c.std('#712a67', { roughness: .29, metalness: .48 }), trim = c.std('#f2c4dd', { roughness: .35, metalness: .4 });
    solid(pod, 1.42, .32, 1.9, 0, .2, 0, shell);
    solid(pod, 1.36, .3, .14, 0, .46, .86, shell); solid(pod, 1.36, .05, .42, 0, .6, .7, shell);
    solid(pod, 1.36, .62, .12, 0, .66, -.88, shell); solid(pod, 1.44, .05, 1.94, 0, .37, 0, trim);
    for (const x of [-.34, .34]) { solid(pod, .56, .12, .62, x, .42, -.08, c.MAT.rubber); solid(pod, .56, .58, .1, x, .72, -.44, c.MAT.rubber); }
    for (const x of [-.64, .64]) solid(pod, .04, .02, 1.6, x, .40, 0, c.std('#ffd6ea', { emissive: '#ff7cc0', emissiveIntensity: 1.4 }));
    const lap = new T.Group(); lap.position.set(0, .86, -.3); pod.add(lap); CO.bar = lap;
    tube(lap, .028, 1.25, 0, 0, .32, c.MAT.alu).rotation.z = Math.PI / 2; for (const x of [-.58, .58]) bar(lap, V3(x, 0, 0), V3(x, 0, .32), .028, c.MAT.alu);
    lap.rotation.x = -1.15;
    // Raised station: deck, canopy, railings, stairs inside the tent.
    const st = group('coaster_station'), D0 = -24.7, D1 = -19.5, X0 = -21.75, X1 = -20.42, H = 2.68;
    solid(st, X1 - X0, .14, D1 - D0, (X0 + X1) / 2, H - .07, (D0 + D1) / 2, c.MAT.deck);
    for (const [x, z] of [[X0 + .1, D0 + .1], [X1 - .1, D0 + .1], [X0 + .1, D1 - .1], [X1 - .1, D1 - .1], [X1 - .1, (D0 + D1) / 2]]) tube(st, .07, H - .1, x, (H - .1) / 2, z, metal);
    for (const z of [D0 + .05, D1 - .05]) solid(st, X1 - X0, .05, .05, (X0 + X1) / 2, H + .95, z, c.MAT.alu);
    solid(st, .05, .05, D1 - D0, X0 + .03, H + .95, (D0 + D1) / 2, c.MAT.alu);
    solid(st, 2.3, .08, 6.0, -20.3, H + 2.65, -22.1, c.MAT.plum || shell); for (const z of [-24.9, -19.3]) tube(st, .05, 2.6, -21.65, H + 1.3, z, c.MAT.alu);
    sign(st, 'HYPE COASTER', 2.0, H + 2.38, -19.25, () => open('coaster'), -20.3, 'BOARD HERE · STEP-FREE VIEW AVAILABLE');
    c.addPlatform(X0, D0, X1, D1, H);
    // Stairs (west, inside the tent): fifteen steps, each its own floor height.
    const S0x = -21.75, S1x = -26.1, z0 = -23.25, z1 = -21.95, n = 15;
    for (let i = 0; i < n; i++) {
      const xa = S0x - (S0x - S1x) * i / n, xb = S0x - (S0x - S1x) * (i + 1) / n, h = H * (n - i - 0.5) / n;
      solid(st, Math.abs(xb - xa) + .02, .08, z1 - z0, (xa + xb) / 2, h, (z0 + z1) / 2, c.MAT.deck);
      c.PLATFORMS.unshift({ x0: Math.min(xa, xb), x1: Math.max(xa, xb), z0, z1, h: h + .04 });
    }
    for (const z of [z0 - .03, z1 + .03]) { bar(st, V3(S0x, H + .95, z), V3(S1x, 1.0, z), .025, c.MAT.alu); tube(st, .03, .95, S1x + .05, .5, z, c.MAT.alu); const sl = bar(st, V3(S0x, H - .12, z), V3(S1x, .02, z), .05, metal); sl.scale.x = 1; }
    // Rails + undercroft colliders keep feet on the stairs and the deck.
    c.colBox(S1x, z0 - .12, S0x, z0, 'stairRail'); c.colBox(S1x, z1, S0x, z1 + .12, 'stairRail');
    c.colBox(X0, D0 - .1, X1, D0, 'deckRail', { minFoot: 1.2 }); c.colBox(X0, D1, X1, D1 + .1, 'deckRail', { minFoot: 1.2 });
    c.colBox(X1, D0, X1 + .3, D1, 'deckEdge', { minFoot: 1.2 }); c.colBox(X0 - .12, D0, X0, z0, 'deckRail', { minFoot: 1.2 }); c.colBox(X0 - .12, z1, X0, D1, 'deckRail', { minFoot: 1.2 });
    c.colBox(X0, D0, X1 + .3, D1, 'stationUnder', { maxFoot: 1.2 });
    plaque(c.WORLD, 'coaster', -24.2, -21.15, Math.PI);
    c.TRAVEL.coaster = { x: RIDES.coaster.arrive.x, z: RIDES.coaster.arrive.z, yaw: RIDES.coaster.arrive.yaw };
    c.TRAVEL.arcade = { x: -23.4, z: -27.6, yaw: Math.PI / 2 };
    CO.table = coasterTable(false); CO.T = CO.table.T; CO.s = 0; placePod(0);
    CO.clearance = sweepClearance();
  }
  function placePod(s) { const { p, q } = podPose(s); CO.pod.position.copy(p); CO.pod.lookAt(q); return p; }
  function sweepClearance() {
    // Swept envelope check against trees (canopy cylinders) and the tent roof; offending trees are hidden.
    const env = 1.25, hidden = [], out = { minTree: Infinity, minRoof: Infinity, samples: 0 };
    const trees = c.TREES || [];
    for (let i = 0; i < 600; i++) {
      const p = CO.curve.getPointAt(i / 600); out.samples++;
      for (const t of trees) {
        const d = Math.hypot(p.x - t.x, p.z - t.z) - t.r * 1.4, top = t.h * .95 + t.r * .85;
        if (p.y - .4 < top) { out.minTree = Math.min(out.minTree, d); if (d < env && !hidden.includes(t)) hidden.push(t); }
      }
      if (p.x < -21.7 && p.x > -34.3 && p.z < -18.7 && p.z > -32.3) { const roof = 4 + 2.6 * (1 - Math.abs(p.z + 25.5) / 6.8); out.minRoof = Math.min(out.minRoof, p.y - .1 - roof); }
    }
    out.conflicts = hidden.map(t => ({ x: t.x, z: t.z })); if (hidden.length && c.hideTrees) c.hideTrees(hidden);
    return out;
  }

  /* ======================= TRUST FALL (bungee drop) ======================= */
  const FA = { g: null, seat: null, cords: [], winch: null, y: .47, vy: 0, phase: 'idle', t: 0, k: 28, damp: 1.2, sim: null };
  const FALL_X = -17, FALL_Z = -28.6, ANCHOR_Y = 8.42, REST = 2.2;
  function buildFall() {
    const T = c.THREE, g = group('ride_fall', FALL_X, FALL_Z); FA.g = g;
    const pad = c.std('#a34179', { roughness: .8 }), foam = c.std('#f39bc0', { roughness: .95 }), pink = c.std('#e6699d', { emissive: '#e6699d', emissiveIntensity: .5 });
    solid(g, 4.5, .35, 4.5, 0, .2, 0, pad); solid(g, 3.2, .26, 3.2, 0, .5, 0, foam);
    for (const x of [-2, 2]) for (const z of [-1.6, 1.6]) {
      tube(g, .075, 8.5, x, 4.25, z);
      for (let y = .35; y < 8.2; y += .55) bar(g, V3(x - .11, y, z), V3(x + .11, y + .5, z), .018);
      tube(g, .018, 8.2, x - .1, 4.2, z, pink); c.colCircle(FALL_X + x, FALL_Z + z, .17, 'towerFoot');
    }
    solid(g, 4.3, .22, 3.5, 0, 8.5, 0); sign(g, 'TRUST FALL · BUNGEE DROP', 4.25, 8.95, 1.8, null, 0, 'WHAT IS HOLDING UP YOUR CLAIM?');
    for (const depth of [-1.6, 1.6]) { const arch = new T.CatmullRomCurve3([V3(-2, 5.2, depth), V3(-1.8, 7.8, depth), V3(0, 8.7, depth), V3(1.8, 7.8, depth), V3(2, 5.2, depth)]); c.mesh(new T.TubeGeometry(arch, 32, .075, 8), c.MAT.alu, g); }
    for (const x of [-.5, .5]) { solid(g, .16, .12, .16, x, ANCHOR_Y + .02, 0, c.MAT.metal); }
    // Harness seat: back, seat, shoulder bars, foot rest.
    const seat = new T.Group(); seat.userData.dynamic = true; g.add(seat); FA.seat = seat;
    solid(seat, 1.1, .14, .62, 0, 0, 0, pad); solid(seat, 1.1, .82, .12, 0, .42, -.3, c.MAT.metal); solid(seat, 1.0, .05, .3, 0, -.42, .3, c.MAT.alu);
    for (const x of [-.42, .42]) { tube(seat, .025, .7, x, .36, .25, c.MAT.alu); solid(seat, .1, .1, .1, x, .92, -.25, c.MAT.metal); }
    // Cords: two elastic cords from the anchors to the shoulder rings; a winch cable for the hoist.
    const cordMat = c.std('#ffcf5c', { roughness: .5, emissive: '#b8781b', emissiveIntensity: .25 });
    for (const x of [-.5, .5]) { const segs = [c.mesh(c.cylGeo(.028, .028, 1, 8), cordMat, g), c.mesh(c.cylGeo(.028, .028, 1, 8), cordMat, g)]; segs.forEach(m => { m.userData.dynamic = true; }); FA.cords.push({ x, segs }); }
    FA.winch = c.mesh(c.cylGeo(.009, .009, 1, 6), c.MAT.alu, g); FA.winch.userData.dynamic = true;
    plaque(g, 'fall', 0, 3); c.addPlatform(FALL_X - 2.25, FALL_Z - 2.25, FALL_X + 2.25, FALL_Z + 2.25, .42);
    c.TRAVEL.fall = { x: RIDES.fall.arrive.x, z: RIDES.fall.arrive.z, yaw: 0 };
    setFall(.62, 0);
  }
  function setFall(y, slack) {
    FA.y = y; FA.seat.position.set(0, y, 0);
    for (const cd of FA.cords) {
      const a = V3(cd.x, ANCHOR_Y, 0), b = V3(cd.x * .84, y + .92, -.25), L = a.distanceTo(b);
      const sag = Math.max(0, REST - L) * .55 + (slack || 0), mid = a.clone().lerp(b, .5).add(V3(cd.x * .5 * sag, 0, .6 * sag));
      setBar(cd.segs[0], a, mid); setBar(cd.segs[1], mid, b);
    }
    setBar(FA.winch, V3(0, ANCHOR_Y, 0), V3(0, y + .5, -.3)); FA.winch.visible = FA.phase === 'hoist' || FA.phase === 'lower' || FA.phase === 'idle' || FA.phase === 'board';
  }
  function fallStep(dt) {
    // Spring-damper while the cords are taut; free flight otherwise. Thin evidence = soft cords.
    const b = FA.y + .92, len = ANCHOR_Y - b, stretch = len - REST;
    const acc = -9.81 + (stretch > 0 ? FA.k * stretch : 0) - FA.damp * FA.vy * (stretch > 0 ? 1 : .05);
    FA.vy += acc * dt; FA.y += FA.vy * dt; if (FA.y < .78) { FA.y = .78; FA.vy = Math.abs(FA.vy) * .35; }
  }

  /* ======================= CLAIM DUNK: one physical ball-pit game for every input =======================
     Six printed claim balls. Pick one up, read its evidence, throw that same ball at the hoop its evidence can support:
     PROOF (method and limits shown), CHECK (might be true, not shown yet) or HYPE (enthusiasm only).
     Mouse: press a ball, drag to aim, release — or click to hold, click to throw. Touch: drag from the ball, release — or
     tap, tap. Quest: squeeze and swing, release to let go — or trigger to hold, trigger to throw. The edge launcher sends
     the same ball on a clean arc. Every path ends in launch() → flight → score(), so progress and rewards are shared. */
  const DUNK = [
    { id: 'diary', short: '21-day diary', claim: '“I used it for 21 days.”', ev: 'Diary photos, the ingredient list and the irritation I noticed.', v: 'proof', why: 'A bounded observation with method and limits lets viewers judge fit for themselves.' },
    { id: 'batch', short: 'Dated batch report', claim: '“This batch has the amount on the label.”', ev: 'A dated lab report for this batch, linked in the caption.', v: 'proof', why: 'A traceable report can support this label fact. It does not prove every benefit.' },
    { id: 'derm', short: '“Derm approved”', claim: '“Dermatologist approved.”', ev: 'No name, no clinic, no date. Only the phrase.', v: 'check', why: 'It may be true, but nothing here lets you check it. Ask who, where and when.' },
    { id: 'sold', short: '“Sold out twice”', claim: '“Sold out twice this month!”', ev: 'A screenshot of a stock page with no date or source.', v: 'check', why: 'Popularity can be real and still say little about fit. The screenshot needs a date and a source.' },
    { id: 'miracle', short: 'Miracle overnight', claim: '“Miracle overnight results for everyone.”', ev: 'An enthusiastic caption. No method, no limits.', v: 'hype', why: 'A universal promise needs evidence across many people. A caption cannot supply it.' },
    { id: 'reposts', short: '6 reposts · 1 source', claim: '“Everyone is posting this statistic.”', ev: 'The creator, the brand and four repost pages share one unnamed source.', v: 'hype', why: 'Six repetitions of one origin are still one origin. Repetition is not independent evidence.' },
  ];
  const HOOPS = [
    { id: 'proof', label: 'PROOF', sub: 'METHOD + LIMITS SHOWN', color: '#43d39e' },
    { id: 'check', label: 'CHECK', sub: 'MIGHT BE TRUE · NOT SHOWN YET', color: '#ffc247' },
    { id: 'hype', label: 'HYPE', sub: 'ENTHUSIASM ONLY', color: '#ff8a3d' },
  ];
  const PIT = { x: 0, z: -16, R: 3.25, gap: .48, balls: [], held: null, mode: null, ctrl: null, hist: [], aim: null, hoops: HOOPS, deco: null, decoPos: [], splash: [], players: [], next: 0, done: false, rewarded: false, firstTry: 0, attempts: 0, score: [0, 0], pending: null, msg: '' };
  const arcs = () => [[PIT.gap, Math.PI - PIT.gap], [Math.PI + PIT.gap, Math.PI * 2 - PIT.gap]];   // θ from +z; openings face south (lawn path) and north
  const RACK = { x: PIT.x - 2.05, z: PIT.z + PIT.R + .9 }, CONSOLE = { x: PIT.x + 2.05, z: PIT.z + PIT.R + .9 };
  try { const s = JSON.parse(sessionStorage.getItem('otf_dunk_v5') || 'null'); if (s && s.rewarded) PIT.rewarded = true; } catch (e) { /* ignore */ }
  function buildPit() {
    const T = c.THREE, g = group('ride_pit', PIT.x, PIT.z); PIT.g = g;
    c.mesh(c.cylGeo(3.28, 3.28, .16, 64), c.MAT.rubber, g, 0, .08, 0);
    const glassMat = c.std('#a570bc', { transparent: true, opacity: .19, side: T.DoubleSide, depthWrite: false, roughness: .24 }), rimMat = c.std('#be719b', { roughness: .49 });
    for (const [a0, a1] of arcs()) {
      c.mesh(new T.CylinderGeometry(PIT.R, PIT.R, 1.0, 40, 1, true, a0, a1 - a0), glassMat, g, 0, .66, 0);
      const pts = []; for (let i = 0; i <= 40; i++) { const t = a0 + (a1 - a0) * i / 40; pts.push(V3(Math.sin(t) * PIT.R, 1.18, Math.cos(t) * PIT.R)); }
      c.mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 60, .12, 8), rimMat, g);
      for (const t of [a0, a1]) { tube(g, .07, 1.2, Math.sin(t) * PIT.R, .6, Math.cos(t) * PIT.R, c.MAT.alu); c.mesh(new T.SphereGeometry(.11, 12, 8), c.MAT.bulb, g, Math.sin(t) * PIT.R, 1.25, Math.cos(t) * PIT.R); }
      for (let i = 0; i < 12; i++) { const t = a0 + (i + .5) * (a1 - a0) / 12; c.colCircle(PIT.x + Math.sin(t) * PIT.R, PIT.z + Math.cos(t) * PIT.R, .2, 'pitRim'); }
    }
    for (const dir of [1, -1]) { const ramp = solid(g, 2.2, .1, .7, 0, .1, dir * (PIT.R + .2), c.MAT.deck); ramp.rotation.x = dir * .08; }
    c.addPlatform(PIT.x - 2.7, PIT.z - 2.7, PIT.x + 2.7, PIT.z + 2.7, .16);
    // Decorative pool: instanced, cheap. The six claim balls are simulated separately; landings ripple the pool.
    const n = 360, deco = new T.InstancedMesh(new T.SphereGeometry(.115, 10, 7), new T.MeshStandardMaterial({ roughness: .3, metalness: .1 }), n); g.add(deco); PIT.deco = deco;
    const m = new T.Matrix4();
    for (let i = 0; i < n; i++) { const a = i * 2.399963, r = Math.sqrt((i + .5) / n) * 2.95, v = V3(Math.cos(a) * r, .27 + (i % 3) * .075, Math.sin(a) * r); PIT.decoPos.push(v); m.makeTranslation(v.x, v.y, v.z); deco.setMatrixAt(i, m); deco.setColorAt(i, new T.Color(palette[i % 4])); }
    deco.instanceMatrix.setUsage(T.DynamicDrawUsage);
    const ring = (h, x, y, z) => {
      const mat = c.std(h.color, { emissive: h.color, emissiveIntensity: .6, roughness: .4 });
      const r = c.mesh(new T.TorusGeometry(.4, .035, 8, 32), mat, g, x, y, z); r.rotation.x = Math.PI / 2;
      for (let j = 0; j < 12; j++) { const a = j * Math.PI / 6, nx = a + .33; bar(g, V3(x + Math.cos(a) * .37, y - .02, z + Math.sin(a) * .37), V3(x + Math.cos(nx) * .24, y - .47, z + Math.sin(nx) * .24), .005, c.MAT.cream); }
      h.mat = mat; h.c = V3(PIT.x + x, y, PIT.z + z); h.flash = 0; h.count = 0;
    };
    const tally = (h, x, y, z, ry) => { const holder = new T.Group(); holder.position.set(x, y, z); holder.rotation.y = ry; g.add(holder); h.dots = [0, 1].map(i => { const dm = c.std('#2a2230', { emissive: h.color, emissiveIntensity: 0, roughness: .5 }); c.mesh(new T.SphereGeometry(.055, 12, 8), dm, holder, (i - .5) * .18, 0, .04); return dm; }); };
    // PROOF hangs on the west pole, HYPE on the east pole; CHECK hangs from a gantry over the north mouth (walkway stays clear).
    [[HOOPS[0], -1], [HOOPS[2], 1]].forEach(([h, side]) => {
      const x = side * 3.45;
      tube(g, .07, 3.0, x + side * .35, 1.5, 0, c.MAT.alu); solid(g, .5, .06, .06, x + side * .1, 2.42, 0, c.MAT.alu);
      ring(h, x - side * .1, 2.42, 0);
      const board = sign(g, h.label, 1.1, 3.05, 0, null, x + side * .32, h.sub); board.rotation.y = -side * Math.PI / 2;
      tally(h, x + side * .30, 2.7, 0, -side * Math.PI / 2);
      c.colCircle(PIT.x + x + side * .35, PIT.z, .16, 'hoopPole');
    });
    { const h = HOOPS[1], zN = -(PIT.R + .08);
      for (const sx of [-1.78, 1.78]) { tube(g, .07, 3.4, sx, 1.7, zN, c.MAT.alu); c.colCircle(PIT.x + sx, PIT.z + zN, .14, 'hoopPole'); }
      solid(g, 3.7, .1, .1, 0, 3.38, zN, c.MAT.alu); tube(g, .025, .55, 0, 3.08, zN, c.MAT.alu);
      ring(h, 0, 2.62, zN);
      sign(g, h.label, 1.4, 3.72, zN, null, 0, h.sub);
      tally(h, 0, 3.36, zN + .08, 0);
    }
    // Rack (south mouth, west): six printed claim balls. Progress board above it.
    const rack = group('pit_rack', RACK.x, RACK.z); solid(rack, 1.95, .08, .42, 0, .92, 0, c.MAT.deck); for (const x of [-.85, .85]) tube(rack, .03, .9, x, .45, 0, c.MAT.alu);
    for (const x of [-.8, .8]) tube(rack, .03, 1.62, x, 1.72, -.2, c.MAT.alu);   // posts stand behind the board
    c.colBox(RACK.x - 1.0, RACK.z - .25, RACK.x + 1.0, RACK.z + .25, 'pitRack');
    PIT.board = new c.CanvasScreen({ name: 'dunk_board', w: 1.7, h: .74, ppm: 420, draw: drawBoard, cue: () => 'Claim Dunk' }); PIT.board.mesh.position.set(RACK.x, 2.12, RACK.z - .1); c.WORLD.add(PIT.board.mesh);
    DUNK.forEach((cl, i) => {
      const ball = c.mesh(new T.SphereGeometry(.135, 24, 16), new T.MeshStandardMaterial({ map: ballTexture(cl, i), roughness: .35 }), c.WORLD);
      const home = V3(RACK.x - .75 + i * .3, 1.1, RACK.z);
      const b = { i, claim: cl, mesh: ball, home, pos: home.clone(), vel: V3(), state: 'rack', t: 0, scored: null, sorted: false, tries: 0, landed: false };
      ball.position.copy(home); ball.userData.noCull = true;
      c.setInteractable(ball, { cue: () => 'Pick up “' + cl.short + '” · drag to aim, release to throw', onClick: () => pickBall(b, 'aim'), enabled: () => b.state === 'rack' && !PIT.held, reach: 4.6, drag: dragFor(b) });
      PIT.balls.push(b);
    });
    PIT.marker = c.mesh(new T.TorusGeometry(.17, .012, 6, 28), c.std('#fff1c2', { emissive: '#fff1c2', emissiveIntensity: .9 }), c.WORLD); PIT.marker.rotation.x = Math.PI / 2; PIT.marker.userData.noCull = true; PIT.marker.raycast = () => {};
    // Edge launcher (south mouth, east): the same balls, the same hoops, no throwing needed.
    const con = group('dunk_console', CONSOLE.x, CONSOLE.z); solid(con, .95, 1.0, .42, 0, .5, 0, c.MAT.deck); solid(con, .3, .06, .3, 0, 1.03, -.02, c.MAT.alu);
    c.colBox(CONSOLE.x - .5, CONSOLE.z - .23, CONSOLE.x + .5, CONSOLE.z + .23, 'dunkConsole');
    PIT.cradle = V3(CONSOLE.x, 1.2, CONSOLE.z - .02);
    PIT.console = new c.CanvasScreen({ name: 'dunk_console', w: .98, h: .62, ppm: 560, draw: drawConsole, cue: () => 'Edge launcher' }); PIT.console.mesh.position.set(CONSOLE.x, 1.42, CONSOLE.z + .18); PIT.console.mesh.rotation.x = -.42; c.WORLD.add(PIT.console.mesh);
    // Trajectory preview and the held-ball card (world-space for headsets).
    PIT.preview = new T.InstancedMesh(new T.SphereGeometry(.028, 8, 6), new T.MeshBasicMaterial({ color: '#fff4d6', transparent: true, opacity: .85, depthWrite: false }), 28); PIT.preview.count = 0; PIT.preview.visible = false; PIT.preview.frustumCulled = false; PIT.preview.userData.noCull = true; PIT.preview.raycast = () => {}; c.WORLD.add(PIT.preview);
    PIT.card = new c.CanvasScreen({ name: 'dunk_hand_card', w: .36, h: .17, ppm: 900, interactive: false, draw: drawHandCard }); PIT.card.mesh.visible = false; PIT.card.mesh.userData.noCull = true; c.WORLD.add(PIT.card.mesh);
    plaque(g, 'pit', 4.25, 2.2, -.5);
    for (const person of Object.values(c.people)) if (person !== c.self.p && Math.hypot(person.pos.x - PIT.x, person.pos.z - PIT.z) < 4.1) person.teleport(person.pos.x < 0 ? -5 : 5, person.pos.z, person.yaw);
    c.TRAVEL.pit = { x: RIDES.pit.arrive.x, z: RIDES.pit.arrive.z, yaw: 0 };
    nextBall(0);
  }
  function ballTexture(cl, i) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const x = cv.getContext('2d');
    x.fillStyle = palette[i % 4]; x.fillRect(0, 0, 512, 256); x.fillStyle = 'rgba(255,255,255,.92)'; x.fillRect(0, 92, 512, 72);
    c.txt(x, cl.short.toUpperCase(), 256, 130, 32, { align: 'center', base: 'middle', w: 800, color: '#1a1422', maxW: 250 });
    c.txt(x, cl.short.toUpperCase(), 0, 130, 32, { align: 'center', base: 'middle', w: 800, color: '#1a1422', maxW: 200 });
    const t = new c.THREE.CanvasTexture(cv); t.colorSpace = c.THREE.SRGBColorSpace; return t;
  }
  const rackBalls = () => PIT.balls.filter(b => b.state === 'rack' && !b.sorted);
  function nextBall(step) {
    const list = rackBalls(); if (!list.length) { PIT.next = -1; PIT.marker.visible = false; PIT.console?.invalidate(); return; }
    let k = Math.max(0, list.findIndex(b => b.i === PIT.next)); if (list.every(b => b.i !== PIT.next)) k = 0; else k = (k + step + list.length) % list.length;
    PIT.next = list[k].i; PIT.marker.visible = true; PIT.marker.position.set(list[k].home.x, list[k].home.y - .13, list[k].home.z); PIT.console?.invalidate();
  }
  function dragFor(b) {
    return {
      start(ev) { if (b.state !== 'rack' || PIT.held || PIT.pending) return false; pickBall(b, ev.src === 'xr' ? 'grip' : 'drag', ev.ctrl); PIT.aim = ev.ray; return true; },
      move(ev) { if (PIT.held === b && PIT.mode === 'drag') PIT.aim = ev.ray; },
      end(ev) {
        if (PIT.held !== b) return;
        if (ev.cancelled) { putBack(b, 'cancel'); return; }
        if (PIT.mode === 'grip') { throwFromGrip(); return; }
        if (ev.moved < 8 && ev.held < 380) { PIT.mode = 'aim'; showCard(b); return; }   // a click or tap keeps it in hand
        throwAlong(ev.ray, .9);
      },
    };
  }
  function pickBall(b, mode, ctrl) {
    if (PIT.held || b.state !== 'rack' || PIT.pending) return false;
    PIT.held = b; PIT.mode = mode; PIT.ctrl = ctrl || null; PIT.hist = []; PIT.aim = null; b.state = 'held';
    c.Held?.take({ id: 'dunk-ball', kind: 'claim ball', release: reason => putBack(b, reason) });
    c.Sound.play('select'); showCard(b); if (PIT.next === b.i) nextBall(1); return true;
  }
  function putBack(b, reason) {
    if (PIT.held === b) { PIT.held = null; PIT.mode = null; PIT.ctrl = null; c.Held?.clear('dunk-ball'); }
    b.state = 'rack'; b.pos.copy(b.home); b.vel.set(0, 0, 0); b.mesh.position.copy(b.home); b.mesh.visible = true; hideAim();
    if (reason === 'left' || reason === 'travel') c.toast('The claim ball went back to the rack.');
    if (PIT.next < 0) nextBall(0);
  }
  function hideAim() { PIT.preview.visible = false; PIT.card.mesh.visible = false; const el = $('dunkCard'); if (el) el.classList.add('hidden'); }
  function showCard(b) {
    let el = $('dunkCard');
    if (!el) { el = document.createElement('div'); el.id = 'dunkCard'; el.className = 'dunk-card hidden'; el.setAttribute('role', 'status'); el.innerHTML = '<b></b><span></span><small></small><button type="button" class="btn">Put back</button>'; document.body.append(el); el.querySelector('button').onclick = () => { if (PIT.held) putBack(PIT.held, 'cancel'); }; }
    const touch = c.isTouch?.() || false;
    el.querySelector('b').textContent = b.claim.claim; el.querySelector('span').textContent = 'Evidence shown: ' + b.claim.ev;
    el.querySelector('small').textContent = PIT.mode === 'aim' ? (touch ? 'Tap where to throw: PROOF left, CHECK ahead, HYPE right.' : 'Aim with the pointer and click to throw: PROOF left, CHECK ahead, HYPE right.') : 'Aim at PROOF (left), CHECK (ahead) or HYPE (right) and release.';
    el.classList.toggle('hidden', isXR()); PIT.card.invalidate();
  }
  function wrapTxt(ctx, text, x, y, maxW, size, lh, maxLines, o = {}) {
    c.txt(ctx, '', 0, 0, size, o); const lines = c.wrapLines ? c.wrapLines(ctx, text, maxW) : [text];
    lines.slice(0, maxLines).forEach((l, i) => c.txt(ctx, l, x, y + i * lh, size, Object.assign({ maxW }, o)));
  }
  function drawHandCard(ctx, W, H) {
    const b = PIT.held; ctx.fillStyle = 'rgba(24,18,30,.94)'; c.rrect(ctx, 0, 0, W, H, 18); ctx.fill(); if (!b) return;
    c.txt(ctx, b.claim.claim, 18, 46, 30, { w: 800, maxW: W - 36 });
    wrapTxt(ctx, 'Evidence: ' + b.claim.ev, 18, 86, W - 36, 23, 28, 3, { color: '#f1d9e6' });
  }
  function ballistic(from, P, Tmax = 1.2) {
    const d = Math.hypot(P.x - from.x, P.z - from.z), T = Math.min(Tmax, Math.max(.55, d / 5.6));
    return V3((P.x - from.x) / T, (P.y - from.y + .5 * 9.81 * T * T) / T, (P.z - from.z) / T);
  }
  function aimSolve(from, ray, assist) {
    // Throw where the visitor points: the ray meets the hoop-height plane, else 6 m out. Assist only near a hoop.
    const o = ray.o, d = ray.d.clone().normalize(); let P;
    if (d.y > .03) { const t = (2.5 - o.y) / d.y; P = o.clone().addScaledVector(d, t > 0 && t < 13 ? t : 6); } else P = o.clone().addScaledVector(d, 6);
    let best = null, bd = .95;
    for (const h of HOOPS) { const w = h.c.clone().sub(o), along = w.dot(d); if (along < 1) continue; const perp = w.addScaledVector(d, -along).length(); if (perp < bd) { bd = perp; best = h; } }
    const v = ballistic(from, P);
    if (best && assist > 0) v.lerp(ballistic(from, best.c.clone().add(V3(0, -.04, 0))), assist * (1 - .45 * bd / .95));
    return { v, target: best };
  }
  function launch(b, v) {
    if (PIT.held === b) { PIT.held = null; PIT.mode = null; PIT.ctrl = null; c.Held?.clear('dunk-ball'); }
    b.state = 'fly'; b.t = 0; b.scored = null; b.landed = false; b.vel.copy(v); PIT.attempts++; hideAim(); c.Sound.play('whoosh');
  }
  function throwAlong(ray, assist) { const b = PIT.held; if (!b) return; launch(b, aimSolve(b.pos, ray, assist).v); }
  function throwFromGrip() {
    const b = PIT.held; if (!b) return; const h = PIT.hist, a = h[0], z = h[h.length - 1]; let v = V3(0, 1.5, -3);
    if (a && z && z.t > a.t) v = z.p.clone().sub(a.p).multiplyScalar(1.3 / (z.t - a.t));
    if (v.length() < 1.2) { putBack(b, 'drop'); return; }   // let go without a throw: the ball goes back to the rack
    const hv = V3(v.x, 0, v.z); let best = null, ba = .42;
    for (const hp of HOOPS) { const to = V3(hp.c.x - b.pos.x, 0, hp.c.z - b.pos.z); const ang = hv.angleTo(to); if (to.length() < 9 && ang < ba) { ba = ang; best = hp; } }
    if (best && v.length() > 2) v.lerp(ballistic(b.pos, best.c.clone().add(V3(0, -.04, 0))), .55);
    launch(b, v);
  }
  function launchFromConsole(h) {
    if (PIT.held || PIT.pending || PIT.balls.some(b => b.state === 'fly')) { c.toast('One ball at a time — wait for this one to land.'); return; }
    const b = PIT.balls.find(x => x.i === PIT.next && x.state === 'rack'); if (!b) return;
    b.state = 'held'; PIT.pending = { b, h, t: .45 }; b.pos.copy(PIT.cradle); b.mesh.position.copy(PIT.cradle); c.Sound.play('select'); nextBall(1);
  }
  function wrongWhy(cl, h) {
    const k = cl.v + '>' + h.id;
    return ({
      'check>hype': 'Not hype — nothing shows it is false. It needs checking. ',
      'check>proof': 'Not proof yet — it might be true, but nothing here lets you check it. ',
      'proof>check': 'This one shows its method and limits — that is evidence you can use. ',
      'proof>hype': 'There is real evidence here, even if it sounds enthusiastic. ',
      'hype>proof': 'Confident is not the same as shown. ',
      'hype>check': 'Close — but a universal promise or one recycled source stays hype until shown otherwise. ',
    })[k] || '';
  }
  function score(b, h) {
    if (b.scored) return; b.scored = h.id; b.tries++; const ok = h.id === b.claim.v; h.flash = 1.6;
    if (ok) { b.sorted = true; PIT.score[0]++; if (b.tries === 1) PIT.firstTry++; h.count = Math.min(2, h.count + 1); h.dots.forEach((m, i) => { m.emissiveIntensity = i < h.count ? 1.4 : 0; }); }
    else PIT.score[1]++;
    const msg = ok ? '✓ ' + h.label + '. ' + b.claim.why : '↺ ' + h.label + '? ' + wrongWhy(b.claim, h) + b.claim.why + ' The ball rolls back to the rack.';
    PIT.msg = msg; c.toast(msg, ok ? 'ok' : ''); say(msg); c.Sound.play(ok ? 'stamp' : 'deny'); c.XRIO?.pulse?.(ok ? .6 : .3, ok ? 70 : 40);
    if (ok) note('pit', 'Claim Dunk: “' + b.claim.short + '” → ' + h.label + '. ' + b.claim.why);
    for (const p of PIT.players) p.once?.(ok ? 'cheer' : 'shrug');
    PIT.board.invalidate();
    if (PIT.balls.every(x => x.sorted)) complete();
  }
  function complete() {
    if (PIT.done) return; PIT.done = true; PIT.board.invalidate(); c.Sound.play('stamp');
    const line = 'Six claims sorted (' + PIT.firstTry + ' on the first throw). Evidence strength is not the same as truth: PROOF shows method and limits, CHECK might be true but is not shown yet, HYPE asks you to trust enthusiasm.';
    c.toast('Claim Dunk complete · ' + PIT.firstTry + '/6 first try', 'ok');
    if (!PIT.rewarded) { PIT.rewarded = true; note('pit', line); try { sessionStorage.setItem('otf_dunk_v5', JSON.stringify({ rewarded: true, firstTry: PIT.firstTry })); } catch (e) { /* ignore */ } }
    for (const p of PIT.players) p.once?.('cheer');
  }
  function replay() {
    if (PIT.held || PIT.pending || PIT.balls.some(b => b.state === 'fly')) return;
    PIT.balls.forEach(b => { b.sorted = false; b.tries = 0; putBack(b, 'reset'); }); HOOPS.forEach(h => { h.count = 0; h.dots.forEach(m => { m.emissiveIntensity = 0; }); });
    PIT.done = false; PIT.firstTry = 0; PIT.attempts = 0; PIT.score = [0, 0]; PIT.msg = ''; nextBall(0); PIT.board.invalidate();
  }
  function drawBoard(ctx, W, H, s) {
    ctx.fillStyle = '#1d1726'; ctx.fillRect(0, 0, W, H);
    const gr = ctx.createLinearGradient(0, 0, W, 0); palette.forEach((col, i) => gr.addColorStop(i / 3, col)); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, 8);
    c.txt(ctx, 'CLAIM DUNK', 26, 58, 40, { w: 800 }); c.txt(ctx, 'Throw each claim at what its evidence can support', 26, 96, 21, { color: '#f1c9d9', maxW: W - 52 });
    const cw = (W - 52 - 20) / 3, ch = 58;
    PIT.balls.forEach((b, i) => {
      const x = 26 + (i % 3) * (cw + 10), y = 118 + Math.floor(i / 3) * (ch + 10), hp = HOOPS.find(h => h.id === b.claim.v);
      ctx.fillStyle = b.sorted ? hp.color : 'rgba(255,255,255,.08)'; c.rrect(ctx, x, y, cw, ch, 12); ctx.fill();
      c.txt(ctx, b.claim.short, x + 14, y + 26, 19, { w: 700, color: b.sorted ? '#17121d' : '#ffffff', maxW: cw - 28 });
      c.txt(ctx, b.sorted ? '✓ ' + hp.label : (b.state === 'fly' ? 'in the air…' : 'to sort'), x + 14, y + 47, 15, { color: b.sorted ? '#17121d' : '#cdbfd8', maxW: cw - 28 });
    });
    const sorted = PIT.balls.filter(b => b.sorted).length;
    if (PIT.done) { c.txt(ctx, 'Round complete · ' + PIT.firstTry + '/6 on the first throw', 26, H - 26, 21, { w: 700, color: '#bff5dc', maxW: W - 250 }); c.uiBtn(ctx, s, 'again', W - 206, H - 60, 180, 46, 'Play again', { onClick: () => replay() }); }
    else c.txt(ctx, sorted + ' of 6 sorted · PROOF left · CHECK ahead · HYPE right', 26, H - 26, 20, { color: '#f7e8ef', maxW: W - 52 });
  }
  function drawConsole(ctx, W, H, s) {
    ctx.fillStyle = '#211b29'; ctx.fillRect(0, 0, W, H);
    c.txt(ctx, 'EDGE LAUNCHER', 22, 40, 26, { w: 800 }); c.txt(ctx, 'Same balls, same hoops. No throwing needed.', 22, 70, 17, { color: '#f1c9d9', maxW: W - 44 });
    const b = PIT.balls.find(x => x.i === PIT.next);
    if (!b) { c.txt(ctx, PIT.done ? 'All six sorted. Play again from the board.' : 'Every ball is in play — wait for it to land.', 22, 124, 20, { maxW: W - 44 }); return; }
    c.uiBtn(ctx, s, 'prev', 18, 86, 54, 48, '‹', { onClick: () => nextBall(-1), kind: 'ghost', cue: 'Previous claim' }); c.uiBtn(ctx, s, 'next', W - 72, 86, 54, 48, '›', { onClick: () => nextBall(1), kind: 'ghost', cue: 'Next claim' });
    c.txt(ctx, b.claim.claim, W / 2, 116, 21, { align: 'center', w: 700, maxW: W - 160 });
    wrapTxt(ctx, 'Evidence: ' + b.claim.ev, W / 2, 150, W - 60, 17, 22, 2, { align: 'center', color: '#e9dbe6' });
    const bw = (W - 44 - 24) / 3;
    const busy = !!(PIT.held || PIT.pending || PIT.balls.some(x => x.state === 'fly'));
    HOOPS.forEach((h, i) => c.uiBtn(ctx, s, 'hoop_' + h.id, 22 + i * (bw + 12), H - 104, bw, 84, h.label, { onClick: () => launchFromConsole(h), kind: 'light', disabled: busy, cue: 'Launch into ' + h.label }));
  }
  function handPos(out) {
    if (isXR() && PIT.ctrl) return PIT.ctrl.getWorldPosition(out);
    if (c.thirdPerson?.()) { const yw = c.player.yaw, fx = -Math.sin(yw), fz = -Math.cos(yw); return out.set(c.player.x + fx * .4 + Math.cos(yw) * .22, (c.ground ? c.ground(c.player.x, c.player.z) : 0) + 1.25, c.player.z + fz * .4 - Math.sin(yw) * .22); }
    return out.copy(c.camera.localToWorld(V3(.3, -.3, -.8)));   // lower right, at a held-ball distance
  }
  let _pv = null, _pm = null;
  function updatePreview() {
    if (!_pm) { _pv = V3(); _pm = new c.THREE.Matrix4(); }
    const b = PIT.held; if (!b) { PIT.preview.visible = false; return; }
    let ray = null;
    if (PIT.mode === 'drag') ray = PIT.aim; else if (PIT.mode === 'aim') { if (isXR() && PIT.ctrl) { const r = c.controllerRay(PIT.ctrl); ray = { o: r.o, d: r.d }; } else if (!(c.isTouch?.())) ray = c.aimRay?.(); }
    if (!ray) { PIT.preview.visible = false; return; }
    const { v } = aimSolve(b.pos, ray, PIT.mode === 'aim' && isXR() ? .85 : .9), p = b.pos.clone(), vel = v.clone(); let n = 0;
    for (let i = 0; i < 28 && p.y > .25; i++) { for (let k = 0; k < 3; k++) { vel.y -= 9.81 * .018; p.addScaledVector(vel, .018); } _pm.makeTranslation(p.x, p.y, p.z); PIT.preview.setMatrixAt(n++, _pm); }
    PIT.preview.count = n; PIT.preview.instanceMatrix.needsUpdate = true; PIT.preview.visible = n > 1;
  }
  function pitStep(dt) {
    const T = c.THREE; if (!_pv) { _pv = V3(); _pm = new T.Matrix4(); }
    if (PIT.pending) { PIT.pending.t -= dt; if (PIT.pending.t <= 0) { const { b, h } = PIT.pending; PIT.pending = null; launch(b, ballistic(b.pos, h.c.clone().add(V3(0, -.04, 0)))); } }
    for (const b of PIT.balls) {
      if (b.state === 'held' && PIT.held === b) {
        handPos(_pv); b.pos.lerp(_pv, isXR() ? .6 : 1); if (PIT.mode === 'grip') { PIT.hist.push({ p: _pv.clone(), t: clock }); if (PIT.hist.length > 8) PIT.hist.shift(); }
        b.mesh.position.copy(b.pos); continue;
      }
      if (b.state !== 'fly') continue;
      b.t += dt;
      for (let k = 0; k < 4; k++) {
        const h4 = dt / 4, prev = b.pos.clone(); b.vel.y -= 9.81 * h4; b.pos.addScaledVector(b.vel, h4);
        // Score where the path actually crosses the rim plane (interpolated), once per flight.
        for (const hp of HOOPS) if (!b.scored && prev.y > hp.c.y && b.pos.y <= hp.c.y) { const f = (prev.y - hp.c.y) / Math.max(1e-6, prev.y - b.pos.y), cx = prev.x + (b.pos.x - prev.x) * f, cz = prev.z + (b.pos.z - prev.z) * f; if (Math.hypot(cx - hp.c.x, cz - hp.c.z) < .36) score(b, hp); }
      }
      const dx = b.pos.x - PIT.x, dz = b.pos.z - PIT.z, r = Math.hypot(dx, dz), inside = r < PIT.R;
      const floor = (inside ? .48 : 0) + .135;
      if (b.pos.y < floor) { if (!b.landed && inside) { PIT.splash.push({ x: dx, z: dz, t: 0 }); if (PIT.splash.length > 4) PIT.splash.shift(); } b.landed = true; b.pos.y = floor; b.vel.y = Math.abs(b.vel.y) * (inside ? .25 : .45); b.vel.x *= .7; b.vel.z *= .7; }
      if (b.pos.y < 1.2 && Math.abs(r - PIT.R) < .14) { const th = Math.atan2(dx, dz), onWall = arcs().some(([a0, a1]) => { const t = (th + Math.PI * 2) % (Math.PI * 2); return t > a0 && t < a1; }); if (onWall) { const nx = dx / r, nz = dz / r, vn = b.vel.x * nx + b.vel.z * nz; if ((inside && vn > 0) || (!inside && vn < 0)) { b.vel.x -= 1.6 * vn * nx; b.vel.z -= 1.6 * vn * nz; } } }
      b.mesh.position.copy(b.pos); b.mesh.rotation.x += b.vel.z * dt * 4; b.mesh.rotation.z -= b.vel.x * dt * 4;
      const resting = b.vel.lengthSq() < .09 && b.pos.y <= floor + .02;
      if ((resting && b.t > 1.0) || b.t > 6 || Math.hypot(dx, dz) > 14) {
        if (b.sorted) { b.state = 'sorted'; b.mesh.visible = false; }
        else { if (!b.scored) { PIT.msg = 'Missed — the ball rolls back to the rack. Try again, or use the edge launcher.'; c.toast(PIT.msg); } putBack(b, 'miss'); }
        PIT.board.invalidate(); if (PIT.next < 0) nextBall(0);
      }
    }
    if (PIT.held && Math.hypot(c.player.x - PIT.x, c.player.z - PIT.z) > 10 && !isXR()) putBack(PIT.held, 'left');
    updatePreview();
    if (PIT.held && isXR()) { const cm = PIT.card.mesh; cm.visible = true; cm.position.copy(PIT.held.pos).add(V3(0, .2, 0)); cm.lookAt(c.renderer.xr.getCamera().getWorldPosition(V3())); }
    HOOPS.forEach(h => { h.flash = Math.max(0, h.flash - dt); h.mat.emissiveIntensity = .6 + h.flash * 2.2; });
    const near = Math.hypot(c.player.x - PIT.x, c.player.z - PIT.z) < 4.2;
    PIT.splash.forEach(s => { s.t += dt; }); while (PIT.splash.length && PIT.splash[0].t > 1.2) PIT.splash.shift();
    if (PIT.deco && (near || PIT.splash.length || PIT.balls.some(b => b.state === 'fly'))) {
      const m = new T.Matrix4(), amt = near ? .04 : .015;
      PIT.decoPos.forEach((v, i) => {
        let lift = 0; for (const s of PIT.splash) { const d = Math.hypot(v.x - s.x, v.z - s.z); if (d < .75) lift += .16 * Math.exp(-s.t * 4) * (1 - d / .75) * Math.abs(Math.sin(s.t * 14 + i)); }
        m.makeTranslation(v.x + Math.sin(clock * 2 + i) * amt, v.y + Math.abs(Math.sin(clock * 2 + i)) * amt + lift, v.z); PIT.deco.setMatrixAt(i, m);
      });
      PIT.deco.instanceMatrix.needsUpdate = true;
    }
  }

  /* ======================= COLLAB CLAW ======================= */
  const CL = { g: null, claw: null, prongs: [], caps: null, capPos: [], x: 50, busy: false, held: null, chute: null };
  const zoneOfX = x => Math.min(2, Math.max(0, Math.floor((x - 10) / 26.7)));          // slider 10..90 → three capsule bays
  function buildClaw() {
    const p = RIDES.collab.pin, g = group('ride_collab', p.x, p.z); CL.g = g; const T = c.THREE;
    const plum = c.std('#21172e', { roughness: .32, metalness: .44 }), glass = c.std('#dbbae9', { transparent: true, opacity: .12, depthWrite: false, roughness: .18 });
    solid(g, 1.6, .8, 1.6, 0, .54, 0, plum); solid(g, 1.7, .28, 1.7, 0, 2.66, 0, plum); solid(g, 1.62, .14, 1.76, 0, 1.0, .07, c.MAT.metal);
    solid(g, 1.5, 1.3, .055, 0, 1.79, -.77, plum);
    const face = solid(g, 1.44, 1.3, .014, 0, 1.79, .77, glass);
    for (const x of [-.75, .75]) for (const z of [-.75, .75]) { tube(g, .035, 1.45, x, 1.8, z); solid(g, .018, 1.4, .025, x, 1.8, z + .02, c.std(palette[x < 0 ? 0 : 2], { emissive: palette[x < 0 ? 0 : 2], emissiveIntensity: .6 })); }
    // Three capsule bays, each one dilemma type, with matching colours on the glass label strip.
    const caps = new T.InstancedMesh(new T.SphereGeometry(.07, 14, 10), new T.MeshStandardMaterial({ roughness: .3, metalness: .1 }), 81); CL.caps = caps; g.add(caps); caps.position.y = .84;
    const m = new T.Matrix4(); let k = 0;
    for (let layer = 0; layer < 3; layer++) for (let row = 0; row < 3; row++) for (let col = 0; col < 9; col++) {
      const v = V3((col - 4) * .142 + (layer % 2) * .03, .43 - .84 + .19 + layer * .12, (row - 1) * .28); CL.capPos.push({ v, zone: Math.floor(col / 3) });
      m.makeTranslation(v.x, v.y, v.z); caps.setMatrixAt(k, m); caps.setColorAt(k, new T.Color(DILEMMAS[Math.floor(col / 3)].color)); k++;
    }
    caps.instanceMatrix.setUsage(T.DynamicDrawUsage);
    for (let z = 0; z < 3; z++) { const strip = solid(g, .44, .05, .02, (z - 1) * .43, 1.08, .79, c.std(DILEMMAS[z].color, { emissive: DILEMMAS[z].color, emissiveIntensity: .8 })); strip.name = 'bay_' + z; }
    // Chute at the front-left with a delivery hatch below.
    solid(g, .34, .04, .34, -.55, 1.07, .45, c.MAT.alu); CL.chute = V3(-.55, 1.1, .45);
    const claw = new T.Group(); claw.userData.dynamic = true; g.add(claw); claw.position.set(0, 2.2, 0); CL.claw = claw;
    tube(claw, .018, .24, 0, .11, 0); c.mesh(c.cylGeo(.06, .04, .07, 16), c.MAT.metal, claw, 0, -.02, 0);
    for (let i = 0; i < 3; i++) { const piv = new T.Group(); piv.rotation.y = i * Math.PI * 2 / 3; claw.add(piv); const arm = new T.Group(); arm.position.set(.04, -.04, 0); piv.add(arm); bar(arm, V3(0, 0, 0), V3(.1, -.16, 0), .013); CL.prongs.push(arm); }
    solid(g, .64, .24, .05, 0, .52, .819, c.MAT.black); solid(g, .7, .05, .12, 0, .39, .85, c.MAT.alu);
    tube(g, .025, .16, -.41, 1.14, .64); c.mesh(new T.SphereGeometry(.062, 12, 8), c.MAT.cream, g, -.41, 1.23, .64);
    const button = tube(g, .083, .028, .42, 1.1, .64, c.MAT.bulb);
    for (const o of [button, face]) c.setInteractable(o, { cue: () => 'Play Collab Claw', onClick: () => open('collab'), reach: 4.5, outline: o === button });
    sign(g, 'COLLAB CLAW', 1.45, 2.68, .86, () => open('collab'), 0, 'DILEMMA CARDS · NOT SAMPLES'); plaque(g, 'collab', 2, 0);
    c.colBox(p.x - .84, p.z - .84, p.x + .84, p.z + .89, 'collabCabinet'); c.colCircle(p.x + 2, p.z, .18, 'ridePlaque');
    c.TRAVEL.collab = { x: RIDES.collab.arrive.x, z: RIDES.collab.arrive.z, yaw: 0 };
  }
  const tween = (ms) => new Promise(r => setTimeout(r, reduced() ? 30 : ms));
  async function animate(fn, ms) { const t0 = performance.now(), d = reduced() ? 30 : ms; return new Promise(res => { const step = () => { const k = Math.min(1, (performance.now() - t0) / d); fn(k * k * (3 - 2 * k)); if (k < 1) requestAnimationFrame(step); else res(); }; step(); }); }
  async function clawDrop() {
    if (CL.busy) return; CL.busy = true;
    const btn = $('collabDrop'), slider = $('collabPosition'), arm = $('collabArm'); btn.disabled = slider.disabled = true; $('collabResult').textContent = 'Claw dropping…';
    const zone = zoneOfX(CL.x), tx = (CL.x - 50) / 60;
    try {
      // Choose the top capsule nearest the claw inside the selected bay.
      let best = -1, bd = 1e9; CL.capPos.forEach((cp, i) => { if (cp.zone !== zone || cp.taken) return; const d = Math.abs(cp.v.x - tx) + Math.abs(cp.v.z) * .5 - cp.v.y * 2; if (d < bd) { bd = d; best = i; } });
      const cap = CL.capPos[best], m = new c.THREE.Matrix4();
      await animate(k => { CL.claw.position.x = c.THREE.MathUtils.lerp(CL.claw.position.x, cap.v.x, k); CL.claw.position.z = cap.v.z * k; }, 350);
      arm.classList.add('descend'); c.Sound.play('select');
      await animate(k => { CL.claw.position.y = 2.2 - (2.2 - (cap.v.y + .84 + .2)) * k; }, 700);
      await animate(k => CL.prongs.forEach(p => { p.rotation.z = -.55 * k; }), 260);
      cap.taken = true; m.makeScale(0, 0, 0); CL.caps.setMatrixAt(best, m); CL.caps.instanceMatrix.needsUpdate = true;
      const held = c.mesh(new c.THREE.SphereGeometry(.07, 14, 10), c.std(DILEMMAS[zone].color, { roughness: .3 }), CL.claw, 0, -.2, 0); CL.held = held;
      arm.classList.remove('descend'); $('rideBody').querySelectorAll('.collab-ball').forEach(el => { if (+el.dataset.zone === zone && !el.classList.contains('caught') && !CL._domPicked) { el.classList.add('caught'); CL._domPicked = el; } });
      await animate(k => { CL.claw.position.y = (cap.v.y + .84 + .2) + (2.2 - (cap.v.y + .84 + .2)) * k; }, 650);
      const sx = CL.claw.position.x, sz = CL.claw.position.z; arm.style.left = '6%';
      await animate(k => { CL.claw.position.x = sx + (CL.chute.x - sx) * k; CL.claw.position.z = sz + (CL.chute.z - sz) * k; }, 650);
      await animate(k => CL.prongs.forEach(p => { p.rotation.z = -.55 * (1 - k); }), 220);
      CL.claw.remove(held); CL.g.add(held); held.position.set(CL.chute.x, 1.9, CL.chute.z);
      await animate(k => { held.position.y = 1.9 - (1.9 - .55) * k; held.position.z = CL.chute.z + (.86 - CL.chute.z) * Math.max(0, k - .6) / .4; }, 520);
      c.Sound.play('stamp'); if (CL._domPicked) CL._domPicked.classList.add('delivered');
      const d = DILEMMAS[zone];
      $('collabResult').innerHTML = '<p class="claw-prize"><i style="background:' + d.color + '"></i><b>' + d.name + ' dilemma card</b> · from the ' + ['left', 'middle', 'right'][zone] + ' bay. A dilemma card is a decision to make, not a sample.</p><h3>' + d.q + '</h3><div class="btnrow"><button class="btn" data-decision="0">' + d.a + '</button><button class="btn" data-decision="1">' + d.b + '</button></div>';
      $('collabResult').querySelectorAll('[data-decision]').forEach(b => b.onclick = () => { const pick = +b.dataset.decision ? d.b : d.a; note('collab', 'Collab Claw · ' + d.name + ' dilemma card: ' + pick + '. ' + d.why); $('collabResult').innerHTML = '<p class="claw-prize"><i style="background:' + d.color + '"></i><b>' + d.name + '</b> · ' + pick + '</p><p>' + d.why + ' Dilemma card saved in your Field Notes.</p>'; c.Sound.play('stamp'); });
      setTimeout(() => { held.removeFromParent(); const mm = new c.THREE.Matrix4().makeTranslation(cap.v.x, cap.v.y, cap.v.z); CL.caps.setMatrixAt(best, mm); CL.caps.instanceMatrix.needsUpdate = true; cap.taken = false; }, 6000);
    } finally {
      await animate(k => { CL.claw.position.x = CL.chute.x + (tx - CL.chute.x) * k; CL.claw.position.z = CL.chute.z * (1 - k); }, 400);
      CL.busy = false; CL._domPicked = null; btn.disabled = slider.disabled = false; arm.style.left = CL.x + '%';
    }
  }

  /* ======================= dialogs ======================= */
  function panelUI() {
    const actions = document.createElement('div'); actions.id = 'panelActions'; actions.className = 'hidden';
    const listen = document.createElement('button'); listen.className = 'btn'; listen.id = 'listenPanel'; listen.textContent = 'Listen to panel';
    listen.onclick = () => { const on = c.listenPanel(); listen.textContent = on ? 'Stop listening' : 'Listen to panel'; listen.setAttribute('aria-pressed', String(on)); };
    const ask = document.createElement('button'); ask.className = 'btn'; ask.id = 'askPanel'; ask.textContent = 'Ask a question';
    const dialog = document.createElement('div'); dialog.id = 'dlgPanel'; dialog.className = 'modal hidden'; dialog.setAttribute('role', 'dialog'); dialog.setAttribute('aria-modal', 'true'); dialog.setAttribute('aria-labelledby', 'panelTitle');
    dialog.innerHTML = '<div class="card ride-card"><button class="x" aria-label="Close panel questions">×</button><img src="assets/banners/stage_led.webp" alt="" style="width:100%;border-radius:14px"><h2 id="panelTitle">Your turn at the mic</h2><p>Choose a question for a response from the panel.</p><div id="panelQuestions" class="ride-options"></div><p id="panelResponse" role="status"></p></div>';
    document.body.append(dialog); dialog.querySelector('.x').onclick = () => c.closeModal('dlgPanel');
    c.panelQuestions.forEach((question, i) => { const button = document.createElement('button'); button.className = 'btn'; button.textContent = c.L(question.q); button.onclick = () => { $('panelResponse').textContent = c.panelAnswer(i); }; $('panelQuestions').append(button); });
    ask.onclick = () => c.openModal('dlgPanel'); actions.append(listen, ask); document.body.append(actions);
  }
  function modal() {
    const el = document.createElement('div'); el.id = 'dlgRide'; el.className = 'modal hidden';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'rideTitle');
    el.innerHTML = '<div class="card ride-card"><button class="x" aria-label="Close ride">×</button><img id="rideArt" alt=""><p class="social-kicker">CREATOR NIGHT · PLAY WITH PERSPECTIVE</p><h2 id="rideTitle"></h2><div id="rideBody"></div></div>';
    document.body.append(el); el.querySelector('.x').onclick = () => { if (!CL.busy) c.closeModal('dlgRide'); };
    el.addEventListener('click', e => { if (e.target === el && !CL.busy) c.closeModal('dlgRide'); });
    const hud = document.createElement('div'); hud.id = 'rideHUD'; hud.className = 'hidden';
    hud.innerHTML = '<p id="rideCaption" role="status"></p><button class="btn" id="exitRide">Exit ride · Esc</button>'; document.body.append(hud); $('exitRide').onclick = () => stop();
    const launch = document.createElement('button'); launch.id = 'rideLaunch'; launch.className = 'btn pri hidden'; document.body.append(launch);
    launch.onclick = () => open(launch.dataset.ride);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && active) { e.preventDefault(); e.stopImmediatePropagation(); stop(); } }, true);
  }
  function stillToggle(id) { return '<label class="toggle"><input type="checkbox" id="rideStill" ' + (reduced() ? 'checked' : '') + '>' + (id === 'coaster' ? 'Stationary view: watch from the crest platform without motion.' : 'Stationary view: watch the drop from the platform without motion.') + '</label>'; }
  function open(id) {
    if (CL.busy || !RIDES[id]) return;
    stop(); lastFocus = document.activeElement; c.openModal('dlgRide');
    $('rideTitle').textContent = RIDES[id].label; $('rideArt').src = 'assets/rides/' + RIDES[id].file + '.webp';
    const body = $('rideBody');
    if (id === 'collab') {
      body.innerHTML = '<p>Three capsule bays, three dilemmas. Move the claw over a bay, drop it, and decide what you would do. You win a <b>dilemma card</b>, not a free sample.</p><div class="collab-game" data-xr-skip aria-hidden="true"><div class="collab-rail"></div><div id="collabArm"><i></i></div>' + Array.from({ length: 9 }, (_, i) => '<span class="collab-ball" data-zone="' + Math.floor(i / 3) + '" style="left:' + (8 + i * 10) + '%;--ball:' + DILEMMAS[Math.floor(i / 3)].color + '"></span>').join('') + '<div class="collab-hatch">PRIZE HATCH</div></div><div class="claw-key">' + DILEMMAS.map(d => '<span><i style="background:' + d.color + '"></i>' + d.name + '</span>').join('') + '</div><label>Claw position<input id="collabPosition" type="range" min="10" max="90" value="' + CL.x + '"></label><button class="btn pri" id="collabDrop">Drop claw</button><div id="collabResult" role="status"></div>';
      const sync = () => { $('collabArm').style.left = CL.x + '%'; CL.claw.position.x = (CL.x - 50) / 60; $('collabPosition').setAttribute('aria-valuetext', DILEMMAS[zoneOfX(CL.x)].name + ' bay'); };
      $('collabPosition').oninput = e => { CL.x = +e.target.value; sync(); }; sync();
      $('collabDrop').onclick = clawDrop;
    } else if (id === 'fall') {
      body.innerHTML = '<p>Pick the claim you would put your name behind. You are harnessed into the seat, hoisted, and dropped on two bungee cords. Well-supported claims ride stiff cords; thin claims stretch all the way down to the foam.</p><div class="ride-options">' + claims.slice(0, 3).map((v, i) => '<button class="btn" data-claim="' + i + '" aria-pressed="' + (i === (FA.choice || 0)) + '">' + v.text + '</button>').join('') + '</div>' + stillToggle('fall') + '<button class="btn pri" id="startFall">Take the Trust Fall</button>';
      body.querySelectorAll('[data-claim]').forEach(b => b.onclick = () => { FA.choice = +b.dataset.claim; body.querySelectorAll('[data-claim]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
      $('startFall').onclick = () => { const still = $('rideStill').checked; c.closeModal('dlgRide'); start('fall', still); };
    } else if (id === 'pit') { renderDunk(); }
    else {
      body.innerHTML = '<p>Take a seat, lower the lap bar, climb above the lights and take in the whole festival from the crest, then drop back toward the stage. About 30 seconds. You can exit at any moment.</p>' + stillToggle('coaster') + '<div class="btnrow"><button class="btn pri" id="startCoaster">Board and ride</button></div>';
      $('startCoaster').onclick = () => { const still = $('rideStill').checked; c.closeModal('dlgRide'); start('coaster', still); };
      if (!isXR()) $('startCoaster').focus();
    }
  }
  function renderDunk() {
    const body = $('rideBody'), left = PIT.balls.filter(b => !b.sorted).length;
    body.innerHTML = '<p>Six printed claim balls wait on the rack at the south mouth. Pick one up, read its evidence, and throw that same ball at the hoop its evidence can support: <b>PROOF</b> (left), <b>CHECK</b> (ahead: might be true, not shown yet) or <b>HYPE</b> (right).</p>'
      + '<p class="ride-note">Mouse: press a ball, drag to aim, release (or click to hold, click to throw). Touch: drag from a ball and let go. Quest: squeeze and swing, or trigger to hold and trigger to throw. Prefer not to throw? The edge launcher beside the rack sends the same ball for you.</p>'
      + '<p>' + (PIT.done ? 'Round complete. Play again from the board any time.' : left + ' of 6 claims still to sort.') + '</p><div class="btnrow"><button class="btn pri" id="dunkPlay">Walk in and play</button><button class="btn" id="dunkEdge">Use the edge launcher</button></div>';
    $('dunkPlay').onclick = () => c.closeModal('dlgRide');
    $('dunkEdge').onclick = () => { c.closeModal('dlgRide'); c.player.x = CONSOLE.x; c.player.z = CONSOLE.z + 1.35; c.player.yaw = 0; c.player.pitch = -.32; c.applyRig?.(1); };
    if (!isXR()) $('dunkPlay').focus();
  }

  /* ======================= ride lifecycle ======================= */
  let exitUI = null;
  function ensureExitUI() {
    if (exitUI) return exitUI;
    const T = c.THREE, g = new T.Group(); g.name = 'xr_ride_exit';
    const scr = new c.CanvasScreen({ name: 'xr_ride_exit', w: .5, h: .2, ppm: 700, draw: (ctx, w, h, s) => {
      c.rrect(ctx, 0, 0, w, h, 26); ctx.fillStyle = 'rgba(18,14,24,.92)'; ctx.fill();
      c.txt(ctx, active ? (active.caption || RIDES[active.id]?.label || '') : '', 24, 46, 26, { w: 700, maxW: w - 48, color: '#f6d7e6' });
      c.uiBtn(ctx, s, 'exit', 24, 66, w - 48, h - 86, 'Exit ride', { size: 34, onClick: () => stop() });
    } });
    g.add(scr.mesh); exitUI = { g, scr }; window.TrustXR?.registerOverlay(scr.mesh, () => !!active && isXR()); c.rebuildTargets();
    return exitUI;
  }
  function xrCalibrate() {
    // Keep the visitor's own head offset and heading; only the rig moves.
    const cam = c.camera, e = new c.THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ');
    return { hx: cam.position.x, hz: cam.position.z, hyaw: e.y };
  }
  function xrPlace(pos, yaw, floorY) {
    const cal = active.cal, ry = yaw - cal.hyaw, cs = Math.cos(ry), sn = Math.sin(ry);
    c.rig.rotation.set(0, ry, 0);
    c.rig.position.set(pos.x - (cal.hx * cs + cal.hz * sn), floorY, pos.z - (-cal.hx * sn + cal.hz * cs));
  }
  function start(id, still) {
    c.stopMotion(); c.S.ui.modal = 'ride-motion'; const xr = isXR();
    active = { id, still: !!still, xr, fov: c.camera.fov, t: 0, cal: xr ? xrCalibrate() : null, rigPos: c.rig.position.clone(), rigRot: c.rig.rotation.y };
    $('exitRide').textContent = id === 'fireworks' ? 'Return to festival · Esc' : 'Exit ride · Esc';
    $('rideHUD').classList.remove('hidden'); $('rideLaunch').classList.add('hidden'); document.body.classList.add('riding');
    if (xr) { const ui = ensureExitUI(); ui.scr.invalidate(); }
    if (id === 'fireworks') { c.fireworks(); if (!xr) c.Shot.enter([0, 3, -12], [0, 25, -34]); say('Creator Night · Fireworks and drone finale'); }
    else if (id === 'coaster') {
      CO.run = null; CO.s = 0; placePod(0); CO.bar.rotation.x = -1.15; CO.table = coasterTable(xr); active.T = CO.table.T;
      if (!xr) { c.camera.fov = 74; c.camera.updateProjectionMatrix(); c.Shot.enter([0, 0, 0], [0, 0, -1]); }
      if (still) say('Stationary view from the crest platform. Look around; nothing moves.');
      else say('Seated. Lap bar lowering…');
      c.Sound.play('clank');
    } else if (id === 'fall') {
      const cl = claims[FA.choice || 0]; FA.k = cl.proof ? 28 : 6.5; FA.damp = cl.proof ? 1.3 : .7; FA.phase = 'board'; FA.t = 0; FA.vy = 0; setFall(.62, 0);
      if (!xr) c.Shot.enter([0, 0, 0], [0, 0, 1]);
      say(still ? 'Stationary view: watching the drop from the platform.' : 'Harness clipped. Both cords attached.');
      c.Sound.play('clank');
    }
    if (!xr && document.activeElement !== $('exitRide')) $('exitRide').focus();
  }
  function stop() {
    if (!active) return;
    const { id, fov, xr } = active; const was = active; active = null;
    if (!xr) { c.Shot.exit(); if (id === 'coaster') { c.camera.fov = fov; c.camera.updateProjectionMatrix(); } }
    c.stopMotion(); c.S.ui.modal = null;
    if (CO.deck) CO.deck.visible = false;
    if (id === 'coaster') { CO.s = 0; placePod(0); CO.bar.rotation.x = -1.15; disembark(xr, was, { x: -21.1, z: -21.6, yaw: Math.PI / 2, y: 2.68 }); note('coaster', 'Hype Coaster: emotional momentum creates interest. An evidence check supports a grounded decision.'); }
    if (id === 'fall') { FA.phase = 'idle'; FA.vy = 0; setFall(.62, 0); disembark(xr, was, { x: -17, z: -25.9, yaw: Math.PI }); note('fall', 'Trust Fall: ' + claims[FA.choice || 0].why); }
    if (xr && exitUI) exitUI.g.removeFromParent();
    $('rideHUD').classList.add('hidden'); document.body.classList.remove('riding');
    window.TrustLabs?.updateZoneTrigger(c.S.zone); if (!xr) lastFocus?.focus?.();
  }
  function disembark(xr, was, at) {
    // Step off at the ride's exit point; the visitor is never left inside a vehicle or on a ledge.
    if (xr) { active = was; xrPlace(V3(at.x, 0, at.z), was.cal.hyaw + was.rigRot, c.ground(at.x, at.z)); active = null; return; }
    c.player.x = at.x; c.player.z = at.z; c.player.yaw = at.yaw; c.player.pitch = -.05; c.applyRig && c.applyRig(1);
  }

  /* ======================= per-frame ======================= */
  function updateCoaster(dt) {
    if (active?.id === 'coaster') {
      const a = active; a.t += dt;
      if (a.still) {
        CO.pod.visible = true; const eye = V3(-1, 24.6, -33.4), look = V3(0, 2, -8);
        if (a.xr) { xrPlace(eye, Math.PI, 23.2); placeExit(eye.clone().add(V3(.35, -.3, .55)), eye); }
        else { c.camera.position.copy(eye); c.camera.lookAt(look); }
        if (!CO.deck) CO.deck = solid(c.WORLD, 2.4, .1, 2.4, -1, 23.15, -33.6, c.std('#d6c8f2', { transparent: true, opacity: .35, roughness: .1 }));
        CO.deck.visible = true;
        return;
      }
      // Board (lap bar) → dispatch → ride → brake → lap bar up.
      const boardT = reduced() ? .1 : 2.2;
      if (a.t < boardT) { CO.bar.rotation.x = -1.15 * (1 - ss(0, 1, a.t / boardT)); if (a.t > boardT * .6) say('3 · 2 · 1 — dispatch'); }
      const rt = Math.max(0, a.t - boardT), s = sAtTime(CO.table, rt); CO.s = s;
      const p = placePod(s); const done = rt >= CO.table.T;
      if (done) CO.bar.rotation.x = -1.15 * ss(0, 1, (rt - CO.table.T) / 1.2);
      const eye = CO.pod.localToWorld(V3(-.34, 1.3, .5)), ahead = CO.pod.localToWorld(V3(-.34, 1.1, 5.4));
      const y = p.y, scenic = ss(19, 22.5, y) * ss(31, 33.5, -p.z);
      const look = ahead.clone().sub(eye).normalize().lerp(V3(0, 7, 2).sub(eye).normalize(), scenic * .85).add(eye);
      if (a.xr) {
        const dir = CO.curve.getTangentAt(((CO.uStation + s / CO.L) % 1 + 1) % 1); const yaw = Math.atan2(-dir.x, -dir.z) + scenic * 0; xrPlace(eye, yaw, CO.pod.localToWorld(V3(-.34, .1, .5)).y);
        placeExit(CO.pod.localToWorld(V3(.22, .98, .62)), eye);
      } else { c.camera.position.copy(eye); c.camera.lookAt(look); }
      const sPeak = CO.table.sPeak, cap = rt <= 0 ? null : s < sPeak - 6 ? 'Chain lift · the festival opens up below you' : s < sPeak + 6 ? 'The crest · Creator Night from 24 metres' : CO.L - s > 18 ? 'The drop · hype makes everything feel bigger' : done ? 'Back in the station · lap bar rising' : 'Brakes · look for the evidence behind the hype';
      if (cap) { say(cap); a.caption = cap; }
      if (rt > 0 && rt < 1 / 30 + dt) c.Sound.play('clank');
      if (done && rt - CO.table.T > 1.4) stop();
      return;
    }
    // Ambient: the car runs empty laps only while nobody is near the station, then parks for boarding.
    const far = Math.hypot(c.player.x + 21, c.player.z + 22) > 22;
    if (CO.run) { CO.run.t += dt; const s = sAtTime(CO.ambTab || (CO.ambTab = coasterTable(false)), CO.run.t); placePod(s); if (CO.run.t >= CO.ambTab.T) { CO.run = null; placePod(0); ambientT = 28; } }
    else if (far) { ambientT -= dt; if (ambientT <= 0) CO.run = { t: 0 }; }
  }
  function placeExit(pos, eye) { const ui = ensureExitUI(); if (!ui.g.parent) c.scene.add(ui.g); ui.g.position.copy(pos); ui.g.lookAt(eye); if (clock % .5 < 1 / 60) ui.scr.invalidate(); }
  function updateFall(dt) {
    const a = active?.id === 'fall' ? active : null;
    if (!a) return;
    a.t += dt; const t = a.t;
    if (FA.phase === 'board') { setFall(.62, .4); if (t > 1.4) { FA.phase = 'hoist'; FA.t0 = t; say('Hoisting… What is holding up this claim?'); } }
    else if (FA.phase === 'hoist') { const k = ss(0, 1, (t - FA.t0) / 3.6); setFall(.62 + (7.0 - .62) * k, .9 * (1 - k) + .2); if (k >= 1) { FA.phase = 'count'; FA.t0 = t; } }
    else if (FA.phase === 'count') { const n = 3 - Math.floor((t - FA.t0) / .55); say(n > 0 ? String(n) + '…' : 'Release!'); setFall(7.0, .2); if (t - FA.t0 > 1.7) { FA.phase = 'drop'; FA.t0 = t; FA.vy = 0; c.Sound.play('whoosh'); } }
    else if (FA.phase === 'drop') {
      const sub = 4; for (let i = 0; i < sub; i++) fallStep(dt / sub); setFall(FA.y, 0);
      const cl = claims[FA.choice || 0];
      say(t - FA.t0 < 1.2 ? 'Falling…' : cl.proof ? 'Stiff cords: evidence carries the weight. ' + cl.why : 'Soft cords stretch to the foam: thin evidence. ' + cl.why);
      if (t - FA.t0 > 7.5) { FA.phase = 'lower'; FA.t0 = t; FA.from = FA.y; }
    } else if (FA.phase === 'lower') { const k = ss(0, 1, (t - FA.t0) / 2.6); setFall(FA.from + (.62 - FA.from) * k, .2); if (k >= 1) { say('Unclipped. Step off to the front.'); FA.phase = 'done'; FA.t0 = t; } }
    else if (FA.phase === 'done' && t - FA.t0 > 1) stop();
    // Camera: in the seat facing the festival, or watching from the platform in stationary mode.
    const seatEye = FA.g.localToWorld(V3(0, FA.y + 1.12, .18));
    if (a.still) {
      const eye = V3(-14.6, 1.75, -24.2);
      if (a.xr) { xrPlace(eye, Math.atan2(-(FALL_X - eye.x), -(FALL_Z - eye.z)), 0); placeExit(eye.clone().add(V3(-.4, -.25, -.5)), eye); }
      else { c.camera.position.copy(eye); c.camera.lookAt(FALL_X, FA.y + .6, FALL_Z); }
    } else if (a.xr) { xrPlace(seatEye, Math.PI, FA.g.localToWorld(V3(0, FA.y + .05, .18)).y - .0); placeExit(FA.g.localToWorld(V3(.25, FA.y + .9, .75)), seatEye); }
    else { c.camera.position.copy(seatEye); c.camera.lookAt(seatEye.x + .2, seatEye.y - 1.6, seatEye.z + 6); }
  }
  function update(dt) {
    if (!c) return; clock += dt;
    updateCoaster(dt); updateFall(dt); pitStep(dt);
    if (active?.id === 'fireworks') { active.t += dt; if (active.t >= 33) stop(); }
    $('panelActions').classList.toggle('hidden', (Math.abs(c.player.x) > 7 || c.player.z > -16.8 || c.player.z < -25.5) || !c.S.started || !!c.S.ui.modal || !!active);
    // One launch button, owned by whichever boarding region the visitor stands in.
    const near = c.S.started && !active && !c.S.ui.modal ? regionAt(c.player.x, c.player.z) : null;
    document.body.classList.toggle('nearRide', !!near);
    const launch = $('rideLaunch'); launch.classList.toggle('hidden', !near || !!PIT.held);
    if (near) { const key = near + c.S.lang; if (launch.dataset.key !== key) { launch.dataset.key = key; launch.dataset.ride = near; launch.textContent = c.L(RIDES[near].launch); } }
    // Ambient visitors walk around the pit rim, except the two players inside.
    for (const person of Object.values(c.people)) {
      if (person === c.self.p || !person.ok || person.onStage || PIT.players.includes(person)) continue;
      const dx = person.pos.x - PIT.x || .01, dz = person.pos.z - PIT.z, d = Math.hypot(dx, dz);
      if (d < 3.6) { person.pos.x = PIT.x + dx / d * 3.65; person.pos.z = PIT.z + dz / d * 3.65; person.sync(); }
    }
  }

  /* ======================= input hooks ======================= */
  function consumeActivate(res, source) {
    // A ball held in "aim" mode (after a click or tap) is thrown by the next click or tap, along what it pointed at.
    if (!PIT.held || PIT.mode !== 'aim' || source === 'xr') return false;
    const r = c.lastRay(); throwAlong({ o: r.o.clone(), d: r.d.clone() }, .9); return true;
  }
  function xrGrab(ctrl, down) {
    // Trigger: hold a ball (aim mode) and trigger again to throw along the ray. Squeeze-and-swing is handled by the ball's drag.
    if (!down) return false;
    if (PIT.held && PIT.mode === 'aim' && PIT.ctrl === ctrl) { const r = c.controllerRay(ctrl); throwAlong({ o: r.o, d: r.d }, .85); return true; }
    if (PIT.held) return false;
    const r = c.controllerRay(ctrl), rc = new c.THREE.Raycaster(r.o, r.d, 0, 4.5), hits = rc.intersectObjects(PIT.balls.filter(b => b.state === 'rack').map(b => b.mesh), false);
    if (!hits.length) return false;
    const b = PIT.balls.find(x => x.mesh === hits[0].object); return pickBall(b, 'aim', ctrl);
  }

  function install(ctx) {
    c = ctx; modal(); panelUI();
    $('btnFireworks').onclick = () => { if (c.S.ui.modal) return; stop(); start('fireworks', true); };
    buildClaw(); buildFall(); buildPit(); buildCoaster(); contentSpots();
    // One draw call per material for each ride's static structure.
    if (c.bakeStatic) for (const n of ['ride_collab', 'ride_fall', 'ride_pit', 'pit_rack', 'dunk_console', 'ride_coaster', 'coaster_station']) c.bakeStatic(c.WORLD.getObjectByName(n), n + '_baked');
    for (const [id, r] of Object.entries(RIDES)) { c.PLACES[id] = { en: r.label, hi: r.hi }; c.ZONES.unshift({ id, r: r.region }); }
    c.ZONES.unshift({ id: 'coaster', r: [-21.9, -24.8, -20.3, -19.4] });
    // Two pit players so the ball pit reads as a place people actually play in.
    if (c.Person) { PIT.players = [new c.Person({ key: 'pit_player_1', name: 'Kiran · Claim Dunk', model: 'Male_Adult_01', x: PIT.x - 1.2, z: PIT.z - .6, ry: .4, base: 'idle' }), new c.Person({ key: 'pit_player_2', name: 'Sana · Claim Dunk', model: 'Female_Adult_06', x: PIT.x + 1.1, z: PIT.z + .7, ry: -2.4, base: 'idle' })]; PIT.players.forEach(p => { if (p.ok) { p.group.position.y = .18; } }); }
    c.rebuildTargets();
  }
  function contentSpots() {
    for (const [id, room] of Object.entries(c.REFS.pav)) {
      const g = new c.THREE.Group(); g.name = 'content_spot_' + id; g.position.set(-2.65, 0, 3.15); room.group.add(g);
      const frame = c.std('#c36198', { metalness: .45, roughness: .4 });
      solid(g, 1.65, .09, .1, 0, 2.75, 0, frame); solid(g, 1.65, .09, .1, 0, .5, 0, frame);
      for (const x of [-.78, .78]) solid(g, .09, 2.3, .1, x, 1.62, 0, frame);
      sign(g, 'CREATE YOUR TAKE', 1.5, 3.13, .06, () => c.captureSpot(), 0);
      sign(g, '♡  ·  ' + id.toUpperCase(), 1.45, .71, .06, () => c.captureSpot(), 0);
    }
    const heart = group('heart_photo_spot');
    sign(heart, 'THE HEART OF CREATOR NIGHT', 2.5, 1.0, 10.8, () => c.captureSpot(), -3.2);
    for (const x of [-4.2, -2.2]) tube(heart, .025, .8, x, .4, 10.75);
    const mark = c.mesh(new c.THREE.TorusGeometry(.5, .018, 6, 32), c.MAT.bulb, heart, 0, .05, 9.3); mark.rotation.x = Math.PI / 2;
    c.setInteractable(mark, { cue: () => 'Take a portrait with the heart', onClick: () => c.captureSpot(), reach: 4.5 });
    const photo = document.createElement('button'); photo.id = 'contentCapture'; photo.className = 'btn hidden'; photo.textContent = 'Frame this moment'; photo.onclick = () => c.captureSpot(); document.body.append(photo);
    const rewards = document.createElement('div'); rewards.id = 'pavilionReward'; rewards.className = 'hidden'; rewards.setAttribute('role', 'status'); document.body.append(rewards);
    let prev = '';
    setInterval(() => {
      const zone = c.S.zone, room = !!c.REFS.pav[zone] || zone === 'hub', shown = room && c.S.started && !c.S.ui.modal && !active;
      photo.classList.toggle('hidden', !shown);
      const unlocked = shown && !!c.REFS.pav[zone] && c.S.stamps[zone];
      rewards.classList.toggle('hidden', !unlocked);
      if (unlocked && prev !== zone) { prev = zone; rewards.textContent = '✓ ' + zone[0].toUpperCase() + zone.slice(1) + ' complete · virtual ' + ({ fashion: 'fabric swatch', beauty: 'skincare mini', food: 'tasting token', fitness: 'grip-band trial', travel: 'luggage tag', education: 'workbook' }[zone]) + ' unlocked in your passport.'; }
    }, 350);
  }
  window.TrustRides = {
    install, update, stop, open, consumeActivate, xrGrab,
    pins: () => Object.entries(RIDES).map(([id, r]) => ({ id, x: r.pin.x, z: r.pin.z })),
    regionAt, regions: () => Object.fromEntries(Object.entries(RIDES).map(([k, r]) => [k, { region: r.region, arrive: r.arrive }])),
    get active() { return active; },
    debug: () => ({ coasterLength: +CO.L.toFixed(1), rideSeconds: CO.table ? +CO.table.T.toFixed(1) : 0, clearance: CO.clearance, holding: !!PIT.held, fall: FA.phase, score: PIT.score.slice(), dunk: { mode: PIT.mode, sorted: PIT.balls.filter(b => b.sorted).length, firstTry: PIT.firstTry, attempts: PIT.attempts, done: PIT.done, next: PIT.next, states: PIT.balls.map(b => b.state) } }),
    _pit: PIT, _co: CO, _fa: FA,
  };
})();
