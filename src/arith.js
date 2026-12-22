// 기본 문제: 덧셈, 뺄셈, 구구단을 끝없이 만든다
export function makeArithmetic(random = Math.random, { numberMax = 30, tableMax = 9 } = {}) {
  const int = (a, b) => a + Math.floor(random() * (b - a + 1)), op = int(0, 2);
  let a, b, answer;
  if (op === 0) { a = int(2, numberMax); b = int(2, numberMax); answer = a + b; }
  if (op === 1) { a = int(3, numberMax); b = int(1, a - 1); answer = a - b; }
  if (op === 2) { a = int(2, tableMax); b = int(2, tableMax); answer = a * b; }
  const delta = [-2, -1, 1, 2][int(0, 3)], wrong = answer + delta < 0 ? answer + 1 : answer + delta;
  return { q: `${a} ${'+−×'[op]} ${b} = ?`, answer: String(answer), wrong: String(wrong) };
}
