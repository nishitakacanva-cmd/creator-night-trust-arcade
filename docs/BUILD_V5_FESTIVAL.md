# Creator Night v5 — festival rebuild report

Branch `festival-v5` from published `main` `3510507`. Unofficial student concept: no Meta or Instagram affiliation;
brand stalls are educational concepts, not partnerships; nothing is sent to a server; no real accounts, follower data
or rewards. Detailed issue-by-issue evidence is in [ISSUE_REGISTER_V5.md](ISSUE_REGISTER_V5.md).

## What changed, in one line each

| Area | v5 result |
|---|---|
| Hanging / performance | Weak devices (touch, headset 2D browser, ≤4 cores or ≤4 GB) start on low with no composer and no page MSAA; post is lazy and capture follows the tier; adaptive quality uses real frame time and never recompiles shaders; the visible light count is constant, so walking no longer compiles shaders (programs 118–150 → 68, zero new compiles between zones); small-object distance culling and merged stage parts (entry 684 → 350 draw calls on low); textures uploaded during loading |
| Shared interaction | One owner per press (`Manip`) for mouse, touch, pointer-lock and Quest; one held object (`Held`) released on travel, rides, XR changes and dialogs; debounced activation; busy targets explain themselves; Quest: trigger selects, grip grabs, right stick forward teleports, sideways snap-turns |
| Claim Dunk | One physical game: six printed claim balls → PROOF / CHECK / HYPE (weak evidence is not treated as false); press-drag-release or click/tap to hold then click/tap to throw, trajectory preview, bounded assist; Quest squeeze-and-swing or trigger/trigger; the edge launcher throws the same ball; one scoring path, tallies, board, one completion note, replay. The flat quiz is gone |
| Collab Claw | The cabinet is the game: joystick (drag / squeeze-grab), arrow pad, DROP, gantry in two axes, grabs the capsule actually under the prongs (edge grabs can slip), chute → hatch tray → collect → card rises out of the machine → answer saved once per dilemma. Capsule bed now visible (it sat under the floor plate in v4) |
| Trust Maze | Boom barriers carry the options at chest height; a supported answer lifts the barrier and it stays open; the other shakes, lights red, explains, offers “Choose again”; “Walk through” walks you (no jump-cut); labelled skip; skippers keep the lesson in the passport |
| Six pavilions | Props drive the same step options (marker on what the step needs): Fashion rail, inspection pins, runway mark, stool, flash; Food cloches and flip cards; Beauty light rigs and diary; Fitness plates and bar; Travel phone rig and rail stops; Education evidence wall. Decisions stay on the coach panel. All six complete end to end with real clicks |
| Food | Judged by look (no taste claims) on the supplied `food_dish_a/b/c` artwork |
| Caffeine Corner | order → barista → cup on counter → pick up → sip → set down on counter or table (placement ring) → pick up → return at the cup bin; one cup; survives reloads; Quest grab/release onto a table |
| Stage / DJ | Lawn crowd dances to the visitor's own DJ playback too (own timing, a few filming on phones, cheers), back to chatting after; old “Bollywood Groove” loop retired, lounge bed between sets; panel captions switch off when you walk away or the panel ends |
| v1 portal | The portal to `arcade/index.html` and its “original / v1” signage are removed; the tent stays as the play lounge and coaster station; `arcade/` files are untouched |
| Quest VR | Input separation above; XR head pose bug fixed (head position came from the XR array camera, which drops the rig transform, so teleports, zones and proximity were wrong once the rig moved) |
| Passthrough AR | Offered only when `immersive-ar` is supported; tabletop festival (scaled rig) placed by hit-test or a virtual table; life-size Collab Claw or Claim Dunk drawn alone on a render layer; wrist menu; no locomotion/rides in AR; full restore on exit; no passthrough pixels captured |

## Controls by device

| | Desktop | Phone / tablet | Quest (VR and AR) |
|---|---|---|---|
| Move | WASD / arrows, drag to look | joystick, drag to look | left stick (VR only); walk your room in AR |
| Use | click (E / Enter) | tap | trigger |
| Hold / throw a ball | press-drag-release, or click then click | drag from the ball and let go, or tap then tap | squeeze + swing + release, or trigger then trigger |
| Claw | drag the joystick, arrows, DROP | strip at the bottom, or the joystick | squeeze the joystick and move your hand, or trigger the arrows; trigger DROP |
| Drink | click cup, click a table to set down, chips for Sip / Put down / Return | same with taps | grip the cup, release over a table |
| Teleport | map / bottom bar | map / bottom bar | right stick forward, release |
| Menu | Esc closes panels | ✕ buttons | B / Y |

## Research → interaction mapping

Source: the team's Claude handoff document (`Trust_Arcade_Claude_Handoff`, citing “Primary Research.pdf”: 172 survey
responses and six qualitative interviews). Findings are quoted from that handoff, not re-measured here; the survey is
not generalised to all Indian consumers. The game outcomes below are design intentions with a *simulated* audience
reaction, not validated behaviour change.

| Finding (handoff) | Gap it points to | Principle | Spatial decision | Action | Feedback | Intended change | Business relevance | Indicator a study could measure |
|---|---|---|---|---|---|---|---|---|
| 71.6% place high importance on actual product use | Reviews often show the look, not the use | Show method and limits | Fashion fit form on a runway with walk / sit / flash stations | Run all three tests on the gifted piece | Gold ring marks the flaw; card shows what the tests found | Reviews mention use conditions | Brands get fewer returns from mismatched expectations | Share of takeaway cards that include a limitation |
| People research beyond Reels; independent verification | Repetition can look like corroboration | Count origins, not posts | Education evidence wall with pins | Trace each repost to its origin | “Six posts, three origins” | Ask for primary sources | Courses compete on traceable outcomes | Share of visitors choosing “ask for the report first” |
| Sponsored content is not intrinsically dishonest | Disclosure gets hidden to protect trust | Disclose and keep your judgement | Trust Maze fork 1, Collab Claw “#Gifted?” card, market stalls | Choose where the label goes; answer the dilemma card | Barrier opens / explanation; card saved | Labels on the post, not the bio | Disclosure protects partnerships under ASCI rules | Disclosure choices in the passport recap |
| Tolerance differs by decision risk | One rule for all claims | Weigh evidence against stakes | Claim Dunk three hoops; Fitness claim vs evidence plates | Throw each claim at what its evidence supports; load evidence until the bar lifts | Hoop explanation; bar struggles then lifts | “Might be true, not shown yet” becomes a valid answer | Fewer over-claims in performance categories | Wrong-hoop rate for CHECK claims |
| WATCH / DISCOVER / ASK / TRUST motivations | Discovery happens by look | Context changes choices | Food counter: look first, flip cards for brand, sponsorship, price | Pick by look, then decide again | Receipt shows before → after | Notice how context moves a pick | Honest framing beats surprise reveals | Share of visitors whose pick changed after the reveal |
| Sponsorship and trust repair | Mistakes hide instead of repairing | Name the conflict, keep the conclusion yours | Collab Claw cards, Fitness rewrite, Beauty verdict | Pick a response | Card explains the trade-off | Repair language in captions | Long-term audience trust | Repair choices recorded in the passport |

## Verification record (this branch, this machine)

Headless Chromium 1243 with SwiftShader (software WebGL), 2-core container. These runs check behaviour, draw calls,
shader compiles and long tasks. They are **not** device frame rates.

| Scenario | Input | Viewport | Result | Evidence |
|---|---|---|---|---|
| Regression suite (27 checks) | scripted + real mouse for the pit | 1440×900 desktop, q=medium | all passed | `scripts/verify-offthefeed.cjs desktop` |
| Regression suite (27 checks) | scripted + real mouse for the pit | 390×844 touch, q=low | all passed (27/27) | `scripts/verify-offthefeed.cjs mobile` |
| Claim Dunk, six balls | real mouse press-drag-release | 1280×720 | 6/6 sorted first throw, completion once | `docs/qa/v5/dunk-pair.jpg` |
| Claim Dunk | CDP touch: drag-release and tap-turn-tap | 390×844 touch | 3/3 sorted | `docs/qa/v5/dunk-touch-pair.jpg` |
| Collab Claw full cycle | real mouse: joystick drag, DROP click, capsule click, card click | 1280×720 | drop → grab → lift → travel → release → chute → tray → card → answer saved | `docs/qa/v5/claw-grid.jpg` |
| Trust Maze | real clicks on barriers and guide | 1280×720 | wrong → explain → retry; right → barrier lifts, collider released; walk-through; hub stamp | `docs/qa/v5/maze-grid.jpg` |
| Six pavilions | real clicks on marked props; panel for decisions | 1280×720, q=low | all six DONE with cards and stamps | `docs/qa/v5/pavilions-grid.jpg` |
| Caffeine Corner | real clicks + dialog + chips | 1280×720 | none → ordered → prepared → held → placed → held → sip → returned | `docs/qa/v5/drink-pair.jpg` |
| Emulated Quest 3 VR | IWER 2.9.2: right stick forward | 1000×640 | rig moved ~2 m along the pointed walkway; state restored on exit | `scripts/qa/xr-iwer.cjs` |
| Emulated Quest 3 AR | IWER 2.9.2: trigger to place, menu mode, trigger on DROP | 1000×640 | tabletop k=55 → life-size claw (layer-only draw) → claw drops → exit restores background, layers, scale, position | `docs/qa/v5/ar-pair.jpg` |
| Real-time profile before | live loop, default tier | 1280×720 | medium + bloom, long tasks up to 6.3 s, 879 entry calls | `docs/qa/v5/prof-before-default.json` |
| Real-time profile after | live loop, default tier | 1280×720 and 390×844 touch | low tier on this 2-core machine, no composer, 0 new shader programs in every zone, ≤ ~0.9 s long tasks | `prof-after-default.json`, `prof-after-phone.json` |

No console or page errors in any of these runs (Google sign-in hosts blocked by the sandbox proxy are Chromium noise).

## Off the Feed visual pack (integrated 10 Dec 2026)

All 30 files were reviewed. Twenty are used at runtime as compact WebP (about 0.8 MB in total, originals not shipped); the
ten room and attraction renders are art direction only. Details: [assets/visual-pack/VISUAL_PACK_MANIFEST.json](../assets/visual-pack/VISUAL_PACK_MANIFEST.json)
and the reference-by-reference comparison in [docs/art-direction/README.md](art-direction/README.md). Evidence: `docs/qa/v5/visual-pack-integration.jpg`.

| Pack files | Where they now appear |
|---|---|
| 29 entrance arch | Welcome card hero, with live “OFF THE FEED · Creator Night” type set over the blank fascia |
| 20–22 drink references | Icons on the Caffeine Corner menu; three real 3D cup builds (clear iced-matcha cup with layered drink and dome lid, faceted cutting-chai glass, paper coffee cup); the drink level drops as you sip |
| 11–19 sample cutouts | Bag thumbnails for the nine market samples, the six pavilion rewards and the Capsule Club capsules; labels stay blank and the brand name is live text (no logos were supplied, none are drawn) |
| 23 takeaway card stock | All six activity takeaway cards, layout set inside the printed frame |
| 24 story backdrop | New “Save as Story (9:16)” export in the photo dialog |
| 25 receipt paper | Food pavilion receipt paper |
| 26 cork | Education evidence wall |
| 27 woven fabric | Padded rim of the Claim Dunk pit (shared `MAT.fabric`) |
| 28 timber | Counters, cafe tables, runway, decks, the ball-pit rack and console, the Collab Claw base |
| 30 collateral flat-lay | Creator Starter Pack header in the Capsule Club dialog |
| 01–10 references | Terracotta-and-timber Caffeine counter (09), timber claw base (08), padded pit rim (07), cork wall (06); remaining differences listed in the art-direction README |

Regression after the pack: 27/27 desktop and 27/27 on a 390×844 touch phone; drink lifecycle re-run with the new cups.

## Not verified (stated plainly)

- **No physical phone, tablet or Quest was used.** No “Quest tested” claim; VR/AR ran under IWER emulation only. Hit-test,
  anchors and plane detection fell back to the virtual table/floor because the emulator offered no hit-test results.
- No device frame rates were measured; adaptive quality has only been exercised in software rendering.
- Hand tracking input was not exercised; controller emulation only.
- Real-browser audio (the retired loop, lounge bed, DJ mix ducking) was not listened to; sound is off in automated runs.
- Education's source tracing, the beauty carousel, and other decisions remain panel choices (the physical part of
  Education is the evidence wall itself).
- Photo studio, fireworks and the market sample flow are the v4 implementations; they passed the regression suite but
  were not rebuilt in this pass.
- No KTX2 / Meshopt conversion and no new licensed models in this pass. The visual pack's room renders were not rebuilt one-to-one (see docs/art-direction/README.md).
- Landscape phone orientation and 360×800 were not separately screenshotted in this pass.
- The hosted GitHub Pages build has not been verified for this branch (it is not merged).
