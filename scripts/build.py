from pathlib import Path
import shutil
root = Path(__file__).resolve().parents[1]
target = root / "dist-pages"
if target.exists():
    if target.is_symlink() or not target.is_dir():
        raise RuntimeError("Unsafe output path")
    shutil.rmtree(target)
target.mkdir()
for name in ("index.html","styles.css","app.js","simulation.js","locomotion.js","water.js","water-lab.js","sonar.js","sonar-lab.js","forest.js","forest-lab.js","geology.js","geology-lab.js","resonance.js","resonance-lab.js","cloud.js","cloud-lab.js","pressure.js","pressure-lab.js","substrate.js","substrate-lab.js","urban.js","urban-lab.js","frequency.js","frequency-lab.js","grammar.js","grammar-lab.js","research.js","research-ui.js","specimens.js","photography.js","field-ui.js","drakken-habitat.js","gridsaint-voice.js","world.js",".nojekyll"):
    shutil.copyfile(root / name, target / name)
drakken = target / "drakken"
drakken.mkdir()
for source in sorted((root / "drakken").glob("*.js")):
    shutil.copyfile(source, drakken / source.name)
vendor = target / "vendor"
vendor.mkdir(exist_ok=True)
for name in ("three.module.js","three.core.js"):
    shutil.copyfile(root / "node_modules" / "three" / "build" / name, vendor / name)
shutil.copyfile(root / "node_modules" / "three" / "LICENSE", vendor / "LICENSE")

for name in ("forge-field.js", "forge-gallery.js"):
    shutil.copyfile(root / name, target / name)
for name in ("loaders/GLTFLoader.js", "utils/BufferGeometryUtils.js", "utils/SkeletonUtils.js"):
    out = vendor / "forge-addons" / name
    out.parent.mkdir(parents=True, exist_ok=True)
    source = root / "node_modules" / "three" / "examples" / "jsm" / name
    out.write_text(source.read_text().replace("from 'three';", "from '../../three.module.js';"))
forge = target / "art" / "forge-gallery"
forge.mkdir(parents=True)
for name in ("framing-arch.glb", "rail-bay.glb", "service-rib.glb"):
    shutil.copyfile(root / "art" / "forge-gallery" / name, forge / name)

print("Public site built: dist-pages (only explicit runtime files)")
