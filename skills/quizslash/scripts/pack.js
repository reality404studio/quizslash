// 문제 파일(JSON)을 읽고 검사한다. 화면과 무관해서 브라우저와 Node 양쪽에서 쓴다.
//
// { "title": "우리 반 역사 퀴즈", "questions": [
//   { "q": "한글을 만든 왕은?", "answer": "세종", "wrong": "태조", "tip": "1443년에 만들었어요" } ] }

export const LIMITS = { questions: 200, title: 30, q: 40, choice: 12, tip: 40, bytes: 512 * 1024 };
const len = s => [...s].length;
const asText = v => (typeof v === 'number' && Number.isFinite(v)) || typeof v === 'boolean' ? String(v) : typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '';

/** 챗봇 답을 통째로 붙여넣어도 되도록 앞뒤 설명과 ``` 표시를 걷어낸다 */
function extract(text) {
  const t = text.replace(/^\uFEFF/, '').trim();
  try { return JSON.parse(t); } catch { /* 아래에서 JSON 부분만 다시 찾는다 */ }
  const a = t.search(/[{[]/), b = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
  if (a < 0 || b <= a) return undefined;
  try { return JSON.parse(t.slice(a, b + 1)); } catch { return undefined; }
}

/** 글자 → { pack, errors }. errors가 비어 있을 때만 pack이 있다 */
export function readPack(text) {
  if (text.length > LIMITS.bytes) return { pack: null, errors: ['파일이 너무 커요. 512KB보다 작아야 해요.'] };
  const raw = extract(text);
  if (raw === undefined) return { pack: null, errors: ['JSON으로 읽을 수 없어요. 쉼표나 따옴표가 빠졌는지 확인해 주세요.'] };
  return checkPack(raw);
}

export function checkPack(raw) {
  const errors = [], src = Array.isArray(raw) ? { questions: raw } : raw;
  if (!src || typeof src !== 'object' || !Array.isArray(src.questions)) return { pack: null, errors: ['"questions" 목록이 없어요.'] };
  if (!src.questions.length) errors.push('문제가 하나도 없어요.');
  if (src.questions.length > LIMITS.questions) errors.push(`문제는 ${LIMITS.questions}개까지예요. 지금은 ${src.questions.length}개예요.`);
  const title = asText(src.title) || '내 문제';
  if (len(title) > LIMITS.title) errors.push(`제목은 ${LIMITS.title}자까지예요.`);
  let seconds;
  if (src.seconds !== undefined) {
    seconds = Number(src.seconds);
    if (!(seconds >= 3 && seconds <= 12)) errors.push('"seconds"는 3에서 12 사이 숫자여야 해요.');
  }
  const questions = src.questions.slice(0, LIMITS.questions).map((it, i) => {
    const n = `${i + 1}번 문제`, q = asText(it?.q), answer = asText(it?.answer), wrong = asText(it?.wrong), tip = asText(it?.tip);
    if (!q) errors.push(`${n}: "q"(문제)가 비어 있어요.`);
    if (!answer) errors.push(`${n}: "answer"(정답)가 비어 있어요.`);
    if (!wrong) errors.push(`${n}: "wrong"(오답)이 비어 있어요.`);
    if (answer && answer === wrong) errors.push(`${n}: 정답과 오답이 똑같아요.`);
    if (len(q) > LIMITS.q) errors.push(`${n}: 문제는 ${LIMITS.q}자까지예요.`);
    for (const c of [answer, wrong]) if (len(c) > LIMITS.choice) errors.push(`${n}: 선택지 "${c}"가 길어요. ${LIMITS.choice}자까지예요.`);
    if (len(tip) > LIMITS.tip) errors.push(`${n}: "tip"은 ${LIMITS.tip}자까지예요.`);
    return { q, answer, wrong, ...(tip && { tip }) };
  });
  return errors.length ? { pack: null, errors } : { pack: { title, ...(seconds && { seconds }), questions }, errors };
}

/** 정답 자리를 섞는다. O/X 문제만 늘 O가 왼쪽 */
export function toRound(item, random = Math.random) {
  const ox = [item.answer, item.wrong].sort().join() === 'O,X';
  const correct = ox ? (item.answer === 'O' ? 0 : 1) : random() < .5 ? 0 : 1;
  return { ...item, correct, choices: correct === 0 ? [item.answer, item.wrong] : [item.wrong, item.answer] };
}

export function shuffled(list, random = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// ---- 링크로 보내기: 문제를 주소의 # 뒤에 넣는다. # 뒤는 서버로 전송되지 않는다 ----
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
export async function packToHash(pack) {
  const z = await pipe(new TextEncoder().encode(JSON.stringify(pack)), new CompressionStream('deflate-raw'));
  let s = ''; for (const b of z) s += String.fromCharCode(b);
  return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}
export async function hashToPack(hash) {
  try {
    const bytes = Uint8Array.from(atob(hash.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
    const out = [], reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    for (let size = 0; ;) { // 작은 링크가 거대하게 풀리는 일을 막는다
      const { done, value } = await reader.read(); if (done) break;
      size += value.length; if (size > LIMITS.bytes) { reader.cancel(); throw 0; } out.push(value);
    }
    return readPack(await new Blob(out).text());
  } catch { return { pack: null, errors: ['링크에 든 문제를 읽을 수 없어요. 링크가 잘렸는지 확인해 주세요.'] }; }
}
