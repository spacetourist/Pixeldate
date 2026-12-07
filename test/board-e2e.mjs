// Board games: sit, pick chess, a few moves, resign, and the phone split (stage most of the screen, chat dock, Start call).
import puppeteer from 'puppeteer-core'
process.env.WORLD_PORT = '18779'; process.env.WORLD_URL = 'ws://127.0.0.1:18779'; process.env.WORLD_STALE_MS = '3000'; process.env.WORLD_RIG = '1'
await import('../world/dev/server.ts')
const { sleep } = await import('../world/test/lib.mjs')
const APP = process.env.URL || 'http://127.0.0.1:4173/Pixeldate/app/'
const WQ = '?world=cafe&loopback&ws=ws://127.0.0.1:18779&invite=dev-invite-1&auto=1&room=games'
const OUT = '/opt/cursor/artifacts/'
;(await import('node:fs')).mkdirSync(OUT, { recursive: true })
let bad = 0, n = 0
const ok = (c, m) => { n++; if (c) console.log('✔', m); else { bad++; console.log('✘ FAIL', m) } }
const until = async (f, ms = 8000, step = 60) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await f(); if (v) return v; await sleep(step) } return null }
await sleep(300)

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 90000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--disable-features=CalculateNativeWinOcclusion', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] })
const PHONE = { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, DESK = { width: 1440, height: 900, deviceScaleFactor: 1 }, MID = { width: 1024, height: 640, deviceScaleFactor: 1 }
const ctx = await browser.createBrowserContext()
async function player(tag, vp, name, extra = {}) {
  const p = await ctx.newPage(); await p.setViewport(vp); p.tag = tag; p.touch = !!vp.hasTouch
  p.on('pageerror', e => { bad++; console.log('  PAGEERR', tag, e.message) }); p.on('console', m => { if (m.type() === 'error' && !/404|WebSocket/.test(m.text())) console.log(`  [${tag}]`, m.text().slice(0, 200)) })
  const uid = 'bd-' + tag + '-' + Date.now().toString(36)
  const prof = { name, age: 32, by: 1994, bm: 3, min: 26, max: 38, iam: 'man', seek: 'women', adult: true, uid, ...extra }
  await p.goto(APP + '?loopback&blank', { waitUntil: 'domcontentloaded' })
  await p.evaluate(async (pr, uid) => {
    sessionStorage.setItem('pd-uid', uid); sessionStorage.setItem('pd.profile', pr)
    const c = new OffscreenCanvas(240, 320), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 240, 320); gr.addColorStop(0, '#FF6F91'); gr.addColorStop(1, '#3D2C8D'); g.fillStyle = gr; g.fillRect(0, 0, 240, 320)
    g.fillStyle = '#FFE0C2'; g.beginPath(); g.arc(120, 130, 60, 0, 7); g.fill(); g.fillStyle = '#2A2150'; g.fillRect(40, 220, 160, 100)
    const b = await c.convertToBlob({ type: 'image/jpeg', quality: 0.85 }), url = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b) })
    await new Promise((res, rej) => { const r = indexedDB.open('pixeldate-' + uid, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = rej
      r.onsuccess = () => { const t = r.result.transaction('kv', 'readwrite'); t.objectStore('kv').put(url, 'photo'); t.oncomplete = () => { r.result.close(); res() } } })
  }, JSON.stringify(prof), uid)
  await p.goto(APP + WQ, { waitUntil: 'networkidle0' }); await p.waitForSelector('[data-t=w-room]', { timeout: 20000 })
  return p
}
const shot = async (p, name) => { await sleep(250); await p.screenshot({ path: `${OUT}${name}.png` }); console.log('  📷', `${OUT}${name}.png`) }
const st = p => p.evaluate(() => window.__world?.state())
const meEnt = async p => { const s = await st(p); return s?.ents.find(e => e.id === s.me) }
const front = async p => { if (front.cur !== p) { await p.bringToFront(); front.cur = p; await sleep(120) } }
const tapAt = async (p, x, y) => { await front(p); return p.touch ? p.touchscreen.tap(x, y) : p.mouse.click(x, y) }
const press = async (p, sel) => { await front(p); return p.touch ? p.tap(sel) : p.click(sel) }
const txt = (p, sel) => p.$eval(sel, e => e.textContent).catch(() => '')
const attr = (p, sel, a) => p.$eval(sel, (e, a) => e.getAttribute(a), a).catch(() => null)
const inLounge = async p => (await txt(p, '[data-t=w-room-name]')) === 'Games Lounge'
const walkTo = async (p, tx, ty, ms = 22000) => {
  const there = async () => { const m = await meEnt(p); return m && Math.abs(m.x - tx - 0.5) < 0.6 && Math.abs(m.y - ty - 0.5) < 0.6 }
  const t0 = Date.now()
  while (Date.now() - t0 < ms) {
    if (!(await inLounge(p))) return false
    if (await there()) return true
    const c = await p.$eval('[data-t=w-canvas]', c => c.getBoundingClientRect().toJSON()), [x, y] = await p.evaluate((a, b) => window.__world.tileCss(a, b), tx, ty)
    const m = 28, on = x > c.left + m && x < c.right - m && y > c.top + m && y < c.bottom - m
    if (on) { await tapAt(p, x, y); if (await until(there, Math.min(9000, ms - (Date.now() - t0)))) return true; continue }
    const cx = (c.left + c.right) / 2, cy = (c.top + c.bottom) / 2, dx = x - cx, dy = y - cy, k = Math.min((c.width / 2 - m) / Math.abs(dx || 1e-9), (c.height / 2 - m) / Math.abs(dy || 1e-9))
    const m0 = await meEnt(p); if (!m0) continue
    for (const f of [1, 0.8, 0.6, 0.4, 0.25]) { await tapAt(p, cx + dx * k * f, cy + dy * k * f); if (await until(async () => { const e = await meEnt(p); return !!e && Math.abs(e.x - m0.x) + Math.abs(e.y - m0.y) > 0.05 }, 700, 100)) break }
    let last = null; await until(async () => { const e = await meEnt(p); if (!e) return false; const still = last && Math.abs(e.x - last.x) < 0.01 && Math.abs(e.y - last.y) < 0.01; last = e; return still }, 4000, 250)
  }
  return !!(await there()) && await inLounge(p)
}
const seatedAt = async (p, x, y) => until(async () => { const m = await meEnt(p); return m && (m.f & 8) && Math.floor(m.x) === x && Math.floor(m.y) === y }, 4000)
const sitDown = async (p, x, y) => {
  for (let i = 0; i < 3 && await inLounge(p); i++) {
    await walkTo(p, x, y, 24000)
    if (await seatedAt(p, x, y)) return true
    const [cx, cy] = await p.evaluate((a, b) => window.__world.tileCss(a, b), x, y).catch(() => [0, 0])
    if (cx) await tapAt(p, cx, cy)
  }
  return !!(await seatedAt(p, x, y))
}
const layoutOf = p => p.evaluate(() => {
  const box = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) } }
  const ol = document.querySelector('[data-t=w-priv] ol')
  const call = document.querySelector('[data-t=w-call], [data-t=w-call-yes], [data-t=w-call-out]')
  return {
    vh: innerHeight, vw: innerWidth,
    felt: box(document.querySelector('[data-t=g-bd]')),
    stage: box(document.querySelector('.w-stage')),
    side: box(document.querySelector('[data-t=w-side]')),
    call: box(call),
    olHidden: !ol || ol.getBoundingClientRect().height < 2,
    toggle: !!document.querySelector('[data-t=w-chat-toggle]'),
    layout: document.querySelector('[data-t=w-room]')?.dataset.layout ?? '',
    flip: document.querySelector('[data-t=bd-board]')?.getAttribute('data-flip') ?? '',
    phase: document.querySelector('[data-t=g-bd]')?.getAttribute('data-phase') ?? '',
  }
})
const cellsOf = p => p.evaluate(() => [...document.querySelectorAll('[data-t=bd-sq]')].map(e => { const b = e.getBoundingClientRect(); return { w: b.width, h: b.height } }))
const squaresOk = async (p) => {
  const cells = await cellsOf(p)
  const bad = cells.filter(c => Math.abs(c.w - c.h) > 1)
  return cells.length === 64 && !bad.length ? cells : null
}
/** Each cell against the square the frame art paints at that place (28px border, 64px squares, on a 568px board). */
const artFit = p => p.evaluate(() => {
  const frame = document.querySelector('.bd-frame')?.getBoundingClientRect()
  const cells = [...document.querySelectorAll('[data-t=bd-sq]')]
  if (!frame || cells.length !== 64) return { ok: false, max: 99, worst: 'missing', n: cells.length }
  let max = 0, worst = ''
  cells.forEach((e, i) => {
    const col = i % 8, row = (i / 8) | 0
    const x = frame.x + frame.width * (28 + col * 64) / 568
    const y = frame.y + frame.height * (28 + row * 64) / 568
    const w = frame.width * 64 / 568, h = frame.height * 64 / 568
    const c = e.getBoundingClientRect()
    const d = Math.max(Math.abs(c.x - x), Math.abs(c.y - y), Math.abs(c.right - (x + w)), Math.abs(c.bottom - (y + h)))
    if (d > max) { max = d; worst = e.getAttribute('data-sq') || String(i) }
  })
  const frameEl = document.querySelector('.bd-frame')
  return { ok: max <= 1, max, worst, kind: document.querySelector('[data-t=g-bd]')?.getAttribute('data-kind') || '', flip: frameEl?.classList.contains('flip') ? 'b' : frameEl?.classList.contains('draughts') ? 'plain' : 'w' }
})
const SIZES = [[PHONE, '390x844'], [DESK, '1440x900'], [MID, '1024x640']]
const lineUpAll = async (who, p) => {
  for (const [vp, name] of SIZES) {
    await front(p); await p.setViewport(vp); p.touch = !!vp.hasTouch
    await until(() => p.$$eval('[data-t=bd-sq]', els => els.length === 64), 4000)
    await sleep(200)
    const r = await artFit(p)
    console.log('  align', who, name, JSON.stringify(r))
    ok(!!r?.ok, `${who} at ${name}: each cell covers its art square within 1px (${r ? r.max.toFixed(2) + 'px at ' + r.worst : 'no board'})`)
  }
}
const move = async (p, from, to) => {
  await press(p, `[data-sq="${from}"]`)
  const dotted = await until(() => p.$(`[data-sq="${to}"] [data-t=bd-dot]`), 2000)
  if (!dotted) return false
  await press(p, `[data-sq="${to}"]`)
  return true
}

const M = await import('../world/shared/map.ts'); M.useMap('games')
const seats = M.seatsOf(M.TABLES.find(t => t.kind === 'board'))
const A = await player('a', PHONE, 'Ada'), B = await player('b', DESK, 'Bea', { iam: 'woman', seek: 'men' })
ok(await inLounge(A) && await inLounge(B), 'both open in the Games Lounge')
const placed = await A.evaluate(() => {
  const kids = window.__world.r.people.children
  const at = label => { const s = kids.find(c => c.label === label); return s ? { x: s.position.x, y: s.position.y, z: s.zIndex } : null }
  return { table: at('board-table'), north: at('board-chair-n'), south: at('board-chair-s'), plaque: at('board-plaque') }
})
console.log('  placed', JSON.stringify(placed))
ok(placed.table && placed.table.x === 390 && placed.table.y === 200, 'the table sprite is at art px (390, 200)')
ok(placed.north && placed.north.x === 412 && placed.north.y === 201 && placed.south && placed.south.x === 413 && placed.south.y === 232, 'chairs sit on the README offsets')
ok(placed.plaque && placed.plaque.x === 398 && placed.plaque.y === 253, 'the plaque hangs below the south chair')
ok(placed.north.z < placed.table.z && placed.table.z < placed.south.z && placed.south.z < placed.plaque.z, 'north chair, table, south chair, plaque sort front to back')
ok(await walkTo(A, 24, 12), 'Ada stands beside the board table')
await shot(A, 'lounge-board-phone')
await shot(B, 'lounge-board-desk')
ok(await sitDown(A, seats[0][0], seats[0][1]), `Ada sits at the board (${seats[0]})`)
const depthOf = () => A.evaluate(() => {
  const r = window.__world.r
  const z = label => r.people.children.find(c => c.label === label)?.zIndex ?? -1
  const people = [...r.ents.values()].filter(e => e.sit).map(e => e.root.zIndex).sort((a, b) => a - b)
  return { chairN: z('board-chair-n'), table: z('board-table'), chairS: z('board-chair-s'), people }
})
const north = await until(async () => { const d = await depthOf(); return d.people.length === 1 && d.people[0] > d.chairN && d.people[0] < d.table ? d : null }, 3000)
console.log('  depth north', JSON.stringify(north))
ok(!!north, 'the north sitter draws behind the table')
ok(await until(() => A.$('[data-t=g-bd]'), 8000), 'sitting opens the board')
ok(await sitDown(B, seats[1][0], seats[1][1]), `Bea sits opposite (${seats[1]})`)
await front(A)
const both = await until(async () => { const d = await depthOf(); return d.people.length === 2 && d.people[0] < d.table && d.people[1] > d.table && d.people[1] < d.chairS ? d : null }, 3000)
console.log('  depth both', JSON.stringify(both))
ok(!!both, 'the south sitter draws in front of the table and behind the chair')
const posed = await until(async () => A.evaluate(() => {
  const r = window.__world.r
  const chair = r.people.children.find(c => c.label === 'board-chair-n')
  const people = [...r.ents.values()].filter(e => e.feet).map(e => ({ feet: e.feet, y: Math.round(e.body.position.y), cut: e.body.texture.frame.height, z: e.root.zIndex }))
  const north = people.find(p => p.feet === 221), south = people.find(p => p.feet === 244)
  if (!north || !south || !chair) return null
  return { chairY: chair.position.y, chairZ: chair.zIndex, north, south }
}), 3000)
console.log('  posed', JSON.stringify(posed))
ok(!!posed && posed.north.cut < 32 && posed.north.y + posed.north.cut === 210, 'the north sitter is 12px lower and clipped on the tabletop')
ok(!!posed && posed.south.feet === 244, 'the south seat is unchanged')
ok(!!posed && posed.chairZ < posed.north.z && posed.chairY < posed.north.y + 16 && posed.north.y + posed.north.cut > posed.chairY, 'the north chair rail is behind the sitter and above the shoulders')
const hideBoard = show => A.evaluate(show => {
  let s = document.getElementById('seat-shot')
  if (!show) { if (!s) { s = document.createElement('style'); s.id = 'seat-shot'; document.head.append(s) } s.textContent = '[data-t=g-bd]{visibility:hidden !important}' }
  else s?.remove()
}, show)
const tableClip = () => A.evaluate(() => {
  const c = document.querySelector('[data-t=w-canvas]').getBoundingClientRect()
  const r = window.__world.r
  const css = (ax, ay) => { const [x, y] = r.toCss(ax / 16, ay / 16); return [c.left + x, c.top + y] }
  const [x0, y0] = css(360, 150), [x1, y1] = css(480, 280)
  const x = Math.max(0, Math.floor(x0)), y = Math.max(0, Math.floor(y0))
  return { x, y, width: Math.max(1, Math.min(innerWidth - x, Math.ceil(x1) - x)), height: Math.max(1, Math.min(innerHeight - y, Math.ceil(y1) - y)) }
})
await hideBoard(false)
await sleep(500)
const clip = await tableClip()
await A.screenshot({ path: `${OUT}lounge-board-seat-phone.png`, clip })
console.log('  📷', `${OUT}lounge-board-seat-phone.png`, JSON.stringify(clip))
await hideBoard(true)
for (const p of [A, B]) ok(await until(() => p.$('[data-t=g-bd]'), 8000), p.tag + ' sees the board table')
for (const p of [A, B]) {
  await press(p, '[data-t=bd-game-chess]'); await press(p, '[data-t=bd-clock-off]')
  ok(await until(() => p.$('[data-t=bd-ready]:not([disabled])'), 3000), p.tag + ' can confirm the pick')
  await press(p, '[data-t=bd-ready]')
}
ok(await until(async () => (await attr(A, '[data-t=g-bd]', 'data-phase')) === 'play' && (await attr(B, '[data-t=g-bd]', 'data-phase')) === 'play', 6000), 'both picked chess, no clock')
const boardBox = p => p.evaluate(() => {
  const b = e => { if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, b: r.bottom, h: r.height } }
  return {
    head: b(document.querySelector('.bj-top')), bar: b(document.querySelector('.bj-bar')),
    frame: b(document.querySelector('.bd-frame')), opp: b(document.querySelector('[data-t=bd-opp]')), me: b(document.querySelector('[data-t=bd-me]')),
    names: {
      me: document.querySelector('[data-t=bd-name-me]')?.textContent ?? '',
      opp: document.querySelector('[data-t=bd-name-opp]')?.textContent ?? '',
      cMe: document.querySelector('[data-t=bd-clock-me]')?.textContent ?? '',
      cOpp: document.querySelector('[data-t=bd-clock-opp]')?.textContent ?? '',
    },
  }
})
const offBox = await boardBox(A)
console.log('  off', JSON.stringify(offBox.names), 'gaps', offBox.opp && offBox.head ? Math.round(offBox.opp.y - offBox.head.b) : '-', offBox.me && offBox.bar ? Math.round(offBox.bar.y - offBox.me.b) : '-')
ok(offBox.names.me === 'You' && offBox.names.opp === 'Bea', 'You is under the board and the opponent is named above it')
ok(offBox.opp && offBox.frame && offBox.opp.b <= offBox.frame.y + 1 && offBox.me.y >= offBox.frame.b - 1, 'the name rows sit against the board')
ok(offBox.head && offBox.bar && Math.abs((offBox.opp.y - offBox.head.b) - (offBox.bar.y - offBox.me.b)) < 48, 'the board is centred between the header and the action bar')
ok(offBox.names.cMe === '' && offBox.names.cOpp === '' && !/\d:\d\d/.test(offBox.names.me + offBox.names.opp), 'a clock set to Off shows no clock text')
await shot(A, 'chess-phone-off')
const pcs = await A.$$eval('[data-t=bd-pc]', els => els.map(e => ({ tag: e.tagName, piece: e.getAttribute('data-piece') || '', text: (e.textContent || '').trim() })))
ok(pcs.length === 32 && pcs.every(p => p.tag === 'IMG' && /^(w|b)[KQRBNP]$/.test(p.piece) && p.text === ''), 'chess pieces are images, not letters (' + pcs.length + ')')
const white = (await attr(A, '[data-t=bd-board]', 'data-flip')) === '0' ? A : B
const black = white === A ? B : A
await lineUpAll('white', white)
await lineUpAll('black', black)
await white.setViewport(DESK); white.touch = false; await sleep(300); await shot(white, 'chess-desk-white')
await black.setViewport(DESK); black.touch = false; await sleep(300); await shot(black, 'chess-desk-black')
await black.setViewport(PHONE); black.touch = true; await sleep(300); await shot(black, 'chess-phone-black')
await A.setViewport(PHONE); A.touch = true; await B.setViewport(DESK); B.touch = false; await sleep(200)
ok(await until(async () => (await attr(white, '[data-t=g-bd]', 'data-turn')) === 'me', 3000), 'white to move')
await shot(white.tag === 'a' ? white : A, 'chess-phone-start')
await shot(B, 'chess-desk')
ok(await move(white, 'e2', 'e4'), 'white plays e2-e4 (dot, then the square)')
ok(await until(async () => (await attr(black, '[data-t=g-bd]', 'data-turn')) === 'me', 4000), 'black to move')
ok(await move(black, 'e7', 'e5'), 'black plays e7-e5')
ok(await until(async () => (await attr(white, '[data-t=g-bd]', 'data-turn')) === 'me', 4000), 'white to move again')
const last = await white.$eval('[data-sq="e5"]', e => e.className).catch(() => '')
ok(last.includes('last'), 'the last move is highlighted')
const phone = await layoutOf(A), desk = await layoutOf(B)
console.log('  phone', JSON.stringify(phone)); console.log('  desk', JSON.stringify(desk))
ok(phone.layout === 'phone' && phone.felt && phone.felt.h / phone.vh >= 0.75, `phone stage is most of the screen (${phone.felt?.h} / ${phone.vh})`)
ok(phone.side && phone.side.h >= 110 && phone.side.h <= 150, `phone chat dock is about 124px (${phone.side?.h}px)`)
ok(phone.call && phone.call.b <= phone.vh + 1 && phone.call.y >= (phone.side?.y ?? 0) - 4 && phone.call.h >= 24, 'Start call stays in the phone dock')
ok(desk.layout === 'desk' && desk.side && desk.stage && desk.side.x >= desk.stage.r - 4, 'desktop chat sits beside the board')
ok(!desk.olHidden && !desk.toggle, 'desktop chat stays open, with no tuck control')
ok(desk.call && desk.call.x >= desk.stage.r - 4, 'Start call stays in the desktop side column')
const phoneSq = await squaresOk(A), deskSq = await squaresOk(B)
console.log('  cells phone', phoneSq ? `${phoneSq[0].w.toFixed(1)}²` : 'uneven', 'desk', deskSq ? `${deskSq[0].w.toFixed(1)}²` : 'uneven')
ok(!!phoneSq, 'every phone cell is square within 1px')
ok(!!deskSq, 'every desktop cell is square within 1px')
await shot(A, 'board-phone'); await shot(B, 'board-desk')
// back out of this game before the check line, which needs the pawns unmoved
await press(white, '[data-t=bd-resign]')
ok(await until(async () => (await attr(black, '[data-t=g-bd]', 'data-phase')) === 'over', 4000), 'resign ends the warm-up')
for (const p of [A, B]) await press(p, '[data-t=bd-leave]')
ok(await until(async () => !(await A.$('[data-t=g-bd]')) && !(await B.$('[data-t=g-bd]')), 6000), 'both stand up for a fresh game')
ok(await sitDown(A, seats[0][0], seats[0][1]) && await sitDown(B, seats[1][0], seats[1][1]), 'both sit for the check')
for (const p of [A, B]) {
  await press(p, '[data-t=bd-game-chess]'); await press(p, '[data-t=bd-clock-5]')
  await until(() => p.$('[data-t=bd-ready]:not([disabled])'), 3000)
  await press(p, '[data-t=bd-ready]')
}
ok(await until(async () => (await attr(A, '[data-t=g-bd]', 'data-phase')) === 'play' && (await attr(B, '[data-t=g-bd]', 'data-phase')) === 'play', 6000), 'a new chess game, 5+0')
const five = await boardBox(A)
ok(/^\d:\d\d$/.test(five.names.cMe) && /^\d:\d\d$/.test(five.names.cOpp), '5+0 shows a clock for You and for the opponent (' + five.names.cMe + ' / ' + five.names.cOpp + ')')
ok(five.opp && five.frame && five.opp.b <= five.frame.y + 1 && five.me.y >= five.frame.b - 1, 'with a clock, the names stay above and below the board')
await shot(A, 'chess-phone-5')
await shot(B, 'chess-desk')
// e4 d5 exd5 e6 Bb5+: the bishop checks the black king on the light square e8, and the game is still going.
ok(await move(white, 'e2', 'e4'), 'e4')
ok(await until(async () => (await attr(black, '[data-t=g-bd]', 'data-turn')) === 'me', 4000), 'black replies')
ok(await move(black, 'd7', 'd5'), 'd5')
ok(await until(async () => (await attr(white, '[data-t=g-bd]', 'data-turn')) === 'me', 4000), 'white can take')
await press(white, '[data-sq="e4"]')
ok(!!await until(() => white.$('[data-sq="d5"] [data-t=bd-cap]'), 3000), 'the capture ring is on the pawn')
await press(white, '[data-sq="d5"]')
ok(await until(async () => (await attr(black, '[data-t=g-bd]', 'data-turn')) === 'me', 4000), 'black to move after the capture')
ok(await move(black, 'e7', 'e6'), 'e6')
ok(await until(async () => (await attr(white, '[data-t=g-bd]', 'data-turn')) === 'me', 4000), 'white checks')
ok(await move(white, 'f1', 'b5'), 'Bb5+')
ok(await until(async () => (await attr(black, '[data-t=g-bd]', 'data-turn')) === 'me' && /check/.test(await txt(black, '[data-t=g-status]')), 4000), 'black is in check')
const glowSq = await black.$eval('[data-t=bd-check]', e => e.closest('[data-sq]')?.getAttribute('data-sq') ?? '')
const glowLight = glowSq ? await black.$eval(`[data-sq="${glowSq}"]`, e => !e.classList.contains('dark')) : false
const glowOp = await black.$eval('[data-t=bd-check]', e => getComputedStyle(e).opacity).catch(() => '')
ok(glowSq === 'e8' && glowLight, 'the check glow is on the king on a light square (' + glowSq + ')')
ok(Math.abs(parseFloat(glowOp) - 0.7) < 0.05, 'the check glow is about 70% opacity (' + glowOp + ')')
await shot(A, 'chess-phone-check')
await press(black, '[data-t=bd-resign]')
ok(await until(async () => (await attr(white, '[data-t=g-bd]', 'data-phase')) === 'over', 4000), 'resign ends the game')
const status = await txt(white, '[data-t=g-status]')
ok(/win/i.test(status), 'the other player is told they win (' + status + ')')

for (const p of [A, B]) await press(p, '[data-t=bd-leave]')
ok(await until(async () => !(await A.$('[data-t=g-bd]')) && !(await B.$('[data-t=g-bd]')), 6000), 'both leave so the table is free')
ok(await sitDown(A, seats[0][0], seats[0][1]) && await sitDown(B, seats[1][0], seats[1][1]), 'both sit again for draughts')
for (const p of [A, B]) ok(await until(() => p.$('[data-t=bd-game-draughts]'), 8000), p.tag + ' can pick again')
for (const p of [A, B]) {
  await press(p, '[data-t=bd-game-draughts]'); await press(p, '[data-t=bd-clock-off]')
  await until(() => p.$('[data-t=bd-ready]:not([disabled])'), 3000)
  await press(p, '[data-t=bd-ready]')
}
ok(await until(async () => (await attr(A, '[data-t=g-bd]', 'data-kind')) === 'draughts' && (await attr(A, '[data-t=g-bd]', 'data-phase')) === 'play', 6000), 'draughts is on')
await lineUpAll('white draughts', white)
await lineUpAll('black draughts', black)
await front(A); await A.setViewport(PHONE); A.touch = true; await B.setViewport(DESK); B.touch = false
await until(() => A.$$eval('[data-t=bd-sq]', els => els.length === 64), 4000)
await sleep(250)
const draughtsSq = await squaresOk(A)
ok(!!draughtsSq, 'draughts cells are square within 1px too')
const row = '.'.repeat(64).split(''); row[1] = 'R'; row[56] = 'b'
await A.evaluate(w => window.__world.net.send({ t: 'gact', a: 'place', w }), row.join(''))
ok(!!await until(() => A.$('[data-t=bd-pc][data-piece="red-king"]'), 4000), 'a crowned draughts piece uses the king art')
const kingSrc = await A.$eval('[data-piece="red-king"]', e => e.getAttribute('src') || '')
ok(kingSrc.length > 0 && !(await A.$eval('[data-piece="red-king"]', e => (e.textContent || '').trim())), 'the king is an image')
await shot(A, 'draughts-phone-king')

// Café door: the OPEN sign's N must not be the old W-shaped glyph.
{
  const { execFileSync } = await import('node:child_process')
  const got = execFileSync('python3', ['-c', `
from PIL import Image
def bad(path, x, y):
    im=Image.open(path).convert('RGBA'); px=im.load()
    def on(a,b):
        r,g,b_,al=px[a,b]
        return g>160 and b_>120 and r<180
    pat=['#.#','###','###','###','#.#']
    return all(''.join('#' if on(x+dx,y+dy) else '.' for dx in range(3))==p for dy,p in enumerate(pat))
print('yes' if bad('src/world/art/cafe-map-landscape.png', 420, 12) or bad('src/world/art/lounge-pixel.png', 196, 12) else 'no')
`], { encoding: 'utf8' }).trim()
  ok(got === 'no', 'no OPEW glyph on the café or lounge door')
}
const C = await player('c', PHONE, 'Cam')
await C.goto(APP + WQ.replace('room=games', 'room=cafe-1'), { waitUntil: 'networkidle0' })
await C.waitForSelector('[data-t=w-room]', { timeout: 20000 })
ok(await until(async () => (await txt(C, '[data-t=w-room-name]')) === 'Café', 8000), 'Cam is in the café')
await walkTo(C, 24, 5)
const doorOn = await C.evaluate(() => {
  const c = document.querySelector('[data-t=w-canvas]').getBoundingClientRect()
  const [x, y] = window.__world.tileCss(412 / 16 - 0.5, 14 / 16 - 0.5)
  return x > c.left + 8 && x < c.right - 8 && y > c.top + 8 && y < c.bottom - 8
})
ok(doorOn, 'the café door sign is on screen')
await shot(C, 'cafe-door')

await browser.close()
console.log(`\n${n - bad}/${n} checks passed`)
process.exit(bad ? 1 : 0)
