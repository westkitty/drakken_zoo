// Abyssoriel (DRK-022): original procedural model for DRAXIS, 2026-12-17.
// Basis: owner-approved Starsilk plate 022 and dossier drk-abyssoriel — a cathedral-long
// leviathan plated in black ventiglass with pressure-folded shell ridges, sovereign of the trench.
import { THREE, residentModel, rng, v } from './kit.js';

const LENGTH = 56, SEGMENTS = 30;

function spine(u, t, out) {
  return out.set(Math.sin(u * 4 - t * 0.3) * 3 * u, 8 + Math.sin(u * 5 - t * 0.45) * 1.6, (u - 0.5) * LENGTH);
}

export function createAbyssorielModel() {
  return residentModel('Abyssoriel', (k) => {
    const glass = k.std(0x0d0e14, { metal: 0.85, rough: 0.18, emissive: 0x16081c, ei: 1 });
    const ridge = k.std(0x1d1b25, { metal: 0.7, rough: 0.3, flat: true });
    const vent = k.std(0x2a0503, { emissive: 0xff3a1a, ei: 1.6, rough: 0.5 });
    const width = (u) => 1.2 + 6.2 * Math.sin(Math.min(1, u * 1.2 + 0.1) * Math.PI) * (1 - 0.6 * u);
    // Broad flattened ventiglass hull.
    k.chain({ count: SEGMENTS, geometry: new THREE.SphereGeometry(1, 14, 8), material: glass, path: spine, scale: (u) => v(width(u), width(u) * 0.48, LENGTH / SEGMENTS * 0.85) });
    // Pressure-folded shell ridges along both flanks.
    for (const side of [-1, 1]) {
      k.chain({ count: SEGMENTS, geometry: new THREE.BoxGeometry(0.6, 1.6, 1.4), material: ridge, path: spine,
        offset: (u) => v(side * width(u) * 0.92, width(u) * 0.12, 0), roll: () => side * 0.5, scale: (u) => v(1, 0.6 + width(u) * 0.25, 1.2) });
    }
    // Cathedral spires: three rows, tallest down the keel of the back.
    const rand = rng(2222), heights = Array.from({ length: 3 * SEGMENTS }, () => 0.6 + rand() * 0.6);
    for (let row = -1; row <= 1; row++) {
      k.chain({ count: SEGMENTS - 4, geometry: new THREE.ConeGeometry(0.45, 1, 5).translate(0, 0.5, 0), material: ridge, path: (u, t, o) => spine(0.06 + u * 0.88, t, o),
        offset: (u) => { const w = width(0.06 + u * 0.88); return v(row * w * 0.45, w * 0.4, 0); },
        scale: (u, t, i) => { const w = width(0.06 + u * 0.88); return v(1 + w * 0.1, (row === 0 ? 2.4 : 1.3) * w * heights[i + (row + 1) * SEGMENTS], 1 + w * 0.1); } });
    }
    // Source B: "Its spine glows with dim barcode fissures." Thin cold bars of irregular width down the keel.
    const fissure = k.std(0x05080c, { emissive: 0x5fa8ff, ei: 0.4, rough: 0.4 });
    const frand = rng(2223), fwidths = Array.from({ length: 40 }, () => (frand() > 0.3 ? 0.15 + frand() * 0.6 : 0.01));
    k.chain({ count: 40, geometry: new THREE.BoxGeometry(1, 0.12, 1), material: fissure, path: (u, t, o) => spine(0.04 + u * 0.9, t, o),
      offset: (u) => v(0, width(0.04 + u * 0.9) * 0.47, 0), scale: (u, t, i) => v(width(0.04 + u * 0.9) * 0.2, 1, fwidths[i]) });
    // Buttress arches underneath, glowing with hydrothermal heat.
    k.chain({ count: 12, geometry: new THREE.TorusGeometry(1, 0.08, 5, 16, Math.PI), material: vent, path: (u, t, o) => spine(0.12 + u * 0.7, t, o),
      offset: (u) => v(0, -width(0.12 + u * 0.7) * 0.2, 0), roll: () => Math.PI, scale: (u) => width(0.12 + u * 0.7) * 0.85 });
    // Crowned head; the jaws below unfold downward.
    const head = new THREE.Group();
    k.anatomy.add(head);
    const skull = k.mesh(new THREE.SphereGeometry(1, 14, 10), glass, head);
    skull.scale.set(3.4, 1.7, 5.2);
    skull.position.z = -3.5;
    for (let i = 0; i < 7; i++) {
      const spike = k.mesh(new THREE.ConeGeometry(0.35, 3 + (3 - Math.abs(i - 3)) * 1.1, 5), ridge, head);
      spike.position.set((i - 3) * 0.9, 1.6, -1.5 - Math.abs(i - 3) * 0.3);
      spike.rotation.x = 0.5;
    }
    // Source B: "its jaws unfold like a trench opening downward into red bioluminescent depth."
    // Four jaw plates hinge at the underside of the skull and fold down around a red-lit throat.
    const jaws = [];
    for (let j = 0; j < 4; j++) {
      const hinge = new THREE.Group();
      const a = (j / 4) * Math.PI * 2 + Math.PI / 4;
      hinge.position.set(Math.cos(a) * 1.4, -1.2, -4 + Math.sin(a) * 1.8);
      head.add(hinge);
      const plate = k.mesh(new THREE.BoxGeometry(1.8, 0.35, 3.4), ridge, hinge);
      plate.position.set(Math.cos(a) * 0.9, 0, Math.sin(a) * 1.4);
      plate.rotation.y = -a;
      jaws.push({ hinge, a });
    }
    const depth = k.mesh(new THREE.CylinderGeometry(1.6, 0.3, 4, 12, 1, true), k.glow(0xff2a10, 0.85), head);
    depth.position.set(0, -2.6, -4);
    const tmp = new THREE.Vector3(), ahead = new THREE.Vector3(), look = new THREE.Vector3();
    k.onUpdate((t) => {
      spine(0, t, tmp); spine(0.03, t, ahead);
      head.position.copy(tmp);
      head.lookAt(look.copy(tmp).multiplyScalar(2).sub(ahead));
      head.rotateY(Math.PI);
      vent.emissiveIntensity = 1.3 + 0.5 * Math.sin(t * 1.3);
      const unfold = 0.25 + 0.55 * Math.max(0, Math.sin(t * 0.35));
      for (const { hinge, a } of jaws) { hinge.rotation.x = Math.sin(a) * unfold; hinge.rotation.z = -Math.cos(a) * unfold; }
      depth.scale.y = 0.3 + unfold;
      fissure.emissiveIntensity = 0.35 + 0.25 * Math.sin(t * 0.8);
    });
    // Hydrothermal embers rising from the vents beneath the hull.
    k.motes({ count: 220, color: 0xff5a2a, size: 0.55, opacity: 0.8, fn: (i, t, o) => {
      const u = (i * 0.0619) % 1, f = (t * 0.2 + i * 0.113) % 1;
      spine(u, t, o);
      o.x += Math.sin(i * 3.1) * width(u) * 0.8; o.y = f * 8 - 0.5; o.z += Math.cos(i) * 2;
    } });
  });
}
