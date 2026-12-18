// Ember & Tide — a three-lane card duel against the Warden. The Warden
// telegraphs one intent card per lane; you answer with counters, same-suit
// Resonance pairs and ability combos, then the lanes clash left to right.
// First duelist to drop the other from 30 life to 0 takes the table.
import { buildDeck, makeCard, seededRng, shuffle } from "./cards.js";
import { MAX_HP, MAX_PER_LANE, applyDamage, energyForTurn, resolveLane } from "./rules.js";
import { adaptSoftLane, planIntents } from "./opponent.js";
import { clashLane, confetti, floater, hideOverlay, render, showOverlay } from "./view.js";
import { sounds } from "./audio.js";

const params = new URLSearchParams(location.search);
const rng = seededRng(Number(params.get("seed")) || Math.floor(Math.random() * 1e9));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const state = {
  turn: 1, title: true, over: false, resolving: false,
  player: { hp: MAX_HP, shield: 0 },
  foe: { hp: MAX_HP, shield: 0 },
  deck: [], discard: [], hand: [],
  lanes: [[], [], []], intents: [null, null, null], verdicts: ["", "", ""],
  energy: 3, energyCap: 3, surgeNext: 0, selected: null,
  foeHand: 5, foeDeck: 19, softLane: 1, log: [],
};

function drawCards(count) {
  for (let i = 0; i < count && state.hand.length < 7; i += 1) {
    if (state.deck.length === 0) {
      state.deck = shuffle(state.discard.splice(0), rng);
      if (state.deck.length === 0) return;
      state.log.push("Discard reshuffled into the deck.");
    }
    state.hand.push(state.deck.pop());
  }
}

function startTurn() {
  state.lanes = [[], [], []];
  state.verdicts = ["", "", ""];
  state.selected = null;
  state.energyCap = energyForTurn(state.turn) + state.surgeNext;
  state.surgeNext = 0;
  state.energy = state.energyCap;
  state.intents = planIntents(state, rng);
  state.foeHand = Math.min(7, 4 + Math.ceil(state.turn / 2));
  state.foeDeck = Math.max(0, 24 - state.turn * 3);
  if (state.turn > 1) drawCards(2);
  state.log.push(`Turn ${state.turn}: the Warden shows its intents. Counter them!`);
  draw();
}

function newDuel() {
  state.turn = 1;
  state.over = false;
  state.title = false;
  state.player = { hp: MAX_HP, shield: 0 };
  state.foe = { hp: MAX_HP, shield: 0 };
  state.deck = buildDeck(rng);
  state.discard = [];
  state.hand = [];
  state.surgeNext = 0;
  state.softLane = Math.floor(rng() * 3);
  state.log = [];
  drawCards(5);
  hideOverlay();
  startTurn();
}

function onCard(uid) {
  if (state.over || state.resolving || state.title) return;
  const card = state.hand.find((c) => c.uid === uid);
  if (!card) return;
  if (card.cost > state.energy) {
    state.log.push(`${card.name} costs ${card.cost} — not enough energy.`);
    draw();
    return;
  }
  state.selected = state.selected === uid ? null : uid;
  sounds.pick();
  draw();
}

function onLane(index) {
  if (state.over || state.resolving || state.title || state.selected === null) return;
  const at = state.hand.findIndex((c) => c.uid === state.selected);
  if (at < 0 || state.lanes[index].length >= MAX_PER_LANE) return;
  const [card] = state.hand.splice(at, 1);
  state.energy -= card.cost;
  state.lanes[index].push(card);
  state.selected = null;
  state.log.push(`${card.name} takes the ${["Ember", "Tide", "Thorn"][index]} lane.`);
  sounds.play();
  draw();
}

async function endTurn() {
  if (state.over || state.resolving || state.title) return;
  state.resolving = true;
  state.selected = null;
  draw();
  const results = state.lanes.map((lane, i) => resolveLane(lane, state.intents[i]));
  for (let i = 0; i < 3; i += 1) {
    const result = results[i];
    clashLane(i);
    sounds.clash();
    await sleep(520);
    state.verdicts[i] = result.verdict;
    if (result.damageToFoe > 0) {
      const dealt = applyDamage(state.foe, result.damageToFoe, result.pierce);
      floater(`-${dealt}`, 30 + i * 22, 16, "#ff9db4");
      state.log.push(`${result.verdict}: Warden takes ${dealt}.`);
    }
    if (result.damageToPlayer > 0) {
      const taken = applyDamage(state.player, result.damageToPlayer);
      floater(`-${taken}`, 30 + i * 22, 68, "#ffb066");
      sounds.hurt();
      state.log.push(`${result.verdict}: you take ${taken}.`);
    }
    if (result.guard > 0) state.player.shield += result.guard;
    if (result.mend > 0) {
      state.player.hp = Math.min(MAX_HP, state.player.hp + result.mend);
      floater(`+${result.mend} ♥`, 16, 66, "#9df0c2");
      sounds.heal();
    }
    if (result.draw > 0) drawCards(result.draw);
    if (result.surge > 0) state.surgeNext += result.surge;
    draw();
    await sleep(430);
    if (state.foe.hp <= 0 || state.player.hp <= 0) break;
  }
  state.lanes.flat().forEach((card) => state.discard.push(card));
  adaptSoftLane(state, results);
  state.resolving = false;
  if (state.foe.hp <= 0) return finish(true);
  if (state.player.hp <= 0) return finish(false);
  state.turn += 1;
  startTurn();
}

function finish(won) {
  state.over = true;
  draw();
  if (won) { sounds.win(); confetti(); } else sounds.lose();
  showOverlay({
    title: won ? "🏆 Victory!" : "💀 Defeat",
    text: won
      ? `The Warden's table is yours — won on turn ${state.turn} with <b>${state.player.hp} ♥</b> to spare.`
      : `The Warden keeps the table on turn ${state.turn}. Read the intents, counter the suit, pair for Resonance.`,
    rules: won ? "Ember ◆ · Tide ● · Thorn ▲ · Star ★ — every suit told its story." : "",
    button: "Duel Again",
    fan: ["phoenix-herald", "deep-leviathan", "elder-treant", "dawn-titan"].map(makeCard),
  });
}

function showTitle() {
  state.title = true;
  draw();
  showOverlay({
    title: "Ember & Tide",
    text: "A three-lane card duel. The Warden shows its <b>intent</b> in every lane — "
      + "counter the suit, pair for <b>Resonance</b>, and drop it from <b>30 ♥</b> to 0.",
    rules: "<span class='suit-ember'>◆ Ember</span> beats <span class='suit-thorn'>▲ Thorn</span> beats "
      + "<span class='suit-tide'>● Tide</span> beats <span class='suit-ember'>◆ Ember</span> · "
      + "<span class='suit-star'>★ Star</span> is wild<br>"
      + "Counter a suit for <b>+2</b> · two of a suit in a lane: <b>Resonance +3</b> · "
      + "win a lane, the excess hits the Warden",
    button: "Start Duel",
    fan: ["cinder-fox", "wave-rider", "moss-knight", "moon-oracle"].map(makeCard),
  });
}

function draw() {
  render(state, { onCard, onLane });
}

// Screenshot staging: ?shot=battle|title|win|loss deals a fixed, honest
// mid-duel table through the same state the game itself plays with.
function stageShot(kind) {
  state.deck = buildDeck(rng);
  state.hand = ["cinder-fox", "wave-rider", "moss-knight", "lantern-imp", "moon-oracle"].map(makeCard);
  state.turn = 4;
  state.player = { hp: 22, shield: 4 };
  state.foe = { hp: 17, shield: 3 };
  state.energyCap = 5;
  state.energy = 2;
  state.intents = ["elder-treant", "magma-ram", "deep-leviathan"].map(makeCard);
  state.lanes = [
    [makeCard("ash-archer")],
    [makeCard("mist-eel"), makeCard("coral-guard")],
    [],
  ];
  state.verdicts = ["Counter +2 — Ember burns Thorn", "Resonance +3 — Tide pair", ""];
  state.log = ["Turn 4: the Warden shows its intents. Counter them!"];
  state.title = false;
  if (kind === "title") { showTitle(); return; }
  if (kind === "win") { state.foe.hp = 0; state.player.hp = 14; finish(true); return; }
  if (kind === "loss") { state.player.hp = 0; state.foe.hp = 9; finish(false); return; }
  draw();
}

document.getElementById("end-turn").addEventListener("click", endTurn);
document.getElementById("overlay-button").addEventListener("click", newDuel);
document.addEventListener("keydown", (event) => {
  if (state.title || state.over) {
    if (event.key === "Enter" || event.key === " ") newDuel();
    return;
  }
  const digit = Number(event.key);
  if (digit >= 1 && digit <= state.hand.length) onCard(state.hand[digit - 1].uid);
  const lane = "qwe".indexOf(event.key.toLowerCase());
  if (lane >= 0) onLane(lane);
  if (event.key === "Enter" || event.key === " ") { event.preventDefault(); endTurn(); }
  if (event.key === "Escape") { state.selected = null; draw(); }
});

const shot = params.get("shot");
if (shot) stageShot(shot);
else {
  state.deck = buildDeck(rng);
  state.hand = ["cinder-fox", "wave-rider", "moss-knight", "lantern-imp", "moon-oracle"].map(makeCard);
  state.intents = planIntents(state, rng);
  showTitle();
}
