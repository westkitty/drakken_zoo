// Gridsaint (DRK-038): original procedural model for DRAXIS, 2026-12-17.
// Basis: Source B (integrated compendium) folio — "A tall, cruciform Drakken suspended on filaments of
// blue-white current. Glass insulators orbit its spine like halos, and every movement leaves behind
// flickering diagrams of a planetary grid in revision." Its capabilities include selectively
// illuminating or blacking out sectors; here that acts only on the isolated model test city.
//
// Local frame: the spine is vertical (+y), the cross-arm spans z, and +x faces the public gallery.
// The habitat passes in the test network (links, lit districts), district and anchor positions in this
// frame, and the visitor's position, so the creature responds to the real laboratory state.
import { THREE, residentModel, rng, v, FORWARD } from './kit.js';

const HEIGHT = 74, ARM_Y = 54, ARM_SPAN = 64, DISTRICTS = 12;

export function createGridsaintCruciformModel() {
  let api;
  const model = residentModel('Gridsaint', (k) => {
    const porcelain = k.std(0xe9edf0, { metal: 0.25, rough: 0.32 });
    const steel = k.std(0x364350, { metal: 0.8, rough: 0.35 });
    const current = k.std(0x0d2233, { emissive: 0xa8ecff, ei: 1.4, rough: 0.4 });
    const glass = k.std(0x9fe2f0, { opacity: 0.62, rough: 0.08, metal: 0.1, emissive: 0x3aa7c8, ei: 0.5 });
    const net = { links: [], lit: Array(DISTRICTS).fill(false), targets: [], anchors: [], visitor: null, linkAge: new Map() };
    const pose = { lean: new THREE.Vector3(), lift: 0, power: 1, acknowledge: 0 };

    // Spine: u = 0 at the crown, 1 at the lowest vertebra. The whole body leans gently toward the visitor.
    const spine = (u, t, o) => o.set(Math.sin(t * 0.21 + u * 2.2) * 0.7 + pose.lean.x * (1 - u), HEIGHT * (1 - u), Math.sin(t * 0.17 + u * 1.7) * 0.5 + pose.lean.z * (1 - u));
    const spineR = (u) => 1.2 + 1.9 * Math.sin(Math.min(1, 0.15 + u * 0.95) * Math.PI) * (1 - 0.45 * u);
    k.chain({ count: 34, geometry: new THREE.CylinderGeometry(1, 0.86, 1, 8).rotateX(Math.PI / 2), material: porcelain, path: spine, scale: (u) => v(spineR(u), spineR(u), HEIGHT / 34 * 0.82) });
    k.chain({ count: 34, geometry: new THREE.CylinderGeometry(1, 1, 1, 8).rotateX(Math.PI / 2), material: steel, path: spine, offset: () => v(0, 0, HEIGHT / 68), scale: (u) => v(spineR(u) * 1.12, spineR(u) * 1.12, 0.3) });
    // Current veins down both faces of the spine.
    for (const side of [-1, 1]) {
      k.chain({ count: 34, geometry: new THREE.BoxGeometry(0.3, 0.5, 1), material: current, path: spine, offset: (u) => v(side * spineR(u) * 0.98, 0, 0), scale: () => v(1, 1, HEIGHT / 34 * 0.9) });
    }
    // Crown: a tapered finial with swept porcelain vanes; Source B describes no face, so none is added.
    const crown = new THREE.Group();
    k.anatomy.add(crown);
    k.mesh(new THREE.ConeGeometry(1.4, 9, 8), porcelain, crown).position.y = 4.5;
    for (let i = 0; i < 4; i++) {
      const vane = k.mesh(new THREE.BoxGeometry(0.25, 6, 2.2), porcelain, crown);
      const a = i * Math.PI / 2 + Math.PI / 4;
      vane.position.set(Math.cos(a) * 1.6, 2.5, Math.sin(a) * 1.6);
      vane.rotation.set(Math.sin(a) * 0.35, -a, -Math.cos(a) * 0.35);
    }
    // Cross-arm along z, drooping slightly; lifts when it conducts.
    const armU = 1 - ARM_Y / HEIGHT;
    const arm = (u, t, o) => {
      const z = (u - 0.5) * ARM_SPAN, reach = Math.abs(z) / (ARM_SPAN / 2);
      spine(armU, t, o);
      return o.set(o.x, o.y - reach * reach * (4 - pose.lift * 6), o.z + z);
    };
    const armR = (u) => 0.7 + 1.3 * Math.pow(Math.sin(u * Math.PI), 0.6);
    k.chain({ count: 30, geometry: new THREE.CylinderGeometry(1, 0.86, 1, 8).rotateX(Math.PI / 2), material: porcelain, path: arm, scale: (u) => v(armR(u), armR(u), ARM_SPAN / 30 * 0.8) });
    k.chain({ count: 30, geometry: new THREE.BoxGeometry(0.3, 0.5, 1), material: current, path: arm, offset: (u) => v(armR(u) * 0.98, 0, 0), scale: () => v(1, 1, ARM_SPAN / 30 * 0.9) });
    // Arm terminals: hanging insulator strings at each end.
    const terminals = [];
    for (const end of [0, 1]) {
      const g = new THREE.Group();
      k.anatomy.add(g);
      for (let d = 0; d < 6; d++) { const disc = k.mesh(new THREE.CylinderGeometry(1.1 - d * 0.06, 1.1 - d * 0.06, 0.32, 14), glass, g); disc.position.y = -1 - d * 0.9; }
      k.mesh(new THREE.ConeGeometry(0.5, 2.5, 6).rotateX(Math.PI), steel, g).position.y = -6.9;
      terminals.push({ g, end });
    }

    // Glass insulator halos orbiting the spine.
    const HALOS = [{ u: 0.12, r: 6.5, n: 10, s: 0.35 }, { u: 0.36, r: 8.5, n: 12, s: -0.22 }, { u: 0.58, r: 7.5, n: 11, s: 0.28 }, { u: 0.8, r: 5.5, n: 9, s: -0.4 }];
    const halo = [];
    HALOS.forEach((h, hi) => { for (let j = 0; j < h.n; j++) for (let d = 0; d < 4; d++) halo.push({ hi, j, d }); });
    const haloAngle = HALOS.map(() => 0), hc = new THREE.Vector3(), tilt = new THREE.Quaternion(), axisX = new THREE.Vector3(1, 0, 0);
    k.scatter({ count: halo.length, geometry: new THREE.CylinderGeometry(0.75, 0.75, 0.22, 14), material: glass, place: (i, t, p, q, s) => {
      const { hi, j, d } = halo[i], h = HALOS[hi], a = haloAngle[hi] + (j / h.n) * Math.PI * 2;
      spine(h.u, t, hc);
      p.set(hc.x + Math.cos(a) * h.r, hc.y + d * 0.42 - 0.6 + Math.sin(a * 2 + t) * 0.3, hc.z + Math.sin(a) * h.r);
      q.copy(tilt.setFromAxisAngle(axisX, 0.08 * Math.sin(t * 0.3 + hi)));
      s.set(1 - d * 0.08, 1, 1 - d * 0.08);
    } });

    // Flickering diagram of the test grid in revision, hung in the body's plane behind the spine.
    // Nodes are the twelve districts; edges are the actual current links of the laboratory network.
    const diagram = (i, o) => { const c = net.targets[i]; return c ? o.set(-7, 22 + (c.z + 30) * 0.62, c.x * 0.9) : o.set(-7, 22, 0); };
    const nodeMat = k.glow(0xbff4ff, 0.95), edgeMat = k.glow(0x7fd8ff, 0.75), na = new THREE.Vector3(), nb = new THREE.Vector3();
    k.scatter({ count: DISTRICTS, geometry: new THREE.OctahedronGeometry(0.9), material: nodeMat, parent: k.effects, place: (i, t, p, q, s) => {
      diagram(i, p); s.setScalar(net.lit[i] ? 1.2 + 0.2 * Math.sin(t * 4 + i) : 0.45);
    } });
    const MAX_EDGES = 24;
    k.scatter({ count: MAX_EDGES, geometry: new THREE.BoxGeometry(1, 1, 1), material: edgeMat, parent: k.effects, place: (i, t, p, q, s) => {
      const link = net.links[i];
      if (!link) { s.setScalar(0.001); return; }
      const key = link[0] + '-' + link[1], born = net.linkAge.get(key) ?? 0, grow = Math.min(1, (t - born) / 1.5);
      diagram(link[0], na); diagram(link[1], nb);
      nb.lerpVectors(na, nb, grow);
      p.copy(na).add(nb).multiplyScalar(0.5);
      nb.sub(na);
      const len = nb.length() || 0.001, flick = Math.sin(t * 23 + i * 7) > -0.85 ? 1 : 0.2;
      q.setFromUnitVectors(FORWARD, nb.normalize());
      s.set(0.16 * flick, 0.16 * flick, len);
    } });

    // Filaments of blue-white current from the body down to the grid anchors that hold it aloft.
    const attach = [0.97, 0.75, 0.5].map((u) => ({ u })), fa = new THREE.Vector3();
    k.bolts({ count: 7, segments: 10, width: 0.2, color: 0xd8f6ff, jitter: 0.7, period: 0.09, seed: 3801, ends: (i, t, from, to) => {
      const anchor = net.anchors[i % Math.max(1, net.anchors.length)];
      if (i < 2) { arm(i, t, fa); from.copy(fa); from.y -= 7; } else spine(attach[i % 3].u, t, from);
      if (anchor) to.copy(anchor); else to.set(from.x, 0, from.z);
    } });

    // Discharge arcs into each district as it is (re)energised: the city's light now passes through it.
    const ARC_SEG = 8, arcs = Array.from({ length: DISTRICTS }, () => ({ until: -1, pts: Array.from({ length: ARC_SEG + 1 }, () => new THREE.Vector3()) }));
    const arand = rng(3802), arcFrom = new THREE.Vector3(), seg = new THREE.Vector3();
    let arcsFired = 0, lastT = 0;
    const fire = (i, t) => {
      const target = net.targets[i];
      if (!target) return;
      arm(target.z < 0 ? 0.05 : 0.95, t, arcFrom); arcFrom.y -= 7;
      const pts = arcs[i].pts;
      for (let s2 = 0; s2 <= ARC_SEG; s2++) {
        pts[s2].lerpVectors(arcFrom, target, s2 / ARC_SEG);
        if (s2 > 0 && s2 < ARC_SEG) pts[s2].add(seg.set(arand() - 0.5, arand() - 0.5, arand() - 0.5).multiplyScalar(3.2));
      }
      arcs[i].until = t + 0.9;
      arcsFired++;
    };
    k.scatter({ count: DISTRICTS * ARC_SEG, geometry: new THREE.BoxGeometry(1, 1, 1), material: k.glow(0xe6fbff, 1), parent: k.effects, place: (i, t, p, q, s) => {
      const arc = arcs[Math.floor(i / ARC_SEG)], j = i % ARC_SEG;
      if (t > arc.until) { s.setScalar(0.001); return; }
      const a = arc.pts[j], b = arc.pts[j + 1];
      p.copy(a).add(b).multiplyScalar(0.5);
      seg.copy(b).sub(a);
      const len = seg.length() || 0.001, w = 0.35 * (0.5 + 0.5 * Math.sin(t * 40 + i));
      q.setFromUnitVectors(FORWARD, seg.normalize());
      s.set(w, w, len);
    } });

    const top = new THREE.Vector3(), ahead = new THREE.Vector3(), look = new THREE.Vector3(), towardVisitor = new THREE.Vector3();
    k.onUpdate((t) => {
      const dt = Math.max(0, Math.min(0.1, t - lastT)); lastT = t;
      const litCount = net.lit.filter(Boolean).length;
      // Power follows the city: a dark city leaves Gridsaint dim and its halos nearly still.
      pose.power += ((0.25 + 0.75 * litCount / DISTRICTS) - pose.power) * Math.min(1, dt * 2);
      const conducting = arcs.some((a) => t <= a.until) ? 1 : 0;
      pose.lift += (conducting - pose.lift) * Math.min(1, dt * 1.5);
      // Acknowledgment: when a visitor is close, the body inclines toward them and the halos slow.
      let near = 0;
      if (net.visitor) {
        towardVisitor.copy(net.visitor); towardVisitor.y = 0;
        const d = net.visitor.distanceTo(top.set(0, HEIGHT * 0.5, 0));
        near = Math.max(0, Math.min(1, (70 - d) / 40));
        towardVisitor.normalize().multiplyScalar(4 * near);
      } else towardVisitor.set(0, 0, 0);
      pose.acknowledge += (near - pose.acknowledge) * Math.min(1, dt);
      pose.lean.lerp(towardVisitor, Math.min(1, dt * 0.6));
      HALOS.forEach((h, hi) => { haloAngle[hi] += dt * h.s * (0.15 + 0.85 * pose.power) * (1 - 0.6 * pose.acknowledge); });
      current.emissiveIntensity = 0.35 + 1.4 * pose.power + 0.8 * conducting;
      glass.emissiveIntensity = 0.2 + 0.6 * pose.power;
      spine(0, t, top); spine(0.03, t, ahead);
      crown.position.copy(top);
      crown.lookAt(look.copy(top).multiplyScalar(2).sub(ahead));
      crown.rotateX(-Math.PI / 2);
      for (const { g, end } of terminals) { arm(end, t, g.position); g.rotation.z = Math.sin(t * 0.5 + end) * 0.05; }
    });

    api = {
      // Called whenever the laboratory network changes. Newly lit districts receive a discharge arc.
      setNetwork(links, lit, t) {
        const now = t ?? lastT;
        const seen = new Set();
        for (const [a, b] of links.slice(0, MAX_EDGES)) { const key = a + '-' + b; seen.add(key); if (!net.linkAge.has(key)) net.linkAge.set(key, now); }
        for (const key of [...net.linkAge.keys()]) if (!seen.has(key)) net.linkAge.delete(key);
        lit.forEach((on, i) => { if (on && !net.lit[i]) fire(i, now); });
        net.links = links.slice(0, MAX_EDGES);
        net.lit = [...lit];
      },
      setTargets(targets, anchors) { net.targets = targets; net.anchors = anchors; },
      setVisitor(position) { net.visitor = position; },
      get arcsFired() { return arcsFired; },
      read() { return { lit: net.lit.filter(Boolean).length, links: net.links.length, power: +pose.power.toFixed(2), acknowledge: +pose.acknowledge.toFixed(2), arcsFired }; }
    };
  });
  return Object.assign(model, { gridsaint: api });
}
