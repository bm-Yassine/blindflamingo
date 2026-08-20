// All sounds are tiny WebAudio synths — no audio files to load.
// Muted state persists across sessions.

let ctx: AudioContext | null = null;
let muted = localStorage.getItem('bf-muted') === '1';

function ac(): AudioContext {
  if (!ctx) ctx = new AudioContext();
  return ctx;
}

export function isMuted(): boolean {
  return muted;
}

// ---------------------------------------------------------------------------
// The soundtrack is not a file. It is the sea.
//
// Rather than loop a song, we synthesize an endless shoreline: layered wave
// washes on filtered noise, a slow wind, the occasional gull, and a sparse
// pentatonic marimba that wanders in every few seconds and leaves again. It
// never repeats, it never gets loud, and it costs zero bytes to download —
// which also means the whole game installs about 1.6 MB lighter than it did
// when this was an .ogg.
// ---------------------------------------------------------------------------

let ambience: {
  master: GainNode;
  nodes: AudioScheduledSourceNode[];
  timers: number[];
} | null = null;

/** a few seconds of steady noise we can loop forever as the body of the sea */
function noiseBuffer(a: AudioContext, seconds = 4): AudioBuffer {
  const len = Math.floor(a.sampleRate * seconds);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  // brown-ish noise: much softer and more "water" than white
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  return buf;
}

/** one breathing wave layer: noise -> lowpass -> slow swelling gain */
function waveLayer(a: AudioContext, out: GainNode, period: number, cutoff: number, level: number) {
  const src = a.createBufferSource();
  src.buffer = noiseBuffer(a);
  src.loop = true;

  const filter = a.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  filter.Q.value = 0.6;

  const swell = a.createGain();
  swell.gain.value = level * 0.5;

  // an LFO drives the swell so the wash rolls in and out
  const lfo = a.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.value = 1 / period;
  const lfoDepth = a.createGain();
  lfoDepth.gain.value = level * 0.45;
  lfo.connect(lfoDepth).connect(swell.gain);

  src.connect(filter).connect(swell).connect(out);
  src.start();
  lfo.start();
  return [src, lfo];
}

const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

/** a single soft marimba-ish note, long tail, never in a hurry */
function ambientNote(a: AudioContext, out: GainNode, freq: number, level: number): void {
  const now = a.currentTime;
  const osc = a.createOscillator();
  osc.type = 'triangle';
  osc.frequency.value = freq;

  const body = a.createGain();
  body.gain.setValueAtTime(0.0001, now);
  body.gain.exponentialRampToValueAtTime(level, now + 0.08);
  body.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);

  const soften = a.createBiquadFilter();
  soften.type = 'lowpass';
  soften.frequency.value = 1400;

  osc.connect(body).connect(soften).connect(out);
  osc.start(now);
  osc.stop(now + 3.6);
}

/** a gull, somewhere off to the side, minding its own business */
function gull(a: AudioContext, out: GainNode): void {
  const now = a.currentTime;
  const osc = a.createOscillator();
  osc.type = 'sawtooth';
  const g = a.createGain();
  const filter = a.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1800;
  filter.Q.value = 4;

  const base = 900 + Math.random() * 400;
  osc.frequency.setValueAtTime(base, now);
  osc.frequency.exponentialRampToValueAtTime(base * 1.5, now + 0.09);
  osc.frequency.exponentialRampToValueAtTime(base * 0.75, now + 0.32);

  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(0.035, now + 0.05);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

  osc.connect(filter).connect(g).connect(out);
  osc.start(now);
  osc.stop(now + 0.45);
}

function startAmbience(): void {
  if (ambience || muted) return;
  const a = ac();
  const master = a.createGain();
  master.gain.value = 0;
  master.connect(a.destination);
  // fade the shoreline in rather than dropping the player into it
  master.gain.linearRampToValueAtTime(0.5, a.currentTime + 4);

  const nodes: AudioScheduledSourceNode[] = [];
  // three wave layers on unrelated periods never line back up
  nodes.push(...waveLayer(a, master, 9.5, 520, 0.13));
  nodes.push(...waveLayer(a, master, 14.3, 320, 0.1));
  nodes.push(...waveLayer(a, master, 23.7, 900, 0.045));

  const timers: number[] = [];
  const scheduleNote = (): void => {
    if (!ambience) return;
    const roll = Math.random();
    const freq = PENTATONIC[Math.floor(Math.random() * PENTATONIC.length)];
    ambientNote(a, master, freq, 0.045);
    // now and then a second note leans against the first
    if (roll < 0.3) {
      const partner = PENTATONIC[Math.floor(Math.random() * PENTATONIC.length)];
      window.setTimeout(() => ambience && ambientNote(a, master, partner, 0.03), 420);
    }
    timers.push(window.setTimeout(scheduleNote, 3200 + Math.random() * 6500));
  };
  const scheduleGull = (): void => {
    if (!ambience) return;
    gull(a, master);
    timers.push(window.setTimeout(scheduleGull, 18000 + Math.random() * 42000));
  };

  ambience = { master, nodes, timers };
  timers.push(window.setTimeout(scheduleNote, 2500));
  timers.push(window.setTimeout(scheduleGull, 9000));
}

function stopAmbience(): void {
  if (!ambience) return;
  const { master, nodes, timers } = ambience;
  ambience = null;
  for (const id of timers) window.clearTimeout(id);
  try {
    const a = ac();
    master.gain.cancelScheduledValues(a.currentTime);
    master.gain.setValueAtTime(master.gain.value, a.currentTime);
    master.gain.linearRampToValueAtTime(0.0001, a.currentTime + 0.8);
    window.setTimeout(() => {
      for (const n of nodes) {
        try {
          n.stop();
        } catch {
          // already stopped
        }
      }
      master.disconnect();
    }, 900);
  } catch {
    // no audio, no problem
  }
}

/** call from a user gesture — browsers won't let us make noise otherwise */
export function startMusic(): void {
  if (muted) return;
  try {
    void ac().resume();
    startAmbience();
  } catch {
    // no audio, no problem
  }
}

export function toggleMute(): boolean {
  muted = !muted;
  localStorage.setItem('bf-muted', muted ? '1' : '0');
  if (muted) stopAmbience();
  else startMusic();
  return muted;
}

function tone(freq: number, dur: number, type: OscillatorType, gain = 0.08, when = 0): void {
  if (muted) return;
  try {
    const a = ac();
    const osc = a.createOscillator();
    const g = a.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, a.currentTime + when);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + when + dur);
    osc.connect(g).connect(a.destination);
    osc.start(a.currentTime + when);
    osc.stop(a.currentTime + when + dur + 0.05);
  } catch {
    // no audio, no problem
  }
}

export const sfx = {
  tick(): void {
    tone(1100, 0.03, 'square', 0.03);
  },
  sail(): void {
    tone(220, 0.25, 'sine', 0.06);
    tone(330, 0.25, 'sine', 0.05, 0.12);
  },
  good(): void {
    tone(523, 0.12, 'triangle', 0.09);
    tone(659, 0.12, 'triangle', 0.09, 0.1);
    tone(784, 0.2, 'triangle', 0.09, 0.2);
  },
  bad(): void {
    tone(330, 0.18, 'sawtooth', 0.05);
    tone(247, 0.3, 'sawtooth', 0.05, 0.15);
  },
  coin(): void {
    tone(988, 0.08, 'square', 0.06);
    tone(1319, 0.18, 'square', 0.05, 0.07);
  },
  flamingo(): void {
    tone(659, 0.15, 'triangle', 0.1);
    tone(784, 0.15, 'triangle', 0.1, 0.12);
    tone(988, 0.15, 'triangle', 0.1, 0.24);
    tone(1319, 0.4, 'triangle', 0.1, 0.36);
  },
  duel(): void {
    tone(196, 0.1, 'square', 0.06);
    tone(196, 0.1, 'square', 0.06, 0.15);
    tone(392, 0.25, 'square', 0.07, 0.3);
  },
  honk(): void {
    tone(310, 0.12, 'sawtooth', 0.09);
    tone(233, 0.22, 'sawtooth', 0.08, 0.1);
  },
};
