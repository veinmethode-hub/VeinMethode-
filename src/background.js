const bg = document.getElementById("bgCanvas");
const bx = bg.getContext("2d");
let W = 0, H = 0;
const DPR = Math.min(devicePixelRatio || 1, 2);
let strands = [];
let t = 0;
let rafId = null;

function buildStrands() {
  strands = [];
  const count = Math.max(9, Math.round(W / 78));
  for (let i = 0; i < count; i++) {
    strands.push({
      x: (i + 0.5) * (W / count),
      amp: 22 + Math.random() * 58,
      freq: 0.0022 + Math.random() * 0.0032,
      speed: 0.00055 + Math.random() * 0.0011,
      phase: Math.random() * Math.PI * 2,
      drift: (Math.random() - 0.5) * 0.35,
      hue: Math.random(),
    });
  }
}

function resize() {
  W = innerWidth;
  H = innerHeight;
  bg.width = W * DPR;
  bg.height = H * DPR;
  bg.style.width = W + "px";
  bg.style.height = H + "px";
  bx.setTransform(DPR, 0, 0, DPR, 0, 0);
  buildStrands();
}

function frame() {
  t++;
  bx.clearRect(0, 0, W, H);

  const glow = bx.createRadialGradient(W * 0.5, -H * 0.15, 0, W * 0.5, -H * 0.15, H * 0.95);
  glow.addColorStop(0, "rgba(180,0,30,.36)");
  glow.addColorStop(0.55, "rgba(72,0,14,.14)");
  glow.addColorStop(1, "rgba(10,2,4,0)");
  bx.fillStyle = glow;
  bx.fillRect(0, 0, W, H);

  const segs = 26;
  for (const s of strands) {
    s.x += s.drift;
    if (s.x < -60) s.x = W + 60;
    if (s.x > W + 60) s.x = -60;

    bx.beginPath();
    for (let j = 0; j <= segs; j++) {
      const p = j / segs;
      const y = p * H;
      const wob = Math.sin(y * s.freq + t * s.speed * 900 + s.phase) * s.amp;
      const wob2 = Math.cos(y * s.freq * 1.7 + t * s.speed * 520 + s.phase) * s.amp * 0.42;
      const x = s.x + wob + wob2;
      if (j === 0) bx.moveTo(x, y);
      else bx.lineTo(x, y);
    }
    const alpha = 0.17 + s.hue * 0.16;
    bx.strokeStyle = s.hue > 0.68
      ? `rgba(190,10,40,${alpha})`
      : `rgba(125,0,26,${alpha})`;
    bx.lineWidth = 0.8 + s.hue * 1.5;
    bx.shadowColor = "rgba(220,20,55,.5)";
    bx.shadowBlur = 9;
    bx.stroke();
  }
  bx.shadowBlur = 0;

  for (let i = 0; i < 22; i++) {
    const px = ((i * 137.5 + t * 0.42) % (W + 80)) - 40;
    const py = ((i * 219.3 + Math.sin(t * 0.004 + i) * 60 + t * 0.22) % (H + 80)) - 40;
    bx.beginPath();
    bx.arc(px, py, 1.1 + (i % 3) * 0.7, 0, Math.PI * 2);
    bx.fillStyle = `rgba(235,40,70,${0.16 + (i % 4) * 0.07})`;
    bx.fill();
  }

  rafId = requestAnimationFrame(frame);
}

export function initBackground() {
  resize();
  addEventListener("resize", resize);
  if (rafId === null) frame();
}

export function destroyBackground() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  removeEventListener("resize", resize);
}
