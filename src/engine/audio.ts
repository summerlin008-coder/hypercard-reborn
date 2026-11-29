/**
 * 1987 Retro Web Audio Synthesizer (zero external MP3s).
 * Synthesizes classic Macintosh chimes, tactile clicks, haunted organ chords,
 * victory fanfares, and HyperTalk `play melody "C4 E4 G4"` sequences.
 */

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume();
  }
  return sharedCtx;
}

const NOTE_FREQS: Record<string, number> = {
  C3: 130.81, 'C#3': 138.59, DB3: 138.59, D3: 146.83, 'D#3': 155.56, EB3: 155.56,
  E3: 164.81, F3: 174.61, 'F#3': 185.0, GB3: 185.0, G3: 196.0, 'G#3': 207.65, AB3: 207.65,
  A3: 220.0, 'A#3': 233.08, BB3: 233.08, B3: 246.94,
  C4: 261.63, 'C#4': 277.18, DB4: 277.18, D4: 293.66, 'D#4': 311.13, EB4: 311.13,
  E4: 329.63, F4: 349.23, 'F#4': 369.99, GB4: 369.99, G4: 392.0, 'G#4': 415.3, AB4: 415.3,
  A4: 440.0, 'A#4': 466.16, BB4: 466.16, B4: 493.88,
  C5: 523.25, 'C#5': 554.37, DB5: 554.37, D5: 587.33, 'D#5': 622.25, EB5: 622.25,
  E5: 659.25, F5: 698.46, 'F#5': 739.99, GB5: 739.99, G5: 783.99, 'G#5': 830.61, AB5: 830.61,
  A5: 880.0, 'A#5': 932.33, BB5: 932.33, B5: 987.77,
  C6: 1046.5,
};

function playTone(
  freq: number,
  startTime: number,
  duration: number,
  type: OscillatorType = 'triangle',
  volume = 0.14
) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);

  gain.gain.setValueAtTime(0.001, startTime);
  gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

/** Classic Mac Sosumi-inspired chime */
export function playBeep(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(587.33, now, 0.12, 'triangle', 0.16);
  playTone(880.0, now + 0.06, 0.18, 'sine', 0.14);
}

/** Tactile 1987 mouse/button click */
export function playClick(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(1200, now, 0.025, 'square', 0.06);
}

/** Haunted minor organ chord */
export function playSpooky(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  // D minor + diminished 5th eerie organ
  [146.83, 220.0, 261.63, 311.13].forEach((freq) => {
    playTone(freq, now, 0.75, 'sawtooth', 0.055);
  });
}

/** Victory arpeggio */
export function playFanfare(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
    playTone(freq, now + idx * 0.09, 0.22, 'triangle', 0.14);
  });
}

/** Play a space-separated melody string like "C4 E4 G4 C5" */
export function playMelody(melody: string): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const tokens = melody
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  tokens.forEach((token, idx) => {
    const freq = NOTE_FREQS[token.toUpperCase()];
    if (freq) {
      playTone(freq, now + idx * 0.16, 0.18, 'triangle', 0.14);
    }
  });
}

export type SoundEffect =
  | { type: 'beep' }
  | { type: 'click' }
  | { type: 'spooky' }
  | { type: 'fanfare' }
  | { type: 'melody'; notes: string };

export function playSoundEffect(effect: SoundEffect): void {
  switch (effect.type) {
    case 'beep':
      playBeep();
      break;
    case 'click':
      playClick();
      break;
    case 'spooky':
      playSpooky();
      break;
    case 'fanfare':
      playFanfare();
      break;
    case 'melody':
      playMelody(effect.notes);
      break;
  }
}
