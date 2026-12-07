# Projekt ב – rozhraní WebSocket

Adresa: `ws://localhost:3002/ws`. Všechny zprávy jsou JSON a mají pole `typ`.

## Průběh spojení

1. Prohlížeč se připojí na `/ws`.
2. Pošle svou polohu (zprávu `poloha`). Dokud ji nepošle, server mu nic neposílá.
3. Server odpoví zprávou `pokemoni` – pokémoni v okruhu, seřazení od nejbližšího.
4. Server pošle novou zprávu `pokemoni` vždy, když:
   - přijde webhook s novým pokémonem od Projektu א (`novyPokemonId` je pak vyplněné),
   - proběhne kontrola Projektu א (každých 30 s, mění se `alphaDostupna`),
   - prohlížeč pošle novou polohu.

## Prohlížeč → server

### `poloha`

```json
{ "typ": "poloha", "lat": 50.0815, "lng": 14.428, "okruhKm": 5 }
```

| Pole | Typ | Povinné | Pravidlo |
|---|---|---|---|
| `lat` | číslo | ano | -90 až 90 |
| `lng` | číslo | ano | -180 až 180 |
| `okruhKm` | číslo | ne (výchozí 5) | 0.1 až 100 |

Odběr podle filtru: každé spojení dostává jen pokémony ve svém okruhu.

## Server → prohlížeč

### `pokemoni`

```json
{
  "typ": "pokemoni",
  "alphaDostupna": true,
  "novyPokemonId": "p2",
  "pokemoni": [
    { "id": "p2", "lat": 50.082, "lng": 14.428, "popis": "Pokémon na Václaváku", "cas": "2026-12-04T10:00:00.000Z", "vzdalenostKm": 0.06 },
    { "id": "p1", "lat": 50.0903, "lng": 14.4005, "popis": "Pokémon u Hradu", "cas": "2026-12-04T09:55:00.000Z", "vzdalenostKm": 2.19 }
  ]
}
```

- `vzdalenostKm` – vzdálenost od polohy prohlížeče (Haversinův vzorec), zaokrouhlená na 2 desetinná místa.
- `pokemoni` jsou seřazení od nejbližšího, vzdálenější než `okruhKm` se neposílají.
- `novyPokemonId` – id pokémona, který právě přišel z webhooku, jinak `null`.
- `alphaDostupna` – jestli se při poslední kontrole podařilo spojit s Projektem א.

### `chyba`

```json
{ "typ": "chyba", "kod": "NEPLATNA_POLOHA", "zprava": "lat a lng musí být platné souřadnice, okruhKm číslo od 0.1 do 100." }
```

| `kod` | Kdy |
|---|---|
| `NEPLATNY_JSON` | zpráva není JSON |
| `NEZNAMY_TYP` | `typ` není `poloha` |
| `NEPLATNA_POLOHA` | špatné `lat`, `lng` nebo `okruhKm` |

Spojení se po chybě nezavírá, stačí poslat správnou zprávu.

## Heartbeat a znovupřipojení

- Server každých 30 s pošle WebSocket `ping`. Prohlížeč odpoví `pong` sám (automaticky).
  Spojení, které do dalšího pingu neodpoví, server ukončí.
- Stránka se po ztrátě spojení sama připojí znovu za 3 s a znovu pošle polohu.

## HTTP rozhraní Projektu ב

| Metoda a cesta | Účel |
|---|---|
| `POST /webhook/pokemoni` | příjem webhooku od Projektu א, popis v `kontrakt.md` |
| `GET /api/stav` | `{ alphaDostupna, pocetPokemonu, pripojenychProhlizecu }` pro kontrolu |
