export function fmtBytes(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1048576) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1073741824) return `${(n / 1048576).toFixed(1)} MB`;
  return `${(n / 1073741824).toFixed(2)} GB`;
}

export function fmtDuration(sec) {
  const m = Math.floor(sec / 60);
  const s = String(Math.floor(sec % 60)).padStart(2, "0");
  return `${m}:${s}`;
}

export function resolutionLabel(w, h) {
  const short = Math.min(w, h);
  if (!w || !h) return "tidak diketahui";
  if (short >= 2160) return `${w}×${h} · 4K`;
  if (short >= 1440) return `${w}×${h} · 2K`;
  if (short >= 1080) return `${w}×${h} · Full HD`;
  if (short >= 720) return `${w}×${h} · HD`;
  return `${w}×${h} · SD`;
}

export function renderInfo(el, meta) {
  el.innerHTML = "";
  const rows = [
    ["File", meta.name],
    ["Ukuran", fmtBytes(meta.size)],
    ["Durasi", fmtDuration(meta.dur)],
    ["Resolusi", resolutionLabel(meta.w, meta.h)],
  ];
  for (const [k, v] of rows) {
    const div = document.createElement("div");
    const b = document.createElement("b");
    b.textContent = `${k}: `;
    div.append(b, document.createTextNode(v));
    el.appendChild(div);
  }
  el.classList.add("show");
}

export function setProgress(fillEl, statEl, pct, text) {
  fillEl.style.width = `${Math.round(pct * 100)}%`;
  statEl.textContent = text || "";
}
