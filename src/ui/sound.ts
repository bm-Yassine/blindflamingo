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

// background music: "Moonlit Lullaby for the Lost" (CC0, opengameart.org)
let musicEl: HTMLAudioElement | null = null;

/** call from a user gesture — browsers won't autoplay otherwise */
export function startMusic(): void {
  if (!musicEl) {
    musicEl = new Audio('/music/moonlit-lullaby.ogg');
    musicEl.loop = true;
    musicEl.volume = 0.3;
  }
  if (!muted) void musicEl.play().catch(() => {});
}

export function toggleMute(): boolean {
  muted = !muted;
  localStorage.setItem('bf-muted', muted ? '1' : '0');
  if (musicEl) {
    if (muted) musicEl.pause();
    else void musicEl.play().catch(() => {});
  }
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
