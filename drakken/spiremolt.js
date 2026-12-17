// Spiremolt (DRK-039): original procedural model for DRAXIS, 2026-12-17.
// Basis: owner-approved Starsilk plate 039 and dossier drk-spiremolt — a pale segmented crawler
// with mirrored plates and tower-bud protrusions blooming from its back; it makes cities molt upward.
import { THREE, residentModel, rng, v } from './kit.js';

const LENGTH = 46, SEGMENTS = 20, LEG_PAIRS = 18;

function spine(u, t, out) {
  return out.set(Math.sin(u * 5 - t * 0.5) * 3.2, 3.2 + Math.sin(u * 3 - t * 0.4) * 0.5 + (u < 0.12 ? (0.12 - u) * 18 : 0), (u - 0.5) * LENGTH);
}

export function createSpiremoltModel() {
  return residentModel('Spiremolt', (k) => {
    const plate = k.std(0xe8e1d4, { metal: 0.7, rough: 0.16, emissive: 0x3c372e, ei: 0.25 });
    const under = k.std(0x8f8676, { metal: 0.3, rough: 0.6 });
    const tower = k.std(0xd9d2c2, { metal: 0.55, rough: 0.25 });
    const lit = k.std(0x6a4a1c, { emissive: 0xffc46a, ei: 1.2 });
    const segLen = LENGTH / SEGMENTS, width = (u) => 2.4 + 1.6 * Math.sin(Math.min(1, u * 1.1 + 0.1) * Math.PI) * (1 - 0.5 * u);
    // Overlapping mirrored dorsal plates over a softer underbody.
    k.chain({ count: SEGMENTS, geometry: new THREE.CylinderGeometry(1, 1, 1, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2), material: plate, path: spine,
      scale: (u) => v(width(u), width(u) * 0.95, segLen * 1.18), roll: () => -Math.PI / 2 });
    k.chain({ count: SEGMENTS, geometry: new THREE.BoxGeometry(1.7, 0.9, 1), material: under, path: spine, offset: (u) => v(0, -width(u) * 0.15, 0), scale: (u) => v(width(u), 1, segLen) });
    // Paired legs stepping in a travelling wave.
    for (const side of [-1, 1]) {
      k.chain({ count: LEG_PAIRS, geometry: new THREE.CylinderGeometry(0.16, 0.3, 1, 5).translate(0, -0.5, 0).rotateZ(side * 0.9), material: under, path: (u, t, o) => spine(0.06 + u * 0.88, t, o),
        offset: (u) => v(side * width(0.06 + u * 0.88) * 0.85, 0, 0), roll: (u, t, i) => side * 0.25 * Math.sin(t * 3 + i * 0.9),
        scale: (u) => v(1, 5 + width(0.06 + u * 0.88), 1) });
    }
    // Tower buds: clusters of spires with lit windows blooming from every other segment.
    const rand = rng(3939), buds = [];
    for (let s = 2; s < SEGMENTS - 1; s += 1) {
      const n = 1 + Math.floor(rand() * 3);
      for (let b = 0; b < n; b++) buds.push({ u: s / (SEGMENTS - 1), dx: (rand() - 0.5) * 1.6, dz: (rand() - 0.5) * segLen * 0.6, h: 3 + rand() * 9 * (1 - s / SEGMENTS * 0.6), r: 0.35 + rand() * 0.35 });
    }
    const pos = new THREE.Vector3();
    k.scatter({ count: buds.length, geometry: new THREE.CylinderGeometry(0.7, 1, 1, 6).translate(0, 0.5, 0), material: tower, place: (i, t, p, q, s) => {
      const b = buds[i]; spine(b.u, t, pos); p.copy(pos).add(v(b.dx, width(b.u) * 0.85, b.dz)); s.set(b.r * 2, b.h, b.r * 2);
    } });
    k.scatter({ count: buds.length, geometry: new THREE.ConeGeometry(1, 1, 6).translate(0, 0.5, 0), material: plate, place: (i, t, p, q, s) => {
      const b = buds[i]; spine(b.u, t, pos); p.copy(pos).add(v(b.dx, width(b.u) * 0.85 + b.h, b.dz)); s.set(b.r * 1.5, b.h * 0.35, b.r * 1.5);
    } });
    k.scatter({ count: buds.length * 2, geometry: new THREE.BoxGeometry(1, 1, 1), material: lit, place: (i, t, p, q, s) => {
      const b = buds[i >> 1], f = (i & 1) ? 0.7 : 0.4; spine(b.u, t, pos); p.copy(pos).add(v(b.dx, width(b.u) * 0.85 + b.h * f, b.dz)); s.set(b.r * 2.1, 0.25, b.r * 2.1);
    } });
    // Head: mirrored wedge with lensed eyes and mandibles.
    const head = new THREE.Group();
    k.anatomy.add(head);
    const skull = k.mesh(new THREE.ConeGeometry(2.6, 6, 6).rotateX(-Math.PI / 2), plate, head);
    skull.position.z = -2.4;
    skull.scale.set(1, 0.6, 1);
    const mandibles = [];
    for (const sx of [-1, 1]) {
      const m = k.mesh(new THREE.ConeGeometry(0.35, 3.6, 5).rotateX(-Math.PI / 2), under, head);
      m.position.set(sx * 1.4, -0.7, -4.6);
      mandibles.push({ m, sx });
      for (let e = 0; e < 3; e++) { const lens = k.mesh(new THREE.SphereGeometry(0.32, 10, 8), k.glow(0x9fd6ff, 1), head); lens.position.set(sx * (0.9 + e * 0.35), 0.75, -3.2 + e * 0.6); }
    }
    const tmp = new THREE.Vector3(), ahead = new THREE.Vector3(), look = new THREE.Vector3();
    k.onUpdate((t) => {
      spine(0, t, tmp); spine(0.03, t, ahead);
      head.position.copy(tmp);
      head.lookAt(look.copy(tmp).multiplyScalar(2).sub(ahead));
      head.rotateY(Math.PI);
      for (const { m, sx } of mandibles) m.rotation.y = sx * (0.2 + 0.15 * Math.sin(t * 2));
    });
    // Survey glints: drifting signal motes rising off the spires.
    k.motes({ count: 120, color: 0xffd9a0, size: 0.45, opacity: 0.7, fn: (i, t, o) => {
      const b = buds[i % buds.length], f = (t * 0.25 + i * 0.137) % 1;
      spine(b.u, t, o); o.x += b.dx; o.y += width(b.u) + b.h + f * 6; o.z += b.dz;
    } });
  });
}
