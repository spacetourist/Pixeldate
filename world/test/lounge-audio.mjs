// Games Lounge v03: the merged manifest, the files on disk, and which hook each table action fires.
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../../public/audio/lounge/', import.meta.url))
const man = JSON.parse(readFileSync(root + 'manifest.json', 'utf8'))
const A = await import('../../src/world/lounge-audio.ts')
const RA = await import('../../src/world/room-audio.ts')
let failed = 0, n = 0
const test = (name, fn) => { try { fn(); n++; console.log('ok  ', name) } catch (e) { failed++; console.log('FAIL', name, e.message) } }

const V03 = ['sideCardPlay', 'twentyHit', 'bust', 'setWin', 'matchWin', 'turnTick', 'pieceMove', 'capture', 'check', 'checkmate', 'kingCrown', 'drawOffer', 'chatPing', 'sitDown', 'trailHum', 'turnBlip', 'crash', 'roundWin', 'tileType', 'rowSubmit', 'wordSolved', 'discDrop', 'fourWin']
const KEEP = ['bjWin', 'bjBlackjack', 'cardDeal', 'cardFlip', 'cardShuffle', 'chipPlace', 'loungeBed', 'snapWin', 'inviteChime', 'inviteAccept', 'teleport', 'gameStart']

test('manifest keeps the earlier lounge hooks and adds all 23 v03 hooks', () => {
  assert.equal(V03.length, 23)
  for (const id of KEEP) assert.ok(man.sounds[id], 'missing ' + id)
  for (const id of V03) assert.ok(man.sounds[id], 'missing ' + id)
  assert.ok(man.packs.includes('pd_lounge_v01') && man.packs.includes('pd_lounge_v03'))
})

test('every take has an ogg and an m4a in public/audio/lounge', () => {
  const takes = new Set()
  for (const s of Object.values(man.sounds)) for (const t of s.takes) takes.add(t)
  for (const t of takes) {
    assert.ok(existsSync(root + t + '.ogg'), t + '.ogg')
    assert.ok(existsSync(root + t + '.m4a'), t + '.m4a')
  }
  assert.equal(V03.flatMap(id => man.sounds[id].takes).length, 33)
})

test('trailHum loopEnd comes from the manifest and the two players sit a major third apart', () => {
  const s = man.sounds.trailHum
  assert.equal(A.loopPoints(s).loopEnd, 1.995)
  assert.equal(A.loopPoints(s).loopStart, 0)
  assert.equal(s.duckUnderCallGain, 0.12)
  assert.equal(A.humRate(0, 1), 1)
  assert.equal(A.humRate(1, 1), 1.26)
  assert.ok(A.humRate(0, 4) <= 1.6 && A.humRate(1, 0.01) >= 0.8)
})

const ids = list => list.map(c => c.id + (c.delay ? '@' + c.delay : '') + (c.op && c.op !== 'play' ? ':' + c.op : ''))
const stub = () => {
  const sounds = {}
  for (const id of V03) sounds[id] = { ...man.sounds[id] }
  A.useManifest(sounds)
  A.fired.length = 0
}

test('sweet twenty: side card, a held 20, a bust, a set, the match, and the last three seconds', () => {
  const base = { g: 'sweet', phase: 'play', seq: 1, me: 1, ps: [{ id: 1, total: 14, bust: false, sets: 0 }] }
  assert.deepEqual(ids(A.cues(base, { ...base, seq: 2, last: { k: 'side' }, ps: [{ id: 1, total: 18, bust: false }] })), ['sideCardPlay'])
  const held = A.cues(base, { ...base, seq: 2, last: { k: 'side' }, ps: [{ id: 1, total: 20, bust: false }] })
  assert.deepEqual(ids(held), ['sideCardPlay', 'twentyHit@500'])
  assert.deepEqual(ids(A.cues(base, { ...base, seq: 3, last: { k: 'stand' }, ps: [{ id: 1, total: 22, bust: true }] })), ['bust'])
  assert.deepEqual(ids(A.cues(base, { ...base, seq: 4, last: { k: 'set' }, ps: [{ id: 1, total: 19, bust: false, sets: 1 }] })), ['setWin'])
  assert.deepEqual(ids(A.cues(base, { ...base, seq: 5, phase: 'over', last: { k: 'over' }, winner: 1, ps: [{ id: 1, total: 19, bust: true, sets: 3 }] })), ['matchWin'])
  stub()
  assert.equal(A.clockTick(3), true)
  assert.equal(A.clockTick(3), false)
  assert.equal(A.clockTick(2), true)
  assert.deepEqual(A.fired.map(c => c.id), ['turnTick', 'turnTick'])
})

test('board: a move, a capture, check after it, mate, a crown, a draughts win, and a quieter draw for the sender', () => {
  const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
  const board = { g: 'board', phase: 'play', seq: 1, me: 1, kind: 'chess', fen, lastFrom: 'e2', lastTo: 'e4' }
  assert.deepEqual(ids(A.cues(board, { ...board, seq: 2, last: { k: 'move', who: 1 } })), ['pieceMove'])
  assert.deepEqual(ids(A.cues(board, { ...board, seq: 3, last: { k: 'capture', who: 2 } })), ['capture'])
  const chk = A.cues(board, { ...board, seq: 4, last: { k: 'check', who: 2 }, lastFrom: 'f8', lastTo: 'b4' })
  assert.deepEqual(ids(chk), ['pieceMove', 'check@80'])
  const mate = A.cues(board, { ...board, seq: 5, phase: 'over', last: { k: 'mate', who: 1 }, lastFrom: 'd1', lastTo: 'h5' })
  assert.ok(mate.some(c => c.id === 'checkmate') && !mate.some(c => c.id === 'check'))
  assert.deepEqual(ids(A.cues({ ...board, kind: 'draughts' }, { ...board, kind: 'draughts', seq: 6, last: { k: 'crown', who: 1 } })), ['kingCrown'])
  assert.deepEqual(ids(A.cues({ ...board, kind: 'draughts', phase: 'play' }, { ...board, kind: 'draughts', phase: 'over', seq: 7, last: { k: 'crown', who: 1 } })), ['checkmate'])
  const offer = A.cues(board, { ...board, seq: 8, me: 1, last: { k: 'offer', who: 1 } })
  assert.equal(offer[0].id, 'drawOffer'); assert.equal(offer[0].vol, 0.5)
  assert.equal(A.cues(board, { ...board, seq: 9, me: 2, last: { k: 'offer', who: 1 } })[0].vol, 1)
})

test('trails: hums use the manifest loopEnd and the rate table, a turn blips, a crash then the round', () => {
  const bikes = [{ id: 7, alive: true, d: 'right' }, { id: 8, alive: true, d: 'left' }]
  const start = { g: 'trails', phase: 'play', seq: 2, me: 7, last: { k: 'auto' }, bikes }
  const begun = A.cues(null, start, { loopEnd: man.sounds.trailHum.loopEnd })
  assert.equal(begun[0].loopEnd, 1.995)
  assert.equal(begun[0].rate, 1)
  assert.equal(begun[1].rate, 1.26)
  const turned = A.cues(start, { ...start, seq: 3, last: { k: 'step' }, bikes: [{ ...bikes[0], d: 'up' }, bikes[1]] })
  assert.deepEqual(ids(turned), ['turnBlip'])
  const crashed = A.cues(start, { ...start, seq: 4, last: { k: 'step' }, bikes: [bikes[0], { ...bikes[1], alive: false }] })
  assert.ok(ids(crashed).includes('crash') && ids(crashed).includes('trailHum:stop'))
  const round = A.cues(start, { ...start, seq: 5, last: { k: 'round' }, bikes })
  assert.deepEqual(ids(round).filter(x => x === 'crash' || x.startsWith('roundWin')), ['crash', 'roundWin@350'])
})

test('onGame reads trailHum loopEnd from the manifest, and snap still flips a card', () => {
  stub()
  const bikes = [{ id: 7, alive: true, d: 'right' }, { id: 8, alive: true, d: 'left' }]
  A.onGame(null, { g: 'trails', phase: 'play', seq: 1, me: 7, winner: null, last: { k: 'auto' }, bikes })
  assert.equal(A.fired[0].op, 'start')
  assert.equal(A.fired[0].loopEnd, man.sounds.trailHum.loopEnd)
  assert.equal(A.fired[0].rate, 1)
  assert.equal(A.fired[1].rate, 1.26)
  assert.equal(A.fired[1].hard, undefined)
  const crashed = A.cues({ g: 'trails', phase: 'play', seq: 1, me: 7, bikes }, { g: 'trails', phase: 'play', seq: 2, me: 7, last: { k: 'step' }, bikes: [bikes[0], { ...bikes[1], alive: false }] })
  assert.equal(crashed.find(c => c.op === 'stop')?.hard, true)
  const sounds = {}
  for (const id of ['cardFlip', 'snapSlap', 'snapFalse', 'snapWin', 'gameStart', 'cardShuffle']) sounds[id] = man.sounds[id]
  A.useManifest(sounds)
  A.fired.length = 0
  A.onGame({ g: 'snap', seq: 1, winner: null, last: { k: 'deal' } }, { g: 'snap', seq: 2, winner: null, last: { k: 'flip' } })
  assert.deepEqual(A.fired.map(c => c.id), ['cardFlip'])
  A.fired.length = 0
  A.onGame(null, { g: 'snap', seq: 1, winner: null, last: { k: 'deal' } })
  assert.deepEqual(A.fired.map(c => c.id), ['gameStart', 'cardShuffle'])
})

test('sitDown staggers a second player, and the letter tile and clock hooks are the table actions', () => {
  RA.calls.length = 0
  RA.sat(1); RA.sat(2)
  assert.equal(RA.calls[0], 'sitDown:1')
  assert.equal(RA.calls[1], 'sitDown:2:late')
  RA.tile()
  assert.equal(RA.calls.at(-1), 'tileType')
  RA.calls.length = 0
  RA.clock(4000); RA.clock(3000); RA.clock(2500); RA.clock(2000); RA.clock(1000)
  assert.deepEqual(RA.calls, ['turnTick:3', 'turnTick:2', 'turnTick:1'])
})

test('letterbox, four up, and a chat ping that waits out a stinger', () => {
  const lb = { g: 'letterbox', phase: 'play', seq: 1, me: 1, solved: 0, winner: null }
  assert.deepEqual(ids(A.cues(lb, { ...lb, seq: 2, last: { k: 'guess' }, solved: 0 })), ['rowSubmit'])
  assert.deepEqual(ids(A.cues(lb, { ...lb, seq: 3, last: { k: 'guess' }, solved: 4, winner: 1 })), ['wordSolved'])
  const fu = { g: 'fourup', phase: 'play', seq: 1, me: 1 }
  assert.deepEqual(ids(A.cues(fu, { ...fu, seq: 2, last: { k: 'drop' } })), ['discDrop'])
  assert.deepEqual(ids(A.cues(fu, { ...fu, seq: 3, phase: 'over', line: [[0, 0]], last: { k: 'drop' } })), ['fourWin'])
  stub()
  assert.equal(A.play('checkmate'), undefined)
  assert.equal(A.play('chatPing'), undefined)
  assert.deepEqual(A.fired.map(c => c.id), ['checkmate'])
})

console.log(`\n${n}/${n + failed} checks passed`)
process.exit(failed ? 1 : 0)
