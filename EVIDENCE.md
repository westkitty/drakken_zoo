# DRAXIS validation record

## 2026-12-14 — foundation (Big Mac, macOS arm64)

Baseline: 14f7c7d3ed58dcf82d09ac31b3abe0b3adac5191. Initial template checks: seven pass; YAML subchecks fail on older Psych without safe_load_file. Corrected parser compatibility without disabling YAML parsing.

Commands:
- npm ci --ignore-scripts --no-audit --no-fund
- npm test — deterministic route/network/save tests, including 200 generated allocation cases.
- python3 -m unittest discover -s tests -v — inherited template and YAML checks.
- npm run build — explicit static publish allowlist.
- node --check app.js; node --check world.js; git diff --check
- node scripts/browser-smoke.mjs — real headless Brave, local Pages-like /drakken_zoo/ path.

Browser passes: WebGL, keyboard travel, 12 map destinations, full continuous guided walk to Gridsaint at (-54,126), changing supply, feeder reconfiguration, comparison, local journal after reload, lighting and calm preference after reload, mobile-emulated map width 390px without document or dialog overflow, touch controls visible; zero script exceptions and network loading failures. Initial screenshot inspection identified signage and facade issues; corrected them and added elevated observation approach. Subsequent screenshots inspected for further visual obstruction. Actual mobile hardware, touch locomotion, controller, long-session performance, all twelve full creature habitats and live Pages are not certified.

The network is a fictional analogue, not a physical electrical engineering model or a claim of canonical Gridsaint anatomy. Prior research source art was not published.

## Deployment

Pending remote publication and live verification. Do not treat an uploaded commit or successful workflow alone as proof of a working published site.

## 2026-12-14 — Monumental reserve visual and interaction uplift

Baseline public tree: c11f21abf6d4acadca851e46ec6a13772d351d2a. The existing routes, graph solver, storage schema and dependency pin were preserved. No private assets or new dependencies were introduced.

- Final source checks: 6 Node tests (including 200 allocation cases), 8 Python tests, static build, syntax and diff whitespace checks passed.
- Headless Brave: original smoke journey passed after the material, architecture and witness interface changes. The witness-specific journey passed after individual apparatus upgrades: access record and guided travel, blackout at 36-unit budget, restoration to 4/12, unserved service names, journal record and reload, and immediate low-stimulation transfer. No script exceptions or failed network loads. Final minor console boundary fix is source-checked.
- Group D browser journey passed: Lyriboris, Lexiclast and Spiremolt; each observation record opened and recorded. The earlier six-destination southern traversal produced screenshots but exceeded the remote execution deadline before its final assertions. Other route groups require final independent browser proof.
- Visual inspection: arrival, civic gallery, witness restoration and mobile after-hours view. Actual gameplay screenshots were used; rendering is not a mockup.
- Matched instrumented Brave viewpoints: arrival 766 -> 319 draw calls and 45,180 -> 121,722 triangles; civic gallery 745 -> 242 calls and 30,296 -> 80,494 triangles. Textures 15 -> 43. Headless frame callbacks were limited to approximately 200 ms for both versions; this is not a device FPS benchmark. Static shadow maps, instanced windows and low quality shadow disable bound cost; actual device and long-session performance remain unverified.
- Browser QA evidence is local-only under .local-uplift-evidence (not published). Test modes: DRAXIS_TEST_MODE=witness, survey-a through survey-d, perf. The perf comparison uses a local baseline build with diagnostic instrumentation only.

No creature geometry, canonical historical event, capture method, or visual approval is claimed. Existing 200-feature contract stays in force; the design uplift does not promote blocked creature-dependent features. Pages deployment and independent hosted visitor validation are separate gates.

## 2026-12-14 — Control overhaul

Museum reference: westkitty/museum-of-me-vnext at 474f4ee0974ee28082b1d26251afa16569dfa0db, src/player/Input.ts and PlayerController.ts. Adapted controls to DRAXIS scale; sprint 48 m/s measured in runtime.

- npm test: 12/12 (including independent key sources, one airborne jump, no auto-repeat, normalized diagonal sprint, flight pad rearm, collision and altitude bound, guided suppression). Python repository tests: 8/8. Build and JS syntax checks passed.
- Brave controls scenario: real DevTools keyboard/touch input, arrows translate, Shift reaches 48 and releases to 10, Q/E yaw, double jump, held Space does not autojump, pad contact launches, Space ascent, pitch-directed flight, Ctrl landing, map/journal keys, drag look, emulated touch locomotion. Zero script or network errors.
- Existing Brave smoke and witness scenarios passed, including Gridsaint route, electrical transfer, journal reload and calm-mode alternative.
- Separate mouse-lock scenario: POINTER_LOCK_UNAVAILABLE in headless Brave; no exception. Drag fallback tested. Real desktop capture is not certified.
