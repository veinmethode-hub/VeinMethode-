import "../public/coi-serviceworker.js";
import { initBackground, pauseBackground, resumeBackground } from "./background.js";
import { initRipple, burstAt } from "./ripple.js";
import { readMeta, patch, save } from "./engine.js";
import { fmtBytes, renderInfo, setProgress } from "./ui.js";

initBackground();
initRipple();

const $ = (id) => document.getElementById(id);
const drop = $("drop");
const fileIn = $("file");
const infoEl = $("info");
const optwrap = $("optwrap");
const seg = $("seg");
const rowEl = $("row");
const progEl = $("prog");
const fillEl = $("fill");
const statEl = $("stat");
const runBtn = $("run");
const resetBtn = $("reset");

let curFile = null;
let curMeta = null;
let mode = "copy";

function reset() {
  curFile = null;
  curMeta = null;
  fileIn.value = "";
  mode = "copy";
  for (const b of seg.children) {
    b.classList.toggle("active", b.dataset.mode === "copy");
  }
  infoEl.classList.remove("show");
  infoEl.innerHTML = "";
  optwrap.classList.remove("show");
  rowEl.classList.add("hidden");
  progEl.classList.remove("show");
  setProgress(fillEl, statEl, 0, "");
  runBtn.disabled = false;
  runBtn.textContent = "Proses Video";
  resumeBackground();
}

async function pick(file) {
  if (!file) return;
  if (!file.type.startsWith("video/")) {
    alert("Pilih file video.");
    return;
  }
  reset();
  try {
    const meta = await readMeta(file);
    curFile = file;
    curMeta = meta;
    renderInfo(infoEl, meta);
    optwrap.classList.add("show");
    rowEl.classList.remove("hidden");
  } catch (err) {
    alert(err.message);
  }
}

drop.addEventListener("click", () => fileIn.click());
fileIn.addEventListener("change", (e) => pick(e.target.files[0]));

for (const ev of ["dragenter", "dragover"]) {
  drop.addEventListener(ev, (e) => {
    e.preventDefault();
    drop.classList.add("drag");
  });
}
for (const ev of ["dragleave", "drop"]) {
  drop.addEventListener(ev, (e) => {
    e.preventDefault();
    drop.classList.remove("drag");
  });
}
drop.addEventListener("drop", (e) => pick(e.dataTransfer.files[0]));

seg.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-mode]");
  if (!btn) return;
  mode = btn.dataset.mode;
  for (const b of seg.children) {
    b.classList.toggle("active", b === btn);
  }
});

resetBtn.addEventListener("click", reset);

runBtn.addEventListener("click", async (e) => {
  if (!curFile) return;
  burstAt(e.clientX, e.clientY);
  runBtn.disabled = true;
  runBtn.textContent = "Memproses…";
  progEl.classList.add("show");
  pauseBackground();

  try {
    const result = await patch(curFile, curMeta, mode, (p, txt) => {
      setProgress(fillEl, statEl, p, txt);
    });
    setProgress(fillEl, statEl, 1, `Selesai · ${fmtBytes(result.oldSize)} → ${fmtBytes(result.newSize)}`);
    save(result.blob, result.filename);
    runBtn.textContent = "Selesai ✓";
    resumeBackground();
  } catch (err) {
    console.error(err);
    setProgress(fillEl, statEl, 0, `Gagal: ${err.message}`);
    runBtn.disabled = false;
    runBtn.textContent = "Coba Lagi";
    resumeBackground();
  }
});
