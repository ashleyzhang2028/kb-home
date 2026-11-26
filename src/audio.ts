import {readStore, writeStore} from './storage';

/**
 * Tiny synthesized sound engine (Web Audio, no audio files):
 * a global on/off switch persisted in localStorage, game SFX, and a
 * looping background beat for the sprint countdown.
 */

const SOUND_KEY = 'kuibu.sound';

let ctx: AudioContext | null = null;
let bgmTimer: number | null = null;
let bgmBeat = 0;
let enabled = readStore(SOUND_KEY) !== 'off';

/* --- Ambient mp3 track BGM (used by the Takuzu page) --- */

let bgmAudio: HTMLAudioElement | null = null;
let bgmWanted = false;

/** Start the looping ambient track (keeps trying until a user gesture). */
export function startTrackBgm(): void {
  bgmWanted = true;
  if (!enabled) return;
  // Track the element immediately so stopTrackBgm can always reach it,
  // no matter how many times this is called in quick succession.
  if (!bgmAudio) {
    // preload="none": the 4.6 MB track is only fetched when sound is on,
    // not on page entry.
    const a = new Audio();
    a.preload = 'none';
    a.src = '/mp3/puzzlemysteryambient.mp3';
    a.loop = true;
    a.volume = 0.3;
    bgmAudio = a;
  }
  void bgmAudio.play().catch(() => {
    // Autoplay blocked: retried on the next user gesture via tone().
  });
}

export function stopTrackBgm(): void {
  bgmWanted = false;
  if (bgmAudio) {
    bgmAudio.pause();
    bgmAudio.currentTime = 0;
    bgmAudio = null;
  }
}

export function isSoundOn(): boolean {
  return enabled;
}

export function setSoundOn(on: boolean): void {
  enabled = on;
  writeStore(SOUND_KEY, on ? 'on' : 'off');
  if (!on) stopBgm();
  else ac(); // warm the context up inside the user gesture
  if (!on) stopTrackBgm();
  else if (bgmWanted) startTrackBgm(); // resume the page's ambient track
}

function ac(): AudioContext | null {
  try {
    if (!ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as {webkitAudioContext?: typeof AudioContext})
          .webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(
  freq: number,
  delay: number,
  dur: number,
  type: OscillatorType = 'sine',
  peak = 0.15,
): void {
  // If a page asked for track BGM but autoplay was blocked, retry it on
  // the next user gesture (every sound effect rides a gesture).
  if (bgmWanted && enabled && !bgmAudio) startTrackBgm();
  if (!enabled) return;
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  const t0 = c.currentTime + delay;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

/** Short tick when a control is tapped. */
export function playClick(): void {
  tone(950, 0, 0.04, 'triangle', 0.08);
}

/** Rising two-tone for a correct answer. */
export function playCorrect(): void {
  tone(660, 0, 0.09, 'sine', 0.15);
  tone(990, 0.08, 0.14, 'sine', 0.15);
}

/** Low buzz for a wrong answer. */
export function playWrong(): void {
  tone(196, 0, 0.18, 'sawtooth', 0.12);
  tone(147, 0.1, 0.2, 'sawtooth', 0.1);
}

/** Countdown tick for the last seconds of a sprint. */
export function playTick(): void {
  tone(1250, 0, 0.03, 'square', 0.06);
}

/** Rising fanfare when a sprint starts. */
export function playStart(): void {
  tone(440, 0, 0.1, 'triangle', 0.12);
  tone(660, 0.1, 0.1, 'triangle', 0.12);
  tone(880, 0.2, 0.18, 'triangle', 0.12);
}

/** Descending jingle when time is up. */
export function playFinish(): void {
  tone(880, 0, 0.12, 'sine', 0.12);
  tone(660, 0.12, 0.12, 'sine', 0.12);
  tone(440, 0.24, 0.25, 'sine', 0.12);
}

/** Placing a ⭕: brighter blip. */
export function playCircle(): void {
  tone(680, 0, 0.09, 'sine', 0.14);
}

/** Placing a ❌: lower blip. */
export function playCross(): void {
  tone(430, 0, 0.09, 'triangle', 0.14);
}

/** Victory fanfare when the board is solved. */
export function playWin(): void {
  tone(523, 0, 0.14, 'sine', 0.14);
  tone(659, 0.13, 0.14, 'sine', 0.14);
  tone(784, 0.26, 0.14, 'sine', 0.14);
  tone(1047, 0.39, 0.3, 'sine', 0.16);
  tone(1319, 0.56, 0.35, 'triangle', 0.1);
}

/* --- Sprint background beat: soft kick + bass arpeggio, A minor --- */

const BASS = [110, 110, 165, 147];

function beat(): void {
  tone(100, 0, 0.08, 'sine', 0.1); // kick
  tone(BASS[bgmBeat % BASS.length], 0.14, 0.12, 'triangle', 0.06); // bass
  bgmBeat += 1;
}

export function startBgm(): void {
  if (!enabled || bgmTimer !== null) return;
  if (!ac()) return;
  beat();
  bgmBeat += 1;
  bgmTimer = window.setInterval(beat, 273); // ~110 BPM
}

export function stopBgm(): void {
  if (bgmTimer !== null) {
    window.clearInterval(bgmTimer);
    bgmTimer = null;
  }
}
