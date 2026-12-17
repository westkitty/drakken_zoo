// Verdgorge (DRK-015): original procedural model for DRAXIS, 2026-12-17.
// Basis: owner-approved Starsilk plate 015 and dossier drk-verdgorge — a towering quadruped,
// part-root and part-ribcage, with barklike armour exhaling spores through cracked joints.
import { THREE, residentModel, rng, v } from './kit.js';

const SHOULDER = 17;

export function createVerdgorgeModel() {
  return residentModel('Verdgorge', (k) => {
    const bark = k.std(0x5a4330, { rough: 0.95, metal: 0, flat: true });
    const rootMat = k.std(0x47352a, { rough: 1, metal: 0, flat: true });
    const moss = k.std(0x4d7a33, { rough: 1, metal: 0, flat: true, emissive: 0x16300c, ei: 0.4 });
    const bloom = k.std(0xe58fbf, { rough: 0.8, metal: 0, emissive: 0x7a2c55, ei: 0.5 });
    const eyeMat = k.glow(0xb8ff6a, 1);
    const body = new THREE.Group();
    body.position.y = SHOULDER;
    k.anatomy.add(body);
    // Spine and open ribcage.
    const spinePath = (u, t, o) => o.set(0, Math.sin(u * Math.PI) * 1.5, (u - 0.5) * 26);
    k.chain({ count: 18, geometry: new THREE.DodecahedronGeometry(1.4, 0), material: bark, path: spinePath, parent: body, scale: (u) => 1.1 + Math.sin(u * Math.PI) * 0.5 });
    for (let r = 0; r < 9; r++) {
      const z = -9 + r * 2.3, size = 5.2 + Math.sin((r / 8) * Math.PI) * 1.6;
      const rib = k.mesh(new THREE.TorusGeometry(size, 0.45 + (r % 2) * 0.12, 5, 14, Math.PI * 1.15), bark, body);
      rib.position.set(0, 1.4, z);
      rib.rotation.set(0, 0, Math.PI * 1.43);
      const core = k.mesh(new THREE.IcosahedronGeometry(1.2 + (r % 3) * 0.4, 0), moss, body);
      core.position.set(Math.sin(r) * 1.5, -2.6, z);
    }
    // Moss canopy over the back.
    const mrand = rng(1515);
    const tufts = Array.from({ length: 34 }, () => ({ x: (mrand() - 0.5) * 8, y: 4 + mrand() * 2.5, z: (mrand() - 0.5) * 22, s: 1.2 + mrand() * 1.8 }));
    k.scatter({ count: tufts.length, geometry: new THREE.IcosahedronGeometry(1, 0), material: moss, parent: body, place: (i, t, p, q, s) => { const m = tufts[i]; p.set(m.x, m.y, m.z); s.setScalar(m.s * (1 + 0.04 * Math.sin(t + i))); } });
    // Root legs with splayed root feet.
    const legs = [];
    for (const [lx, lz, phase] of [[-4.5, -9, 0], [4.5, -9, Math.PI], [-4.5, 9, Math.PI], [4.5, 9, 0]]) {
      const hip = new THREE.Group();
      hip.position.set(lx, SHOULDER, lz);
      k.anatomy.add(hip);
      const upper = k.mesh(new THREE.CylinderGeometry(1.6, 1.15, SHOULDER * 0.55, 7), rootMat, hip);
      upper.position.y = -SHOULDER * 0.27;
      const knee = new THREE.Group();
      knee.position.y = -SHOULDER * 0.55;
      hip.add(knee);
      const lower = k.mesh(new THREE.CylinderGeometry(1.15, 1.7, SHOULDER * 0.47, 7), rootMat, knee);
      lower.position.y = -SHOULDER * 0.23;
      for (let f = 0; f < 6; f++) {
        const a = (f / 6) * Math.PI * 2, toe = k.mesh(new THREE.ConeGeometry(0.6, 4.2, 5), rootMat, knee);
        toe.position.set(Math.cos(a) * 1.6, -SHOULDER * 0.43, Math.sin(a) * 1.6);
        toe.rotation.set(Math.sin(a) * 1.15, 0, -Math.cos(a) * 1.15);
      }
      legs.push({ hip, knee, phase });
    }
    // Neck, skull and branching antlers in blossom.
    const neck = new THREE.Group();
    neck.position.set(0, 2.5, -12);
    body.add(neck);
    k.chain({ count: 7, geometry: new THREE.DodecahedronGeometry(1.2, 0), material: bark, parent: neck, path: (u, t, o) => o.set(0, (1 - u) * 7, -(1 - u) * 6), scale: (u) => 1 + u * 0.6 });
    const skull = new THREE.Group();
    skull.position.set(0, 7.5, -7);
    neck.add(skull);
    k.mesh(new THREE.ConeGeometry(2.1, 6.5, 6).rotateX(-Math.PI / 2), bark, skull).scale.set(1, 0.8, 1);
    for (const sx of [-1, 1]) { const e = k.mesh(new THREE.SphereGeometry(0.4, 8, 6), eyeMat, skull); e.position.set(sx * 1.25, 0.7, -1.2); }
    const branches = [], blossoms = [];
    const brand = rng(150);
    function grow(parent, len, depth, radius) {
      const g = new THREE.Group();
      parent.add(g);
      const seg = k.mesh(new THREE.CylinderGeometry(radius * 0.6, radius, len, 5), bark, g);
      seg.position.y = len / 2;
      branches.push({ g, seed: brand() * 6 });
      const tip = new THREE.Group();
      tip.position.y = len;
      g.add(tip);
      if (depth === 0) { blossoms.push(tip); return g; }
      for (let c = 0; c < 2 + (depth > 1 ? 1 : 0); c++) {
        const child = grow(tip, len * (0.62 + brand() * 0.15), depth - 1, radius * 0.62);
        child.rotation.set((brand() - 0.5) * 1.3, brand() * Math.PI * 2, (brand() - 0.5) * 1.3 + (c - 1) * 0.5);
      }
      return g;
    }
    for (const sx of [-1, 1]) { const a = grow(skull, 5.5, 3, 0.55); a.position.set(sx * 1.2, 1.1, 0.8); a.rotation.set(-0.35, 0, sx * -0.55); }
    for (const [sx, z] of [[-1, -6], [1, -6], [-1, 3], [1, 3]]) { const a = grow(body, 4.5, 2, 0.5); a.position.set(sx * 3.5, 4.5, z); a.rotation.set(0.2, 0, sx * -0.5); }
    k.onUpdate((t) => {
      // Slow stalking gait in place: diagonal leg pairs swing, body rolls, antlers sway.
      for (const { hip, knee, phase } of legs) { hip.rotation.x = 0.16 * Math.sin(t * 0.55 + phase); knee.rotation.x = Math.max(0, 0.22 * Math.sin(t * 0.55 + phase + 1)); }
      body.position.y = SHOULDER + 0.35 * Math.sin(t * 1.1);
      body.rotation.z = 0.025 * Math.sin(t * 0.55);
      neck.rotation.x = 0.08 * Math.sin(t * 0.4);
      skull.rotation.y = 0.18 * Math.sin(t * 0.23);
      for (const b of branches) { if (b.baseZ === undefined) b.baseZ = b.g.rotation.z; b.g.rotation.z = b.baseZ + 0.04 * Math.sin(t * 0.9 + b.seed); }
      k.anatomy.updateMatrixWorld(true);
    });
    const tipPos = new THREE.Vector3();
    k.scatter({ count: blossoms.length * 3, geometry: new THREE.IcosahedronGeometry(1, 0), material: bloom, place: (i, t, p, q, s) => {
      const tip = blossoms[Math.floor(i / 3)];
      tip.getWorldPosition(tipPos);
      k.anatomy.worldToLocal(tipPos);
      p.copy(tipPos).add(v(Math.sin(i * 2.1) * 0.9, Math.cos(i * 1.3) * 0.6, Math.cos(i * 2.7) * 0.9));
      s.setScalar(0.55 + 0.25 * Math.sin(i * 1.7) + 0.06 * Math.sin(t * 2 + i));
    } });
    // Spores exhaled through the cracked joints.
    k.motes({ count: 240, color: 0xffb3dc, size: 0.55, opacity: 0.75, fn: (i, t, o) => {
      const f = (t * 0.07 + i * 0.0731) % 1, a = i * 2.4;
      o.set(Math.cos(a) * (3 + f * 14), SHOULDER + 3 + f * 22, -12 + (i % 24) + Math.sin(a + t * 0.3) * f * 8);
    } });
  });
}
