// Built-in reference bots. A bot is an object { id, name, blurb, bid(state) }.
// bid(state) returns an integer bid or null to pass. state carries only what a
// bot may see: the order (size, ceiling, cost), its own remaining capacity and
// score, the opponent's score, the order index and the duel seed.
// Every bot here is deterministic: no Date, no Math.random.

import { mulberry32 } from './engine.js';

function clampBid(state, bid) {
  if (state.myCapacity < state.size) return null;
  if (bid <= state.cost || bid > state.ceiling) return null;
  return bid;
}

// Sprint: bids just above cost to win volume early.
export const sprint = {
  id: 'sprint', name: 'Sprint', blurb: 'Bids cost + 1 to win volume.',
  bid: (s) => clampBid(s, s.cost + 1),
};

// Marge: bids for margin — halfway between cost and ceiling, rounded up.
export const marge = {
  id: 'marge', name: 'Marge', blurb: 'Bids midway between cost and ceiling for margin.',
  bid: (s) => clampBid(s, s.cost + Math.ceil((s.ceiling - s.cost) / 2)),
};

// Taktik v2: adapts to remaining capacity versus orders left. When capacity is
// scarce relative to the orders remaining it protects margin; when capacity is
// plentiful it bids keener to convert it into points before the duel ends.
export const taktik = {
  id: 'taktik', name: 'Taktik', blurb: 'Adapts its margin to capacity left vs orders left.',
  bid(s) {
    const ordersLeft = s.ordersTotal - s.orderIndex + 1;
    const slack = s.myCapacity / Math.max(1, ordersLeft); // capacity per remaining order
    const room = s.ceiling - s.cost;
    if (room <= 0) return null;
    const share = slack >= 1.2 ? 0.25 : slack >= 0.7 ? 0.45 : 0.7;
    return clampBid(s, s.cost + Math.max(1, Math.round(room * share)));
  },
};

// Taktik v1 (older version, kept for the version-comparison screen):
// a fixed 50% margin share with no capacity awareness.
export const taktikV1 = {
  id: 'taktik-v1', name: 'Taktik v1', blurb: 'Earlier Taktik: fixed half-margin, no capacity sense.',
  bid: (s) => clampBid(s, s.cost + Math.max(1, Math.round((s.ceiling - s.cost) * 0.5))),
};

// Zufall-fix: seeded pseudo-random bid inside the valid range. Its private
// stream is re-seeded per call from (seed, orderIndex, seat), so replays and
// seat swaps stay perfectly reproducible.
export const zufall = {
  id: 'zufall', name: 'Zufall-fix', blurb: 'Seeded pseudo-random bid in the valid range.',
  bid(s) {
    if (s.myCapacity < s.size) return null;
    const room = s.ceiling - s.cost;
    if (room <= 0) return null;
    const rnd = mulberry32((s.seed ^ Math.imul(s.orderIndex, 7919) ^ Math.imul(s.seat + 1, 104729)) >>> 0);
    return s.cost + 1 + Math.floor(rnd() * room);
  },
};

export const BOTS = [sprint, marge, taktik, zufall];
export const botById = (id) => BOTS.find((b) => b.id === id) ?? null;
