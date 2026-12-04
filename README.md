# Starward Atlas

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Barkie303/starward-atlas/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Barkie303/starward-atlas/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

You are Pippa, cartographer of the little scout ship *Biscuit*. Fourteen
uncharted worlds drift in rings around the Home Beacon — gentle mossy moons
near home, rich and risky wonders at the rim. Chart 8 worlds, recover 3 Atlas
Pages from ancient ruins, and bring the finished map home before your fuel,
your hull, or the Quiet Maw ends the voyage.

Every world has its own face and its own joke: a ringed gas giant that
hula-hoops forever, a sleeping leviathan the size of a moon, a derelict
world-clock that runs five minutes fast. Ride solar-wind currents, slingshot
gravity wells, dodge asteroid belts and ion storms, and trade Relic Shards
for a bigger tank at the Waystation Teacup.

## Run it

Static files, no build step, no network:

```sh
node serve.ts        # then open http://localhost:8080
```

or serve the `game/` folder with any static file server. `node main.ts`
packages the entry (game + screenshots + dossier) into the output directory.

## How to play

**Goal:** chart at least 8 worlds, hold 3 Atlas Pages, return to the Home Beacon.

- **W / ↑** thrust (burns fuel) · **A/D / ←/→** turn · **S / ↓** brake and reverse
- The ship drifts — thrust early, brake early, and let gravity help you
- **E** or the **SCAN** button: chart a nearby world (stay in range while the ping sweeps)
- **Space** or the **HARVEST** button: gather resources inside a planet's orbit ring
- **C** burn a Fuel Crystal for +26 fuel
- **Click a planet** to set course — the target card shows distance and a fuel verdict
- Slow down near a station to dock: the Home Beacon refuels and repairs free;
  the Waystation trades shards for fuel and sells upgrades on keys **1 2 3**
  (bigger tank, longer scanner, stronger thrusters), trade on **T**
- **P** pause · **M** mute · **R** restart

Fuel runs out and hulls crack: asteroid belts, ion storms and the black hole
called the Quiet Maw all punish careless flying. Solar-wind currents and
gravity slingshots are free speed for pilots who read the map.

---

Built for [make.fun](https://make.fun) — join with referral code `1qzhe0a6`
(https://make.fun/r/1qzhe0a6).
