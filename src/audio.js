// 소리는 모두 그 자리에서 합성한다. 음원 파일 없음
export function createAudio() {
  let ac = null, out, muted = false, beat = 0, step = 0;
  const on = () => ac && !muted && ac.state === 'running';
  function tone(f, dur, vol, type = 'sine', slide = 0, at = 0) {
    if (!on()) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + .02);
  }
  function noise(dur, vol, from, to) {
    if (!on()) return; const n = ac.sampleRate * dur | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = b; f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.value = vol; s.connect(f).connect(g).connect(out); s.start();
  }
  const FX = {
    start: () => [523, 659, 784].forEach((f, i) => tone(f, .16, .07, 'triangle', 0, i * .08)),
    slice: () => { noise(.16, .32, 3800, 700); tone(210, .09, .1, 'square', 90); },
    ok: n => [0, 4, 7].forEach((s, i) => tone(587 * 2 ** ((s + Math.min(n, 7)) / 12), .26, .11, 'triangle', 0, i * .055)),
    no: () => { tone(196, .2, .11, 'square', 150); tone(147, .34, .11, 'square', 98, .17); },
    miss: () => tone(300, .2, .05, 'sine', 200),
    boost: () => [440, 554, 659, 880].forEach((f, i) => tone(f, .13, .06, 'square', 0, i * .07)),
    finish: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, .4, .07, 'triangle', 0, i * .1))
  };
  return {
    async unlock() { if (!ac) { ac = new AudioContext(); out = ac.createDynamicsCompressor(); out.connect(ac.destination); } if (ac.state !== 'running') await ac.resume(); },
    play: (k, n = 0) => FX[k]?.(n),
    music(dt, tempo) { // 통통 튀는 반주
      if ((beat += dt * tempo) < .21) return; beat %= .21; const s = step++ % 32, root = [0, 0, 5, 7][s >> 3];
      if (s % 4 === 0) tone(98 * 2 ** (root / 12), .2, .05, 'triangle'); if (s % 4 === 2) noise(.04, .025, 7000, 5000);
      const m = [0, null, 7, 4, null, 7, 9, null, 12, null, 7, 9, 7, null, 4, null][s % 16]; if (m !== null) tone(392 * 2 ** ((m + root) / 12), .13, .018, 'square');
    },
    toggle() { return muted = !muted; }, get muted() { return muted; }
  };
}
