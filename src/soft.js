// 둥글고 깎인 모양 쌓기: 섬, 구름, 바위, 나무. 모두 모아 그리기 한 번으로 끝낸다
import * as THREE from 'three';
import nature from './maps/nature-data.js';
export const seeded = (s = 1) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
const A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3();
export class Soft {
  constructor(seed = 3) { this.p = []; this.n = []; this.c = []; this.r = seeded(seed); }
  tri(a, b, c, col, n = null) {
    if (!n) { A.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); B.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); N.crossVectors(A, B).normalize(); }
    [a, b, c].forEach((v, i) => { this.p.push(...v); this.n.push(...(n ? n[i] : [N.x, N.y, N.z])); const k = Array.isArray(col) ? col[i] : col; this.c.push(k.r, k.g, k.b); }); return this;
  }
  quad(a, b, c, d, col) { const k = Array.isArray(col) ? col : [col, col, col, col]; this.tri(a, b, c, [k[0], k[1], k[2]]); this.tri(a, c, d, [k[0], k[2], k[3]]); return this; }
  /** 매끈한 타원 공. low: 아래쪽 색 */
  orb([x, y, z], [sx, sy, sz], color, low = color, n = 14, m = 8) {
    const hi = new THREE.Color(color), lo = new THREE.Color(low), at = (i, j) => { const t = Math.PI * i / m, f = Math.PI * 2 * j / n, v = [Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)]; const L = Math.hypot(v[0] / sx, v[1] / sy, v[2] / sz); return { p: [x + v[0] * sx, y + v[1] * sy, z + v[2] * sz], n: [v[0] / sx / L, v[1] / sy / L, v[2] / sz / L], c: lo.clone().lerp(hi, THREE.MathUtils.smoothstep(v[1], -.7, .6)) }; };
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]; for (const t of [[0, 1, 2], [0, 2, 3]]) this.tri(...t.map(k => q[k].p), t.map(k => q[k].c), t.map(k => q[k].n)); } return this;
  }
  /** 층층이 다른 반지름을 쌓은 바위. levels: [높이, 반지름 비율, 색] 위에서 아래로 */
  rock([x, y, z], rx, rz, levels, { n = 18, rough = .1, cap = null } = {}) {
    const jag = Array.from({ length: n }, () => 1 - this.r() * rough), ring = levels.map(([h, k, col], l) => jag.map((j, i) => { const a = i / n * Math.PI * 2, w = k * (l ? j * (1 - this.r() * rough * .7) : 1 - (1 - j) * .55); return { p: [x + Math.cos(a) * rx * w, y + h, z + Math.sin(a) * rz * w], c: new THREE.Color(col).multiplyScalar(.93 + this.r() * .12) }; }));
    for (let l = 0; l < ring.length - 1; l++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = ring[l][i], b = ring[l][j], c = ring[l + 1][j], d = ring[l + 1][i]; this.quad(a.p, b.p, c.p, d.p, ring[l + 1][i].c); }
    const top = new THREE.Color(cap || levels[0][2]), mid = [x, y + levels[0][0], z]; for (let i = 0; i < n; i++) this.tri(mid, ring[0][(i + 1) % n].p, ring[0][i].p, top); return this;
  }
  island(x, y, z, r, { grass = '#6ddb57', rock = ['#e0a06c', '#c98362', '#9d6f8e', '#7d6aa8'], depth = 1 } = {}) {
    const g2 = new THREE.Color(grass).multiplyScalar(.82); this.rock([x, y, z], r, r * .78, [[0, 1, grass], [-.12 * r, 1.03, g2], [-.2 * r, .92, g2], [-.22 * r, .86, rock[0]], [-.5 * r * depth, .74, rock[1]], [-.9 * r * depth, .5, rock[2]], [-1.35 * r * depth, .2, rock[3]], [-1.6 * r * depth, .02, rock[3]]], { cap: grass }); return this;
  }
  cloud(x, y, z, s = 1, color = '#ffffff', low = '#c9d8ff') { for (const [a, b, c, u, v, w] of [[0, 0, 0, 2.5, .9, 1.5], [-1.9, -.1, .2, 1.4, .8, 1.1], [1.8, -.05, .1, 1.6, .85, 1.2], [-.6, .7, -.1, 1.4, 1, 1.1], [.8, .55, .2, 1.2, .8, 1]]) this.orb([x + a * s, y + b * s, z + c * s], [u * s, v * s, w * s], color, low, 12, 7); return this; }
  /** Kenney 모델. tint: 잎 색을 바꾼다 */
  prop(name, [x, y, z], s = 1, yaw = 0, tint = null) {
    const m = nature[name], co = Math.cos(yaw), si = Math.sin(yaw), H = Math.max(...m.v.map(v => v[1])), at = i => { const v = m.v[i]; return [x + (co * v[0] + si * v[2]) * s, y + v[1] * s, z + (-si * v[0] + co * v[2]) * s]; };
    for (const [a, b, c, k] of m.t) { const base = new THREE.Color(...m.c[k]).convertSRGBToLinear(), leaf = m.c[k][1] > m.c[k][0]; if (tint && leaf) base.set(tint); this.tri(at(a), at(b), at(c), [a, b, c].map(i => base.clone().multiplyScalar(leaf ? .86 + .3 * m.v[i][1] / H : 1))); } return this;
  }
  build(shadow = true) {
    const g = new THREE.BufferGeometry(); for (const [k, v] of [['position', this.p], ['normal', this.n], ['color', this.c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3));
    const o = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); o.castShadow = o.receiveShadow = shadow; return o;
  }
}
/** 흐르는 물. uv.y를 따라 흐른다 */
export const water = (colors = ['#1fa9e8', '#57d3f5', '#e9fdff'], drip = false) => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { t: { value: 0 }, a: { value: new THREE.Color(colors[0]) }, b: { value: new THREE.Color(colors[1]) }, c: { value: new THREE.Color(colors[2]) } },
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float t;uniform vec3 a,b,c;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){vec2 p=vec2(u.x*5.,u.y*1.1+t);${drip ? 'if(u.y<.12+.6*n(vec2(u.x*16.,t*.7)))discard;' : ''}float k=n(p)*.65+n(p*vec2(2.3,1.7)+7.)*.35;vec3 q=mix(a,b,smoothstep(.35,.5,k));q=mix(q,c,smoothstep(.62,.68,k));gl_FragColor=vec4(q,1.);\n#include <colorspace_fragment>\n}`
});
