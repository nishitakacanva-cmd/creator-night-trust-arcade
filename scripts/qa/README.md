# v5 QA scripts (real input)

All run against a local static server (`python3 -m http.server 8130` from the repo root) with Playwright's Chromium.
They use real mouse clicks/drags, CDP touch events, and Meta's Immersive Web Emulation Runtime (IWER) for WebXR.
Software-rendered (SwiftShader) runs measure behaviour, draw calls and shader compiles, not device frame rates.

| Script | What it drives |
|---|---|
| `probe.cjs steps.cjs [outDir]` | Harness (`?test=1`, frames advance via `TrustArcade.tick`). Env: `Q`, `VP=390x844`, `TOUCH=1` |
| `dunk.cjs` | Claim Dunk: press each claim ball, drag to its hoop on screen, release (mouse) |
| `dunk-touch.cjs` | Claim Dunk on a 390×844 touch viewport: drag-release, and tap → turn → tap |
| `claw.cjs` | Collab Claw: drag the joystick, click DROP, collect the capsule, answer the card |
| `maze.cjs` | Trust Maze: wrong barrier first, “Choose again”, right barrier, “Walk through”, hub stamp |
| `acts.cjs` | Six pavilions: click whichever prop the step marks, panel only for decisions (env `NICHES`) |
| `drink.cjs` | Caffeine Corner: order, pick up, set down on a table, pick up, sip, return at the bin |
| `prof.cjs label [q] [WxH] [touch]` | Real-time loop profile (rAF intervals, long tasks, draw calls, programs) |
| `xr-iwer.cjs` | Emulated Quest 3 (IWER 2.9.2): VR teleport by stick, AR tabletop placement, life-size claw, DROP by trigger, exit/restore |

`xr-iwer.cjs` needs `npm install iwer@2.9.2` and the path to `iwer/build/iwer.min.js` adjusted at the top.
Emulation is not a headset test: no claim of “Quest tested” is made from these runs.
