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
