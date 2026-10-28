/* Descriptor -> kit options (SPEC v0.1). Detection fills colours and the confident garment kinds; build and hairstyle
   are the user's two taps on "Got you!" (no preselected build; hair choices filtered by detected length). Never
   picks anything by gender. The stored result is the ~200 B options JSON, never the photo or the descriptor. */
import type { Descriptor } from '../descriptor'
import { BASE, HAIRS } from './kit.gen'
import type { KitOptions } from './compose'

export type Mapped = { options: Omit<KitOptions, 'build' | 'hair'> & { build: string | null; hair: string | null }; hairChoices: string[]; bestHair: string; check: Partial<Record<Row, true>> }
export type Row = 'skin' | 'hair' | 'top' | 'bottom' | 'legs' | 'shoes' | 'extras'
export const NEUTRAL: KitOptions = { v: 1, ...(BASE as Omit<KitOptions, 'v'>), tights: null }

const BY_LENGTH: Record<string, string[]> = {
  none: ['bald', 'buzz'], short: ['buzz', 'crop', 'quiff', 'sidepart', 'curly'], chin: ['bob', 'curly', 'crop'],
  shoulder: ['long', 'wavy', 'bob', 'ponytail'], long: ['long', 'wavy', 'ponytail', 'bun'],
}
const VOLUMINOUS = ['afro', 'curly', 'wavy']

/** 4 hairstyles for the detected length (high volume ranks afro/curly/wavy first); all 12 when length is unknown. */
export function hairChoices(d: Descriptor | null): string[] {
  const len = d?.hairLength.value
  if (!len) return [...HAIRS]
  let c = [...BY_LENGTH[len]]
  if ((d!.hairVolume.value ?? 0) > 0.6 && len !== 'none') c = [...VOLUMINOUS.filter(v => len !== 'short' || v !== 'wavy'), ...c.filter(x => !VOLUMINOUS.includes(x))]
  return [...new Set(c)].slice(0, 4)
}

export function mapDescriptor(d: Descriptor): Mapped {
  const C = d.colours, name = (k: keyof Descriptor['colours'], dflt: string) => C[k].value?.name ?? dflt
  const lower = d.lowerBody.value, dress = lower === 'dress'
  const top = dress ? 'dress' : d.sleeve.value === 'none' ? 'tank' : d.sleeve.value === 'short' ? 'tee' : d.sleeve.value === 'long' ? 'longsleeve' : 'tee'
  const bottomc = name('bottom', NEUTRAL.bottomc)
  const bottom = lower === 'shorts' ? 'shorts' : lower === 'skirt' ? 'skirt' : /denim/.test(bottomc) ? 'jeans' : 'trousers'
  // bare-legged garments: a legs colour that snapped to cloth (not skin) means tights/leggings
  const legs = C.legs.value, tights = (dress || lower === 'skirt' || lower === 'shorts') && legs?.palette === 'cloth' ? legs.name : null
  const hat = d.metrics.hatAbove === 1
  const acc = d.glasses.value ? ((d.metrics.eyeDark ?? 0) > 0.6 ? 'shades' : 'glasses') : hat ? 'cap' : 'none'   // v0.2: a detected hat defaults to cap; Extras offers cap + beanie
  const choices = hairChoices(d), best = d.hairLength.value === 'none' && !hat ? 'bald' : choices[0]
  const check: Mapped['check'] = {}
  const low = (c: number) => c < 0.5
  if (low(C.skin.confidence)) check.skin = true
  if (low(C.hair.confidence) || low(d.hairLength.confidence)) check.hair = true
  if (low(C.top.confidence) || low(d.sleeve.confidence)) check.top = true
  if (low(C.bottom.confidence) || low(d.lowerBody.confidence)) check.bottom = true
  if (tights && low(C.legs.confidence)) check.legs = true
  if (low(C.shoes.confidence)) check.shoes = true
  if (d.glasses.value === null || low(d.glasses.confidence)) check.extras = true
  return {
    options: { v: 1, build: null, hair: null, top, bottom, shoes: 'trainers', beard: 'none', acc, face: 'a',
      skin: name('skin', NEUTRAL.skin), hairc: name('hair', NEUTRAL.hairc), topc: name('top', NEUTRAL.topc), bottomc: dress ? name('top', NEUTRAL.topc) : bottomc,
      shoec: name('shoes', NEUTRAL.shoec), tights,
      ...(acc === 'cap' && C.hat?.value ? { accc: C.hat.value.name } : {}) },
    hairChoices: choices, bestHair: best, check,
  }
}

/** Preview needs a full set: until the user picks, build shows 'regular' and hair the best match (never saved like that). */
export const preview = (o: Mapped['options'], bestHair: string): KitOptions => ({ ...o, build: o.build ?? 'regular', hair: o.hair ?? bestHair })

const KEY = 'pd.avatar'
export function save(o: KitOptions) { const s = JSON.stringify({ ...o, v: 1 }); localStorage.setItem(KEY, s); return s }
export function loadSaved(): KitOptions | null { try { const s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null } catch { return null } }
