# Projekt ב – Nejbližší pokémoni v reálném čase (WebSocket)

Aplikace ukazuje v prohlížeči pokémony v okolí uživatele, seřazené od nejbližšího. Data bere z
[Projektu א](../projekt_alpha_webhook/README.md): přijímá jeho webhooky a při startu si stáhne
všechna hlášení. Prohlížeči posílá změny okamžitě přes **WebSocket**.

## Co aplikace umí

- **Výpočet vzdálenosti a řazení podle blízkosti** (naše netriviální mechanika): pro každého
  připojeného uživatele spočítá vzdálenost ke všem pokémonům (Haversinův vzorec), vyfiltruje ty
  mimo zvolený okruh a seřadí je.
- **Odběr podle filtru:** každé spojení dostává jen pokémony ve svém okruhu (0,1–100 km).
- **Příjem webhooků** s ověřením podpisu HMAC a **deduplikací událostí** podle `idUdalosti`.
- **Heartbeat** (ping každých 30 s) a **automatické znovupřipojení** stránky po 3 s.
- **Nedostupnost partnera:** každých 30 s se zkusí znovu zaregistrovat u Projektu א a dotáhnout
  zmeškané pokémony. Když Alpha neběží, stránka to ukáže a dál zobrazuje známé pokémony.

## Spuštění

Potřeba je Node.js 18 nebo novější. Nejdřív spusť [Projekt א](../projekt_alpha_webhook/README.md)
(jinak Beta poběží, jen bude hlásit, že Alpha je nedostupná).

```bash
npm install
npm start
```

Otevři http://localhost:3002. Testy: `npm test`.

| Proměnná prostředí | Výchozí | Význam |
|---|---|---|
| `PORT` | `3002` | port serveru |
| `ALPHA_URL` | `http://localhost:3001` | adresa Projektu א |
| `MOJE_URL` | `http://localhost:3002` | adresa, na kterou má Alpha posílat webhooky |
| `WEBHOOK_TAJEMSTVI` | `jen-pro-vyvoj-pokemoni` | klíč pro podpis webhooků (v provozu vlastní!) |

## Dokumentace rozhraní

- [docs/websocket.md](docs/websocket.md) – zprávy WebSocketu (`poloha`, `pokemoni`, `chyba`), heartbeat.
- [docs/kontrakt.md](docs/kontrakt.md) – dohoda s Projektem א: registrace, webhook, podpis,
  co se stane, když druhá strana neběží.
- Za běhu je server ukazuje jako stránky: http://localhost:3002/docs/websocket.md
  a http://localhost:3002/docs/kontrakt.md.

## Struktura

```
server.js        – Express + WebSocket server, příjem webhooku
src/pokemoni.js     – uložení pokémonů, deduplikace událostí, vzdálenost a řazení
src/podpis.js    – ověření podpisu HMAC
src/alpha.js     – registrace u Projektu א a stažení pokémonů každých 30 s
public/          – webová stránka (HTML, CSS, JS)
docs/            – dokumentace rozhraní
test/            – testy logiky (node:test)
```
