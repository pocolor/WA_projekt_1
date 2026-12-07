// Pokémoni, které Beta zná: příjem událostí z Alphy, deduplikace a řazení podle vzdálenosti.
// Data jsou jen v paměti (po restartu se znovu stáhnou z Alphy).

const pokemoni = new Map(); // id pokémona → pokémon
const zpracovaneUdalosti = new Set(); // idUdalosti, které už jsme zpracovali

// Vzdálenost dvou bodů na Zemi v km (Haversinův vzorec).
function vzdalenostKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const naRad = (stupne) => (stupne * Math.PI) / 180;
  const dLat = naRad(lat2 - lat1);
  const dLng = naRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(naRad(lat1)) * Math.cos(naRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function jePoloha(lat, lng) {
  return typeof lat === 'number' && lat >= -90 && lat <= 90 && typeof lng === 'number' && lng >= -180 && lng <= 180;
}

// Kontrola pokémona (z webhooku i ze seznamu z Alphy). Vrátí text chyby, nebo null.
function zkontrolujPokemona(p) {
  if (!p || typeof p !== 'object') return 'Chybí objekt pokemon.';
  if (typeof p.id !== 'string') return 'pokemon.id musí být text.';
  if (!jePoloha(p.lat, p.lng)) return 'pokemon.lat a pokemon.lng musí být platné souřadnice.';
  if (typeof p.popis !== 'string') return 'pokemon.popis musí být text.';
  return null;
}

// Kontrola webhooku od Alphy podle kontraktu.
function zkontrolujUdalost(u) {
  if (!u || typeof u !== 'object') return 'Tělo musí být JSON objekt.';
  if (u.udalost !== 'pokemon.nalezen') return 'Neznámá událost, čekáme "pokemon.nalezen".';
  if (typeof u.idUdalosti !== 'string') return 'Chybí idUdalosti.';
  return zkontrolujPokemona(u.pokemon);
}

// Uloží pokémona z události. Vrátí false, když stejnou událost už známe (duplicita).
function prijmiUdalost(u) {
  if (zpracovaneUdalosti.has(u.idUdalosti)) return false;
  zpracovaneUdalosti.add(u.idUdalosti);
  const { id, lat, lng, popis, cas } = u.pokemon;
  pokemoni.set(id, { id, lat, lng, popis, cas });
  return true;
}

// Pokémoni ze seznamu z Alphy (GET /api/hlaseni). Vadné položky přeskočí.
function nahrajSeznam(seznam) {
  if (!Array.isArray(seznam)) return;
  for (const p of seznam) {
    if (zkontrolujPokemona(p) === null) pokemoni.set(p.id, { id: p.id, lat: p.lat, lng: p.lng, popis: p.popis, cas: p.cas });
  }
}

// Hlavní logika: pokémoni v okruhu kolem uživatele, seřazení od nejbližšího.
function pokemoniVOkoli(lat, lng, okruhKm) {
  return [...pokemoni.values()]
    .map((p) => ({ ...p, vzdalenostKm: Math.round(vzdalenostKm(lat, lng, p.lat, p.lng) * 100) / 100 }))
    .filter((p) => p.vzdalenostKm <= okruhKm)
    .sort((a, b) => a.vzdalenostKm - b.vzdalenostKm);
}

function pocet() {
  return pokemoni.size;
}

module.exports = { vzdalenostKm, jePoloha, zkontrolujUdalost, prijmiUdalost, nahrajSeznam, pokemoniVOkoli, pocet };
