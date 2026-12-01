// The alarm sound choices. A saved preference stores only the id.
// file: a path under public/ to download, or null for a sound made in code.
export const SOUNDS = {
  beep: { label: "Beep", file: null },
} as const;

export type SoundId = keyof typeof SOUNDS;

export const DEFAULT_SOUND: SoundId = "beep";