// 마감 셰이더. 후처리 없이 재질마다 몇 줄만 더한다. 글자판(MeshBasicMaterial)은 건드리지 않는다
//   shade: 그늘을 회색으로 죽이지 않고 하늘빛으로 물들인다
//   air:   멀수록, 낮을수록 공기 색에 잠긴다
//   gloss: 비스듬히 볼수록 하늘이 비친다
import * as THREE from 'three';
export const FINISH = {
  uShade: { value: 1 }, uAir: { value: 1 }, uGloss: { value: 1 }, uRoom: { value: 1 },
  uTint: { value: new THREE.Color() }, uHaze: { value: new THREE.Color() }, uZen: { value: new THREE.Color() }, uLow: { value: -1.2 }
};
const HEAD = 'uniform float uShade,uAir,uGloss,uRoom,uLow;uniform vec3 uTint,uHaze,uZen;\n';
const BODY = `{
  vec3 toEye = (vec4(vViewPosition, 0.) * viewMatrix).xyz, Vw = normalize(toEye), Nw = normalize((vec4(normal, 0.) * viewMatrix).xyz);
  vec3 lum = vec3(.3, .59, .11); float lit = dot(reflectedLight.directDiffuse, lum) / max(dot(diffuseColor.rgb, lum), .03);
  outgoingLight *= mix(vec3(1.), uTint, uShade * (1. - smoothstep(.0, .42, lit)));
  float fr = pow(1. - clamp(dot(Nw, Vw), 0., 1.), 4.); vec3 R = reflect(-Vw, Nw);
  vec3 env = mix(uHaze, uZen, smoothstep(.0, .7, R.y)) * smoothstep(-.35, .1, R.y); env += vec3(.7) * smoothstep(.0, .06, R.y - .2) * smoothstep(.0, .06, .42 - R.y);
  outgoingLight = mix(outgoingLight, env, uGloss * (.012 + .42 * fr));
  float far = length(toEye), y = cameraPosition.y - toEye.y; float a = (1. - exp(-max(far - 11., 0.) * .02)) * .62 + (1. - smoothstep(uLow, uLow + 3.5, y)) * smoothstep(8., 26., far) * .16;
  outgoingLight = mix(outgoingLight, uHaze, uAir * uRoom * min(a, .6));
}
#include <opaque_fragment>`;
export function finish(m) {
  if (m.userData.finish || !(m.isMeshPhongMaterial || m.isMeshLambertMaterial)) return m;
  const own = Object.hasOwn(m, 'onBeforeCompile') ? m.onBeforeCompile : null; m.userData.finish = true;
  m.onBeforeCompile = (s, r) => { own?.(s, r); Object.assign(s.uniforms, FINISH); s.fragmentShader = HEAD + s.fragmentShader.replace('#include <opaque_fragment>', BODY); };
  m.customProgramCacheKey = () => 'finish' + (own ? own.toString() : ''); m.needsUpdate = true; return m; // 재질마다 다른 셰이더가 섞이지 않게 이름을 나눈다
}
// 비교용: ?finish=off 또는 ?finish=shade,air,gloss 가운데 고르기
const only = globalThis.location && new URLSearchParams(location.search).get('finish');
if (only) for (const [k, u] of [['shade', 'uShade'], ['air', 'uAir'], ['gloss', 'uGloss']]) FINISH[u].value = only.split(',').includes(k) ? 1 : 0;
export const finishAll = root => root.traverse(o => { if (o.material) [o.material].flat().forEach(finish); });
export function finishLook({ tint, haze, zenith, low = -1.2 }) { FINISH.uTint.value.setRGB(...tint); FINISH.uHaze.value.set(haze); FINISH.uZen.value.set(zenith); FINISH.uLow.value = low; }
