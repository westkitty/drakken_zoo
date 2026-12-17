// Shared procedural toolkit for the original DRAXIS resident models.
// Models are authored in metres. Every geometry, material and texture created
// through the kit is owned by it and released by dispose().
import * as THREE from '../vendor/three.module.js';

const Z = new THREE.Vector3(0, 0, 1);
const _p = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _s = new THREE.Vector3(), _o = new THREE.Vector3();
const _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _m = new THREE.Matrix4();

export { THREE };

// Reusable scratch vectors for chain/scatter callbacks: their results are copied immediately.
const _v = new THREE.Vector3();
export const v = (x, y, z) => _v.set(x, y, z);
export const UP = new THREE.Vector3(0, 1, 0), FORWARD = new THREE.Vector3(0, 0, 1);

// Deterministic pseudo-random source so every visit shows the same anatomy.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function softDot() {
  const size = 32, data = new Uint8Array(size * size * 4), half = (size - 1) / 2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const r = Math.min(1, Math.hypot((x - half) / half, (y - half) / half));
    const i = (y * size + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = 255;
    data[i + 3] = Math.round(255 * Math.pow(Math.max(0, 1 - r), 1.8));
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.needsUpdate = true;
  return tex;
}

export function createKit(root) {
  const owned = new Set();
  const own = (x) => (owned.add(x), x);
  const anatomy = new THREE.Group(), effects = new THREE.Group();
  anatomy.name = 'anatomy';
  effects.name = 'effects';
  root.add(anatomy, effects);
  const updaters = [];
  let dot = null;

  const kit = {
    anatomy, effects, own,
    std(color, o = {}) {
      const transparent = o.opacity !== undefined && o.opacity < 1;
      return own(new THREE.MeshStandardMaterial({
        color, roughness: o.rough ?? 0.6, metalness: o.metal ?? 0.15,
        emissive: o.emissive ?? 0x000000, emissiveIntensity: o.ei ?? 1,
        transparent, opacity: o.opacity ?? 1, depthWrite: !transparent,
        side: o.side ?? THREE.FrontSide, flatShading: !!o.flat
      }));
    },
    glow(color, opacity = 0.85) {
      return own(new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    },
    geo: (g) => own(g),
    mesh(geometry, material, parent = anatomy) {
      const m = new THREE.Mesh(own(geometry), material);
      parent.add(m);
      return m;
    },
    // A run of instanced segments laid along path(u, t, out) for u in [0, 1]
    // (0 = head). Each segment's local +Z points toward the head.
    chain({ count, geometry, material, path, scale, roll, offset, parent = anatomy }) {
      const im = new THREE.InstancedMesh(own(geometry), material, count);
      im.frustumCulled = false;
      parent.add(im);
      const du = 0.5 / Math.max(1, count);
      const update = (t) => {
        for (let i = 0; i < count; i++) {
          const u = count === 1 ? 0 : i / (count - 1);
          path(u, t, _p);
          path(Math.max(0, u - du), t, _a);
          path(Math.min(1, u + du), t, _b);
          _a.sub(_b);
          if (_a.lengthSq() < 1e-10) _a.set(0, 0, 1);
          _q.setFromUnitVectors(Z, _a.normalize());
          if (roll) { _r.setFromAxisAngle(Z, roll(u, t, i)); _q.multiply(_r); }
          if (offset) { _o.copy(offset(u, t, i)).applyQuaternion(_q); _p.add(_o); }
          const sc = scale ? scale(u, t, i) : 1;
          if (typeof sc === 'number') _s.setScalar(sc); else _s.copy(sc);
          _m.compose(_p, _q, _s);
          im.setMatrixAt(i, _m);
        }
        im.instanceMatrix.needsUpdate = true;
      };
      updaters.push(update);
      return im;
    },
    // Free-placed instances: place(i, t, position, quaternion, scale) fills the outputs.
    scatter({ count, geometry, material, place, parent = anatomy }) {
      const im = new THREE.InstancedMesh(own(geometry), material, count);
      im.frustumCulled = false;
      parent.add(im);
      const pos = new THREE.Vector3(), quat = new THREE.Quaternion(), scl = new THREE.Vector3();
      const update = (t) => {
        for (let i = 0; i < count; i++) {
          pos.set(0, 0, 0); quat.identity(); scl.set(1, 1, 1);
          place(i, t, pos, quat, scl);
          _m.compose(pos, quat, scl);
          im.setMatrixAt(i, _m);
        }
        im.instanceMatrix.needsUpdate = true;
      };
      updaters.push(update);
      return im;
    },
    // Additive point particles; fn(i, t, out) positions particle i.
    motes({ count, color, size = 0.6, opacity = 0.8, fn, parent = effects }) {
      if (!dot) dot = own(softDot());
      const positions = new Float32Array(count * 3);
      const geometry = own(new THREE.BufferGeometry());
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const material = own(new THREE.PointsMaterial({ color, size, map: dot, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
      const points = new THREE.Points(geometry, material);
      points.frustumCulled = false;
      parent.add(points);
      const update = (t) => {
        for (let i = 0; i < count; i++) { fn(i, t, _p); positions[i * 3] = _p.x; positions[i * 3 + 1] = _p.y; positions[i * 3 + 2] = _p.z; }
        geometry.attributes.position.needsUpdate = true;
      };
      updaters.push(update);
      return points;
    },
    // Jagged lightning made of thin instanced boxes. ends(i, t, from, to) sets each bolt.
    bolts({ count, segments = 7, width = 0.25, color, jitter = 2, period = 0.14, ends, parent = effects, seed = 7 }) {
      const im = new THREE.InstancedMesh(own(new THREE.BoxGeometry(1, 1, 1)), kit.glow(color, 0.95), count * segments);
      im.frustumCulled = false;
      parent.add(im);
      const rand = rng(seed), pts = [], from = new THREE.Vector3(), to = new THREE.Vector3();
      for (let k = 0; k <= segments; k++) pts.push(new THREE.Vector3());
      let lastStep = -1;
      const update = (t) => {
        const step = Math.floor(t / period);
        if (step === lastStep) return;
        lastStep = step;
        for (let b = 0; b < count; b++) {
          ends(b, t, from, to);
          for (let k = 0; k <= segments; k++) {
            pts[k].lerpVectors(from, to, k / segments);
            if (k > 0 && k < segments) pts[k].add(_o.set(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(jitter * 2));
          }
          const flicker = rand() > 0.25 ? 1 : 0;
          for (let k = 0; k < segments; k++) {
            _a.copy(pts[k + 1]).sub(pts[k]);
            const len = _a.length() || 0.001;
            _q.setFromUnitVectors(Z, _a.multiplyScalar(1 / len));
            _p.copy(pts[k]).add(pts[k + 1]).multiplyScalar(0.5);
            _s.set(width * flicker, width * flicker, len * flicker);
            _m.compose(_p, _q, _s);
            im.setMatrixAt(b * segments + k, _m);
          }
        }
        im.instanceMatrix.needsUpdate = true;
      };
      updaters.push(update);
      return im;
    },
    onUpdate(fn) { updaters.push(fn); },
    update(t, state) {
      effects.visible = state?.effectsEnabled !== false;
      for (const fn of updaters) fn(t, state);
    },
    dispose() {
      root.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
      for (const o of owned) o.dispose();
      owned.clear();
    }
  };
  return kit;
}

// Standard factory wrapper shared by every original resident.
export function residentModel(name, build) {
  const root = new THREE.Group();
  root.name = name;
  const kit = createKit(root);
  build(kit, root);
  kit.update(0, { effectsEnabled: true });
  return {
    root,
    anatomyGroup: kit.anatomy,
    effectsGroup: kit.effects,
    update(dt, state) { kit.update(state?.elapsed ?? 0, state); },
    dispose: () => kit.dispose()
  };
}
