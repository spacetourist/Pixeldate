# Pixeldate Games Lounge sounds (pd_lounge_v03): Web Audio notes

Add-on pack for the live game tables: **Sweet Twenty**, the **chess + draughts board table**, shared table UI, **Trails**, **Letterbox** and **Four Up**. Mono, 48 kHz. Use the `.ogg` files (Opus) where the browser supports them, which includes Chrome Android. Use the `.m4a` files (AAC) on iPhone/Safari, as in v01/v02.
`manifest.json` has the same shape as v01/v02: each sound id maps to its takes (file stems), `durationSec`, a `gain` hint (linear, for a per-sound GainNode), `loop`, `category` (sfx / stinger / loop) and, new in v03, a `game` field. `trailHum` also carries `loopStart`, `loopEnd`, `duckUnderCallGain` and a `playbackRate` block.

This pack sits alongside `pd_lounge_v01` (cards, chips, blackjack, `loungeBed`) and `pd_lounge_v02` (invites, teleport). Keys are **F major** throughout, so every stinger can follow a café `duetMatch` or a v01 stinger without clashing. Everything is built from recorded CC0 samples (see `LICENSES.md`).

## Loudness
- One-shots are set to **-18 LUFS max momentary (400 ms)** like v01, with the quieter UI sounds deliberately lower: `check`/`drawOffer`/`rowSubmit` about -19 to -20, `pieceMove`/`discDrop`/`sitDown`/`turnBlip` -20 to -22, `chatPing` -23, `tileType` -26/-27, `turnTick` -30/-31.
- For clicks shorter than ~150 ms the 400 ms momentary window under-reads them, so they end up below the target and are peak-limited instead (ceiling -2.2 dBTP before encoding), exactly as in v01 (`uiTap`, `chipPlace`).
- `trailHum` is a loop: about **-26 LUFS integrated** (-24 max momentary). Its gain hint is 0.4 so two hums plus the bed stay under voice chat.
- **Every file is <= -1 dBTP** on the WAV master, on the Opus decode and on the AAC decode (worst case across all 99 measurements: -1.7 dBTP). Most stingers sit at -2 to -8 dBTP. See `work/measure.json` for LUFS, dBTP and duration of every file in all three formats.
- Size: Opus 99 KB, AAC 262 KB for all 33 files. Opus is VBR at 48 kbps for clicks, 32 kbps for the tonal stingers (> 0.5 s) and 24 kbps for the hum (to keep the pack under ~120 KB).

## Hooks
| Hook | Game | Fires when | Takes | Duration (s) | Gain hint | Category |
|---|---|---|---|---|---|---|
| `sideCardPlay` | Sweet Twenty | a side card is played to the table (either player), each time | 2 | 0.53 / 0.54 | 0.6 | sfx |
| `twentyHit` | Sweet Twenty | a player's hand reaches exactly 20 (also on stand-at-20 reveal) | 1 | 0.82 | 0.65 | stinger |
| `bust` | Sweet Twenty | a player's hand goes over 20 (that round is lost) | 1 | 0.78 | 0.6 | stinger |
| `setWin` | Sweet Twenty | a set is won (not the match-deciding one) | 1 | 1.09 | 0.65 | stinger |
| `matchWin` | Sweet Twenty | the set that wins the match; play it instead of `setWin` | 1 | 1.60 | 0.7 | stinger |
| `turnTick` | Sweet Twenty | at 3 s, 2 s and 1 s left on the 10 s turn clock (one play per second, takes alternate tick/tock) | 2 | 0.07 / 0.07 | 0.35 | sfx |
| `pieceMove` | Board games | any normal move, by either player, chess or draughts (3 takes) | 3 | 0.22 / 0.22 / 0.24 | 0.6 | sfx |
| `capture` | Board games | a move that takes a piece (chess capture / en passant, draughts jump). Play instead of `pieceMove`, not on top | 2 | 0.35 / 0.36 | 0.65 | sfx |
| `check` | Board games | a move gives check (chess). Play ~80 ms after `pieceMove`/`capture` | 1 | 0.75 | 0.55 | stinger |
| `checkmate` | Board games | checkmate (chess). Play instead of `check`; also fine for a draughts win by blockade/no pieces | 1 | 1.25 | 0.7 | stinger |
| `kingCrown` | Board games | a draughts piece reaches the far row and is crowned (stacked). Play instead of `pieceMove` | 1 | 0.67 | 0.6 | stinger |
| `drawOffer` | Board games | a draw is offered (to the receiving player; the sender may get it at -6 dB) | 1 | 0.85 | 0.5 | sfx |
| `chatPing` | Shared table UI | a table chat message arrives from the other player (not for your own messages) | 2 | 0.42 / 0.38 | 0.4 | sfx |
| `sitDown` | Shared table UI | a player takes a seat at any table (local and remote) | 1 | 0.50 | 0.55 | sfx |
| `trailHum` | Trails | loop, one per player, from the countdown end until the round ends or that player crashes | 1 | 2.00 | 0.4 | loop |
| `turnBlip` | Trails | a light-cycle turns (local player only; opponents optional at -6 dB) | 2 | 0.16 / 0.16 | 0.5 | sfx |
| `crash` | Trails | a cycle hits a trail or wall: stop that `trailHum`, play `crash` | 1 | 0.44 | 0.65 | sfx |
| `roundWin` | Trails | the round is decided. Play ~350 ms after `crash` | 1 | 0.93 | 0.65 | stinger |
| `tileType` | Letterbox | a letter tile is typed (3 takes; fine at 12+ keys/s) | 3 | 0.06 / 0.06 / 0.06 | 0.45 | sfx |
| `rowSubmit` | Letterbox | a row/guess is submitted | 1 | 0.55 | 0.5 | sfx |
| `wordSolved` | Letterbox | the word is solved | 1 | 1.15 | 0.65 | stinger |
| `discDrop` | Four Up | a disc lands in its column (2 takes) | 2 | 0.28 / 0.30 | 0.6 | sfx |
| `fourWin` | Four Up | four in a row | 1 | 1.55 | 0.7 | stinger |

## Loading and playing
```js
const ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
const ext = new Audio().canPlayType('audio/ogg; codecs=opus') ? '.ogg' : '.m4a';
const man = (await (await fetch('/audio/lounge/manifest.json')).json()).sounds; // merge v01 + v02 + v03 manifests or load each
const buf = {};
await Promise.all(Object.values(man).flatMap(s => s.takes.map(async t => {
  buf[t] = await ctx.decodeAudioData(await (await fetch(`/audio/lounge/${t}${ext}`)).arrayBuffer());
})));
const sfxBus = ctx.createGain(); sfxBus.connect(ctx.destination);
const loopBus = ctx.createGain(); loopBus.connect(ctx.destination);

// Rotate takes so the same take never plays twice in a row (pieceMove, tileType, discDrop, ...)
const last = {};
function play(id, { vol = 1, rate = 1 } = {}) {
  const s = man[id]; let t = s.takes;
  if (t.length > 1) t = t.filter(x => x !== last[id]);
  const take = t[Math.floor(Math.random() * t.length)]; last[id] = take;
  const src = ctx.createBufferSource(); src.buffer = buf[take]; src.playbackRate.value = rate;
  const g = ctx.createGain(); g.gain.value = s.gain * vol;
  src.connect(g).connect(sfxBus); src.start();
}

// Duck while call audio is live (same numbers as v01): sfx x0.7, loops/bed x0.35
function duck(on) {
  const t = ctx.currentTime;
  sfxBus.gain.setTargetAtTime(on ? 0.7 : 1, t, 0.1);
  loopBus.gain.setTargetAtTime(on ? 0.35 : 1, t, on ? 0.08 : 0.6);
}
```

## Duck rules (match v01)
- While a remote voice-activity flag is set: `sfxBus` x0.7 (about -3 dB, 100 ms ramp) for every one-shot in this pack; loop bus (`trailHum`) x0.35 with an 80 ms down / 600 ms up ramp, exactly like v01 does for `loungeBed`.
- `duckUnderCallGain` (0.12) in the manifest is kept for parity with v01. Treat it as the floor (use it if you want the hum nearly silent for a spectator while someone speaks); the reference behaviour above is x0.35.
- `turnTick` is a warning cue: do **not** duck it with the 0.7 factor, and do not pitch it.
- Never duck-and-restart a stinger mid-play; the duck only changes the bus gain.

## Stinger and overlap rules
- Do not play two stingers at once. Order of precedence inside a game: `matchWin` > `setWin` > `twentyHit` > `bust`; `checkmate` > `kingCrown` > `check`; `crash` then `roundWin` 350 ms later; `wordSolved` replaces `rowSubmit` on the solving row (play only `wordSolved`).
- `capture`, `kingCrown` replace `pieceMove` for that move (never both). `check` may follow `pieceMove`/`capture` at +80 ms, since it is a quiet chime.
- Rate-limit `chatPing` to one per 1.5 s and never play it while a stinger is sounding. `sitDown` is a one-shot per player, stagger two players by ~250 ms.
- In Sweet Twenty `sideCardPlay` can precede a `twentyHit` by a few hundred ms; that is intended. Hold the stinger until the card sound has finished (about 0.5 s).
- Do not apply `detune` to anything tonal (stingers, chimes, `chatPing`, `turnBlip`, `trailHum` beyond the rate table below). `pieceMove`, `tileType`, `discDrop`, `turnTick` and `capture` can take an optional random `playbackRate` of 0.97 to 1.03 on top of the take rotation.

## trailHum: loop and playbackRate
`trailHum` is a seamless 1.995 s loop of a soft F-horn + cello sustain on **F3 (174.6 Hz)** with a breath of organ blower (all recordings, no synthesis). It is meant to be pitch-shifted with speed through `AudioBufferSourceNode.playbackRate` (which also changes the loop length, 1.995 s / rate).
- **Always set the loop points explicitly** (`loopStart = 0`, `loopEnd = manifest.trailHum.loopEnd`). The AAC file carries encoder padding (it decodes about 10 ms longer), so without `loopEnd` the `.m4a` would click at the seam. The Ogg and WAV are exactly 1.995 s.
- Rate range: **0.8 to 1.6**. Map the cycle speed ratio `v / vBase` with a soft curve, `rate = clamp(Math.pow(v / vBase, 0.5), 0.8, 1.6)`, and glide it with `src.playbackRate.setTargetAtTime(rate, ctx.currentTime, 0.15)` instead of jumping.
- Musical option: quantise to F-major steps so two hums never clash. Rates: F 1.000, G 1.122, A 1.260, Bb 1.335, C 1.498, D 1.682, E 1.888, F 2.000. Rate 1.5 gives C4, 2.0 gives F4. Above ~1.7 the hum starts to sound thin/whiny; do not go over 2.0.
- Two players: player 1 base rate 1.0 (F3), player 2 base rate 1.26 (A3), so the two hums form a major third rather than a beating unison. Give each player their own `GainNode` -> `loopBus`; gain hint 0.4 each (0.3 each when both hums are audible together on a phone).
- Start with a 150 ms fade-in and a 250 ms fade-out (`gain.linearRampToValueAtTime`) when a cycle spawns or crashes; stop the hum on `crash` before the `crash` one-shot plays.
- `src.start(0, Math.random() * loopEnd)` gives each player a different phase.

## Wiring examples
```js
play('sideCardPlay');                                   // side card down
[3, 2, 1].forEach((s, i) => setTimeout(() => play('turnTick'), (10 - s) * 1000));   // last 3 s of the 10 s clock, cancel when the turn ends
play(isMatchPoint ? 'matchWin' : 'setWin');             // not both
play(move.captured ? 'capture' : move.crowned ? 'kingCrown' : 'pieceMove'); if (move.check) setTimeout(() => play('check'), 80);
const hum = startHum(playerIndex);  // BufferSource loop at rate 1.0 / 1.26, loopEnd from the manifest
hum.stop(); play('crash'); setTimeout(() => play('roundWin'), 350);
```

## Known limits (read before shipping)
- All sounds were checked by measurement (loudness, true peak, spectrum, loop seam), not by ear. Callum should audition `previews/pd_lounge_v03_preview.mp4` before they go live.
- `twentyHit`, `setWin`, `matchWin`, `roundWin`, `wordSolved` and `fourWin` are all rising F-major figures on piano/harp/marimba; they are distinguishable by instrument and contour but belong to the same family as `bjWin`/`levelUp` by design.
- `crash`, `sitDown`, `bust` and `discDrop` keep a low thump that small phone speakers will barely reproduce; they still read through their mid-range body.
