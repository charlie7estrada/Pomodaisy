// The alarm sound choices. A saved preference stores only the id.
// file: a path under public/ to download, or null for a sound made in code.
export const SOUNDS = {
  beep: { label: "Beep", file: null },
  pizzicato: { label: "Pizzicato strings", file: "/sounds/pizzicato.ogg" },
  steelDrum: { label: "Steel drum", file: "/sounds/steel-drum.ogg" },
} as const;

export type SoundId = keyof typeof SOUNDS;

export const DEFAULT_SOUND: SoundId = "beep";

// Object.hasOwn skips inherited keys, so values like "toString" are rejected.
export function isSoundId(value: unknown): value is SoundId {
  return typeof value === "string" && Object.hasOwn(SOUNDS, value);
}