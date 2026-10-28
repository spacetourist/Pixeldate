import type { AvatarError, Descriptor, Lm, Mask } from './descriptor'
export type LoadInfo = { ms: Record<string, number>; bytes: Record<string, number>; blocked?: string[] }
export type Result =
  | { ok: true; descriptor: Descriptor; landmarks: Lm[]; size: { w: number; h: number }; masks: Mask[]; ms: Record<string, number>; load: LoadInfo; where?: string; blocked?: string[] }
  | { ok: false; error: AvatarError; landmarks: Lm[] | null; poses: number; size: { w: number; h: number }; ms: Record<string, number>; load: LoadInfo; where?: string; blocked?: string[] }
