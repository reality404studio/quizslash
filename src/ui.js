// 화면 아래 조작판과 문제 넣기 창
import { readPack, packToHash, hashToPack } from './pack.js';
const $ = id => document.getElementById(id), KEY = 'quizslash.pack', MAPKEY = 'quizslash.map', SPKEY = 'quizslash.speed';
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* 저장이 막혀 있어도 게임은 된다 */ } } };

export function createUI({ maps, speeds, setSpeed, start, mute, stop, setPack, setMap, enter }) {
  const dlg = $('packs'), msg = $('msg'); let pack = null;
  const tell = (text, bad) => { msg.textContent = text; msg.className = bad ? 'bad' : 'good'; };
  function use(p, keep = true) {
    pack = p; setPack(p); $('packName').textContent = p ? p.title : '초등 산수'; $('packCount').textContent = p ? `${p.questions.length}문제` : '끝없이';
    $('share').hidden = !p; $('start').textContent = '시작'; if (keep) store.set(KEY, p && JSON.stringify(p));
  }
  function take(text) { const { pack: p, errors } = readPack(text); if (p) { use(p); tell(`"${p.title}" ${p.questions.length}문제를 넣었어요.`); $('paste').value = ''; } else tell(errors.slice(0, 5).join('\n') + (errors.length > 5 ? `\n그 밖에 ${errors.length - 5}곳` : ''), true); }
  async function file(f) { if (!f) return; if (f.size > 1e6) return tell('파일이 너무 커요. 512KB보다 작아야 해요.', true); try { take(await f.text()); } catch { tell('파일을 열 수 없어요.', true); } }

  $('start').onclick = start; $('stop').onclick = stop; $('sound').onclick = e => { const m = mute(); e.currentTarget.textContent = m ? '소리 켜기' : '소리 끄기'; };
  $('open').onclick = () => { tell(''); dlg.showModal(); }; $('close').onclick = () => dlg.close(); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  $('file').onchange = e => { file(e.target.files[0]); e.target.value = ''; };
  $('usePaste').onclick = () => $('paste').value.trim() ? take($('paste').value) : tell('붙여넣은 글이 없어요.', true);
  for (const k of ['dragover', 'drop']) addEventListener(k, e => { e.preventDefault(); if (k === 'drop' && e.dataTransfer.files[0]) { if (!dlg.open) dlg.showModal(); file(e.dataTransfer.files[0]); } });
  $('useMath').onclick = () => { use(null); tell('초등 산수로 바꿨어요.'); };
  $('useOX').onclick = async () => { try { take(await (await fetch('quizzes/ox-space.json')).text()); } catch { tell('예시 문제를 불러오지 못했어요.', true); } };
  $('share').onclick = async () => {
    const url = `${location.origin}${location.pathname}#q=${await packToHash(pack)}`;
    if (url.length > 8000) return tell('문제가 많아서 링크로 만들 수 없어요. 파일로 보내 주세요.', true);
    try { await navigator.clipboard.writeText(url); tell('링크를 복사했어요. 헤드셋에서 열면 이 문제로 시작해요.'); } catch { $('paste').value = url; $('paste').select(); tell('아래 칸의 링크를 복사해 주세요.'); }
  };
  const pick = $('maps'); if (maps.length < 2) pick.hidden = true;
  for (const m of maps) { const b = document.createElement('button'); b.textContent = m.name; b.style.setProperty('--c', m.color); b.dataset.id = m.id; b.onclick = () => { setMap(m.id); store.set(MAPKEY, m.id); mark(m.id); }; pick.append(b); }
  const mark = id => pick.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id));
  for (const s of speeds) { const b = document.createElement('button'); b.textContent = s.name; b.dataset.id = s.id; b.onclick = () => setSpeed(s.id); $('speeds').append(b); }
  for (const [id, kind, xr] of [['vr', 'vr', 'immersive-vr'], ['mr', 'mr', 'immersive-ar']]) {
    navigator.xr?.isSessionSupported(xr).then(ok => { $(id).hidden = !ok; }).catch(() => { });
    $(id).onclick = async () => { $('warn').textContent = ''; try { await enter(kind); } catch { $('warn').textContent = '헤드셋 화면을 열지 못했어요. 한 번 더 눌러 주세요.'; } };
  }
  async function fromLink() { const m = location.hash.match(/^#q=(.+)/); if (!m) return false; const { pack: p, errors } = await hashToPack(m[1]); if (p) use(p); else { dlg.showModal(); tell(errors[0], true); } return !!p; }
  addEventListener('hashchange', fromLink);
  return {
    initial() { const map = store.get(MAPKEY) || maps[0].id; mark(map); return { map, speed: store.get(SPKEY) }; },
    speed(id) { store.set(SPKEY, id); $('speeds').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id)); },
    async boot() { if (!await fromLink()) { const s = store.get(KEY), r = s && readPack(s); if (r?.pack) use(r.pack, false); } document.body.classList.add('ready'); },
    playing(on) { document.body.classList.toggle('playing', on); }, finish() { $('start').textContent = '다시 하기'; }, busy: () => dlg.open
  };
}
