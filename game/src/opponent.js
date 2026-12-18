// The Warden: an opponent whose choices you can read and counter. It plays
// one intent card face-up per lane, telegraphing suit and power a full turn
// ahead. Its pressure grows each turn, and it reacts to the last duel state:
// hurt, it guards; ahead, it presses the lane you keep conceding.
import { CARD_POOL, makeCard } from "./cards.js";

const PRESSURE = CARD_POOL.filter((card) => card.power >= 3);
const GIANTS = CARD_POOL.filter((card) => card.power >= 8);

// Pick one intent card whose power fits this turn's budget for the lane.
function intentFor(budget, rng, allowGiant) {
  const pool = allowGiant ? [...PRESSURE, ...GIANTS] : PRESSURE;
  const fitting = pool.filter((card) => Math.abs(card.power - budget) <= 2);
  const choice = fitting[Math.floor(rng() * fitting.length)] || PRESSURE[0];
  return makeCard(choice.id);
}

// The Warden's three telegraphed intents for a turn.
export function planIntents(state, rng) {
  const base = 3 + Math.floor(state.turn * 0.85);
  const intents = [0, 1, 2].map((lane) => {
    // One lane is always the soft lane: a readable place to win cheaply.
    const budget = lane === state.softLane ? Math.max(2, base - 3) : base + Math.floor(rng() * 3) - 1;
    return intentFor(budget, rng, state.turn >= 4);
  });
  // Hurt Wardens brace: a guard card joins the strongest lane's intent row
  // as shield instead of a fourth attacker.
  if (state.foe.hp <= 12) state.foe.shield += 3;
  return intents;
}

// After each resolution the Warden shifts its soft lane away from wherever
// the player just won biggest, so the same counter never farms forever.
export function adaptSoftLane(state, laneResults) {
  let biggestWin = -1;
  let lane = state.softLane;
  laneResults.forEach((result, index) => {
    if (result.damageToFoe > biggestWin) { biggestWin = result.damageToFoe; lane = index; }
  });
  state.softLane = (lane + 1) % 3;
}
