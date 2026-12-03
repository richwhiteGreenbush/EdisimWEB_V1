// Look at a finished studio video without ffmpeg: a contact sheet of frames, and the numbers that
// say whether the soundtrack is doing anything.
//
//   node tools/studio-check-video.mjs studio-output/edusim-….mp4 [--every 2] [--from 0] [--to 60]
//                                     [--cols 6] [--out sheet.jpg] [--no-audio]
//
// A check tool cannot say whether a video is good. It says what is in it, so that somebody can
// look. It decodes the file the way a viewer's browser does, so a video this cannot open is a
// video the platforms' players may not open either.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const argv = process.argv.slice(2);
const file = argv.find((a) => !a.startsWith('--') && !argv[argv.indexOf(a) - 1]?.startsWith('--'));
const flag = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : fallback;
};
if (!file) { console.error('Usage: node tools/studio-check-video.mjs <video.mp4> [--every 2] [--cols 6] [--out sheet.jpg]'); process.exit(1); }
const path = resolve(file);
const every = Number(flag('every', 2));
const cols = Number(flag('cols', 6));
const out = resolve(flag('out', path.replace(/\.mp4$/, '.sheet.jpg')));

let playwright;
try { playwright = await import('playwright-core'); } catch { playwright = await import(pathToFileURL(resolve(ROOT, 'book/node_modules/playwright-core/index.mjs')).href); }
const browser = await playwright.chromium.launch({ executablePath: CHROME, headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage();
await page.goto('about:blank');
const b64 = readFileSync(path).toString('base64');
const chunk = 4_000_000;
await page.evaluate(() => { window.__parts = []; });
for (let i = 0; i < b64.length; i += chunk) {
  await page.evaluate((p) => { window.__parts.push(Uint8Array.from(atob(p), (c) => c.charCodeAt(0))); }, b64.slice(i, i + chunk));
}
const result = await page.evaluate(async ({ every, cols, from, to, audio }) => {
  const blob = new Blob(window.__parts, { type: 'video/mp4' });
  const v = document.createElement('video');
  v.muted = true;
  v.src = URL.createObjectURL(blob);
  await new Promise((r, x) => { v.onloadedmetadata = r; v.onerror = () => x(new Error('The video will not open.')); });
  const dur = v.duration;
  const end = Math.min(to ?? dur, dur);
  const times = [];
  for (let t = from; t < end; t += every) times.push(t);
  const portrait = v.videoHeight > v.videoWidth;
  const cw = portrait ? 220 : 380;
  const ch = Math.round(cw * v.videoHeight / v.videoWidth);
  const rows = Math.ceil(times.length / cols);
  const c = document.createElement('canvas');
  c.width = cols * cw;
  c.height = rows * ch;
  const x = c.getContext('2d');
  x.font = '700 16px sans-serif';
  for (const [i, t] of times.entries()) {
    v.currentTime = Math.min(t + 0.02, dur - 0.05);
    await new Promise((r) => { v.onseeked = r; });
    const px = (i % cols) * cw;
    const py = Math.floor(i / cols) * ch;
    x.drawImage(v, px, py, cw, ch);
    x.fillStyle = 'rgba(0,0,0,0.7)';
    x.fillRect(px, py, 58, 22);
    x.fillStyle = '#fff';
    x.fillText(`${t.toFixed(1)}s`, px + 5, py + 17);
  }
  const report = { duration: dur, width: v.videoWidth, height: v.videoHeight, frames: times.length };
  if (audio) {
    const ctx = new OfflineAudioContext(2, 48000, 48000);
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
    const l = buf.getChannelData(0);
    const r = buf.numberOfChannels > 1 ? buf.getChannelData(1) : l;
    let peak = 0;
    let silent = 0;
    const win = Math.round(buf.sampleRate * 0.05);
    const sections = [];
    const span = Math.max(2, Math.round(buf.duration / 12));
    let sum = 0, n = 0, lowSum = 0, hiSum = 0, lp = 0, prev = 0, secStart = 0;
    for (let i = 0; i < buf.length; i++) {
      const m = (l[i] + r[i]) / 2;
      const a = Math.max(Math.abs(l[i]), Math.abs(r[i]));
      if (a > peak) peak = a;
      sum += m * m;
      lp += 0.02 * (m - lp);
      lowSum += lp * lp;
      hiSum += (m - prev) ** 2;
      prev = m;
      n++;
      if (n >= span * buf.sampleRate || i === buf.length - 1) {
        const db = (v) => (v > 0 ? 10 * Math.log10(v / n) : -120);
        sections.push({ t: `${secStart.toFixed(0)}-${((i + 1) / buf.sampleRate).toFixed(0)}s`, rms: +db(sum).toFixed(1), low: +db(lowSum).toFixed(1), edge: +db(hiSum).toFixed(1) });
        sum = 0; lowSum = 0; hiSum = 0; n = 0; secStart = (i + 1) / buf.sampleRate;
      }
    }
    let run = 0;
    for (let i = 0; i < buf.length; i += win) {
      let e = 0;
      for (let j = i; j < Math.min(buf.length, i + win); j++) e = Math.max(e, Math.abs(l[j]));
      run = e < 0.002 ? run + win : 0;
      if (run > silent) silent = run;
    }
    report.audio = { seconds: +buf.duration.toFixed(2), channels: buf.numberOfChannels, peakDb: +(20 * Math.log10(peak || 1e-9)).toFixed(1), longestSilence: +(silent / buf.sampleRate).toFixed(2), sections };
  }
  return { report, sheet: c.toDataURL('image/jpeg', 0.82) };
}, { every, cols, from: Number(flag('from', 0)), to: flag('to') ? Number(flag('to')) : null, audio: !argv.includes('--no-audio') });
writeFileSync(out, Buffer.from(result.sheet.split(',')[1], 'base64'));
await browser.close();
const { audio, ...rest } = result.report;
console.log(rest);
if (audio) {
  console.log(`audio: ${audio.seconds}s, ${audio.channels}ch, peak ${audio.peakDb} dB, longest silence ${audio.longestSilence}s`);
  for (const s of audio.sections) console.log(`  ${s.t.padEnd(9)} rms ${String(s.rms).padStart(6)} dB   low ${String(s.low).padStart(6)}   edge ${String(s.edge).padStart(6)}`);
}
console.log(`Contact sheet: ${out}`);
