// Terragullet (DRK-019): original procedural model for DRAXIS, 2026-12-17.
// Basis: owner-approved Starsilk plate 019 and dossier drk-terragullet — a lumbering, jawless
// worm with rotating grinders and bio-compost chambers that leaves terraformed belts behind it.
import { THREE, residentModel, rng, v, UP } from './kit.js';

const LENGTH = 50, SEGMENTS = 16, R = 4.4;

function spine(u, t, out) {
  return out.set(Math.sin(u * 3.2 - t * 0.35) * 2.4, R + 0.6 * Math.sin(u * 6 - t * 0.8), (u - 0.5) * LENGTH);
}

export function createTerragulletModel() {
  return residentModel('Terragullet', (k) => {
    const shell = k.std(0x6b4a30, { metal: 0.55, rough: 0.6, flat: true });
    const rim = k.std(0x3a2a1e, { metal: 0.6, rough: 0.5 });
    const compost = k.std(0x1f3a10, { emissive: 0x8cff3a, ei: 1.25, rough: 0.6 });
    const segLen = LENGTH / SEGMENTS;
    const taper = (u) => 1 - 0.35 * Math.pow(u, 1.8);
    // Armoured drums with glowing compost windows.
    k.chain({ count: SEGMENTS, geometry: new THREE.CylinderGeometry(R, R, segLen * 0.78, 12, 1).rotateX(Math.PI / 2), material: shell, path: spine, scale: (u) => v(taper(u), taper(u), 1) });
    for (const side of [-1, 1]) {
      k.chain({ count: SEGMENTS, geometry: new THREE.BoxGeometry(0.5, 1.6, segLen * 0.42), material: compost, path: spine,
        offset: (u) => v(side * R * taper(u) * 0.97, 0.4, 0), scale: (u) => taper(u) });
    }
    // Rotating grinder rings between drums.
    k.chain({ count: SEGMENTS, geometry: new THREE.TorusGeometry(R * 1.06, 0.55, 6, 14), material: rim, path: spine,
      offset: () => v(0, 0, -segLen / 2), roll: (u, t, i) => t * (i % 2 ? 0.8 : -0.8), scale: (u) => taper(u) });
    k.chain({ count: SEGMENTS, geometry: new THREE.TorusGeometry(R * 0.92, 0.2, 4, 24), material: compost, path: spine,
      offset: () => v(0, 0, -segLen / 2 - 0.4), roll: (u, t, i) => -t * 1.2 + i, scale: (u) => taper(u) });
    // Jawless grinding maw: concentric counter-rotating toothed rings around a green furnace.
    const maw = new THREE.Group();
    k.anatomy.add(maw);
    const rings = [];
    for (let r = 0; r < 4; r++) {
      const ring = new THREE.Group();
      ring.position.z = -0.4 - r * 0.6;
      maw.add(ring);
      const radius = R * (0.95 - r * 0.2), teeth = 14 - r * 2;
      k.mesh(new THREE.TorusGeometry(radius, 0.35, 5, 20), rim, ring);
      for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * Math.PI * 2, tooth = k.mesh(new THREE.ConeGeometry(0.35, 1.6, 4), shell, ring);
        tooth.position.set(Math.cos(a) * (radius - 0.6), Math.sin(a) * (radius - 0.6), -0.3);
        tooth.rotation.z = a + Math.PI / 2;
      }
      rings.push(ring);
    }
    const furnace = k.mesh(new THREE.CircleGeometry(R * 0.4, 20), k.glow(0x9dff4a, 0.95), maw);
    furnace.position.z = 1.5;
    furnace.rotation.y = Math.PI;
    const head = new THREE.Vector3(), ahead = new THREE.Vector3(), look = new THREE.Vector3();
    k.onUpdate((t) => {
      spine(0, t, head); spine(0.03, t, ahead);
      maw.position.copy(head).add(look.copy(head).sub(ahead).normalize().multiplyScalar(-segLen * 0.4));
      maw.lookAt(look.copy(head).multiplyScalar(2).sub(ahead));
      maw.rotateY(Math.PI);
      rings.forEach((ring, r) => { ring.rotation.z = t * (r % 2 ? 0.9 : -0.7) * (1 + r * 0.3); });
    });
    // Source B: "The ground beneath it crumbles, consumed and excreted as glowing loam. Glyphs form
    // in its waste-trails." A loam belt trails behind the tail; glyph marks surface in it in sequence.
    const loam = k.std(0x2b2012, { emissive: 0x6fd13a, ei: 0.35, rough: 1, metal: 0 });
    const trail = k.mesh(new THREE.BoxGeometry(14, 0.3, 22), loam, k.anatomy);
    trail.position.set(0, 0.15, LENGTH * 0.5 + 11);
    const rand = rng(1919), glyphs = [];
    for (let row = 0; row < 7; row++) for (let col = 0; col < 4; col++) {
      // Each glyph is a small cluster of strokes: bars and hooks in a 3x3 cell.
      const strokes = [];
      for (let k2 = 0; k2 < 3 + Math.floor(rand() * 3); k2++) strokes.push({ x: Math.floor(rand() * 3) - 1, z: Math.floor(rand() * 3) - 1, vertical: rand() > 0.5 });
      glyphs.push({ x: -4.8 + col * 3.2, z: LENGTH * 0.5 + 2.5 + row * 2.9, strokes, phase: row * 0.6 + col * 0.15 });
    }
    const strokes = glyphs.flatMap((g, gi) => g.strokes.map((st) => ({ g: gi, ...st })));
    k.scatter({ count: strokes.length, geometry: new THREE.BoxGeometry(1, 0.1, 0.22), material: k.glow(0xb6ff6a, 0.9), parent: k.effects, place: (i, t, p, q, s) => {
      const st = strokes[i], g = glyphs[st.g];
      // Glyphs surface in sequence behind the worm, then fade back into the loam.
      const life = (t * 0.25 - g.phase) % 4.2, shown = life > 0 && life < 3.2 ? Math.min(1, life * 2, (3.2 - life) * 2) : 0;
      p.set(g.x + st.x * 0.7, 0.33, g.z + st.z * 0.7);
      q.setFromAxisAngle(UP, st.vertical ? Math.PI / 2 : 0);
      s.set(0.75 * shown + 0.001, 1, shown + 0.001);
    } });
    k.motes({ count: 160, color: 0xa8ff70, size: 0.45, opacity: 0.7, fn: (i, t, o) => {
      const f = (t * 0.3 + i * 0.173) % 1;
      spine(0, t, o);
      o.x += Math.sin(i * 1.9) * R * 0.8; o.y += Math.cos(i * 2.3) * R * 0.6; o.z -= 2 + f * 9;
    } });
  });
}
