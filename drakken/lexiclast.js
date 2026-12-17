// Lexiclast (DRK-045): original procedural model for DRAXIS, 2026-12-17.
// Basis: owner-approved Starsilk plate 045 and dossier drk-lexiclast — a many-throated drakken
// of thin ivory ribs with floating vowel-like glyphs orbiting its skull; it breaks native syntax.
import { THREE, residentModel, v, UP } from './kit.js';

const SPINE = 30, THROATS = 4;

function spine(u, t, out) {
  return out.set(Math.sin(u * 4 - t * 0.3) * 1.5, 14 + Math.sin(u * 3 - t * 0.4) * 1.2 + (1 - u) * 3, (u - 0.45) * SPINE);
}

function throat(n) {
  // Each throat leaves the ribcage, arcs forward and opens toward the gallery.
  const spread = (n - (THROATS - 1) / 2) * 0.55;
  return (u, t, out) => {
    const s = 1 - u;
    return out.set(Math.sin(spread) * s * 11 + Math.sin(t * 0.6 + n + s * 3) * s, 14 + s * (3 + n % 2 * 2.5) + Math.sin(s * Math.PI) * 3, -SPINE * 0.38 - s * 11 * Math.cos(spread));
  };
}

export function createLexiclastModel() {
  return residentModel('Lexiclast', (k) => {
    const ivory = k.std(0xeee3c8, { rough: 0.55, metal: 0.05 });
    const shadow = k.std(0x161821, { rough: 0.8 });
    const script = k.std(0x1c3c8f, { emissive: 0x3d78ff, ei: 1.1, side: THREE.DoubleSide, opacity: 0.88 });
    const glyphMat = k.glow(0xbfd6ff, 0.95);
    // Vertebrae and a long open cage of thin ribs.
    k.chain({ count: 28, geometry: new THREE.OctahedronGeometry(0.9, 0), material: ivory, path: spine, scale: (u) => v(1, 1.3, 1.2) });
    k.chain({ count: 18, geometry: new THREE.TorusGeometry(1, 0.06, 4, 20, Math.PI * 1.3), material: ivory, path: (u, t, o) => spine(0.05 + u * 0.75, t, o),
      offset: () => v(0, -0.4, 0), roll: () => Math.PI * 1.35, scale: (u) => v(4.2 * Math.sin((0.2 + u * 0.8) * Math.PI) + 1, 4.6 * Math.sin((0.2 + u * 0.8) * Math.PI) + 1, 1) });
    // The many throats, each ending in a perforated skull that exhales ribbons of script.
    const heads = [];
    for (let n = 0; n < THROATS; n++) {
      const path = throat(n);
      k.chain({ count: 14, geometry: new THREE.OctahedronGeometry(0.6, 0), material: ivory, path, scale: (u) => 0.9 + u * 0.5 });
      const head = new THREE.Group();
      k.anatomy.add(head);
      const skull = k.mesh(new THREE.IcosahedronGeometry(1.5, 0), ivory, head);
      skull.scale.set(1, 0.85, 1.6);
      for (let h = 0; h < 5; h++) { const hole = k.mesh(new THREE.SphereGeometry(0.33, 6, 4), shadow, head); const a = h * 1.25; hole.position.set(Math.cos(a) * 1.1, Math.sin(a) * 0.9 + 0.2, Math.sin(a * 1.7) * 1.4); }
      const jaw = k.mesh(new THREE.ConeGeometry(0.8, 2.6, 5).rotateX(-Math.PI / 2), ivory, head);
      jaw.position.set(0, -0.9, -1.6);
      heads.push({ head, jaw, path });
      // Script ribbon: thin luminous plates flowing out of the mouth.
      const ribbon = (u, t, out) => {
        path(0, t, out);
        const f = u * 16;
        return out.add(v(Math.sin(f * 0.5 + t * 1.6 + n) * (1 + u * 3), -u * 7 + Math.sin(f * 0.3 + t) * u * 2, -1.5 - f * (1 + n * 0.08)));
      };
      k.chain({ count: 34, geometry: new THREE.BoxGeometry(1.6, 0.05, 1), material: script, path: ribbon, parent: k.effects,
        roll: (u, t) => Math.sin(u * 9 - t * 2.4 + n) * 0.9, scale: (u) => v(1 + u * 1.6, 1, 0.9) });
    }
    // Floating vowel-like glyphs orbiting the primary skull.
    const glyphGeo = [new THREE.TorusGeometry(0.7, 0.1, 5, 18), new THREE.TorusGeometry(0.7, 0.1, 5, 18, Math.PI), new THREE.BoxGeometry(0.2, 1.4, 0.2), new THREE.TorusGeometry(0.5, 0.1, 4, 3)];
    const centre = new THREE.Vector3();
    glyphGeo.forEach((geometry, g) => {
      k.scatter({ count: 7, geometry, material: glyphMat, parent: k.effects, place: (i, t, p, q, s) => {
        const idx = g * 7 + i, a = idx * 0.9 + t * (0.3 + (idx % 3) * 0.1), r = 4 + (idx % 4) * 1.3;
        heads[1].path(0, t, centre);
        p.copy(centre).add(v(Math.cos(a) * r, Math.sin(a * 1.3) * 2.2 + 1, Math.sin(a) * r));
        q.setFromAxisAngle(UP, t * 0.8 + idx);
        s.setScalar(1.1 + 0.3 * Math.sin(t * 1.5 + idx));
      } });
    });
    const tmp = new THREE.Vector3(), ahead = new THREE.Vector3(), look = new THREE.Vector3();
    k.onUpdate((t) => {
      heads.forEach(({ head, jaw, path }, n) => {
        path(0, t, tmp); path(0.06, t, ahead);
        head.position.copy(tmp);
        head.lookAt(look.copy(tmp).multiplyScalar(2).sub(ahead));
        head.rotateY(Math.PI);
        jaw.rotation.x = 0.3 + 0.2 * Math.sin(t * 2.1 + n);
      });
    });
  });
}
