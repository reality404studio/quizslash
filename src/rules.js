// 게임 규칙. three.js도 화면도 모른다. 좌표는 발판 기준 [좌우, 위아래, 앞뒤] 미터, 앞이 음수.
import { toRound, shuffled } from './pack.js';
import { makeArithmetic } from './arith.js';

/** 속도 단계. x: 다가오는 빠르기와 문제 간격에 함께 곱한다 */
export const SPEEDS = [{ id: 'normal', name: '기본', x: 1 }, { id: 'fast', name: '약간 빠르게', x: 1.35 }, { id: 'turbo', name: '매우 빠르게', x: 1.8 }];
export const DEFAULTS = {
  speed: 1,
  laneSeparation: 1.5, answerWidth: .64, spawnDistance: 6, approachSeconds: 4.5, questionInterval: 6, answerHeight: -.25,
  hitPadding: .1, minSwingSpeed: .3, maxSwingSpeed: 18, dualHitMs: 65, roundSeconds: 120,
  basePoints: 100, comboStep: 20, comboCap: 100, boostSeconds: 30, boostMultiplier: 1.3
};
const PRACTICE = [{ q: '1 + 1 = ?', answer: '2', wrong: '3' }, { q: '5 − 2 = ?', answer: '3', wrong: '4' }];
const sub = (a, b) => a.map((v, i) => v - b[i]), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), size = a => Math.hypot(...a);

/** 선분이 원점 중심 상자를 지나는가 */
export function segmentBox(a, b, half) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 3; i++) {
    const d = b[i] - a[i];
    if (Math.abs(d) < 1e-9) { if (Math.abs(a[i]) > half[i]) return false; continue; }
    let x = (-half[i] - a[i]) / d, y = (half[i] - a[i]) / d; if (x > y) [x, y] = [y, x];
    lo = Math.max(lo, x); hi = Math.min(hi, y); if (lo > hi) return false;
  }
  return true;
}
/** 지난 프레임과 이번 프레임 사이를 칼날이 쓸고 간 자리로 판정한다. 빨리 휘둘러도 통과하지 않는다 */
export function sweptHit(prev, cur, oldCenter, center, half) {
  const a0 = sub(prev.base, oldCenter), b0 = sub(prev.tip, oldCenter), a1 = sub(cur.base, center), b1 = sub(cur.tip, center);
  const steps = Math.min(96, Math.max(1, Math.ceil(Math.max(size(sub(a1, a0)), size(sub(b1, b0))) / (Math.min(...half) * .5))));
  for (let i = 0; i <= steps; i++) if (segmentBox(mix(a0, a1, i / steps), mix(b0, b1, i / steps), half)) return true;
  return false;
}

/** pack이 없으면 산수 문제를 끝없이 낸다. on(종류, 내용)으로 소리와 연출에 알린다 */
export function createGame({ pack = null, params = {}, random = Math.random, on = () => {} } = {}) {
  const p = { ...DEFAULTS, ...(pack?.seconds && { approachSeconds: pack.seconds }), ...params };
  const step = Math.max(p.questionInterval, p.approachSeconds + .65);
  const round = pack ? Math.min(p.roundSeconds, pack.questions.length * step / p.speed) : p.roundSeconds;
  const boostAt = Math.min(p.boostSeconds, round / 4);
  const g = { state: 'ready', eye: 1.6, round };
  let queue = [], before = new Map(), hits = null;

  const zero = () => Object.assign(g, { score: 0, presented: 0, correct: 0, missed: 0, combo: 0, maxCombo: 0, bonus: 0, tempo: p.speed, elapsed: 0, cycle: 0, question: null, resolved: false });
  const approach = () => p.approachSeconds / g.tempo;
  const cadence = () => Math.max(step / g.tempo, approach() + .5);
  const center = (i, t = g.cycle) => [(i ? 1 : -1) * p.laneSeparation / 2, g.eye + p.answerHeight, -p.spawnDistance + (p.spawnDistance + .25) * Math.min(1, t / approach())];
  zero(); g.practice = 0;

  function next() {
    const boost = !g.practice && round - g.elapsed <= boostAt + 1e-8;
    if (boost && g.tempo === p.speed) { g.tempo = p.speed * p.boostMultiplier; on('boost', { tempo: g.tempo }); }
    const item = g.practice ? PRACTICE[g.practice - 1] : pack ? queue.pop() : makeArithmetic(random);
    if (!g.practice) g.presented++;
    g.question = toRound(item, random); g.resolved = false; hits = null; before.clear();
    on('question', { ...g.question, practice: !!g.practice });
  }
  function finish() {
    if (!g.resolved) { g.resolved = true; g.missed++; g.combo = 0; }
    g.state = 'finished'; hits = null; before.clear(); on('finish', {});
  }
  function resolve(list) {
    if (g.resolved) return; g.resolved = true; hits = null;
    const dual = list.length > 1, ok = !dual && list[0] === g.question.correct; let gain = 0;
    if (!g.practice) {
      if (ok) { const b = Math.min(p.comboStep * g.combo, p.comboCap); gain = p.basePoints + b; g.score += gain; g.bonus += b; g.correct++; g.combo++; g.maxCombo = Math.max(g.maxCombo, g.combo); }
      else g.combo = 0;
    }
    on('answer', { ok, dual, index: list[0], gain, practice: !!g.practice, question: g.question });
  }
  function touch(list, info) {
    if (g.resolved || !list.length) return;
    hits ||= { set: new Set(), time: 0, fresh: true };
    for (const i of list) if (!hits.set.has(i)) { hits.set.add(i); on('slice', { index: i, center: center(i), ...info }); }
    if (hits.set.size > 1) resolve([...hits.set]);
  }

  return Object.assign(g, {
    params: p, center, approach, cadence,
    /** 남은 양 1→0. 시간과 남은 문제 가운데 먼저 끝나는 쪽 */
    left() {
      if (g.state === 'finished') return 0; if (g.state !== 'playing' || g.practice) return 1;
      const byTime = g.elapsed / p.roundSeconds, byCount = pack ? (g.presented - 1 + Math.min(1, g.cycle / cadence())) / pack.questions.length : 0;
      return Math.max(0, 1 - Math.max(byTime, byCount));
    },
    start() { if (g.state === 'playing') return; zero(); if (pack) queue = shuffled(pack.questions, random); g.state = 'playing'; g.practice = 1; on('start', {}); next(); },
    reset() { zero(); g.practice = 0; g.state = 'ready'; hits = null; before.clear(); },
    /** 웹: 마우스·터치·키보드로 하나를 고른다 */
    pick(i, info) { if (g.state !== 'playing' || g.resolved || g.cycle > approach()) return false; touch([i], info); resolve([i]); return true; },
    update(dt, blades = [], paused = false) {
      if (paused) { before.clear(); return; }
      dt = Math.min(Math.max(dt, 0), .1);
      if (g.state === 'playing') {
        const old = g.cycle; g.cycle += dt; if (!g.practice) g.elapsed += dt;
        const waiting = hits;
        if (!g.resolved && g.cycle <= approach() && dt > 0) for (const b of blades) {
          const a = before.get(b.id); if (!a) continue;
          const move = sub(b.tip, a.tip), speed = Math.max(size(move), size(sub(b.base, a.base))) / dt;
          if (speed < p.minSwingSpeed || speed > p.maxSwingSpeed) continue; // 추적이 튄 것은 베기가 아니다
          const w = p.answerWidth, half = [w / 2 + p.hitPadding, w * .43 + p.hitPadding, .16 + p.hitPadding];
          touch([0, 1].filter(i => sweptHit(a, b, center(i, old), center(i), half)), { move, blade: b.id });
        }
        if (hits && hits === waiting) { hits.time += dt; if (hits.time >= p.dualHitMs / 1000) resolve([...hits.set]); }
        if (g.cycle >= approach() && !g.resolved && !hits) { g.resolved = true; if (!g.practice) { g.missed++; g.combo = 0; } on('miss', { question: g.question }); }
        if (!g.practice && g.elapsed >= p.roundSeconds - 1e-8) finish();
        else if (g.cycle >= cadence() - 1e-8) {
          if (!g.practice && pack && !queue.length) finish();
          else {
            g.cycle = Math.max(0, g.cycle - cadence());
            if (g.practice && ++g.practice > PRACTICE.length) { zero(); g.practice = 0; on('round', {}); }
            next();
          }
        }
      }
      before = new Map(blades.map(b => [b.id, b]));
    }
  });
}
