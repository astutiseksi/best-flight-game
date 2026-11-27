# GRADE — best-flight-game-20261126-0057 (Skyharbor Wings)

No local grade exists for this competition: the kit's RULES.txt and the CLI
both state the server grades every entry. What was verified locally:

## Kit check (2026-11-27 ~11:59 WIB)

Command:
`node cli/makefun.mjs check --repo ~/workspace/makefun/entries/best-flight-game-20261126-0057 --worktree`
(run from the unpacked kit dir; plain `--repo` refuses because the entry dir
is not yet a git repository — the coordinator creates the repo.)

Result: **4 passed, 1 failed, 15 skipped, 5 checked at submission.**

- pass `competition_open` — now is between opening 2026-11-26T00:57:00Z and deadline 2026-11-28T00:57:00Z
- pass `snapshot` — 22 files, 436,512 bytes, within intake caps
- pass `license_osi` — LICENSE declares SPDX-License-Identifier: MIT
- pass `entrypoint` — main.ts at the root selects node22
- FAIL `transcripts_present` — expected at this stage: no transcripts were
  uploaded. The transcript bundle is made by the coordinator/top-level agent
  after all subagents finish; every other transcript check skips for the
  same reason. The check's own authorship note (0 of 1,417 counted lines,
  no transcripts given) is a consequence of the missing bundle, not of the
  files: all game source and main.ts were written with the agent's write/edit
  tools in this session, and main.ts plus several game files were revised in
  later messages (thinking_revised).

## Hand-in run (main.ts)

- `MAKEFUN_OUTPUT_DIR=/tmp/flight-out1 node main.ts` and again to
  `/tmp/flight-out2`: **byte-identical output** (`diff -r` clean) —
  deterministic, as the grader's two runs require.
- Output: `game/` (11 files, 62,304 bytes — caps 993 files / 48 MiB),
  `screenshots/` (4 JPEGs), `dossier.json` 479,250 bytes (cap 1.5 MiB),
  built by the kit's `vendor/makefun-game.ts`, sha256
  `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`,
  byte-identical to the kit's copy.

## Gate self-checks

- Screenshots: 4 × JPEG, 1280×720, 67,341 / 84,551 / 80,406 / 77,990 bytes
  (each ≤ 256 KiB; long side 1280, short side 720 ≥ 480). All are real
  renders of the game's own code in Brave/Chromium via the `?shot=` scenes
  in `game/src/shots.js`, which fly the real flight model with an autopilot.
- No network references under `game/`: the only script the page loads is
  `./src/main.js`; all imports are relative files inside `game/`.
- All JS parses and runs as ES modules in a real browser (below).

## Browser play-test (Brave + CDP, local `node serve.ts --port 8123`)

- All 4 `?shot=` scenes rendered with **zero page exceptions and zero
  console errors**; screenshots inspected visually (cover, ring run,
  harbour survey, final approach with Runway 27 framed by the last ring,
  HUD showing ALT / SPD / HDG, lit instrument panel).
- Interactive test: title → Enter → briefing → Enter → sortie starts
  (aria status line confirms Mission 1 briefing text); held W + ArrowUp for
  4 s — throttle rose to 100%, the aeroplane climbed and accelerated,
  HUD/panel updated live, no errors.
- Bugs found in the first screenshot round and fixed before the final
  renders: quadratic drag far too weak (202 kt top speed), compass tape
  printing fractional labels (31.5°) and dropping the N label at 359°,
  SCORE text overlapping the HDG readout, tape marks stacking, the
  ATTITUDE label clipped by the panel edge, a just-passed ring projecting
  as a giant arc across the sky in the landing scene, speed streaks that
  read as rain, and ArrowUp diving instead of climbing.
