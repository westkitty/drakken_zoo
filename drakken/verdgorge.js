// Verdgorge (DRK-015): original procedural model for DRAXIS, 2026-12-17.
// Basis: Source B (integrated compendium) folio, owner-approved Starsilk plate 015 and dossier
// drk-verdgorge — a towering quadruped, part-root and part-ribcage, with barklike armour exhaling
// spores through cracked joints and satellite-dish antlers ringed in barcode vines.
import { THREE, residentModel, rng, UP } from './kit.js';

const SHOULDER = 17;

export function createVerdgorgeModel() {
  return residentModel('Verdgorge', (k) => {
    const bark = k.std(0x5a4330, { rough: 0.95, metal: 0, flat: true });
    const rootMat = k.std(0x47352a, { rough: 1, metal: 0, flat: true });
    const moss = k.std(0x4d7a33, { rough: 1, metal: 0, flat: true, emissive: 0x16300c, ei: 0.4 });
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
    // Neck and skull. Source B describes no eyes, so none are added.
    const neck = new THREE.Group();
    neck.position.set(0, 2.5, -12);
    body.add(neck);
    k.chain({ count: 7, geometry: new THREE.DodecahedronGeometry(1.2, 0), material: bark, parent: neck, path: (u, t, o) => o.set(0, (1 - u) * 7, -(1 - u) * 6), scale: (u) => 1 + u * 0.6 });
    const skull = new THREE.Group();
    skull.position.set(0, 7.5, -7);
    neck.add(skull);
    k.mesh(new THREE.ConeGeometry(2.1, 6.5, 6).rotateX(-Math.PI / 2), bark, skull).scale.set(1, 0.8, 1);
    // Source B: "Its antlers arc like satellite dishes, ringed in barcode vines that pulse visibly
    // in photosynthetic cycles." Each antler is an arched bark arm carrying a shallow dish.
    const vine = k.std(0x1d3a12, { emissive: 0x9cff5a, ei: 1, rough: 0.7 });
    const dishBark = k.std(0x5a4330, { rough: 0.95, metal: 0, flat: true, side: THREE.DoubleSide });
    const dishes = [];
    const vrand = rng(1550);
    for (const sx of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(sx * 1.3, 1.2, 0.6);
      arm.rotation.set(-0.25, 0, sx * -0.15);
      skull.add(arm);
      // Quarter-circle arm from the skull outward and up; it ends where the dish sits.
      const arc = k.mesh(new THREE.TorusGeometry(4.5, 0.45, 6, 12, Math.PI * 0.5), bark, arm);
      arc.position.x = sx * 4.5;
      arc.rotation.y = sx > 0 ? Math.PI : 0;
      const dish = new THREE.Group();
      dish.position.set(sx * 4.5, 4.5, 0);
      arm.add(dish);
      const bowl = k.mesh(new THREE.SphereGeometry(7, 20, 6, 0, Math.PI * 2, 0, 0.62), dishBark, dish);
      bowl.position.y = -6;
      // Barcode vines: concentric rings broken into bars of irregular length. One instanced mesh per dish
      // (each bar is a short box laid tangentially on its ring), so a dish costs one draw call.
      const bars = [];
      for (let ring = 0; ring < 4; ring++) {
        const r = 1.4 + ring * 1.0, y = -6 + Math.sqrt(49 - r * r) + 0.15;
        let a = 0;
        while (a < Math.PI * 2 - 0.2) {
          const len = 0.15 + vrand() * 0.7;
          bars.push({ a: a + len / 2, r, y, len: r * len, thick: 0.18 + (ring % 2) * 0.08 });
          a += len + 0.08 + vrand() * 0.25;
        }
      }
      k.scatter({ count: bars.length, geometry: new THREE.BoxGeometry(1, 1, 1), material: vine, parent: dish, place: (i, t, p, q, s) => {
        const b = bars[i];
        p.set(Math.cos(b.a) * b.r, b.y, Math.sin(b.a) * b.r);
        q.setFromAxisAngle(UP, -b.a);
        s.set(b.thick, b.thick, b.len);
      } });
      k.mesh(new THREE.CylinderGeometry(0.25, 0.4, 3, 6), bark, dish).position.y = 1.3;
      dishes.push({ dish, sx });
    }
    k.onUpdate((t) => {
      // Slow stalking gait in place: diagonal leg pairs swing, body rolls, dishes track slowly.
      for (const { hip, knee, phase } of legs) { hip.rotation.x = 0.16 * Math.sin(t * 0.55 + phase); knee.rotation.x = Math.max(0, 0.22 * Math.sin(t * 0.55 + phase + 1)); }
      body.position.y = SHOULDER + 0.35 * Math.sin(t * 1.1);
      body.rotation.z = 0.025 * Math.sin(t * 0.55);
      neck.rotation.x = 0.08 * Math.sin(t * 0.4);
      skull.rotation.y = 0.18 * Math.sin(t * 0.23);
      for (const { dish, sx } of dishes) { dish.rotation.x = -0.3 + 0.12 * Math.sin(t * 0.17); dish.rotation.z = sx * (0.35 + 0.1 * Math.sin(t * 0.21 + sx)); }
      // Photosynthetic cycle: the vine rings brighten and fade on a slow period.
      vine.emissiveIntensity = 0.45 + 0.9 * (0.5 + 0.5 * Math.sin(t * 0.6));
    });
    // Spores exhaled through the cracked joints.
    k.motes({ count: 240, color: 0xffb3dc, size: 0.55, opacity: 0.75, fn: (i, t, o) => {
      const f = (t * 0.07 + i * 0.0731) % 1, a = i * 2.4;
      o.set(Math.cos(a) * (3 + f * 14), SHOULDER + 3 + f * 22, -12 + (i % 24) + Math.sin(a + t * 0.3) * f * 8);
    } });
  });
}
