import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { V, U, rng, lerp, clamp, smooth, mudStain } from './shared.js';

const R = rng(2006);
const col = c => new THREE.Color(c);
function paint(g, c) {
  g = g.index ? g.toNonIndexed() : g;
  const n = g.attributes.position.count, a = new Float32Array(n * 3), k = col(c);
  for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
}
const box = (w, h, d, c, x = 0, y = 0, z = 0) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), c);
const cyl = (r0, r1, h, c, x = 0, y = 0, z = 0, s = 10) => paint(new THREE.CylinderGeometry(r0, r1, h, s).translate(x, y + h / 2, z), c);
const sph = (r, c, x, y, z, s = 12) => paint(new THREE.SphereGeometry(r, s, s).translate(x, y, z), c);
function beam(a, b, r, c) {
  const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), 5);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return paint(g, c);
}
function gable(w, h, d, c, y, over = 0.45) {        // atap pelana, bubungan sepanjang x
  const s = new THREE.Shape();
  s.moveTo(-d / 2 - over, 0); s.lineTo(0, h); s.lineTo(d / 2 + over, 0); s.lineTo(-d / 2 - over, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: w + over * 2, bevelEnabled: false });
  g.rotateY(Math.PI / 2).translate(-w / 2 - over, y, 0);
  return paint(g, c);
}
const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.02, ...o });
function mesh(parts, mat, cast = true) {
  const m = new THREE.Mesh(mergeGeometries(parts), mat || mudStain(std()));
  m.castShadow = cast; m.receiveShadow = true; return m;
}

/* ---------- rumah kampung ---------- */
function houseGeo(wall, roof, w = 6, d = 5, h = 2.8) {
  const p = [box(w, h, d, wall), box(w + 0.1, 0.35, d + 0.1, '#6d6459'), gable(w, 1.9, d, roof, h)];
  for (let i = 0; i < 9; i++) {                    // garis genteng
    const t = i / 9, y = h + 1.9 * t + 0.04, z = (d / 2 + 0.45) * (1 - t);
    p.push(box(w + 1, 0.07, 0.12, '#5d2c1f', 0, y, z), box(w + 1, 0.07, 0.12, '#5d2c1f', 0, y, -z));
  }
  p.push(box(w + 1, 0.16, 0.22, '#3f2118', 0, h + 1.86, 0));
  p.push(box(1.05, 2.05, 0.1, '#3d5a52', -0.3, 0.2, d / 2 + 0.03));
  for (const x of [-w * 0.33, w * 0.28]) {
    p.push(box(1.35, 1.1, 0.08, '#e9e2d0', x, 1.0, d / 2 + 0.02), box(1.15, 0.9, 0.1, '#1d2730', x, 1.1, d / 2 + 0.04));
    p.push(box(0.06, 0.9, 0.12, '#e9e2d0', x, 1.1, d / 2 + 0.05));
  }
  p.push(box(w + 0.6, 0.12, 1.5, '#8a4a33', 0, 2.45, d / 2 + 0.7));
  for (const x of [-w / 2 + 0.2, w / 2 - 0.2]) p.push(box(0.14, 2.45, 0.14, '#cfc6b4', x, 0, d / 2 + 1.3));
  return mergeGeometries(p);
}

export const PLACES = {
  vent: V(0, 0, 0), rig: V(-17, 0, -13), school: V(25, 0, 17), house: V(-19, 0, 19),
  mosque: V(27, 0, -23), factory: V(-40, 0, -34), road: V(8, 0, 31),
};

export function buildWorld(scene) {
  const W = { group: new THREE.Group() };
  scene.add(W.group);
  const G = W.group;

  /* ---------- tanah & petak sawah (tekstur lukis) ---------- */
  const SZ = 2048, SPAN = 440, cv = document.createElement('canvas'); cv.width = cv.height = SZ;
  const g = cv.getContext('2d'), P = v => (v / SPAN + 0.5) * SZ, S = v => v / SPAN * SZ;
  g.fillStyle = '#56682f'; g.fillRect(0, 0, SZ, SZ);
  const greens = ['#4f7a28', '#638c2b', '#77982f', '#44701f', '#8a9a36', '#5b8a3a'];
  for (let x = -220; x < 220; x += 13) for (let z = -220; z < 220; z += 9) {
    g.fillStyle = greens[(R() * greens.length) | 0]; g.fillRect(P(x), P(z), S(13), S(9));
    if (R() < 0.16) { g.fillStyle = 'rgba(120,150,160,.55)'; g.fillRect(P(x + 1), P(z + 1), S(11), S(7)); }
    g.strokeStyle = '#8a7a50'; g.lineWidth = S(0.7); g.strokeRect(P(x), P(z), S(13), S(9));
    g.strokeStyle = 'rgba(20,50,10,.28)'; g.lineWidth = 1;
    for (let r = 1; r < 9; r += 0.9) { g.beginPath(); g.moveTo(P(x + 0.6), P(z + r)); g.lineTo(P(x + 12.4), P(z + r)); g.stroke(); }
  }
  const dirt = (x, z, rx, rz) => {
    g.save(); g.translate(P(x), P(z)); g.scale(S(rx), S(rz));
    const gr = g.createRadialGradient(0, 0, 0.55, 0, 0, 1.15);
    gr.addColorStop(0, '#94805c'); gr.addColorStop(1, 'rgba(148,128,92,0)');
    g.fillStyle = gr; g.fillRect(-1.2, -1.2, 2.4, 2.4); g.restore();
  };
  const clusters = [[34, 14, 24, 20], [-34, 22, 24, 18], [44, -26, 26, 24], [-52, -32, 26, 22], [6, -52, 30, 18], [66, 18, 22, 26], [-68, 12, 22, 26], [-14, 42, 26, 8], [30, 42, 30, 8], [-17, -13, 9, 8]];
  clusters.forEach(c => dirt(...c));
  for (let i = 0; i < 14000; i++) { g.fillStyle = R() < 0.5 ? 'rgba(0,0,0,.09)' : 'rgba(255,240,190,.08)'; g.fillRect(R() * SZ, R() * SZ, 2 + R() * 4, 2 + R() * 4); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(SPAN, SPAN).rotateX(-Math.PI / 2), mudStain(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 })));
  ground.position.y = -0.02; ground.receiveShadow = true; G.add(ground);
  const far = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4c5c30', roughness: 1 }));
  far.position.y = -0.3; G.add(far);

  /* ---------- padi ---------- */
  const blades = [];
  for (let i = 0; i < 9; i++) {
    const a = R() * 6.28, lean = 0.12 + R() * 0.35, h = 0.75 + R() * 0.45;
    const b = new THREE.PlaneGeometry(0.07, h, 1, 3).translate(0, h / 2, 0);
    const p = b.attributes.position;
    for (let k = 0; k < p.count; k++) { const t = p.getY(k) / h; p.setX(k, p.getX(k) * (1 - t * 0.85)); p.setZ(k, t * t * lean); p.setY(k, p.getY(k) * (1 - t * lean * 0.35)); }
    b.rotateY(a).translate(Math.sin(a) * 0.06, 0, Math.cos(a) * 0.06);
    blades.push(paint(b, i % 3 ? '#86b23a' : '#c2c45a'));
  }
  const tuft = mergeGeometries(blades);
  const inCluster = (x, z, pad = 0) => clusters.some(([cx, cz, rx, rz]) => ((x - cx) / (rx * 0.85 + pad)) ** 2 + ((z - cz) / (rz * 0.85 + pad)) ** 2 < 1);
  const riceM = [];
  for (let x = -48; x < 48; x += 0.85) for (let z = -40; z < 50; z += 0.85) {
    const near = Math.hypot(x, z - 4) < 24;
    if (!near && R() < 0.62) continue;
    const gx = ((x % 13) + 13) % 13, gz = ((z % 9) + 9) % 9;
    if (gx < 0.8 || gz < 0.8 || inCluster(x, z) || Math.hypot(x, z) < 1.6 || (z > 28 && z < 34) || (x > 5 && x < 11 && z > 28)) continue;
    riceM.push([x + (R() - 0.5) * 0.45, z + (R() - 0.5) * 0.45, R() * 6.28, 0.75 + R() * 0.5]);
  }
  const rice = new THREE.InstancedMesh(tuft, mudStain(std({ side: THREE.DoubleSide, roughness: 0.7, emissive: '#1a2606' }), { sway: 0.09, hide: true }), riceM.length);
  const dm = new THREE.Object3D();
  riceM.forEach(([x, z, r, s], i) => { dm.position.set(x, 0, z); dm.rotation.set(0, r, 0); dm.scale.setScalar(s); dm.updateMatrix(); rice.setMatrixAt(i, dm.matrix); });
  rice.receiveShadow = true; rice.frustumCulled = false; G.add(rice);

  /* ---------- kampung ---------- */
  const walls = ['#e8dcc2', '#cfd9d0', '#e3c3a0', '#d9d4cb', '#b9cbd4', '#e6d38f'];
  const roofs = ['#a4492f', '#8f3a27', '#b45a35', '#7e4534', '#6b6f73', '#9c4a2c'];
  const variants = walls.map((w, i) => houseGeo(w, roofs[i], 5.5 + (i % 3) * 0.7, 4.6 + (i % 2) * 0.8, 2.7 + (i % 3) * 0.18));
  const spots = variants.map(() => []);
  const keep = [[PLACES.school, 13], [PLACES.house, 9], [PLACES.mosque, 11], [PLACES.factory, 16], [PLACES.rig, 12], [PLACES.vent, 17]];
  const placed = [];
  const put = (x, z) => {
    if (z > 49 || (z > 27 && z < 35) || (x > 3 && x < 13 && z > 28)) return;
    if (keep.some(([p, r]) => Math.hypot(x - p.x, z - p.z) < r)) return;
    if (Math.hypot(x - 25, z - 33) < 12 || (Math.abs(x + 19) < 8 && z > 19 && z < 46) || placed.some(([a, b]) => Math.hypot(x - a, z - b) < 7.6)) return;
    placed.push([x, z]);
    spots[(R() * variants.length) | 0].push([x, z, (R() < 0.75 ? 0 : Math.PI / 2) + (R() - 0.5) * 0.18, 0.9 + R() * 0.22]);
  };
  clusters.slice(0, 9).forEach(([cx, cz, rx, rz]) => { for (let i = 0; i < 90; i++) put(cx + (R() * 2 - 1) * rx, cz + (R() * 2 - 1) * rz); });
  for (let i = 0; i < 260; i++) { const a = R() * 6.28, r = 75 + R() * 75; put(Math.cos(a) * r, Math.sin(a) * r * 0.75 - 20); }
  variants.forEach((geo, i) => {
    const im = new THREE.InstancedMesh(geo, mudStain(std()), spots[i].length);
    spots[i].forEach(([x, z, r, s], k) => { dm.position.set(x, 0, z); dm.rotation.set(0, r, 0); dm.scale.setScalar(s); dm.updateMatrix(); im.setMatrixAt(k, dm.matrix); });
    im.castShadow = im.receiveShadow = true; im.frustumCulled = false; G.add(im);
  });
  // ruko & kampung di seberang rel (tidak pernah tenggelam)
  variants.forEach((geo, i) => {
    const im = new THREE.InstancedMesh(geo, std(), 26);
    for (let k = 0; k < 26; k++) { dm.position.set(-150 + R() * 300, 0, 92 + R() * 80); dm.rotation.set(0, Math.PI + (R() - 0.5) * 0.3, 0); dm.scale.setScalar(0.95); dm.updateMatrix(); im.setMatrixAt(k, dm.matrix); }
    im.castShadow = true; G.add(im);
  });
  W.footprints = placed;

  /* ---------- rumah utama ---------- */
  const hero = mesh([houseGeo('#e9d9b6', '#9b3f28', 8.4, 6, 3.3),
    box(3, 0.1, 2.4, '#8d8579', -0.3, 0.02, 4.6), cyl(0.35, 0.28, 0.6, '#9b5a3c', 3, 0, 4.2), sph(0.55, '#3f6b2a', 3, 0.9, 4.2),
    cyl(0.35, 0.28, 0.6, '#9b5a3c', -3.4, 0, 4.2), sph(0.5, '#4c7a2e', -3.4, 0.85, 4.2)]);
  hero.position.copy(PLACES.house); G.add(hero);

  /* ---------- sekolah ---------- */
  const sc = [box(18, 3.6, 6.4, '#ece6d6', 0, 0, -2), box(18.1, 1.0, 6.5, '#8e2f28', 0, 0, -2), gable(18, 2.3, 6.4, '#8a3a26', 3.6).translate(0, 0, -2)];
  for (let x = -7.2; x <= 7.3; x += 3.6) { sc.push(box(1.1, 2.3, 0.1, '#2f5d55', x - 0.9, 0.15, 1.23), box(1.5, 1.2, 0.1, '#1c2831', x + 0.75, 1.3, 1.24), box(1.6, 0.1, 0.18, '#f4efe2', x + 0.75, 2.5, 1.25)); }
  for (let x = -9; x <= 9; x += 3) sc.push(box(0.18, 3.0, 0.18, '#f1ecdf', x, 0, 3.0));
  sc.push(box(19, 0.18, 2.6, '#7c3322', 0, 3.0, 2.1), box(19, 0.3, 3, '#a59d8e', 0, 0, 2.3));
  sc.push(cyl(0.07, 0.09, 8.2, '#d8d8d8', -7.5, 0, 8), box(1.9, 0.55, 0.05, '#d3202a', -6.5, 7.55, 8), box(1.9, 0.55, 0.05, '#f4f4f4', -6.5, 7.0, 8));
  sc.push(box(5.2, 0.9, 0.18, '#f3eee0', 0, 4.35, 1.5), box(4.4, 0.16, 0.2, '#8e2f28', 0, 4.95, 1.52), box(3.4, 0.12, 0.2, '#22303a', 0, 4.6, 1.52));
  const school = mesh(sc); school.position.copy(PLACES.school); G.add(school);
  W.school = school;

  /* ---------- masjid ---------- */
  const ms = [box(10, 4.2, 10, '#eae7dc'), box(10.6, 0.4, 10.6, '#2f7a63', 0, 4.2, 0), cyl(2.9, 2.9, 1.1, '#eae7dc', 0, 4.6, 0, 24),
    paint(new THREE.SphereGeometry(3.3, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.58).translate(0, 6.3, 0), '#1f8a6d'),
    cyl(0.06, 0.06, 1.4, '#d9b35a', 0, 9.5, 0), sph(0.28, '#d9b35a', 0, 10.2, 0),
    cyl(0.75, 0.9, 11.5, '#e6e2d5', 6.6, 0, 4, 12), cyl(1.15, 1.15, 0.35, '#2f7a63', 6.6, 9.2, 4, 12), cyl(0.05, 1.0, 1.7, '#1f8a6d', 6.6, 11.5, 4, 12), sph(0.2, '#d9b35a', 6.6, 13.4, 4)];
  for (let x = -3.4; x <= 3.5; x += 1.7) ms.push(box(0.9, 2.2, 0.12, '#234b45', x, 0.4, 5.02), sph(0.45, '#234b45', x, 2.6, 4.66));
  const mosque = mesh(ms); mosque.position.copy(PLACES.mosque); mosque.rotation.y = -0.25; G.add(mosque); W.mosque = mosque;

  /* ---------- pabrik ---------- */
  const fc = [box(20, 6, 11, '#9aa0a2'), box(20.2, 1.2, 11.2, '#5c666b')];
  for (let x = -7.5; x <= 8; x += 5) fc.push(gable(4.6, 2, 11, '#6b7479', 6, 0.15).rotateY(0).translate(x, 0, 0));
  for (let x = -8; x <= 8; x += 2.6) fc.push(box(1.4, 1.5, 0.1, '#1b252c', x, 2.6, 5.55));
  fc.push(cyl(0.9, 1.25, 17, '#b9b0a3', -12, 0, -2, 14), cyl(0.95, 0.95, 1.1, '#a8322a', -12, 13.5, -2, 14), cyl(0.7, 1.0, 13, '#b9b0a3', -12, 0, 3.4, 14), cyl(0.75, 0.75, 1, '#a8322a', -12, 10, 3.4, 14));
  const factory = mesh(fc); factory.position.copy(PLACES.factory); factory.rotation.y = 0.35; G.add(factory); W.factory = factory;

  /* ---------- menara bor Banjar Panji-1 ---------- */
  const rg = [], H = 34, base = 4.6, top = 1.2;
  const leg = (sx, sz, t) => V(sx * lerp(base, top, t), 2.4 + t * H, sz * lerp(base, top, t));
  const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (let i = 0; i < 4; i++) {
    const [ax, az] = corners[i], [bx, bz] = corners[(i + 1) % 4];
    rg.push(beam(leg(ax, az, 0), leg(ax, az, 1), 0.2, '#c23b22'));
    for (let k = 0; k < 9; k++) {
      const t0 = k / 9, t1 = (k + 1) / 9, c = k % 2 ? '#e7e2d6' : '#c23b22';
      rg.push(beam(leg(ax, az, t1), leg(bx, bz, t1), 0.09, c), beam(leg(ax, az, t0), leg(bx, bz, t1), 0.06, c), beam(leg(bx, bz, t0), leg(ax, az, t1), 0.06, c));
    }
  }
  rg.push(box(12, 2.4, 12, '#474c4e'), box(12.6, 0.25, 12.6, '#d9a521', 0, 2.4, 0), box(3.4, 0.35, 3.4, '#c23b22', 0, 2.4 + H, 0), box(1.4, 1.6, 1.0, '#2c2f31', 0, 2.75 + H, 0));
  for (const x of [-6, -3, 0, 3, 6]) rg.push(box(0.09, 1.1, 0.09, '#d9a521', x, 2.65, 6.2), box(0.09, 1.1, 0.09, '#d9a521', x, 2.65, -6.2));
  rg.push(box(12.4, 0.09, 0.09, '#d9a521', 0, 3.7, 6.2), box(12.4, 0.09, 0.09, '#d9a521', 0, 3.7, -6.2));
  rg.push(box(4.4, 2.6, 2.8, '#d7d2c4', -9.5, 0, 2), box(4.6, 0.2, 3, '#b33a2a', -9.5, 2.6, 2), box(3.6, 1.9, 2.2, '#3f6a86', 9, 0, -3));
  for (let i = 0; i < 9; i++) rg.push(paint(new THREE.CylinderGeometry(0.22, 0.22, 11, 8).rotateZ(Math.PI / 2).translate(1 + (i % 3) * 0.1, 0.3 + ((i / 3) | 0) * 0.45, 9 + (i % 3) * 0.5), '#6e5a48'));
  for (let i = 0; i < 4; i++) rg.push(cyl(1.15, 1.15, 2.6, '#8c9598', 8.6, 0, 1.5 + i * 2.5, 16));
  const rig = new THREE.Group();
  rig.add(mesh(rg, mudStain(std({ metalness: 0.35, roughness: 0.5 }))));
  const drill = mesh([cyl(0.3, 0.3, 26, '#9aa3a8', 0, 2.6, 0), box(1.7, 1.2, 1.7, '#d9a521', 0, 17, 0), ...Array.from({ length: 12 }, (_, i) => box(0.85, 0.3, 0.2, '#3a3f42', 0, 4 + i * 2, 0))]);
  rig.add(drill);
  const lamps = new THREE.Group();
  for (const [x, y] of [[2.1, 24], [-3, 13], [3.4, 8], [0, 37.6]]) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 5.5, 1.8) })); l.position.set(x, y, lerp(base, top, (y - 2.4) / H) + 0.15); lamps.add(l);
  }
  rig.add(lamps); rig.position.copy(PLACES.rig); G.add(rig); W.rig = rig; W.drill = drill;

  /* ---------- jalan kampung, jalan raya, rel ---------- */
  const rd = [box(200, 0.14, 4.4, '#6d665c', 0, 0, 31), box(4.4, 0.141, 32, '#6d665c', 8, 0, 47)];
  for (let x = -96; x < 96; x += 6) rd.push(box(2.2, 0.02, 0.16, '#d8cfae', x, 0.14, 31));
  G.add(mesh(rd, null, false));
  const main = [box(700, 0.22, 8, '#2b2d30', 0, 0, 64)];
  for (let x = -340; x < 340; x += 7) main.push(box(3, 0.02, 0.2, '#eae6da', x, 0.22, 64));
  main.push(box(700, 0.02, 0.18, '#e3b93c', 0, 0.22, 60.4), box(700, 0.02, 0.18, '#e3b93c', 0, 0.22, 67.6));
  main.push(box(700, 1.1, 5.6, '#6f685f', 0, 0, 77));
  for (let x = -320; x < 320; x += 1.25) main.push(box(0.42, 0.16, 3.6, '#43342a', x, 1.1, 77));
  main.push(box(700, 0.2, 0.14, '#b7bcc2', 0, 1.26, 76.1), box(700, 0.2, 0.14, '#b7bcc2', 0, 1.26, 77.9));
  G.add(mesh(main, std({ roughness: 0.7 }), false));
  const poles = [];
  for (let x = -200; x <= 200; x += 17) { poles.push(cyl(0.13, 0.18, 8, '#6b6d6f', x, 0, 70.5), box(0.1, 0.1, 1.8, '#4b4d4f', x, 7.5, 70.5)); for (const dz of [-0.7, 0.7]) poles.push(box(17, 0.025, 0.025, '#222', x + 8.5, 7.6, 70.5 + dz)); }
  G.add(mesh(poles, std()));

  /* ---------- kereta ---------- */
  const train = new THREE.Group();
  const bogie = x => [box(2.6, 0.5, 2.1, '#1b1d1f', x, 0.25, 0), ...[-0.85, 0.85].flatMap(dx => [-1, 1].map(dz => paint(new THREE.CylinderGeometry(0.44, 0.44, 0.2, 14).rotateX(Math.PI / 2).translate(x + dx, 0.44, dz * 0.92), '#2e3134')))];
  const loco = [box(11, 2.3, 2.8, '#f1f0ea', -0.5, 0.95, 0), box(11.05, 0.45, 2.84, '#1d4f91', -0.5, 1.35, 0), box(11.06, 0.2, 2.85, '#ef7b22', -0.5, 1.82, 0),
    box(2.6, 2.6, 2.85, '#1d4f91', 6.1, 0.95, 0), box(2.65, 0.8, 2.6, '#14212c', 6.12, 2.45, 0), box(0.9, 1.1, 2.8, '#ef7b22', 7.8, 0.75, 0),
    box(9, 0.3, 2.3, '#3a3d40', -1, 3.25, 0), ...bogie(-4), ...bogie(5)];
  for (let x = -5; x < 3; x += 0.55) loco.push(box(0.22, 0.9, 2.86, '#aeb2b4', x, 2.15, 0));
  train.add(mesh(loco, std({ metalness: 0.4, roughness: 0.38 })));
  for (let c = 0; c < 6; c++) {
    const p = [box(12.6, 2.5, 2.8, '#dfe2e3', 0, 0.95, 0), box(12.62, 0.35, 2.83, '#ef7b22', 0, 1.25, 0), box(12.62, 0.22, 2.84, '#1d4f91', 0, 1.62, 0), box(12.2, 0.45, 2.4, '#8d9499', 0, 3.45, 0), ...bogie(-4.4), ...bogie(4.4)];
    for (let x = -5; x <= 5.1; x += 1.45) p.push(box(1.05, 0.95, 2.85, '#17242f', x, 2.15, 0));
    const car = mesh(p, std({ metalness: 0.4, roughness: 0.36 })); car.position.x = -13.4 - c * 13.1; train.add(car);
  }
  train.position.set(0, 1.45, 77); G.add(train); W.train = train;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(10, 8, 5) })); head.position.set(8.3, 2.2, 0); train.add(head);

  /* ---------- mobil & motor ---------- */
  W.cars = [];
  const ccol = ['#b02a24', '#e8e6df', '#23508c', '#2d6a4f', '#d99a1e', '#33363a'];
  for (let i = 0; i < 14; i++) {
    const c = ccol[i % ccol.length], truck = i % 5 === 0;
    const p = truck ? [box(5.6, 2.3, 2.3, c, -0.8, 0.8, 0), box(1.8, 1.9, 2.3, '#e8e6df', 3.1, 0.6, 0), box(1.85, 0.7, 2.1, '#18242e', 3.12, 1.6, 0)]
      : [box(4, 0.8, 1.9, c, 0, 0.42, 0), box(2.2, 0.75, 1.8, c, -0.3, 1.2, 0), box(2.25, 0.5, 1.82, '#18242e', -0.3, 1.3, 0)];
    for (const x of [-1.3, 1.5]) for (const z of [-0.9, 0.9]) p.push(paint(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 12).rotateX(Math.PI / 2).translate(x, 0.42, z), '#141414'));
    const car = mesh(p, std({ metalness: 0.45, roughness: 0.32 }));
    const dir = i % 2 ? 1 : -1; car.rotation.y = dir > 0 ? 0 : Math.PI;
    W.cars.push({ car, dir, off: R() * 300, sp: 7 + R() * 4 }); car.position.set(0, 0.2, dir > 0 ? 66 : 62); G.add(car);
  }

  // pikap yang ditinggalkan di jalan kampung
  const stuck = mesh([box(4, 0.8, 1.9, '#d8d3c4', 0, 0.42, 0), box(1.7, 0.95, 1.8, '#d8d3c4', 1, 1.2, 0), box(1.75, 0.5, 1.82, '#18242e', 1, 1.45, 0), box(1.5, 0.7, 1.4, '#8a5a32', -1.1, 1.2, 0),
    ...[-1.3, 1.4].flatMap(x => [-0.9, 0.9].map(z => paint(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 12).rotateX(Math.PI / 2).translate(x, 0.42, z), '#141414')))]);
  stuck.position.set(72, 0.1, 30.2); stuck.rotation.y = 0.2; G.add(stuck);

  /* ---------- pohon ---------- */
  const palm = [];
  for (let i = 0; i < 7; i++) { const t = i / 7; palm.push(cyl(0.17 - t * 0.05, 0.22 - t * 0.05, 1.12, i % 2 ? '#7d6a50' : '#8b775b', t * t * 0.9, i * 1.05, 0, 7)); }
  for (let i = 0; i < 11; i++) {
    const a = i / 11 * 6.28 + R() * 0.3;
    const f = new THREE.PlaneGeometry(1, 1, 10, 2).translate(0.5, 0, 0), p = f.attributes.position;
    for (let k = 0; k < p.count; k++) { const u = p.getX(k), v = p.getY(k); const w = Math.sin(Math.PI * Math.min(u * 0.92 + 0.05, 1)) * 1.1 * (k % 2 ? 1 : 0.62); p.setXYZ(k, u * 3.8, Math.sin(u * 2.6) * 1.0 - u * u * 1.7 - Math.abs(v) * 0.5, v * w); }
    f.computeVertexNormals(); f.rotateY(a).translate(0.85, 7.4, 0); palm.push(paint(f, i % 2 ? '#3f6e26' : '#598a2f'));
  }
  for (let i = 0; i < 4; i++) palm.push(sph(0.22, '#7a7a2c', 0.85 + Math.cos(i * 1.7) * 0.28, 7.1, Math.sin(i * 1.7) * 0.28, 7));
  const palmGeo = mergeGeometries(palm);
  const bush = mergeGeometries([cyl(0.2, 0.3, 2.2, '#5a4632'), ...Array.from({ length: 7 }, () => paint(new THREE.IcosahedronGeometry(1.1 + R() * 0.7, 1).translate((R() - 0.5) * 2.2, 3 + R() * 1.4, (R() - 0.5) * 2.2), R() < 0.5 ? '#355c22' : '#46702a'))]);
  const clear = (x, z) => !keep.some(([p, r]) => Math.hypot(x - p.x, z - p.z) < r) && !(z > 27 && z < 35) && !(x > 3 && x < 13 && z > 28)
    && !(Math.abs(x - 25) < 14 && z > 14 && z < 45) && !(Math.abs(x + 19) < 11 && z > 16 && z < 48) && !(x > -36 && x < 22 && z > -16 && z < 25);
  for (const [geo, n, sw] of [[palmGeo, 260, 0.0016], [bush, 340, 0.0022]]) {
    const list = [];
    let guard = 0;
    while (list.length < n && guard++ < 6000) {
      const nearC = R() < 0.6, c = clusters[(R() * 9) | 0];
      const x = nearC ? c[0] + (R() * 2 - 1) * c[2] * 1.2 : (R() * 2 - 1) * 200, z = nearC ? c[1] + (R() * 2 - 1) * c[3] * 1.2 : (R() * 2 - 1) * 180;
      if (z > 50 && z < 84) continue;
      if (!clear(x, z) || placed.some(([a, b]) => Math.hypot(x - a, z - b) < 4.2)) continue;
      list.push([x, z, R() * 6.28, 0.75 + R() * 0.5]);
    }
    const im = new THREE.InstancedMesh(geo, mudStain(std({ side: THREE.DoubleSide }), { sway: sw }), list.length);
    list.forEach(([x, z, r, s], i) => { dm.position.set(x, 0, z); dm.rotation.set(0, r, 0); dm.scale.setScalar(s); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); });
    im.castShadow = im.receiveShadow = true; im.frustumCulled = false; G.add(im);
  }

  /* ---------- manusia ---------- */
  const skin = '#b97f58';
  function person(shirt, pants, s, bundle) {
    const g2 = new THREE.Group(), mat = mudStain(std());
    const capsule = (r, l, c, y) => paint(new THREE.CapsuleGeometry(r, l, 4, 10).translate(0, y, 0), c);
    g2.add(mesh([capsule(0.23, 0.42, shirt, 1.12), sph(0.2, skin, 0, 1.68, 0), paint(new THREE.SphereGeometry(0.215, 12, 8, 0, 6.3, 0, 1.45).translate(0, 1.7, -0.015), '#171210'),
      box(0.3, 0.38, 0.16, shirt === '#f3f1ea' ? '#a32b2b' : '#4d4436', 0, 0.95, -0.27)], mat));
    const legs = [-0.12, 0.12].map(x => { const l = mesh([capsule(0.095, 0.55, pants, -0.36)], mat); l.position.set(x, 0.78, 0); g2.add(l); return l; });
    const arms = [-0.31, 0.31].map(x => { const a = mesh([capsule(0.065, 0.46, shirt, -0.28)], mat); a.position.set(x, 1.38, 0); g2.add(a); return a; });
    if (bundle) g2.add(mesh([paint(new THREE.IcosahedronGeometry(0.34, 1).scale(1.2, 0.8, 0.9).translate(0, 2.1, 0), ['#8a3d52', '#3d5a80', '#a67c2e'][(R() * 3) | 0])], mat));
    g2.scale.setScalar(s); g2.userData = { legs, arms, ph: R() * 6.28 }; return g2;
  }
  W.kids = [];
  for (let i = 0; i < 9; i++) { const k = person('#f3f1ea', '#b02a2a', 0.9 + R() * 0.12); G.add(k); W.kids.push(k); }
  W.folk = [];
  const fcol = ['#3f6f8f', '#8f4f3f', '#6b7a3a', '#c9b48a', '#5a466e', '#a8a29a'];
  for (let i = 0; i < 12; i++) { const k = person(fcol[i % 6], '#39332e', i % 4 === 3 ? 0.85 : 1.15, i % 2 === 0); G.add(k); W.folk.push(k); }

  /* ---------- tanggul ---------- */
  const lev = new THREE.Group();
  const mk = (len, x, z, ry) => {
    const s = new THREE.Shape(); s.moveTo(-5, 0); s.lineTo(-1.3, 7); s.lineTo(1.3, 7); s.lineTo(4.4, 0);
    const gg = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, steps: Math.round(len / 2.5) }).translate(0, 0, -len / 2);
    const p = gg.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.1) p.setXYZ(i, p.getX(i) + Math.sin(p.getZ(i) * 0.9) * 0.22 + Math.sin(p.getZ(i) * 2.3) * 0.12, p.getY(i) * (1 + Math.sin(p.getZ(i) * 0.37) * 0.025), p.getZ(i));
    const flat = paint(gg, '#8d7356');
    const c = flat.attributes.color, q = flat.attributes.position;
    for (let i = 0; i < c.count; i++) { const k = 0.82 + 0.28 * Math.abs(Math.sin(q.getZ(i) * 3.1 + q.getY(i) * 5) % 1); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); }
    flat.computeVertexNormals();
    const m = new THREE.Mesh(flat, std({ roughness: 0.98 })); m.rotation.y = ry; m.position.set(x, 0, z); m.castShadow = m.receiveShadow = true; lev.add(m);
  };
  mk(330, 0, 55.5, Math.PI / 2); mk(225, -158, -55, 0); mk(225, 158, -55, 0); mk(320, 0, -166, Math.PI / 2);
  G.add(lev); W.levee = lev;
  const exc = [box(3.6, 0.7, 2.6, '#202020'), box(2.6, 1.3, 2.2, '#e0a017', -0.3, 0.8, 0), box(1.3, 1.2, 1.1, '#222c33', 0.2, 2.1, 0.45)];
  exc.push(beam(V(0.8, 1.6, -0.4), V(3.6, 3.8, -0.4), 0.22, '#e0a017'), beam(V(3.6, 3.8, -0.4), V(5.1, 1.2, -0.4), 0.17, '#e0a017'), box(1.1, 0.7, 1.2, '#3b3b3b', 5.2, 0.5, -0.4));
  W.excav = [-24, 16, 44].map(x => { const e = mesh(exc, std({ roughness: 0.6, metalness: 0.3 })); e.position.set(x, 0, 55.5); G.add(e); return e; });

  /* ---------- gunung di kejauhan (Penanggungan & Arjuno) ---------- */
  const mount = (x, z, r, h, c) => {
    const gg = new THREE.ConeGeometry(r, h, 48, 10, true); const p = gg.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), t = 0.5 - p.getY(i) / h; const k = 1 + (Math.sin(a * 5 + x) * 0.13 + Math.sin(a * 11) * 0.06) * t + t * t * 0.55; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    gg.computeVertexNormals();
    const m = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ color: c, roughness: 1 })); m.position.set(x, h / 2 - 3, z); G.add(m);
  };
  mount(-190, -560, 170, 150, '#35485c'); mount(120, -640, 260, 120, '#3f5268'); mount(430, -420, 210, 90, '#46586a'); mount(-500, -300, 240, 100, '#405064');
  mount(-420, 420, 200, 70, '#44546a'); mount(380, 460, 260, 80, '#44546a');

  /* ---------- pembaruan deterministik ---------- */
  const walk = (p, x, z, hx, hz, t, moving = 1) => {
    p.position.set(x, 0, z); p.rotation.y = Math.atan2(hx, hz);
    const s = Math.sin(t * 7 + p.userData.ph) * 0.6 * moving;
    p.userData.legs[0].rotation.x = s; p.userData.legs[1].rotation.x = -s;
    p.userData.arms[0].rotation.x = -s * 0.8; p.userData.arms[1].rotation.x = s * 0.8;
    p.position.y = Math.abs(Math.cos(t * 7 + p.userData.ph)) * 0.06 * moving;
  };
  W.update = (t, st) => {
    W.kids.forEach((k, i) => {
      k.visible = st.kids;
      const x = 14.5 + (i % 5) * 1.45 + t * 0.75 + Math.sin(i * 3.1) * 0.6, z = 25.6 + (i % 3) * 1.25 + Math.sin(i * 1.7) * 0.4;
      walk(k, x, z, 0.75, -0.35, t + i);
    });
    W.folk.forEach((k, i) => {
      k.visible = st.folk;
      const u = st.folkT * 0.6 + i * 0.4;
      walk(k, -22 + (i % 3) * 1.5 + Math.sin(i) * 0.4 + u * 0.12, 23.5 + i * 1.15 + u * 0.95, 0.12, 1, t * 0.75 + i);
    });
    W.train.position.x = st.trainX;
    W.cars.forEach(c => { c.car.position.x = ((c.off + t * c.sp * c.dir) % 300 + 300) % 300 - 150; });
    W.drill.rotation.y = t * 5;
    W.drill.position.y = Math.sin(t * 0.8) * 0.4;
    W.rig.visible = st.rig;
    lev.visible = st.levee > 0.001; lev.scale.y = Math.max(st.levee, 0.001);
    W.excav.forEach((e, i) => { e.visible = st.levee > 0.3; e.position.y = 7 * st.levee - 0.1; e.rotation.y = Math.sin(t * 0.7 + i * 2) * 0.5 + i; });
    W.school.rotation.z = st.sinkSchool * -0.07; W.school.position.y = -st.sinkSchool * 2.6;
    W.mosque.rotation.z = st.sinkMosque * 0.13; W.mosque.position.y = -st.sinkMosque * 5.5;
    W.factory.position.y = -st.sinkFactory * 5; W.factory.rotation.z = st.sinkFactory * 0.06;
  };
  return W;
}
