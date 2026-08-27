/**
 * Video pipeline.
 *
 * The sources are 1.4-16 MB apiece and 47 MB in total — a portrait clip at
 * 1080x1920 is not something to put on a marketing page. This emits the only
 * things the browser ever sees: an `.mp4` at a sane size and bitrate, and a
 * `.webp` poster for the frame before it plays.
 *
 * ## Why this drives Chrome
 *
 * There is no ffmpeg on this machine, no ImageMagick and no encoder library,
 * and `convert` on PATH is Windows' filesystem tool (`C:\Windows\system32\
 * convert`) — never call it. Chrome is the encoder instead: decode the source
 * into a `<video>`, draw each frame to a canvas at the target size,
 * `canvas.captureStream()`, and record that with `MediaRecorder`.
 *
 * Two consequences worth knowing before changing anything here:
 *
 * - **It runs in real time.** A ten-second clip takes ten seconds to record,
 *   because the canvas stream is produced by playback. Nine clips is about a
 *   minute and a half. The skip check below is what keeps that off every
 *   build.
 * - **The tab must be focused.** `Emulation.setFocusEmulationEnabled` is not
 *   optional: in a tab reporting `visibilityState: "hidden"` the media element
 *   never leaves `readyState 0` — silently, with no `error` event — and
 *   `MediaRecorder` produces a 1 KB file.
 *
 * Sources live in `assets-source/` and are gitignored; `public/video` and the
 * manifest are committed, so a fresh checkout has everything the browser asks
 * for and nothing to encode.
 *
 * Run with `npm run video`. It also runs in `prebuild`.
 */
import sharp from 'sharp';
import fs from 'node:fs/promises';
import { existsSync, statSync, createReadStream, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import path from 'node:path';

/**
 * The hero.
 *
 * `hero2.mp4`, not `hero.mp4`. Both arrived together and either could be the
 * hero, but `hero.mp4` is a 3.5-second *montage* — it cuts between two shots
 * and the frame on the cut is a motion-blurred smear. Behind a headline, on
 * loop, that is a glitch every three and a half seconds. `hero2.mp4` is one
 * continuous twelve-second drift past a torii, which is what a looping hero
 * needs, and the gate is the brand's own crimson.
 *
 * It arrives letterboxed inside a square canvas, so it is cropped back to the
 * picture — see `CROP`.
 */
const SRC_HERO = 'assets-source/hero2.mp4';
const SRC_CLIPS = 'assets-source/videos';
const OUT = 'public/video';
const POSTERS = 'public/media';
const MANIFEST = 'src/lib/video-manifest.js';

/**
 * What each clip is for, and therefore how big it needs to be.
 *
 * The hero is full-bleed behind type, so it gets the width; the journey clips
 * are shown in a portrait card that is never wider than about 460 CSS px, so
 * 540 is already a 2x asset on the widest layout and anything more is bytes
 * nobody can see.
 */
const PROFILES = {
    hero: { width: 1280, fps: 30, bitrate: 1_150_000 },
    journey: { width: 540, fps: 26, bitrate: 700_000 },
};

/**
 * Per-clip source rectangles, as fractions of the source frame.
 *
 * `hero2.mp4` is a widescreen picture delivered inside a 1080x1080 square with
 * black bands top and bottom. Shipping it uncropped would mean encoding the
 * bands, then hiding them with `object-cover` — paying for pixels twice and
 * throwing away a third of the height of the picture in the process. Measured
 * on its own first frame: content runs from 21.9% to 77.9%.
 */
const CROP = {
    hero: { top: 0.219, height: 0.560 },
};

const CHROME = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    `${process.env.LOCALAPPDATA}/Google/Chrome/Application/chrome.exe`,
    '/usr/bin/google-chrome',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((p) => p && existsSync(p));

if (!existsSync(SRC_HERO) && !existsSync(SRC_CLIPS)) {
    console.log(`video: no sources in assets-source — using the committed ${OUT} and manifest`);
    process.exit(0);
}
if (!CHROME) {
    console.log('video: Chrome not found — using the committed output. Encoding needs it.');
    process.exit(0);
}

await fs.mkdir(OUT, { recursive: true });
await fs.mkdir(POSTERS, { recursive: true });

/** Everything to encode: the hero, then the journey clips in story order. */
const jobs = [];
if (existsSync(SRC_HERO)) {
    jobs.push({ name: 'hero', src: SRC_HERO, profile: 'hero' });
}
if (existsSync(SRC_CLIPS)) {
    for (const file of readdirSync(SRC_CLIPS).filter((f) => /\.mp4$/i.test(f)).sort()) {
        jobs.push({
            name: file.replace(/\.mp4$/i, '').toLowerCase(),
            src: path.join(SRC_CLIPS, file),
            profile: 'journey',
        });
    }
}

/* Skip anything already newer than its source, so a rebuild is free — the
   same rule the photography and logo pipelines follow. */
const todo = jobs.filter((j) => {
    const out = path.join(OUT, `${j.name}.mp4`);
    const poster = path.join(POSTERS, `${j.name}-poster.webp`);
    if (!existsSync(out) || !existsSync(poster)) return true;
    return statSync(j.src).mtimeMs > statSync(out).mtimeMs;
});

if (!todo.length) {
    console.log(`video: ${jobs.length} clips, 0 encoded, ${jobs.length} up to date`);
    await writeManifest(jobs);
    process.exit(0);
}

/* ------------------------------------------------------------------ serve */

/**
 * A one-file static server over the source folders.
 *
 * `file://` cannot be seeked reliably, and — more importantly — a document on
 * an opaque origin taints every canvas that touches a frame from it, so
 * `toDataURL` throws `Tainted canvases may not be exported`. Serving the page
 * and the media from the same origin is what makes the read back legal.
 */
const ROOTS = { hero: path.dirname(SRC_HERO), clips: SRC_CLIPS };
const server = createServer((req, res) => {
    const [, root, ...rest] = req.url.split('/');
    const file = ROOTS[root] && path.join(ROOTS[root], decodeURIComponent(rest.join('/')));
    if (!file || !existsSync(file) || !/\.mp4$/i.test(file)) {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end('<!doctype html><meta charset=utf-8><body style="margin:0;background:#000">');
        return;
    }
    res.writeHead(200, { 'Content-Type': 'video/mp4', 'Content-Length': statSync(file).size });
    createReadStream(file).pipe(res);
});
const PORT = 8793;
await new Promise((r) => server.listen(PORT, r));

/* ------------------------------------------------------------------- CDP */

const profileDir = path.join(process.env.TEMP ?? '/tmp', 'nn-video-encode');
const chrome = spawn(CHROME, [
    `--remote-debugging-port=9451`,
    `--user-data-dir=${profileDir}`,
    '--headless=new',
    '--no-first-run',
    '--autoplay-policy=no-user-gesture-required',
    '--window-size=1400,900',
    'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 80 && !target; i++) {
    try {
        target = (await (await fetch('http://127.0.0.1:9451/json/list')).json()).find((t) => t.type === 'page');
    } catch { /* not up yet */ }
    if (!target) await sleep(250);
}
if (!target) throw new Error('video: Chrome never exposed a debugging target');

const ws = new WebSocket(target.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
        const p = pending.get(m.id);
        pending.delete(m.id);
        m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result);
    }
});
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
const send = (method, params = {}) =>
    new Promise((res, rej) => {
        const n = ++id;
        pending.set(n, { resolve: res, reject: rej });
        ws.send(JSON.stringify({ id: n, method, params }));
    });
const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) {
        throw new Error(r.exceptionDetails.text + ' ' + (r.exceptionDetails.exception?.description ?? ''));
    }
    return r.result.value;
};

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setFocusEmulationEnabled', { enabled: true });
await send('Page.navigate', { url: `http://localhost:${PORT}/` });
await sleep(500);

const codec = await evaluate(`(() => {
  const want = ['video/mp4;codecs="avc1.4d402a"', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
  return want.find((t) => MediaRecorder.isTypeSupported(t)) ?? null;
})()`);
if (!codec) throw new Error('video: no MediaRecorder codec available');
const ext = codec.startsWith('video/mp4') ? 'mp4' : 'webm';
console.log(`video: encoding with ${codec}`);

/* --------------------------------------------------------------- encode */

let encoded = 0;
for (const job of todo) {
    const { width: targetW, fps, bitrate } = PROFILES[job.profile];
    const crop = CROP[job.name] ?? { top: 0, height: 1 };
    const url = `http://localhost:${PORT}/${job.profile === 'hero' ? 'hero' : 'clips'}/${encodeURIComponent(path.basename(job.src))}`;

    const result = await evaluate(`(async () => {
      document.body.innerHTML = '';
      const v = document.createElement('video');
      v.src = ${JSON.stringify(url)};
      v.muted = true; v.playsInline = true; v.preload = 'auto';
      document.body.appendChild(v);
      await new Promise((res, rej) => {
        v.onloadeddata = res;
        v.onerror = () => rej(new Error('decode error ' + (v.error && v.error.code)));
        setTimeout(() => rej(new Error('load timeout at readyState ' + v.readyState)), 40000);
      });

      /* The source rectangle, after any letterbox crop. */
      const sy = Math.round(v.videoHeight * ${crop.top});
      const sh = Math.round(v.videoHeight * ${crop.height});

      /* Even dimensions: H.264 chroma subsampling needs them, and an odd
         height makes the encoder either fail or silently pad. */
      const w = ${targetW};
      const h = Math.round(w * sh / v.videoWidth / 2) * 2;
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d', { alpha: false });
      const paint = () => ctx.drawImage(v, 0, sy, v.videoWidth, sh, 0, 0, w, h);

      /* The poster is the first frame, grabbed before recording starts. */
      v.currentTime = 0;
      await new Promise((res) => { v.onseeked = res; });
      paint();
      const poster = canvas.toDataURL('image/jpeg', 0.9);

      const stream = canvas.captureStream(${fps});
      const chunks = [];
      const rec = new MediaRecorder(stream, {
        mimeType: ${JSON.stringify(codec)},
        videoBitsPerSecond: ${bitrate},
      });
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };

      const done = new Promise((res) => { rec.onstop = res; });
      rec.start();

      let raf = 0;
      const draw = () => { paint(); raf = requestAnimationFrame(draw); };
      draw();

      await v.play();
      await new Promise((res) => {
        v.onended = res;
        setTimeout(res, (v.duration + 3) * 1000);
      });
      cancelAnimationFrame(raf);
      /* A beat before stopping, or the encoder drops the tail. */
      await new Promise((r) => setTimeout(r, 220));
      rec.stop();
      await done;

      const blob = new Blob(chunks, { type: ${JSON.stringify(codec)} });
      const buf = await blob.arrayBuffer();
      let binary = '';
      const bytes = new Uint8Array(buf);
      const CH = 0x8000;
      for (let i = 0; i < bytes.length; i += CH) {
        binary += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
      }
      v.remove();
      return JSON.stringify({
        video: btoa(binary),
        poster,
        w, h,
        duration: +v.duration.toFixed(2),
      });
    })()`);

    const { video, poster, w, h, duration } = JSON.parse(result);
    const bytes = Buffer.from(video, 'base64');
    if (bytes.length < 20_000) {
        throw new Error(`video: ${job.name} came back at ${bytes.length} bytes — the tab was not focused`);
    }

    await fs.writeFile(path.join(OUT, `${job.name}.${ext}`), bytes);
    await sharp(Buffer.from(poster.split(',')[1], 'base64'))
        .resize({ width: Math.min(w, 720) })
        .webp({ quality: 70 })
        .toFile(path.join(POSTERS, `${job.name}-poster.webp`));

    job.w = w; job.h = h; job.duration = duration;
    encoded++;
    console.log(
        `  ${job.name.padEnd(12)} ${w}x${h} ${duration}s  ` +
        `${(statSync(job.src).size / 1048576).toFixed(1)}MB -> ${(bytes.length / 1048576).toFixed(2)}MB`,
    );
}

ws.close();
chrome.kill();
server.close();

/* Anything skipped has no measurements from this run; read them back off the
   committed manifest so a partial run cannot blank it. */
await writeManifest(jobs);

const total = jobs.reduce((n, j) => {
    const f = path.join(OUT, `${j.name}.${ext}`);
    return n + (existsSync(f) ? statSync(f).size : 0);
}, 0);
console.log(
    `video: ${jobs.length} clips, ${encoded} encoded, ${jobs.length - encoded} up to date — ` +
    `${(total / 1048576).toFixed(1)} MB in ${OUT}`,
);

async function writeManifest(all) {
    let previous = {};
    if (existsSync(MANIFEST)) {
        const text = await fs.readFile(MANIFEST, 'utf8');
        const match = text.match(/export const VIDEO = (\{[\s\S]*?\n\});/);
        if (match) {
            try { previous = JSON.parse(match[1]); } catch { /* regenerate */ }
        }
    }

    const manifest = {};
    for (const job of all) {
        const known = previous[job.name] ?? {};
        manifest[job.name] = {
            w: job.w ?? known.w ?? 0,
            h: job.h ?? known.h ?? 0,
            duration: job.duration ?? known.duration ?? 0,
        };
    }

    await fs.writeFile(
        MANIFEST,
        `/**\n` +
        ` * GENERATED by scripts/generate-video.mjs — do not edit.\n` +
        ` *\n` +
        ` * One entry per clip: the encoded size and duration, so a component can\n` +
        ` * reserve the right box before the file arrives. Every clip has a matching\n` +
        ` * poster at \`/media/<name>-poster.webp\`.\n` +
        ` */\n` +
        `export const VIDEO = ${JSON.stringify(manifest, null, 4)};\n\n` +
        `/** The encoded clip. */\n` +
        `export const videoSrc = (name) => \`/video/\${name}.mp4\`;\n\n` +
        `/** Its first frame, for the \`poster\` attribute. */\n` +
        `export const videoPoster = (name) => \`/media/\${name}-poster.webp\`;\n\n` +
        `/** \`width / height\`, for an aspect box that cannot shift. */\n` +
        `export const videoRatio = (name) =>\n` +
        `    VIDEO[name] ? \`\${VIDEO[name].w} / \${VIDEO[name].h}\` : '9 / 16';\n`,
    );
}
