// Cloudmaw (DRK-009): original procedural model for DRAXIS, 2026-12-17.
// Basis: owner-approved Starsilk plate 009 and dossier drk-cloudmaw — a serpent made of
// boiling mist and serrated lightning that reroutes storms and raises oceans.
import { THREE, residentModel, rng, v } from './kit.js';

const LENGTH = 52, SEGMENTS = 46;

function spine(u, t, out) {
  return out.set(Math.sin(u * 7 - t * 0.55) * 5 * (0.3 + u), 9 + Math.sin(u * 5 - t * 0.4) * 3.5 + (1 - u) * 4, (u - 0.5) * LENGTH);
}

export function createCloudmawModel() {
  return residentModel('Cloudmaw', (k) => {
    const mist = k.std(0xdde7ef, { rough: 1, metal: 0, emissive: 0x4f6c88, ei: 0.35, flat: true });
    const deep = k.std(0x8fa6bc, { rough: 1, metal: 0, emissive: 0x2d4560, ei: 0.3, flat: true });
    const toothMat = k.std(0xe9e3cf, { rough: 0.5, metal: 0.1 });
    const radius = (u) => 1.2 + 4.6 * Math.sin(Math.min(1, u * 1.1 + 0.12) * Math.PI) * (1 - 0.5 * u);
    const rand = rng(9009), jitter = Array.from({ length: SEGMENTS * 3 }, () => rand());
    const puff = new THREE.IcosahedronGeometry(1, 1);
    // Three interleaved billows per segment make the body read as boiling cloud.
    for (let layer = 0; layer < 3; layer++) {
      k.chain({ count: SEGMENTS, geometry: layer ? puff.clone() : puff, material: layer === 2 ? deep : mist, path: spine,
        offset: (u, t, i) => { const j = jitter[i * 3 + layer], a = layer * 2.1 + t * 0.6 + i; return v(Math.cos(a) * radius(u) * 0.45, Math.sin(a) * radius(u) * 0.4 + (layer === 2 ? -radius(u) * 0.3 : 0), j - 0.5); },
        scale: (u, t, i) => radius(u) * (0.75 + 0.35 * jitter[i * 3 + layer] + 0.08 * Math.sin(t * 1.3 + i + layer)) });
    }
    // Source B: "Its jaws glow gold with evaporated data. Its eyes are cyclones, and rain falls
    // constantly from the trail of its tail." No horns are described, so none are added.
    const goldJaw = k.std(0x8a6a20, { emissive: 0xffc94d, ei: 0.9, rough: 0.5, metal: 0.2, flat: true });
    const head = new THREE.Group();
    head.scale.setScalar(1.7);
    k.anatomy.add(head);
    const upper = k.mesh(new THREE.BoxGeometry(4.2, 2.2, 8), goldJaw, head);
    upper.position.set(0, 0.9, -4);
    const lower = k.mesh(new THREE.BoxGeometry(3.6, 1.1, 7), goldJaw, head);
    lower.position.set(0, -1, -3.4);
    for (let i = 0; i < 9; i++) for (const sx of [-1, 1]) {
      const tooth = k.mesh(new THREE.ConeGeometry(0.22, 1.1, 4).rotateX(Math.PI), toothMat, upper);
      tooth.position.set(sx * 1.8, -1.4, -3.6 + i * 0.75);
    }
    // Cyclone eyes: counter-rotating spiral arms around a calm centre.
    const cyclones = [];
    const swirl = k.glow(0xe8f4ff, 0.9);
    for (const sx of [-1, 1]) {
      const eye = new THREE.Group();
      eye.position.set(sx * 2.15, 1.4, -5.2);
      eye.rotation.y = sx * Math.PI / 2;
      head.add(eye);
      for (let arm = 0; arm < 3; arm++) {
        const spiral = k.mesh(new THREE.TorusGeometry(0.35 + arm * 0.22, 0.06, 4, 20, Math.PI * 1.2), swirl, eye);
        spiral.rotation.z = arm * 2.1;
      }
      k.mesh(new THREE.CircleGeometry(0.18, 12), k.glow(0x2a3c5a, 1), eye);
      cyclones.push({ eye, sx });
    }
    const tmp = new THREE.Vector3(), ahead = new THREE.Vector3(), look = new THREE.Vector3();
    k.onUpdate((t) => {
      spine(0, t, tmp); spine(0.04, t, ahead);
      head.position.copy(tmp);
      head.lookAt(look.copy(tmp).multiplyScalar(2).sub(ahead));
      head.rotateY(Math.PI);
      lower.rotation.x = 0.18 + 0.14 * Math.sin(t * 1.4);
      for (const { eye, sx } of cyclones) eye.rotation.z = -sx * t * 2.4;
    });
    // Serrated lightning running down the body, condensate and rain beneath.
    const a = new THREE.Vector3(), b = new THREE.Vector3(), brand = rng(99);
    k.bolts({ count: 5, segments: 8, width: 0.22, color: 0xffe08a, jitter: 1.6, period: 0.16, ends: (i, t, from, to) => {
      const u = brand() * 0.85;
      spine(u, t, a); spine(Math.min(1, u + 0.12), t, b);
      from.copy(a).add(v(0, radius(u) * 0.6, 0)); to.copy(b).add(v((brand() - 0.5) * 6, -radius(u) * 1.2, 0));
    } });
    // Rain falls from the trail of the tail.
    k.motes({ count: 220, color: 0xbfdcf2, size: 0.55, opacity: 0.6, fn: (i, t, o) => {
      const u = 0.6 + ((i * 0.0457) % 1) * 0.4, f = (t * 0.5 + i * 0.31) % 1;
      spine(u, t, o);
      o.x += Math.sin(i) * 3; o.y -= f * 14; o.z += Math.cos(i * 1.7) * 2;
    } });
  });
}
