import { CHARACTERS } from './scripts.js';

const PALETTE = [
  ['#bde0fe', '#e0f2ff'], ['#ffe8a3', '#fff7d6'], ['#caffbf', '#eaffe6'], ['#d0bfff', '#f1ebff'], ['#ffc8dd', '#fff0f6'],
];

export function drawBackground(ctx, W, H, place, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  const pal = PALETTE[Math.abs(place.length) % PALETTE.length];
  g.addColorStop(0, pal[0]);
  g.addColorStop(1, pal[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // ground
  ctx.fillStyle = '#8ee08b';
  ctx.beginPath();
  ctx.ellipse(W / 2, H * 1.05, W * 0.9, H * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  // moving clouds
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 4; i++) {
    const x = ((t * 25 + i * (W / 3)) % (W + 300)) - 150;
    const y = H * (0.1 + 0.08 * i);
    ctx.beginPath();
    ctx.arc(x, y, 40, 0, Math.PI * 2);
    ctx.arc(x + 50, y - 15, 50, 0, Math.PI * 2);
    ctx.arc(x + 100, y, 40, 0, Math.PI * 2);
    ctx.fill();
  }
  // place-specific details
  if (place === 'night') {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 30; i++) {
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + i);
      ctx.fillRect((i * 137) % W, (i * 71) % (H * 0.5), 3, 3);
    }
    ctx.globalAlpha = 1;
  }
  if (place === 'jungle' || place === 'park') {
    ctx.fillStyle = '#2b8a3e';
    ctx.beginPath();
    ctx.arc(W * 0.08, H * 0.7, 90, 0, Math.PI * 2);
    ctx.arc(W * 0.92, H * 0.7, 100, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Draws one simple character. (x, y) is the centre of the head.
export function drawCharacter(ctx, key, x, y, s, { talking, t, bounce = 0 }) {
  const c = CHARACTERS[key];
  if (!c || !c.color) return;
  const by = y - bounce;
  ctx.save();
  // limbs (wave when talking)
  ctx.strokeStyle = c.color;
  ctx.lineWidth = s * 0.12;
  ctx.lineCap = 'round';
  const wave = talking ? Math.sin(t * 8) * 0.8 : Math.sin(t * 2) * 0.1;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.6, by + s * 0.7);
  ctx.lineTo(x - s * 1.0, by + s * 0.3 + wave * s * 0.4);
  ctx.moveTo(x + s * 0.6, by + s * 0.7);
  ctx.lineTo(x + s * 1.0, by + s * 0.3 - wave * s * 0.4);
  ctx.stroke();
  // mane
  if (c.mane) {
    ctx.fillStyle = c.mane;
    ctx.beginPath();
    ctx.arc(x, by, s * 0.95, 0, Math.PI * 2);
    ctx.fill();
  }
  // ears
  ctx.fillStyle = c.color;
  if (c.ears === 'long') {
    [-1, 1].forEach((sx) => {
      ctx.beginPath();
      ctx.ellipse(x + sx * s * 0.35, by - s * 1.0, s * 0.18, s * 0.6, sx * 0.15, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (c.ears === 'big') {
    [-1, 1].forEach((sx) => {
      ctx.beginPath();
      ctx.arc(x + sx * s * 0.9, by - s * 0.1, s * 0.45, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (c.ears === 'round') {
    [-1, 1].forEach((sx) => {
      ctx.beginPath();
      ctx.arc(x + sx * s * 0.6, by - s * 0.6, s * 0.2, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  // body and head
  ctx.beginPath();
  ctx.ellipse(x, by + s * 0.55, s * 0.6, s * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, by, s * 0.6, 0, Math.PI * 2);
  ctx.fill();
  // face
  const blink = t % 3.6 < 0.12;
  ctx.fillStyle = '#ffffff';
  [-1, 1].forEach((sx) => {
    if (blink) {
      ctx.fillStyle = '#222';
      ctx.fillRect(x + sx * s * 0.25 - s * 0.1, by - s * 0.15, s * 0.2, s * 0.04);
    } else {
      ctx.beginPath();
      ctx.arc(x + sx * s * 0.25, by - s * 0.1, s * 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#222';
      ctx.beginPath();
      ctx.arc(x + sx * s * 0.25, by - s * 0.08, s * 0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
    }
  });
  // mouth: opens and closes while talking
  ctx.strokeStyle = '#333';
  ctx.fillStyle = '#7a1a2a';
  ctx.lineWidth = Math.max(2, s * 0.05);
  if (talking && Math.floor(t * 8) % 2 === 0) {
    ctx.beginPath();
    ctx.ellipse(x, by + s * 0.3, s * 0.18, s * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(x, by + s * 0.2, s * 0.2, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }
  ctx.restore();
}
