// 스킬 폴더 → downloads/quizslash-skill.zip. src/pack.js가 정본이라 먼저 맞춘다
import { copyFile, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const at = p => fileURLToPath(new URL('../' + p, import.meta.url));
await copyFile(at('src/pack.js'), at('skills/quizslash/scripts/pack.js')); await rm(at('downloads/quizslash-skill.zip'), { force: true });
execFileSync('zip', ['-qrX', at('downloads/quizslash-skill.zip'), 'quizslash', '-x', '*.DS_Store'], { cwd: at('skills') });
