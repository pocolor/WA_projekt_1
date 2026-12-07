// Projekt ב – server. Přijímá webhooky od Projektu א a přes WebSocket posílá
// každému prohlížeči pokémony v jeho okolí seřazené podle vzdálenosti.

const path = require('path');
const http = require('http');
const express = require('express');
const { WebSocketServer } = require('ws');
const pokemoni = require('./src/pokemoni');
const { overPodpis } = require('./src/podpis');
const alpha = require('./src/alpha');
const { markdownJakoStranka } = require('./src/dokumentace');

const PORT = process.env.PORT || 3002;
const MOJE_URL = process.env.MOJE_URL || `http://localhost:${PORT}`;
// Tajemství pro podpis webhooků. Ve skutečném provozu nastavit přes proměnnou prostředí.
const TAJEMSTVI = process.env.WEBHOOK_TAJEMSTVI || 'jen-pro-vyvoj-pokemoni';

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

app.use(express.static(path.join(__dirname, 'public')));
// Dokumentace: .md soubory jako hotová stránka, ne holý text.
app.use('/docs', markdownJakoStranka(path.join(__dirname, 'docs')));
app.use('/docs', express.static(path.join(__dirname, 'docs')));

function chyba(res, status, kod, zprava) {
  res.status(status).json({ chyba: { kod, zprava } });
}

// --- Příjem webhooku od Projektu א ---
// express.raw: potřebujeme přesné bajty těla, jinak by podpis nesouhlasil.
app.post('/webhook/pokemoni', express.raw({ type: 'application/json' }), (req, res) => {
  if (!Buffer.isBuffer(req.body) || !overPodpis(TAJEMSTVI, req.body, req.get('X-Pokemoni-Podpis'))) {
    return chyba(res, 401, 'NEPLATNY_PODPIS', 'Podpis X-Pokemoni-Podpis chybí nebo nesedí.');
  }

  let udalost;
  try {
    udalost = JSON.parse(req.body.toString('utf8'));
  } catch {
    return chyba(res, 400, 'NEPLATNA_UDALOST', 'Tělo není platný JSON.');
  }
  const problem = pokemoni.zkontrolujUdalost(udalost);
  if (problem) return chyba(res, 400, 'NEPLATNA_UDALOST', problem);

  const novy = pokemoni.prijmiUdalost(udalost);
  if (!novy) return res.json({ ok: true, duplicita: true });

  console.log('Nový pokémon z webhooku:', udalost.pokemon.id, udalost.pokemon.popis);
  posliVsem(udalost.pokemon.id);
  res.json({ ok: true });
});

// Stav pro kontrolu (užitečné při předvádění).
app.get('/api/stav', (req, res) => {
  res.json({ alphaDostupna: alpha.jeDostupna(), pocetPokemonu: pokemoni.pocet(), pripojenychProhlizecu: wss.clients.size });
});

// --- WebSocket ---

function posli(ws, zprava) {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(zprava));
}

// Pošle jednomu prohlížeči pokémony v jeho okolí.
function posliSeznam(ws, novyPokemonId = null) {
  if (!ws.poloha) return; // dokud prohlížeč neřekl, kde je, nemáme co počítat
  const { lat, lng, okruhKm } = ws.poloha;
  posli(ws, {
    typ: 'pokemoni',
    alphaDostupna: alpha.jeDostupna(),
    novyPokemonId,
    pokemoni: pokemoni.pokemoniVOkoli(lat, lng, okruhKm),
  });
}

function posliVsem(novyPokemonId = null) {
  wss.clients.forEach((ws) => posliSeznam(ws, novyPokemonId));
}

wss.on('connection', (ws) => {
  ws.poloha = null;
  ws.zije = true;
  ws.on('pong', () => (ws.zije = true));

  ws.on('message', (data) => {
    let zprava;
    try {
      zprava = JSON.parse(data);
    } catch {
      return posli(ws, { typ: 'chyba', kod: 'NEPLATNY_JSON', zprava: 'Zpráva není platný JSON.' });
    }

    if (zprava.typ !== 'poloha') {
      return posli(ws, { typ: 'chyba', kod: 'NEZNAMY_TYP', zprava: 'Server zná jen zprávu typu "poloha".' });
    }
    const okruhKm = zprava.okruhKm ?? 5;
    if (!pokemoni.jePoloha(zprava.lat, zprava.lng) || typeof okruhKm !== 'number' || okruhKm < 0.1 || okruhKm > 100) {
      return posli(ws, {
        typ: 'chyba',
        kod: 'NEPLATNA_POLOHA',
        zprava: 'lat a lng musí být platné souřadnice, okruhKm číslo od 0.1 do 100.',
      });
    }

    ws.poloha = { lat: zprava.lat, lng: zprava.lng, okruhKm };
    posliSeznam(ws);
  });
});

// Heartbeat: každých 30 s pošleme ping. Kdo neodpoví pongem, je mrtvé spojení a zavřeme ho.
setInterval(() => {
  wss.clients.forEach((ws) => {
    if (!ws.zije) return ws.terminate();
    ws.zije = false;
    ws.ping();
  });
}, 30000);

// --- Start ---

server.listen(PORT, () => {
  console.log(`Projekt ב běží na http://localhost:${PORT}`);
  // Registrace u Projektu א hned a pak každých 30 s; po každém kole pošleme prohlížečům aktuální stav.
  alpha.spust(MOJE_URL + '/webhook/pokemoni', TAJEMSTVI, () => posliVsem());
});
