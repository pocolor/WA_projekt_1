// Spuštění: npm test
const test = require('node:test');
const assert = require('node:assert');
const hlaseni = require('../src/hlaseni');
const webhooky = require('../src/webhooky');

test('vzdálenost Václavák → Pražský hrad je zhruba 2,3 km', () => {
  const km = hlaseni.vzdalenostKm(50.0815, 14.428, 50.0903, 14.4005);
  assert.ok(km > 2.0 && km < 2.5, 'vyšlo ' + km);
});

test('kontrola vstupu odmítne špatná data', () => {
  assert.ok(hlaseni.zkontrolujVstup({ lat: 'abc', lng: 14, popis: 'pokémon' }));
  assert.ok(hlaseni.zkontrolujVstup({ lat: 50, lng: 200, popis: 'pokémon' }));
  assert.ok(hlaseni.zkontrolujVstup({ lat: 50, lng: 14, popis: 'x' }));
  assert.strictEqual(hlaseni.zkontrolujVstup({ lat: 50, lng: 14, popis: 'pokémon' }), null);
});

test('deduplikace: stejný popis blízko a nedávno = duplicita, jinak nový pokémon', () => {
  const prvni = hlaseni.pridej({ lat: 50.1, lng: 14.5, popis: 'první pokémon' });
  assert.strictEqual(hlaseni.najdiDuplicitu(50.1003, 14.5, ' První pokémon')?.id, prvni.id); // ~33 m
  assert.strictEqual(hlaseni.najdiDuplicitu(50.1003, 14.5, 'druhý pokémon'), undefined); // jiný na stejném místě
  assert.strictEqual(hlaseni.najdiDuplicitu(50.11, 14.5, 'první pokémon'), undefined); // ~1,1 km
  const zaDveHodiny = Date.now() + 2 * 60 * 60 * 1000;
  assert.strictEqual(hlaseni.najdiDuplicitu(50.1, 14.5, 'první pokémon', zaDveHodiny), undefined);
});

test('podpis HMAC je pro stejná data stejný a pro jiné tajemství jiný', () => {
  const a = webhooky.podepis('tajemstvi-1', '{"x":1}');
  assert.match(a, /^sha256=[0-9a-f]{64}$/);
  assert.strictEqual(a, webhooky.podepis('tajemstvi-1', '{"x":1}'));
  assert.notStrictEqual(a, webhooky.podepis('tajemstvi-2', '{"x":1}'));
});

test('odběratel: kontrola vstupu a žádné dvojité přidání', () => {
  assert.ok(webhooky.zkontrolujOdberatele({ url: 'ftp://x', tajemstvi: '12345678' }));
  assert.ok(webhooky.zkontrolujOdberatele({ url: 'http://x', tajemstvi: 'kratke' }));
  const a = webhooky.pridejOdberatele('http://localhost:9/hook', '12345678');
  const b = webhooky.pridejOdberatele('http://localhost:9/hook', 'jine-tajemstvi');
  assert.strictEqual(a.novy, true);
  assert.strictEqual(b.novy, false);
  assert.strictEqual(a.odberatel.id, b.odberatel.id);
  assert.ok(webhooky.odeberOdberatele(a.odberatel.id));
});
