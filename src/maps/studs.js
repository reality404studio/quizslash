// 맵 1: 스터드 랜드. 문제 공장에서 나온 블록이 용암 위 컨베이어를 타고 온다
import * as THREE from 'three';
import { Bricks, realStuds } from '../bricks.js';

const C = { grass: '#4fc34a', grass2: '#35b83c', red: '#f23b3b', orange: '#ff8a1f', yellow: '#ffd21f', blue: '#1e90ff', sky: '#35c4ff', purple: '#8b4dff', pink: '#ff5fb0', white: '#ffffff', dark: '#2b2f4a', grey: '#aab2c8', wood: '#a8622f' };
const RAIN = [C.red, C.orange, C.yellow, '#46d160', C.sky, C.purple, C.pink];

export default {
  id: 'studs', name: '스터드 랜드', color: C.grass,
  look: { finish: { tint: [.80, .84, 1.16], haze: '#bfe6ff', zenith: '#3f9dff' }, sky: ['#1583ff', '#7fd2ff', '#d8f5ff'], fog: ['#a9e2ff', 40, 120], sun: [6, 11, 11], sunColor: '#fff6e2', sunPower: 2.3, ambient: ['#ffffff', '#f3ecff', 2] },
  build({ params }) {
    const far = new THREE.Group(), near = new THREE.Group(), lift = new THREE.Group(), tick = [], lane = params.laneSeparation / 2;
    const b = new Bricks();
    // 땅과 용암
    for (const s of [-1, 1]) b.add(s * 27, -2.2, -14, 48, 1, 90, C.grass, { stud: 1 });
    b.add(0, -2.2, -34, 6, 1, 50, C.grass, { stud: 1 }); b.add(0, -2.2, 17, 6, 1, 27, C.grass, { stud: 1 });
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) b.add(s * 3.25, -1.2, 2.6 - i * 1.5, .5, .5, 1.44, i % 2 ? C.white : C.red, { stud: .5 });
    // 용암 위 징검다리
    [[-1.9, -2.6, C.sky], [1.8, -3.8, C.yellow], [-1.7, -5.4, C.pink], [2, -6.4, '#46d160']].forEach(([x, z, c]) => b.add(x, -1.9, z, 1, .55, 1, c));
    // 문제 공장
    b.add(0, -1.2, -9.4, 7, 5.2, 4, C.purple, { stud: .5 }); b.add(0, 4, -9.4, 7.5, .5, 4.5, C.yellow); b.add(0, 4.5, -9.8, 5, 1, 3, C.pink); b.add(0, 5.5, -9.8, 5.5, .5, 3.5, C.white);
    for (const s of [-1, 1]) { b.add(s * 3.1, -1.2, -7.2, .8, 5.7, .8, C.yellow); b.add(s * 2.6, 6, -10.4, .9, 2.4, .9, C.red); b.add(s * 2.6, 7.4, -10.4, 1, .5, 1, C.white); }
    for (let i = 0; i < 7; i++) b.add(-2.4 + i * .8, 3.35, -7.36, .7, .5, .12, RAIN[i], { stud: 0 });
    // 양옆 놀이 땅: 색색 받침과 작은 집
    [[-7.5, -4, C.sky], [7.5, -4, C.pink], [-9, -11.5, C.yellow], [9.2, -11.5, C.orange], [-8, 4, C.red], [8, 4, C.purple]].forEach(([x, z, c], i) => {
      const s = Math.sign(x); b.add(x, -1.2, z, 6, .5, 5.5, c); b.add(x, -.7, z, 5, .25, 4.5, C.white);
      if (i < 4) { const X = x + s * 1.2, Z = z - .9; b.add(X, -.45, Z, 2.4, 1.9, 2, RAIN[(i * 2 + 1) % 7]); b.add(X, 1.45, Z, 3, .5, 2.5, RAIN[(i * 2 + 4) % 7]); b.add(X, 1.95, Z, 2, .5, 1.5, RAIN[(i * 2 + 4) % 7]); b.add(X - s * 1.21, -.45, Z, .1, 1.2, .7, C.dark, { stud: 0 }); b.add(X, .4, Z + 1.01, .7, .6, .1, '#c9f2ff', { stud: 0 }); }
    });
    // 나무
    const tree = (x, z, s = 1, c = C.grass2) => { b.add(x, -1.2, z, .6 * s, 1.6 * s, .6 * s, C.wood, { stud: 0 }); b.add(x, -1.2 + 1.5 * s, z, 2.4 * s, 1 * s, 2.4 * s, c, { stud: .5, under: true }); b.add(x, -1.2 + 2.5 * s, z, 1.6 * s, .9 * s, 1.6 * s, c); b.add(x, -1.2 + 3.4 * s, z, .8 * s, .6 * s, .8 * s, c); };
    tree(-5.2, -12.6, .95, '#7bdc4c'); tree(5.4, -13.2, 1.05); tree(-13, -7, 1.5); tree(13.4, -6, 1.4, '#7bdc4c'); tree(-14.5, -16, 1.9, '#7bdc4c'); tree(15, -17, 2); tree(-6.4, -17, 1.6); tree(6.8, -18, 1.7, '#7bdc4c'); tree(-12.5, 2, 1.4); tree(12.8, 1, 1.5);
    // 뒤쪽 계단산과 점프맵 탑
    const hill = (x, z, w, n, c) => { for (let i = 0; i < n; i++) b.add(x, -1.2 + i * 1.6, z, w * (1 - i / n) + 1.5, 1.6, w * .8 * (1 - i / n) + 1.5, i === n - 1 ? C.white : c[i % 2], { stud: 1 }); };
    hill(-24, -30, 15, 6, [C.grass, C.grass2]); hill(25, -33, 17, 7, [C.grass2, C.grass]); hill(-7, -46, 20, 5, ['#58cf6b', C.grass]); hill(34, -8, 12, 4, [C.grass, C.grass2]); hill(-34, -6, 13, 5, [C.grass2, C.grass]);
    b.add(12.5, -1.2, -26, 2.5, 17, 2.5, C.grey, { stud: .5 }); for (let i = 0; i < 26; i++) { const a = i * .62; b.add(12.5 + Math.cos(a) * 3.1, -.6 + i * .66, -26 + Math.sin(a) * 3.1, 1.9, .4, 1.9, RAIN[i % 7], { yaw: -a, under: true }); }
    b.add(12.5, 15.8, -26, 4.5, .5, 4.5, C.yellow, { under: true }); b.add(12.5, 16.3, -26, .25, 3, .25, C.white, { stud: 0 }); b.add(13.4, 18.2, -26, 1.8, 1.1, .15, C.red, { stud: 0 });
    // 뒤돌아봤을 때: 언덕, 나무, 무지개 계단
    hill(-15, 25, 12, 4, [C.grass2, C.grass]); hill(17, 27, 14, 5, [C.grass, C.grass2]); tree(-6, 11, 1.4, '#7bdc4c'); tree(7, 13, 1.7); tree(-10.5, 14, 1.8); tree(12.5, 10, 1.3, '#7bdc4c');
    for (let i = 0; i < 7; i++) b.add(-2.4 + i * .9, -1.2, 15 + i * .8, 2, .6 + i * .6, 1.6, RAIN[i]);
    // 떠 있는 섬
    [[-15, 8.5, -27, 1], [21, 10.5, -21, .8], [-26, 12, -14, .9]].forEach(([x, y, z, s]) => { b.add(x, y, z, 6 * s, 1 * s, 5 * s, C.grass, { stud: .5, under: true }); b.add(x, y - 1.1 * s, z, 4.4 * s, 1.1 * s, 3.6 * s, C.wood, { stud: 0, under: true }); b.add(x, y - 2 * s, z, 2.4 * s, .9 * s, 2 * s, '#8a4f26', { stud: 0, under: true }); b.add(x - 1.2 * s, y + s, z, .5 * s, 1.4 * s, .5 * s, C.wood, { stud: 0 }); b.add(x - 1.2 * s, y + 2.2 * s, z, 2 * s, 1.3 * s, 2 * s, C.pink, { under: true }); });
    // 네모 구름
    const cloud = (x, y, z, s) => { b.add(x, y, z, 6 * s, 1.2 * s, 2.6 * s, C.white, { stud: 0, under: true }); b.add(x - .8 * s, y + 1.1 * s, z, 2.8 * s, 1.1 * s, 2 * s, C.white, { stud: 0, under: true }); b.add(x + 1.9 * s, y + .5 * s, z + .5 * s, 2.4 * s, 1.2 * s, 2.2 * s, C.white, { stud: 0, under: true }); };
    cloud(-10, 13, -38, 1.3); cloud(5, 17, -44, 1.7); cloud(27, 18, -40, 1.6); cloud(-33, 17, -34, 1.7); cloud(-24, 15, 14, 1.4); cloud(25, 14, 16, 1.4); cloud(0, 16, 30, 1.6);
    far.add(b.build());

    // 용암: 네모칸이 제각각 일렁인다
    const lava = new THREE.Mesh(new THREE.PlaneGeometry(6, 13).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u;uniform float t;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}
        void main(){vec2 p=u*2.,c=floor(p),f=fract(p);float k=.5+.5*sin(t*1.3+h(c)*40.);vec3 a=mix(vec3(.93,.16,.06),vec3(1.,.55,.08),k);float e=max(abs(f.x-.5),abs(f.y-.5));a=mix(a,a*1.18+.04,smoothstep(.3,.42,e));a*=1.-.22*smoothstep(.45,.5,e);gl_FragColor=vec4(a,1.);}` }));
    lava.position.set(0, -1.62, -2.5); far.add(lava); tick.push(t => { lava.material.uniforms.t.value = t; });
    // 공장 출구와 컨베이어: 눈높이에 맞춰 함께 오르내린다
    const h = new Bricks(), Y = 1.6 + params.answerHeight - params.answerWidth * .43 - .03;
    for (const s of [-1, 1]) {
      const x = s * lane, c = s < 0 ? C.blue : C.orange;
      h.add(x, Y - .1, -7.32, 1.2, 1.15, .16, c, { stud: 0 }); h.add(x, Y, -7.22, .92, .9, .02, '#1b1534', { stud: 0 }); h.add(x, Y + 1.05, -7.1, 1.3, .16, .5, C.white, { stud: .25 });
      h.add(x, Y - .2, -4.35, .98, .16, 5.8, C.dark, { stud: 0, under: true });
      for (const e of [-1, 1]) h.add(x + e * .46, Y - .12, -4.35, .09, .15, 5.86, c, { stud: 0, under: true });
      for (let i = 0; i < 3; i++) h.add(x, Y - 2.95, -2.2 - i * 2, .2, 2.75, .2, C.white, { stud: 0 });
    }
    // 문제판을 거는 문틀
    for (const s of [-1, 1]) { h.add(s * 1.55, -1.7, -3.42, .2, 4.5, .2, C.yellow, { stud: 0 }); h.add(s * 1.55, 2.8, -3.42, .34, .2, .34, C.red, { stud: .17 }); }
    h.add(0, 2.64, -3.42, 2.9, .12, .14, C.yellow, { stud: 0, under: true });
    lift.add(h.build());
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const q = cv.getContext('2d'); q.fillStyle = '#4a5072'; q.fillRect(0, 0, 64, 64); q.strokeStyle = '#7d86b0'; q.lineWidth = 9; q.beginPath(); q.moveTo(8, 22); q.lineTo(32, 42); q.lineTo(56, 22); q.stroke();
    const belt = new THREE.CanvasTexture(cv); belt.colorSpace = THREE.SRGBColorSpace; belt.wrapS = belt.wrapT = THREE.RepeatWrapping; belt.repeat.set(2, 13); belt.anisotropy = 4;
    const bm = new THREE.MeshLambertMaterial({ map: belt }), bg = new THREE.PlaneGeometry(.84, 5.8).rotateX(-Math.PI / 2);
    for (const s of [-1, 1]) { const m = new THREE.Mesh(bg, bm); m.position.set(s * lane, Y - .035, -4.35); m.receiveShadow = true; lift.add(m); }
    tick.push((t, dt, s) => { belt.offset.y = (belt.offset.y + dt * s * 2.2) % 1; });
    // 돌아가는 물음표 상자와 동전
    const sign = new THREE.Group(), box = new Bricks().add(0, -.8, 0, 1.6, 1.6, 1.6, C.yellow, { stud: .4, under: true }).build(); sign.add(box);
    const qc = document.createElement('canvas'); qc.width = qc.height = 128; const k = qc.getContext('2d'); k.fillStyle = '#fff'; [[36, 22, 56, 16], [28, 34, 18, 18], [82, 34, 18, 28], [58, 58, 28, 16], [56, 66, 18, 18], [56, 92, 18, 18]].forEach(r => k.fillRect(...r));
    const qt = new THREE.CanvasTexture(qc); qt.colorSpace = THREE.SRGBColorSpace; const qm = new THREE.MeshBasicMaterial({ map: qt, transparent: true });
    for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), qm); f.rotation.y = i * Math.PI / 2; f.position.set(Math.sin(f.rotation.y) * .81, 0, Math.cos(f.rotation.y) * .81); sign.add(f); }
    sign.position.set(0, 7.3, -9.8); far.add(sign); tick.push(t => { sign.rotation.y = t * .7; sign.position.y = 7.3 + Math.sin(t * 1.6) * .18; });
    const coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(.3, .3, .1, 18).rotateX(Math.PI / 2), new THREE.MeshPhongMaterial({ color: '#ffc91a', shininess: 90, specular: 0x886622 }), 14), M = new THREE.Matrix4(), R = new THREE.Matrix4();
    const spot = i => { const s = i % 2 ? 1 : -1, j = i >> 1; return [s * (4.05 + (j % 2) * .5), -.25 + (j % 3) * .2, .2 - j * 1.6]; };
    coins.frustumCulled = false; far.add(coins); tick.push(t => { for (let i = 0; i < 14; i++) { const [x, y, z] = spot(i); coins.setMatrixAt(i, M.makeTranslation(x, y + Math.sin(t * 2 + i) * .08, z).multiply(R.makeRotationY(t * 2 + i * .5))); } coins.instanceMatrix.needsUpdate = true; });
    // 구경하는 네모 친구들: 맞히면 뛰어오른다
    const pals = [[-3.25, -1.9], [3.25, -2.2], [-3.25, -3.6], [3.25, -4.1], [-3.25, -5.5], [3.25, -6], [-5.6, -2.8], [5.7, -2.7], [-6.9, -2.6], [7, -2.4]].map(([x, z], i) => {
      const s = Math.abs(x) < 4 ? .42 + (i % 3) * .05 : .6 + (i % 2) * .15, p = new Bricks().add(0, 0, 0, s, s * 1.1, s, RAIN[(i * 3 + 2) % 7], { stud: s / 2, under: true });
      for (const e of [-1, 1]) { p.add(e * s * .2, s * .52, s * .5, s * .22, s * .3, .03, C.white, { stud: 0 }); p.add(e * s * .2, s * .54, s * .52, s * .1, s * .18, .03, C.dark, { stud: 0 }); p.add(e * s * .24, -.08, 0, s * .2, .1, s * .3, C.dark, { stud: 0 }); }
      p.add(0, s * .22, s * .51, s * .3, s * .08, .02, C.dark, { stud: 0 }); for (const e of [-1, 1]) p.add(e * s * .17, s * .28, s * .51, s * .08, s * .09, .02, C.dark, { stud: 0 });
      const g = p.build(); g.position.set(x, Math.abs(x) < 4 ? -.62 : -.37, z); g.rotation.y = Math.atan2(-x, 1 - z); far.add(g); return { g, y: g.position.y, i };
    });
    let cheer = 0; tick.push((t, dt) => { cheer = Math.max(0, cheer - dt); pals.forEach(({ g, y, i }) => { const a = cheer > 0 ? Math.abs(Math.sin(t * 8 + i)) * .55 * Math.min(1, cheer) : Math.max(0, Math.sin(t * 1.7 + i * 2.1) - .9) * .8; g.position.y = y + a; g.scale.y = 1 + (a > .02 ? .06 : Math.sin(t * 3 + i) * .02); }); });

    // 발판
    const W = 4.4, D = 3, pad = new Bricks(); pad.add(0, -.3, .5, W, .25, D, C.sky, { stud: 0, under: true }); pad.add(0, -1.7, .5, W - .6, 1.4, D - .6, C.white, { stud: 0 });
    near.add(pad.build()); const st = [], rim = []; for (let i = 0; i < 18; i++) for (let j = 0; j < 12; j++) (i === 0 || i === 17 || j === 0 || j === 11 ? rim : st).push([-W / 2 + (i + .5) * W / 18, -.05, .5 - D / 2 + (j + .5) * D / 12]);
    near.add(realStuds(st, C.sky), realStuds(rim, C.yellow));
    return { far, near, lift, tick: (t, dt, speed) => tick.forEach(f => f(t, dt, speed)), cheer: () => { cheer = 1.4; } };
  }
};
