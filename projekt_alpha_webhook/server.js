// Projekt א – server. Přijímá hlášení o pokémonech a rozesílá webhooky odběratelům.

const path = require('path');
const express = require('express');
const swaggerUi = require('swagger-ui-express');
const hlaseni = require('./src/hlaseni');
const webhooky = require('./src/webhooky');
const { markdownJakoStranka } = require('./src/dokumentace');

const PORT = process.env.PORT || 3001;
const DOCS = path.join(__dirname, 'docs');
const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Dokumentace: kontrakt.md jako stránka, OpenAPI v Swagger UI na /docs/api,
// samotný openapi.yaml zůstává na /docs/openapi.yaml (Swagger UI si ho odtud načte).
app.use('/docs', markdownJakoStranka(DOCS));
app.use('/docs', express.static(DOCS));
app.use('/docs/api', swaggerUi.serve, swaggerUi.setup(null, { swaggerOptions: { url: '/docs/openapi.yaml' } }));

// Jednotný formát chyb pro celé API.
function chyba(res, status, kod, zprava, navic = {}) {
  res.status(status).json({ chyba: { kod, zprava, ...navic } });
}

// --- Hlášení ---

app.get('/api/hlaseni', (req, res) => {
  res.json(hlaseni.vsechna());
});

app.post('/api/hlaseni', (req, res) => {
  const problem = hlaseni.zkontrolujVstup(req.body);
  if (problem) return chyba(res, 400, 'NEPLATNY_VSTUP', problem);

  const { lat, lng, popis } = req.body;
  const duplicita = hlaseni.najdiDuplicitu(lat, lng, popis);
  if (duplicita) {
    return chyba(res, 409, 'DUPLICITA', 'Tohohle pokémona už někdo nahlásil (stejný popis do 100 m za poslední hodinu).', {
      existujiciId: duplicita.id,
    });
  }

  const nove = hlaseni.pridej(req.body);
  const { idUdalosti, pocetOdberatelu } = webhooky.rozesli(nove);
  res.status(201).json({ hlaseni: nove, idUdalosti, pocetOdberatelu });
});

// --- Odběratelé webhooků ---

app.get('/api/odberatele', (req, res) => {
  res.json(webhooky.seznamOdberatelu());
});

app.post('/api/odberatele', (req, res) => {
  const problem = webhooky.zkontrolujOdberatele(req.body);
  if (problem) return chyba(res, 400, 'NEPLATNY_VSTUP', problem);

  const { odberatel, novy } = webhooky.pridejOdberatele(req.body.url, req.body.tajemstvi);
  res.status(novy ? 201 : 200).json(webhooky.bezTajemstvi(odberatel));
});

app.delete('/api/odberatele/:id', (req, res) => {
  if (!webhooky.odeberOdberatele(req.params.id)) {
    return chyba(res, 404, 'NENALEZENO', 'Odběratel ' + req.params.id + ' neexistuje.');
  }
  res.status(204).end();
});

// --- Historie doručení ---

app.get('/api/historie', (req, res) => {
  res.json(webhooky.seznamHistorie());
});

// --- Chyby ---

app.use('/api', (req, res) => chyba(res, 404, 'NENALEZENO', 'Tahle adresa API neexistuje.'));

// Rozbitý JSON v těle požadavku a jiné neočekávané chyby.
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return chyba(res, 400, 'NEPLATNY_JSON', 'Tělo požadavku není platný JSON.');
  console.error(err);
  chyba(res, 500, 'CHYBA_SERVERU', 'Něco se pokazilo na serveru.');
});

app.listen(PORT, () => {
  console.log(`Projekt א běží na http://localhost:${PORT}`);
});
