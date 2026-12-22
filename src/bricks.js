// 블록 쌓기. 상자를 모두 모아 두 덩어리(돌기 있는 윗면 / 나머지)로 합친다. 맵 전체가 그리기 두 번이면 끝난다
import * as THREE from 'three';
const S = 128;
/** 돌기 하나짜리 무늬. 윗면에 반복해서 깐다 */
function studTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'), m = S / 2, r = S * .3;
  c.fillStyle = '#dedede'; c.fillRect(0, 0, S, S);
  c.strokeStyle = 'rgba(0,0,0,.05)'; c.lineWidth = 2; c.strokeRect(0, 0, S, S);
  c.filter = 'blur(5px)'; c.fillStyle = 'rgba(0,0,0,.34)'; c.beginPath(); c.arc(m - 8, m + 10, r, 0, 7); c.fill(); c.filter = 'none';
  c.fillStyle = '#b9b9b9'; c.beginPath(); c.arc(m - 1, m + 3, r + 1, 0, 7); c.fill();
  const g = c.createLinearGradient(m + r, m - r, m - r, m + r); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#e2e2e2');
  c.fillStyle = g; c.beginPath(); c.arc(m, m, r - 1, 0, 7); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 3; c.beginPath(); c.arc(m, m, r - 4, -1.45, .1); c.stroke();
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
let mats;
export function brickMaterials() {
  // 모서리마다 가는 빛줄기를 넣는다. 위쪽은 밝게, 아래쪽은 어둡게: 깎인 플라스틱처럼 보인다
  const edge = m => { m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 ed;varying vec4 vEd;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEd=ed;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vEd;').replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 lo = vEd.xy, hi = vEd.zw - vEd.xy; float w = min(.045, min(vEd.z, vEd.w) * .09), px = fwidth(vEd.y) + fwidth(vEd.x);
        float k = clamp(w / max(px, 1e-4), 0., 1.), a = max(px, .004);
        diffuseColor.rgb *= 1. - .2 * k * (1. - smoothstep(w, w + a, min(lo.y, hi.x)));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), .38 * k * (1. - smoothstep(w, w + a, min(hi.y, lo.x)))); }`);
  }; return m; };
  return mats ||= {
    top: edge(new THREE.MeshPhongMaterial({ vertexColors: true, map: studTexture(), shininess: 30, specular: 0x181818 })),
    side: edge(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 45, specular: 0x222222 }))
  };
}
const F = [ // 방향, 꼭짓점 4개
  [[0, 1, 0], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]], [[0, -1, 0], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]],
  [[0, 0, 1], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]], [[0, 0, -1], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]],
  [[1, 0, 0], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]]], [[-1, 0, 0], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]]
];
export class Bricks {
  constructor() { this.top = { p: [], n: [], c: [], u: [], e: [] }; this.side = { p: [], n: [], c: [], u: [], e: [] }; }
  /** x,z는 가운데, y는 바닥. stud: 돌기 간격(m), 0이면 민면. yaw: 회전 */
  add(x, y, z, w, h, d, color, { stud = .5, yaw = 0, under = false } = {}) {
    const col = new THREE.Color(color), co = Math.cos(yaw), si = Math.sin(yaw);
    F.forEach(([n, v], f) => {
      if (f === 1 && !under) return; const b = f === 0 && stud ? this.top : this.side;
      const q = v.map(([a, e, g]) => { const lx = a * w / 2, lz = g * d / 2; return [x + co * lx + si * lz, y + (e + 1) / 2 * h, z - si * lx + co * lz, lx, lz, e]; });
      const nn = [co * n[0] + si * n[2], n[1], -si * n[0] + co * n[2]];
      const W = f > 3 ? d : w, H = f < 2 ? d : h, uv = [[0, 0], [W, 0], [W, H], [0, H]];
      for (const i of [0, 1, 2, 0, 2, 3]) {
        const k = q[i], s = f > 1 && k[5] < 0 ? .86 : 1; // 옆면 아래쪽은 조금 어둡게: 바닥에 닿은 느낌
        b.p.push(k[0], k[1], k[2]); b.e.push(...uv[i], W, H); b.n.push(...nn); b.c.push(col.r * s, col.g * s, col.b * s);
        if (b === this.top) b.u.push((k[3] + w / 2) / stud, (k[4] + d / 2) / stud);
      }
    });
    return this;
  }
  build() {
    const g = new THREE.Group(), m = brickMaterials();
    for (const k of ['top', 'side']) {
      const b = this[k]; if (!b.p.length) continue; const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
      geo.setAttribute('ed', new THREE.Float32BufferAttribute(b.e, 4));
      if (k === 'top') geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
      const o = new THREE.Mesh(geo, m[k]); o.castShadow = o.receiveShadow = true; g.add(o);
    }
    return g;
  }
}
/** 가까이서 보는 진짜 돌기 */
export function realStuds(list, color, r = .075, h = .045) {
  const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(r, r, h, 14).translate(0, h / 2, 0), new THREE.MeshPhongMaterial({ color, shininess: 60, specular: 0x333333 }), list.length), M = new THREE.Matrix4();
  list.forEach((p, i) => m.setMatrixAt(i, M.makeTranslation(...p))); m.receiveShadow = true; m.computeBoundingSphere(); return m;
}
