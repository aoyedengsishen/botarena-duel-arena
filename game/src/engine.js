// BotArena engine: deterministic sealed-bid delivery duels.
// Pure logic, no DOM, no network, no Date/Math.random: the same seed and the
// same two bots always produce exactly the same duel log.

// Seeded PRNG (mulberry32): tiny, fast and stable across engines.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const ORDERS_PER_DUEL = 30;
export const START_CAPACITY = 24;
export const COST_PER_UNIT = 3;

// One duel's order sequence, derived only from the seed.
// Each order: size 1..5 capacity units, ceiling 8..28 points.
export function makeOrders(seed) {
  const rnd = mulberry32(seed);
  const orders = [];
  for (let i = 0; i < ORDERS_PER_DUEL; i++) {
    const size = 1 + Math.floor(rnd() * 5);
    const ceiling = 8 + Math.floor(rnd() * 21);
    orders.push({ index: i + 1, size, ceiling });
  }
  return orders;
}

// A bid is valid only if strictly above cost, at or under the ceiling,
// and the bot still holds enough capacity. Anything else counts as a pass.
export function isValidBid(bid, order, capacityLeft) {
  if (bid === null || bid === undefined) return false;
  if (!Number.isInteger(bid)) return false;
  const cost = COST_PER_UNIT * order.size;
  return bid > cost && bid <= order.ceiling && capacityLeft >= order.size;
}

// Play one leg: botFirst sits in seat 0 (wins ties), botSecond in seat 1.
// Returns the per-order log plus final scores for [seat0, seat1].
export function playLeg(orders, botFirst, botSecond, seed) {
  const bots = [botFirst, botSecond];
  const capacity = [START_CAPACITY, START_CAPACITY];
  const score = [0, 0];
  const log = [];
  for (const order of orders) {
    const cost = COST_PER_UNIT * order.size;
    const raw = bots.map((bot, seat) =>
      bot.bid({
        orderIndex: order.index,
        ordersTotal: orders.length,
        size: order.size,
        ceiling: order.ceiling,
        cost,
        myCapacity: capacity[seat],
        myScore: score[seat],
        oppScore: score[1 - seat],
        seat,
        seed,
      }),
    );
    const bids = raw.map((b, seat) => (isValidBid(b, order, capacity[seat]) ? b : null));
    let winner = -1;
    if (bids[0] !== null && bids[1] !== null) winner = bids[0] <= bids[1] ? 0 : 1;
    else if (bids[0] !== null) winner = 0;
    else if (bids[1] !== null) winner = 1;
    let profit = 0;
    if (winner >= 0) {
      profit = bids[winner] - cost;
      capacity[winner] -= order.size;
      score[winner] += profit;
    }
    let reason;
    if (winner < 0) reason = 'both bots passed or bid invalid — order unfilled';
    else if (bids[0] !== null && bids[1] !== null && bids[0] === bids[1])
      reason = `tie at ${bids[0]} — seat priority gives the order to seat ${winner + 1}`;
    else if (bids[1 - winner] === null)
      reason = `only seat ${winner + 1} placed a valid bid`;
    else reason = `lowest valid bid wins: ${bids[winner]} beats ${bids[1 - winner]}`;
    log.push({
      index: order.index,
      size: order.size,
      ceiling: order.ceiling,
      cost,
      bids,
      winner,
      profit,
      capacityAfter: [...capacity],
      scoreAfter: [...score],
      reason,
    });
  }
  return { log, score, capacityLeft: capacity };
}

// A duel: the same order sequence played twice, seats swapped for leg 2.
// Totals decide: higher total wins, equal totals are a draw.
export function playDuel(seed, botA, botB) {
  const orders = makeOrders(seed);
  const leg1 = playLeg(orders, botA, botB, seed);
  const leg2 = playLeg(orders, botB, botA, seed);
  const totalA = leg1.score[0] + leg2.score[1];
  const totalB = leg1.score[1] + leg2.score[0];
  const result = totalA > totalB ? 'A' : totalB > totalA ? 'B' : 'draw';
  return { seed, botA: botA.id, botB: botB.id, orders, leg1, leg2, totalA, totalB, result };
}

// Short stable hash of a duel log (FNV-1a over its canonical JSON).
export function duelHash(duel) {
  const text = JSON.stringify({
    seed: duel.seed, a: duel.botA, b: duel.botB,
    l1: duel.leg1.log.map((e) => [e.bids, e.winner]),
    l2: duel.leg2.log.map((e) => [e.bids, e.winner]),
    t: [duel.totalA, duel.totalB],
  });
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return ('0000000' + (h >>> 0).toString(16)).slice(-8);
}
