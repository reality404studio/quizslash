import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { makePack, topics } from '../skills/quizslash/scripts/make-math.mjs';
const url = p => new URL('../' + p, import.meta.url), val = s => { const [n, d = 1] = s.split('/').map(Number); return n / d; };
/** 만드는 코드와 따로, 문제 글자만 보고 다시 푼다 */
function solve(q) {
  let m; if (m = q.match(/^(\d+)[와과] (\d+)의 (최대공약수|최소공배수)는\?$/)) { const [a, b] = [+m[1], +m[2]]; let g = Math.min(a, b); while (a % g || b % g) g--; return m[3] === '최대공약수' ? g : a * b / g; }
  if (m = q.match(/^(\d+)의 (\d+)%는\?$/)) return m[1] * m[2] / 100;
  const t = q.replace(' = ?', '').split(' ').map(x => /\d/.test(x) ? val(x) : x), op = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b, '÷': (a, b) => a / b };
  return t.length === 5 ? op[t[1]](t[0], op[t[3]](t[2], t[4])) : op[t[1]](t[0], t[2]);
}
for (let g = 1; g <= 6; g++) test(`${g}학년: 단원마다 200문제의 답이 맞고 오답은 값도 다르다`, () => {
  for (const topic of Object.keys(topics(Math.random)[g])) for (const { q, answer, wrong } of makePack({ grade: g, topic, count: 200 }).questions) {
    const v = solve(q); assert.ok(Math.abs(val(answer) - v) < 1e-9, `${q} → ${answer}`); assert.ok(Math.abs(val(wrong) - v) > 1e-9, `${q}의 오답 ${wrong}`); assert.ok(val(wrong) >= 0);
  }
});
test('20문제에는 같은 문제가 없다', () => { for (let g = 1; g <= 6; g++) { const { questions } = makePack({ grade: g }); assert.equal(new Set(questions.map(x => x.q)).size, 20); } });
test('없는 학년·단원·개수는 이유를 말한다', () => { assert.throws(() => makePack({ grade: 7 }), /1에서 6/); assert.throws(() => makePack({ grade: 1, topic: 'percent' }), /add, sub/); assert.throws(() => makePack({ grade: 1, count: 999 }), /200/); });
test('스킬과 압축 파일이 최신이다', async () => {
  assert.equal(await readFile(url('skills/quizslash/scripts/pack.js'), 'utf8'), await readFile(url('src/pack.js'), 'utf8'));
  for (const f of ['SKILL.md', 'scripts/pack.js', 'scripts/check.mjs', 'scripts/make-math.mjs']) assert.equal(execFileSync('unzip', ['-p', url('downloads/quizslash-skill.zip').pathname, 'quizslash/' + f], { encoding: 'utf8' }), await readFile(url('skills/quizslash/' + f), 'utf8'), f + ': npm run skill 을 실행하세요');
});
