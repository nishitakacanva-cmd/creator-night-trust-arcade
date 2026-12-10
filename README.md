# Creator Night · Trust Arcade v5

> **v4 ("Off the Feed" brief):** six rebuilt pavilion activities with takeaway cards, VR-operable dialogs and rides, a raised Hype Coaster station, Trust Fall bungee, playable ball pit, one shared identity, a cast crowd with no look-alikes nearby, and a visible exit gate after the sample lounge. Full issue register, matrix, performance and headset notes: [`docs/BUILD_V4_OFF_THE_FEED.md`](docs/BUILD_V4_OFF_THE_FEED.md). Regression suite: `node scripts/verify-offthefeed.cjs desktop <url>`.

> **v5 (festival rebuild):** phones and weak devices start on a low tier and no longer hang while walking (constant light count, no mid-walk shader compiles, real-time adaptive quality); Claim Dunk is one physical ball game (PROOF / CHECK / HYPE) for mouse, touch and Quest; the Collab Claw cabinet is playable with a joystick, chute and a dilemma card that rises out of the machine; the Trust Maze barriers open on supported answers with a labelled skip; the six pavilions are played with their props; the Caffeine Corner cup can be picked up, sipped, set down and returned; the lawn dances to your DJ playback; the v1 portal is gone; Quest gets clean input separation and an optional passthrough AR tabletop / life-size mode. The Off the Feed visual pack is in: welcome hero, drink icons and cups, sample cutouts, card and story backdrops, cork/timber/fabric surfaces ([manifest](assets/visual-pack/VISUAL_PACK_MANIFEST.json)). Report and evidence: [docs/BUILD_V5_FESTIVAL.md](docs/BUILD_V5_FESTIVAL.md) · [issue register](docs/ISSUE_REGISTER_V5.md). Physical devices were not used for testing; see the report's not-verified list.

[Open the experience](https://nishitakacanva-cmd.github.io/creator-night-trust-arcade/)

An unofficial Instagram-inspired student experience about credibility, sponsorship transparency, selective attention, evidence and trust repair. Brand stalls are educational concepts, not commercial partnerships. Samples are virtual; no Instagram login or real posting is involved.

## Explore

Drag to look, release and click people or objects. WASD/arrows move; Shift runs. Use the map or bottom navigation to jump between zones. Pointer lock is optional with `?pointerlock`; ordinary visitors never need Esc to switch between looking and clicking.

The seven supplied Visual Labs and Field Notes remain. Additions include twelve optimised CC0 models, PBR surfaces, supplied banner and stall artwork, a nine-brand market with attendants and gifted-story previews, a photographer and downloadable instant print, Caffeine Corner, a private Post-it wall, reel dancers and a phone-holding filmer, a DJ, and an exit lounge with capsule/claw interactions.

Market: Kay Beauty, Plum, Swiss Beauty, SNITCH, Mokobara, Paper Boat, Blue Tokai, Boldfit and upGrad. Story previews keep gift disclosures visible. A sample never requires a positive review or an actual post. Trust notes save in the current browser; example notes are labelled.

## Run and performance

Serve this directory with a static HTTP server, for example `python -m http.server 8080`. Pages deploys through `.github/workflows/deploy-pages.yml`. WebXR requires HTTPS and a supported headset.

Phones, tablets, headsets in their 2D browser and low-core or low-memory machines start on PERF (no post-processing); other desktops start on MED. HIGH / MED / PERF remains available, and automatic scaling only changes render resolution and post-processing. Real-time lights are bounded and distant avatar/shadow updates are throttled. Compressed WebP copies deliver supplied art while original PNG/JPG files remain. Added GLBs use Meshopt compression and WebP textures of at most 1024px.

## Assets and verification

- [Model licences, triangle counts, sizes](assets/curated/MODEL_ATTRIBUTION.md)
- [Model validation](assets/curated/MODEL_PROVENANCE.json)
- [Installed models](assets/curated/MODEL_SLOTS.json)
- [Supplied brand manifest](assets/brands/BRAND_STALLS_MANIFEST.json)
- [Verification notes](QA.md)

Existing avatar, audio and prop licences remain with their asset directories. Three.js r170 loads from jsDelivr; Google Fonts have system fallbacks. Automated browser checks do not establish physical phone or headset performance.
