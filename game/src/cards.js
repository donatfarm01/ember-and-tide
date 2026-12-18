// Card catalogue: four suits told apart by colour and shape, never text alone.
// Ember (orange diamond) beats Thorn (green triangle), Thorn beats Tide
// (blue circle), Tide beats Ember. Star (gold) is wild: it counters nothing
// and is countered by nothing, but its cards bend the economy.
export const SUITS = {
  ember: { name: "Ember", shape: "◆", beats: "thorn" },
  thorn: { name: "Thorn", shape: "▲", beats: "tide" },
  tide: { name: "Tide", shape: "●", beats: "ember" },
  star: { name: "Star", shape: "★", beats: null },
};

// ability: guard = gain shield, mend = heal, draw = draw cards,
// burn = extra damage when the lane is won, surge = +1 energy next turn,
// pierce = lane damage ignores shield.
export const CARD_POOL = [
  { id: "cinder-fox", name: "Cinder Fox", suit: "ember", cost: 2, power: 5, art: "🦊", ability: null, text: "A quick flame with quicker feet." },
  { id: "ash-archer", name: "Ash Archer", suit: "ember", cost: 1, power: 3, art: "🏹", ability: "burn", text: "Burn 2: winning its lane deals +2." },
  { id: "magma-ram", name: "Magma Ram", suit: "ember", cost: 3, power: 7, art: "🐏", ability: null, text: "It does not knock. It arrives." },
  { id: "lantern-imp", name: "Lantern Imp", suit: "ember", cost: 1, power: 2, art: "🏮", ability: "draw", text: "Draw 1 when its lane resolves." },
  { id: "phoenix-herald", name: "Phoenix Herald", suit: "ember", cost: 4, power: 8, art: "🔥", ability: "surge", text: "Surge: +1 energy next turn." },
  { id: "mist-eel", name: "Mist Eel", suit: "tide", cost: 1, power: 3, art: "🌊", ability: null, text: "Gone before the splash lands." },
  { id: "coral-guard", name: "Coral Guard", suit: "tide", cost: 2, power: 4, art: "🪸", ability: "guard", text: "Guard 4: gain 4 shield." },
  { id: "wave-rider", name: "Wave Rider", suit: "tide", cost: 2, power: 5, art: "🏄", ability: null, text: "Every crest is a road home." },
  { id: "deep-leviathan", name: "Deep Leviathan", suit: "tide", cost: 4, power: 9, art: "🐋", ability: "pierce", text: "Pierce: lane damage ignores shield." },
  { id: "rain-sage", name: "Rain Sage", suit: "tide", cost: 1, power: 2, art: "☔", ability: "draw", text: "Draw 1 when its lane resolves." },
  { id: "bramble-cub", name: "Bramble Cub", suit: "thorn", cost: 1, power: 3, art: "🦔", ability: null, text: "Small, round, and entirely spikes." },
  { id: "moss-knight", name: "Moss Knight", suit: "thorn", cost: 2, power: 5, art: "🛡️", ability: "guard", text: "Guard 4: gain 4 shield." },
  { id: "vine-dancer", name: "Vine Dancer", suit: "thorn", cost: 2, power: 4, art: "🌿", ability: "mend", text: "Mend 3: heal 3 when its lane resolves." },
  { id: "elder-treant", name: "Elder Treant", suit: "thorn", cost: 4, power: 8, art: "🌳", ability: "mend", text: "Mend 3: heal 3 when its lane resolves." },
  { id: "spore-trickster", name: "Spore Trickster", suit: "thorn", cost: 1, power: 2, art: "🍄", ability: "burn", text: "Burn 2: winning its lane deals +2." },
  { id: "comet-sprite", name: "Comet Sprite", suit: "star", cost: 2, power: 4, art: "☄️", ability: "surge", text: "Surge: +1 energy next turn." },
  { id: "moon-oracle", name: "Moon Oracle", suit: "star", cost: 3, power: 6, art: "🌙", ability: "draw", text: "Draw 1 when its lane resolves." },
  { id: "dawn-titan", name: "Dawn Titan", suit: "star", cost: 5, power: 11, art: "🌅", ability: "pierce", text: "Pierce: lane damage ignores shield." },
];

const byId = new Map(CARD_POOL.map((card) => [card.id, card]));
let uidCounter = 0;

// A fresh physical copy of a catalogue card, with its own identity.
export function makeCard(id) {
  const base = byId.get(id);
  if (!base) throw new Error(`unknown card ${id}`);
  uidCounter += 1;
  return { ...base, uid: uidCounter };
}

// The 24-card duelling deck: two copies of the commons, one of each giant.
export function buildDeck(rng) {
  const recipe = [
    "cinder-fox", "cinder-fox", "ash-archer", "ash-archer", "magma-ram", "lantern-imp", "phoenix-herald",
    "mist-eel", "mist-eel", "coral-guard", "wave-rider", "wave-rider", "deep-leviathan", "rain-sage",
    "bramble-cub", "bramble-cub", "moss-knight", "vine-dancer", "elder-treant", "spore-trickster",
    "comet-sprite", "moon-oracle", "dawn-titan", "coral-guard",
  ];
  const deck = recipe.map(makeCard);
  shuffle(deck, rng);
  return deck;
}

export function shuffle(cards, rng) {
  for (let i = cards.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

// Deterministic RNG so a seed always deals the same duel (and screenshots).
export function seededRng(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
