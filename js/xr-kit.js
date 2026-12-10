/* XR kit — makes every HTML dialog usable inside a headset.
   While an immersive session runs, the open dialog is mirrored onto a world-space panel:
   text, images, buttons, toggles, sliders, selects and text fields (with an in-headset keyboard).
   Controller rays click the real DOM controls, so desktop, mobile and VR share one code path. */
(() => {
  let c = null;
  const M = {
    group: null, screen: null, el: null, blocks: [], scroll: 0, contentH: 0, viewH: 0,
    dirty: true, since: 0, kb: null, caps: false, placed: false, observer: null, title: '', closeEl: null,
  };
  const overlays = [];               // {mesh, screen, active()} tested before world geometry
  const ray = { rc: null };
  const PANEL_W = 1.46, PANEL_H = 0.98, PPM = 780;

  const clean = s => String(s || '').replace(/\s+/g, ' ').trim();
  function shown(el) {
    if (!el || !el.isConnected) return false;
    if (el.closest('.hidden,[hidden],[aria-hidden="true"]')) return false;
    const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false;
    return el.getClientRects().length > 0;
  }
  function findDialog() {
    const list = [...document.querySelectorAll('[role="dialog"], .modal')].filter(el => !el.dataset.xrNative && el.id !== 'start' && shown(el));
    if (!list.length) return null;
    list.sort((a, b) => (+getComputedStyle(a).zIndex || 0) - (+getComputedStyle(b).zIndex || 0));
    return list[list.length - 1];
  }
  function labelFor(el) {
    if (el.labels && el.labels.length) {
      const l = el.labels[0].cloneNode(true); l.querySelectorAll('input,select,textarea').forEach(n => n.remove());
      const t = clean(l.textContent); if (t) return t;
    }
    return clean(el.getAttribute('aria-label') || el.title || el.placeholder || el.name || '');
  }
  const CONTROL = 'button,input,select,textarea,img,canvas,h1,h2,h3,h4,p,li,label,a[href],[role="button"],[role="status"],div,section,ul,ol,figure,figcaption,small,strong';
  function extract(root) {
    const out = []; let title = '';
    const push = b => out.push(b);
    const walk = el => {
      for (const n of el.childNodes) {
        if (n.nodeType === 3) { const t = clean(n.textContent); if (t && t.length > 1) push({ t: 'p', text: t }); continue; }
        if (n.nodeType === 1) visit(n);
      }
    };
    const visit = n => {
      {
        if (n.dataset?.xrSkip !== undefined || !shown(n)) return;
        const tag = n.tagName;
        if (tag === 'BUTTON' || n.getAttribute('role') === 'button' || (tag === 'A' && n.getAttribute('href'))) {
          if (n.matches('.x,.lab-close,[data-close]') || /^(close|×|✕)$/i.test(clean(n.textContent))) { return; }
          const label = clean(n.innerText || n.getAttribute('aria-label') || n.title) || '•';
          push({ t: 'btn', el: n, label, dis: !!n.disabled || n.getAttribute('aria-disabled') === 'true', on: n.getAttribute('aria-pressed') === 'true' || n.getAttribute('aria-checked') === 'true' || n.classList.contains('on') || n.classList.contains('active'), pri: n.classList.contains('pri') });
          return;
        }
        if (tag === 'INPUT') {
          const ty = (n.type || 'text').toLowerCase();
          if (ty === 'hidden' || ty === 'file') return;
          if (ty === 'checkbox' || ty === 'radio') push({ t: 'check', el: n, label: labelFor(n), on: n.checked, radio: ty === 'radio', dis: n.disabled });
          else if (ty === 'range') push({ t: 'range', el: n, label: labelFor(n), min: +n.min || 0, max: n.max === '' ? 100 : +n.max, step: +n.step || 1, v: +n.value, vt: n.getAttribute('aria-valuetext'), dis: n.disabled });
          else push({ t: 'input', el: n, label: labelFor(n), v: n.value, ph: n.placeholder, dis: n.disabled });
          return;
        }
        if (tag === 'TEXTAREA') { push({ t: 'input', el: n, label: labelFor(n), v: n.value, ph: n.placeholder, multi: true, dis: n.disabled }); return; }
        if (tag === 'SELECT') { push({ t: 'select', el: n, label: labelFor(n), opts: [...n.options].map(o => clean(o.text)), i: n.selectedIndex, dis: n.disabled }); return; }
        if (tag === 'IMG') { if (n.complete && n.naturalWidth > 8 && n.offsetWidth > 24) push({ t: 'img', el: n }); return; }
        if (tag === 'CANVAS') { if (n.width > 24 && n.offsetWidth > 24) push({ t: 'img', el: n }); return; }
        if (/^H[1-4]$/.test(tag)) { const t = clean(n.innerText); if (!title && +tag[1] <= 2) title = t; else if (t) push({ t: 'h', text: t }); return; }
        if (tag === 'LABEL') {
          const ctl = n.querySelectorAll('input,select,textarea'); if (ctl.length) { ctl.forEach(visit); return; }
          if (n.control) return;
        }
        const leaf = !n.querySelector(CONTROL);
        if (leaf) { const t = clean(n.innerText); if (t) push({ t: n.getAttribute('role') === 'status' || n.matches('.status,[aria-live]') ? 'status' : (n.matches('.fine,small,.lab-kicker,.social-kicker,.kicker') ? 'fine' : 'p'), text: t }); return; }
        walk(n);
      }
    };
    walk(root);
    if (!title) { const lb = root.getAttribute('aria-labelledby'); title = clean(lb && document.getElementById(lb)?.innerText) || clean(root.getAttribute('aria-label')) || 'Activity'; }
    return { blocks: out, title };
  }
  function closeTarget(root) {
    return root.querySelector('.x,.lab-close,[data-close],button[aria-label^="Close" i]');
  }
  function closeDialog() {
    const el = M.el; if (!el) return;
    const btn = closeTarget(el);
    if (btn) btn.click();
    else if (c.S.ui.modal && document.getElementById(c.S.ui.modal) === el) c.closeModal(c.S.ui.modal);
    else el.classList.add('hidden');
    M.kb = null; M.dirty = true;
  }

  /* ---------- drawing ---------- */
  function wrap(ctx, text, maxW, size, weight = 500) { ctx.font = c.F(size, weight); return c.wrapLines(ctx, text, maxW); }
  function layout(ctx, W) {
    // Returns positioned items; buttons with short labels share rows.
    const X0 = 40, X1 = W - 108, CW = X1 - X0, items = []; let y = 0;
    const B = M.blocks;
    for (let i = 0; i < B.length; i++) {
      const b = B[i];
      if (b.t === 'btn') {
        const row = [b]; while (B[i + 1] && B[i + 1].t === 'btn' && row.length < 3) row.push(B[++i]);
        const short = row.every(r => r.label.length <= 26);
        const per = short ? row.length : 1;
        for (let k = 0; k < row.length; k += per) {
          const seg = row.slice(k, k + per), gap = 14, w = (CW - gap * (seg.length - 1)) / seg.length;
          const lines = Math.max(...seg.map(s => wrap(ctx, s.label, w - 36, 27, 700).length));
          const h = Math.max(72, 30 + Math.min(lines, 3) * 32);
          seg.forEach((s, j) => items.push({ b: s, x: X0 + j * (w + gap), y, w, h }));
          y += h + 14;
        }
        continue;
      }
      if (b.t === 'p' || b.t === 'fine' || b.t === 'status' || b.t === 'h') {
        const size = b.t === 'h' ? 33 : b.t === 'fine' ? 23 : 28, wt = b.t === 'h' ? 800 : b.t === 'status' ? 700 : 500;
        const lines = wrap(ctx, b.text, CW - (b.t === 'status' ? 40 : 0), size, wt).slice(0, 14);
        const h = lines.length * size * 1.3 + (b.t === 'status' ? 26 : 10);
        items.push({ b, x: X0, y, w: CW, h, lines, size, wt }); y += h + 6; continue;
      }
      if (b.t === 'img') {
        const iw = b.el.naturalWidth || b.el.width, ih = b.el.naturalHeight || b.el.height;
        const h = Math.min(250, CW * ih / iw), w = h * iw / ih;
        items.push({ b, x: X0 + (CW - w) / 2, y, w, h }); y += h + 14; continue;
      }
      if (b.t === 'check') { const lines = wrap(ctx, b.label, CW - 90, 27, 600).slice(0, 4); const h = Math.max(70, 24 + lines.length * 34); items.push({ b, x: X0, y, w: CW, h, lines }); y += h + 10; continue; }
      if (b.t === 'range') { items.push({ b, x: X0, y, w: CW, h: 128 }); y += 140; continue; }
      if (b.t === 'select') { items.push({ b, x: X0, y, w: CW, h: 112 }); y += 124; continue; }
      if (b.t === 'input') { items.push({ b, x: X0, y, w: CW, h: b.multi ? 150 : 112 }); y += (b.multi ? 162 : 124); continue; }
    }
    return { items, height: y };
  }
  const fire = (el, type) => el.dispatchEvent(new Event(type, { bubbles: true }));
  function act(fn) { return () => { try { fn(); } catch (e) { console.warn('[TrustXR] action failed', e); } M.dirty = true; c.Sound?.play?.('click'); } }
  function draw(ctx, W, H, s) {
    c.darkBg(ctx, W, H, true, 30);
    const HEAD = 96;
    if (M.kb) { drawKeyboard(ctx, W, H, s); return; }
    c.txt(ctx, M.title, 40, 64, 38, { d: true, w: 800, maxW: W - 330 });
    c.uiBtn(ctx, s, 'xr_recenter', W - 270, 20, 120, 60, 'Bring', { kind: 'ghost', size: 24, onClick: () => place(true) });
    c.uiBtn(ctx, s, 'xr_close', W - 136, 20, 100, 60, '✕', { kind: 'ghost', size: 30, onClick: act(closeDialog) });
    const { items, height } = layout(ctx, W);
    const top = HEAD + 8, viewH = H - top - 24; M.viewH = viewH; M.contentH = height;
    M.scroll = Math.max(0, Math.min(M.scroll, Math.max(0, height - viewH)));
    ctx.save(); ctx.beginPath(); ctx.rect(0, top, W, viewH); ctx.clip();
    for (const it of items) {
      const y = top + it.y - M.scroll; if (y + it.h < top - 4 || y > top + viewH + 4) continue;
      const visibleHit = y >= top - 2 && y + it.h <= top + viewH + 2;
      drawItem(ctx, s, it, y, visibleHit);
    }
    ctx.restore();
    if (height > viewH) {
      const sx = W - 88;
      c.uiBtn(ctx, s, 'xr_up', sx, top, 64, 100, '▲', { kind: 'ghost', size: 30, disabled: M.scroll <= 0, onClick: () => { M.scroll -= viewH * 0.7; s.invalidate(); } });
      c.uiBtn(ctx, s, 'xr_dn', sx, top + viewH - 100, 64, 100, '▼', { kind: 'ghost', size: 30, disabled: M.scroll >= height - viewH - 1, onClick: () => { M.scroll += viewH * 0.7; s.invalidate(); } });
      const trackY = top + 112, trackH = viewH - 224, k = viewH / height;
      c.rrect(ctx, sx + 26, trackY, 12, trackH, 6); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill();
      c.rrect(ctx, sx + 26, trackY + trackH * (M.scroll / height), 12, Math.max(30, trackH * k), 6); ctx.fillStyle = c.PALETTE.amber; ctx.fill();
    }
  }
  function drawItem(ctx, s, it, y, hit) {
    const b = it.b, id = 'm' + M.blocks.indexOf(b);
    if (b.t === 'btn') {
      c.uiBtn(ctx, s, id, it.x, y, it.w, it.h, b.label, { kind: b.pri ? 'primary' : 'ghost', selected: b.on, size: 27, wrap: true, disabled: b.dis || !hit, onClick: act(() => b.el.click()) });
      return;
    }
    if (b.t === 'p' || b.t === 'fine' || b.t === 'h' || b.t === 'status') {
      if (b.t === 'status') { c.rrect(ctx, it.x, y, it.w, it.h - 4, 16); ctx.fillStyle = 'rgba(252,175,69,.14)'; ctx.fill(); }
      ctx.font = c.F(it.size, it.wt); ctx.fillStyle = b.t === 'fine' ? 'rgba(250,247,244,.62)' : b.t === 'h' ? c.PALETTE.amber : '#FAF7F4'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      it.lines.forEach((ln, i) => ctx.fillText(ln, it.x + (b.t === 'status' ? 20 : 0), y + (b.t === 'status' ? 14 : 0) + it.size * (1.05 + i * 1.3)));
      return;
    }
    if (b.t === 'img') { try { c.rrect(ctx, it.x, y, it.w, it.h, 14); ctx.save(); ctx.clip(); ctx.drawImage(b.el, it.x, y, it.w, it.h); ctx.restore(); } catch { /* tainted or not ready */ } return; }
    if (b.t === 'check') {
      const hov = s.btn(id, it.x, y, it.w, it.h, hit && !b.dis ? act(() => b.el.click()) : null, { cue: b.label, disabled: b.dis || !hit });
      c.rrect(ctx, it.x, y, it.w, it.h, 18); ctx.fillStyle = hov ? 'rgba(252,175,69,.16)' : 'rgba(255,255,255,.05)'; ctx.fill();
      const bx = it.x + 18, by = y + it.h / 2 - 22; c.rrect(ctx, bx, by, 44, 44, b.radio ? 22 : 10); ctx.lineWidth = 3; ctx.strokeStyle = b.on ? c.PALETTE.amber : 'rgba(250,247,244,.6)'; ctx.stroke();
      if (b.on) { c.rrect(ctx, bx + 9, by + 9, 26, 26, b.radio ? 13 : 6); ctx.fillStyle = c.PALETTE.amber; ctx.fill(); }
      ctx.font = c.F(27, 600); ctx.fillStyle = '#FAF7F4'; ctx.textAlign = 'left'; it.lines.forEach((ln, i) => ctx.fillText(ln, it.x + 82, y + it.h / 2 - (it.lines.length - 1) * 17 + 10 + i * 34));
      return;
    }
    if (b.t === 'range') {
      c.txt(ctx, (b.label || 'Value') + ' · ' + (b.vt || b.v), it.x, y + 32, 27, { w: 700, maxW: it.w });
      const tx = it.x + 96, tw = it.w - 192, ty = y + 70, th = 34, k = (b.v - b.min) / Math.max(1e-6, b.max - b.min);
      const set = v => { const st = b.step || 1; v = Math.round((v - b.min) / st) * st + b.min; b.el.value = String(Math.max(b.min, Math.min(b.max, v))); fire(b.el, 'input'); fire(b.el, 'change'); };
      c.uiBtn(ctx, s, id + '_m', it.x, ty - 8, 80, 52, '−', { kind: 'ghost', size: 32, disabled: b.dis || !hit, onClick: act(() => set(+b.el.value - Math.max(b.step, (b.max - b.min) / 10))) });
      c.uiBtn(ctx, s, id + '_p', it.x + it.w - 80, ty - 8, 80, 52, '+', { kind: 'ghost', size: 32, disabled: b.dis || !hit, onClick: act(() => set(+b.el.value + Math.max(b.step, (b.max - b.min) / 10))) });
      c.rrect(ctx, tx, ty + 8, tw, th - 16, 9); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fill();
      c.rrect(ctx, tx, ty + 8, tw * k, th - 16, 9); ctx.fillStyle = c.PALETTE.amber; ctx.fill();
      ctx.beginPath(); ctx.arc(tx + tw * k, ty + th / 2, 20, 0, 7); ctx.fillStyle = '#FAF7F4'; ctx.fill();
      // Track segments act as direct jump targets.
      for (let i = 0; i < 10; i++) s.btn(id + '_t' + i, tx + tw * i / 10, ty - 6, tw / 10, th + 12, hit && !b.dis ? act(() => set(b.min + (b.max - b.min) * (i + 0.5) / 10)) : null, { cue: 'Set ' + (b.label || 'value') });
      return;
    }
    if (b.t === 'select') {
      c.txt(ctx, b.label || 'Choose', it.x, y + 30, 26, { w: 700, maxW: it.w });
      const go = d => { const n = b.el.options.length; b.el.selectedIndex = (b.el.selectedIndex + d + n) % n; fire(b.el, 'input'); fire(b.el, 'change'); };
      c.uiBtn(ctx, s, id + '_l', it.x, y + 44, 80, 62, '◀', { kind: 'ghost', size: 28, disabled: b.dis || !hit, onClick: act(() => go(-1)) });
      c.rrect(ctx, it.x + 92, y + 44, it.w - 184, 62, 16); ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fill();
      c.txt(ctx, b.opts[b.i] || '—', it.x + it.w / 2, y + 84, 27, { w: 600, align: 'center', maxW: it.w - 220 });
      c.uiBtn(ctx, s, id + '_r', it.x + it.w - 80, y + 44, 80, 62, '▶', { kind: 'ghost', size: 28, disabled: b.dis || !hit, onClick: act(() => go(1)) });
      return;
    }
    if (b.t === 'input') {
      c.txt(ctx, b.label || 'Text', it.x, y + 30, 26, { w: 700, maxW: it.w });
      const hov = s.btn(id, it.x, y + 44, it.w, it.h - 50, hit && !b.dis ? () => { M.kb = { el: b.el, label: b.label || b.ph || 'Type' }; s.invalidate(); } : null, { cue: 'Type with the headset keyboard' });
      c.rrect(ctx, it.x, y + 44, it.w, it.h - 50, 16); ctx.fillStyle = hov ? 'rgba(252,175,69,.16)' : 'rgba(255,255,255,.08)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(250,247,244,.35)'; ctx.stroke();
      const val = b.v || b.ph || ''; ctx.font = c.F(26, 500); ctx.fillStyle = b.v ? '#FAF7F4' : 'rgba(250,247,244,.45)';
      c.wrapLines(ctx, val, it.w - 40).slice(0, b.multi ? 3 : 1).forEach((ln, i) => ctx.fillText(ln, it.x + 20, y + 84 + i * 32));
      c.txt(ctx, '⌨ Tap to type', it.x + it.w - 20, y + it.h - 16, 20, { align: 'right', color: c.PALETTE.amber, w: 700 });
    }
  }
  const ROWS = ['1234567890', 'qwertyuiop', 'asdfghjkl\'', 'zxcvbnm,.?'];
  function drawKeyboard(ctx, W, H, s) {
    const k = M.kb, el = k.el, max = el.maxLength > 0 ? el.maxLength : 280;
    c.txt(ctx, k.label, 40, 62, 32, { d: true, w: 800, maxW: W - 80 });
    c.rrect(ctx, 40, 84, W - 80, 104, 18); ctx.fillStyle = 'rgba(255,255,255,.09)'; ctx.fill();
    ctx.font = c.F(28, 500); ctx.fillStyle = '#FAF7F4'; const lines = c.wrapLines(ctx, el.value + '▏', W - 120);
    lines.slice(-2).forEach((ln, i) => ctx.fillText(ln, 60, 126 + i * 36));
    c.txt(ctx, el.value.length + ' / ' + max, W - 56, 178, 20, { align: 'right', color: 'rgba(250,247,244,.55)' });
    const key = ch => () => { if (el.value.length < max) { el.value += ch; fire(el, 'input'); } s.invalidate(); };
    const kw = (W - 80 - 9 * 10) / 10, kh = 74; let y = 212;
    ROWS.forEach((row, r) => {
      const off = 40 + (10 - row.length) * (kw + 10) / 2;
      [...row].forEach((ch, i) => { const out = M.caps ? ch.toUpperCase() : ch; c.uiBtn(ctx, s, 'k' + r + '_' + i, off + i * (kw + 10), y, kw, kh, out, { kind: 'ghost', size: 30, onClick: key(out) }); });
      y += kh + 10;
    });
    const bw = (W - 80 - 30) / 4;
    c.uiBtn(ctx, s, 'k_shift', 40, y, bw, kh, M.caps ? 'abc' : 'ABC', { kind: 'ghost', size: 26, selected: M.caps, onClick: () => { M.caps = !M.caps; s.invalidate(); } });
    c.uiBtn(ctx, s, 'k_space', 50 + bw, y, bw, kh, 'Space', { kind: 'ghost', size: 26, onClick: key(' ') });
    c.uiBtn(ctx, s, 'k_back', 60 + bw * 2, y, bw, kh, '⌫ Delete', { kind: 'ghost', size: 26, onClick: () => { el.value = el.value.slice(0, -1); fire(el, 'input'); s.invalidate(); } });
    c.uiBtn(ctx, s, 'k_done', 70 + bw * 3, y, bw, kh, 'Done', { size: 28, onClick: () => { fire(el, 'change'); M.kb = null; M.dirty = true; s.invalidate(); } });
  }

  /* ---------- placement + picking ---------- */
  const _p = () => new c.THREE.Vector3();
  function headPose() {
    const cam = c.renderer.xr.getCamera(), p = _p(), d = _p(); cam.getWorldPosition(p); cam.getWorldDirection(d); d.y = 0;
    if (d.lengthSq() < 1e-6) d.set(0, 0, -1); d.normalize(); return { p, d };
  }
  function place(force) {
    if (!M.group) return; const { p, d } = headPose();
    if (!force && M.placed) {
      const to = M.group.position.clone().sub(p), dist = to.length(); to.y = 0; to.normalize();
      if (dist < 2.6 && to.dot(d) > 0.45) return;
    }
    M.group.position.copy(p).addScaledVector(d, 1.25); M.group.position.y = p.y - 0.14;
    M.group.lookAt(p.x, M.group.position.y, p.z); M.placed = true;
  }
  function registerOverlay(mesh, active) {
    mesh.renderOrder = 20; const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach(m => { m.depthTest = false; m.depthWrite = false; m.transparent = true; });
    overlays.push({ mesh, active: active || (() => true) });
  }
  function pickOverlay(o, d, maxReach = 6) {
    if (!overlays.length) return null; ray.rc = ray.rc || new c.THREE.Raycaster(); ray.rc.set(o, d); ray.rc.far = maxReach;
    let best = null;
    for (const ov of overlays) {
      if (!ov.active() || !visibleChain(ov.mesh)) continue;
      const hit = ray.rc.intersectObject(ov.mesh, false)[0];
      if (hit && (!best || hit.distance < best.distance)) best = { data: ov.mesh.userData.interact, mesh: ov.mesh, uv: hit.uv, point: hit.point, distance: hit.distance };
    }
    return best && best.data ? best : null;
  }
  function visibleChain(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }

  /* ---------- lifecycle ---------- */
  function install(deps) {
    c = deps; const T = c.THREE;
    M.group = new T.Group(); M.group.name = 'xr_dialog_mirror'; M.group.visible = false; c.scene.add(M.group);
    const back = new T.Mesh(c.rboxGeo(PANEL_W + 0.05, PANEL_H + 0.05, 0.02, 0.03), new T.MeshBasicMaterial({ color: '#0c0a12' }));
    back.position.z = -0.013; back.raycast = () => {}; M.group.add(back);
    M.screen = new c.CanvasScreen({ name: 'xr_dialog_mirror', w: PANEL_W, h: PANEL_H, ppm: PPM, draw: (ctx, w, h, s) => draw(ctx, w, h, s) });
    M.group.add(M.screen.mesh); registerOverlay(M.screen.mesh, () => M.group.visible); registerOverlay(back, () => false);
    M.observer = new MutationObserver(() => { M.dirty = true; });
    c.rebuildTargets && c.rebuildTargets();
  }
  function setEl(el) {
    if (M.el === el) return;
    if (M.observer) M.observer.disconnect();
    M.el = el; M.scroll = 0; M.kb = null; M.dirty = true;
    if (el) { M.observer.observe(el, { subtree: true, childList: true, attributes: true, characterData: true }); place(false); }
  }
  function update(dt) {
    if (!c || !M.group) return;
    const xr = c.XRS.active;
    if (!xr) { if (M.group.visible) M.group.visible = false; if (M.el) setEl(null); return; }
    M.since += dt;
    if (M.since > 0.2) { M.since = 0; setEl(findDialog()); }
    const suspended = !!c.VRPanel.mode;
    M.group.visible = !!M.el && !suspended;
    if (!M.el) return;
    if (M.dirty && M.since < 0.05) {
      const ex = extract(M.el); M.blocks = ex.blocks; M.title = ex.title; M.dirty = false; M.screen.invalidate();
    }
    // Right thumbstick scrolls the panel when it is long.
    const session = c.renderer.xr.getSession();
    if (session && M.contentH > M.viewH && !M.kb) for (const src of session.inputSources) {
      if (src.handedness !== 'right' || !src.gamepad) continue; const ay = src.gamepad.axes.length >= 4 ? src.gamepad.axes[3] : 0;
      if (Math.abs(ay) > 0.35) { M.scroll += ay * dt * 900; M.screen.invalidate(); }
    }
    if (M.screen.dirty) M.screen.redraw(0);
  }
  window.TrustXR = {
    install, update, registerOverlay,
    pick: pickOverlay,
    blocking: () => !!(c && c.XRS.active && M.el && M.group.visible),
    close: closeDialog,
    get el() { return M.el; },
    refresh() { M.dirty = true; },
    snapshot: () => { M.screen.redraw(0); return M.screen.canvas.toDataURL('image/jpeg', .85); },
    debug: () => ({ title: M.title, blocks: M.blocks.map(b => b.t + ':' + (b.label || b.text || '').slice(0, 40)), contentH: M.contentH, viewH: M.viewH, kb: !!M.kb }),
    _extract: el => extract(el),
  };
})();
