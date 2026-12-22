// 맵 2: 하늘 섬. 폭포 바위에서 나온 블록이 나무 물길을 타고 흘러온다
import * as THREE from 'three';
import { Bricks } from '../bricks.js';
import { Soft, seeded, water } from '../soft.js';
const W = { a: '#c98a4b', b: '#b5743a', c: '#8f5628', rope: '#ffe9b8' }, BLUE = '#1e90ff', ORANGE = '#ff8a1f';

export default {
  id: 'sky', name: '하늘 섬', color: '#6fd8ff', studs: false,
  look: { finish: { tint: [.88, .80, 1.14], haze: '#ffe3d6', zenith: '#6db4ff', low: -7 }, sky: ['#2c7bea', '#8fd3ff', '#ffe6d2'], fog: ['#dbe4f8', 28, 95], sun: [9, 11, 8], sunColor: '#ffe2ae', sunPower: 2.9, ambient: ['#cfe4ff', '#ffd9d2', 1.75] },
  build({ params }) {
    const far = new THREE.Group(), near = new THREE.Group(), lift = new THREE.Group(), tick = [], lane = params.laneSeparation / 2, flow = [];
    const plane = (w, h, mat, x, y, z, rx = 0, parent = far) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.x = rx; parent.add(m); return m; };
    const fallM = water(['#38b6ee', '#7fe0fa', '#ffffff']), streamM = water(['#1aa4e6', '#3cc4f2', '#dffaff']); const dripM = water(['#38b6ee', '#7fe0fa', '#ffffff'], true); flow.push([fallM, 1.5], [streamM, 1.1], [dripM, 1.3]);
    /** 위에서 휘어 떨어지는 폭포 */
    const fall = (x, y, z, w, h) => { const P = [[y + .03, z - 1], [y, z - .3], [y - .25, z + .05], [y - 1, z + .22], [y - h, z + .3]], pos = [], uv = [], idx = []; let L = 0; P.forEach(([a, b], i) => { if (i) L += Math.hypot(a - P[i - 1][0], b - P[i - 1][1]); for (const s of [0, 1]) { pos.push(x + (s - .5) * w, a, b); uv.push(s * w / 3, -L / 3); } if (i) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); far.add(new THREE.Mesh(g, fallM)); };

    const s = new Soft(11);
    // 정면의 폭포 바위와 그 위의 큰 나무
    s.rock([0, 0, -12.6], 5.6, 4.9, [[4.4, .8, '#6ddb57'], [4.1, .86, '#4fbf49'], [3.8, .8, '#4fbf49'], [3.7, .78, '#e5a878'], [2.2, .9, '#d8946a'], [.4, .96, '#c57f66'], [-1.6, 1, '#b07584'], [-4, .74, '#9470a0'], [-8, .22, '#7868a8'], [-9.5, .03, '#7868a8']], { n: 22, rough: .08, cap: '#6ddb57' });
    s.prop('tree_oak', [0, 4.35, -13.4], 6.4, .5, '#ff9ccb'); s.prop('rock_largeA', [2.6, 4.3, -11.2], 1.9, .4); s.prop('flower_yellowC', [-1.5, 4.4, -10.4], 2.6); s.prop('mushroom_redGroup', [1.3, 4.4, -10.2], 2.6, .8);
    fall(-3.3, 4.38, -9.5, 1.5, 15); fall(3.4, 4.38, -9.6, 1.3, 15);
    // 물길을 받치는 섬과 양옆 섬
    s.island(0, -2.6, -4.6, 3); s.prop('flower_yellowC', [-1.7, -2.6, -3.5], 2.4); s.prop('mushroom_redGroup', [1.8, -2.6, -3.6], 2); s.prop('rock_largeA', [0, -2.6, -4.4], 1.4);
    s.island(-6.6, -1.1, -4.6, 2.9); s.prop('tree_oak', [-7.5, -1.1, -5.4], 3.2, .5); s.prop('mushroom_redGroup', [-5.3, -1.1, -4], 2.6, .6); s.prop('flower_yellowC', [-6.3, -1.1, -3.1], 2.3, 1);
    s.island(6.8, -.7, -5.4, 2.8); s.prop('tree_pineRoundA', [7.8, -.7, -6.2], 3.1, .2, '#4cc98a'); s.prop('tree_pineRoundA', [6.3, -.7, -6.6], 2.3, 1, '#6bd66b'); s.prop('rock_largeA', [5.5, -.7, -4.6], 1.5, 1); s.prop('flower_yellowC', [6.7, -.7, -4], 2.3, .4);
    s.island(-7.4, -2.4, 3.6, 2.6); s.prop('tree_oak', [-8, -2.4, 3.2], 3, 2, '#ffc04d'); s.island(7.6, -2, 3.8, 2.5); s.prop('tree_oak', [8, -2, 3.6], 2.8, 1, '#ff9ccb');
    // 멀리 있는 섬들
    [[-15, 3.2, -21, 4.6, '#ff9ccb'], [15.5, 4.8, -22, 4.2, '#ffc04d'], [-24, -3, -30, 6, null], [25, -2, -30, 6.5, '#ff9ccb'], [-9, 9.5, -36, 3.6, null], [10, 12, -40, 4, '#ff9ccb'], [-27, 7, -8, 4, '#ffc04d'], [27, 6, -7, 4.2, null], [-13, 2, 22, 5, null], [14, 3, 21, 5, '#ff9ccb']].forEach(([x, y, z, r, tint], i) => {
      s.island(x, y, z, r); s.prop('tree_oak', [x - r * .3, y, z - r * .2], r * 1.25, i, tint); s.prop('tree_pineRoundA', [x + r * .42, y, z - r * .1], r * .85, i * 2, i % 2 ? '#4cc98a' : '#7fdc6a'); s.prop('rock_largeA', [x + r * .1, y, z + r * .4], r * .4, i); if (z < 0) fall(x + r * .1, y + .02, z + r * .76, r * .42, 16);
    });
    far.add(s.build());
    // 구름 바다. 그림자를 받지 않아 늘 환하다
    const c = new Soft(5); [[-9, -8.5, -13, 2], [9, -9.5, -12, 2.2], [0, -11, -22, 3], [-20, -8, -22, 2.8], [20, -8, -21, 2.8], [-32, -6, -40, 4], [0, -8, -48, 5], [32, -6, -40, 4], [-13, -9, 2, 2.2], [13, -9, 3, 2.3], [0, -10, 14, 3], [-20, 13, -40, 2.3], [21, 15, -44, 2.6], [-30, 14, -20, 1.8], [31, 13, -20, 1.8], [-3, -7.5, -30, 2.3], [-24, -8, 14, 3], [24, -8, 14, 3], [0, 14, 34, 3]].forEach(a => c.cloud(...a)); far.add(c.build(false));
    // 무지개
    const R = new Soft(1), cols = ['#ff6f7d', '#ffae52', '#ffe15a', '#7ee07a', '#5cc4ff', '#b18bff'].map(x => new THREE.Color(x)); for (let k = 0; k < 6; k++) for (let j = 0; j < 48; j++) { const a = (j / 48 * 1.5 - .25) * Math.PI, b = ((j + 1) / 48 * 1.5 - .25) * Math.PI, o = 20 - k * .62, i = o - .62, p = (r, t) => [Math.cos(t) * r, -4 + Math.sin(t) * r, -46]; R.quad(p(o, a), p(o, b), p(i, b), p(i, a), cols[k]); }
    const bow = R.build(false); bow.material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }); far.add(bow);
    // 열기구: 느리게 떠다니고, 맞히면 붕 뜬다
    const balloons = [[-5.6, 5.2, -15, .95, ['#ff5a5a', '#fff4e0']], [8.2, 6.4, -14.5, 1.15, ['#8b5bff', '#ffd84d']], [-12, 7.5, -12, .8, ['#1eb4ff', '#ffffff']], [17, 9, -30, 1.8, ['#ff8a1f', '#fff4e0']]].map(([x, y, z, k, col], i) => {
      const b = new Soft(2), cs = col.map(q => new THREE.Color(q)), n = 16, m = 10, at = (a, f) => { const t = Math.PI * a / m, r = Math.sin(t) * (t > 1.6 ? 1 - (t - 1.6) * .32 : 1), g = Math.PI * 2 * f / n; return [Math.cos(g) * r * 1.2, Math.cos(t) * 1.35, Math.sin(g) * r * 1.2]; };
      for (let a = 0; a < m; a++) for (let f = 0; f < n; f++) b.quad(at(a, f), at(a, f + 1), at(a + 1, f + 1), at(a + 1, f), cs[(f >> 1) % 2]);
      b.orb([0, -2.05, 0], [.34, .26, .34], W.a, W.c, 8, 5); const g = b.build(false); g.position.set(x, y, z); g.scale.setScalar(k); far.add(g); return { g, y, i, x };
    });
    let cheer = 0, kick = 0; tick.push((t, dt) => { cheer = Math.max(0, cheer - dt); kick += ((cheer > 0 ? 1 : 0) - kick) * Math.min(1, dt * 3); balloons.forEach(({ g, y, x, i }) => { g.position.y = y + Math.sin(t * .5 + i * 2) * .35 + kick * .9; g.position.x = x + Math.sin(t * .17 + i) * .8; g.rotation.y = t * .12 + i; }); });
    // 꽃잎: 늘 조금 날리고, 맞히면 물길에서 솟구친다
    const N = 90, r = seeded(9), petals = new THREE.InstancedMesh(new THREE.CircleGeometry(.055, 5).scale(1, .65, 1), new THREE.MeshBasicMaterial({ color: '#ffb0d6', side: THREE.DoubleSide }), N), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    const seed = Array.from({ length: N }, () => [r() * 14 - 7, r() * 7, r() * 10 - 11, r() * 6, (r() - .5) * 3, 2 + r() * 2.4, (r() - .5) * 2]); let shot = 9; petals.frustumCulled = false; lift.add(petals);
    tick.push((t, dt) => { shot += dt; seed.forEach(([x, y, z, p, vx, vy, vz], i) => {
      if (i < 40) P.set(Math.sign(x) * (2.6 + Math.abs(x) * .8) + Math.sin(t * .6 + p) * .7, ((y - t * .35) % 7 + 7) % 7 - 1.5, z + Math.cos(t * .5 + p) * .5); else if (shot < 1.9) P.set((i % 2 ? 1 : -1) * 1.45 + vx * shot * .5, .9 + vy * shot - 1.7 * shot * shot, -2.6 + vz * shot); else P.set(0, -90, 0);
      petals.setMatrixAt(i, M.compose(P, Q.setFromEuler(E.set(t * 2 + p, t * 1.4 + p, p)), one)); }); petals.instanceMatrix.needsUpdate = true; });

    // 나무 물길
    const Y = 1.6 + params.answerHeight - params.answerWidth * .43 - .03, h = new Bricks(), o = { stud: 0, under: true };
    for (const k of [-1, 1]) {
      const x = k * lane, col = k < 0 ? BLUE : ORANGE;
      for (const e of [-1, 1]) for (let i = 0; i < 4; i++) h.add(x + e * .47, Y - .13, -2.18 - i * 1.45, .08, .17, 1.43, i % 2 ? W.a : W.b, o);
      h.add(x, Y - .2, -4.35, .94, .08, 5.8, W.c, o); for (let i = 0; i < 3; i++) { h.add(x, Y - .3, -2.1 - i * 2.2, 1.12, .1, .16, W.c, o); h.add(x, Y - 3.95, -2.1 - i * 2.2, .16, 3.65, .16, W.b, o); }
      // 나오는 문: 색 천을 두른 나무틀
      h.add(x, Y - .05, -7.6, 1.02, 1.1, .4, '#20264a', o); for (const e of [-1, 1]) h.add(x + e * .56, Y - .25, -7.4, .16, 1.42, .3, W.b, o); h.add(x, Y + 1.1, -7.38, 1.4, .2, .36, W.a, o); for (let i = 0; i < 4; i++) h.add(x - .39 + i * .26, Y + .86, -7.2, .24, i % 2 ? .22 : .3, .04, i % 2 ? '#ffffff' : col, o);
      const w = plane(.86, 5.85, streamM, x, Y - .035, -4.35, -Math.PI / 2, lift); w.geometry.attributes.uv.array.forEach((v, i, a) => { if (i % 2 === 0) a[i] = v * .55; else a[i] = v * 2.2; });
      const d = plane(.86, 1.3, dripM, x, Y - .69, -1.43, 0, lift); d.geometry.attributes.uv.array.forEach((v, i, a) => { if (i % 2 === 0) a[i] = v * .5; });
    }
    // 문제판을 거는 통나무 문
    for (const k of [-1, 1]) { h.add(k * 1.58, -2.6, -3.42, .22, 5.6, .22, W.b, o); h.add(k * 1.58, 2.35, -3.42, .27, .1, .27, W.rope, o); h.add(k * 1.58, .4, -3.42, .27, .1, .27, W.rope, o); h.add(k * 1.02, 2.56, -3.36, .05, .28, .05, W.rope, o); }
    h.add(0, 2.86, -3.42, 3.9, .2, .26, W.a, o); h.add(0, 3.06, -3.42, 4.2, .1, .36, '#ff5a5a', o); h.add(0, 2.58, -3.42, 2.5, .05, .06, W.rope, o); lift.add(h.build());
    tick.push((t, dt, sp) => flow.forEach(([m, v]) => { m.uniforms.t.value = (m.uniforms.t.value + dt * v * (m === streamM ? sp * 1.4 : 1)) % 1000; }));

    // 발판: 널빤지 갑판
    const d = new Bricks(); for (let i = 0; i < 11; i++) d.add(-2 + i * .4, -.12, .5, .385, .12, 3, i % 3 === 0 ? W.b : i % 3 === 1 ? W.a : '#d49a5c', { stud: 0 }); for (const z of [-.9, 1.9]) d.add(0, -.3, z, 4.5, .18, .2, W.c, o);
    for (const x of [-2.1, 2.1]) for (const z of [-.88, .5, 1.88]) { d.add(x, 0, z, .14, .5, .14, W.b, { stud: 0 }); d.add(x, .5, z, .18, .06, .18, '#ff5a5a', { stud: 0 }); } for (const x of [-2.1, 2.1]) d.add(x, .36, .5, .04, .04, 2.7, W.rope, o); near.add(d.build());
    const under = new Soft(21); under.island(0, -.42, .6, 3.1, { depth: .9 }); near.add(under.build());
    return { far, near, lift, tick: (...a) => tick.forEach(f => f(...a)), cheer: () => { cheer = 1; shot = 0; } };
  }
};
