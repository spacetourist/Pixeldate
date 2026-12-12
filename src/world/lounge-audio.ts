/** AE's lounge sound packs, wired per AUDIO.md / AUDIO-v02.md / AUDIO-v03.md.
    WebAudio, Opus .ogg with .m4a fallback, rotating takes, loungeBed and trailHum ducked under a call,
    unlocked on the first tap. Loaded lazily with the world, and only when LOUNGE_AUDIO is on. */
type Snd = { takes: string[]; durationSec: number[]; gain: number; loop: boolean; category: string
  loopStart?: number; loopEnd?: number; duckUnderCallGain?: number
  playbackRate?: { min: number; base: number; max: number } }
const BASE = (import.meta.env?.BASE_URL ?? '/') + 'audio/lounge/'
let ctx: AudioContext | null = null, master: GainNode, sfx: GainNode, warn: GainNode, bed: GainNode, loops: GainNode
let man: Record<string, Snd> = {}, ready: Promise<void> | null = null
const buf: Record<string, AudioBuffer> = {}, lastTake: Record<string, number> = {}
let bedSrc: AudioBufferSourceNode | null = null, ducked = false, muted = false, stingerUntil = 0, level = 0
let chatAt = 0
const hums = new Map<number, { src: AudioBufferSourceNode; node: GainNode }>()
const bedGain = () => 0.35 * level * (ducked ? 0.35 : 1)
const JITTER = new Set(['pieceMove', 'tileType', 'discDrop', 'capture'])

export type Cue = { id: string; delay?: number; vol?: number; rate?: number; op?: 'play' | 'start' | 'stop' | 'stop-all'; player?: number; loopEnd?: number; hard?: boolean }
/** what the hooks asked to play, including when the audio device is still locked. Tests read this. */
export const fired: Cue[] = []

/** Player 1 sits on F3 (rate 1). Player 2 sits a major third up (A3, 1.26). Speed bends that with a square root, held inside 0.8–1.6. */
export function humRate(playerIndex: number, speedRatio = 1) {
  const base = playerIndex % 2 === 0 ? 1 : 1.26
  const speed = Math.min(1.6, Math.max(0.8, Math.pow(Math.max(speedRatio, 1e-4), 0.5)))
  return Math.min(1.6, Math.max(0.8, base * speed))
}
export function loopPoints(sound?: { loopStart?: number; loopEnd?: number; durationSec?: number[] }) {
  return { loopStart: sound?.loopStart ?? 0, loopEnd: sound?.loopEnd ?? sound?.durationSec?.[0] ?? 0 }
}

export function load() {
  if (ready) { ctx!.resume().then(startBed); return ready }
  ctx = new AudioContext({ latencyHint: 'interactive' })
  master = ctx.createGain(); sfx = ctx.createGain(); warn = ctx.createGain(); bed = ctx.createGain(); loops = ctx.createGain()
  sfx.connect(master); warn.connect(master); bed.connect(master); loops.connect(master); master.connect(ctx.destination)
  bed.gain.value = 0
  try { muted = localStorage.getItem('pd.pianoMute') === '1' } catch { /* private mode */ }
  master.gain.value = muted ? 0 : 1
  const ext = new Audio().canPlayType('audio/ogg; codecs=opus') ? '.ogg' : '.m4a'
  const unlock = () => { ctx!.resume(); startBed() }
  addEventListener('pointerdown', unlock, { once: true, capture: true })
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ctx?.resume() })
  ready = (async () => {
    man = (await (await fetch(BASE + 'manifest.json')).json()).sounds
    await Promise.all(Object.values(man).flatMap(s => s.takes).map(async t => {
      try { buf[t] = await ctx!.decodeAudioData(await (await fetch(BASE + t + ext)).arrayBuffer()) } catch { /* a missing take stays quiet */ }
    }))
    if (ctx!.state === 'running') startBed()
  })()
  return ready
}

/** café sound button: the same mute the piano uses */
export function setMuted(m: boolean) {
  muted = m
  if (ctx && master) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.03)
}

export function play(id: string, delay = 0, opt?: { vol?: number; rate?: number; bus?: 'sfx' | 'warn' }) {
  const s = man[id]; if (!s) return
  if (id === 'chatPing') {
    const now = performance.now()
    if (now < stingerUntil || now - chatAt < 1500) return
    chatAt = now
  }
  if (s.category === 'stinger' && id !== 'inviteAccept') {
    const now = performance.now(); if (now < stingerUntil) return; stingerUntil = now + (s.durationSec[0] ?? 0) * 1000
  }
  fired.push({ id, delay, vol: opt?.vol, rate: opt?.rate })
  if (!ctx || ctx.state !== 'running' || muted) return
  let i = 0
  if (s.takes.length > 1) { do i = Math.floor(Math.random() * s.takes.length); while (i === lastTake[id]) }
  lastTake[id] = i
  const b = buf[s.takes[i]]; if (!b) return
  const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = b
  const rate = opt?.rate ?? (JITTER.has(id) ? 0.97 + Math.random() * 0.06 : 1)
  src.playbackRate.value = rate
  g.gain.value = s.gain * (opt?.vol ?? 1)
  if (/^(card|chip)/.test(id)) src.detune.value = (Math.random() * 2 - 1) * 30
  src.connect(g).connect(opt?.bus === 'warn' || id === 'turnTick' ? warn : sfx)
  src.start(ctx.currentTime + delay / 1000)
}

function startBed() {
  const s = man.loungeBed, b = s && buf[s.takes[0]]; if (!ctx || !b || bedSrc) return
  const loop = loopPoints(s)
  bedSrc = ctx.createBufferSource(); bedSrc.buffer = b; bedSrc.loop = true; bedSrc.loopStart = loop.loopStart; bedSrc.loopEnd = loop.loopEnd
  bedSrc.connect(bed); bedSrc.start(0, Math.random() * s.durationSec[0])
  bed.gain.setValueAtTime(0, ctx.currentTime); bed.gain.linearRampToValueAtTime(bedGain(), ctx.currentTime + 2)
}

function startHum(player: number, rate: number, loopEnd: number) {
  if (!ctx || ctx.state !== 'running' || hums.has(player)) return
  const s = man.trailHum, b = s && buf[s.takes[0]]; if (!b) return
  const src = ctx.createBufferSource(), g = ctx.createGain()
  src.buffer = b; src.loop = true; src.loopStart = s.loopStart ?? 0; src.loopEnd = loopEnd
  src.playbackRate.setTargetAtTime(rate, ctx.currentTime, 0.15)
  const phone = typeof matchMedia === 'function' && matchMedia('(max-width: 820px)').matches
  const together = phone && hums.size > 0
  const target = together ? Math.min(s.gain, 0.3) : s.gain
  g.gain.setValueAtTime(0, ctx.currentTime)
  g.gain.linearRampToValueAtTime(target, ctx.currentTime + 0.15)
  if (together) for (const h of hums.values()) h.node.gain.linearRampToValueAtTime(target, ctx.currentTime + 0.15)
  src.connect(g).connect(loops)
  src.start(0, Math.random() * loopEnd)
  hums.set(player, { src, node: g })
}
function stopHum(player: number, hard = false) {
  const h = hums.get(player); hums.delete(player); if (!h || !ctx) return
  const t = ctx.currentTime
  h.node.gain.cancelScheduledValues(t)
  if (hard) { h.node.gain.setValueAtTime(0, t); try { h.src.stop(t) } catch { /* already stopped */ }; return }
  h.node.gain.linearRampToValueAtTime(0, t + 0.25)
  try { h.src.stop(t + 0.26) } catch { /* already stopped */ }
}
function stopHums(hard = false) { for (const id of [...hums.keys()]) stopHum(id, hard) }

/** under call audio: one-shots x0.7 (100 ms), trailHum x0.35 (80 ms down / 600 ms up). turnTick stays on the unducked bus.
    duckUnderCallGain on trailHum (0.12) is the floor; the reference duck is x0.35, which is above that floor. */
export function duck(on: boolean) {
  ducked = on; if (!ctx) return
  const t = ctx.currentTime
  bed.gain.cancelScheduledValues(t); bed.gain.setTargetAtTime(bedSrc ? bedGain() : 0, t, on ? 0.08 : 0.6)
  sfx.gain.cancelScheduledValues(t); sfx.gain.setTargetAtTime(on ? 0.7 : 1, t, 0.1)
  const floor = man.trailHum?.duckUnderCallGain ?? 0
  loops.gain.cancelScheduledValues(t); loops.gain.setTargetAtTime(on ? Math.max(floor, 0.35) : 1, t, on ? 0.08 : 0.6)
}

export function bedLevel(v: number) { level = v; if (ctx && bedSrc) bed.gain.setTargetAtTime(bedGain(), ctx.currentTime, 0.05) }

export function stop() { stopHums(); bedSrc?.stop(); bedSrc = null; ctx?.suspend() }

let tickSec = -1
/** Sweet Twenty: one tick at 3 s, 2 s and 1 s left. Not ducked, not pitched. */
export function clockTick(sec: number) {
  if (sec > 3) { tickSec = -1; return false }
  if (sec !== 3 && sec !== 2 && sec !== 1) return false
  if (sec === tickSec) return false
  tickSec = sec
  play('turnTick', 0, { bus: 'warn', rate: 1 })
  return true
}

type Bike = { id: number; alive: boolean; d: string }
type P = { id?: number; total?: number; bust?: boolean; sets?: number }
type G = { g?: string; seq?: number; me?: number; phase?: string; kind?: string; winner?: unknown; turn?: number
  last?: { k?: string; who?: number }; fen?: string; lastFrom?: string; lastTo?: string
  ps?: P[]; bikes?: Bike[]; turnLeft?: number } | null

function pieceAt(fen: string, sq: string) {
  const ranks = fen.split(' ')[0]?.split('/') ?? []
  const file = sq.charCodeAt(0) - 97, rank = 8 - Number(sq[1])
  let col = 0
  for (const ch of ranks[rank] || '') {
    if (ch >= '1' && ch <= '8') { col += Number(ch); if (col > file) return ''; continue }
    if (col === file) return ch
    col++
  }
  return ''
}
function took(fen: string | undefined, from?: string, to?: string) {
  if (!fen || !from || !to) return false
  if (pieceAt(fen, to)) return true
  const p = pieceAt(fen, from)
  return p.toLowerCase() === 'p' && from[0] !== to[0]
}

/** Which v03 hooks a pair of game views should fire. Pure, so tests don't need a speaker. */
export function cues(a: G, b: G, opt?: { loopEnd?: number }): Cue[] {
  if (!b) return []
  const out: Cue[] = []
  const k = b.last?.k
  const fresh = !a || a.g !== b.g
  if (b.g === 'sweet') {
    if (k === 'side') out.push({ id: 'sideCardPlay' })
    const prev = (id?: number) => a?.ps?.find(p => p.id === id)
    const hit = b.ps?.find(p => p.total === 20 && prev(p.id)?.total !== 20)
    const busted = b.ps?.some(p => p.bust && !prev(p.id)?.bust)
    if (k === 'over') out.push({ id: 'matchWin' })
    else if (k === 'set') out.push({ id: 'setWin' })
    else if (hit) out.push({ id: 'twentyHit', delay: k === 'side' ? 500 : 0 })
    else if (busted) out.push({ id: 'bust' })
    return out
  }
  if (b.g === 'board') {
    if (k === 'offer') return [{ id: 'drawOffer', vol: b.last?.who === b.me ? 0.5 : 1 }]
    const ended = b.phase === 'over' && a?.phase !== 'over'
    const draughtsWin = ended && b.kind === 'draughts'
    if (k === 'crown' && draughtsWin) return [{ id: 'checkmate' }]
    if (k === 'crown') return [{ id: 'kingCrown' }]
    let move = ''
    if (k === 'capture') move = 'capture'
    else if (k === 'move') move = 'pieceMove'
    else if (k === 'check' || k === 'mate') move = took(a?.fen, b.lastFrom, b.lastTo) ? 'capture' : 'pieceMove'
    if (move) out.push({ id: move })
    if (k === 'mate' || draughtsWin) out.push({ id: 'checkmate', delay: move ? 80 : 0 })
    else if (k === 'check') out.push({ id: 'check', delay: 80 })
    return out
  }
  if (b.g === 'trails') {
    const loopEnd = opt?.loopEnd ?? 1.995
    const prev = new Map((a?.g === 'trails' ? a.bikes ?? [] : []).map(bk => [bk.id, bk]))
    const playing = b.phase === 'play'
    const start = (bk: Bike, i: number) => out.push({ id: 'trailHum', op: 'start', player: bk.id, rate: humRate(i, 1), loopEnd })
    // A round ends inside the same tick that paints the bikes alive again, so the crash is the round itself.
    if (k === 'round') {
      out.push({ id: 'trailHum', op: 'stop-all', hard: true })
      out.push({ id: 'crash' })
      out.push({ id: 'roundWin', delay: 350 })
      if (playing) b.bikes?.forEach((bk, i) => { if (bk.alive) start(bk, i) })
      return out
    }
    if (!playing) out.push({ id: 'trailHum', op: 'stop-all' })
    b.bikes?.forEach((bk, i) => {
      const p = prev.get(bk.id)
      if (playing && bk.alive && (!p || !p.alive || fresh)) start(bk, i)
      if (p?.alive && !bk.alive) { out.push({ id: 'trailHum', op: 'stop', player: bk.id, hard: true }); out.push({ id: 'crash' }) }
      if (playing && bk.id === b.me && p?.alive && bk.alive && p.d !== bk.d) out.push({ id: 'turnBlip' })
    })
    return out
  }
  if (b.g === 'letterbox') {
    if (k === 'guess') out.push({ id: (b.winner != null && a?.winner == null) || (b as { solved?: number }).solved ? 'wordSolved' : 'rowSubmit' })
    return out
  }
  if (b.g === 'fourup') {
    if (k === 'drop' || k === 'auto') {
      if (b.phase === 'over' && (b as { line?: unknown }).line) out.push({ id: 'fourWin' })
      else if (a?.phase === 'play' || fresh) out.push({ id: 'discDrop' })
    }
    return out
  }
  return out
}

function apply(c: Cue) {
  if (c.op === 'stop-all') { fired.push(c); stopHums(!!c.hard); return }
  if (c.op === 'stop' && c.player != null) { fired.push(c); stopHum(c.player, !!c.hard); return }
  if (c.op === 'start' && c.player != null) { fired.push(c); startHum(c.player, c.rate ?? 1, c.loopEnd ?? loopPoints(man.trailHum).loopEnd); return }
  play(c.id, c.delay ?? 0, { vol: c.vol, rate: c.rate })
}

type V = { g: string; seq: number; last?: { k: string }; winner: unknown; phase?: string; hand?: unknown[]; res?: string | null; pile?: unknown[] } | null
/** snap and blackjack keep the v01 card hooks. A new table opens with the shuffle; leaving gathers the cards. */
function cards(a: NonNullable<V>, b: NonNullable<V>) {
  const k = b.last?.k
  if (b.g === 'snap') {
    if (k === 'flip') play('cardFlip'); else if (k === 'snap') play('snapSlap'); else if (k === 'false') play('snapFalse')
    if (b.winner !== null && a.winner === null) play('snapWin')
    return
  }
  const dealt = a.phase !== 'play' && b.phase === 'play'
  if (dealt) { play('chipPlace'); for (let i = 0; i < 4; i++) play('cardDeal', 150 + i * 150) }
  else if (k === 'hit' || k === 'double') { play('bjHit'); play('cardDeal', 80) } else if (k === 'stand' || k === 'auto') play('bjStand')
  if (b.res && b.res !== a.res || (b.res && b.phase === 'bet' && a.phase !== 'bet')) {
    const st = b.res === 'bj' ? 'bjBlackjack' : b.res === 'win' ? 'bjWin' : b.res === 'push' ? 'bjPush' : b.res === 'bust' ? 'bjBust' : null
    if (st) play(st, dealt ? 800 : 200)
    if (b.res === 'win' || b.res === 'bj' || b.res === 'push') play('chipCollect', (dealt ? 800 : 200) + 300)
  }
}
/** game events from two successive game views */
export function onGame(a: V, b: V) {
  const next = b as G
  if (!next) { if (a) { stopHums(); if (a.g === 'snap' || a.g === 'blackjack') play('cardGather') }; return }
  const prev = (a && a.g === next.g ? a : null) as G
  if (!a || a.g !== next.g) {
    stopHums()
    if (next.g === 'snap' || next.g === 'blackjack') { play('gameStart'); play('cardShuffle', 400); return }
  } else if (a.seq === next.seq) return
  if ((next.g === 'snap' || next.g === 'blackjack') && a) { cards(a, b!); return }
  const loopEnd = loopPoints(man.trailHum).loopEnd || 1.995
  for (const c of cues(prev, next, { loopEnd })) apply(c)
}

/** tests inject the merged manifest without decoding audio */
export function useManifest(sounds: Record<string, Snd>) { man = sounds; stingerUntil = 0; chatAt = 0; tickSec = -1 }
