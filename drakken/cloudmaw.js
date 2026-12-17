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
    const horn = k.std(0xe9e3cf, { rough: 0.5, metal: 0.1 });
    const radius = (u) => 1.2 + 4.6 * Math.sin(Math.min(1, u * 1.1 + 0.12) * Math.PI) * (1 - 0.5 * u);
    const rand = rng(9009), jitter = Array.from({ length: SEGMENTS * 3 }, () => rand());
    const puff = new THREE.IcosahedronGeometry(1, 1);
    // Three interleaved billows per segment make the body read as boiling cloud.
    for (let layer = 0; layer < 3; layer++) {
      k.chain({ count: SEGMENTS, geometry: layer ? puff.clone() : puff, material: layer === 2 ? deep : mist, path: spine,
        offset: (u, t, i) => { const j = jitter[i * 3 + layer], a = layer * 2.1 + t * 0.6 + i; return v(Math.cos(a) * radius(u) * 0.45, Math.sin(a) * radius(u) * 0.4 + (layer === 2 ? -radius(u) * 0.3 : 0), j - 0.5); },
        scale: (u, t, i) => radius(u) * (0.75 + 0.35 * jitter[i * 3 + layer] + 0.08 * Math.sin(t * 1.3 + i + layer)) });
    }
    // Head: jaws with serrated teeth, swept horns, golden eyes.
    const head = new THREE.Group();
    head.scale.setScalar(1.7);
    k.anatomy.add(head);
    const upper = k.mesh(new THREE.BoxGeometry(4.2, 2.2, 8), mist, head);
    upper.position.set(0, 0.9, -4);
    const lower = k.mesh(new THREE.BoxGeometry(3.6, 1.1, 7), deep, head);
    lower.position.set(0, -1, -3.4);
    for (let i = 0; i < 9; i++) for (const sx of [-1, 1]) {
      const tooth = k.mesh(new THREE.ConeGeometry(0.22, 1.1, 4).rotateX(Math.PI), horn, upper);
      tooth.position.set(sx * 1.8, -1.4, -3.6 + i * 0.75);
    }
    for (const sx of [-1, 1]) {
      const h = k.mesh(new THREE.ConeGeometry(0.55, 7, 6), horn, head);
      h.position.set(sx * 1.7, 2.6, 2.2);
      h.rotation.set(1.15, 0, sx * -0.35);
      const eye = k.mesh(new THREE.SphereGeometry(0.42, 10, 8), k.glow(0xffd56a, 1), head);
      eye.position.set(sx * 2.05, 1.4, -5.2);
    }
    const tmp = new THREE.Vector3(), ahead = new THREE.Vector3(), look = new THREE.Vector3();
    k.onUpdate((t) => {
      spine(0, t, tmp); spine(0.04, t, ahead);
      head.position.copy(tmp);
      head.lookAt(look.copy(tmp).multiplyScalar(2).sub(ahead));
      head.rotateY(Math.PI);
      lower.rotation.x = 0.18 + 0.14 * Math.sin(t * 1.4);
    });
    // Serrated lightning running down the body, condensate and rain beneath.
    const a = new THREE.Vector3(), b = new THREE.Vector3(), brand = rng(99);
    k.bolts({ count: 5, segments: 8, width: 0.22, color: 0xffe08a, jitter: 1.6, period: 0.16, ends: (i, t, from, to) => {
      const u = brand() * 0.85;
      spine(u, t, a); spine(Math.min(1, u + 0.12), t, b);
      from.copy(a).add(v(0, radius(u) * 0.6, 0)); to.copy(b).add(v((brand() - 0.5) * 6, -radius(u) * 1.2, 0));
    } });
    k.motes({ count: 220, color: 0xbfdcf2, size: 0.55, opacity: 0.6, fn: (i, t, o) => {
      const u = (i * 0.0457) % 1, f = (t * 0.5 + i * 0.31) % 1;
      spine(u, t, o);
      o.x += Math.sin(i) * 3; o.y -= f * 10; o.z += Math.cos(i * 1.7) * 2;
    } });
  });
}
