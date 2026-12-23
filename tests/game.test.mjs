import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { readPack, checkPack, packToHash, hashToPack, toRound } from '../src/pack.js';
import { makeArithmetic } from '../src/arith.js';
import { createGame, sweptHit, SPEEDS } from '../src/rules.js';

const rng = (s = 7) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
const items = n => Array.from({ length: n }, (_, i) => ({ q: `문제 ${i}`, answer: `맞${i}`, wrong: `틀${i}` }));
function run(opts = {}) { const log = [], g = createGame({ random: rng(), on: (k, d) => log.push([k, d]), ...opts }); return { g, log, of: k => log.filter(l => l[0] === k) }; }
const go = (g, sec, blades) => { for (let t = 0; t < sec - 1e-8; t += .02) g.update(.02, blades); };
const toRoundStart = r => { r.g.start(); while (r.g.practice) r.g.update(.02); };

test('산수 1만 문제: 답이 맞고 선택지가 서로 다르다', () => {
  const r = rng();
  for (let i = 0; i < 10000; i++) {
    const m = makeArithmetic(r), [a, op, b] = m.q.split(' '), v = op === '+' ? +a + +b : op === '−' ? a - b : a * b;
    assert.equal(+m.answer, v); assert.notEqual(m.answer, m.wrong); assert.ok(+m.wrong >= 0);
  }
});
test('quizzes 폴더의 파일은 모두 통과한다', async () => {
  for (const f of (await readdir(new URL('../quizzes/', import.meta.url))).filter(f => f.endsWith('.json')))
    assert.deepEqual(readPack(await readFile(new URL('../quizzes/' + f, import.meta.url), 'utf8')).errors, [], f);
});
test('챗봇 답을 통째로 붙여도 읽는다. 숫자 답도 받는다', () => {
  const { pack, errors } = readPack('여기 있어요!\n```json\n{"title":"곱셈","questions":[{"q":"3×4","answer":12,"wrong":14}]}\n```\n즐겁게 하세요');
  assert.deepEqual(errors, []); assert.equal(pack.questions[0].answer, '12');
});
test('잘못된 파일은 몇 번 문제가 왜 틀렸는지 알려준다', () => {
  assert.match(readPack('{"questions":[').errors[0], /JSON/);
  assert.match(checkPack({}).errors[0], /questions/);
  assert.match(checkPack({ questions: [] }).errors[0], /하나도/);
  assert.match(checkPack({ questions: [...items(1), { q: 'ㄱ', answer: 'a', wrong: 'a' }] }).errors[0], /2번 문제.*똑같/);
  assert.match(checkPack({ questions: [{ q: 'ㄱ', answer: '열두 글자를 넘어가는 선택지', wrong: 'b' }] }).errors[0], /길어요/);
  assert.match(checkPack({ questions: [null] }).errors[0], /1번 문제/);
  assert.match(checkPack({ questions: items(201) }).errors[0], /200/);
  assert.match(checkPack({ seconds: 99, questions: items(1) }).errors[0], /seconds/);
});
test('링크로 보낸 문제가 그대로 돌아온다', async () => {
  const pack = { title: '한글 문제', questions: items(50) };
  assert.deepEqual((await hashToPack(await packToHash(pack))).pack, pack);
  assert.ok((await hashToPack('망가진링크')).errors.length);
});
test('O/X는 늘 O가 왼쪽, 나머지는 섞인다', () => {
  for (const answer of ['O', 'X']) assert.deepEqual(toRound({ q: '', answer, wrong: answer === 'O' ? 'X' : 'O' }).choices, ['O', 'X']);
  const r = rng(), seen = new Set(); for (let i = 0; i < 40; i++) seen.add(toRound(items(1)[0], r).correct); assert.equal(seen.size, 2);
});
test('연습 2문제는 점수에 들어가지 않는다', () => {
  const r = run(); r.g.start(); r.g.update(.02); r.g.pick(r.g.question.correct);
  assert.equal(r.g.score, 0); while (r.g.practice) r.g.update(.02);
  assert.equal(r.g.presented, 1); assert.equal(r.of('question').length, 3);
});
test('연속 정답 점수 100,120…200에서 멈춘다. 오답은 콤보만 끊는다', () => {
  const r = run(); toRoundStart(r); const gains = [];
  for (let i = 0; i < 7; i++) { r.g.pick(r.g.question.correct); gains.push(r.of('answer').at(-1)[1].gain); go(r.g, 6); }
  assert.deepEqual(gains, [100, 120, 140, 160, 180, 200, 200]);
  const s = r.g.score; assert.ok(r.g.pick(1 - r.g.question.correct)); assert.equal(r.g.score, s); assert.equal(r.g.combo, 0); assert.equal(r.g.maxCombo, 7);
  assert.equal(r.g.pick(r.g.question.correct), false, '한 번 고르면 잠긴다');
});
test('2분에 끝나고 마지막 30초는 1.3배', () => {
  const r = run(); toRoundStart(r); go(r.g, 121);
  assert.equal(r.g.state, 'finished'); assert.equal(r.of('boost').length, 1); assert.equal(r.g.presented, r.g.correct + r.g.missed);
});
test('속도 3단계: 블록도 문제 간격도 빨라지고 2분은 그대로', () => {
  const count = x => { const r = run({ params: { speed: x } }); toRoundStart(r); const a = r.g.approach(); assert.ok(r.g.cadence() >= a + .5 - 1e-9); go(r.g, 119); assert.equal(r.g.state, 'playing'); go(r.g, 2); assert.equal(r.g.state, 'finished'); return [a, r.g.presented]; };
  const [a, b, c] = SPEEDS.map(s => count(s.x)); assert.ok(a[0] > b[0] && b[0] > c[0] && c[0] >= 2); assert.ok(a[1] < b[1] && b[1] < c[1]);
});
test('진행 막대는 1에서 0으로 줄기만 한다', () => {
  for (const pack of [null, { questions: items(5) }]) for (const s of SPEEDS) {
    const r = run({ pack, params: { speed: s.x } }); assert.equal(r.g.left(), 1); toRoundStart(r); let last = 1;
    while (r.g.state === 'playing') { const v = r.g.left(); assert.ok(v <= last + 1e-6 && v >= 0, `${last} → ${v}`); last = v; r.g.update(.02); }
    assert.ok(last < .06, `끝나기 직전 ${last}`); assert.equal(r.g.left(), 0);
  }
});
test('내 문제는 한 번씩만 나오고, 다 나오면 끝난다', () => {
  for (const n of [1, 10, 200]) {
    const r = run({ pack: { questions: items(n) } }); toRoundStart(r); go(r.g, 125);
    const qs = r.of('question').slice(2).map(l => l[1].q);
    assert.equal(r.g.state, 'finished'); assert.equal(new Set(qs).size, qs.length); if (n <= 10) assert.equal(qs.length, n);
  }
});
test('칼날: 휘두르면 맞고, 느리거나 추적이 튀면 안 맞는다', () => {
  const swing = (dx, dt) => { const r = run(); toRoundStart(r); go(r.g, 3); const [x, y, z] = r.g.center(0);
    const at = o => [{ id: 'left', base: [x + o, y - .5, z + .1], tip: [x + o, y + .4, z + .1] }];
    r.g.update(.0001, at(-.6)); r.g.update(dt, at(-.6 + dx)); return r.of('slice').length; };
  assert.equal(swing(.6, .1), 1); assert.equal(swing(.6, .02), 0, '초속 30m는 추적 오류');
  assert.equal(swing(.02, .1), 0);
  assert.ok(sweptHit({ base: [-2, 0, 0], tip: [-2, 1, 0] }, { base: [2, 0, 0], tip: [2, 1, 0] }, [0, 0, 0], [0, 0, 0], [.3, .3, .3]));
});
test('양쪽을 거의 동시에 베면 둘 다 무효', () => {
  const r = run(); toRoundStart(r); go(r.g, 3); const c = [0, 1].map(i => r.g.center(i));
  const at = o => c.map((v, i) => ({ id: i ? 'right' : 'left', base: [v[0], v[1] + o, v[2]], tip: [v[0] + .1, v[1] + o, v[2]] }));
  r.g.update(.001, at(.6)); r.g.update(.1, at(0));
  assert.equal(r.of('answer').at(-1)[1].dual, true); assert.equal(r.g.score, 0);
});
test('멈춘 동안에는 시간이 흐르지 않는다', () => {
  const r = run(); toRoundStart(r); const e = r.g.elapsed; for (let i = 0; i < 100; i++) r.g.update(.02, [], true); assert.equal(r.g.elapsed, e);
});
