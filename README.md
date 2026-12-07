# Pokémoni - projekt do WA

Jsou to dvě malé aplikace, které spolu komunikují:

- **projekt_alpha_webhook** (Projekt א) běží na http://localhost:3001. Nahlašuješ v něm, kde jsi viděl pokémona. Hlídá, aby stejného pokémona na stejném místě nikdo nenahlásil dvakrát, a každé nové hlášení pošle webhookem dál.
- **projekt_beta_websocket** (Projekt ב) běží na http://localhost:3002. Webhooky od Alphy přijímá a přes WebSocket posílá do prohlížeče pokémony, kteří jsou nejblíž tebe.

Spouští se obě najednou, každá ve svém okně.

## Co si musíš stáhnout

Jenom Node.js. Stáhni ho z https://nodejs.org, vezmi verzi LTS a nainstaluj s výchozím nastavením. Stačí jakákoli verze od 18 výš.

Jestli ho už máš, zkontroluješ to v příkazovém řádku:

```
node -v
```

Mělo by to vypsat třeba `v22.12.0`. Když to napíše, že příkaz nezná, Node nemáš (nebo jsi po instalaci nezavřel a znovu neotevřel okno příkazového řádku).

Při prvním spuštění potřebuješ internet, `npm install` stáhne knihovny (express, ws, marked a swagger-ui-express). Pak už to jede i offline.

## Spuštění na Windows

1. Zip nejdřív rozbal (pravým tlačítkem, Extrahovat vše). Přímo ze zipu to nepůjde.
2. Otevři složku `projekt_alpha_webhook`, klikni nahoře do řádku s cestou, napiš `cmd` a dej Enter. Otevře se příkazový řádek rovnou v té složce.
3. Napiš:

   ```
   npm install
   npm start
   ```

   Když to vypíše `Projekt א běží na http://localhost:3001`, je to dobrý. To okno nech otevřené.
4. To samé udělej ve složce `projekt_beta_websocket`, v novém okně. Ta běží na portu 3002.
5. V prohlížeči otevři http://localhost:3001 a vedle http://localhost:3002.

`npm install` stačí pustit jednou. Příště už jen `npm start`. Vypíná se to v okně přes Ctrl+C.

Kdyby vyskočilo okno Windows Firewall, můžeš dát Povolit. Na localhostu to funguje i tak.

## Spuštění na Macu

Otevři Terminál, napiš `cd ` (s mezerou na konci), přetáhni do okna složku `projekt_alpha_webhook` a dej Enter. Pak:

```
npm install
npm start
```

Pro Betu otevři druhé okno Terminálu (Cmd+N) a udělej to samé se složkou `projekt_beta_websocket`.

## Jak to předvést

1. V Alphě (3001) napiš do popisu třeba „Pikachu u lavičky“ a klikni na Nahlásit pokémona. V Betě (3002) se do sekundy objeví a žlutě blikne.
2. Nahlas ho znovu na stejném místě se stejným popisem. Alpha to odmítne jako duplicitu (stejný popis do 100 metrů za poslední hodinu). Jiného pokémona na stejném místě přijme.
3. V okně Bety dej Ctrl+C, aby neběžela. V Alphě nahlas jiného pokémona. V historii doručení uvidíš 3 neúspěšné pokusy.
4. Betu zase pusť (`npm start`). Zmeškaného pokémona si sama dotáhne z Alphy.
5. Vypni Alphu. Beta do 30 sekund ukáže, že Projekt א je nedostupný, a pořád zobrazuje pokémony, které už zná.

Tlačítko Moje poloha vezme polohu z prohlížeče, ale není potřeba, souřadnice jsou předvyplněné (Praha).

## Dokumentace

Když servery běží, dokumentace jde otevřít rovnou v prohlížeči:

- http://localhost:3001/docs/api – API Alphy ve Swagger UI (jde tam i rovnou zkoušet požadavky přes Try it out)
- http://localhost:3001/docs/kontrakt.md – dohoda mezi Alphou a Betou
- http://localhost:3002/docs/websocket.md – jaké zprávy chodí přes WebSocket

Odkazy na ně jsou i dole na stránkách obou aplikací.

## Když něco nejde

- **'npm' is not recognized** nebo **command not found: npm**: Node není nainstalovaný, nebo je okno otevřené ještě z doby před instalací. Zavři ho a otevři nový.
- **running scripts is disabled on this system**: to je PowerShell. Použij místo něj normální příkazový řádek (`cmd`), jak je popsané nahoře.
- **EADDRINUSE: address already in use :::3001** (nebo 3002): ten server už ti běží v jiném okně. Najdi ho a vypni přes Ctrl+C, nebo prostě používej ten, co běží.
- **Beta píše, že Projekt א je nedostupný**: nejspíš nemáš puštěnou Alphu. Pusť ji a Beta se do 30 sekund chytne sama.
- Stránka se nenačte vůbec: zkontroluj, že v okně opravdu běží `npm start` a že máš v adrese `localhost:3001` nebo `localhost:3002`.

## Testy

V každé složce jde pustit:

```
npm test
```

## Co je kde

```
KONTRAKT.md                     dohoda mezi Alphou a Betou (jak vypadá webhook a podpis)
projekt_alpha_webhook/
  server.js                     REST API, ukládání hlášení, rozesílání webhooků
  src/hlaseni.js                kontrola duplicit
  src/webhooky.js               podpis HMAC a opakování při chybě
  public/                       stránka, kterou vidíš v prohlížeči
  src/dokumentace.js            převod .md na stránku (knihovna marked)
  docs/openapi.yaml             popis API (v prohlížeči přes Swagger UI)
projekt_beta_websocket/
  server.js                     příjem webhooků a WebSocket
  src/alpha.js                  registrace u Alphy každých 30 s
  src/pokemoni.js               výpočet vzdálenosti a výběr nejbližších
  src/podpis.js                 kontrola podpisu webhooku
  src/dokumentace.js            převod .md na stránku (knihovna marked)
  public/                       stránka v prohlížeči
  docs/websocket.md             jaké zprávy chodí přes WebSocket
```

Data se drží jen v paměti, takže po vypnutí Alphy hlášení zmizí.
