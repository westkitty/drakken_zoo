// Vortenbray (DRK-012): original procedural model for DRAXIS, 2026-12-17.
// Basis: owner-approved Starsilk plate 012 and dossier drk-vortenbray — a fractal-helix
// being composed of swirling data tornadoes; a stormmind that thinks in pressure zones.
import { THREE, residentModel, rng, UP, FORWARD } from './kit.js';

const HEIGHT = 42;
const TILT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);

function strand(phase) {
  // Tightening helix: wide storm base, narrow top.
  return (u, t, out) => {
    const r = 3 + 13 * Math.pow(1 - u, 1.4), a = phase + u * 13 + t * 0.7;
    return out.set(Math.cos(a) * r, HEIGHT * (1 - u), Math.sin(a) * r);
  };
}

export function createVortenbrayModel() {
  return residentModel('Vortenbray', (k) => {
    const cloud = k.std(0xb9c6d9, { rough: 1, metal: 0, emissive: 0x2c3e66, ei: 0.45, flat: true });
    const dark = k.std(0x4f5f7f, { rough: 1, metal: 0, emissive: 0x16213d, ei: 0.4, flat: true });
    const gold = k.std(0x6d5320, { emissive: 0xffc24a, ei: 1.3, metal: 0.3, rough: 0.4 });
    const rand = rng(1212), jitter = Array.from({ length: 200 }, () => rand());
    const puff = new THREE.IcosahedronGeometry(1, 1);
    for (let s = 0; s < 3; s++) {
      k.chain({ count: 46, geometry: s ? puff.clone() : puff, material: s === 1 ? dark : cloud, path: strand(s * Math.PI * 2 / 3),
        scale: (u, t, i) => (1.1 + 3.2 * (1 - u)) * (0.7 + 0.5 * jitter[(i + s * 50) % 200]) });
    }
    // Funnel core and the gold data bands that encode its pressure decisions.
    const funnel = k.mesh(new THREE.CylinderGeometry(3, 15, HEIGHT, 28, 8, true), k.std(0x7d8fb0, { opacity: 0.28, rough: 1, side: THREE.DoubleSide, emissive: 0x253a66, ei: 0.5 }));
    funnel.position.y = HEIGHT / 2;
    k.scatter({ count: 7, geometry: new THREE.TorusGeometry(1, 0.08, 6, 48, Math.PI * 1.5), material: gold,
      place: (i, t, p, q, s) => { const u = (i + 0.5) / 7, r = 3.6 + 13 * Math.pow(1 - u, 1.4); p.set(0, HEIGHT * (1 - u), 0); q.setFromAxisAngle(UP, t * (0.5 + i * 0.13) * (i % 2 ? -1 : 1)); q.multiply(TILT); s.setScalar(r * 1.1); } });
    // Source B: "Its body holds lightning in geometric forms." Lightning lattices (polyhedral
    // edges) ride inside the helix and turn with it; no eye or crown is described.
    const lattices = [
      { geo: new THREE.OctahedronGeometry(5), y: HEIGHT * 0.78, spin: 0.5 },
      { geo: new THREE.IcosahedronGeometry(6.5), y: HEIGHT * 0.5, spin: -0.35 },
      { geo: new THREE.OctahedronGeometry(8), y: HEIGHT * 0.22, spin: 0.25 }
    ];
    const edges = [];
    for (const [l, lattice] of lattices.entries()) {
      const pos = new THREE.EdgesGeometry(lattice.geo).attributes.position.array;
      lattice.geo.dispose();
      for (let e = 0; e < pos.length; e += 6) edges.push({ l, a: new THREE.Vector3(pos[e], pos[e + 1], pos[e + 2]), b: new THREE.Vector3(pos[e + 3], pos[e + 4], pos[e + 5]) });
    }
    const ea = new THREE.Vector3(), eb = new THREE.Vector3(), turn = new THREE.Quaternion(), mid = new THREE.Vector3();
    k.scatter({ count: edges.length, geometry: new THREE.BoxGeometry(1, 1, 1), material: k.glow(0xffd36e, 0.95), place: (i, t, p, q, s) => {
      const { l, a, b } = edges[i], lattice = lattices[l];
      turn.setFromAxisAngle(UP, t * lattice.spin);
      ea.copy(a).applyQuaternion(turn); eb.copy(b).applyQuaternion(turn);
      mid.copy(ea).add(eb).multiplyScalar(0.5);
      p.set(mid.x, mid.y + lattice.y, mid.z);
      eb.sub(ea);
      const len = eb.length(), pulse = 0.18 + 0.1 * Math.max(0, Math.sin(t * 5 + i));
      q.setFromUnitVectors(FORWARD, eb.normalize());
      s.set(pulse, pulse, len);
    } });
    k.onUpdate((t) => {
      funnel.rotation.y = -t * 0.4;
    });
    const brand = rng(12);
    k.bolts({ count: 3, segments: 9, width: 0.24, color: 0xffd36e, jitter: 2.2, period: 0.13, ends: (i, t, from, to) => {
      const y = brand() * HEIGHT, r = 4 + 12 * (1 - y / HEIGHT), a = brand() * Math.PI * 2;
      from.set(Math.cos(a) * r * 0.3, y, Math.sin(a) * r * 0.3);
      to.set(Math.cos(a) * (r + 10), y - 6 - brand() * 8, Math.sin(a) * (r + 10));
    } });
    k.motes({ count: 260, color: 0xd9e4ff, size: 0.6, opacity: 0.65, fn: (i, t, o) => {
      const u = (i * 0.0389 + t * 0.03) % 1, r = 4 + 15 * Math.pow(1 - u, 1.4) + (i % 5), a = i * 0.7 + t * (1.4 - u);
      o.set(Math.cos(a) * r, HEIGHT * (1 - u), Math.sin(a) * r);
    } });
  });
}
