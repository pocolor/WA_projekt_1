# Projekt א – Hlášení divokých pokémonů (Webhook)

Aplikace přijímá hlášení o nalezených pokémonech v Praze. Zkontroluje, jestli stejného pokémona už někdo
nenahlásil, a nové hlášení pošle jako **podepsaný webhook** všem přihlášeným odběratelům.
Jedním z odběratelů je [Projekt ב](../projekt_beta_websocket/README.md), který pokémony ukazuje lidem v okolí.

## Co aplikace umí

- **REST API** pro hlášení, odběratele a historii doručení.
- **Deduplikace** (naše netriviální mechanika): hlášení se stejným popisem do 100 m od jiného,
  které je mladší než 60 minut, se odmítne jako duplicita (`409`). Jiného pokémona na stejném místě
  nahlásit jde. Vzdálenost počítáme Haversinovým vzorcem.
- **Webhooky:** registrace a odhlášení odběratelů, podpis HMAC-SHA256, 3 pokusy o doručení
  (čekání 2 s a 4 s), historie všech pokusů.
- **Chyby** mají všude stejný formát `{ "chyba": { "kod": "...", "zprava": "..." } }`.
- Jednoduchá webová stránka: formulář na hlášení, seznam pokémonů, odběratelů a historie doručení.

## Spuštění

Potřeba je Node.js 18 nebo novější.

```bash
npm install
npm start
```

Otevři http://localhost:3001. Testy: `npm test`.

| Proměnná prostředí | Výchozí | Význam |
|---|---|---|
| `PORT` | `3001` | port serveru |
| `PRODLEVA_MS` | `2000` | základ čekání mezi pokusy o doručení |

## Dokumentace rozhraní

- [docs/openapi.yaml](docs/openapi.yaml) – OpenAPI 3.1 (REST API i webhook v sekci `webhooks`).
  Za běhu ji ukazuje Swagger UI na http://localhost:3001/docs/api.
- Markdown z `docs/` server ukazuje jako stránku, třeba http://localhost:3001/docs/kontrakt.md.
- [docs/kontrakt.md](docs/kontrakt.md) – dohoda s Projektem ב: registrace, payload, podpis,
  co se stane, když druhá strana neběží.

## Struktura

```
server.js          – Express server, všechny adresy API
src/hlaseni.js     – kontrola vstupu, deduplikace, výpočet vzdálenosti
src/webhooky.js    – odběratelé, podpis HMAC, opakované doručení, historie
public/            – webová stránka (HTML, CSS, JS)
docs/              – dokumentace rozhraní
test/              – testy logiky (node:test)
```

Data jsou zatím jen v paměti, po restartu serveru zmizí.

## Rychlá zkouška z terminálu

```bash
curl -X POST http://localhost:3001/api/hlaseni -H "Content-Type: application/json" -d '{"lat":50.0815,"lng":14.428,"popis":"Pokémon u lavičky"}'
```
