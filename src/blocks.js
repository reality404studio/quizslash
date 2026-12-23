// 선택지 블록, 잘린 조각, 칼과 칼자국
import * as THREE from 'three';
import { RoundedBox } from './rounded.js';
import { panel } from './text.js';
import { finish } from './finish.js';
const COLORS = ['#1e90ff', '#ff8a1f'], INK = ['#0b3a78', '#8a3300'];

export function createBlocks(parent, width) {
  const w = width, h = w * .86, d = .3, geo = RoundedBox(w, h, d, .05), stud = new THREE.CylinderGeometry(.075, .075, .05, 16).translate(0, .025, 0);
  const mats = COLORS.map(c => new THREE.MeshPhongMaterial({ color: c, shininess: 70, specular: 0x444444 }));
  const answers = [0, 1].map(i => {
    const g = new THREE.Group(), face = panel(w * .88, h * .84, { bg: '#ffffff', fg: '#1c2340', edge: INK[i], radius: .16, border: .03, size: .56, rows: 2, density: 620 });
    face.position.z = d / 2 + .004; g.add(new THREE.Mesh(geo, mats[i]), face);
    for (const x of [-.21, 0, .21]) { const s = new THREE.Mesh(stud, mats[i]); s.position.set(x, h / 2, 0); g.add(s); }
    g.visible = false; parent.add(g); return { g, face, i };
  });
  // 잘린 반쪽: 같은 블록을 두 번 그리고 자르는 면으로 반씩 가린다
  const plain = m => { const c = new THREE.MeshPhongMaterial({ color: m.color, shininess: m.shininess, specular: m.specular }); return finish(c); };
  // 조각은 많아도 그리기 한 번으로 끝낸다
  const cuts = [], bits = [], MAX = 150, bitCol = ['#ffd21f', '#ffffff', '#ff5fb0', '#46d160', ...COLORS].map(c => new THREE.Color(c)), mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(.08, .08, .08), new THREE.MeshLambertMaterial(), MAX), D = new THREE.Object3D();
  mesh.setColorAt(0, bitCol[0]); mesh.count = 0; mesh.frustumCulled = false; parent.add(mesh);
  // 맞은 자리에서 퍼지는 고리
  const rings = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 48), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.visible = false; m.renderOrder = 6; parent.add(m); return { m, t: 9 }; });
  function wave(center, color) { rings.forEach((r, k) => { r.t = -k * .11; r.m.position.set(center[0], center[1], center[2] + .1); r.m.material.color.set(color); }); }
  function slice(i, center, move) {
    const a = answers[i], tilt = Math.max(-1.1, Math.min(1.1, move ? Math.atan2(move[1], Math.abs(move[0]) < .001 ? .001 : move[0]) : .5)) || .5;
    a.g.visible = false; const n = new THREE.Vector3(-Math.sin(tilt), Math.cos(tilt), 0);
    const map = a.face.material.map.clone(); map.needsUpdate = true;
    for (const s of [-1, 1]) {
      const plane = new THREE.Plane(), g = new THREE.Group(), body = plain(mats[i]), face = a.face.material.clone(); face.map = map; body.side = THREE.DoubleSide; body.clippingPlanes = face.clippingPlanes = [plane];
      const f = new THREE.Mesh(a.face.geometry, face); f.position.copy(a.face.position); g.add(new THREE.Mesh(geo, body), f); g.position.set(...center); parent.add(g);
      cuts.push({ g, n, s, plane, map, mats: [body, face], v: n.clone().multiplyScalar(s * 1.25).add(new THREE.Vector3(0, .7, .1)), t: 0 });
    }
    burst(center, 8, 4 + i);
  }
  function burst(center, count, color = -1) {
    const big = count > 20 ? 1.45 : 1;
    for (let k = 0; k < count && bits.length < MAX; k++) bits.push({ c: bitCol[color < 0 ? k % 4 : k % 2 ? color : 1], p: new THREE.Vector3(...center), v: new THREE.Vector3((Math.random() - .5) * 4 * big, (1 + Math.random() * 2.6) * big, (Math.random() - .6) * 2.4), r: Math.random() * 9, s: big, t: 0 });
  }
  const tmp = new THREE.Vector3();
  return {
    answers, slice, burst, wave, studs(on) { answers.forEach(a => a.g.children.forEach(o => { if (o.geometry === stud) o.visible = on; })); },
    update(dt, clipSpace) {
      for (let k = cuts.length - 1; k >= 0; k--) {
        const c = cuts[k]; c.t += dt; c.v.y -= 5 * dt; c.g.position.addScaledVector(c.v, dt); c.g.rotation.z += c.s * dt * 1.6; c.g.rotation.x += dt * 1.4; c.g.updateMatrixWorld();
        tmp.copy(c.n).multiplyScalar(c.s); c.plane.setFromNormalAndCoplanarPoint(tmp, new THREE.Vector3()).applyMatrix4(c.g.matrixWorld);
        if (c.t > .85) { c.g.removeFromParent(); c.mats.forEach(m => m.dispose()); if (c.s > 0) c.map.dispose(); cuts.splice(k, 1); }
      }
      for (let k = bits.length - 1; k >= 0; k--) { const b = bits[k]; b.t += dt; b.v.y -= 7 * dt; b.p.addScaledVector(b.v, dt); if (b.t > 1) bits.splice(k, 1); }
      bits.forEach((b, k) => { D.position.copy(b.p); D.rotation.set(b.t * b.r, b.t * 5, 0); D.scale.setScalar(Math.max(.01, 1 - b.t) * b.s); D.updateMatrix(); mesh.setMatrixAt(k, D.matrix); mesh.setColorAt(k, b.c); });
      mesh.count = bits.length; mesh.visible = bits.length > 0; if (bits.length) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
      for (const r of rings) { r.t += dt; const k = r.t / .6; r.m.visible = k > 0 && k < 1; if (r.m.visible) { r.m.scale.setScalar(.25 + (1 - (1 - k) ** 3) * 1.5); r.m.material.opacity = (1 - k) * .9; } }
    }
  };
}

/** 칼 한 자루: 손잡이 + 넓적한 플라스틱 날 + 지나간 자국 */
export function createBlade(parent, color) {
  const g = new THREE.Group(), box = (w, h, d, m, y) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.y = y; g.add(o); };
  const c = new THREE.MeshPhongMaterial({ color, emissive: color, emissiveIntensity: .35, shininess: 80 }), white = new THREE.MeshBasicMaterial({ color: '#ffffff' }), dark = new THREE.MeshPhongMaterial({ color: '#2b2f4a' }), gold = new THREE.MeshPhongMaterial({ color: '#ffd21f' });
  box(.034, .15, .034, dark, -.06); box(.13, .028, .05, gold, .025); box(.055, .8, .02, c, .44); box(.02, .76, .028, white, .43); box(.032, .05, .02, c, .865);
  g.visible = false; parent.add(g);
  const N = 12, pos = new Float32Array(N * 6), al = new Float32Array(N * 2), geo = new THREE.BufferGeometry(), idx = [];
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('a', new THREE.BufferAttribute(al, 1)); for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); geo.setIndex(idx);
  const trail = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(color) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;varying float v;void main(){gl_FragColor=vec4(mix(c,vec3(1.),v*.6),v*.6);\n#include <colorspace_fragment>\n}' }));
  trail.frustumCulled = false; trail.visible = false; parent.add(trail); let hist = [];
  const up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
  return {
    set(b) { g.visible = !!b; if (!b) { hist = []; trail.visible = false; return; } dir.set(...b.tip.map((v, i) => v - b.base[i])).normalize(); g.position.set(...b.base); g.quaternion.setFromUnitVectors(up, dir); this.mark(b.base.map((v, i) => v + (b.tip[i] - v) * .35), b.tip); },
    mark(a, b) {
      hist.unshift([...a, ...b]); hist.length = Math.min(hist.length, N); let moved = 0;
      for (let i = 0; i < N; i++) { const h = hist[Math.min(i, hist.length - 1)]; pos.set(h, i * 6); al[i * 2] = 0; al[i * 2 + 1] = (1 - i / (N - 1)); if (i) moved += Math.hypot(pos[i * 6 + 3] - pos[i * 6 - 3], pos[i * 6 + 4] - pos[i * 6 - 2]); }
      trail.visible = moved > .12; geo.attributes.position.needsUpdate = geo.attributes.a.needsUpdate = true;
    },
    clear() { hist = []; trail.visible = false; }
  };
}
