// 문제 파일 검사: node check.mjs 파일.json
import { readFile } from 'node:fs/promises';
import { readPack, packToHash } from './pack.js';
const SITE = 'https://quizslash.reality404studio.workers.dev/', file = process.argv[2];
if (!file) { console.error('쓰는 법: node check.mjs 파일.json'); process.exit(2); }
let text; try { text = await readFile(file, 'utf8'); } catch { console.error(`파일을 열 수 없어요: ${file}`); process.exit(2); }
const { pack, errors } = readPack(text);
if (!pack) { console.error(errors.join('\n')); process.exit(1); }
const n = pack.questions.length, seen = new Set(), dup = pack.questions.filter(q => seen.size === seen.add(q.q).size), ox = pack.questions.filter(q => 'OX'.includes(q.answer) && 'OX'.includes(q.wrong));
console.log(`통과: "${pack.title}" ${n}문제`);
if (dup.length) console.log(`참고: 같은 문제가 ${dup.length}번 겹쳐요 (${dup[0].q})`);
if (ox.length > 5) { const o = ox.filter(q => q.answer === 'O').length; if (o < ox.length * .3 || o > ox.length * .7) console.log(`참고: O가 ${o}개, X가 ${ox.length - o}개로 치우쳤어요`); }
const link = `${SITE}#q=${await packToHash(pack)}`; console.log(link.length <= 8000 ? `바로 플레이하는 링크: ${link}` : '문제가 많아 링크 대신 파일로 올려 주세요');
