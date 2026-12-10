/* Activity kit — one standard for the six niche pavilions.
   Each activity is a step machine with in-world focal props. The same step definition renders
   (1) a docked HTML panel for desktop and mobile and (2) a large, task-lit world board that is the
   controller-operable UI in a headset. Completion writes a takeaway card to the passport, awards the
   pavilion stamp once, and never requires praise, a post or a "correct" opinion. */
(() => {
  let c = null, cur = null, panel = null, board = null, tween = null;
  const DEFS = {}, ST = {}, KEY = 'otf_activity_state_v1', ART_KEY = 'otf_artifacts_v1';
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const isXR = () => !!(c && c.XRS.active);
  const L = o => (o && typeof o === 'object' && ('en' in o)) ? (c.S.lang === 'hi' && o.hi ? o.hi : o.en) : o;

  function load() { try { Object.assign(ST, JSON.parse(sessionStorage.getItem(KEY) || '{}')); } catch { /* storage blocked */ } }
  function save() { try { sessionStorage.setItem(KEY, JSON.stringify(ST)); } catch { /* storage blocked */ } }
  function artifacts() { try { return JSON.parse(sessionStorage.getItem(ART_KEY) || '{}'); } catch { return {}; } }
  function saveArtifact(zone, art) { const all = artifacts(); all[zone] = Object.assign({ at: new Date().toISOString() }, art); try { sessionStorage.setItem(ART_KEY, JSON.stringify(all)); } catch { /* storage blocked */ } }

  function define(id, def) { DEFS[id] = def; }
  function state(id) { return (ST[id] = ST[id] || DEFS[id].init()); }

  /* ---------- world board (the headset UI) ---------- */
  function makeBoard(id, spec) {
    const P = c.REFS.pav[id], T = c.THREE, g = new T.Group(); g.name = 'activity_board_' + id;
    g.position.set(spec.lx, 0, spec.lz); g.rotation.y = spec.ry || 0; P.group.add(g);
    const w = spec.w || 2.05, h = spec.h || 1.24, y = spec.y || 1.62;
    c.mesh(c.rboxGeo(w + .1, h + .1, .06, .03), c.MAT.blackGloss, g, 0, y, -.04).raycast = () => {};
    for (const s of [-1, 1]) c.mesh(c.cylGeo(.035, .045, y - h / 2 + .05, 10), c.MAT.alu, g, s * (w / 2 - .18), (y - h / 2) / 2, -.06);
    c.mesh(c.boxGeo(w * .7, .05, .5), c.MAT.blackGloss, g, 0, .025, -.06);
    const lamp = c.mesh(c.boxGeo(w * .9, .04, .07), c.neon('#fff2e0', 1.8), g, 0, y + h / 2 + .09, .05); lamp.raycast = () => {};
    const scr = new c.CanvasScreen({ name: 'activity_' + id, w, h, ppm: 560, draw: (ctx, W, H, s) => drawBoard(id, ctx, W, H, s) });
    scr.mesh.position.set(0, y, 0); g.add(scr.mesh);
    const glow = c.glowDecal('#fff1dc', w * 1.15, 1.6, .35); glow.position.set(0, .02, .6); g.add(glow);
    const wp = P.local(spec.lx, spec.lz); c.colCircle(wp.x, wp.z, .3, 'activityBoard');
    return { g, scr };
  }
  function wrapText(ctx, text, x, y, maxW, size, weight = 500, color = '#FAF7F4', maxLines = 8, lh = 1.3) {
    ctx.font = c.F(size, weight); ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    const lines = c.wrapLines(ctx, text, maxW); lines.slice(0, maxLines).forEach((ln, i) => ctx.fillText(i === maxLines - 1 && lines.length > maxLines ? ln.replace(/\W*$/, '') + '…' : ln, x, y + i * size * lh));
    return y + Math.min(lines.length, maxLines) * size * lh;
  }
  function drawBoard(id, ctx, W, H, s) {
    const def = DEFS[id], st = state(id), step = def.step(st, api(id));
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#231a30'); g.addColorStop(1, '#120e19'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = c.gradFill(ctx, 0, 0, W, 0); ctx.fillRect(0, 0, W, 10);
    c.txt(ctx, (L(def.kicker) || '').toUpperCase(), 40, 52, 22, { w: 800, color: c.PALETTE.amber, maxW: W - 300 });
    c.txt(ctx, L(def.title), 40, 96, 38, { d: true, w: 800, maxW: W - 300 });
    const [i, n] = step.progress || [0, 0];
    if (n) for (let k = 0; k < n; k++) { ctx.beginPath(); ctx.arc(W - 40 - (n - 1 - k) * 26, 58, k === i ? 9 : 7, 0, 7); ctx.fillStyle = k < i ? '#59E3A0' : k === i ? c.PALETTE.amber : 'rgba(255,255,255,.22)'; ctx.fill(); }
    const open = cur && cur.id === id;
    if (!open) {
      const done = c.S.stamps[id];
      wrapText(ctx, L(def.pitch), 40, 160, W - 80, 30, 500, 'rgba(250,247,244,.9)', 5);
      c.uiBtn(ctx, s, 'start', 40, H - 150, W - 80, 104, done ? L({ en: 'Play again · revisit your card', hi: 'फिर खेलें · अपना कार्ड देखें' }) : L(def.verb), { size: 36, onClick: () => open_(id) });
      return;
    }
    const hasVis = !!step.visual, visW = hasVis ? Math.round(W * .44) : 0, X = 40 + (hasVis ? visW + 24 : 0), CW = W - X - 40;
    let y = 150;
    c.txt(ctx, L(step.title), X, y, 32, { w: 800, maxW: CW }); y += 18;
    y = wrapText(ctx, L(step.body) || '', X, y + 30, CW, 25, 500, 'rgba(250,247,244,.88)', hasVis ? 7 : 5);
    if (hasVis) { ctx.save(); c.rrect(ctx, 40, 132, visW, H - 300, 18); ctx.clip(); ctx.fillStyle = '#0d0a12'; ctx.fillRect(40, 132, visW, H - 300); try { step.visual(ctx, 40, 132, visW, H - 300); } catch (e) { /* visual not ready */ } ctx.restore(); }
    const opts = step.options || [], cols = opts.length > 3 ? 2 : 1, bw = (CW - (cols - 1) * 14) / cols, bh = opts.length > 4 ? 62 : 72;
    let oy = Math.max(y + 14, hasVis ? 300 : 260);
    const avail = H - 140 - oy;
    const rowH = Math.min(bh + 12, Math.max(52, avail / Math.ceil(opts.length / cols)));
    opts.forEach((o, k) => {
      const bx = X + (k % cols) * (bw + 14), by = oy + Math.floor(k / cols) * rowH;
      c.uiBtn(ctx, s, 'o' + k, bx, by, bw, rowH - 10, L(o.label), { kind: o.kind === 'pri' ? 'primary' : o.kind || 'ghost', selected: !!o.selected, size: 23, wrap: true, disabled: !!o.disabled, onClick: () => pick(id, o) });
    });
    if (step.status) { ctx.save(); c.rrect(ctx, 40, H - 128, W - 80 - (step.next ? 330 : 0), 84, 16); ctx.fillStyle = step.tone === 'ok' ? 'rgba(31,138,91,.28)' : step.tone === 'warn' ? 'rgba(252,175,69,.2)' : 'rgba(255,255,255,.07)'; ctx.fill(); ctx.restore(); wrapText(ctx, L(step.status), 60, H - 96, W - 120 - (step.next ? 330 : 0), 22, 600, '#FAF7F4', 2); }
    if (step.next) c.uiBtn(ctx, s, 'next', W - 350, H - 128, 310, 84, L(step.next.label), { size: 28, disabled: step.next.enabled === false, onClick: () => pick(id, step.next) });
    else c.uiBtn(ctx, s, 'close', W - 220, H - 112, 180, 64, L({ en: 'Close', hi: 'बंद' }), { kind: 'ghost', size: 24, onClick: () => close() });
  }

  /* ---------- HTML panel (desktop + mobile) ---------- */
  function ensurePanel() {
    if (panel) return panel;
    panel = document.createElement('section'); panel.id = 'actPanel'; panel.className = 'act-panel hidden'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'false'); panel.setAttribute('aria-labelledby', 'actTitle'); panel.dataset.xrNative = '1';
    panel.innerHTML = '<header><p class="act-kicker" id="actKicker"></p><h2 id="actTitle"></h2><div class="act-dots" id="actDots" aria-hidden="true"></div><button class="act-x" id="actClose" type="button" aria-label="Close activity">✕</button></header><div class="act-body" id="actBody"></div>';
    document.body.append(panel); $('actClose').onclick = () => close();
    panel.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } });
    return panel;
  }
  function renderPanel() {
    if (!cur) return; const id = cur.id, def = DEFS[id], st = state(id), step = def.step(st, api(id));
    $('actKicker').textContent = L(def.kicker); $('actTitle').textContent = L(def.title);
    const [i, n] = step.progress || [0, 0]; $('actDots').innerHTML = Array.from({ length: n }, (_, k) => '<i class="' + (k < i ? 'done' : k === i ? 'on' : '') + '"></i>').join('');
    const body = $('actBody'), focusKey = document.activeElement?.dataset?.opt;
    let html = '<h3>' + esc(L(step.title)) + '</h3>' + (step.body ? '<p>' + esc(L(step.body)) + '</p>' : '');
    if (step.visual) html += '<canvas class="act-vis" id="actVis" width="760" height="' + (step.visH || 430) + '" role="img" aria-label="' + esc(L(step.visAlt || step.title)) + '"></canvas>';
    if (step.card) html += '<img class="act-card" id="actCard" alt="' + esc(L(step.cardAlt || 'Takeaway card')) + '">';
    const opts = step.options || [];
    if (opts.length) html += '<div class="act-opts' + (step.multi ? ' multi' : '') + '" role="group" aria-label="' + esc(L(step.title)) + '">' + opts.map((o, k) => '<button type="button" class="btn' + (o.kind === 'pri' ? ' pri' : '') + (o.selected ? ' on' : '') + '" data-opt="' + k + '" aria-pressed="' + (!!o.selected) + '"' + (o.disabled ? ' disabled' : '') + '><b>' + esc(L(o.label)) + '</b>' + (o.sub ? '<small>' + esc(L(o.sub)) + '</small>' : '') + '</button>').join('') + '</div>';
    if (step.status) html += '<p class="act-status ' + (step.tone || '') + '" role="status">' + esc(L(step.status)) + '</p>';
    else html += '<p class="act-status" role="status"></p>';
    html += '<div class="act-actions">' + (step.back ? '<button type="button" class="btn" data-act="back">' + esc(L(step.back.label || { en: 'Back', hi: 'पीछे' })) + '</button>' : '') + (step.extra ? step.extra.map((x, k) => '<button type="button" class="btn" data-extra="' + k + '">' + esc(L(x.label)) + '</button>').join('') : '') + (step.next ? '<button type="button" class="btn pri" data-act="next"' + (step.next.enabled === false ? ' disabled' : '') + '>' + esc(L(step.next.label)) + '</button>' : '') + '</div>';
    html += '<p class="fine act-fine">' + esc(L(def.fine || { en: 'Simulation content: brands, creators, prices and results here are fictional.', hi: 'सिमुलेशन: यहाँ के ब्रांड, क्रिएटर, कीमतें और नतीजे काल्पनिक हैं।' })) + '</p>';
    body.innerHTML = html;
    body.querySelectorAll('[data-opt]').forEach(b => b.onclick = () => pick(id, opts[+b.dataset.opt]));
    body.querySelector('[data-act="next"]')?.addEventListener('click', () => pick(id, step.next));
    body.querySelector('[data-act="back"]')?.addEventListener('click', () => pick(id, step.back));
    body.querySelectorAll('[data-extra]').forEach(b => b.onclick = () => pick(id, step.extra[+b.dataset.extra]));
    if (step.visual) { const cv = $('actVis'), x = cv.getContext('2d'); try { step.visual(x, 0, 0, cv.width, cv.height); } catch (e) { /* visual not ready */ } }
    if (step.card) { const img = $('actCard'); img.src = step.card(); }
    const again = focusKey != null && body.querySelector('[data-opt="' + focusKey + '"]'); (again || body.querySelector('.act-opts .btn:not([disabled]), [data-act="next"]:not([disabled])'))?.focus({ preventScroll: true });
  }

  /* ---------- flow ---------- */
  function api(id) {
    return {
      c, st: state(id), refresh: () => refresh(id), complete: art => complete(id, art), say: (t, tone) => { const n = document.querySelector('#actPanel .act-status'); if (n) { n.textContent = L(t); n.className = 'act-status ' + (tone || ''); } if (isXR()) c.VRPanel?.toast?.(L(t)); },
      handle: () => c.handleOf(c.S.alias), name: () => c.S.alias, lang: () => c.S.lang, L, save,
    };
  }
  function pick(id, o) {
    if (!o || o.disabled) return;
    let before = null; try { before = DEFS[id].step(state(id), api(id)).key; } catch (e) { /* ignore */ }
    try { o.onPick && o.onPick(state(id), api(id)); } catch (e) { console.warn('[TrustActivities]', id, e); }
    c.Sound?.play?.('click'); if (isXR()) c.XRIO?.pulse?.(.25, 20);
    // Simulated audience reaction: a warning outcome costs a little, once per step; completion recovers it.
    try { const st = state(id), step = DEFS[id].step(st, api(id)); if (step.key === before && step.tone === 'warn' && step.status) { st._warned = st._warned || {}; if (!st._warned[step.key]) { st._warned[step.key] = 1; c.nudge && c.nudge(id, -6); } } } catch (e) { /* ignore */ }
    refresh(id);
  }
  function refresh(id) {
    save(); const def = DEFS[id]; try { def.sync && def.sync(state(id), api(id)); } catch (e) { console.warn('[TrustActivities] sync', id, e); }
    DEFS[id]._board?.scr.invalidate(); if (cur && cur.id === id && !isXR()) renderPanel();
  }
  function complete(id, art) {
    const first = !c.S.stamps[id];
    saveArtifact(id, art);
    window.TrustArcadeBridge?.awardLab(id); c.nudge && c.nudge(id, 22);
    window.TrustLabs?.recordNote?.(id, art.summary);
    c.logEvent && c.logEvent('activity_complete', { niche: id, verdict: art.verdict || '', revised: !!art.revised });
    const m = c.PEOPLE_BY['mentor_' + id]; if (m && m.ok) { m.once('cheer'); }
    if (first) c.toast(L({ en: 'Takeaway card saved to your passport.', hi: 'टेकअवे कार्ड आपके पासपोर्ट में सेव हुआ।' }), 'ok');
  }
  /* ---------- physical-first: props in the room operate the same step options ----------
     bind(mesh, { stepKey: optionId | index | 'next' | fn(step, st) → option }, extra). The prop glows when the current step
     wants it; clicking, tapping or triggering it performs exactly the option the panel would. Decisions stay on the panel. */
  const PROPS = [];
  function optFor(id, rec) {
    const def = DEFS[id]; if (!def || !def._built) return null; let step; try { step = def.step(state(id), api(id)); } catch (e) { return null; }
    const m = rec.map[step.key] ?? (rec.map['*'] || null); if (m == null) return { step, o: null };
    let o = null;
    if (m === 'next') o = step.next && step.next.enabled !== false ? step.next : null;
    else if (typeof m === 'number') o = (step.options || [])[m];
    else if (typeof m === 'function') o = m(step, state(id));
    else o = (step.options || []).find(x => x.id === m);
    return { step, o: o && !o.disabled ? o : null };
  }
  let markGeo = null, markMat = null;
  function bindProp(id, root, map, extra = {}) {
    // root: the prop (mesh or group). The hit target is root itself when it is a mesh, else an invisible box around it.
    if (!root) return null; const T = c.THREE; root.userData.dynamic = true; root.updateWorldMatrix(true, true);
    const pname = 'prop_' + id + '_' + (extra.name || PROPS.filter(r => r.id === id).length); if (!root.name) root.name = pname;
    const inv = root.matrixWorld.clone().invert(), box = new T.Box3();
    root.traverse(o => { if (o.isMesh && o.geometry && o.visible !== false) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld)); box.union(b); } });
    if (box.isEmpty()) box.set(new T.Vector3(-.1, 0, -.1), new T.Vector3(.1, .2, .1));
    let hit = extra.hit || root;
    if (hit.isMesh) hit.raycast = T.Mesh.prototype.raycast;   // display-only canvases become pickable when bound
    if (!hit.isMesh) { const sz = box.getSize(new T.Vector3()), ctr = box.getCenter(new T.Vector3()); hit = c.mesh(c.boxGeo(Math.max(.12, sz.x + .06), Math.max(.12, sz.y + .06), Math.max(.12, sz.z + .06)), c.MAT.hidden, root, ctr.x, ctr.y, ctr.z); hit.name = 'hit_' + pname; }
    // A bobbing marker above the prop says "this is what the step wants" without touching the prop's own materials.
    if (!markGeo) { markGeo = new T.ConeGeometry(.045, .1, 12); markMat = new T.MeshBasicMaterial({ color: '#ffc061', toneMapped: false }); }
    const mark = new T.Mesh(markGeo, markMat); mark.rotation.x = Math.PI; mark.visible = false; mark.raycast = () => {}; mark.userData.dynamic = true; mark.userData.noCull = true;
    const top = box.max.y + .16; mark.position.set((box.min.x + box.max.x) / 2, top, (box.min.z + box.max.z) / 2); root.add(mark);
    const rec = { id, mesh: root, hit, map, extra, mark, y0: top, name: hit.name }; PROPS.push(rec);
    c.setInteractable(hit, {
      reach: extra.reach || 3.6, outline: extra.outline !== false,
      cue: () => { if (!cur || cur.id !== id) return L(extra.startCue || DEFS[id].verb); const r = optFor(id, rec); if (r && r.o) return (extra.cue ? L(extra.cue) + ' · ' : '') + L(r.o.label); if (r && r.step && r.step.key === 'card') return L({ en: 'Done here — your card is in your passport', hi: 'यहाँ पूरा — आपका कार्ड पासपोर्ट में है' }); return L(extra.idle) || L({ en: 'Not yet — the props with a marker are next', hi: 'अभी नहीं — निशान वाली चीज़ें अगली हैं' }); },
      onClick: () => {
        if (!cur || cur.id !== id) { open_(id); const r = optFor(id, rec); if (r && r.o) pick(id, r.o); return; }
        const r = optFor(id, rec); if (r && r.o) { pick(id, r.o); return; }
        c.toast && c.toast(L({ en: 'Not this one yet — the props with a marker are what this step needs.', hi: 'अभी यह नहीं — जिन चीज़ों पर निशान है, वही इस कदम के लिए हैं।' }));
      },
    });
    return rec;
  }
  let propT = 0;
  function updateProps(dt) {
    propT += dt; const bob = Math.sin(propT * 3.4) * .03, evalNow = (propT - (updateProps.last || 0)) > .12;
    if (evalNow) updateProps.last = propT;   // step() is re-evaluated ~8 times a second, not per frame
    for (const rec of PROPS) {
      if (!evalNow) { if (rec._live) rec.mark.position.y = rec.y0 + bob; continue; }
      let live = false;
      if (cur && cur.id === rec.id) { const r = optFor(rec.id, rec); live = !!(r && r.o); }
      else if (!cur && rec.extra.first) { const P = c.REFS.pav[rec.id]; live = !!P && !c.S.stamps[rec.id] && Math.hypot(c.player.x - P.def.cx, c.player.z - P.def.z) < 10; }
      rec.mark.visible = live; if (live) rec.mark.position.y = rec.y0 + bob; rec._live = live;
    }
  }
  function open_(id) {
    if (!DEFS[id]) return false;
    if (cur && cur.id !== id) close(true);
    const def = DEFS[id]; cur = { id }; state(id);
    if (!isXR()) {
      ensurePanel().classList.remove('hidden'); document.body.classList.add('activity-open');
      c.S.ui.modal = 'activity'; c.stopMotion(); c.releasePointer();
      const v = def.view, P = c.REFS.pav[id], at = P.local(v.lx, v.lz), look = P.local(v.look[0], v.look[2]);
      const yaw = Math.atan2(-(look.x - at.x), -(look.z - at.z)) - (innerWidth > 820 ? .2 : 0), pitch = Math.atan2(v.look[1] - 1.62, Math.hypot(look.x - at.x, look.z - at.z));
      tween = { t: 0, from: { x: c.player.x, z: c.player.z, yaw: c.player.yaw, pitch: c.player.pitch }, to: { x: at.x, z: at.z, yaw, pitch } };
      const dy = ((tween.to.yaw - tween.from.yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; tween.to.yaw = tween.from.yaw + dy;
      renderPanel();
    }
    window.TrustLabs && document.getElementById('labLaunchBar')?.classList.add('hidden');
    refresh(id); c.logEvent && c.logEvent('activity_open', { niche: id });
    return true;
  }
  function close(silent) {
    if (!cur) return; const id = cur.id; cur = null; tween = null;
    if (panel) panel.classList.add('hidden'); document.body.classList.remove('activity-open');
    if (c.S.ui.modal === 'activity') c.S.ui.modal = null;
    DEFS[id]._board?.scr.invalidate(); try { DEFS[id].onClose && DEFS[id].onClose(state(id), api(id)); } catch (e) { /* ignore */ }
    window.TrustLabs?.updateZoneTrigger(c.S.zone); if (!silent) c.Sound?.play?.('close');
  }
  function update(dt) {
    updateProps(dt);
    if (!c) return; updateTask(dt);
    if (tween && !isXR()) {
      tween.t = Math.min(1, tween.t + dt / .75); const k = tween.t * tween.t * (3 - 2 * tween.t), a = tween.from, b = tween.to;
      c.player.x = a.x + (b.x - a.x) * k; c.player.z = a.z + (b.z - a.z) * k; c.player.yaw = a.yaw + (b.yaw - a.yaw) * k; c.player.pitch = a.pitch + (b.pitch - a.pitch) * k;
      if (tween.t >= 1) tween = null;
    }
    for (const [id, def] of Object.entries(DEFS)) {
      if (!def._built) continue; const P = c.REFS.pav[id], d = Math.hypot(c.player.x - P.def.cx, c.player.z - P.def.z), mine = cur && cur.id === id;
      // Interior installations only draw when the visitor is close enough to see into the room.
      const show = mine || d < 22; if (def.g && def.g.visible !== show) def.g.visible = show; if (def._board && def._board.g.visible !== (mine || d < 26)) def._board.g.visible = mine || d < 26;
      if (def.tick && (d < 14 || mine)) { try { def.tick(dt, state(id), api(id)); } catch (e) { /* keep running */ } }
    }
  }
  /* One shared task light follows the open (or nearest) activity, so focal props read clearly without adding a light per room. */
  let task = null;
  function updateTask(dt) {
    if (!task) return; let best = null, bd = 9;
    if (cur && DEFS[cur.id].ownLight) { task.k = 0; task.light.intensity = 0; return; }
    for (const [id, def] of Object.entries(DEFS)) { if (!def._built || !def.focus) continue; const P = c.REFS.pav[id], f = P.local(def.focus[0], def.focus[2]), d = Math.hypot(c.player.x - f.x, c.player.z - f.z); if ((cur && cur.id === id) || d < bd) { best = { id, f, def }; bd = (cur && cur.id === id) ? -1 : d; } }
    const want = best && !(cur && cur.id === best.id && best.def.ownLight) ? 1 : 0;
    if (best && task.id !== best.id) { const P = c.REFS.pav[best.id], fp = best.def.focus, tgt = P.group.localToWorld(new c.THREE.Vector3(fp[0], fp[1], fp[2])), src = P.group.localToWorld(new c.THREE.Vector3(fp[0] + .8, 3.9, fp[2] + 1.6)); task.light.position.copy(src); task.light.target.position.copy(tgt); task.light.target.updateMatrixWorld(); task.id = best.id; task.k = 0; }
    task.k = Math.min(1, Math.max(0, task.k + (want ? dt : -dt) * 2)); task.light.intensity = 38 * task.k;
  }
  function install(deps) {
    c = deps; load();
    task = { light: new c.THREE.SpotLight('#fff0dc', 0, 9, .5, .65, 1.4), id: null, k: 0 }; task.light.castShadow = false; c.REFS.pav.fashion.group.parent.add(task.light, task.light.target);
    for (const [id, def] of Object.entries(DEFS)) {
      try { def.build(c, c.REFS.pav[id], api(id));
        // Lights move to an always-visible twin group with the same transform: culling the props must not change the
        // scene's light count (every change recompiles every visible material).
        if (def.g && def.g.parent) { const ls = def.g.children.filter(ch => ch.isLight); if (ls.length) { const gl = new c.THREE.Group(); gl.name = id + '_activity_lights'; gl.position.copy(def.g.position); gl.quaternion.copy(def.g.quaternion); gl.scale.copy(def.g.scale); def.g.parent.add(gl); ls.forEach(l => gl.add(l)); } }
        def._board = makeBoard(id, def.board); def._built = true;
        try { def.physical && def.physical(c, c.REFS.pav[id], (mesh, map, extra) => bindProp(id, mesh, map, extra)); } catch (e) { console.warn('[TrustActivities] physical', id, e); } def.sync && def.sync(state(id), api(id)); if (c.bakeStatic) { if (def.g) c.bakeStatic(def.g, id + '_activity_baked'); c.bakeStatic(def._board.g, id + '_board_baked'); } }
      catch (e) { console.warn('[TrustActivities] build failed', id, e); }
    }
    c.rebuildTargets && c.rebuildTargets();
    window.addEventListener('identitychange', () => { for (const d of Object.values(DEFS)) d._board?.scr.invalidate(); });
  }
  window.TrustActivities = {
    define, install, update, open: open_, close, handles: id => !!(DEFS[id] && DEFS[id]._built), isOpen: () => !!cur, current: () => cur && cur.id,
    artifacts, state: id => state(id), reset(id) { delete ST[id]; save(); refresh(id); },
    pick: (id, k) => { const st = state(id), step = DEFS[id].step(st, api(id)); const o = k === 'next' ? step.next : (step.options || [])[k]; pick(id, o); return DEFS[id].step(state(id), api(id)).key; },
    stepKey: id => DEFS[id].step(state(id), api(id)).key,
    refresh: id => refresh(id),
    complete: (id, art) => complete(id, art),
    // Pick an option by its id while a given step is showing (used by in-world props).
    choose(id, stepKey, optId) { if (!cur || cur.id !== id) return false; const step = DEFS[id].step(state(id), api(id)); if (step.key !== stepKey) return false; const o = (step.options || []).find(x => x.id === optId); if (o) pick(id, o); return !!o; },
    defs: DEFS, props: () => PROPS.map(r => ({ id: r.id, name: r.name, live: !!r._live })),
  };
})();
