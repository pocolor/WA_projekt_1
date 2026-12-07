// Stránka Projektu ב: WebSocket spojení se serverem a výpis pokémonů.

let ws;
const spojeni = document.getElementById('spojeni');

function pripoj() {
  const protokol = location.protocol === 'https:' ? 'wss' : 'ws';
  ws = new WebSocket(`${protokol}://${location.host}/ws`);

  ws.onopen = () => {
    spojeni.textContent = 'Připojeno k serveru';
    spojeni.className = 'pripojeno';
    posliPolohu();
  };

  ws.onmessage = (e) => {
    const zprava = JSON.parse(e.data);
    if (zprava.typ === 'pokemoni') vykresli(zprava);
    if (zprava.typ === 'chyba') document.getElementById('chyba').textContent = zprava.zprava;
  };

  // Automatické znovupřipojení, když server spadne nebo se restartuje.
  ws.onclose = () => {
    spojeni.textContent = 'Odpojeno, zkouším se znovu připojit za 3 s…';
    spojeni.className = 'odpojeno';
    setTimeout(pripoj, 3000);
  };
}

function posliPolohu() {
  document.getElementById('chyba').textContent = '';
  if (ws.readyState !== WebSocket.OPEN) return;
  ws.send(JSON.stringify({
    typ: 'poloha',
    lat: Number(document.getElementById('lat').value),
    lng: Number(document.getElementById('lng').value),
    okruhKm: Number(document.getElementById('okruh').value),
  }));
}

function vykresli(zprava) {
  document.getElementById('alpha').textContent = zprava.alphaDostupna
    ? 'Projekt א je dostupný'
    : 'Projekt א je nedostupný – ukazuji pokémony, které už znám';

  const seznam = document.getElementById('seznam');
  if (zprava.pokemoni.length === 0) {
    seznam.innerHTML = '<li>V okolí žádný pokémon není.</li>';
    return;
  }
  seznam.innerHTML = zprava.pokemoni
    .map((p) => `<li class="${p.id === zprava.novyPokemonId ? 'novy' : ''}">
        <b>${p.vzdalenostKm} km</b> – ${escapuj(p.popis)}
        <small>(${p.id}, ${new Date(p.cas).toLocaleTimeString('cs')})</small>
      </li>`)
    .join('');
}

function escapuj(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

document.getElementById('formular').addEventListener('submit', (e) => {
  e.preventDefault();
  posliPolohu();
});

document.getElementById('mojePoloha').addEventListener('click', () => {
  navigator.geolocation.getCurrentPosition(
    (poloha) => {
      document.getElementById('lat').value = poloha.coords.latitude.toFixed(5);
      document.getElementById('lng').value = poloha.coords.longitude.toFixed(5);
      posliPolohu();
    },
    () => alert('Polohu se nepodařilo zjistit.')
  );
});

pripoj();
