// Fault-Tongue (DRK-003): original procedural model for DRAXIS, 2026-12-17.
// Basis: owner-approved Starsilk plate 003 and dossier drk-fault-tongue — a serpentine
// Crust-Binder with a metallic hide inscribed in barcode chants that sings through bedrock.
import { THREE, residentModel, rng, v, UP, FORWARD } from './kit.js';

const LENGTH = 44, SEGMENTS = 52;

function spine(u, t, out) {
  // Head reared up out of the ground, body undulating back into the strata.
  const wave = Math.sin(u * 9 - t * 0.9);
  out.set(wave * 2.6 * u, 2.2 + 11 * Math.pow(1 - u, 2.2) + Math.sin(u * 6 - t * 0.6) * 0.8 * u, (u - 0.5) * LENGTH);
  return out;
}

export function createFaultTongueModel() {
  return residentModel('Fault-Tongue', (k) => {
    const hide = k.std(0x3b4148, { metal: 0.75, rough: 0.32 });
    const belly = k.std(0x5b5a52, { metal: 0.4, rough: 0.55 });
    const chant = k.std(0x0f3f3a, { emissive: 0x38e8c8, ei: 1.4, rough: 0.4 });
    const radius = (u) => 0.6 + 2.3 * Math.sin(Math.min(1, u * 1.15 + 0.08) * Math.PI) * (1 - u * 0.55);
    k.chain({ count: SEGMENTS, geometry: new THREE.CylinderGeometry(1, 1.06, 1.35, 10, 1).rotateX(Math.PI / 2), material: hide, path: spine,
      scale: (u) => v(radius(u), radius(u) * 0.86, 1.05 * LENGTH / SEGMENTS) });
    k.chain({ count: SEGMENTS, geometry: new THREE.BoxGeometry(1.4, 0.35, 0.5), material: belly, path: spine,
      offset: (u) => v(0, -radius(u) * 0.72, 0), scale: (u) => v(radius(u), 1, 1.6) });
    // Barcode chants: dorsal bands of irregular widths.
    const rand = rng(3003), widths = Array.from({ length: SEGMENTS }, () => (rand() > 0.35 ? 0.25 + rand() * 0.9 : 0.02));
    k.chain({ count: SEGMENTS, geometry: new THREE.BoxGeometry(1, 0.18, 1), material: chant, path: spine,
      offset: (u) => v(0, radius(u) * 0.88, 0), scale: (u, t, i) => v(radius(u) * 1.1, 1, widths[i]) });
    // Dorsal blade ridge.
    k.chain({ count: 26, geometry: new THREE.ConeGeometry(0.5, 1, 4).rotateX(-0.5), material: hide, path: (u, t, o) => spine(0.06 + u * 0.8, t, o),
      offset: (u) => v(0, radius(0.06 + u * 0.8) * 1.05, 0), scale: (u) => v(0.8, 1.6 + 1.6 * Math.sin(u * Math.PI), 1.4) });
    // Head: long beak, ribbed glowing throat.
    const head = new THREE.Group();
    k.anatomy.add(head);
    // Source B: "Its mouth opens sideways, revealing harmonic plates that pulse with seismic tones."
    // The head is two lateral mandible halves hinged at the back; no eyes are described, so none are added.
    const halves = [], mandible = k.std(0x3b4148, { metal: 0.75, rough: 0.32, side: THREE.DoubleSide });
    for (const sx of [-1, 1]) {
      const hinge = new THREE.Group();
      hinge.position.set(sx * 0.35, 0, 0.6);
      head.add(hinge);
      const half = k.mesh(new THREE.ConeGeometry(1.5, 9.5, 4, 1, false, sx < 0 ? Math.PI : 0, Math.PI).rotateX(-Math.PI / 2), mandible, hinge);
      half.position.z = -5.2;
      half.scale.set(1, 0.85, 1);
      halves.push({ hinge, sx });
    }
    // Harmonic plates inside the opened mouth, stacked like the leaves of a resonator.
    const plates = [];
    const plateMat = k.std(0x0f3f3a, { emissive: 0x38e8c8, ei: 1.2, metal: 0.6, rough: 0.3, side: THREE.DoubleSide });
    for (let p = 0; p < 6; p++) {
      const plate = k.mesh(new THREE.BoxGeometry(0.08, 1.6 - p * 0.15, 1.1), plateMat, head);
      plate.position.set((p - 2.5) * 0.28, 0, -1.8 - p * 0.9);
      plates.push(plate);
    }
    for (let r = 0; r < 5; r++) {
      const ring = k.mesh(new THREE.TorusGeometry(1.25 - r * 0.07, 0.16, 6, 18), chant, head);
      ring.position.z = 1.4 + r * 1.05;
    }
    const tmp = new THREE.Vector3(), ahead = new THREE.Vector3(), dir = new THREE.Vector3(), look = new THREE.Vector3();
    k.onUpdate((t) => {
      spine(0, t, tmp); spine(0.03, t, ahead);
      head.position.copy(tmp);
      head.lookAt(look.copy(tmp).multiplyScalar(2).sub(ahead));
      head.rotateY(Math.PI);
      const open = 0.18 + 0.16 * Math.max(0, Math.sin(t * 0.9));
      for (const { hinge, sx } of halves) hinge.rotation.y = -sx * open;
      plates.forEach((p, i) => { p.scale.y = 1 + 0.25 * Math.sin(t * 6 - i * 0.8); });
      plateMat.emissiveIntensity = 0.9 + 0.8 * open;
    });
    // Sonic rings travelling out of the throat, and bedrock fractures on the floor.
    const rings = k.scatter({ count: 6, geometry: new THREE.TorusGeometry(1, 0.09, 6, 32), material: k.glow(0x46ffd8, 0.55), parent: k.effects,
      place: (i, t, p, q, s) => {
        const f = ((t * 0.45 + i / 6) % 1);
        spine(0, t, tmp); spine(0.03, t, ahead);
        dir.copy(tmp).sub(ahead).normalize();
        p.copy(tmp).addScaledVector(dir, 8 + f * 14);
        q.setFromUnitVectors(FORWARD, dir);
        s.setScalar(1.4 + f * 4.5);
      } });
    rings.renderOrder = 2;
    const crack = rng(303);
    const cracks = Array.from({ length: 22 }, () => ({ x: (crack() - 0.5) * 34, z: (crack() - 0.5) * 46, a: crack() * Math.PI, l: 3 + crack() * 9 }));
    k.scatter({ count: cracks.length, geometry: new THREE.BoxGeometry(1, 0.08, 0.22), material: k.glow(0x2cf0a0, 0.8), parent: k.effects,
      place: (i, t, p, q, s) => { const c = cracks[i]; p.set(c.x, 0.05, c.z); q.setFromAxisAngle(UP, c.a); s.set(c.l * (0.75 + 0.25 * Math.sin(t * 1.7 + i)), 1, 1); } });
    k.motes({ count: 140, color: 0x9bf5d8, size: 0.5, opacity: 0.7, fn: (i, t, o) => {
      const f = (t * 0.12 + i * 0.137) % 1, a = i * 2.39;
      o.set(Math.cos(a) * (6 + (i % 7) * 2), f * 14, Math.sin(a) * 16);
    } });
  });
}
