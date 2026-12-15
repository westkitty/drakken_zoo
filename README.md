# DRAXIS — The Captive Titans

An exploratory Starsilk containment reserve, by Stinky Weasel Productions. Walk a connected institutional research circuit and investigate a working electrical-distribution analogue in the Obedient City. The reserve premise is hypothetical; it does not establish canonical capture history.

**Current release scope: infrastructure survey and Gridsaint electrical analogue.** The 12 observation precincts have navigable public routes and distinct infrastructure, not completed creature habitats. Living specimen depictions and actual specimen-specific behavior are withheld until visual source qualification is established.

## Visit

Expected Pages URL: https://westkitty.github.io/drakken_zoo/ (deployment must be verified separately).

- WASD or arrow keys move. Click the world for mouse look (Escape releases), drag if capture is unavailable, or use Q/E and Page Up/Down to look. Hold either Shift to sprint at 48 m/s. Space jumps; press again in the air to double jump. F/Enter interacts, M opens the map, J opens the journal, and O opens settings.
- The illuminated flight pad is just ahead and to the right of arrival. Step onto it to launch. W/S follow the camera pitch; Space climbs, Ctrl/C descends, Shift accelerates flight. Descend to the public route to land, or use F/Enter or Land here. Return to arrival always recovers normal walking. Flight is bounded to public survey airspace.
- Select a precinct on the map for a continuous guided walk. Any movement input takes control back.
- Visit Gridsaint, walk up the elevated survey approach, and open the electrical laboratory. Alter demand and supply, prioritize a district, change the feeder, compare network states and record observations.
- Use the journal, binoculars, photography and preferences. The journal, visits, settings and network configuration save locally; photographs download to the device.

## Develop

Node 22+ and Python 3 are required. The pinned Three.js package is installed at build time; there are no external runtime asset dependencies.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
python3 -m unittest discover -s tests -v
npm run build
python3 -m http.server --bind 127.0.0.1 --directory dist-pages 8000
```

Open http://127.0.0.1:8000/ after building. To exercise the subpath visitor journey using a locally installed Chromium-family browser, run `BROWSER_BIN="/path/to/browser" node scripts/browser-smoke.mjs` after building.

See [current state](PROJECT_STATE.md), [feature matrix](FEATURE_MATRIX.md), [evidence](EVIDENCE.md), [architecture](docs/ARCHITECTURE.md), [deployment](docs/DEPLOYMENT.md), and [project bible](drakken_zoo_bible.md). The full 200-feature target is not fulfilled by this release.

## Monumental reserve visual uplift

Read the public access record from the map. In the civic gallery, open the electrical laboratory, choose the supply budget, then select **Witness transfer from gallery**. Observe the model city lose and regain allocated service; record the transfer or return to the console. In low-stimulation mode the same result is presented without a staged blackout. The twelve precincts are architectural surveys, not completed creature exhibits.
