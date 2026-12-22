import * as THREE from 'three';
import { createGame, DEFAULTS } from './rules.js';
import { loadFont, panel } from './text.js';
import { createAudio } from './audio.js';
import { createBlocks, createBlade } from './blocks.js';
import { MAPS } from './maps/index.js';
import { createUI } from './ui.js';
import { FINISH, finishAll, finishLook } from './finish.js';

const canvas = document.getElementById('view'), audio = createAudio();
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.localClippingEnabled = true; renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor');
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; // 그림자는 맵을 열 때 한 번만 굽는다
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .05, 160), stage = new THREE.Group(); scene.add(stage);
const params = { ...DEFAULTS };
await loadFont();

// ---------- 맵 ----------
let map = null, mode = 'web'; const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); // MR: 진짜 바닥 아래는 그리지 않는다
const sky = new THREE.Mesh(new THREE.SphereGeometry(140, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() } }, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 a,b,c;varying vec3 p;void main(){float h=normalize(p).y;gl_FragColor=vec4(mix(c,mix(b,a,smoothstep(.12,.75,h)),smoothstep(-.02,.2,h)),1.);\n#include <colorspace_fragment>\n}' }));
sky.renderOrder = 10; sky.frustumCulled = false; stage.add(sky); // 하늘은 맨 나중에: 가려진 곳은 그리지 않는다
const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .06; Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 15, bottom: -15, near: 1, far: 60 }); stage.add(hemi, sun, sun.target);
function useMap(id) {
  const m = MAPS.find(x => x.id === id) || MAPS[0], L = m.look;
  if (map) for (const g of [map.far, map.near, map.lift]) { g.removeFromParent(); g.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); o.isInstancedMesh && o.dispose(); }); }
  map = { ...m.build({ params }), id: m.id, fog: new THREE.Fog(L.fog[0], L.fog[1], L.fog[2]) }; stage.add(map.far, map.near, map.lift);
  ['a', 'b', 'c'].forEach((k, i) => sky.material.uniforms[k].value.set(L.sky[i]));
  hemi.color.set(L.ambient[0]); hemi.groundColor.set(L.ambient[1]); hemi.intensity = L.ambient[2]; sun.color.set(L.sunColor); sun.intensity = L.sunPower; sun.position.set(L.sun[0], L.sun[1], L.sun[2] - 5).multiplyScalar(2); sun.target.position.set(0, 0, -5);
  finishLook(L.finish); finishAll(stage); blocks.studs(m.studs !== false); setMode(mode); bakeShadow();
}
const bakeShadow = () => { stage.updateMatrixWorld(true); renderer.shadowMap.needsUpdate = true; };
/** MR에서는 하늘과 먼 세상을 끄고, 컨베이어와 문제만 방에 놓는다 */
function setMode(m) { mode = m; const room = m === 'mr'; FINISH.uRoom.value = room ? 0 : 1; sky.visible = map.far.visible = map.near.visible = !room; scene.fog = room ? null : map.fog; renderer.clippingPlanes = room ? [floor] : []; renderer.setClearColor(0, 0); }

// ---------- 글자판과 블록 ----------
const eyeG = new THREE.Group(); stage.add(eyeG); // 눈높이 1.6m를 0으로 두는 묶음
const board = panel(2.7, .66, { rows: 2, size: .66, radius: .2 }); board.position.set(0, .65, -3.2);
const timer = panel(2.3, .28, { bg: '#1c2340', fg: '#ffffff', edge: '#ffd21f', radius: .5, border: .08, size: .5 }); timer.position.set(0, 1.23, -3.22);
const note = panel(1.8, .28, { bg: '#ffd21f', radius: .5, border: .08, size: .5 }); note.position.set(0, -.6, -1.36);
const guide = panel(1.8, .27, { radius: .5, border: .08, size: .46 }); guide.position.set(0, -.2, -1.36);
eyeG.add(board, timer, note, guide);
const blocks = createBlocks(stage, params.answerWidth);
const blades = { left: createBlade(stage, '#35c4ff'), right: createBlade(stage, '#ff5fb0') }, swipe = createBlade(stage, '#ffd21f');
let noteFor = 0; const say = (text, sec = 1.3, look = {}) => { note.userData.set(text, look); noteFor = sec; pop = 1; }; let pop = 0;
const GOOD = { bg: '#46d160' }, BAD = { bg: '#ffffff' };

// ---------- 게임 ----------
let pack = null, game, warning = false, paused = false, speed = 1;
const buzz = id => { for (const s of renderer.xr.getSession()?.inputSources || []) if (!id || s.handedness === id) s.gamepad?.hapticActuators?.[0]?.pulse?.(.5, 40)?.catch?.(() => { }); };
const reveal = q => q.tip ? `정답 ${q.answer} · ${q.tip}` : `정답은 ${q.answer}`;
function newGame() {
  game = createGame({ pack, params, on(kind, e) {
    if (kind === 'start') { audio.play('start'); say('연습! 정답 하나만 베어요', 2); }
    if (kind === 'question') { board.userData.set(e.q); blocks.answers.forEach((a, i) => { a.face.userData.set(e.choices[i]); a.g.visible = true; }); }
    if (kind === 'round') say('시작! 진짜 문제예요', 2, GOOD);
    if (kind === 'boost') { audio.play('boost'); say('막판! 1.3배 빨라져요', 2, { bg: '#ff5fb0', fg: '#ffffff' }); }
    if (kind === 'slice') { audio.play('slice'); buzz(e.blade); blocks.slice(e.index, e.center, e.move); }
    if (kind === 'answer') {
      if (e.ok) { audio.play('ok', game.combo); map.cheer?.(); blocks.burst(game.center(e.index), 18); say(e.practice ? '정답! 잘했어요' : game.combo > 1 ? `정답! ${game.combo}콤보 +${e.gain}` : `정답! +${e.gain}`, 1.3, GOOD); }
      else { audio.play('no'); say(e.dual ? '하나만 골라 베어요!' : reveal(e.question), e.question.tip ? 2.6 : 1.6, BAD); }
    }
    if (kind === 'miss') { audio.play('miss'); say(reveal(e.question), e.question.tip ? 2.4 : 1.4, BAD); }
    if (kind === 'finish') { audio.play('finish'); map.cheer?.(); ui.finish(game); showIdle(); }
    if (kind !== 'slice') ui.playing(game.state === 'playing');
  } });
  showIdle();
}
function showIdle() {
  const end = game.state === 'finished'; blocks.answers.forEach(a => a.g.visible = false); noteFor = 0;
  board.userData.set(end ? `${game.score}점` : '퀴즈슬래시', end ? {} : { bg: '#8b4dff', fg: '#ffffff' });
  timer.userData.set(end ? `${game.presented}문제 중 ${game.correct}개 정답 · 최대 ${game.maxCombo}콤보` : pack ? `${pack.title} · ${pack.questions.length}문제` : '초등 산수 · 2분');
  guide.userData.set(end ? '방아쇠나 손가락 집기로 다시 하기' : '방아쇠나 손가락 집기로 시작');
}
async function start() { await audio.unlock(); if (game.state !== 'playing' && !paused) game.start(); }

const ui = createUI({
  maps: MAPS, start, mute: () => audio.toggle(), stop() { game.reset(); showIdle(); ui.playing(false); },
  setPack(p) { pack = p; newGame(); }, setMap(id) { useMap(id); }, enter: m => enterXR(m)
});

// ---------- 헤드셋 ----------
let anchored = false, rateAsked = false; const V = new THREE.Vector3(), Q = new THREE.Quaternion();
async function enterXR(kind) {
  await audio.unlock();
  const s = await navigator.xr.requestSession(kind === 'mr' ? 'immersive-ar' : 'immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking'] });
  anchored = rateAsked = false; game.reset(); showIdle(); ui.playing(false); setMode(kind);
  s.addEventListener('select', () => { if (game.state !== 'playing') start(); });
  s.addEventListener('end', () => { game.reset(); showIdle(); ui.playing(false); stage.position.set(0, 0, 0); stage.rotation.y = 0; Object.values(blades).forEach(b => b.set(null)); paused = warning = false; setMode('web'); resize(); bakeShadow(); });
  await renderer.xr.setSession(s);
  renderer.xr.getReferenceSpace()?.addEventListener?.('reset', () => { anchored = false; if (game.state === 'playing') { game.reset(); showIdle(); } });
}
const local = p => { V.set(p.x, p.y, p.z); stage.worldToLocal(V); return [V.x, V.y, V.z]; };
/** 처음 본 자리와 방향에 발판을 맞춘다. 그 뒤로 화면을 코드로 움직이지 않는다 */
function xrFrame(frame) {
  const s = renderer.xr.getSession(), space = renderer.xr.getReferenceSpace(), pose = frame.getViewerPose(space), out = [];
  if (!rateAsked && pose) { rateAsked = true; if (s.supportedFrameRates && [...s.supportedFrameRates].includes(72)) s.updateTargetFrameRate(72).catch(() => { }); }
  if (!pose || s.visibilityState !== 'visible') { paused = true; return out; }
  const p = pose.transform.position, o = pose.transform.orientation;
  if (!anchored) { V.set(0, 0, -1).applyQuaternion(Q.set(o.x, o.y, o.z, o.w)); stage.position.set(p.x, 0, p.z); stage.rotation.y = Math.atan2(-V.x, -V.z); game.eye = Math.min(1.9, Math.max(.8, p.y)); stage.updateMatrixWorld(true); anchored = true; bakeShadow(); }
  const h = local(p), edge = Math.min(2.2 - Math.abs(h[0]), h[2] + 1, 2 - h[2]); paused = edge < .08; warning = edge < .3;
  for (const src of s.inputSources) {
    if (src.handedness === 'none') continue; let base, dir;
    if (src.hand) {
      const a = frame.getJointPose(src.hand.get('wrist'), space), b = frame.getJointPose(src.hand.get('index-finger-tip'), space); if (!a || !b) continue;
      base = b.transform.position; dir = new THREE.Vector3(base.x - a.transform.position.x, base.y - a.transform.position.y, base.z - a.transform.position.z); if (dir.length() < .03) continue; dir.normalize();
    } else { const g = frame.getPose(src.gripSpace || src.targetRaySpace, space); if (!g) continue; base = g.transform.position; const r = g.transform.orientation; dir = new THREE.Vector3(0, 0, -1).applyQuaternion(Q.set(r.x, r.y, r.z, r.w)); }
    out.push({ id: src.handedness, base: local(base), tip: local({ x: base.x + dir.x * .9, y: base.y + dir.y * .9, z: base.z + dir.z * .9 }) });
  }
  return out;
}

// ---------- 웹: 긋거나 누르기 ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), look = new THREE.Vector2(), ball = new THREE.Box3(); let down = false, last = null;
function aim(e) { ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); look.copy(ndc); ray.setFromCamera(ndc, camera); }
function cut(e) {
  aim(e); const at = ray.ray.at(1.1, new THREE.Vector3()), move = last ? [at.x - last.x, at.y - last.y, 0] : null; last = at;
  swipe.mark([at.x, at.y - .035, at.z], [at.x, at.y + .035, at.z]);
  const hit = blocks.answers.filter(a => a.g.visible).map(a => ({ i: a.i, d: ray.ray.intersectBox(ball.setFromObject(a.g), V)?.distanceTo(ray.ray.origin) })).filter(h => h.d).sort((a, b) => a.d - b.d)[0];
  if (hit) game.pick(hit.i, { move: move && Math.hypot(...move) > .01 ? move : null });
}
canvas.addEventListener('pointerdown', e => { down = true; last = null; canvas.setPointerCapture(e.pointerId); cut(e); });
canvas.addEventListener('pointermove', e => { if (down) for (const c of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) cut(c); else aim(e); });
for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => { down = false; last = null; swipe.clear(); });
addEventListener('keydown', e => { if (e.target.closest('dialog,input,textarea,select,button') || renderer.xr.isPresenting) return; const i = { ArrowLeft: 0, ArrowRight: 1 }[e.key]; if (i !== undefined) { e.preventDefault(); game.pick(i); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); start(); } });
function resize() {
  if (renderer.xr.isPresenting) return; const a = innerWidth / innerHeight, tall = a < 1; renderer.setSize(innerWidth, innerHeight); camera.aspect = a;
  camera.fov = tall ? Math.min(86, 2 * Math.atan(.44 / a) * 180 / Math.PI) : 58; camera.userData.z = tall ? 2.1 : 1.7; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------- 매 프레임 ----------
let clock = 0, before = performance.now();
function frame(now, xr) {
  const dt = Math.min(.1, Math.max(0, (now - before) / 1000)); before = now; clock += dt; const inXR = renderer.xr.isPresenting; let hands = [];
  if (inXR && xr) hands = xrFrame(xr);
  else if (!inXR) { game.eye = 1.6; paused = document.hidden || ui.busy(); const c = camera; c.position.set(look.x * .12, 1.72 + look.y * .06, c.userData.z); c.lookAt(look.x * .05, 1.66, -4); }
  game.update(dt, hands, paused); step(dt, hands, inXR); renderer.render(scene, camera);
}
function step(dt, hands, inXR) {
  const playing = game.state === 'playing', y = game.eye; eyeG.position.y = y; map.lift.position.y = y - 1.6; speed = playing && !paused ? game.tempo : .25;
  map.tick(clock, paused && playing ? 0 : dt, speed, game); if (playing && !paused) audio.music(dt, game.tempo);
  for (const id of ['left', 'right']) blades[id].set(hands.find(h => h.id === id));
  if (playing) {
    blocks.answers.forEach((a, i) => { if (game.resolved) a.g.visible = false; if (!a.g.visible) return; const c = game.center(i); a.g.position.set(...c); a.g.rotation.set(0, 0, 0); a.g.scale.setScalar(Math.min(1, .55 + game.cycle * 1.4)); });
    timer.userData.set(game.practice ? `연습 ${game.practice} / 2` : pack ? `${game.presented} / ${pack.questions.length} · ${game.score}점` : `남은 시간 ${game.remaining()}초 · ${game.score}점`);
  }
  noteFor = Math.max(0, noteFor - dt); pop = Math.max(0, pop - dt * 5);
  if (inXR && (paused || warning)) { note.userData.set(paused ? '발판 가운데로 돌아와요 · 잠시 멈춤' : '가장자리예요 · 한 걸음 안쪽으로', { bg: '#ffffff' }); note.visible = true; }
  else note.visible = playing && noteFor > 0;
  note.scale.setScalar(1 + pop * .18); guide.visible = inXR && !playing; blocks.update(dt);
}
const saved = ui.initial(); useMap(saved.map); newGame(); await ui.boot(); renderer.setAnimationLoop(frame);
window.quizslash = { FINISH, get game() { return game; }, renderer, scene, camera, stage, step, frame, xrFrame, setMode }; // 점검용
