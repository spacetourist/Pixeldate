# Pixeldate Games Lounge sound add-on v03: licences and sources

Checked on **2026-12-02** against the licence files shipped with each pack (copied to `licences/`). Every file is built from **recorded CC0 samples**. **No synthesis was used**: every tonal part is a real VSCO-2 CE recording (Upright Piano, harp, marimba, glock, F horn, cello), pitch-shifted by at most 12 semitones (mostly 0 to 5) with a sampler-style resample; every click, tick, slap and thud is a real Kenney or VSCO percussion/foley recording. Processing (trim, EQ, layering, loudness, limiting, crossfade loop) was done for Pixeldate.

## Source packs
| Pack | Author | Licence | URL |
|---|---|---|---|
| Casino Audio 1.1 | Kenney Vleugels (kenney.nl) | CC0 1.0 (`licences/kenney_casino-audio_License.txt`) | https://kenney.nl/assets/casino-audio |
| Interface Sounds 1.0 | Kenney Vleugels | CC0 1.0 (`licences/kenney_interface-sounds_License.txt`) | https://kenney.nl/assets/interface-sounds |
| RPG Audio | Kenney Vleugels | CC0 1.0 (`licences/kenney_rpg-audio_License.txt`) | https://kenney.nl/assets/rpg-audio |
| UI Audio (UI SFX Set) | Kenney Vleugels | CC0 1.0 (`licences/kenney_ui-audio_License.txt`) | https://kenney.nl/assets/ui-audio |
| VSCO-2 Community Edition (Upright Piano, Strings: Harp + Cello Section, Brass: F Horn, Keys: Organ blower noise, Percussion: Glock / Marimba / BellTree / Timpani / BDrum / Snare, VSCO 1 Percussion: slit drum + wood clicks, Miscellania Raw: glass break) | Versilian Studios / Sam Gossner, Ivy Audio / Simon Dalzell | CC0 1.0 (`licences/VSCO-2-CE_LICENSE.txt`) | https://github.com/sgossner/VSCO-2-CE |

No Freesound material is used in v03. Credit is not required. Suggested credits line: “Sounds: Kenney (kenney.nl), VSCO 2 CE (Versilian Studios / Ivy Audio), all CC0.”

Unmodified copies of the VSCO-2 CE samples used (plus the Kenney packs) are kept under `src/` of the workspace. The Upright Piano samples come from `/workspace/pixeldate-audio/piano/samples` through the shared `sampler.py` renderer, as in v01/v02.

## Per file
| File | Built from |
|---|---|
| `sideCardPlay_1.ogg` / `sideCardPlay_1.m4a` | Kenney Casino Audio card-place-2.ogg (HP 200 Hz / LP 4.2 kHz, -3 dB) + VSCO-2 CE Glock glock_medium_G5.wav (-17 dB) + glock_medium_C6.wav (-16 dB) |
| `sideCardPlay_2.ogg` / `sideCardPlay_2.m4a` | Kenney Casino Audio card-place-4.ogg (HP 250 Hz / LP 4.2 kHz, -3 dB) + VSCO-2 CE Glock glock_medium_C6.wav (-16 dB) + same sample -3 st (A, -17 dB) |
| `twentyHit.ogg` / `twentyHit.m4a` | VSCO-2 CE Upright Piano (F5 C6 A5 F6) + VSCO-2 CE Glock glock_medium_C7.wav (-13 dB) + Kenney Interface Sounds glass_002.ogg (-22 dB, LP 8 kHz) |
| `bust.ogg` / `bust.m4a` | VSCO 1 Percussion log_drum slitdrum0_mp_2.wav (-5 st, LP 0.9 kHz) + Kenney RPG Audio dropLeather.ogg (LP 600 Hz, -6 dB) + VSCO-2 CE Marimba_hit_Outrigger_C4_loud_01.wav (-3 st = A4, then -7 st = F4) |
| `setWin.ogg` / `setWin.m4a` | VSCO-2 CE Strings Harp KSHarp_A4_mf.wav, KSHarp_C5_mf.wav, KSHarp_F4_mf.wav (+12 st = F5) + VSCO-2 CE Upright Piano (F5, -6 dB) + VSCO-2 CE Glock glock_medium_C6.wav (-18 dB) |
| `matchWin.ogg` / `matchWin.m4a` | VSCO-2 CE Strings Harp KSHarp_F4_mf.wav (+0/+12 st) + KSHarp_A4_mf.wav (+0/+12 st) + KSHarp_C5_mf.wav + VSCO-2 CE Upright Piano (F4 C5 F5 A5, -5 dB) + VSCO-2 CE Glock glock_medium_C6.wav (-15 dB) + Kenney Interface Sounds glass_002.ogg (-22 dB, LP 8 kHz) |
| `turnTick_1.ogg` / `turnTick_1.m4a` | VSCO 1 Percussion varWood wood_click_pp_3.wav (HP 500 Hz, LP 4.5 kHz) |
| `turnTick_2.ogg` / `turnTick_2.m4a` | VSCO 1 Percussion varWood wood_click_pp_1.wav (-3 st, HP 400 Hz, LP 3.5 kHz) |
| `pieceMove_1.ogg` / `pieceMove_1.m4a` | VSCO 1 Percussion log_drum slitdrum0_mp_1.wav (+0.5 st, LP 3.2 kHz) + VSCO 1 Percussion varWood wood_click_pp_1.wav (-7 dB, HP 300 Hz / LP 3.2 kHz) |
| `pieceMove_2.ogg` / `pieceMove_2.m4a` | VSCO 1 Percussion log_drum slitdrum2_mp_1.wav (+0.0 st, LP 3.2 kHz) + VSCO 1 Percussion varWood wood_click_pp_2.wav (-7 dB, HP 300 Hz / LP 3.2 kHz) |
| `pieceMove_3.ogg` / `pieceMove_3.m4a` | VSCO 1 Percussion log_drum slitdrum1_mp_1.wav (-0.1 st, LP 3.2 kHz) + VSCO 1 Percussion varWood wood_click_pp_3.wav (-7 dB, HP 300 Hz / LP 3.2 kHz) |
| `capture_1.ogg` / `capture_1.m4a` | VSCO 1 Percussion varWood wood_click_f.wav (LP 5 kHz) + log_drum slitdrum0_mp_3.wav (+0.5 st, LP 2.5 kHz, -5 dB) + Kenney Casino Audio card-shove-2.ogg (felt slide, HP 300 Hz / LP 3.5 kHz, -8 dB, +50 ms) |
| `capture_2.ogg` / `capture_2.m4a` | VSCO 1 Percussion varWood wood_click3_loud.wav (LP 5 kHz) + log_drum slitdrum2_mp_2.wav (LP 2.5 kHz, -5 dB) + Kenney Casino Audio card-slide-7.ogg (HP 300 Hz / LP 3.5 kHz, -8 dB, +50 ms) |
| `check.ogg` / `check.m4a` | VSCO-2 CE Upright Piano (C5, G5) + VSCO-2 CE Glock glock_medium_G5.wav (-10 dB) |
| `checkmate.ogg` / `checkmate.m4a` | VSCO-2 CE Upright Piano (Bb3 D4 F4, then F3 C4 F4 A4) + VSCO-2 CE Percussion Timpani2_Hit_v4_rr1_Sum.wav (-0.6 st = F3, HP 90 Hz / LP 420 Hz, -5 dB) + VSCO-2 CE Glock glock_medium_C6.wav (-19 dB) |
| `kingCrown.ogg` / `kingCrown.m4a` | VSCO 1 Percussion varWood wood_click_mp.wav + wood_click_f2.wav (-2 st) + log_drum slitdrum0_mp_1.wav (+0.5 st) / slitdrum1_mp_1.wav (-7 dB, LP 2.5 kHz) + VSCO-2 CE Glock glock_medium_C7.wav (-13 dB) + glock_medium_C6.wav (-14 dB) + VSCO-2 CE Percussion BellTree_Stroke3_v1_Sum.wav (HP 1.2 kHz, -12 dB) + Kenney Interface Sounds glass_002.ogg (-22 dB, LP 8 kHz) |
| `drawOffer.ogg` / `drawOffer.m4a` | VSCO-2 CE Upright Piano (G4, C5) + VSCO-2 CE Marimba_hit_Outrigger_C4_loud_01.wav (-14 dB, LP 3 kHz) |
| `chatPing_1.ogg` / `chatPing_1.m4a` | Kenney Interface Sounds pluck_001.ogg (+1 st = F6, LP 6 kHz) + VSCO-2 CE Strings Harp KSHarp_F6_mf.wav (-6 dB) |
| `chatPing_2.ogg` / `chatPing_2.m4a` | Kenney Interface Sounds pluck_002.ogg (-6 st ≈ A5, LP 5.5 kHz) + VSCO-2 CE Strings Harp KSHarp_A4_mf.wav (+12 st = A5, -6 dB) |
| `sitDown.ogg` / `sitDown.m4a` | Kenney RPG Audio cloth2.ogg (LP 2.6 kHz) + creak3.ogg (HP 250 Hz / LP 3 kHz, -7 dB) + dropLeather.ogg (HP 110 Hz / LP 900 Hz, +0.26 s) + VSCO 1 Percussion log_drum slitdrum2_mp_3.wav (HP 110 Hz / LP 800 Hz, -6 dB) |
| `trailHum.ogg` / `trailHum.m4a` | VSCO-2 CE Brass F Horn sus MOHorn_sus_F2_v2_1.wav (2.5 s in, 3.2 s) + VSCO-2 CE Strings Cello Section susvib_F2_v1_1.wav (-4 dB) + VSCO-2 CE Keys Organ Rode_Blower.wav (-17 dB, HP 80 Hz / LP 1.8 kHz); LP 1.5 kHz; phase-matched equal-power crossfade loop (corr 0.366) |
| `turnBlip_1.ogg` / `turnBlip_1.m4a` | VSCO-2 CE Marimba_hit_Outrigger_C4_loud_01.wav (+5 st = F5, LP 4 kHz) + VSCO 1 Percussion varWood wood_click_pp_2.wav (-12 dB) |
| `turnBlip_2.ogg` / `turnBlip_2.m4a` | VSCO-2 CE Marimba_hit_Outrigger_C4_loud_01.wav (+12 st = C6, LP 4.5 kHz) + VSCO 1 Percussion varWood wood_click_pp_3.wav (-12 dB) |
| `crash.ogg` / `crash.m4a` | VSCO-2 CE Percussion BDrumNewhit_v3_rr1_Sum.wav (+10 st, HP 140 Hz / LP 1.1 kHz) + VSCO-2 CE Miscellania Raw Misc 1 glass_break3.wav (HP 250 Hz / LP 5.2 kHz, -6 dB) + VSCO 1 Percussion log_drum slitdrum0_ff_1.wav (-4 st, HP 110 Hz / LP 1.8 kHz, -2 dB) + VSCO-2 CE Percussion Snare2-taps_v1_rr1_Sum.wav (LP 3.5 kHz, -14 dB) |
| `roundWin.ogg` / `roundWin.m4a` | VSCO-2 CE Marimba_hit_Outrigger_C4_loud_01.wav (0, +5, +9 st = C5 F5 A5) + VSCO-2 CE Upright Piano (F5 A5, -9 dB) + VSCO-2 CE Glock glock_medium_C6.wav (-16 dB) |
| `tileType_1.ogg` / `tileType_1.m4a` | Kenney Interface Sounds tick_004.ogg (HP 250 Hz / LP 3.2 kHz) + VSCO 1 Percussion varWood wood_click_pp_1.wav (-9 dB) |
| `tileType_2.ogg` / `tileType_2.m4a` | Kenney Interface Sounds tick_002.ogg (HP 250 Hz / LP 3.8 kHz) + VSCO 1 Percussion varWood wood_click_pp_1.wav (-9 dB) |
| `tileType_3.ogg` / `tileType_3.m4a` | Kenney UI Audio click5.ogg (HP 250 Hz / LP 3.5 kHz) + VSCO 1 Percussion varWood wood_click_pp_1.wav (-9 dB) |
| `rowSubmit.ogg` / `rowSubmit.m4a` | Kenney UI Audio switch7.ogg (HP 300 Hz / LP 5 kHz, -2 dB) + VSCO-2 CE Strings Harp KSHarp_C5_mf.wav + KSHarp_F4_mf.wav (+12 st = F5) |
| `wordSolved.ogg` / `wordSolved.m4a` | VSCO-2 CE Upright Piano (F5 G5 A5 C6, F5) + VSCO-2 CE Marimba_hit_Outrigger_C4_loud_01.wav (+5 st = F5, -9 dB) + VSCO-2 CE Glock glock_medium_C7.wav (-15 dB) + Kenney Interface Sounds glass_002.ogg (-22 dB, LP 8 kHz) |
| `discDrop_1.ogg` / `discDrop_1.m4a` | Kenney Casino Audio chips-collide-1.ogg (HP 250 Hz / LP 6.5 kHz) + chip-lay-1.ogg (HP 250 Hz / LP 6.5 kHz, +0.10 s, -2 dB) + VSCO 1 Percussion log_drum slitdrum1_mp_2.wav (-5 st, HP 110 Hz / LP 1.4 kHz, -8 dB) |
| `discDrop_2.ogg` / `discDrop_2.m4a` | Kenney Casino Audio chips-collide-3.ogg (HP 250 Hz / LP 6.5 kHz) + chip-lay-2.ogg (HP 250 Hz / LP 6.5 kHz, +0.12 s, -2 dB) + VSCO 1 Percussion log_drum slitdrum3_mp_1.wav (-5 st, HP 110 Hz / LP 1.4 kHz, -8 dB) |
| `fourWin.ogg` / `fourWin.m4a` | VSCO-2 CE Brass F Horn sus MOHorn_sus_F2_v2_1.wav (1 s in, LP 2.5 kHz, -12 dB) + VSCO-2 CE Upright Piano (F4 A4 C5 F5) + VSCO-2 CE Glock glock_medium_C6.wav (-16 dB) |
