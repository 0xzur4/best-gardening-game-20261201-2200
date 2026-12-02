# Sunnybrook Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/0xzur4/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/0xzur4/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A complete gardening game that runs offline in a desktop browser from static files.
Twelve days, three seasons, one little garden to feed the village: plant tomato,
carrot, pumpkin and sunflower seeds in 24 beds, keep the soil wet with your
watering can, shoo aphids off the crops, and harvest ripe vegetables to sell
before Autumn ends. Earn 150 coins of harvest value to win the season. Built for
the make.fun bounty (best-gardening-game-20261201-2200); referral code qmvvr0pk.

## How to play

Serve the folder and open `game/index.html` in desktop Chrome:

```sh
node serve.ts
# open http://localhost:8080
```

- WASD / arrow keys: walk the gardener around the beds
- E (press): plant a seed, harvest a ripe crop, clear a withered plant, shoo a pest
- E (hold) or mouse held on a bed: water the crop
- 1-4: pick a seed type (tomato, carrot, pumpkin, sunflower)
- B: buy one seed of the picked type
- Click a bed to plant / harvest it; click the seed pouch to pick a seed
- P pause, R restart, M sound, Space start

Crops only grow in wet soil, so rain days are a gift and Summer is the fast
season. Aphids arrive through the season and drain a crop until it withers
if you leave them alone. The season calendar across the top of the screen
tracks all twelve days: Spring, Summer, then Autumn.

All art is drawn in code and all sound is synthesised with WebAudio. No
network requests, no external files.
