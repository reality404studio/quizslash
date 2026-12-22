// 맵 3: 슬래시 아레나. 포털에서 나온 블록이 빛 레일을 타고, 관중석에 파도가 친다
import * as THREE from 'three';
import { Bricks } from '../bricks.js';
import { seeded } from '../soft.js';
import { panel } from '../text.js';
import { FINISH } from '../finish.js';
const C = { white: '#f7f9ff', pale: '#cfd9f2', navy: '#24305e', deep: '#161d40', blue: '#1e90ff', orange: '#ff8a1f', lime: '#c6ff3d', pink: '#ff4f8b', gold: '#ffd21f' };

export default {
  id: 'arena', name: '슬래시 아레나', color: '#ffb14a', studs: false,
  look: { finish: { tint: [.78, .84, 1.2], haze: '#bfe4ff', zenith: '#3c8bff' }, sky: ['#1a56e0', '#4fb4ff', '#c4f0ff'], fog: ['#a8dcff', 45, 130], sun: [5, 13, 9], sunColor: '#ffffff', sunPower: 2.2, ambient: ['#f4f8ff', '#cfd8ff', 1.95] },
  build({ params }) {
    const far = new THREE.Group(), near = new THREE.Group(), lift = new THREE.Group(), tick = [], lane = params.laneSeparation / 2, o = { stud: 0, under: true }, p = { stud: 0 }, r = seeded(4);
    const b = new Bricks(), T = { value: 0 }, CH = { value: 0 };
    // 경기장 바닥: 선과 가운데 원, 가로지르는 슬래시
    const court = new THREE.Mesh(new THREE.PlaneGeometry(17, 30).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { t: T, ch: CH, uGloss: FINISH.uGloss }, vertexShader: 'varying vec2 u;varying vec3 wp;void main(){u=position.xz;wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u;varying vec3 wp;uniform float t,ch,uGloss;float ln(float d,float w){float a=fwidth(d);return 1.-smoothstep(w,w+a,abs(d));}
      void main(){vec2 p=u;vec2 c=floor(p/1.);float k=mod(c.x+c.y,2.);vec3 q=mix(vec3(.105,.15,.36),vec3(.125,.18,.42),k);float side=smoothstep(-.02,.02,p.x);vec3 team=mix(vec3(.12,.56,1.),vec3(1.,.54,.12),side);
      q=mix(q,team*.62,.32*smoothstep(1.,8.,abs(p.x)));float d=length(p-vec2(0.,1.5));float s=abs((p.x)+(p.y-1.5)*.55);
      q=mix(q,vec3(.97),max(max(ln(d-4.4,.09),ln(p.x,.045)*step(4.4,d)),max(ln(abs(p.x)-7.6,.07),0.)));q=mix(q,vec3(.78,1.,.24),(1.-smoothstep(.34,.37,s))*step(d,3.9));
      float w=fract(d*.16-t*.35);q+=team*ch*.6*smoothstep(.75,1.,w);vec3 V=normalize(cameraPosition-wp);float fr=pow(1.-V.y,3.);q=mix(q,mix(vec3(.62,.82,1.),team,.55*smoothstep(1.5,7.,abs(p.x))),uGloss*(.02+.5*fr));gl_FragColor=vec4(q,1.);}` })); court.position.set(0, -1.2, -5.5); far.add(court);
    // 관중석 넷. 앞줄 난간은 팀 색
    const seats = [], ROWS = 7; const stand = (cx, cz, len, yaw, team) => {
      const co = Math.cos(yaw), si = Math.sin(yaw), at = (x, z) => [cx + co * x + si * z, cz - si * x + co * z]; let [x, z] = at(0, .5); b.add(x, -1.2, z, len, 1.5, .3, team || C.pink, { ...p, yaw }); [x, z] = at(0, .33); b.add(x, .32, z, len, .12, .12, C.white, { ...o, yaw });
      for (let i = 0; i < ROWS; i++) { [x, z] = at(0, -.3 - i * 1.05); b.add(x, -1.2, z, len, 1 + i * .62, 1.05, i % 2 ? C.pale : C.white, { ...p, yaw }); for (let k = 0; k < len / .72 - 1; k++) if (r() > .1) { const u = -len / 2 + .7 + k * .72 + (r() - .5) * .12, [sx, sz] = at(u, -.25 - i * 1.05); seats.push([sx, -.2 + i * .62, sz, yaw, .85 + r() * .3, team || (sx < 0 ? C.blue : C.orange), r()]); } }
      [x, z] = at(0, -.3 - ROWS * 1.05); b.add(x, -1.2, z, len, 7.4, .5, C.navy, { ...p, yaw }); for (let i = 0; i < 6; i++) { [x, z] = at(-len / 2 + len / 12 + i * len / 6, .02 - ROWS * 1.05); b.add(x, 4.6, z, len / 6 - .4, 1.1, .1, i % 2 ? C.white : team || C.pink, { ...p, yaw }); }
    };
    stand(-8.6, -5, 24, Math.PI / 2, C.blue); stand(8.6, -5, 24, -Math.PI / 2, C.orange); stand(0, -18.4, 15, 0, null); stand(0, 9.6, 15, Math.PI, null);
    // 모서리 탑과 조명
    for (const x of [-12.4, 12.4]) for (const z of [-21.5, 12]) { b.add(x, -1.2, z, 4.4, 11, 4.4, C.white, p); b.add(x, 9.8, z, 5, .5, 5, C.lime, o); b.add(x, 10.3, z, 3, 1.6, 3, C.navy, p); const k = Math.sign(x); for (let i = 0; i < 3; i++) b.add(x - k * (1.4 - i * 1.4), 7.6, z + (z < 0 ? 2.25 : -2.25), 1.1, 1.1, .16, '#fffbe0', p); for (let i = 0; i < 4; i++) b.add(x, .6 + i * 1.6, z + (z < 0 ? 2.22 : -2.22), 3.4, .5, .1, x < 0 ? C.blue : C.orange, p); }
    // 정면 문: 비스듬히 잘린 두 기둥 사이로 전광판이 보인다
    for (const k of [-1, 1]) { const c = k < 0 ? C.blue : C.orange; b.add(k * 3.7, -1.2, -9.6, 1.5, 5.2, 2.2, C.white, p); b.add(k * 3.7, 4, -9.6, 1.9, .35, 2.6, c, o); b.add(k * 3.7, 4.35, -9.6, 1.1, 1.5, 1.4, C.navy, p); for (let i = 0; i < 5; i++) b.add(k * 3.7, -.7 + i * .9, -8.46, 1, .5 - i * .07, .1, c, p); }
    b.add(0, -1.2, -9.8, 5.9, 1.4, 2, C.navy, p); b.add(0, .2, -9.8, 6.1, .16, 2.2, C.lime, o);
    // 전광판 틀
    for (const k of [-1, 1]) b.add(k * 3.6, 3, -17.3, .6, 4.2, .6, C.navy, p); b.add(0, 6, -17.4, 11.4, 5.4, .8, C.navy, o); b.add(0, 11.4, -17.4, 11.8, .35, 1.1, C.lime, o); b.add(0, 5.7, -17.4, 11.8, .3, 1.1, C.pink, o);
    far.add(b.build());
    const big = panel(10.6, 2.9, { bg: '#0d1330', fg: '#ffffff', edge: '#4a5aa8', radius: .08, border: .025, size: .8, density: 96 }), sub = panel(10.6, 1.5, { bg: '#0d1330', fg: C.lime, edge: '#4a5aa8', radius: .12, border: .04, size: .62, density: 96 }); big.position.set(0, 9.7, -16.96); sub.position.set(0, 7.2, -16.96); far.add(big, sub); let shown = 0, wait = 0;
    tick.push((t, dt, sp, g) => { if (!g || (wait -= dt) > 0) return; dt = .1; wait = .1; if (g.state !== 'ready') { shown += (g.score - shown) * Math.min(1, dt * 7); if (Math.abs(g.score - shown) < 1 || g.score < shown) shown = g.score; big.userData.set(Math.round(shown).toLocaleString('ko')); sub.userData.set(g.state === 'finished' ? `최대 ${g.maxCombo}콤보` : g.practice ? '연습 경기' : g.combo > 1 ? `${g.combo}콤보!` : '둘 중 하나를 베어라'); } else { shown = 0; big.userData.set('SLASH!'); sub.userData.set('다음 선수 입장'); } });
    // 관중: 자리마다 박자가 다르고, 맞히면 파도를 탄다. 움직임은 GPU가 계산한다
    const body = new Bricks().add(0, 0, 0, .4, .46, .3, '#ffffff', o).add(0, .48, 0, .3, .28, .28, '#ffffff', o), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(body.side.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(body.side.n, 3));
    const cm = new THREE.MeshLambertMaterial(); cm.onBeforeCompile = s => { s.uniforms.t = T; s.uniforms.ch = CH; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float t,ch;attribute float ph;varying float vH;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vH=step(.47,position.y);vec3 seat=instanceMatrix[3].xyz;float wave=max(0.,sin(t*7.-abs(seat.x)*.25+seat.z*.45));transformed.y+=max(0.,sin(t*(2.+ph*1.6)+ph*40.))*.05+ch*wave*.6;`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.78,.55),vH);'); };
    const crowd = new THREE.InstancedMesh(geo, cm, seats.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), col = new THREE.Color(), ph = new Float32Array(seats.length);
    seats.forEach(([x, y, z, yaw, s, c, f], i) => { crowd.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromAxisAngle(up, yaw), S.setScalar(s))); col.set(f < .16 ? C.white : f < .26 ? C.gold : f < .34 ? C.pink : c); crowd.setColorAt(i, col); ph[i] = f; }); geo.setAttribute('ph', new THREE.InstancedBufferAttribute(ph, 1)); crowd.frustumCulled = false; far.add(crowd);
    // 깃발
    const flagM = (c, k) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: T, c: { value: new THREE.Color(c) }, k: { value: k } }, vertexShader: 'uniform float t,k;varying vec2 u;varying float s;void main(){u=uv;vec3 p=position;float a=uv.x*5.-t*4.+k;p.z+=sin(a)*.22*uv.x;s=cos(a)*uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'uniform vec3 c;varying vec2 u;varying float s;void main(){float d=abs(u.x-.5+(u.y-.5)*.35);vec3 q=mix(vec3(1.),c,step(.09,d));gl_FragColor=vec4(q*(.9+.14*s),1.);\n#include <colorspace_fragment>\n}' });
    const poles = new Bricks(); [[-16.2, -14], [-16.2, -5], [-16.2, 4], [16.2, -14], [16.2, -5], [16.2, 4]].forEach(([x, z], i) => { poles.add(x, 6, z, .16, 5, .16, C.white, p); const f = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.7, 14, 1).translate(1.5, 0, 0), flagM(x < 0 ? C.blue : C.orange, i)); f.position.set(x, 10, z); f.rotation.y = x < 0 ? .5 : Math.PI - .5; far.add(f); }); far.add(poles.build());

    // 빛 레일과 포털
    const Y = 1.6 + params.answerHeight - params.answerWidth * .43 - .03, h = new Bricks(), RUN = { value: 0 };
    const lit = (c, frag) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: RUN, c: { value: new THREE.Color(c) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t;uniform vec3 c;varying vec2 u;void main(){${frag}\n#include <colorspace_fragment>\n}` });
    for (const k of [-1, 1]) {
      const x = k * lane, c = k < 0 ? C.blue : C.orange;
      h.add(x, Y - .24, -4.35, .98, .16, 5.8, C.navy, o); for (const e of [-1, 1]) h.add(x + e * .47, Y - .14, -4.35, .08, .13, 5.84, C.white, o); for (let i = 0; i < 2; i++) { h.add(x, Y - 2.75, -2.6 - i * 3.4, .3, 2.5, .3, C.white, p); h.add(x, Y - .34, -2.6 - i * 3.4, .7, .1, .5, c, o); }
      const rail = new THREE.Mesh(new THREE.PlaneGeometry(.84, 5.8).rotateX(-Math.PI / 2), lit(c, 'float v=(1.-u.y)*9.-t*2.2+abs(u.x-.5)*1.4;float a=smoothstep(.5,.56,fract(v))*(1.-smoothstep(.9,.96,fract(v)));float e=smoothstep(.4,.44,abs(u.x-.5));vec3 q=mix(c*.32,mix(c,vec3(1.),.45),a*(1.-e));gl_FragColor=vec4(mix(q,vec3(1.),e*.85),1.);')); rail.position.set(x, Y - .07, -4.35); lift.add(rail);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.62, .1, 8, 6).rotateZ(Math.PI / 6), new THREE.MeshPhongMaterial({ color: C.white, flatShading: true, shininess: 60 })); ring.position.set(x, Y + .42, -7.25); const disc = new THREE.Mesh(new THREE.CircleGeometry(.6, 6).rotateZ(Math.PI / 6), lit(c, 'vec2 p=u-.5;float r=length(p)*2.,a=atan(p.y,p.x);float s=sin(a*3.+r*9.+t*5.);vec3 q=mix(c*.35,c,smoothstep(-.2,.3,s));q=mix(q,vec3(1.),smoothstep(.75,.95,s)*.8+smoothstep(.35,0.,r));gl_FragColor=vec4(q,1.);')); disc.position.set(x, Y + .42, -7.27); lift.add(ring, disc);
    }
    for (const k of [-1, 1]) { const c = k < 0 ? C.blue : C.orange; h.add(k * 1.56, -1.2, -3.42, .24, 3.9, .24, C.white, p); h.add(k * 1.56, 2.7, -3.42, .34, .18, .34, c, o); h.add(k * 1.56, .1, -3.28, .1, 2.3, .05, c, o); h.add(k * 1.56, -1.2, -3.42, .6, .3, .6, C.navy, p); } h.add(0, 2.66, -3.42, 2.9, .1, .14, C.white, o); lift.add(h.build());
    tick.push((t, dt, sp) => { T.value = t; RUN.value = (RUN.value + dt * (.35 + sp * .75)) % 1000; CH.value = Math.max(0, CH.value - dt * .55); });
    // 색종이
    const N = 120, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(.09, .055), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N), cs = [C.blue, C.orange, C.lime, C.pink, C.gold, C.white], E = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), fly = Array.from({ length: N }, (_, i) => { conf.setColorAt(i, col.set(cs[i % 6])); return [(r() - .5) * 2.4 - (i % 2 ? 1 : -1) * .7, 5 + r() * 3.4, (r() - .5) * 2.4, r() * 6]; }); let shot = 9; conf.frustumCulled = false; conf.visible = false; lift.add(conf);
    tick.push((t, dt) => { shot += dt; if (!(conf.visible = shot < 2.4)) return; fly.forEach(([x, y, z, f], i) => { const d = (1 - Math.exp(-shot * 2.2)) / 2.2; P.set((i % 2 ? 1 : -1) * 2.3 + x * d * 2.2, .2 + y * d - .75 * shot * shot, -3.6 + z * d * 2); conf.setMatrixAt(i, M.compose(P, Q.setFromEuler(E.set(t * 6 + f, t * 5, f)), one)); }); conf.instanceMatrix.needsUpdate = true; });

    // 발판: 흰 단 위의 남색 바닥, 가장자리는 불빛
    const d = new Bricks(); d.add(0, -1.2, .5, 4.9, .8, 3.5, C.white, p); d.add(0, -.4, .5, 4.6, .3, 3.2, C.navy, p); d.add(0, -.1, .5, 4.4, .1, 3, '#3a4a8c', p); for (const [x, z, w, l] of [[-2.15, .5, .1, 3], [2.15, .5, .1, 3], [0, -.95, 4.4, .1], [0, 1.95, 4.4, .1]]) d.add(x, 0, z, w, .025, l, C.lime, p); d.add(-.35, 0, .5, .3, .012, 1.5, C.blue, { ...p, yaw: -.5 }); d.add(.35, 0, .5, .3, .012, 1.5, C.orange, { ...p, yaw: -.5 }); near.add(d.build());
    return { far, near, lift, tick: (...a) => tick.forEach(f => f(...a)), cheer: () => { CH.value = 1; shot = 0; } };
  }
};
