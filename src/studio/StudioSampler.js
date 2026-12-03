import { SAMPLE_RATE } from './StudioAudio.js';

// CUTS A SUPPLIED RECORDING INTO SAMPLES AND RE-ARRANGES THEM TO THE VIDEO.
//
// Dropping a track under a video plays it straight through, so its loud part lands wherever it
// lands. This measures the recording's tempo, slices it on its own bars, ranks the bars by how
// much is going on in each, and lays them back down so the busy ones fall under the video's busy
// sections and the sparse ones under its quiet ones. The result goes through the same mix as any
// other music, so the ambience and sound effects sit on top of it unchanged.
//
// It assumes a recording with a steady pulse and without a voice. A spoken track has no bars to
// find, and that is reported rather than guessed at: `report.pulse` under about 0.2 means the
// tempo was not really found, and the caller should use the track whole or not at all.

const mono = (buffer) => {
  const a = buffer.getChannelData(0);
  if (buffer.numberOfChannels < 2) return a;
  const b = buffer.getChannelData(1);
  const out = new Float32Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = (a[i] + b[i]) / 2;
  return out;
};

// Onset strength every 10ms: how much louder each hop is than the one before.
function onsetEnvelope(samples, rate) {
  const hop = Math.round(rate * 0.01);
  const n = Math.floor(samples.length / hop);
  const env = new Float32Array(n);
  let prev = 0;
  for (let i = 0; i < n; i++) {
    let sum = 0;
    for (let j = 0; j < hop; j++) sum += samples[i * hop + j] ** 2;
    const level = Math.log1p(1000 * Math.sqrt(sum / hop));
    env[i] = Math.max(0, level - prev);
    prev = level;
  }
  return env;
}

// The tempo by autocorrelation of the onsets, 70 to 170 BPM with a preference for the middle of
// that range, since a beat and its double correlate almost equally well.
export function detectTempo(samples, rate) {
  const env = onsetEnvelope(samples, rate);
  let mean = 0;
  for (const v of env) mean += v;
  mean /= env.length || 1;
  let zero = 0;
  for (const v of env) zero += (v - mean) ** 2;
  let best = { lag: 50, score: -Infinity, r: 0 };
  for (let lag = Math.round(6000 / 170); lag <= Math.round(6000 / 70); lag++) {
    let sum = 0;
    for (let i = 0; i + lag < env.length; i++) sum += (env[i] - mean) * (env[i + lag] - mean);
    const r = zero > 0 ? sum / zero : 0;
    const bpm = 6000 / lag;
    const bias = Math.exp(-((Math.log2(bpm / 112)) ** 2) * 1.5);
    const score = r * bias;
    if (score > best.score) best = { lag, score, r };
  }
  // A 10ms hop only resolves the tempo to about 1%, which is half a second by the end of a minute,
  // so a slicer working from it drifts off the beat. Refined to a fraction of a hop by finding the
  // beat length and first beat whose comb lands on the most onset energy across the whole recording.
  let lag = best.lag;
  let phase = 0;
  let top = -1;
  for (let L = best.lag - 1; L <= best.lag + 1; L += 0.02) {
    for (let o = 0; o < L; o += 1) {
      let sum = 0;
      for (let at = o; at < env.length; at += L) sum += env[Math.round(at)] ?? 0;
      if (sum > top) { top = sum; phase = o; lag = L; }
    }
  }
  return { bpm: 6000 / lag, pulse: best.r, firstBeat: phase * 0.01 };
}

function loudness(samples, rate, t0, t1) {
  const a = Math.max(0, Math.floor(t0 * rate));
  const b = Math.min(samples.length, Math.floor(t1 * rate));
  let sum = 0;
  for (let i = a; i < b; i++) sum += samples[i] ** 2;
  return Math.sqrt(sum / Math.max(1, b - a));
}

export async function arrangeSamples(source, plan) {
  const rate = source.sampleRate;
  const samples = mono(source);
  const { bpm, pulse, firstBeat } = detectTempo(samples, rate);
  const bar = (60 / bpm) * 4;
  const bars = [];
  for (let t = firstBeat; t + bar <= source.duration; t += bar) {
    bars.push({ t, level: loudness(samples, rate, t, t + bar) });
  }
  if (bars.length < 2) return { buffer: source, report: { bpm, pulse, bars: bars.length, arranged: false } };

  // Ranked quietest to busiest, then split into as many tiers as the plan has energy levels.
  const ranked = [...bars].sort((a, b) => a.level - b.level);
  const peak = ranked[ranked.length - 1].level || 1;
  const usable = ranked.filter((b) => b.level > peak * 0.05);
  const tier = (level) => {
    const k = Math.max(0, Math.min(3, level)) / 3;
    const span = Math.max(1, Math.ceil(usable.length / 3));
    const start = Math.round((usable.length - span) * k);
    return usable.slice(start, start + span).sort((a, b) => a.t - b.t);
  };

  const total = plan.total;
  const out = new OfflineAudioContext({ numberOfChannels: 2, length: Math.ceil(total * SAMPLE_RATE), sampleRate: SAMPLE_RATE });
  const levelAt = (t) => {
    let level = plan.energy?.[0]?.level ?? 2;
    for (const e of plan.energy || []) if (t + 0.02 >= e.t0) level = e.level;
    return level;
  };
  const fade = 0.012;
  const used = [];
  const cursor = new Map();
  for (let i = 0, t = 0; t < total; i++, t += bar) {
    const level = levelAt(t);
    const pool = tier(level);
    // In order through its tier and then round again, so a phrase has a chance of surviving and
    // the same bar is not heard twice running.
    const n = cursor.get(level) ?? 0;
    cursor.set(level, n + 1);
    const pick = pool[n % pool.length];
    const src = out.createBufferSource();
    src.buffer = source;
    const g = out.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(1, t + fade);
    g.gain.setValueAtTime(1, t + bar);
    g.gain.linearRampToValueAtTime(0, t + bar + fade);
    src.connect(g).connect(out.destination);
    src.start(t, pick.t, bar + fade * 2);
    used.push(+pick.t.toFixed(2));
  }
  const buffer = await out.startRendering();
  return {
    buffer,
    report: {
      bpm: +bpm.toFixed(1),
      pulse: +pulse.toFixed(3),
      bars: bars.length,
      distinctBarsUsed: new Set(used).size,
      arranged: true,
    },
  };
}
