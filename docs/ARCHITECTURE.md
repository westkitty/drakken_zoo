# Runtime architecture

## Scope and authority

The reserve is a non-canonical hypothetical institutional experience. Its twelve catalog identities and broad research themes are supplied by the project brief; source qualification is not visual approval. No private reference files or unapproved models are distributed. The built city is explicitly a synthetic electrical experiment, not a rendering of Gridsaint. The first priority after visual qualification is the full six-interaction Gridsaint habitat.

## Architecture

- Three.js 0.187.0, pinned by npm lock; no CDN runtime dependencies. WebGL renderer. Build copies two local library modules plus license, five authored application files and .nojekyll.
- Simulation.js owns catalog configuration, logical public-path geometry, network topology and allocation, save schema and input-independent rules. Network graph contains 12 nodes, two connected feeder trees and bounded fictional units; selected consumer gets priority. Supply budget is conserved. Transmission connectivity is distinct from district service.
- World.js owns the scene, geometry, materials, perspective camera, render quality, visual network and lighting state. Static architecture uses instancing and shared geometry. City windows and transmission paths use the solver's state. The Gridsaint approach has a continuous 12 m ramp and observation deck.
- App.js owns a single fixed-step 60 Hz loop, capped catch-up time, keyboard/pointer/touch controls, guided walks, UI, settings, scene synchronization and opt-in synthesized ambience. Map travel is continuous across public paths, not teleportation. Other precincts are architectural surveys rather than creature exhibits.
- Visitor preferences, network and journal use versioned localStorage with safe parsing and fallback. Journal export downloads JSON; photography downloads PNG and saves a journal entry (not an image gallery). No private data or remote network service.
- Browser errors initialize the explicit non-3D map/experiment fallback. Context restoration reloads the saved application.
- Responsive DOM dialogs remain keyboard operable. Low-stimulation mode honors OS reduced motion, suppresses the blackout sequencing and reduces exposure. Device performance and accessibility are not certified.

## Limits

No approved creature form, speculative creature behavior, fictional capture histories, orbital transit, full terrain transformations, actual historical archive, controller support, physical mobile validation, or measured long-session performance. Continuous route proofs cover logical paths for all twelve sites; browser proof covers the arrival and Gridsaint journey. Future geometry collision, sector streaming, richer scientific simulations and data provenance must be introduced without regressing that journey.

## Monumental visual pass

World-space architecture and procedural materials use the existing WebGL renderer: a shared manufactured finish, stratified horizon geometry, static directional shadow map (disabled in low quality), shared geometry and district-instanced electrical windows. Per-site apparatus remains visibly inanimate and outside public route bounds. An autonomous maintenance carriage is presentation-only and freezes in low-stimulation mode. No new external dependency or art license is required.

The civic witness sequence is driven by existing graph allocation and transmission order. It closes the lab dialog, displays actual illuminated districts and service loss as a separate captioned observation, and records the before/after allocation in the existing journal. Reduced motion skips the staged blackout without skipping the result. The ordinary console transfer remains available; returning to the console requires the civic gallery. An optional access record uses measured design geometry and canonical distinctions, while each other survey identifies visible equipment and a research question without claiming a demonstrated creature capability.

## Museum-style controller (2026-12-14)

- Locomotion and physical input ownership live in `locomotion.js`, stepped at 60 Hz. The control conventions and jump/launch constants were inspected against Museum of Me commit [474f4ee](https://github.com/westkitty/museum-of-me-vnext/tree/474f4ee0974ee28082b1d26251afa16569dfa0db/src/player). DRAXIS retains 10 m/s walking; sprint rises from 24 to 48 m/s. Input sources are independent; key repeat cannot consume extra jumps.
- Grounded jumps and a single air jump use gravity and actual ramp support. The offset arrival flight pad at x=7, z=260 launches on contact; flight uses camera-relative steering, explicit vertical input, a 68 m ceiling, public-route bounds and conservative architectural box collision. Landing restores walking; a latch prevents immediate relaunch. Guided travel suppresses pad activation.
- Mouse capture is requested on trusted desktop interaction; drag look and keyboard look remain available without capture. Dialogs release capture and clear held inputs. Touch controls share the same action state.

## Captured Winter — local candidate

The hydrological exhibit uses a pure deterministic model in water.js and a DOM/controller adapter in water-lab.js. The reserve's existing 60 Hz simulation owns progression; no additional frame loop is introduced. Five compartments hold exactly 120 fictional water-equivalent units. A cycle returns all previous service allocation to the liquid store, transfers a bounded amount between ice and liquid, and releases at most 48 units through an ordered service allocator. Demand is 12/16/20. Stage interpolation uses one shared coefficient for all compartments, so intermediate displayed volumes conserve the same total.

The world uses equal 10 x 16 m cell footprints and 0.2 m of represented volume height per unit; this is accounting geometry, not physical density or real hydrology. Water and ice volume meshes, surface caps, service indicators and raised placards are local procedural resources. Glacierthroat's public deck is reached by an 8 m ramp using the same floor support abstraction as the civic 12 m deck. The model is available through the map even without WebGL; the physical witness requires the raised gallery.

The existing version-1 save remains backward compatible: an absent or invalid water field initializes only the water state. Civic network, visits, preferences and journal remain intact. Each cycle commits final state once before its optional staged presentation; reload restores the final accounted state. Calm mode skips the staging, not the result. QA-only geometry readback derives actual mesh heights. No canonical specimen or capture history is added.

## Hadal Cathedral and Forest That Conquers (local candidates)

The hydrographic test bed shares deterministic terrain coordinates between sonar.js and the actual rendered triangulation. Its geometric raycast samples fixed vertices; measured returns accumulate in one reusable point buffer and a depth table, with a separate transient line buffer. No-WebGL mode labels model-derived readings. An elevated 14 m observation deck preserves public circulation; this is not an actual ocean descent.

The ecology test bed uses forest.js for synchronous local-neighbor transitions on 30 plots, with forest-lab.js owning console selection, moisture, isolation, animated advancement and journal records. The existing fixed simulation loop advances seasons; completed steps are persisted, with no additional frame loop. Shared instanced geometry depicts each plot's saved vegetation stage. Intermediate growth transforms are interpolated, and a stop returns to the last completed season. Calm mode applies the same bounded sequence without staging. No-WebGL mode retains the full model console, but not physical witness.

The save schema remains version 1 with additive sanitized sonar and forest fields. Existing network, water, preferences, discoveries and journal are preserved. Neither model is a canonical biological or scientific prediction, nor a living specimen representation.

## Continent Engine (local candidate)

The isolated geological model in geology.js uses thirty equal-footprint cells with integer original elevations and a finite 120-unit transferable inventory. A release subtracts from the reserve and adds mobile material at one of two vents. Each synchronous flow step reads previous surface heights, moves up to six units from a mobile cell toward its lowest neighbor, and applies accumulated deltas together. Stabilization converts mobile units to solid without changing height; this is not a continuous fluid simulation. The geological console provides selected cross-sections, release and flow controls, comparison, reset, record and an optional staged witness. Interrupted staged operations retain the last completed step; calm mode applies the same steps immediately. The existing fixed-step loop is reused.

Original strata and mutable solid/mobile layers are shared instanced box geometries with actual thickness of 0.3 m per unit; zero layers have zero scale. Marker burial follows original reference height and material thickness. The reserve is a separate calibrated gauge. QA derives thickness and surface height from instance matrices. The version-1 save gains an additive sanitized geology field. The public geology deck reaches 16 m, with its guided endpoint four meters nearer the rail than the other galleries. No creature meshes or invented biological mechanisms are included.

## Singing Crust (local candidate)

resonance.js owns a deterministic fictional six-node, seven-link coupled-oscillator model with normalized parameters. A bounded trial generates sampled displacements, abstract cumulative link wear, peak responses and persistent relative offsets. Separated links stop coupling nodes; reconstruct restores joints and offsets while retaining completed measurements. The state includes a bounded downsampled displacement trace, previous peaks and last-trial settings. resonance-lab.js plays the model's frames through the existing fixed-step loop and commits the final trial once; cancellation restores the last completed state, and calm mode skips staging.

Physical plate groups and paired connector segments are updated in place. Geometry QA reads actual plate positions and connector gaps. The public observation deck is fixed and independent from the model. No-WebGL fallback retains the model instrument without physical witness. The version-1 save gains only a sanitized additive resonance field. This is a toy apparatus with no real structural failure calibration or historical reconstruction.

## Atmospheric moisture analogue

cloud.js uses a deterministic 6 × 3 grid of integer water-equivalent units and a closed 180-unit inventory. Each fixed trial applies bounded evaporation, synchronous adjacent-cell transport/lift, cooling-dependent condensation and staged precipitation. Surface, vapor and condensate are mutually exclusive stocks; rain is a transfer count. The additive version-1 save field sanitizes malformed inventories, retains prior measurements, and does not overwrite existing laboratory states. cloud-lab.js commits only a completed trial; cancel restores the previous geometry; reduced motion and fallback use the immediate result. Rendered catchment heights, eighteen paired vapor/condensate volumes and rain segments update from the model, independently of the fixed bridge.

## Pressure and airflow analogue

pressure.js deterministically transfers integer units across eighteen chambers and thirty-three adjacent links. The normalized driver redistributes existing stock, alternating mode reverses the driver periodically, and circulation mode drives an eight-edge perimeter path in one selected layer. Synchronous input sampling and bounded per-node available inventory prevent overdraw and preserve 360 units; the vertical isolation gate excludes vertical links and preserves both layer totals. pressure-lab.js animates 24 model steps, with only a completed trial committed; cancellation restores previous geometry. Pressure cylinder heights and signed vector arrows represent the bounded model, not real airflow. The sanitized additive pressure save retains seven prior systems.

## Substrate-processing analogue

substrate.js conserves 240 integer material-equivalent units with independent 80-unit mineral, fine-matrix and organic provenance inventories. Each of 24 frames shifts metered feed through hopper, intake and processor arrays, converts each component into a selected output bed or retained residue by a fictional yield rule, then updates only that bed's bounded germination-stage index. Growth stages are not material stocks. Save sanitization requires all three provenance totals; malformed distributions revert safely and the other eight save fields are preserved. substrate-lab.js commits only a finished trial, supports cancellation, calm mode and renderer-independent immediate application. Physical stock stacks, three processing stages, six isolated raised plots and vegetation indicators are driven by model state, not a canonical specimen.

## Urban transformation analogue

urban.js models sixteen bounded lots and 24 adjacent passages with two explicitly accessible entrance lots. Each level costs three reserve units; two are stored in levels and one as a passage deposit or collected husk. The 240-unit invariant includes initial levels, reserve, husks and collection. Breadth-first reachability over links with fewer than two husk units determines accessible lots/floor levels, not actual people or traffic. Eighteen-frame deterministic trials retain previous snapshots, support alternative growth patterns and commit only when complete; reclamation moves deposits into collected inventory without changing skyline. urban-lab.js integrates controls, journal, cancellation and calm/fallback paths. Physical level stacks, material-colored segmented facades, raised passage obstruction geometry and stored stock read from the model; the guided route terminates at the 24 m gallery rail. The additive sanitized save retains nine prior labs.

## Signal transmission analogue

frequency.js computes deterministic normalized complex samples from relay distance, band, signed symbol sequences, phase and harmonic dust. The raw decoder reads the in-phase sign; the known-reference decoder compensates phase and subtracts 72% of the modeled interferer. Twenty-four sampling frames commit only on completion. The additive sanitized frequency save recomputes last/previous measurements from validated settings and retains ten prior labs. frequency-lab.js supports paired readings, journal, cancellation, calm and immediate fallback. Three physical relay dishes, selectable wavefronts, moving pulse, dust and actual decoded-symbol markers represent the model, not calibrated RF or orbital behavior.

## Controlled grammar analogue

grammar.js evaluates a bounded three-token statement: intent, action, target. The faithful rule preserves all tokens; the institutional rule changes a non-order intent into ORDER. Optional integrity checking rejects that mutation; a silent gate interrupts delivery. Only an accepted order can change the selected isolated model gate. HOLD never changes gate geometry. Sixteen deterministic frames expose source, interpretation, delivery and actuator decision; only completion commits state. Cancellation restores the prior pose and displays. Sanitization recomputes outcomes and gate states from validated settings and bounded before snapshots, retains previous measurements and preserves eleven older systems. grammar-lab.js supports journal, comparison, calm mode and fallback. Canvas-textured physical stage displays, visible pulse, isolation shutter and paired gate leaves read the model. Text is a controlled vocabulary, not speech analysis or actual Lexiclast behavior.

## Cross-precinct research evidence

research.js defines twelve fixed metric schemas and three disjoint four-precinct circuits. Every laboratory Record control calls recordLab with its explicit precinct ID, extracts bounded numeric values from the current sanitized laboratory model and stores context and UTC timestamp alongside the journal write. It does not parse journal prose or award credit for visits, a console opening or a copied legacy note. The additive version-1 research field normalizes known IDs and bounded metric arrays, discards malformed entries, deduplicates identical latest context/metric observations and retains the last two distinct records per site. The existing journal retains up to 100 notes independently. The latest two records support same-metric deltas, not cross-model arithmetic. research-ui.js derives observed/compared/surveyed status, circuit progress and ordered personal route from persisted evidence. Route selection prioritizes unrecorded instruments and then missing comparisons; actual routing reuses the existing continuous guided walk or renderer-independent console. Bookmarks are ordered, unique, editable and persisted. JSON export includes schema labels/units and research data; journal export includes the same research state. Historical journal text is not promoted to evidence automatically.
