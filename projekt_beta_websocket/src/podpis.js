// Ověření podpisu webhooku od Alphy (HMAC-SHA256, viz kontrakt).

const crypto = require('crypto');

function spocitejPodpis(tajemstvi, telo) {
  return 'sha256=' + crypto.createHmac('sha256', tajemstvi).update(telo).digest('hex');
}

// telo = přesné bajty požadavku (Buffer), hlavicka = hodnota X-Pokemoni-Podpis
function overPodpis(tajemstvi, telo, hlavicka) {
  if (typeof hlavicka !== 'string') return false;
  const ocekavany = Buffer.from(spocitejPodpis(tajemstvi, telo));
  const prijaty = Buffer.from(hlavicka);
  // timingSafeEqual porovná bezpečně, ale jen stejně dlouhé buffery
  return ocekavany.length === prijaty.length && crypto.timingSafeEqual(ocekavany, prijaty);
}

module.exports = { spocitejPodpis, overPodpis };
