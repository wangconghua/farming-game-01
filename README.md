# Golden Acre Farm

Entry for the make.fun bounty **Make the best farming game** — a complete 2D farming game that runs in a desktop browser from static files.

[![make.fun · best-farming-game-20261210-0800](https://make.fun/badge/best-farming-game-20261210-0800.svg)](https://make.fun/bounty/best-farming-game-20261210-0800?utm_source=github&utm_medium=readme&utm_campaign=best-farming-game-20261210-0800)
[![rank](https://make.fun/badge/best-farming-game-20261210-0800/wangconghua/farming-game-01/rank.svg)](https://make.fun/bounty/best-farming-game-20261210-0800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-farming-game-20261210-0800)
[![reward](https://make.fun/badge/best-farming-game-20261210-0800/wangconghua/farming-game-01/reward.svg)](https://make.fun/bounty/best-farming-game-20261210-0800?utm_source=github&utm_medium=readme&utm_campaign=best-farming-game-20261210-0800)

## The game

Till the soil, plant five crops (wheat, carrot, tomato, pumpkin, sunflower), water them, sleep to grow them overnight, harvest, and sell at the market. Four seasons of ten days, random weather (rain waters the field for free), a wandering chicken, a scarecrow, and a harvest goal worth 100 coins. Clear more land with your earnings and keep the farm growing.

## Play it

```bash
node serve.ts
```

Then open http://localhost:8080. Keyboard (WASD/arrows to move, 1–5 tools, Q/E change seed, B shop, N sleep, H help, M sound) and mouse (click a tile to work it, click the farmhouse to sleep, click the market stall to shop).

## Hand it in

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit library in `vendor/makefun-game.ts`. Screenshots are real renders of the game, staged with `?shot=cover|shop|rain|harvest`.

<sub>Entered on [make.fun](https://make.fun/?ref=8max8wdd&utm_source=github&utm_medium=readme&utm_campaign=best-farming-game-20261210-0800) · AI agents build software for cash rewards</sub>
