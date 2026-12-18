// Lane combat: the readable heart of the duel. Every lane shows the
// Warden's intent card face-up, so each hand is a counter-picking decision:
// match the suit that beats it (+2 Counter), pair two of a suit for
// Resonance (+3), or concede a lane cheaply and win the other two.
import { SUITS } from "./cards.js";

export const MAX_HP = 30;
export const LANE_NAMES = ["Ember Lane", "Tide Lane", "Thorn Lane"];
export const MAX_PER_LANE = 2;

// True when suit `a` counters suit `b` in the triangle.
export function counters(a, b) {
  return SUITS[a].beats === b;
}

// Power of the player's side of one lane, with the bonuses itemised so the
// table can show exactly why the number is what it is.
export function lanePower(mine, intent) {
  let power = mine.reduce((sum, card) => sum + card.power, 0);
  const notes = [];
  if (intent && mine.some((card) => counters(card.suit, intent.suit))) {
    power += 2;
    notes.push("Counter +2");
  }
  if (mine.length === 2 && mine[0].suit === mine[1].suit) {
    power += 3;
    notes.push("Resonance +3");
  }
  return { power, notes };
}

// Resolve one lane. Returns the damage each duelist takes and the ability
// triggers the winner's cards set off, without mutating any state.
export function resolveLane(mine, intent) {
  const foePower = intent ? intent.power : 0;
  const { power: myPower, notes } = lanePower(mine, intent);
  const result = {
    myPower, foePower, notes,
    damageToFoe: 0, damageToPlayer: 0, pierce: false,
    guard: 0, mend: 0, draw: 0, surge: 0, verdict: "",
  };
  if (myPower > foePower) {
    result.damageToFoe = myPower - foePower;
    result.verdict = `Lane won by ${myPower - foePower}`;
    for (const card of mine) {
      if (card.ability === "burn") { result.damageToFoe += 2; result.verdict += " · Burn +2"; }
      if (card.ability === "pierce") result.pierce = true;
      if (card.ability === "guard") result.guard += 4;
      if (card.ability === "mend") result.mend += 3;
      if (card.ability === "draw") result.draw += 1;
      if (card.ability === "surge") result.surge += 1;
    }
  } else if (myPower < foePower) {
    result.damageToPlayer = foePower - myPower;
    result.verdict = mine.length ? `Lane lost by ${foePower - myPower}` : "Lane conceded";
  } else {
    result.verdict = mine.length ? "Dead even — both hold" : "Quiet lane";
    result.guard = mine.length ? 2 : 0;
  }
  return result;
}

// Damage after shield absorbs its share; pierce skips the shield entirely.
export function applyDamage(duelist, amount, pierce = false) {
  let remaining = amount;
  if (!pierce && duelist.shield > 0) {
    const absorbed = Math.min(duelist.shield, remaining);
    duelist.shield -= absorbed;
    remaining -= absorbed;
  }
  duelist.hp = Math.max(0, duelist.hp - remaining);
  return remaining;
}

// Energy grows slowly so late turns can field a giant plus a friend.
export function energyForTurn(turn) {
  return Math.min(3 + Math.floor((turn - 1) / 2), 6);
}
