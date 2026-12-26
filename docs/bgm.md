# BGM (M63 #34)

Policy (the owner's game BGM rules): the base is a ballad. The battle role and the story use separate tracks, switched with the scene. Songs with vocals only where no text is read.

## Playback path

Web Audio playback was added only to the browser version (the page that runs the C physics with Emscripten). The physics stays in C; JS only picks the track from the screen.
The terminal version and CSV/SVG/GIF stay silent. The Lagrange point page `lagrange.html` is a measurement page without a story, so it plays nothing.
The tracks `bgm/list.json` and `bgm/<track>.ogg` are loaded after the first interaction (not in the initial load). A track that cannot be loaded or decoded stays silent without stopping play.

## Scene → track

| Screen | Track | Level |
|---|---|---|
| Entrance, manual flight, the Hohmann demo | orbit (the base ballad) | 1 |
| While flying a hop of The Ice Run | voyage (the battle role, pulse) | 1 (0.4 while the hop is paused) |
| Flight scenes (dock, route, beacon) | story | 0.7 |
| Heavy scenes (flare, ilse, silence) | story | 0.4 |
| The Lamp Quay scene (the ending, quay) and after arriving | quay | 1 |

There is no opponent or main fight. The hops, where the ship is put onto the ring on fuel and time, take the battle role. Manual flight and the demo normally wait until pressed, so pausing does not lower them. Scenes wait until a choice is pressed (they are not time-driven). The decision is `cue()` in `web/bgm.js` (it reads only whether it is the Ice Run, the scene, its weight, pause and whether the ship has arrived).

The mute key is **N** (M is used for the Ice Run's match burn).

- Switching is a 2.5 s crossfade. Pause is 0.4x.
- **All instrumental**: every scene reads text or instruments, so no vocal tracks were made.
- Mute: ♪ (44px) in the header and the mute key. Not saved (this repository has no saving). Mute also cuts at the output (master), so a track still fading out in a crossfade goes silent at the same time (avoiding from the start a gap found in another project).

## Tracks (chosen take and gate values)

| Scene (track) | Screens | Gate | Chosen | Passed | Loop | LUFS / peak | Seam timbre | Dip / quiet window | Size |
|---|---|---|---|---|---|---|---|---|---|
| orbit | base (entrance, manual flight, the Hohmann demo) | soft | orbit-c1-s921 | 10/12 | 30.0 s | -16.0 / -1.6 dBFS | 0.32 | 0.5 s / 0.033 | 698,820 B |
| voyage | battle role (while flying the 5 hops of The Ice Run on fuel and time) | pulse 55.0 BPM (planned 110) | voyage-c2-s924 | 8/24 | 34.839 s | -16.0 / -1.7 dBFS | 1.19 | 0.0 s / 0.0 | 889,074 B |
| story | story (The Ice Run scenes; 0.4x in the heavy scenes flare, ilse, silence and while paused) | soft | story-c1-s925 | 8/12 | 20.69 s | -16.0 / -1.6 dBFS | 0.4 | 0.5 s / 0.049 | 475,914 B |
| quay | ending (the scene after arriving at Lamp Quay) | soft | quay-c0-s925 | 7/12 | 19.355 s | -16.0 / -2.9 dBFS | 0.53 | 0.0 s / 0.0 | 458,360 B |

Total 2,522,168 B (4 tracks). 33/60 passed. The values of every candidate are in `docs/bgm/gate.md`, the raw values in `docs/bgm/report.json`.

## How they were made

1. Plan: `docs/bgm/plan.json` (scene × 2 captions × 6 seeds, seeds 921 to 926. No caption or seed is shared with other works). Captions describe only the sound and never name a song, composer or work.
2. Generation: ACE-Step 1.5 turbo (MIT, 8 steps) on a Colab L4 (2 allocations: 48 takes with compute units 587.5 → 587.39 (286.7 s for one run from the terminal), and 12 more for voyage with 587.39 → 587.39 (under 0.01, 205.0 s)), driven by the owner's private tooling.
   When Colab is not available, the fallback is `scripts/bgm_gen.py` (local CPU).
3. Gate and export: `python scripts/bgm_bake.py --takes <dir>` in the music environment (needs ffmpeg).
   The gate uses the same values as the owner's other games, without loosening: soft (ballad, story, ending) uses the soft gate of the owner's mood checker, pulse (battle role) uses PULSE_GATE + tempo ±5%; all have -16 LUFS ±1.5, peak -1 dBFS, a seam timbre jump of 2x or less and a 12 dB dip of 2 s or less; pulse has a quiet-window share of 0.10 or less, and soft loops are 16 s or longer.
   The scripts/ of this repository are under Ruff ALL and mypy strict, so the original `scripts/bgm_bake.py` from another game was rewritten with the same gate (reading, writing and plotting with ffmpeg instead of soundfile or matplotlib). That the gate verdicts match the original script was confirmed in current-swimmer #34 by comparing 48 takes (the same script).

**Remaking voyage**: of the first 12 takes (c0, c1) only 2 passed the gate, and the usable candidate (voyage-c0-s925) was thin in the first 16 s or so of its 35 s loop (no percussion or low band; the gap between the 25th percentile of the 0.5 s window level, -24.3 dB, and the median, -17.9 dB, did not reach 12 dB, so it passed the dip and quiet-window gates). The battle role must sound like a battle at once, so without loosening the gate, 12 more takes of c2 and c3, asking for a beat from start to end, were added with the same seeds (the second Colab allocation). 8 of the 24 passed, and the chosen voyage-c2-s924 keeps a beat throughout (figure).
4. Origin and terms: the tracks are original audio generated with ACE-Step 1.5 (MIT, no third-party rights claimed over the output) from the local plan. No third-party audio, lyrics or melodies are used. No external generative AI or API key is used.

## Waveforms and spectra (own observations)

Each image joins 2 loops, with the seam in the middle (waveform on top, log-frequency spectrum below).

- `orbit`: fine keyboard grains continue throughout, and the chord band never breaks. The seam has a timbre jump of 0.32 with no visible step.
- `voyage`: the c2 candidate. Evenly spaced beats and a low band run from start to end with no thin section (dip 0 s, quiet window 0). Seam timbre jump 1.19 (inside the gate of 2).
- `story`: keyboard notes sound together in each phrase, with quiet between phrases (at most 0.5 s). At the end of the loop, the reverb of the high band stretches into the seam.
- `quay`: the melody band is clearly visible, with short pauses between phrases. Peak -2.9 dBFS. No step is visible at the seam (0.53).

Listening by a person is not a gate (only takes that passed the objective gate are used).

## Tests

- `node scripts/bgm-smoke.cjs` (local only, port `GW_BGM_PORT` default 22082, record `docs/bgm/smoke.json`):
- nothing fetched before the first press
- orbit plays (output -18 dBFS)
- story plays (output -18.9 dBFS)
- mute during a crossfade silences the fading track too (output -120 dBFS)
- voyage plays (output -22.7 dBFS)
- pause ducks (output -22.7 → -40.4 dBFS)
- ♪ mutes and restores (output -120 → -40.3 dBFS)
- cues: heavy scenes story 0.4x, Lamp Quay and after it quay, flight and demo orbit
- dist bytes
- dist 2,933,329 B (inside the 10 MB gate, including the 4 BGM tracks at 2,522,168 B).
- The existing `make test` (orbit, conservation laws, GIF, story, CR3BP, `story_bench --check` 8 rows identical), `node scripts/smoke.cjs` (36 items, the Ice Run twice with real keys) and `node scripts/lagrange-smoke.cjs` still pass unchanged (Chromium's shared libraries are passed through `LD_LIBRARY_PATH`).
- Playability gate (the owner's checker, main and the branch in the same window, 2026-11-27 09:13): main 7/7, branch 7/7 (② tap to progress p 2 / l 1.6 s → 2.2 / 1.7 s).
