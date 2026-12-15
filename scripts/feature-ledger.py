# Stable ID order from the owner-supplied 200-feature brief; labels are concise.
from pathlib import Path
import csv
from collections import Counter
labels = """
Subsurface movement mapping|Tectonic test bed|Lavaflow transformation|Geological cross-section|Basalt stabilization|Beneath-Titan gallery
Seismic frequency analysis|Resonance targeting|Fault propagation|Geological reconstruction|Structural comparison|Deep resonance gallery
Atmospheric moisture|Evaporation control|Directed precipitation|Floodplain transformation|Storm tracking|Storm observation bridge
Pressure visualization|Airflow tracers|Encoded gusts|Vortex demonstration|Atmospheric response|Weather elevator
Spore dispersal|Ecological substrate|Persistent vegetation|Root network|Ecological succession|Canopy walk
Substrate delivery|Ingestion|Molecular transformation|Output soil|Germination|Processing anatomy
Hadal descent|Three-dimensional sonar|Hydrothermal vents|Pressure instrumentation|Mineral chimneys|Deepwater ecology
Glacial advance|Freshwater sequestration|Meltfront monitoring|Watershed simulation|Glacial gallery|Bounded thaw
Power lattice|District power routing|Network response|Selective illumination|Dependency analyzer|Gridsaint acknowledgment gallery
Architectural growth|Urban substrate|Husk deposition|Persistent skyline|Observation tower|Urban comparison
Spatial frequencies|Isolated signal transmission|Communication interference|Harmonic dust|Signal recovery|Orbital proximity
Spoken-language visualization|Vocabulary experiment|Semantic transformation|Command interpretation|Institutional communication|Silent chamber
Arrival complex|Central research hub|Exterior observation loops|Multilevel observation network|Panoramic towers|Three-dimensional map|Reserve transit|Pedestrian shortcuts|Service district|Rest terraces|Telescope stations|Capture methodology museum
Portable binoculars|Anatomical scanner|Persistent photography|Environmental samples|3D anatomical exhibits|Persistent journal|Scale measurement|Signal cataloging|Remote cameras|Behavior tagging|Contextual interactions|Scientific demonstrations
Activity schedules|Distinct behavior|Persistent awareness|Visitor acknowledgment|Interaction memory|Facility signal response|Rest configurations|Environmental preferences|Maintenance behavior|Anticipation and recovery|Investigate changes|Rare events
Individual containment architecture|Containment gates|Stability instrumentation|Protective boundaries|Containment fields|Maintenance galleries|Specimen transportation|Material delivery|Environmental regulation|Supervised demonstrations|Restricted alternatives|Operations center
Lighting cycles|Habitat-specific conditions|Environmental displacement|Dynamic specimen shadows|Distance audio/signals|Structural vibration|Temperature visualization|Reactive water|Reactive vegetation|Ambient life|Persistent accumulation|Recovery states
Illustrated Compendium|Discovery tracking|Visitor passport|Rare encounter collection|Photo assignments|Scientific assignments|Morphology comparison|Additional observation access|Personal gallery|Achievements|Demonstration timetable|Bookmarked routes
First-person exploration|Third-person scale comparison|Keyboard and mouse|Mobile touch|Gamepad|Camera comfort|Migraine Mode|Captions/sound descriptions|Adaptive quality|Persistent state|Cinematic photo mode|Player recovery
After-hours exploration|Researcher mode|Containment operator simulation|Grand containment tour
Miniature world laboratories|Planetary before/after archive|Transformation timelapse|Ecological consequence tracking|Material continuity|Terraforming propagation|Controlled environmental reset|Comparative terraforming lab
Anatomical function isolation|3D cross-sections|Multispectral observation|Macro effect trace|Observation comparison|Historical reconstruction|Live specimen timeline|Hypothesis workbench
Public-information theatre|Propaganda/archival comparison|Public/restricted records|Containment authorization archive|Announcements|Accountability records|Blood Eclipse War exhibition|Architecture of Necessity
Specimen scale walk|Shadow observatory|Independent body animation|Structural reaction|Silhouette reveals|Safe proximity|Distant event discovery|Specimen acknowledgment
58-strain register|Expandable specimen data|Reference art gallery|Visual continuity comparison|Ancient/modern exhibition|Genesis exhibition|Personal field atlas|Great containment panorama
"""
labels = [s.strip() for line in labels.strip().splitlines() for s in line.split('|')]
assert len(labels)==200, len(labels)
verified={90:"Record and reload journal in Brave",145:"Keyboard walk and continuous guided first-person journey in Brave",154:"Network, preferences and journal persist; reload checked",173:"Previous/current network observation comparison in Brave"}
unverified={85:"FOV magnification control implemented; not separately browser-tested",156:"Return-to-arrival control implemented; not separately browser-tested",167:"Isolated city reset implemented; not separately browser-tested"}
partial={
49:"Synthetic network topology shown; living specimen absent",50:"Priority/load/supply controls on isolated analogue",51:"Two feeder trees and actual reconfiguration; no creature",52:"City window materials and allocated loads change; analogue only",53:"Graph path analyzer; synthetic services only",54:"12 m elevated observation gallery; no specimen acknowledgment",
73:"Monumental arrival portico; archival complex not complete",75:"Connected public axis and branches; full exterior loops pending",76:"Civic raised deck only",78:"Interactive plan and guided walk, not 3D map",82:"Observation decks, no complete rest facilities",
87:"PNG download and journal record, no persistent image gallery",91:"World-space meter coordinates, no anatomical measurement",95:"Shared contextual inspect interface for surveys and lab",96:"One isolated electrical experiment",109:"District-specific proposed infrastructure, not completed containment habitats",112:"Logical public-path limits and visible barriers; full containment not modeled",
121:"Manual daylight/after-hours, no automatic cycle",125:"Opt-in spatially attenuated synthesized electrical tone, no specimen sound",132:"Electrical restoration sequence, not environmental recovery",
134:"Precinct visits saved, not living specimen discovery",140:"Raised civic deck; additional complete perspectives pending",
147:"Museum keyboard scheme, sprint, double jump and drag look verified; desktop mouse capture unverified",148:"Emulated touch movement verified; physical device and all touch actions not fully verified",150:"Sensitivity and FOV controls implemented",151:"Persistent calm mode, reduced exposure and sequencing; full migraine audit pending",153:"Manual DPR quality tiers, no automatic adaptation",155:"Screenshot download, no cinematic camera mode",
157:"After-hours lighting with saved preference; no altered specimen schedules",160:"Guided route selection, no authored complete tour",
161:"One physical miniature test city",166:"Electrical graph path and reconfiguration only",176:"Load/capacity/priority experiments; not general hypothesis system",
194:"Structured 12-site catalog and separated world/simulation; complete specimen schema pending",199:"Persistent journal and surveyed precincts; not complete field atlas"
}
blocked=set(range(1,49))|set(range(55,73))|set(range(97,109))|{86,89,92,94,111,113,115,116,118,123,124,126,131,133,136,139,169,170,172,174,175,185,186,187,188,189,190,191,192,195,196,200}
rows=[]
for i,label in enumerate(labels,1):
 if i in verified: status,note="IMPLEMENTED AND VERIFIED",verified[i]
 elif i in unverified: status,note="IMPLEMENTED BUT NOT FULLY VERIFIED",unverified[i]
 elif i in partial: status,note="PARTIALLY IMPLEMENTED",partial[i]
 elif i in blocked: status,note="BLOCKED BY ASSET AVAILABILITY","Full specimen-dependent capability needs qualified references/models and implementation; independent research analogue may still proceed."
 else: status,note="NOT IMPLEMENTED","Not in current release scope; remains mandatory."
 rows.append((f"{i:03}",label,status,note))
root=Path(__file__).resolve().parents[1]
with (root/"FEATURE_LEDGER.csv").open("w",newline="") as f:
 w=csv.writer(f);w.writerow(["id","requirement","status","evidence_or_limit"]);w.writerows(rows)
counts=Counter(r[2] for r in rows)
s=["# DRAXIS feature matrix","","All 200 original numbered requirements are individually tracked in [FEATURE_LEDGER.csv](FEATURE_LEDGER.csv). Survey infrastructure is not equivalent to a living habitat. Asset-dependent entries are blocked for full completion, not a claim that all independent work is impossible.","","| Status | Count |","| --- | ---: |"]
s.extend(f"| {k} | {v} |" for k,v in counts.items())
s.extend(["","See [EVIDENCE.md](EVIDENCE.md) for the limits of each verified result. No full-release status is implied. The ledger script is deterministic and must be updated when features change."])
(root/"FEATURE_MATRIX.md").write_text("\n".join(s)+"\n")
print(counts)
