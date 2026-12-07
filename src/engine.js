const CDN = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd";
const FFMPEG_URL = "https://unpkg.com/@ffmpeg/ffmpeg@0.12.10/dist/esm/index.js";
const UTIL_URL = "https://unpkg.com/@ffmpeg/util@0.12.1/dist/esm/index.js";

let ffmpeg = null;
let loading = null;

async function ensureFFmpeg(log) {
  if (ffmpeg) return ffmpeg;
  if (loading) return loading;

  loading = (async () => {
    const { FFmpeg } = await import(FFMPEG_URL);
    const { toBlobURL } = await import(UTIL_URL);
    const inst = new FFmpeg();
    inst.on("log", ({ message }) => log && log(message));
    await inst.load({
      coreURL: await toBlobURL(`${CDN}/ffmpeg-core.js`, "text/javascript"),
      wasmURL: await toBlobURL(`${CDN}/ffmpeg-core.wasm`, "application/wasm"),
    });
    ffmpeg = inst;
    loading = null;
    return inst;
  })();

  return loading;
}

export function readMeta(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.preload = "metadata";
    v.muted = true;
    v.src = url;
    v.onloadedmetadata = () => {
      resolve({
        dur: v.duration,
        w: v.videoWidth,
        h: v.videoHeight,
        size: file.size,
        name: file.name,
      });
      URL.revokeObjectURL(url);
    };
    v.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Metadata video tidak terbaca"));
    };
  });
}

function safeName(name, mode) {
  const base = name.replace(/\.[^.]+$/, "").replace(/[^\w\-]+/g, "_").slice(0, 56);
  const suffix = mode === "copy" ? "patched" : `patched_${mode}p`;
  return `${base || "video"}_${suffix}.mp4`;
}

function buildArgs(mode, inp, out, meta) {
  const common = [
    "-hide_banner",
    "-i", inp,
    "-map", "0:v:0",
    "-map", "0:a?",
    "-map_metadata", "-1",
    "-fflags", "+bitexact",
    "-flags:v", "+bitexact",
    "-flags:a", "+bitexact",
    "-movflags", "+faststart+use_metadata_tags",
    "-brand", "isom",
    "-metadata", "encoder=Lavf60.16.100",
    "-metadata", "handler_name=VideoHandler",
  ];

  if (mode === "copy") {
    return [...common, "-c", "copy", out];
  }

  const target = mode === "1080" ? 1920 : 1280;
  const srcShort = Math.min(meta.w, meta.h) || target;
  const needScale = srcShort > target;

  const vf = needScale
    ? `scale=${target}:-2:flags=lanczos+accurate_rnd+full_chroma_int`
    : `scale=${target}:-2:flags=lanczos`;

  const vMax = mode === "1080" ? "16M" : "8M";
  const vBuf = mode === "1080" ? "24M" : "12M";

  return [
    ...common,
    "-vf", vf,
    "-c:v", "libx264",
    "-profile:v", "high",
    "-preset", "medium",
    "-crf", "18",
    "-maxrate", vMax,
    "-bufsize", vBuf,
    "-pix_fmt", "yuv420p",
    "-c:a", "aac",
    "-b:a", "192k",
    "-ar", "48000",
    out,
  ];
}

export async function patch(file, meta, mode, onProgress) {
  const eng = await ensureFFmpeg();
  const stamp = Date.now();
  const inp = `in_${stamp}.mp4`;
  const out = `out_${stamp}.mp4`;

  onProgress && onProgress(0.06, "Menyiapkan buffer…");
  const buffer = new Uint8Array(await file.arrayBuffer());
  await eng.writeFile(inp, buffer);

  onProgress && onProgress(
    0.2,
    mode === "copy"
      ? "Rewrite container (tanpa re-encode)…"
      : `Re-encode ke ${mode}p (Lanczos · CRF 18)…`
  );

  await eng.exec(buildArgs(mode, inp, out, meta));

  onProgress && onProgress(0.9, "Membaca hasil…");
  const data = await eng.readFile(out);
  await eng.deleteFile(inp);
  await eng.deleteFile(out);

  const blob = new Blob([data.buffer], { type: "video/mp4" });
  onProgress && onProgress(1, "Selesai");

  return {
    blob,
    filename: safeName(meta.name, mode),
    oldSize: meta.size,
    newSize: blob.size,
  };
}

export function save(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4500);
}
