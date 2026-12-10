import { SOUNDS, type SoundId } from "@/lib/sounds";
// Alarm sound. TimerCard only calls these functions, so the sound can be
// swapped without touching the timer.

let audioContext: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined" || !("AudioContext" in window)) return null;
  audioContext ??= new AudioContext();
  return audioContext;
}

// Browsers keep audio paused until the user interacts with the page.
// Call this from a click so the alarm is allowed to play later. The promise
// settles once audio is running (or unlocking failed).
export function unlockAudio(): Promise<void> {
  const context = getContext();
  if (context?.state === "suspended") {
    return context.resume().catch(() => {});
  }
  return Promise.resolve();
}

// Decoded audio for sounds that come from files, keyed by sound id.
const buffers = new Map<SoundId, AudioBuffer>();
// Downloads in progress, so asking twice doesn't download twice.
const loading = new Map<SoundId, Promise<void>>();

// Downloads and decodes a sound's file so it's ready before the alarm.
// The beep has no file. If the download fails, the beep plays instead and
// the next call tries again.
export function loadSound(sound: SoundId): Promise<void> {
  const file: string | null = SOUNDS[sound].file;
  const context = getContext();
  if (!file || !context || buffers.has(sound)) return Promise.resolve();

  let pending = loading.get(sound);
  if (!pending) {
    pending = fetch(file)
      .then((response) => {
        if (!response.ok) throw new Error(`Couldn't load ${file}`);
        return response.arrayBuffer();
      })
      .then((data) => context.decodeAudioData(data))
      .then((buffer) => {
        buffers.set(sound, buffer);
      })
      .catch(() => {})
      .finally(() => {
        loading.delete(sound);
      });
    loading.set(sound, pending);
  }
  return pending;
}

// Plays the chosen sound. A sound whose file isn't loaded (or the beep
// itself) plays the beep, so the alarm is never silent. Does nothing if
// audio was never unlocked.
export function playAlarm(sound: SoundId): void {
  const context = getContext();
  if (!context || context.state !== "running") return;

  const buffer = buffers.get(sound);
  if (buffer) {
    playBuffer(context, buffer);
  } else {
    playBeep(context);
  }
}

// Plays a sound right away, for the preview button in settings. Called from
// a click, so it can unlock audio itself. It waits for audio to start and for
// the file to download; playing before either finishes would be silent or
// fall back to the beep.
export async function previewSound(sound: SoundId): Promise<void> {
  await unlockAudio();
  await loadSound(sound);
  playAlarm(sound);
}

function playBuffer(context: AudioContext, buffer: AudioBuffer): void {
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  source.start();
}

const BEEP_COUNT = 3;
const BEEP_SECONDS = 0.15;
const GAP_SECONDS = 0.1;
const FREQUENCY_HZ = 880;
const VOLUME = 0.2;

// Plays three short generated beeps.
function playBeep(context: AudioContext): void {
  for (let i = 0; i < BEEP_COUNT; i++) {
    const start = context.currentTime + i * (BEEP_SECONDS + GAP_SECONDS);
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.frequency.value = FREQUENCY_HZ;
    // Fade in and out so each beep doesn't click.
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(VOLUME, start + 0.01);
    gain.gain.linearRampToValueAtTime(0, start + BEEP_SECONDS);

    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + BEEP_SECONDS);
  }
}
