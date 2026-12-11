// Golden Acre Farm — tiny WebAudio sound effects.
// Everything is synthesized with oscillators and a noise buffer: no audio files,
// no network, and the game stays silent until the player first interacts.

let ctx = null;
let master = null;
let muted = false;
let noiseBuf = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);
    // One shared white-noise buffer for water, rain and soft thuds.
    const len = Math.floor(ctx.sampleRate * 0.5);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  } catch (e) {
    ctx = null;
  }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.16;
  return muted;
}
export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (!ctx || !master || muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, vol, freq, when = 0) {
  if (!ctx || !master || !noiseBuf || muted) return;
  const t0 = ctx.currentTime + when;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t0);
  src.stop(t0 + dur + 0.05);
}

// Named effects, one per player action. Keep each under a second.
export const sfx = {
  click() { tone(660, 0.06, "sine", 0.5); },
  till() { noise(0.14, 0.9, 500); tone(110, 0.12, "triangle", 0.7, 0, 70); },
  plant() { tone(520, 0.09, "sine", 0.6, 0, 760); },
  water() { noise(0.45, 0.5, 1400); },
  harvest() {
    tone(523, 0.1, "sine", 0.6);
    tone(659, 0.1, "sine", 0.6, 0.08);
    tone(784, 0.16, "sine", 0.6, 0.16);
  },
  coin() { tone(988, 0.08, "sine", 0.5); tone(1319, 0.14, "sine", 0.5, 0.07); },
  error() { tone(140, 0.16, "sawtooth", 0.4, 0, 90); },
  feed() { tone(440, 0.1, "triangle", 0.55, 0, 660); tone(660, 0.12, "triangle", 0.5, 0.09, 880); },
  sleep() {
    tone(392, 0.22, "sine", 0.45);
    tone(330, 0.22, "sine", 0.45, 0.18);
    tone(262, 0.4, "sine", 0.45, 0.36);
  },
  rain() { noise(0.9, 0.16, 900); },
  chicken() { tone(700, 0.06, "square", 0.18, 0, 500); tone(800, 0.05, "square", 0.15, 0.07, 600); },
};
