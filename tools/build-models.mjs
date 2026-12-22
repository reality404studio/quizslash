// assets/kenney-nature의 OBJ/MTL → src/maps/nature-data.js
import { readFile, writeFile, readdir } from 'node:fs/promises';
const dir = new URL('../assets/kenney-nature/', import.meta.url), out = {};
for (const f of (await readdir(dir)).filter(f => f.endsWith('.obj')).sort()) {
  const name = f.slice(0, -4), mtl = await readFile(new URL(name + '.mtl', dir), 'utf8'), obj = await readFile(new URL(f, dir), 'utf8');
  const names = [], c = [], v = [], t = []; let m = 0;
  for (const l of mtl.split(/\r?\n/)) { const [k, ...a] = l.trim().split(/\s+/); if (k === 'newmtl') names.push(a[0]); if (k === 'Kd') c[names.length - 1] = a.map(x => +(+x).toFixed(3)); }
  for (const l of obj.split(/\r?\n/)) {
    const [k, ...a] = l.trim().split(/\s+/);
    if (k === 'v') v.push(a.slice(0, 3).map(x => +(+x).toFixed(4))); if (k === 'usemtl') m = names.indexOf(a[0]);
    if (k === 'f') { const i = a.map(x => parseInt(x) - 1); for (let j = 1; j < i.length - 1; j++) t.push([i[0], i[j], i[j + 1], m]); }
  }
  out[name] = { v, t, c };
}
await writeFile(new URL('../src/maps/nature-data.js', import.meta.url), `// tools/build-models.mjs가 만든 파일. 모델: Kenney Nature Kit (CC0)\nexport default ${JSON.stringify(out)};\n`);
