// Spiremolt (DRK-039): original procedural model for DRAXIS, 2026-12-17.
// Basis: owner-approved Starsilk plate 039 and dossier drk-spiremolt — a pale segmented crawler
// with mirrored plates and tower-bud protrusions blooming from its back; it makes cities molt upward.
import { THREE, residentModel, rng, v, FORWARD } from './kit.js';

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
    // Head: a mirrored wedge. Source B describes no eyes or mandibles, so none are added.
    const head = new THREE.Group();
    k.anatomy.add(head);
    const skull = k.mesh(new THREE.ConeGeometry(2.6, 6, 6).rotateX(-Math.PI / 2), plate, head);
    skull.position.z = -2.4;
    skull.scale.set(1, 0.6, 1);
    const tmp = new THREE.Vector3(), ahead = new THREE.Vector3(), look = new THREE.Vector3();
    k.onUpdate((t) => {
      spine(0, t, tmp); spine(0.03, t, ahead);
      head.position.copy(tmp);
      head.lookAt(look.copy(tmp).multiplyScalar(2).sub(ahead));
      head.rotateY(Math.PI);
    });
    // Source B: "It sheds translucent husks that harden into new spires, balconies, and observation
    // growths where they land." Each husk peels from a dorsal plate, falls, lands, and hardens into a
    // spire that holds for a while before the cycle repeats elsewhere along the body.
    const husk = k.std(0xf4efe4, { opacity: 0.45, rough: 0.15, metal: 0.3, emissive: 0x6a6252, ei: 0.3, side: THREE.DoubleSide });
    const hardened = k.std(0xe3dccd, { metal: 0.55, rough: 0.22, emissive: 0x2a261e, ei: 0.3 });
    const HUSKS = 6, hrand = rng(3940), husks = Array.from({ length: HUSKS }, (_, i) => ({ u: 0.2 + (i / HUSKS) * 0.7, side: i % 2 ? 1 : -1, phase: hrand(), h: 5 + hrand() * 7 }));
    const bodyAt = new THREE.Vector3(), landAt = new THREE.Vector3();
    // Landing spots are fixed on the ground beneath the rest pose; the husk itself peels from the live body.
    const huskState = (i, t) => { const hk = husks[i], c = (t * 0.07 + hk.phase) % 1; spine(hk.u, t, bodyAt); spine(hk.u, 0, landAt); return { hk, c }; };
    k.scatter({ count: HUSKS, geometry: new THREE.CylinderGeometry(1, 1, 1, 8, 1, true, 0, Math.PI).rotateZ(Math.PI / 2), material: husk, place: (i, t, p, q, s) => {
      const { hk, c } = huskState(i, t);
      // 0-0.15 peeling on the back, 0.15-0.35 falling, then gone (it has become the spire below).
      if (c > 0.35) { s.setScalar(0.001); return; }
      const fall = Math.max(0, (c - 0.15) / 0.2), w = width(hk.u);
      const fromX = bodyAt.x + hk.side * w * 0.4, toX = landAt.x + hk.side * (w * 0.4 + 5), fromY = bodyAt.y + w * 0.9;
      p.set(fromX + (toX - fromX) * fall, fromY * (1 - fall * fall), bodyAt.z + (landAt.z - bodyAt.z) * fall);
      q.setFromAxisAngle(FORWARD, hk.side * (0.4 + fall * 2.2));
      s.set(w * 0.9, w * 0.6, segLen * 0.9);
    } });
    k.scatter({ count: HUSKS, geometry: new THREE.CylinderGeometry(0.35, 1, 1, 6).translate(0, 0.5, 0), material: hardened, place: (i, t, p, q, s) => {
      const { hk, c } = huskState(i, t);
      const grow = c < 0.35 ? 0 : Math.min(1, (c - 0.35) / 0.15), fade = c > 0.92 ? (1 - c) / 0.08 : 1;
      p.set(landAt.x + hk.side * (width(hk.u) * 0.4 + 5), 0, landAt.z);
      s.set(1.4, hk.h * grow * fade + 0.001, 1.4);
    } });
    // Survey glints: drifting signal motes rising off the spires.
    k.motes({ count: 120, color: 0xffd9a0, size: 0.45, opacity: 0.7, fn: (i, t, o) => {
      const b = buds[i % buds.length], f = (t * 0.25 + i * 0.137) % 1;
      spine(b.u, t, o); o.x += b.dx; o.y += width(b.u) + b.h + f * 6; o.z += b.dz;
    } });
  });
}
