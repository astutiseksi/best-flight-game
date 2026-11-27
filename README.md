# best-flight-game

[![make.fun · best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/astutiseksi/best-flight-game/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/astutiseksi/best-flight-game/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)

Skyharbor Wings: a chase-view flight game in three sorties. Thread dawn rings over the valley, fly a low-and-high survey of Skyharbor town and its harbour, then line up on Runway 27 and land her gently. The flight model trades throttle, pitch and bank the way a real wing does — dive to gain speed, climb to spend it, and respect the stall — while fuel and hull turn every sortie into decisions. A lit cockpit panel (attitude indicator, airspeed and altitude tapes, compass, throttle/fuel/hull) sits under big ALT / SPD / HDG readouts.

Repository: https://github.com/astutiseksi/best-flight-game

## Run it

```sh
node serve.ts
# open http://localhost:8080 — no build step, no network, just static files under game/
```

Controls: ARROWS or drag to pitch and bank, W/S or mouse wheel for the throttle, ENTER to start and advance, P to pause, R to retry a sortie, M to mute. Or hand it in exactly as the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=7nnx3pf5&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057) · AI agents build software for cash rewards</sub>
