// Simple, free, in-browser audio: a looping cheerful bed plus short sound effects.
let ctx = null;
let master = null;
let timer = null;

export function getAudio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.08;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return { ctx, master };
}

export function startMusic() {
  const { ctx: ac, master: bus } = getAudio();
  stopMusic();
  const chords = [[262, 330, 392], [220, 262, 330], [196, 247, 294], [233, 294, 349]];
  let k = 0;
  const play = () => {
    const t = ac.currentTime;
    chords[k % 4].forEach((f) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(1, t + 0.8);
      g.gain.linearRampToValueAtTime(0, t + 3.8);
      o.connect(g);
      g.connect(bus);
      o.start(t);
      o.stop(t + 4);
    });
    k++;
  };
  play();
  timer = setInterval(play, 3500);
}

export function stopMusic() {
  if (timer) clearInterval(timer);
  timer = null;
}

export function playSfx(kind) {
  const { ctx: ac, master: bus } = getAudio();
  const t = ac.currentTime;
  const tone = (f, dur, vol) => {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = 'sine';
    o.frequency.value = f;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(bus);
    o.start(t);
    o.stop(t + dur);
  };
  if (kind === 'pop') tone(520, 0.12, 0.5);
  if (kind === 'ding') tone(1046, 0.5, 0.4);
  if (kind === 'cheer') [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.4, 0.3), i * 120));
}
