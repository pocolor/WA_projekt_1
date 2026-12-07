// Odběratelé webhooků, podepisování zpráv (HMAC), opakované doručení a historie.

const crypto = require('crypto');

const odberatele = [];
const historie = [];
let dalsiId = 1;

const POCET_POKUSU = 3;
const TIMEOUT_MS = 5000;
// Čekání mezi pokusy: 1. → 2. pokus 2 s, 2. → 3. pokus 4 s (v testech jde zkrátit).
const PRODLEVA_MS = Number(process.env.PRODLEVA_MS || 2000);

// Podpis = HMAC-SHA256 z těla zprávy, klíčem je tajemství odběratele.
function podepis(tajemstvi, telo) {
  return 'sha256=' + crypto.createHmac('sha256', tajemstvi).update(telo).digest('hex');
}

function zkontrolujOdberatele(telo) {
  if (!telo || typeof telo !== 'object') return 'Tělo požadavku musí být JSON objekt.';
  let adresa;
  try {
    adresa = new URL(telo.url);
  } catch {
    return 'Pole url musí být platná adresa, např. http://localhost:3002/webhook/pokemoni.';
  }
  if (adresa.protocol !== 'http:' && adresa.protocol !== 'https:') return 'Adresa musí začínat http:// nebo https://.';
  if (typeof telo.tajemstvi !== 'string' || telo.tajemstvi.length < 8) {
    return 'Pole tajemstvi musí být text o délce aspoň 8 znaků.';
  }
  return null;
}

// Stejná adresa se nepřidá dvakrát, jen se přepíše tajemství.
function pridejOdberatele(url, tajemstvi) {
  const existujici = odberatele.find((o) => o.url === url);
  if (existujici) {
    existujici.tajemstvi = tajemstvi;
    return { odberatel: existujici, novy: false };
  }
  const odberatel = { id: 'o' + dalsiId++, url, tajemstvi, vytvoreno: new Date().toISOString() };
  odberatele.push(odberatel);
  return { odberatel, novy: true };
}

function odeberOdberatele(id) {
  const index = odberatele.findIndex((o) => o.id === id);
  if (index === -1) return false;
  odberatele.splice(index, 1);
  return true;
}

// Tajemství nikdy nevracíme ven.
function bezTajemstvi(o) {
  return { id: o.id, url: o.url, vytvoreno: o.vytvoreno };
}

const pockej = (ms) => new Promise((hotovo) => setTimeout(hotovo, ms));

// Doručí jednu zprávu jednomu odběrateli, při selhání to zkusí znovu.
async function dorucJednomu(odberatel, telo, idUdalosti) {
  for (let pokus = 1; pokus <= POCET_POKUSU; pokus++) {
    let stav;
    let detail;
    try {
      const odpoved = await fetch(odberatel.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Pokemoni-Udalost': 'pokemon.nalezen',
          'X-Pokemoni-Podpis': podepis(odberatel.tajemstvi, telo),
        },
        body: telo,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      detail = 'HTTP ' + odpoved.status;
      if (odpoved.ok) stav = 'doruceno';
      else if (odpoved.status < 500) stav = 'odmitnuto'; // 4xx: opakování nepomůže
      else stav = 'selhalo';
    } catch (chyba) {
      stav = 'selhalo';
      detail = chyba.name === 'TimeoutError' ? 'timeout' : 'nedostupný';
    }

    historie.push({ idUdalosti, odberatelId: odberatel.id, url: odberatel.url, pokus, stav, detail, cas: new Date().toISOString() });

    if (stav !== 'selhalo') return; // doručeno nebo odmítnuto → konec
    if (pokus < POCET_POKUSU) await pockej(PRODLEVA_MS * pokus);
  }
}

// Rozešle událost všem odběratelům. Nečeká na doručení (běží na pozadí).
function rozesli(pokemon) {
  const udalost = {
    idUdalosti: 'evt_' + crypto.randomUUID(),
    udalost: 'pokemon.nalezen',
    cas: new Date().toISOString(),
    pokemon,
  };
  const telo = JSON.stringify(udalost);
  for (const odberatel of odberatele) {
    dorucJednomu(odberatel, telo, udalost.idUdalosti);
  }
  return { idUdalosti: udalost.idUdalosti, pocetOdberatelu: odberatele.length };
}

function seznamOdberatelu() {
  return odberatele.map(bezTajemstvi);
}

function seznamHistorie() {
  return historie;
}

module.exports = {
  podepis,
  zkontrolujOdberatele,
  pridejOdberatele,
  odeberOdberatele,
  bezTajemstvi,
  rozesli,
  seznamOdberatelu,
  seznamHistorie,
};
