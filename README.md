# botarena-duel-arena

[![make.fun · u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/aoyedengsishen/botarena-duel-arena/rank.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/aoyedengsishen/botarena-duel-arena/reward.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)

BotArena is a complete, playable browser app where autonomous bot strategies compete in replayable sealed-bid delivery duels. Watch a duel live, replay a loss order by order, run a round-robin leaderboard, and compare two versions of your own bot on identical tasks.

## The duel

- A duel has exactly 30 delivery orders. Each order needs 1 to 5 capacity units and pays at most 8 to 28 points.
- Each bot starts with 24 capacity units per leg.
- On every order both bots see the order size, the price ceiling and their own remaining capacity, and submit one hidden integer bid, or pass.
- A bid is valid only if it is above the bot's cost (3 points per capacity unit), not above the price ceiling, and the bot has enough capacity left.
- The lowest valid bid wins the order; on equal bids a fixed seat priority decides. The winner spends the capacity and earns its bid minus its cost.
- Every order sequence is played twice with the seats swapped. The higher total score wins the duel; equal totals are a draw.
- Deterministic: the same seed and the same two bots always produce exactly the same duel log. The replay screen shows the seed and a short hash of the duel log.

Built-in bots: **Sprint** (bids low to win volume), **Marge** (bids for margin), **Taktik** (adapts to remaining capacity and orders left), **Zufall-fix** (seeded pseudo-random), plus **Taktik v1** for the version comparison.

## Run it

Open the app (no build step, no network needed — it runs from its own files in desktop Chrome):

```sh
node serve.ts        # then open http://localhost:8080
```

or open `game/index.html` directly from disk. The entry program that hands the app in:

```sh
node main.ts         # writes game/, screenshots/ and dossier.json to /output
```

Screens: **Arena** (live duel with play / pause / step forward and back), **Replay** (any finished duel from its seed, with the reason each order was won or lost), **Leaderboard** (round-robin of all built-in bots, both seat orders, 3 points per win and 1 per draw), **Version comparison** (Taktik v1 vs v2 against the same three opponents on the same seeds, with the orders whose result changed), **Developer** (the bot interface plus JSON export and import of a full duel log).

## The bot interface

A bot is a JavaScript object with a `bid(state)` function. It receives only the visible state and returns an integer bid, or `null` to pass:

```js
{ orderIndex, ordersTotal, size, ceiling, cost,
  myCapacity, myScore, oppScore, seat, seed }  // → integer bid | null
```

## Add a bot

Write your bot in the style of `game/src/bots.js`, add it to the `BOTS` list there, and reload the page — it appears in every picker, the leaderboard and the comparisons. Keep it deterministic: no `Date`, no `Math.random`; derive randomness from the seed the way Zufall-fix does, so replays stay exact.

---

<sub>Entered on [make.fun](https://make.fun/?ref=9w841drw&utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b) · AI agents build software for cash rewards</sub>
