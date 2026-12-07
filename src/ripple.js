const rc = document.getElementById("rippleCanvas");
const rx = rc.getContext("2d");
let RW = 0, RH = 0;
const DPR = Math.min(devicePixelRatio || 1, 2);
let ripples = [];
let rafId = null;

function resize() {
  RW = innerWidth;
  RH = innerHeight;
  rc.width = RW * DPR;
  rc.height = RH * DPR;
  rc.style.width = RW + "px";
  rc.style.height = RH + "px";
  rx.setTransform(DPR, 0, 0, DPR, 0, 0);
}

function spawn(x, y, strength) {
  ripples.push({ x, y, r: 2, max: 118 + Math.random() * 70, life: 1, strength: strength || 1 });
  if (ripples.length > 40) ripples.shift();
}

function frame() {
  rx.clearRect(0, 0, RW, RH);
  for (let i = ripples.length - 1; i >= 0; i--) {
    const p = ripples[i];
    p.r += (p.max - p.r) * 0.085;
    p.life -= 0.022;
    if (p.life <= 0) {
      ripples.splice(i, 1);
      continue;
    }
    const a = p.life * 0.55 * p.strength;
    rx.beginPath();
    rx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    rx.strokeStyle = `rgba(255,60,88,${a})`;
    rx.lineWidth = 2.4 * p.life + 0.4;
    rx.shadowColor = "rgba(255,39,64,.9)";
    rx.shadowBlur = 16;
    rx.stroke();

    rx.beginPath();
    rx.arc(p.x, p.y, p.r * 0.66, 0, Math.PI * 2);
    rx.strokeStyle = `rgba(255,150,168,${a * 0.55})`;
    rx.lineWidth = 1.3 * p.life + 0.3;
    rx.stroke();
  }
  rx.shadowBlur = 0;
  rafId = requestAnimationFrame(frame);
}

function onDown(e) {
  const pt = e.touches ? e.touches[0] : e;
  if (!pt) return;
  spawn(pt.clientX, pt.clientY, 1);
}

function onMove(e) {
  if (e.pressure > 0 && e.pointerType === "touch") {
    spawn(e.clientX, e.clientY, 0.55);
  }
}

export function initRipple() {
  resize();
  addEventListener("resize", resize);
  addEventListener("pointerdown", onDown, { passive: true });
  addEventListener("pointermove", onMove, { passive: true });
  if (rafId === null) frame();
}

export function destroyRipple() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  removeEventListener("resize", resize);
  removeEventListener("pointerdown", onDown);
  removeEventListener("pointermove", onMove);
}

export function burstAt(x, y) {
  spawn(x, y, 1.6);
}
