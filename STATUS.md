# STATUS — best-flight-game-20261126-0057 (Skyharbor Wings)

- Slug: `best-flight-game-20261126-0057` — "Make the best flight game", $500 total (50 paid places)
- Deadline: entries close 2026-11-28T00:57:00Z (28 Nov 07:57 WIB)
- Entrant: Dian, make.fun handle `cici-comel88`, GitHub `astutiseksi`
- Payout wallet: `8rBrw7DubMRt99DWqG2woYRkMVCfzkQupfZTRtWFHdUK` (in `.makefun/owner.json`)
- Target repo (coordinator creates it): https://github.com/astutiseksi/best-flight-game
- Status: **BUILT LOCALLY, READY TO PUSH — NOT pushed, NOT bundled, NOT submitted** (coordinator's steps)
- Built: 2026-11-27 ~11:53–12:05 WIB by this builder subagent, from the kit
  `~/workspace/makefun/kits/best-flight-game-20261126-0057-kit/best-flight-game-20261126-0057-kit/`
  (kit.json bundle sha256 `fe8924057c8c69b515045243e023057d2d21d874b17b7fa23fe6580aa75f64ba`).
  `vendor/makefun-game.ts` is the kit's own file, byte-identical (sha256
  `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`) as the
  dossier gate requires; every other file was written by the agent's own
  write/edit tools in this session — no starter or reference file was copied.

## What was built

**Skyharbor Wings**, an original chase-view flight game: the aeroplane is in
frame from behind over a recognisable valley — patchwork fields, a winding
river, Skyharbor town, a harbour basin with boats, tree/barn/tower scenery —
with a lit cockpit panel (attitude indicator, SPD and ALT tapes, compass
strip, throttle / fuel / hull bars, vertical speed, PROP/STALL/GEAR chips)
under big ALT / SPD / HDG readouts. Plain static files under `game/`, no
build step, no library, no network request; synthesised WebAudio engine hum
and chimes, no audio files.

- **Flight model** (`physics.js`): throttle buys speed, pitch trades speed
  for height, quadratic drag, bank turns the plane and costs lift, stall
  below 26 m/s with sink and a warning, fuel burn with throttle, hull damage
  from ring scrapes and crashes.
- **Mission 1 — Dawn Ring Run**: 8 rings over the valley at dawn; centre
  hits pay 500, edge passes 250 plus a hull scrape.
- **Mission 2 — Harbour Survey**: 6 survey gates high and low over the town,
  river and harbour basin.
- **Mission 3 — Final Approach**: 4 rings walk the pilot down the glide
  slope to Runway 27 (threshold markings, centreline, PAPI lights); landing
  is graded SMOOTH / FIRM / CRASHED by speed (≤74 kt), sink and alignment.
- Score = rings/gates + time-under-par bonus + leftover-fuel bonus +
  landing grade. Screens: title, briefing, pause, sortie tally, campaign
  end; best campaign score kept in localStorage.
- Controls: arrows or mouse/touch drag = stick (Up climbs), W/S or wheel =
  throttle, Enter = start/advance, P = pause, R = retry, M = mute.

## How to run

```sh
cd ~/workspace/makefun/entries/best-flight-game-20261126-0057
node serve.ts            # serves game/ at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/game, out/screenshots, out/dossier.json
```

Node 24.22.1 used here (requirement: Node 22.18+; the grader runs Node 22).

## Local check result

Kit `check --worktree`: **4 passed, 1 failed, 15 skipped, 5 at submission** —
the only failure is `transcripts_present` (the coordinator makes the
bundle). `main.ts` runs twice byte-identically. Full record in `GRADE.md`.

## Files to push (exact list, relative paths)

Text files (push as text):

1. `main.ts` (2,399 B)
2. `serve.ts` (2,412 B)
3. `README.md` (1,446 B)
4. `LICENSE` (1,106 B)
5. `GRADE.md`
6. `STATUS.md` (this file)
7. `.gitignore` (5 B)
8. `.makefun/owner.json` (58 B) — `{"wallet": "8rBrw7DubMRt99DWqG2woYRkMVCfzkQupfZTRtWFHdUK"}`
9. `shots.json` (217 B)
10. `vendor/makefun-game.ts` (56,282 B — the kit's file, unchanged)
11. `game/index.html` (850 B)
12. `game/src/config.js` (3,870 B)
13. `game/src/random.js` (866 B)
14. `game/src/input.js` (3,737 B)
15. `game/src/physics.js` (3,991 B)
16. `game/src/world.js` (7,418 B)
17. `game/src/render.js` (15,548 B)
18. `game/src/hud.js` (13,816 B)
19. `game/src/audio.js` (3,501 B)
20. `game/src/shots.js` (2,820 B)
21. `game/src/main.js` (5,887 B)

Binary files (screenshots — NOT pushable as text; they reach the entry via
the repo only if the push route supports binaries, otherwise via bundle):

22. `screenshots/1-cover.jpg` (67,341 B)
23. `screenshots/2-rings.jpg` (84,551 B)
24. `screenshots/3-harbour.jpg` (80,406 B)
25. `screenshots/4-landing.jpg` (77,990 B)

## What is missing to submit (coordinator's steps — NOT done here)

1. Create the public GitHub repo https://github.com/astutiseksi/best-flight-game
   (must be created after the competition opened, 2026-11-26T00:57:00Z) and
   push the files above.
2. Make the transcript bundle with the kit CLI, covering this builder
   session and its parents up to Dian's original prompt.
3. Submit before 2026-11-28T00:57:00Z (28 Nov 07:57 WIB).

## Honest limitations

- The screenshot autopilot flies the real rules but a human first flight is
  harder: the stall and the landing speed window (≤74 kt, sink ≤3.2 m/s)
  are unforgiving until practised. Par times were set from autopilot runs,
  not human ones.
- The harbour reads more like a lake basin than a working port at screenshot
  distance; boats and the town are small. The judge sees mostly the cover
  and thumbnails, where the rings, runway and panel carry the entry.
- Sound is WebAudio synthesis only (engine hum + chimes); there is no music.
- No mobile layout work beyond drag controls and a responsive canvas; the
  bounty is judged on desktop Chrome.
