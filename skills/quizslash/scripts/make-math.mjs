// 초등 연산 문제 만들기. 답은 모두 코드가 계산한다
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { checkPack } from './pack.js';

const gcd = (a, b) => b ? gcd(b, a % b) : a;
const frac = (n, d) => { const g = gcd(n, d); n /= g; d /= g; return d === 1 ? `${n}` : `${n}/${d}`; };
const dec = (n, p) => String(+(n / 10 ** p).toFixed(p)); // 소수는 정수로 계산하고 마지막에 점만 찍는다
/** r: 0 이상 1 미만 난수. 각 단원은 [문제, 정답, 오답 후보들]을 돌려준다 */
export function topics(r) {
  const I = (a, b) => a + Math.floor(r() * (b - a + 1)), near = (n, s = 1) => [n + s, n - s, n + 2 * s, n - 2 * s].filter(x => x >= 0);
  const add = (a, b, w = near(a + b)) => [`${a} + ${b} = ?`, a + b, w], sub = (a, b, w = near(a - b)) => [`${a} − ${b} = ?`, a - b, w], mul = (a, b, w) => [`${a} × ${b} = ?`, a * b, w], div = (q, b, w) => [`${q * b} ÷ ${b} = ?`, q, w];
  return {
    1: { add: () => add(I(1, 9), I(1, 9)), sub: () => { const b = I(1, 9); return sub(b + I(0, 9), b); } },
    2: { add: () => { const a = I(11, 79), b = I(5, 99 - a); return add(a, b, [a + b + 10, a + b - 10].filter(x => x > 0)); }, sub: () => { const a = I(21, 99), b = I(5, a - 11); return sub(a, b, [a - b + 10, a - b - 10].filter(x => x >= 0)); }, times: () => { const a = I(2, 9), b = I(2, 9); return mul(a, b, near(a * b, r() < .5 ? a : b)); } },
    3: { add: () => { const a = I(12, 60) * 10, b = I(11, 39) * 10; return add(a, b, near(a + b, r() < .5 ? 10 : 100)); }, sub: () => { const b = I(11, 40) * 10, a = b + I(11, 50) * 10; return sub(a, b, near(a - b, r() < .5 ? 10 : 100)); }, times: () => { const a = I(11, 24), b = I(2, 5); return mul(a, b, near(a * b, r() < .5 ? 10 : b)); }, divide: () => { const q = I(2, 9), b = I(2, 9); return div(q, b, near(q)); } },
    4: {
      times: () => { const a = I(2, 30) * 10, b = I(2, 9) * 10; return mul(a, b, [a * b * 10, a * b / 10]); }, divide: () => { const q = I(2, 9), b = I(2, 9) * 10; return div(q, b, [q * 10, ...near(q)]); },
      fraction: () => { const d = I(5, 12), a = I(1, d - 2), b = I(1, d - a - 1 || 1); return r() < .5 ? [`${a}/${d} + ${b}/${d} = ?`, `${a + b}/${d}`, [`${a + b}/${d * 2}`, `${a + b + 1}/${d}`]] : [`${a + b}/${d} − ${b}/${d} = ?`, `${a}/${d}`, [`${a + 1}/${d}`, `${a}/${d * 2}`]]; },
      decimal: () => { const a = I(11, 69), b = I(3, 29); return r() < .5 || b >= a ? [`${dec(a, 1)} + ${dec(b, 1)} = ?`, dec(a + b, 1), near(a + b, r() < .5 ? 1 : 10).map(x => dec(x, 1))] : [`${dec(a, 1)} − ${dec(b, 1)} = ?`, dec(a - b, 1), near(a - b, r() < .5 ? 1 : 10).map(x => dec(x, 1))]; }
    },
    5: {
      mixed: () => { const a = I(2, 20), b = I(2, 9), c = I(2, 9); return [`${a} + ${b} × ${c} = ?`, a + b * c, [(a + b) * c]]; },
      fraction: () => { const [p, q] = [[2, 3], [2, 5], [3, 4], [2, 7], [3, 5], [4, 5], [2, 4], [3, 6]][I(0, 7)]; return [`1/${p} + 1/${q} = ?`, frac(p + q, p * q), [`2/${p + q}`, frac(p + q + 1, p * q)]]; },
      decimal: () => { const a = I(2, 25), b = I(2, 9); return [`${dec(a, 1)} × ${b} = ?`, dec(a * b, 1), [dec(a * b, 2), dec(a * b, 0), dec(a * b + b, 1)]]; },
      gcd: () => { const g = I(2, 9), [m, n] = [[2, 3], [3, 4], [2, 5], [3, 5]][I(0, 3)], a = g * m, b = g * n; return r() < .5 ? [`${a}와 ${b}의 최대공약수는?`.replace(/([013678])와/, '$1과'), g, [g * 2, g + 1, a]] : [`${a}와 ${b}의 최소공배수는?`.replace(/([013678])와/, '$1과'), g * m * n, [a * b, g * m * n * 2, g]]; }
    },
    6: {
      fraction: () => { const d = I(3, 9), n = I(1, d - 1), k = I(2, 6); return r() < .5 ? [`${n}/${d} ÷ ${k} = ?`, frac(n, d * k), [frac(n * k, d), frac(n, d + k)]] : [`${k} ÷ 1/${d} = ?`, k * d, [frac(k, d), k + d]]; },
      decimal: () => { const b = I(2, 9), q = I(2, 12), p = I(0, 1); return p ? [`${dec(q * b, 1)} ÷ ${dec(b, 1)} = ?`, q, [dec(q, 1), q * 10]] : [`${dec(q * b, 1)} ÷ ${b} = ?`, dec(q, 1), [q, dec(q, 2)]]; },
      percent: () => { const p = [10, 20, 25, 30, 40, 50, 60, 75][I(0, 7)], n = I(1, 10) * 20; return [`${n}의 ${p}%는?`, n * p / 100, [n - n * p / 100, n * p / 10, n * p / 100 + 5].filter(x => x > 0)]; }
    }
  };
}
const SECONDS = { 1: 5, 2: 5, 3: 6, 4: 7, 5: 8, 6: 8 };
export function makePack({ grade, count = 20, topic = null, random = Math.random }) {
  const all = topics(random)[grade]; if (!all) throw Error('학년은 1에서 6 사이로 적어 주세요.');
  const names = topic ? topic.split(',') : Object.keys(all), bad = names.find(n => !Object.hasOwn(all, n)); if (bad) throw Error(`${grade}학년에는 "${bad}" 단원이 없어요. 쓸 수 있는 단원: ${Object.keys(all).join(', ')}`);
  if (!(Number.isInteger(count) && count >= 1 && count <= 200)) throw Error('문제 수는 1에서 200 사이로 적어 주세요.');
  const questions = [], seen = new Set();
  for (let tries = 0; questions.length < count && tries < count * 60; tries++) {
    const [q, a, wrongs] = all[names[questions.length % names.length]](), answer = String(a), ok = [...new Set(wrongs.map(String))].filter(w => w !== answer);
    if (seen.has(q) && tries < count * 40 || !ok.length) continue; seen.add(q); questions.push({ q, answer, wrong: ok[Math.floor(random() * ok.length)] });
  }
  const { pack, errors } = checkPack({ title: `초${grade} 연산`, seconds: SECONDS[grade], questions }); if (!pack) throw Error(errors.join('\n')); return pack;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = process.argv.slice(2), get = k => { const i = a.indexOf('--' + k); return i < 0 ? undefined : a[i + 1]; };
  if (!a.length || a.includes('--help')) { console.log('node make-math.mjs --grade 4 [--count 20] [--topic fraction,decimal] [--out 파일.json]\n'); for (const [g, t] of Object.entries(topics(Math.random))) console.log(`${g}학년: ${Object.keys(t).join(', ')}`); process.exit(0); }
  try { const p = makePack({ grade: Number(get('grade')), count: Number(get('count') ?? 20), topic: get('topic') }), s = JSON.stringify(p, null, 2) + '\n', out = get('out'); if (out) { await writeFile(out, s); console.log(`${out}: "${p.title}" ${p.questions.length}문제`); } else process.stdout.write(s); } catch (e) { console.error(e.message); process.exit(1); }
}
