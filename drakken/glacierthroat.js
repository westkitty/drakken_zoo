// Glacierthroat (DRK-026): original procedural model for DRAXIS, 2026-12-17.
// Basis: owner-approved Starsilk plate 026 and dossier drk-glacierthroat — a vast pale drakken
// of translucent blue cartilage and white pressure-sails, with a throat that glows like trapped winter light.
import { THREE, residentModel, v, FORWARD } from './kit.js';

const BODY = 30;

function spine(u, t, out) {
  // Hovering body; long neck lifts the head forward and up, tail trails down.
  const neck = Math.max(0, 0.35 - u) / 0.35;
  return out.set(Math.sin(u * 5 - t * 0.35) * 1.2 * u, 16 + neck * neck * 8 - u * 5 + Math.sin(t * 0.5) * 0.8, (u - 0.4) * BODY - neck * 4);
}

export function createGlacierthroatModel() {
  return residentModel('Glacierthroat', (k) => {
    // Opaque with a cold inner glow: overlapping transparent segments read as stacked beads.
    const cartilage = k.std(0xcbe9f7, { rough: 0.3, metal: 0.05, emissive: 0x5aa6d6, ei: 0.55 });
    const bone = k.std(0xf2f6f8, { rough: 0.45, metal: 0.05, emissive: 0x6a8fa8, ei: 0.15 });
    const sail = k.std(0xf4fbff, { opacity: 0.55, rough: 0.6, side: THREE.DoubleSide, emissive: 0x9fc9e6, ei: 0.3 });
    const throatGlow = k.glow(0xcff6ff, 0.9);
    const radius = (u) => 0.8 + 2.6 * Math.sin(Math.min(1, u * 1.05 + 0.06) * Math.PI) * (1 - 0.45 * u);
    k.chain({ count: 64, geometry: new THREE.SphereGeometry(1, 16, 10), material: cartilage, path: spine, scale: (u) => v(radius(u), radius(u) * 0.9, BODY / 64 * 2.4) });
    k.chain({ count: 24, geometry: new THREE.ConeGeometry(0.3, 1.6, 4).translate(0, 0.8, 0), material: bone, path: (u, t, o) => spine(0.1 + u * 0.85, t, o),
      offset: (u) => v(0, radius(0.1 + u * 0.85) * 0.85, 0), scale: (u) => 0.8 + radius(0.1 + u * 0.85) * 0.4 });
    // Glowing throat: light rings pulsing down the underside of the neck.
    k.chain({ count: 10, geometry: new THREE.SphereGeometry(1, 10, 6), material: throatGlow, path: (u, t, o) => spine(u * 0.35, t, o),
      offset: (u) => v(0, -radius(u * 0.35) * 0.45, 0), scale: (u, t, i) => radius(u * 0.35) * (0.5 + 0.18 * Math.sin(t * 2.5 - i * 0.7)) });
    // Head.
    const head = new THREE.Group();
    k.anatomy.add(head);
    const skull = k.mesh(new THREE.ConeGeometry(1.7, 6, 7).rotateX(-Math.PI / 2), bone, head);
    skull.position.z = -3;
    skull.scale.set(1, 0.7, 1);
    const jaw = k.mesh(new THREE.ConeGeometry(1.2, 4.6, 6).rotateX(-Math.PI / 2), cartilage, head);
    jaw.position.set(0, -1, -2.3);
    const mouthLight = k.mesh(new THREE.SphereGeometry(0.9, 10, 8), throatGlow, head);
    mouthLight.position.set(0, -0.5, -2.5);
    // Source B describes no horns or crests on the head, so none are added.
    // Pressure-sail wings: fanned cartilage spars with translucent membranes.
    const wings = [];
    const SPARS = 7;
    for (const side of [-1, 1]) {
      const root = new THREE.Group();
      k.anatomy.add(root);
      const spars = [];
      for (let s = 0; s < SPARS; s++) {
        const len = 16 + Math.sin((s / (SPARS - 1)) * Math.PI) * 9;
        const pivot = new THREE.Group();
        const a = -0.15 + (s / (SPARS - 1)) * 1.9;
        pivot.rotation.z = -side * (Math.PI / 2 - a);
        pivot.rotation.y = side * (-0.35 + s * 0.12);
        root.add(pivot);
        const spar = k.mesh(new THREE.CylinderGeometry(0.16, 0.42, len, 5).translate(0, len / 2, 0), bone, pivot);
        spars.push({ pivot, len });
        spar.userData.len = len;
      }
      // Membranes between neighbouring spars, rebuilt as a fan of triangles each frame.
      const positions = new Float32Array((SPARS - 1) * 9);
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const membrane = k.mesh(geometry, sail, root);
      membrane.renderOrder = 1;
      wings.push({ root, spars, positions, geometry, side });
    }
    const tmp = new THREE.Vector3(), ahead = new THREE.Vector3(), look = new THREE.Vector3(), tip = new THREE.Vector3(), tipB = new THREE.Vector3();
    k.onUpdate((t) => {
      spine(0, t, tmp); spine(0.03, t, ahead);
      head.position.copy(tmp);
      head.lookAt(look.copy(tmp).multiplyScalar(2).sub(ahead));
      head.rotateY(Math.PI);
      jaw.rotation.x = 0.25 + 0.1 * Math.sin(t * 0.9);
      spine(0.3, t, tmp);
      for (const w of wings) {
        w.root.position.copy(tmp).add(v(w.side * 2.2, 1.5, 0));
        w.root.rotation.z = w.side * 0.22 * Math.sin(t * 0.55);
        w.root.updateMatrixWorld(true);
        for (let s = 0; s < SPARS - 1; s++) {
          const a = w.spars[s], b = w.spars[s + 1];
          tip.set(0, a.len, 0).applyEuler(a.pivot.rotation);
          tipB.set(0, b.len, 0).applyEuler(b.pivot.rotation);
          w.positions.set([0, 0, 0, tip.x, tip.y, tip.z, tipB.x, tipB.y, tipB.z], s * 9);
        }
        w.geometry.attributes.position.needsUpdate = true;
        w.geometry.computeVertexNormals();
      }
    });
    // Source B: "Its breath emerges as glittering slush-code that freezes in layered recursive sheets."
    // Each breath lays down a stack of thin sheets, each a smaller, turned copy of the one before,
    // that hang in front of the jaw and thaw away before the next breath.
    const sheetMat = k.std(0xe6f7ff, { opacity: 0.5, rough: 0.2, emissive: 0x9fdcff, ei: 0.6, side: THREE.DoubleSide });
    const SHEETS = 7, breathAt = new THREE.Vector3(), breathAhead = new THREE.Vector3(), breathDir = new THREE.Vector3(), turnQ = new THREE.Quaternion();
    k.scatter({ count: SHEETS, geometry: new THREE.PlaneGeometry(1, 1), material: sheetMat, parent: k.effects, place: (i, t, p, q, s) => {
      const cycle = (t * 0.18) % 1, laid = cycle * (SHEETS + 3) - i, grown = Math.max(0, Math.min(1, laid));
      const thaw = cycle > 0.85 ? (1 - cycle) / 0.15 : 1;
      spine(0, t, breathAt); spine(0.03, t, breathAhead);
      breathDir.copy(breathAt).sub(breathAhead).normalize();
      p.copy(breathAt).addScaledVector(breathDir, 6 + i * 1.6);
      p.y -= 0.6 * i;
      q.setFromUnitVectors(FORWARD, breathDir);
      q.multiply(turnQ.setFromAxisAngle(FORWARD, i * 0.45));
      const size = 6 * Math.pow(0.82, i) * grown * thaw + 0.001;
      s.set(size, size, 1);
    } });
    k.motes({ count: 140, color: 0xf2fbff, size: 0.4, opacity: 0.9, fn: (i, t, o) => {
      const f = (t * 0.4 + i * 0.0731) % 1;
      spine(0, t, o);
      breathDir.copy(o).sub(spine(0.03, t, breathAhead)).normalize();
      o.addScaledVector(breathDir, 4 + f * 12);
      o.x += Math.sin(i * 1.7) * f * 3; o.y += Math.cos(i * 2.9) * f * 2 - f * 2;
    } });
    k.motes({ count: 120, color: 0xffffff, size: 0.35, opacity: 0.6, fn: (i, t, o) => {
      const a = i * 2.39 + t * 0.05;
      o.set(Math.cos(a) * (10 + (i % 9) * 2.5), 6 + ((i * 3.7 + t) % 24), Math.sin(a) * (14 + (i % 5) * 3));
    } });
  });
}
