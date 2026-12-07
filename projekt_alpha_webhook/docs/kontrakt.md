# Kontrakt rozhraní mezi Projektem א a Projektem ב

Tohle je dohoda mezi oběma dvojicemi. Stejný text je v `projekt_alpha_webhook/docs/kontrakt.md`
i v `projekt_beta_websocket/docs/kontrakt.md`.

| | Projekt א (Alpha) | Projekt ב (Beta) |
|---|---|---|
| Co dělá | přijímá hlášení o nalezených pokémonech, hlídá duplicity a rozesílá webhooky | přijímá webhooky a přes WebSocket ukazuje prohlížeči nejbližší pokémony |
| Adresa | `http://localhost:3001` | `http://localhost:3002` |
| Typ rozhraní | REST API + Webhook | Webhook (příjem) + WebSocket |

## 1. Registrace odběratele (Beta → Alpha)

Beta se při startu a pak **každých 30 s** zaregistruje u Alphy. Opakovaná registrace stejné adresy nevadí
(Alpha jen přepíše tajemství). Zároveň tím Beta zjišťuje, jestli je Alpha dostupná.

```
POST http://localhost:3001/api/odberatele
Content-Type: application/json

{ "url": "http://localhost:3002/webhook/pokemoni", "tajemstvi": "aspon-8-znaku" }
```

| Odpověď | Kdy |
|---|---|
| `201` `{ "id": "o1", "url": "...", "vytvoreno": "..." }` | nový odběratel |
| `200` `{ "id": "o1", "url": "...", "vytvoreno": "..." }` | adresa už byla registrovaná |
| `400` chyba `NEPLATNY_VSTUP` | chybí `url`, není to http(s) adresa, nebo `tajemstvi` má méně než 8 znaků |

Odhlášení: `DELETE /api/odberatele/{id}` → `204`, neznámé id → `404`.

## 2. Načtení všech pokémonů (Beta → Alpha)

Spolu s registrací si Beta stáhne celý seznam, aby dohnala hlášení, která zmeškala, když neběžela.

```
GET http://localhost:3001/api/hlaseni
→ 200 [ { "id": "p1", "lat": 50.0815, "lng": 14.428, "popis": "...", "cas": "2026-12-04T10:00:00.000Z" } ]
```

## 3. Webhook „pokémon nalezen“ (Alpha → Beta)

Když Alpha přijme nové (ne duplicitní) hlášení, pošle každému odběrateli:

```
POST <url odběratele>
Content-Type: application/json
X-Pokemoni-Udalost: pokemon.nalezen
X-Pokemoni-Podpis: sha256=<hex>

{
  "idUdalosti": "evt_3f1c…",
  "udalost": "pokemon.nalezen",
  "cas": "2026-12-04T10:00:00.000Z",
  "pokemon": { "id": "p1", "lat": 50.0815, "lng": 14.428, "popis": "Pikachu u lavičky", "cas": "2026-12-04T10:00:00.000Z" }
}
```

**Podpis:** `X-Pokemoni-Podpis` = `sha256=` + HMAC-SHA256 z **přesného těla požadavku** (bajty, jak přišly),
klíčem je `tajemstvi` z registrace, výsledek v hex. Beta si podpis spočítá sama a porovná.

Odpovědi Bety:

| Odpověď | Význam | Co udělá Alpha |
|---|---|---|
| `200` `{ "ok": true }` | přijato | doručeno |
| `200` `{ "ok": true, "duplicita": true }` | tuhle `idUdalosti` už Beta zpracovala | doručeno (nic se neopakuje) |
| `400` chyba `NEPLATNA_UDALOST` | tělo neodpovídá formátu | **neopakuje** (chyba na straně Alphy) |
| `401` chyba `NEPLATNY_PODPIS` | podpis chybí nebo nesedí | **neopakuje** |
| `5xx`, timeout 5 s, spojení odmítnuto | Beta má problém nebo neběží | **opakuje** |

## 4. Co když druhá strana není dostupná

- **Beta neběží:** Alpha hlášení stejně uloží a vrátí `201`. Doručení zkusí celkem **3×** (čeká 2 s a 4 s).
  Každý pokus zapíše do historie (`GET /api/historie`). Když Beta znovu naběhne, pokémony si dotáhne přes `GET /api/hlaseni`.
- **Alpha neběží:** Beta dál ukazuje pokémony, které už má. Prohlížeči posílá `alphaDostupna: false`
  (stránka ukáže „Projekt א je nedostupný“) a každých 30 s zkouší registraci znovu.
- **Stejný webhook přijde 2×** (např. Alpha neviděla odpověď a zkusila to znovu): Beta pozná stejnou
  `idUdalosti` a pokémona nepřidá podruhé.

## 5. Formát chyb (obě aplikace)

```json
{ "chyba": { "kod": "NEPLATNY_VSTUP", "zprava": "Pole lat musí být číslo od -90 do 90." } }
```
