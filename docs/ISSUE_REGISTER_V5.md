# Creator Night v5 — live issue register

Branch `festival-v5`, started from published `main` at `3510507` (35105078…).
Every row: issue → how to reproduce → severity → cause → fix → verification evidence.
Severity: **S0** hangs / blocks the visit · **S1** breaks an activity or input path · **S2** confusing or ugly but usable · **S3** polish.

Measurement note: all browser numbers here come from headless Chromium with SwiftShader (software WebGL) on a 2-core container.
They are useful for *relative* comparisons (before/after on the same machine, draw calls, shader compiles, long tasks).
They are **not** device frame rates. No phone or Quest frame rate is claimed anywhere in this register.

## Performance (priority zero)

| ID | Issue | Reproduce | Sev | Cause | Fix | Evidence |
|---|---|---|---|---|---|---|
| P-01 | Phones start on medium quality with bloom, MSAA and a half-float composer | Open the site on any touch device; `TrustArcade.stats()` → `quality:'medium', post:true` | S0 | `QUALITY = QUALITY_PARAM \|\| 'medium'` for everyone; `Post.init()` always ran | Device tier: touch, headset 2D browser, ≤4 cores or ≤4 GB start on **low** (no composer, no moon shadow, no page-canvas MSAA). Composer is created lazily only when a tier with post is active, and disposed when it is not | `docs/qa/v5/prof-before-default.json` (q medium, post true) vs `prof-after-default.json` (q low, post false on the 2-core test machine) |
| P-02 | Photo capture ran the post composer even in low quality | Low tier → take a photo; capture path calls `Post.composer.render()` | S1 | `captureCamera` checked only `Post.composer && !XRS.active` | Capture uses `Post.active()` (tier + ladder); low tier renders once with the plain renderer | Code: `captureCamera`; `stats().post` false in low |
| P-03 | Adaptive quality never reacted on slow devices | Run at 2–5 fps: AutoQ stays on the starting tier for minutes | S0 | FPS was computed from the simulation step clamped to 0.05 s, needed 1 s of *clamped* time per sample, and was disabled whenever any modal (including the activity panel) was open | AutoQ samples the **real** rAF interval (unclamped), counts long frames (>100 ms), runs during activity and ride panels, ignores hidden tabs / resumed loops / XR, probes each step and reverts if a step does not help (e.g. a 30 Hz power-saving cap). It only changes render scale and post — never light counts, so no shader recompiles | `TrustArcade.stats().autoq` and `.autoqLog` |
| P-04 | Walking between zones recompiled dozens of shaders (multi-second hitches on phones) | Walk hub → coaster: `renderer.info.programs` 123 → 148 | S0 | Activity lights (fashion flash, beauty light) were children of groups hidden beyond 22 m, so the visible point-light count changed 14→15→16; every change re-keys every visible material | Activity lights live in an always-visible twin group (intensity carries on/off). Light tier changes only when the visitor changes quality. XR entry no longer swaps light tiers | Probe `steps/progs.cjs`: programs **68 → 68** across hub/coaster/fashion/beauty/market (was 118 → 150), light count constant at 16 |
| P-05 | Entry view drew ~880 calls / ~790 k triangles on medium (684 / 523 k on low) | `go entry`, `stats()` | S0 | Every small prop in the 76 m festival was drawn at any distance; stage parts unmerged | Layer-based small-object distance culling (`FarCull`, never fights `.visible`), static stage parts merged (movers, LED, IMAG, trophies, panel set stay live) | Low tier: entry **684 → 350** calls, 523 k → 284 k tris; hub 485 → 296; market 423 → 319 (`steps/draws.cjs`) |
| P-06 | First visit to an area uploaded textures mid-walk | Fast-travel to market/food in the before profile: long tasks 5.8–6.3 s (software GL) | S1 | Textures uploaded on first sight | During loading: `compileAsync` (existing) + `renderer.initTexture` for every scene texture, yielding to the loader | After profile: worst long task 1.9 s (software GL) vs 6.3 s before |
| P-07 | Sheen and transmission materials in activities | Open fashion / beauty | S2 | `MeshPhysicalMaterial` with sheen; transmission glass forces an extra opaque-scene render | Standard materials (transparent glass without transmission) | `grep MeshPhysicalMaterial js/` → none |
| P-08 | Canvas screens redrew while hidden or far away | 163 canvas screens; dirty ones uploaded regardless of parent visibility | S2 | `if (s.mesh.visible \|\| s.live)` ignored parents and distance | Redraw only when visible through the parent chain and within reading range (42 m; live screens 70 m); dirty flag kept until then | `TrustArcade.prof().redrawsPerFrame` |
| P-09 | Measured FPS shown to the visitor was wrong on slow devices | `Perf.fps` used clamped dt | S2 | same as P-03 | `Perf` uses real intervals in the live loop | `stats().fps`, `stats().worstFrame` |

Remaining performance limits (not fixed, stated honestly):
- People still cost one to three draw calls each inside the avatar range (22 m low / 28 m medium). No impostors yet.
- No KTX2/Meshopt conversion of the curated models was done in this pass (see asset manifest notes).
- No physical phone or Quest frame-rate measurement exists for this branch.

## Interaction, games and zones

| ID | Issue | Reproduce (v4) | Sev | Cause | Fix | Evidence |
|---|---|---|---|---|---|---|
| I-01 | A single press could rotate the camera and click/throw at once; no shared held-object owner | Drag on a ball in v4: camera turns and nothing is held | S1 | Each system read raw pointer events | `Manip` owns a press from down to up; `Held` owns the one held object | `scripts/qa/dunk.cjs`, `drink.cjs` |
| I-02 | Ball pit throw and the flat Claim Dunk quiz were separate games | Open the pit dialog: a 2D sorter | S1 | `renderDunk` duplicated the game in HTML | One 3D game; edge launcher and dialog drive the same ball and scoring | dunk-pair.jpg, suite check “ball pit” |
| I-03 | Claim Dunk forced every claim into PROOF or HYPE | Weak-but-possible claims had no home | S2 | Two hoops | CHECK hoop over the north mouth; wrong-hoop explanations distinguish “not shown yet” from “false” | dunk logs |
| I-04 | Claw was an HTML slider; capsule bed hidden under the floor plate | v4 claw dialog; look through the glass: no capsules | S1 | Capsules at y 0.62–0.86, floor plate top 1.07 | Bed raised onto the plate; joystick/pad/DROP; exact grab; chute; tray; card | claw-grid.jpg |
| I-05 | Maze used jump-cut teleports and hid questions above head height | Answer fork 1: screen fades to the next fork | S1 | `fastTravel` on correct answers; boards at 2.65 m | Barriers that lift; walk-through; question at 2.2 m; options at chest height | maze-grid.jpg |
| I-06 | Maze guide covered the right-hand barrier | Desktop at fork 1: the guide panel sits over it | S2 | Fixed bottom-right panel | Guide moves to the top-right on wide screens | maze.cjs (wrong click now reaches the barrier) |
| I-07 | Pavilion activities were played on panels | Six activities in v4 | S1 | Step machines with options only on HTML/board | Props bound to step options with markers | acts.cjs: all six DONE with prop clicks |
| I-08 | Food made taste claims a visitor cannot verify | Food step 1 “taste” notes | S2 | Copy | Judged by look on the supplied dish artwork | pavilions-grid.jpg |
| I-09 | Drink was a camera-glued cup with no put-down | Buy a drink in v4: cup stays in view forever | S1 | `handDrink` attached to the camera | Full lifecycle with surfaces, bin and one authoritative cup | drink-pair.jpg |
| I-10 | Free-chai hotspot gave instant drinks next to the paid counter | Click the chai counter | S2 | Old v3 hotspot | Removed | drink.cjs |
| I-11 | Manual DJ playback left the lawn crowd standing still | Press “Play Bollywood Mix” outside the DJ segment | S2 | Crowd only read the show segment | Crowd also follows `TrustDJ.playing`, staggered, some filming | code: `Social.update` |
| I-12 | Two tracks during the DJ set; loop read as “Arabian Nights” | Sound on during the DJ segment | S2 | `MIX.dj` played `music_main` under the DJ mix | DJ mix only; lounge bed between sets; loop removed from loading | code: `Sound.MIX` |
| I-13 | Panel captions stayed armed after leaving | Listen, walk away, come back later | S3 | Flag never cleared | Clears when you leave (>22 m) or the panel ends | code: `updateSubs` |
| I-14 | Portal took visitors out to the archived v1 exhibit | Click “Step inside” at the arcade tent | S1 | `goArcade()` | Portal and signage removed; tent kept | grep: no `arcade/index.html` navigation |
| X-01 | XR head pose ignored the rig transform | IWER: push the stick to teleport; rig jumped ~39 m | S0 (XR) | `renderer.xr.getCamera().getWorldPosition()` recomputes from the array camera's local matrix | Head pose from the user camera (rig applied by three) | xr-iwer.cjs: ~2 m teleport along the pointed path |
| X-02 | Squeeze was teleport, so grabbing and teleporting collided | Quest: squeeze near a ball | S1 | Input mapping | Trigger select, grip grab, right stick teleport | xr-iwer.cjs |
| X-03 | No passthrough AR | — | S1 (brief) | Not built | `immersive-ar` mode (tabletop + life-size stations) | ar-pair.jpg |
