// Spuštění: npm test
const test = require('node:test');
const assert = require('node:assert');
const pokemoni = require('../src/pokemoni');
const { spocitejPodpis, overPodpis } = require('../src/podpis');

function udalost(idUdalosti, id, lat, lng) {
  return { idUdalosti, udalost: 'pokemon.nalezen', cas: new Date().toISOString(), pokemon: { id, lat, lng, popis: 'pokémon ' + id, cas: new Date().toISOString() } };
}

test('pokémoni se řadí od nejbližšího a vzdálení se odfiltrují', () => {
  pokemoni.prijmiUdalost(udalost('e1', 'daleko', 50.0903, 14.4005)); // Hrad, ~2,2 km
  pokemoni.prijmiUdalost(udalost('e2', 'blizko', 50.082, 14.428)); // ~60 m
  pokemoni.prijmiUdalost(udalost('e3', 'brno', 49.195, 16.608)); // ~185 km

  const vysledek = pokemoni.pokemoniVOkoli(50.0815, 14.428, 5);
  assert.deepStrictEqual(vysledek.map((p) => p.id), ['blizko', 'daleko']);
  assert.ok(vysledek[0].vzdalenostKm < vysledek[1].vzdalenostKm);
});

test('stejná událost přijatá dvakrát se započítá jen jednou', () => {
  const u = udalost('e-dup', 'p-dup', 50, 14);
  assert.strictEqual(pokemoni.prijmiUdalost(u), true);
  assert.strictEqual(pokemoni.prijmiUdalost(u), false);
});

test('kontrola události odmítne špatný formát', () => {
  assert.ok(pokemoni.zkontrolujUdalost({ udalost: 'neco.jineho' }));
  assert.ok(pokemoni.zkontrolujUdalost({ ...udalost('e', 'p', 50, 14), pokemon: { id: 'p', lat: 999, lng: 14, popis: 'x' } }));
  assert.strictEqual(pokemoni.zkontrolujUdalost(udalost('e', 'p', 50, 14)), null);
});

test('podpis: správný projde, upravené tělo nebo jiné tajemství ne', () => {
  const telo = Buffer.from('{"a":1}');
  const podpis = spocitejPodpis('tajemstvi-123', telo);
  assert.strictEqual(overPodpis('tajemstvi-123', telo, podpis), true);
  assert.strictEqual(overPodpis('tajemstvi-123', Buffer.from('{"a":2}'), podpis), false);
  assert.strictEqual(overPodpis('jine-tajemstvi', telo, podpis), false);
  assert.strictEqual(overPodpis('tajemstvi-123', telo, undefined), false);
});
