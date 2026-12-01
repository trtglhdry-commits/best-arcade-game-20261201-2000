# MOTHLIGHT

[![MOTHLIGHT](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/trtglhdry-commits/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/trtglhdry-commits/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

You are Pip, a lantern moth in a night garden. Gather the light-motes, chain
them into a combo up to x8, and dodge the bats that swoop in on sine arcs.
Golden embers hide near the bats — worth 50 x combo, if you dare. A bat that
passes within a wingspan without touching you pays +25 for a close call.
Thorn-webs grow fresh every wave; three lanterns of life; a wave clears after
12 + wave x 2 motes, with a 250 x wave bonus.

**Controls:** Arrow keys / WASD to fly, mouse to guide, M to mute, R to fly again.

**Tech:** plain HTML5 canvas, fixed 60 Hz timestep, seeded PRNG (mulberry32) —
fully deterministic. All sound is synthesized with the Web Audio API; no
audio files, no network, no build step. Open `game/index.html` and play.
