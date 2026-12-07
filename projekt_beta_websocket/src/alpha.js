// Spojení s partnerskou aplikací (Projekt א): registrace odběru a stažení pokémonů.

const pokemoni = require('./pokemoni');

const ALPHA_URL = process.env.ALPHA_URL || 'http://localhost:3001';
const INTERVAL_MS = 30000;

let dostupna = false;

// Jedno kolo: zaregistruj se jako odběratel a stáhni všechny pokémony.
async function synchronizuj(mojeWebhookUrl, tajemstvi) {
  try {
    const registrace = await fetch(ALPHA_URL + '/api/odberatele', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: mojeWebhookUrl, tajemstvi }),
      signal: AbortSignal.timeout(5000),
    });
    if (!registrace.ok) throw new Error('registrace vrátila HTTP ' + registrace.status);

    const seznam = await fetch(ALPHA_URL + '/api/hlaseni', { signal: AbortSignal.timeout(5000) });
    if (!seznam.ok) throw new Error('seznam vrátil HTTP ' + seznam.status);
    pokemoni.nahrajSeznam(await seznam.json());

    if (!dostupna) console.log('Projekt א je dostupný, odběr webhooků je zaregistrovaný.');
    dostupna = true;
  } catch (chyba) {
    console.log('Projekt א je nedostupný (' + chyba.message + '), zkusím to za 30 s.');
    dostupna = false;
  }
}

// Spustí synchronizaci hned a pak každých 30 s. Po každém kole zavolá poZmene().
function spust(mojeWebhookUrl, tajemstvi, poZmene) {
  const kolo = async () => {
    await synchronizuj(mojeWebhookUrl, tajemstvi);
    poZmene();
  };
  kolo();
  setInterval(kolo, INTERVAL_MS);
}

function jeDostupna() {
  return dostupna;
}

module.exports = { spust, jeDostupna };
