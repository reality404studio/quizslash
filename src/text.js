// 글자판. 캔버스에 그려 텍스처로 쓴다
import * as THREE from 'three';
export const FONT = 'QuizSlash';
export async function loadFont() {
  const f = new FontFace(FONT, 'url(assets/fonts/NanumGothic-Bold.ttf)');
  await f.load(); document.fonts.add(f);
}
function lines(c, text, max, limit) {
  if (limit === 1 || c.measureText(text).width <= max) return [text];
  // 두 줄이 가장 고르게 나뉘는 띄어쓰기를 찾는다
  const w = text.split(' '); let best = [text], score = c.measureText(text).width;
  for (let i = 1; i < w.length; i++) { const p = [w.slice(0, i).join(' '), w.slice(i).join(' ')], s = Math.max(...p.map(t => c.measureText(t).width)); if (s < score) { score = s; best = p; } }
  return best;
}
/** 크기(m)가 정해진 글자판. set(글자)는 바뀔 때만 다시 그린다 */
export function panel(w, h, { bg = '#fffdf4', fg = '#1c2340', edge = '#1c2340', radius = .3, border = .055, size = .62, rows = 1, density = 440, stroke = null } = {}) {
  const cv = document.createElement('canvas'); cv.width = Math.round(w * density); cv.height = Math.round(h * density);
  const c = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: bg !== 'solid', toneMapped: false }));
  let last = null;
  mesh.userData.set = (text, o = {}) => {
    text = String(text); const key = text + JSON.stringify(o); if (key === last) return mesh; last = key;
    const W = cv.width, H = cv.height, b = H * border, colors = { bg, fg, edge, ...o };
    c.clearRect(0, 0, W, H);
    if (colors.bg) {
      c.fillStyle = colors.edge; c.beginPath(); c.roundRect(0, 0, W, H, H * radius); c.fill();
      c.fillStyle = colors.bg; c.beginPath(); c.roundRect(b, b, W - b * 2, H - b * 2, H * radius - b); c.fill();
    }
    let px = H * size, ls; const max = W - Math.max(b * 2, H * .12) * 2;
    for (; ; px *= .94) {
      c.font = `${px}px ${FONT}`; ls = lines(c, text, max, px < H * size * .8 ? rows : 1);
      if (Math.max(...ls.map(t => c.measureText(t).width)) <= max && ls.length * px * 1.14 <= H - b * 2.4 || px < 12) break;
    }
    c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
    ls.forEach((t, i) => {
      const y = H / 2 + (i - (ls.length - 1) / 2) * px * 1.14 + px * .36;
      if (stroke) { c.strokeStyle = stroke; c.lineWidth = px * .2; c.strokeText(t, W / 2, y); }
      c.fillStyle = colors.fg; c.fillText(t, W / 2, y);
    });
    tex.needsUpdate = true; return mesh;
  };
  return mesh;
}
