# DRAXIS — The Captive Titans

An exploratory Starsilk containment reserve, by Stinky Weasel Productions. Walk a connected institutional research circuit and investigate a working electrical-distribution analogue in the Obedient City. The reserve premise is hypothetical; it does not establish canonical capture history.

**Released scope: twelve independent research analogues, research passport, strain register, field photography and all twelve living residents.** On 2026-12-17 the project owner approved all twelve precinct identities for public display as procedural 3D models (reference illustrations stay private). Every precinct now has its drakken on display beside its laboratory. Magma Pleuron and Lyriboris are ported from westkitty/Dex_Sculpt@838cbc5; the other ten are original procedural models in `drakken/`, built on a shared kit (`drakken/kit.js`) with anatomy taken from the integrated compendium's visual-manifestation text (Source B). Gridsaint is the representative habitat: coupled to the electrical test network, it discharges into each district as the witnessed transfer restores service, acknowledges visitors on a 12 m gantry and has its own electrical voice. The other residents are displayed but not yet coupled to their laboratories. See [FEATURE_MATRIX.md](FEATURE_MATRIX.md).

## Visit

Expected Pages URL: https://westkitty.github.io/drakken_zoo/ (deployment must be verified separately).

- WASD or arrow keys move. Click the world for mouse look (Escape releases), drag if capture is unavailable, or use Q/E and Page Up/Down to look. Hold either Shift to sprint at 48 m/s. Space jumps; press again in the air to double jump. F/Enter interacts, M opens the map, J opens the journal, and O opens settings.
- The illuminated flight pad is just ahead and to the right of arrival. Step onto it to launch. W/S follow the camera pitch; Space climbs, Ctrl/C descends, Shift accelerates flight. Descend to the public route to land, or use F/Enter or Land here. Return to arrival always recovers normal walking. Flight is bounded to public survey airspace.
- Select a precinct on the map for a continuous guided walk. Any movement input takes control back.
- Visit Gridsaint, walk up the elevated survey approach, and open the electrical laboratory. Alter demand and supply, prioritize a district, change the feeder, compare network states and record observations.
- Use the journal, binoculars, photography and preferences. The journal, visits, instrument states and settings save locally. Photograph requests the original PNG download and retains a bounded JPEG contact print in the field gallery.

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

## Captured Winter (local working-tree candidate; not published)

Visit Glacierthroat via the reserve map or the access archive. Walk up the 8 m gallery, open the water laboratory, choose a freeze/thaw amount, release gate and first service priority, then witness the cycle from the gallery. All 120 fictional water-equivalent units remain in five physical cells. The console can apply a cycle immediately, compare outcomes, reset and record observations; reduced-motion mode presents the result without staging. In the no-WebGL fallback, the model still works without the physical witness. This is an isolated research analogue, not an approved living Drakken habitat or a real watershed prediction.

## Hadal Cathedral and Forest That Conquers (local working-tree candidates; not published)

Use the map or access archive to visit Abyssoriel's 14 m hydrographic gallery or Verdgorge's 10 m ecological gallery. In Hadal Cathedral, sound individual strips and progressively build a 63-cell depth chart from the synthetic 3D relief; unknown cells stay blank. In Forest That Conquers, select plots, seed bare substrate, isolate bare plots, choose moisture, and witness twelve simulated seasons or advance one at a time. Observe the replacement and subsequent loss of vegetation. Both experiments preserve records and state, and have functional no-WebGL consoles. These are proposed laboratory analogues, not approved Drakken habitats.

## Continent Engine (local candidate; not published)

Use the map or access archive to visit Magma Pleuron's 16 m gallery. Select a vent and pulse, witness the release and twelve flow steps, inspect selected cell strata, advance further, and stabilize deposits. The original markers may become buried while all 120 material units remain accounted for. Journal, comparison, reset and no-WebGL console work. This is a fictional independent laboratory analogue, not a living specimen or real hazard model.

## Singing Crust (local candidate; not published)

Visit Fault-Tongue via the map or archive. From the 14 m gallery, select a driver, fictional mode and input, then witness a trial. Inspect separated joints and six displacement traces. Reconstruct the apparatus without erasing the last measurement, enable damping, and repeat to compare peaks and connectivity. Record, cancel, reset and renderer-independent operation are available. This independent fictional test rig is not the historical Tholus Fort or a living specimen.

## Ocean Above (development branch; not published)

Visit Cloudmaw from the map or archive. From the 12 m bridge, choose an evaporation source, target catchment, heat and cooling to witness transport through eighteen sample volumes. The six catchments, vapor and condensate share a 180-unit budget; rainfall is cumulative transfer, not extra water. Compare readings, cancel trials, record observations, reset or use the renderer-independent console. The experiment is a fictional independent analogue, not a living Cloudmaw or a weather forecast.

## Thinking Atmosphere (development branch; not published on Pages)

Visit Vortenbray from the map or archive. From its 10 m gallery, operate an eighteen-chamber pressure lattice with 33 signed links. Select pulse, alternating drive or circulation, then compare redistributed pressure; closing the vertical connections separates the two layers. Model gas inventory is fixed at 360 units. Record, cancel, reset and run without WebGL. This fictional apparatus is not a specimen or real meteorological simulation.

## Earth Eater (development branch; not published on Pages)

Visit Terragullet from the map or archive. From the 12 m observation gallery, meter three finite feedstocks through staged hopper, intake and conversion apparatus. Choose mixture, rate, grade, moisture condition and one of six output beds. Product soil and retained residue preserve the 240-unit inventory and all three provenance stocks. Live chamber contents, persistent soil and bounded germination stages are visible on raised test-bed plinths. Record, cancel, reset and use the non-WebGL laboratory. No actual creature ingestion, molecular chemistry or biological simulation is claimed.

## The City That Outgrew Its People (development branch; not published on Pages)

Visit Spiremolt from the map or archive. From the 24 m gallery, allocate finite construction stock to sixteen lots by concentrated, distributed or peripheral growth. Each level transfers two units into the skyline and generates one husk unit; deposits obstruct passages at two units while collected material remains in the inventory. See cyan reachable and amber cut-off façades, physical barriers and before/current accessible levels. Collect existing deposits without removing towers, compare managed growth, record, cancel, reset and use the non-WebGL instrument. The model is an independent abstract analogue, not a specimen, population simulation or engineering forecast.

## The Last Frequency (development branch; not published on Pages)

Visit Lyriboris from the map or archive. From the 16 m gallery, select one of three receiver paths, three normalized bands, three signed twelve-symbol bursts and four harmonic dust levels. Watch wavefront rings, the traveling pulse, dust and the physical correct/corrupt readback. The default central relay at medium dust receives seven of twelve symbols correctly; reference-phase recovery receives twelve. Compare completed measurements, record, cancel, reset or use the renderer-independent instrument. Fictional independent analogue, not real radio propagation, orbital proximity or a living specimen.

## The Grammar of Surrender (development branch; not published on Pages)

Visit Lexiclast via the map or archive. From its 14 m gallery, compose a statement from four intents, three actions and three isolated gate targets. The faithful interpreter preserves the source; the institutional compression rule rewrites non-order intent to ORDER. An integrity guard rejects an altered intent; the silent chamber blocks delivery. Three physical test gates change only on accepted commands, and saved before/current readings expose the difference between meaning and execution. Record, cancel, reset or run without WebGL. This is an independent symbolic apparatus, not actual language comprehension, an implementation of canonical institutional semantics, or a living specimen.

## Research passport (development branch; not published on Pages)

Open Research from the main controls, map or journal. Three thematic circuits span all twelve instruments: Material & continuity, Environmental consequence, and Access & interpretation. Each precinct asks a bounded comparison question. Use its actual Record button to retain a structured observation; a second distinct observation shows previous/current values and a same-metric delta. Gallery surveys are counted separately from fallback instrument evidence. Bookmark stops, reorder the personal route, guide to the first unfinished observation and export the passport as JSON. The record contains independent fictional model readings, not a unified physical model, specimen discovery or account-based identity.

## Specimen qualification and field photography

Open Map → Strain register to search 58 operational names by expanded archive family, name or precinct ID; select an identity to inspect the qualification boundary and route to one of the twelve existing research precincts. The Egg and Mother are listed separately as genesis nodes. Candidate evidence is not visual approval; zero living specimens are qualified.

Use Photograph while standing at a precinct's observation route to retain its latest architectural contact print; the full PNG download is requested separately. Journal → Field gallery shows the twelve assignments and one public-avenue slot, supports local JPEG download and return-to-precinct routes. Contact prints are bounded and stored in the browser, not on a server. In renderer fallback no new photo can be captured. See [specimen qualification](docs/SPECIMEN_QUALIFICATION.md).
