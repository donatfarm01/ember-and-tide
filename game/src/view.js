// Rendering: builds the table from state — duelist bars, the three lanes
// with telegraphed intents, and the player's fanned hand. Pure DOM, so card
// text stays crisp and readable at thumbnail size.
import { SUITS } from "./cards.js";
import { LANE_NAMES, MAX_HP, lanePower } from "./rules.js";

const $ = (id) => document.getElementById(id);

export function cardElement(card, { small = false, intent = false } = {}) {
  const el = document.createElement(small ? "div" : "button");
  el.className = `card ${card.suit}${small ? " small" : ""}${intent ? " intent" : ""}`;
  el.dataset.uid = card.uid;
  const suit = SUITS[card.suit];
  el.innerHTML = `
    ${intent ? '<span class="intent-tag">INTENT</span>' : ""}
    <span class="cost" title="Energy cost">${card.cost}</span>
    <div class="art" aria-hidden="true">${card.art}</div>
    <div class="card-name">${card.name}</div>
    <div class="card-suit suit-${card.suit}">${suit.shape} ${suit.name}</div>
    <div class="card-text">${card.text}</div>
    <span class="power" title="Power">${card.power}</span>`;
  el.setAttribute("aria-label", `${card.name}, ${suit.name}, cost ${card.cost}, power ${card.power}. ${card.text}`);
  return el;
}

function renderDuelist(prefix, duelist) {
  $(`${prefix}-hp-fill`).style.width = `${(duelist.hp / MAX_HP) * 100}%`;
  $(`${prefix}-hp-text`).textContent = `♥ ${duelist.hp} / ${MAX_HP}`;
  $(`${prefix}-shield`).textContent = duelist.shield > 0 ? `🛡 ${duelist.shield} shield` : "";
}

export function render(state, handlers) {
  $("turn-banner").textContent = state.over
    ? "Duel over"
    : `Turn ${state.turn} · ${state.resolving ? "Lanes clash!" : "Your move"}`;
  renderDuelist("foe", state.foe);
  renderDuelist("player", state.player);
  $("foe-deck").textContent = `Warden deck ${state.foeDeck}`;
  $("foe-hand").innerHTML = "";
  for (let i = 0; i < state.foeHand; i += 1) {
    const back = document.createElement("div");
    back.className = "card-back";
    back.textContent = "◆";
    $("foe-hand").append(back);
  }

  const lanes = $("lanes");
  lanes.innerHTML = "";
  state.lanes.forEach((lane, index) => {
    const intent = state.intents[index];
    const { power, notes } = lanePower(lane, intent);
    const el = document.createElement("div");
    el.className = `lane${state.selected !== null && lane.length < 2 ? " targetable" : ""}`;
    el.dataset.lane = index;
    el.innerHTML = `
      <div class="lane-name">${LANE_NAMES[index]} · ${"QWE"[index]}</div>
      <div class="lane-foe"></div>
      <div class="lane-vs">
        <span class="power-chip power-foe">♟ ${intent ? intent.power : 0}</span>
        <span>⚔</span>
        <span class="power-chip power-mine">♞ ${power}</span>
      </div>
      <div class="lane-verdict">${state.verdicts[index] || notes.join(" · ")}</div>
      <div class="lane-mine"></div>`;
    if (intent) el.querySelector(".lane-foe").append(cardElement(intent, { small: true, intent: true }));
    const mine = el.querySelector(".lane-mine");
    if (lane.length === 0) mine.innerHTML = '<div class="lane-empty">play a card here</div>';
    lane.forEach((card) => mine.append(cardElement(card, { small: true })));
    el.addEventListener("click", () => handlers.onLane(index));
    lanes.append(el);
  });

  const energy = $("energy");
  energy.innerHTML = `<span>Energy ${state.energy}/${state.energyCap}</span>`;
  for (let i = 0; i < state.energyCap; i += 1) {
    const orb = document.createElement("span");
    orb.className = `energy-orb${i < state.energy ? "" : " spent"}`;
    energy.append(orb);
  }
  $("end-turn").disabled = state.over || state.resolving || state.title;

  const hand = $("hand");
  hand.innerHTML = "";
  state.hand.forEach((card, index) => {
    const el = cardElement(card);
    el.type = "button";
    el.style.animationDelay = `${index * 45}ms`;
    if (card.uid === state.selected) el.classList.add("selected");
    if (card.cost > state.energy) el.classList.add("unaffordable");
    const hint = document.createElement("span");
    hint.className = "key-hint";
    hint.textContent = index + 1;
    el.append(hint);
    el.addEventListener("click", () => handlers.onCard(card.uid));
    hand.append(el);
  });
  $("log").innerHTML = state.log.slice(-4).join("<br>");
}

// A rising damage/heal number over a duelist or lane.
export function floater(text, xPercent, yPercent, colour) {
  const el = document.createElement("div");
  el.className = "floater";
  el.textContent = text;
  el.style.left = `${xPercent}%`;
  el.style.top = `${yPercent}%`;
  el.style.color = colour;
  $("floaters").append(el);
  setTimeout(() => el.remove(), 1300);
}

export function clashLane(index) {
  const lane = document.querySelector(`.lane[data-lane="${index}"]`);
  if (lane) lane.classList.add("clash");
}

export function showOverlay({ title, text, rules, button, fan }) {
  $("overlay-title").textContent = title;
  $("overlay-text").innerHTML = text;
  $("overlay-rules").innerHTML = rules || "";
  $("overlay-button").textContent = button;
  const fanEl = $("overlay-fan");
  fanEl.innerHTML = "";
  (fan || []).forEach((card) => fanEl.append(cardElement(card)));
  $("overlay").hidden = false;
}

export function hideOverlay() {
  $("overlay").hidden = true;
}

export function confetti() {
  const colours = ["#ff8a3d", "#7fd4ff", "#8fe388", "#ffe27a", "#ff9db4"];
  for (let i = 0; i < 70; i += 1) {
    const bit = document.createElement("div");
    bit.className = "confetti";
    bit.style.left = `${Math.random() * 100}%`;
    bit.style.background = colours[i % colours.length];
    bit.style.animationDelay = `${Math.random() * 0.7}s`;
    $("floaters").append(bit);
    setTimeout(() => bit.remove(), 3600);
  }
}
