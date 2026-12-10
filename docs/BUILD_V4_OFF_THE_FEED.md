# Creator Night · v4 build ("Off the Feed" brief)

Unofficial student concept. Not affiliated with, endorsed by or connected to Instagram or Meta. Every creator, brand stall
brief, post, price, product and result inside the activities is fictional simulation content; brand stalls are educational
concepts, not partnerships.

This build implements the *Creator Night Master Audit and Claude Build Brief* (sections 4–19) on top of commit `e743633`.
It keeps the existing stack: vanilla Three.js r170, one `index.html` plus add-on modules, GitHub Pages.

## How to run and check

| What | How |
| --- | --- |
| Local preview | `python3 -m http.server 8127` in the repo root, then open `http://127.0.0.1:8127/` |
| Headset | Open the deployed GitHub Pages URL in the headset browser (Quest Browser or another WebXR browser) and press **Enter VR**. WebXR needs HTTPS, which Pages provides. |
| Regression suite | `node scripts/verify-offthefeed.cjs desktop http://127.0.0.1:8127/` and `... mobile ...` (needs Playwright; set `CHROME_PATH` if Chromium is not on the default path). Results go to `output/playwright/v4/<mode>-results.json`. |
| Debug helpers (with `?test=1`) | `TrustArcade.roster()`, `TrustArcade.castAudit()`, `TrustArcade.drawBreakdown()`, `TrustRides.debug()`, `TrustActivities.artifacts()`, `TrustXR.debug()` |

## Issue register

Status key: **Fixed** = implemented and covered by a regression check · **Improved** = implemented, judged visually · **Open** = not done in this build.

| ID | Brief issue | Status | What changed | Where |
| --- | --- | --- | --- | --- |
| P0-1 | Trust Fall arrival offered the coaster (overlapping boarding areas) | Fixed | Each ride owns a non-overlapping boarding rectangle; arrival points sit inside their own region; one launch button follows the region you stand in. | `js/rides.js` (`RIDES`, `regionAt`) |
| P0-2 | Newer activities were HTML-only dialogs, unusable in VR | Fixed | `TrustXR` mirrors any open dialog onto a world-space panel with ray-clickable buttons, toggles, sliders, selects and an in-headset keyboard. The six pavilion activities also have their own world boards. | `js/xr-kit.js`, `js/activities.js` |
| P0-3 | Desktop ride camera differed from the XR rig | Fixed | Rides move the XR rig (yaw only, horizon kept level) and keep head tracking; an in-world **Exit ride** button and B/Y exit at any time; rig and controls are restored at a safe exit point. | `js/rides.js` (`xrCalibrate`, `xrPlace`, `disembark`) |
| P1 | Coaster passed through trees | Fixed | New track; swept-envelope clearance check against every tree canopy and the tent roof at 600 samples; any conflicting tree is hidden automatically (none conflict on the current track). | `js/rides.js` (`sweepClearance`) |
| P1 | Summit view blocked by the carriage | Fixed | Low nose, rider in the festival-facing seat, seated eye line 1.3 m above the car floor, crest framing toward the plaza. | `js/rides.js` |
| P1 | Coaster boarding was a camera jump into a floating car | Fixed | Raised station on the arcade tent's open side, stairs inside the tent, lap bar, dispatch, chain lift, crest hold, energy-based drop, brake run, disembark onto the deck. Stationary crest platform option. | `js/rides.js` |
| P1 | Ball pit entry felt blocked; balls decorative | Fixed | Openings on both sides with rim, glass and colliders built from the same arcs; four throwable claim balls (pick up, aim, throw, hoop response, auto-return); edge panel keeps the accessible sorting path; two players in the pit. | `js/rides.js` (`buildPit`, `pitStep`) |
| P1 | Bungee was a timed camera sequence | Fixed | Harness seat, two anchored elastic cords plus winch cable, board → hoist → countdown → spring-damper drop and rebound → lower → unclip. Supported claims get stiff cords; thin claims stretch to the foam. Stationary platform view. | `js/rides.js` |
| P1 | Named creators were camera-facing image planes | Fixed | All illustrated planes removed; every person is a rigged body. The six real creators (and their real handles on visitor photo prints) were removed; reel-crew creators are fictional with invented handles. | `js/creator-art.js` (removed), `js/social-spaces.js`, `index.html` |
| P1 | Illustrated props at fixed offsets | Fixed | Props now attach to bones (hand props as before, new caps, glasses, bags, staff lanyards). | `index.html` (`Wardrobe`) |
| P1 | Crowd bodies repeated | Fixed | 12 more Rocketbox bodies (31 total). Deterministic roster per session; named people single-instance; no identical body within 12 m; background never stands within 20 m of a named person's twin. | `index.html` (`Casting`) |
| P1 | Pavilions repeated the same room | Improved | Each room has its own focal installation: fit-form runway with camera, flash and mirror; blind tasting bar with cloches and flip cards; light booth with three rigs and a fixed camera; claim press with evidence plates and gauge; resort set seen through a phone rig on a rail; cork evidence board and newsroom desk. | `js/activities-niches*.js` |
| P1 | Activity surfaces small and dark | Fixed | Large lit world boards (2.05 × 1.24 m) with a light bar and floor glow; a shared task spotlight follows the open or nearest activity; docked HTML panel keeps the 3D scene visible on desktop. | `js/activities.js` |
| P1 | Rear freebie lounge had no departure | Fixed | Opening in the east fence beside the sample lounge, lit paver path with green bollards and floor arrows, two wayfinding totems, gate with "EXIT" inside and "See you at the next edition" outside, pick-up forecourt. Walking out ends the visit and offers the recap. Map pin and VR menu entry. | `index.html` (`buildExitGate`, `checkExit`) |
| P1 | Headset and desktop avatar selection diverged | Fixed | One identity record (look, name, handle, latest print thumbnail), persisted in session storage, edited from the start panel, passport, VR welcome or VR "You" tab; photo prints always use the visitor's own handle. | `index.html` (`Identity`, `VRPanel`) |
| P2 | Procedural benches | Improved | Benches restyled as upholstered timber benches matching the lounge sofas and chairs. Seated NPCs unchanged. | `index.html` (`Assets.prop('Bench')`) |
| P2 | Maze questions competed with the world UI | Fixed | Gate questions appear only at the choice gates; route lights, lit decision portals and green "OUT → …" exits; the passport recap carries the maze insights for visitors who take the promenade. | `index.html` (`buildMazeLights`, `Maze.guide`, `fillRecap`) |
| P2 | Trust indicator implied a measured score | Fixed | Renamed "Simulated audience reaction" with an explanation that it is not a measurement of the visitor. | `index.html` |
| P2 | Generic samples, duplicate grants | Fixed | Capsule Club catalogue (colour, dialog capsule, bag entry, thumbnail and passport line share one id); one grant per sample, pending-transaction recovery after reloads; the Collab Claw grabs the capsule you see and gives a matching *dilemma card*, clearly not a sample. | `js/social-spaces.js`, `js/rides.js` |
| P2 | Wind-like ambience | Improved | Ambience bus high-passed (220 Hz) and low-passed (5.2 kHz) to remove the rumble/hiss that layered crowd loops produced; orphan fountain emitter removed. Bollywood DJ mix untouched. | `index.html` (`Sound`) |
| P2 | Learning buried | Fixed | Every activity ends in an observable decision and a takeaway card saved to the passport recap (insight, artifact, whether the visitor revised). | `js/activities*.js`, `index.html` (`fillRecap`) |
| — | Event name "OFF THE FEED" | Open (decision) | Not renamed. Banners, LED art and signage bake "Creator Night" into team artwork; renaming needs new art and a team decision. | — |

## Research-to-interaction matrix (brief §7)

| Activity | Brief requirement | In-world interaction | Takeaway |
| --- | --- | --- | --- |
| Fashion · Fit Check, Reality Check | occasion, rail, inspect, outfit, walk/sit/flash tests, limitation, capture, conditions, revised review, negative/uncertain verdicts accepted | Pick from the rail (also clickable in VR); inspect label/seams/lining; fit form glides the runway, lowers to sit, flash fires; gold ring and label mark the limitation; runway camera captures the frame; #Gifted required | Fit card: occasion, tests, limitation, conditions, revised review, verdict (works with conditions / not for me / undecided) |
| Food · The Blind Bite Club | equal presentation, record preference, reveal brand/sponsorship/price, allow revision, cloche/receipt/token | Three identical cups under cloches; flip cards turn over; receipt prints and a token appears | Before → after card with "stayed / changed / need to try again" |
| Beauty · Glow Booth / Reality Booth | same product under three lights, consistent camera, dated diary, carousel with evidence slide, critical verdict, no medical claims | One fixed camera renders real shots under ring, daylight and party light; diary on the vanity; medical caption is refused with an explanation | Carousel card with the three real captures and verdict |
| Fitness · Big Claim Energy | claim, evidence weights, load, lift, unsupported claim exceeds evidence, rewrite, trainer help, seated tabletop equivalent | Claim press lifts only if evidence ≥ claim weight; plate tree (clickable in VR); gauge; balance on the lectern; trainer hints | Original vs revised claim card |
| Travel · POV, You Booked the Reel | frame the resort shot, step sideways/widen to reveal renovation, queue, restricted access, persona recommendation, slider alternative | Phone rig slides along a floor rail; its camera renders the crop and the wide frame; queue, members-only rope and works sign are physical props | Reel vs resort card with persona recommendation |
| Education · The Receipt Room | trace endorsements to source, reposts vs independent evidence, adviser questions, fictional course | Cork board with six posts; strings appear as you trace; adviser (mentor) answers out loud | Evidence map card (6 posts → 3 origins) |

## Visitor journey (spatial plan)

Arrival forecourt and entry gate (south) → creator pass and look/name → Trust Maze (optional; promenades either side carry
the same insight in the recap) → Trust Plaza → six pavilions (west: fashion, beauty, fitness; east: food, travel,
education) → creator market and Collab Claw → lawn, stage, ball pit, Trust Fall, Hype Coaster (raised station in the arcade
tent) → Caffeine Corner, photo studio, Trust Wall → passport recap → sample lounge (Capsule Club) → **exit gate in the east
fence**, directly after the samples.

## Assets

| Asset | Source / licence | Notes |
| --- | --- | --- |
| 12 new avatars (`assets/avatars/Female_Adult_01/02/04/06/07/17`, `Male_Adult_01/11/13/15/16/20.glb`) | Microsoft Rocketbox, MIT (see `assets/avatars/LICENSE-Rocketbox.md`) | Converted with FBX2glTF, WebP textures, Meshopt, ~0.3–0.5 MB each |
| Activity, ride, exit and maze props | Procedural (this repo) | No new third-party models |
| `assets/gemini/travel_full_context.webp` | Team-supplied | Used as the resort backdrop |
| Removed: `assets/characters/creators-four.webp`, `creators-two.webp`, `js/creator-art.js` | — | Real-creator likeness atlases; no longer referenced |

## Casting manifest

`TrustArcade.roster()` returns one row per person: key, name, role, kind (`staff`, `guest`, `background`), body, position
and, if the resolver changed it, the preferred body it replaced. The regression suite writes it to
`output/playwright/v4/<mode>-roster.json`. Latest run: 50 people, 31 distinct bodies, zero identical bodies within 12 m,
named guests single-instance. Rules live in `Casting.ok()`.

## Performance

Measured headless (SwiftShader), so the numbers are draw calls and triangles, not headset frame times.
Static ride and activity geometry is merged per material; room installations only draw within 22 m.

| Zone | Draw calls (low) | Triangles (low) |
| --- | --- | --- |
| Entry (whole festival in view) | ~680 | ~520k |
| Trust Plaza | ~490 | ~470k |
| Lawn / stage | ~270–280 | ~490–530k |
| Pavilions | ~225–300 | ~380–575k |
| Coaster station | ~640 | ~590k |
| Exit | ~56 | ~170k |

The 72 Hz budget (≈13.9 ms) has to be confirmed on the headset; draw calls at the entry and coaster views are the first
place to cut if it drops (shadow-casting crowd, stage lighting rig).

## Headset report

Implemented: Enter VR, VR welcome with the same looks and name as desktop, tabbed VR menu (places, rides, you), every HTML
dialog mirrored to a world panel, in-headset keyboard, VR-safe rides with in-world exit, grab-and-throw in the ball pit,
teleport and snap turn locked while a dialog or ride is active, B/Y closes the top-most thing first.

Tested here: everything above in headless Chromium with the XR flag forced (panels, mirrored dialogs and menus rendered
and clicked through the same code paths). **Not tested on a physical headset.** Before sign-off, check on device: session
start and permission rejection, Exit VR mid-ride, recenter, resume after the browser is backgrounded, controller-ray
hit-testing on mirrored panels, comfort of the coaster's yaw motion, and frame time at the entry and coaster views.

## Still open

- Event name: "OFF THE FEED" needs a team decision and new banner/LED artwork.
- Caffeine Corner (order, sweetness, barista hand-off, sipping), main-stage opt-in proximity captions and the photo
  studio pose/countdown sequence were not reworked in this build.
- Wardrobe variety uses bone-attached accessories; there are no per-person texture variants or LODs yet.
- Hindi: titles, pitches and key prompts of the new activities are translated; most option text falls back to English.
- Product-specific sample models for the brand stalls and a final pass on brand-stall copy remain from the brief.
