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
